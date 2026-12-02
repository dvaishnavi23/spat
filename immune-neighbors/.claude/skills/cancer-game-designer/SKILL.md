---
name: cancer-game-designer
description: Designs interactive game mechanics, progressive tutorials, and diegetic UI for cancer spatial transcriptomics levels so players discover scientific insights by playing. Use when designing gameplay loops, win conditions, or player feedback.
---

# Educational Cancer Game Design Principles

Follow these principles so the player learns the paper's insights naturally without reading walls of text:

## 1. Show, Don't Lecture (Discovery Loop)
- **Step 1 - Blind Tissue:** Start each level showing only a grayscale/faint histological outline of the Visium spots. Hide the ground-truth tumor/immune labels.
- **Step 2 - Gene Probe Discovery:** Give the player a **Transcriptome Lens** (toggleable gene overlays). When they toggle `EPCAM`, the tumor core lights up red. When they overlap `CD3D` + `MS4A1`, they discover the B/T-cell aggregates in the stroma.
- **Step 3 - Hypothesis Through Action:** Let the player commit to a guess by tagging a spot. A wrong tag returns a short clue (under 20 words) and no spoiler; a right tag unlocks the finding.
- **Step 4 - Finding:** Unlock the paper's insight as a card that separates what the paper reported from what it only inferred. Do not invent mechanics (e.g. therapies) the paper did not test.

## 2. Progressive Level Campaign (Cancer Progression)
Structure the game into 3 escalating chapters using benchmark Visium cancer papers:
1. **Level 1 (Ji et al., 2020 - Skin Cancer):** *Identify & Contain the Leading Edge.* Find `MMP10+` Tumor-Specific Keratinocytes on the tumor border and cut their signaling links to stop invasion.
2. **Level 2 (Wu et al., 2021 - Breast Cancer):** *Immune Neighbors.* Use overlapping gene lenses to find where cancer, B/T-cell aggregates, and myofibroblast-rich (myCAF) tumor borders sit relative to each other. Only claim spatial relationships the paper reports (see `levels/wu-2021-immune-neighbors-spec.json`).
3. **Level 3 (Andersson et al., 2021 - HER2+ Breast Cancer):** *Build a Tertiary Lymphoid Structure (TLS).* Arrange B-cells (`MS4A1`) and T-cells (`CD3D`) into adjacent spatial hubs to trigger a Type I interferon anti-tumor wave.

## 3. Concise Diegetic Feedback
- Keep all in-game tooltips under **20 words**.
- Unlock a **"Paper Decoded" Card** only *after* the player wins the level, connecting their winning move directly to the real figure from the published study.
