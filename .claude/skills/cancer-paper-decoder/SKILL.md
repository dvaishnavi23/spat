---
name: cancer-paper-decoder
description: Reads cancer spatial transcriptomics papers (e.g., Wu et al. 2021, Ji et al. 2020, Andersson et al. 2021) and translates their biological discoveries into a structured JSON game level specification. Use when analyzing a cancer paper or PDF to create a new game level.
---

# Cancer Paper Decoding Procedure

When given a cancer spatial transcriptomics paper, extract its core findings into `levels/<paper-slug>-spec.json` without losing biological accuracy.

## Step 1: Extract Core Tumor Microenvironment (TME) Architecture
1. **Cancer Type & Sample Context:** Identify tissue origin (e.g., TNBC breast cancer, cutaneous squamous cell carcinoma, HER2+ breast cancer).
2. **Spatial Niches / Domains:** List the distinct regions found in the paper (e.g., *Tumor Core*, *Invasive Leading Edge*, *Immune Aggregate*, *Tertiary Lymphoid Structure*, *Healthy Stroma*).
3. **Key Cell Types & Marker Genes:** For each niche, list 2-4 signature genes measurable in 10x Visium (e.g., `EPCAM`, `ERBB2` for tumor; `CD3D`, `CD8A` for T-cells; `CD68`, `CD274` for PD-L1+ macrophages; `MMP10` for tumor-specific keratinocytes).

## Step 2: Translate Spatial Rules into Gameplay Mechanics
Convert the paper's primary discovery into cause-and-effect game rules:
- **Spatial Co-location / Exclusion** (e.g., myCAF-rich borders around tumor, B/T aggregates in stroma) -> *Identification objectives* where the player must overlap gene lenses to find the niche. Only encode relationships the paper reports; mark anything inferred as such.
- **Invasive Hubs** (e.g., Leading-edge TSK cells signaling to fibrovascular cells) -> *Spread mechanic* where tumor spots expand each turn unless the player severs the ligand-receptor link.
- **Protective Hubs** (e.g., B-cell + T-cell colocalization forming a TLS) -> *Combo mechanic* where placing complementary immune cells on adjacent hex spots triggers an anti-tumor bonus.

## Step 3: Output Format (`levels/<paper-slug>-spec.json`)
Always generate valid JSON with this exact schema:
```json
{
  "level_id": "wu-2021-immune-neighbors",
  "title": "Immune Neighbors",
  "paper_citation": "Wu et al., Nature Genetics 2021",
  "learning_objective": "Players learn where immune aggregates and myCAF-rich borders sit relative to cancer cells, using two-gene overlap to separate them.",
  "niches": [
    {
      "id": "tumor_core",
      "name": "Malignant Tumor Core",
      "marker_genes": ["EPCAM", "KRT19"],
      "color": "#e11d48",
      "gameplay_role": "target"
    }
  ],
  "mechanics": {
    "player_tools": ["Gene Scanner", "Overlap Lens", "Spot Tagger"],
    "win_condition": "Correctly tag 3 spots for each of the 4 objectives.",
    "fail_condition": null
  },
  "takeaway_summary": "Plain-language summary revealed upon beating the level."
}
```
