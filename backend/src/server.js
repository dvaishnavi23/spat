import "dotenv/config";
import express from "express";
import cors from "cors";
import Anthropic from "@anthropic-ai/sdk";
import { buildPrompt, SYSTEM_PROMPT } from "./prompt.js";

const PORT = process.env.PORT ? Number(process.env.PORT) : 8787;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";
const MODEL = "claude-opus-5";

if (!process.env.ANTHROPIC_API_KEY) {
  console.error(
    "ANTHROPIC_API_KEY is not set. Copy .env.example to .env and add your key from https://console.anthropic.com/settings/keys"
  );
  process.exit(1);
}

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
app.use(express.json({ limit: "2mb" }));

/** Strips ```json fences (and bare ``` fences) that models sometimes wrap JSON in. */
function stripCodeFences(text) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function extractText(content) {
  return content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("\n")
    .trim();
}

/** Resends while the server-side web-search loop pauses (hit its internal iteration cap). */
async function runWithPauseHandling(params) {
  let messages = params.messages;
  for (let attempt = 0; attempt < 4; attempt++) {
    const response = await anthropic.messages.create({ ...params, messages });
    if (response.stop_reason !== "pause_turn") return response;
    messages = [...messages, { role: "assistant", content: response.content }];
  }
  throw new Error("Literature search did not complete after several continuations.");
}

app.post("/api/literature-search", async (req, res) => {
  try {
    const { cellTypes, markers, context, stats } = req.body ?? {};

    if (!Array.isArray(cellTypes) || cellTypes.length < 2) {
      return res.status(400).json({ error: "At least two cell types are required." });
    }
    if (!stats || !Array.isArray(stats.pairwise) || !Array.isArray(stats.edgeCore)) {
      return res.status(400).json({ error: "Missing computed spatial statistics." });
    }

    const { userPrompt, pairs, maxPatterns } = buildPrompt({
      cellTypes,
      markers: markers ?? {},
      context: context ?? { tissue: "", region: "" },
      stats,
    });

    const response = await runWithPauseHandling({
      model: MODEL,
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      tools: [
        {
          type: "web_search_20260209",
          name: "web_search",
          max_uses: Math.min(10, Math.max(3, pairs.length * 2)),
        },
      ],
      messages: [{ role: "user", content: userPrompt }],
    });

    if (response.stop_reason === "refusal") {
      return res.status(502).json({
        error: "The model declined to answer this request. Try adjusting the cell types or tissue context.",
      });
    }

    const rawText = extractText(response.content);
    if (!rawText) {
      return res.status(502).json({ error: "The model returned an empty response. Please retry." });
    }

    let parsed;
    try {
      parsed = JSON.parse(stripCodeFences(rawText));
    } catch {
      console.error("Failed to parse model JSON:", rawText.slice(0, 2000));
      return res.status(502).json({ error: "Could not parse the literature search response. Please retry." });
    }

    if (!parsed || !Array.isArray(parsed.edges)) {
      return res.status(502).json({ error: "Literature search response was malformed. Please retry." });
    }

    // Defensive normalization: guarantee one entry per requested pair, cap pattern count,
    // and drop anything that doesn't match the expected shape rather than trusting the model blindly.
    const edgesByKey = new Map();
    for (const edge of parsed.edges) {
      if (!edge || !Array.isArray(edge.pair) || edge.pair.length !== 2) continue;
      const key = [edge.pair[0], edge.pair[1]].sort().join("::");
      const patterns = Array.isArray(edge.patterns)
        ? edge.patterns
            .filter((p) => p && typeof p.label === "string" && typeof p.mechanism === "string")
            .slice(0, maxPatterns)
            .map((p) => ({
              label: p.label,
              mechanism: p.mechanism,
              source: typeof p.source === "string" ? p.source : "",
            }))
        : [];
      edgesByKey.set(key, { pair: edge.pair, patterns });
    }

    const edges = pairs.map(([a, b]) => {
      const key = [a, b].sort().join("::");
      return edgesByKey.get(key) ?? { pair: [a, b], patterns: [] };
    });

    res.json({ edges });
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: friendlyErrorMessage(err) });
  }
});

/** Turns an Anthropic SDK error into a short, human-readable message instead of leaking raw JSON. */
function friendlyErrorMessage(err) {
  if (err instanceof Anthropic.AuthenticationError) {
    return "The server's Anthropic API key is missing or invalid. Check ANTHROPIC_API_KEY in the backend .env file.";
  }
  if (err instanceof Anthropic.RateLimitError) {
    return "Anthropic API rate limit hit. Wait a moment and retry.";
  }
  if (err instanceof Anthropic.APIConnectionError) {
    return "Could not reach the Anthropic API. Check the backend's network connection.";
  }
  if (err instanceof Anthropic.APIError) {
    return `Anthropic API error (${err.status ?? "unknown status"}). Please retry.`;
  }
  return "Literature search failed unexpectedly. Please retry.";
}

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`IMC Spatial Explorer backend listening on http://localhost:${PORT}`);
});
