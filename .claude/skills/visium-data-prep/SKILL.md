---
name: visium-data-prep
description: Processes 10x Visium cancer datasets (Space Ranger outputs, AnnData .h5ad, or Zenodo/GEO matrices) into lightweight browser-ready hex-grid JSON files. Use when preparing or cleaning spatial transcriptomics data for the web game.
---

# 10x Visium Web Preprocessing Workflow

Convert raw Visium files into compact JSON files stored in `public/data/<level-id>.json`.

## Rules for Browser Performance
1. **Spot Limit:** Keep all tissue-covered spots (typically 1,500-4,500 spots per capture area). Remove background spots outside tissue (`in_tissue == 0`).
2. **Gene Pruning:** Filter the gene matrix down to **only the 15-25 marker genes** defined in `levels/<paper-slug>-spec.json`. Never export all 20,000+ genes.
3. **Normalization:** Log-normalize counts (`log1p`) and scale each gene from `0.0` to `1.0` (min-max per gene) so the frontend can directly map values to heatmap opacity.
4. **Coordinate Normalization:** Store both `array_row` / `array_col` (for exact hexagonal grid snapping) and normalized `x`, `y` coordinates (`0.0` to `1.0`).

## Python Preprocessing Script Template
Write and run a Python script using `pandas`, `numpy`, and `scanpy` (or `scipy.io`) that outputs:
```json
{
  "level_id": "wu-2021-immune-neighbors",
  "genes": ["EPCAM", "CD3D", "CD8A", "CD68", "CD274"],
  "spots": [
    {
      "id": "AAACAAGTATCTCCCA-1",
      "row": 50,
      "col": 102,
      "x": 0.542,
      "y": 0.618,
      "ground_truth_niche": "aggregate",
      "expr": [0.12, 0.05, 0.02, 0.91, 0.88]
    }
  ]
}
```
*Note: Store `expr` as a positional float array matching the `genes` index array to cut JSON file size by ~70%.*
