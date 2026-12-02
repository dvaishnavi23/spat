/** Shapes shared by the data pipeline (public/data/<level-id>.json) and the level spec. */

export interface Spot {
  id: string
  /** array_row / array_col: exact hexagonal grid position (odd rows are shifted right by half a spot). */
  row: number
  col: number
  /** Normalized coordinates, 0..1. */
  x: number
  y: number
  ground_truth_niche: string
  /** Positional array matching LevelData.genes; values scaled 0..1. */
  expr: number[]
}

export interface LevelData {
  level_id: string
  /** True when the file is generated stand-in data, not a real Visium sample. */
  synthetic?: boolean
  note?: string
  genes: string[]
  spots: Spot[]
}

export interface NicheSpec {
  id: string
  name: string
  marker_genes: string[]
  color: string
  gameplay_role: string
  /** Until this niche is earned, show it as this parent niche so later objectives are not spoiled. */
  display_as?: string
}

export interface Finding {
  title: string
  /** What the paper reports (paraphrased). */
  reported: string
  /** What the authors infer but did not test. Empty when nothing is inferred. */
  inferred: string
  /** How the game simplifies or what to try next. */
  game_note: string
}

export interface Objective {
  id: string
  prompt: string
  /** Genes to switch on to solve it. */
  genes: string[]
  lens_hint: string
  /** Niche ids that count as a correct tag. */
  accept: string[]
  /** Correct tags needed to complete the objective. */
  needed: number
  /** Short clue shown when the player tags a spot of the given niche. */
  wrong_clues: Record<string, string>
  finding: Finding
}

export interface LevelSpec {
  level_id: string
  title: string
  paper_citation: string
  paper_doi: string
  data_doi: string
  learning_objective: string
  niches: NicheSpec[]
  gene_info: Record<string, string>
  objectives: Objective[]
  mechanics: {
    player_tools: string[]
    win_condition: string
    fail_condition: string
  }
  takeaway_summary: string
}
