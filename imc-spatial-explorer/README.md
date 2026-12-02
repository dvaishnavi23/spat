# IMC Spatial Interaction Explorer

A tool for spatial immunology / IMC (Imaging Mass Cytometry) analysis. Upload a
segmented cell-level CSV (per-cell X/Y coordinates, cell type, ROI/image ID),
explore each region of interest as a real coordinate map, and drag cell types
together into an "interaction lab" that computes real spatial statistics from
your data and pulls a live, literature-grounded read on likely
ligand-receptor interaction patterns via Claude with web search enabled.

## Architecture

- **Frontend** (`frontend/`) — React + Vite + TypeScript, Tailwind CSS, Papaparse for CSV parsing, framer-motion for animation, a custom SVG-rendered tissue map and mind-map network diagram.
- **Backend** (`backend/`) — a small Node/Express server with one endpoint that proxies to the Anthropic API, holding `ANTHROPIC_API_KEY` server-side. No database — everything is client-side state derived from the uploaded CSV; nothing uploaded is persisted server-side.

### A note on Bklit UI

The original spec called for Bklit UI's `ScatterChart` + `ReferenceArea` (via
the shadcn CLI) for the tissue map, with a fallback to a custom SVG scatter if
Bklit's time-series-first `ScatterChart` didn't bend cleanly to a true
X/Y spatial plot. In this build environment, both `bklit.com` and
`ui.shadcn.com` are blocked by network policy, so the shadcn CLI (and Bklit's
registry-based component install) couldn't be reached at all — the numeric-axis
question was moot. This build uses the documented fallback: a custom SVG
tissue map, styled to match the rest of the app, plus hand-rolled
shadcn-style UI primitives (Radix + `class-variance-authority` +
`tailwind-merge`, matching shadcn's own generated-code conventions) installed
directly from npm. If Bklit/shadcn.com are reachable in your environment, the
`ScatterChart` + `ReferenceArea` path is worth revisiting for the tissue map.

The mind map (Section 7 of the spec) is a network/node-link diagram — not a
chart type Bklit offers — so it's custom SVG regardless.

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` and set `ANTHROPIC_API_KEY` to a key from
[console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys) —
or leave it blank to run in **demo mode** (see below).

```bash
npm run dev   # or: npm start
```

The backend listens on `http://localhost:8787` by default (see `PORT` in `.env`).

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open the printed local URL (default `http://localhost:5173`). The Vite dev
server proxies `/api/*` requests to `http://localhost:8787` (see
`vite.config.ts`), so both servers need to be running for the literature
search feature — everything else (upload, mapping, tissue map, interaction
lab, spatial stats) works with the frontend alone.

Click **"Load example dataset"** on the landing screen to explore the app
immediately with a synthetic multi-ROI lymph node + tumor dataset generated
client-side — no CSV or API key required for that part.

## Demo mode (no API key required)

If the backend starts with no `ANTHROPIC_API_KEY` set, it automatically runs
in **demo mode**: the `/api/literature-search` endpoint returns clearly
labeled illustrative example patterns instead of calling Anthropic, so the
entire app — including the mind-map result visualization — is explorable
end-to-end with zero setup. The UI shows a small "Demo mode" notice above
the mind map whenever this is active, and every mock pattern's source field
says so explicitly rather than faking a citation. Set `ANTHROPIC_API_KEY` in
`backend/.env` (or `DEMO_MODE=false`) to switch to real, live-search-grounded
results; set `DEMO_MODE=true` to force demo mode on even with a key present.

## CSV format

Any CSV with per-cell rows works, as long as it has columns for:

- **X coordinate** (e.g. `centroid_x`, `pos_x`)
- **Y coordinate** (e.g. `centroid_y`, `pos_y`)
- **Cell type** (e.g. `cell_type`, `phenotype`)
- **ROI / image ID** (e.g. `roi_id`, `image_id`)

Column headers are matched with keyword heuristics after upload, but you can
always override the mapping before confirming.

## Spatial statistics — what's computed and what it isn't

Two lightweight, dataset-specific statistics are computed client-side from
the real uploaded coordinates whenever you run a literature search:

1. **Pairwise nearest-neighbor test** — for each selected pair of cell
   types, the average nearest-neighbor distance is compared against a null
   distribution built by shuffling type labels (~10 permutations, preserving
   group sizes). This is an approximation for a quick directional read
   (closer / farther / similar to random), **not a rigorous statistical
   test** — there's no real p-value, and this is stated explicitly in both
   the code (`frontend/src/lib/spatialStats.ts`) and the UI copy.
2. **Edge-vs-core distribution** — each selected type's share of cells in
   the ROI's outer 30% radial band vs. the ROI-wide baseline.

Cell counts per type are capped (~300–500) before running the nearest-neighbor
test so it stays fast on large ROIs; rendered map points are separately
capped (~4,000) so the tissue map itself stays smooth to render.

These are the exact numbers sent to the backend and shown to the user in the
stats readout — nothing is computed silently.

## Literature search

Clicking "Search literature" (enabled once 2+ cell types are placed) sends
the selected cell types, any marker definitions, the ROI's tissue/region
text, and the computed spatial statistics to the backend. The backend builds
a prompt asking Claude to search current literature (via the `web_search`
server tool) for ligand-receptor patterns per pair, explicitly grounded in
the tissue context and the observed spatial relationship for that pair, and
to return strict JSON only. The backend strips markdown fences defensively
before parsing (a known quirk of LLM JSON output) and normalizes the
response — capping patterns per pair and guaranteeing one entry per
requested pair — before returning it to the frontend.

If the backend is unreachable, misconfigured, or the request otherwise
fails, the UI shows an inline error with a retry button rather than failing
silently.

## Project structure

```
frontend/
  src/
    lib/            CSV parsing, column-mapping heuristics, example dataset
                     generator, hotspot detection, spatial stats, colors, API client
    components/      UI (upload, mapping, tissue map, interaction lab, mind map, ...)
    components/ui/   Hand-rolled shadcn-style primitives (button, select, tabs, ...)
    hooks/           usePrefersReducedMotion
backend/
  src/
    server.js        Express app + /api/literature-search endpoint
    prompt.js         Prompt construction for the Anthropic call
```

## Accessibility & performance notes

- Respects `prefers-reduced-motion` (CSS-level override plus explicit
  reduced-motion branches in the framer-motion animations).
- Hotspot overlays and mind-map satellites are keyboard-focusable
  (`tabIndex`, visible focus rings) and operable via focus, not just mouse
  hover.
- The interaction lab supports both native HTML5 drag-and-drop and
  tap-to-place (clicking a token toggles it in/out of the drop zone), so it
  works on touch devices without drag support.
- Large ROIs are sampled down before rendering and before spatial-stat
  computation so the tab doesn't freeze on big datasets.
