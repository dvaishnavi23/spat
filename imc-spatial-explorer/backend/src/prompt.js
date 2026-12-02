/** Builds the pair list and prompt for the literature-search request. */

function allPairs(cellTypes) {
  const pairs = [];
  for (let i = 0; i < cellTypes.length; i++) {
    for (let j = i + 1; j < cellTypes.length; j++) {
      pairs.push([cellTypes[i], cellTypes[j]]);
    }
  }
  return pairs;
}

/** Caps patterns per pair based on how many pairs are in play, so the whole response stays concise. */
function maxPatternsForPairCount(pairCount) {
  if (pairCount <= 1) return 5;
  if (pairCount <= 3) return 4;
  if (pairCount <= 5) return 3;
  return 2;
}

function describeStatForType(stats, type) {
  const edge = stats.edgeCore?.find((e) => e.cellType === type);
  if (!edge) return null;
  return `${type}: ${edge.verdict} (edge zone ${(edge.edgeFraction * 100).toFixed(0)}% vs ROI baseline ${(edge.baselineEdgeFraction * 100).toFixed(0)}%)`;
}

function describePairStat(stats, typeA, typeB) {
  const stat = stats.pairwise?.find(
    (p) => (p.typeA === typeA && p.typeB === typeB) || (p.typeA === typeB && p.typeB === typeA)
  );
  if (!stat) return "no spatial statistic available for this pair";
  return `nearest-neighbor distance is ${stat.ratio.toFixed(2)}x the random-chance expectation -> "${stat.verdict}" (observed avg ${stat.observed.toFixed(1)} vs expected ${stat.expected.toFixed(1)} distance units)`;
}

export function buildPrompt({ cellTypes, markers, context, stats }) {
  const pairs = allPairs(cellTypes);
  const maxPatterns = maxPatternsForPairCount(pairs.length);

  const tissueDesc = [context?.tissue, context?.region].filter(Boolean).join(" — ") || "unspecified tissue";

  const markerLines = cellTypes
    .map((t) => {
      const m = (markers?.[t] ?? "").trim();
      return m ? `- ${t}: ${m}` : null;
    })
    .filter(Boolean);

  const pairLines = pairs.map(([a, b]) => {
    const pairStat = describePairStat(stats, a, b);
    const edgeA = describeStatForType(stats, a);
    const edgeB = describeStatForType(stats, b);
    return [
      `- ${a} <-> ${b}:`,
      `  spatial relationship: ${pairStat}`,
      edgeA ? `  ${edgeA}` : null,
      edgeB ? `  ${edgeB}` : null,
    ]
      .filter(Boolean)
      .join("\n");
  });

  const userPrompt = `Tissue context: ${tissueDesc}

Cell types placed in the interaction lab: ${cellTypes.join(", ")}
${markerLines.length ? `\nMarker definitions provided by the user (ground ambiguous type labels in these):\n${markerLines.join("\n")}` : ""}

Observed spatial statistics computed from the actual uploaded coordinate data for this ROI (a lightweight, non-rigorous approximation — no formal p-value, just a directional read):
${pairLines.join("\n\n")}

For each pair listed above, search current literature for well-supported ligand-receptor / cell-surface interaction patterns between those two cell types, explicitly grounded in:
1. the tissue/region context given above, and
2. the observed spatial relationship for that specific pair (co-localized / segregated / random, edge- or core-enriched).

Return up to ${maxPatterns} pattern(s) per pair. Fewer than the max, or zero, is a completely correct answer for a pair when nothing is well-supported by literature for that tissue context — never pad with generic, speculative, or textbook-only entries that aren't actually grounded in what you found.

Respond with STRICT JSON ONLY, no markdown code fences, no prose before or after, matching exactly this shape:

{
  "edges": [
    {
      "pair": ["Cell Type A", "Cell Type B"],
      "patterns": [
        { "label": "MHCI-TCR", "mechanism": "short clause, plain language, no direct quotes from sources", "source": "short citation" }
      ]
    }
  ]
}

Include exactly one "edges" entry per pair listed above, preserving the pair order given, using the same cell type name strings. "label" should be a terse ligand-receptor style tag (e.g. "CD40L-CD40"). "mechanism" is one short plain-language clause, not a quote. "source" is a short citation (e.g. author/year or journal name), not a URL.`;

  return { userPrompt, pairs, maxPatterns };
}

export const SYSTEM_PROMPT = `You are a spatial immunology research assistant embedded in an Imaging Mass Cytometry (IMC) analysis tool. You are given a set of cell types a researcher has placed together in an "interaction lab", the tissue context they annotated, and spatial statistics computed directly from their uploaded coordinate data. Use web search to ground your answer in current literature about ligand-receptor and cell-surface interactions between these cell types. Always respond with strict JSON only — no markdown fences, no commentary outside the JSON object.`;
