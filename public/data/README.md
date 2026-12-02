# Real Visium data goes here

Drop a processed file named `wu-2021-immune-neighbors.json` in this folder (see the `visium-data-prep` skill
for the format: `level_id`, `genes[]`, `spots[]` with `row`, `col`, `x`, `y`, `ground_truth_niche`, `expr[]`).
The game loads it automatically; when it is missing or invalid it falls back to the synthetic slice in
`src/data/mockVisiumCancer.ts`.

`ground_truth_niche` must use the niche ids from `levels/wu-2021-immune-neighbors-spec.json`
(`tumor_core`, `macrophage_barrier`, `t_cell_zone`, `stroma`).

The shipped file is **synthetic** (`"synthetic": true`) and the game labels it that way. When you replace it with real
prepared data, omit that flag. Regenerate the synthetic file with `npm run gen-data`.
