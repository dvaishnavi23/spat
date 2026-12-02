# Immune Neighbors

A small browser game about one spatial-transcriptomics paper: Wu et al., *Nature Genetics* 2021
(doi:10.1038/s41588-021-00911-1), on breast cancer. You get a 50x50 map of Visium-style spots, switch genes on and off,
and tag spots that match a description. Each correct answer unlocks one finding from the paper.

The tissue is synthetic. I wrote a generator that follows the co-localizations the paper reports, because I wanted
something playable before wiring in the real Zenodo data. How this was built, including which AI tools and skills were
involved and where it went wrong, is in [docs/ai-architecture.md](docs/ai-architecture.md).

## Run

```bash
npm install
npm run dev        # http://localhost:5173  (add ?debug to inspect window.__spGame)
npm test           # engine, data and puzzle tests (tsx)
npm run build      # typecheck + production build
npm run gen-data   # regenerate public/data/wu-2021-immune-neighbors.json (synthetic)
```

## How to play

1. **Light up the tissue.** Switch genes on in the Transcriptome Lens. Each marks a cell type.
2. **Look for overlaps.** Choose *Overlap* to keep only spots that are high in every switched-on gene.
3. **Tag spots.** Click a spot to answer the objective (3 correct tags each). A wrong tag shows a clue.
   *Set lens* in the objective card switches on the suggested genes if you are stuck.

| # | Objective | Finding unlocked (from the paper) |
|---|---|---|
| 1 | Find the cancer cells | Spots are mixtures; cell types map onto pathology regions |
| 2 | Find a lymphocyte aggregate | Inflammatory fibroblasts co-localize with B and T cells |
| 3 | Find a PD-1 T cell beside a PD-L1 macrophage | LAM2 macrophages sit next to T cells; PD-L1/PD-L2 with PD-1 co-expressed (inferred, not tested) |
| 4 | Find cancer mixed with myofibroblasts | myCAFs enriched in invasive cancer, iCAFs more spread out |

The puzzles are built so one gene is not enough: PD-L1 alone also lights up lone macrophages, PD-1 alone lights up
every aggregate, ACTA2 alone lights up plain stroma. `npm test` checks this.

## Layout

| Path | Purpose |
|---|---|
| `levels/wu-2021-immune-neighbors-spec.json` | Level spec: niches, gene labels, objectives, clues, findings |
| `src/engine/` | Pure logic: `simulation.ts` (tagging, spoiler-safe reveals, lens math), `config.ts` |
| `src/data/mockVisiumCancer.ts` | Synthetic slice generated from cell-type mixtures (cancer, myCAF, iCAF, B, T, macrophage) |
| `src/data/loadLevel.ts` | Loads `data/<level-id>.json` if present (files flagged `synthetic` are labelled), else the built-in slice |
| `src/components/VisiumCanvas.tsx` | Canvas hex renderer, pan/zoom, spatial-hash hit testing, signaling pulses |
| `scripts/gen-data.ts`, `scripts/build-site.mjs` | Data generator; single-file site build (esbuild + Tailwind JS API) |
| `.claude/skills/` | Four Claude Code skills used as reference while building (see docs/ai-architecture.md) |

## Honest limits

- **The tissue is synthetic.** Its layout follows the paper's reported co-localizations but it is not real Visium data.
  Real spot data: doi:10.5281/zenodo.4739739 (run through the `visium-data-prep` skill, drop the file in `public/data/`
  without the `synthetic` flag, and keep niche ids from the spec).
- **Marker genes were chosen for the game**, not taken from the paper's signatures. The finding texts are paraphrased from
  the paper's text and should be checked against it.
- **No therapy mechanic.** An earlier version let players "unblock" T cells with checkpoint blockade. The paper does not
  report that, so it was removed.
- The paper's "ecotypes" are nine patient groups from bulk tumor data. They are not regions on a slide and are not in this level.
- Hexagon rendering is cosmetic: Visium spots are circles on a hex lattice. `array_row`/`array_col` here are plain 0..49 grid indices.
