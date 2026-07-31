export interface CellRow {
  x: number
  y: number
  cellType: string
  roiId: string
}

export interface RoiContext {
  tissue: string
  region: string
}

export interface RoiGroup {
  id: string
  cells: CellRow[]
  cellTypes: string[]
}

export interface ColumnMapping {
  x: string
  y: string
  cellType: string
  roiId: string
}

export interface RawRow {
  [key: string]: string
}

export interface ParsedCsv {
  headers: string[]
  rows: RawRow[]
}

export interface HotspotRegion {
  id: string
  x1: number
  x2: number
  y1: number
  y2: number
  cellCount: number
  pctOfRoi: number
  dominantType: string
}

export interface PairwiseNnStat {
  typeA: string
  typeB: string
  observed: number
  expected: number
  ratio: number
  verdict: "co-localized" | "segregated" | "random"
}

export interface EdgeCoreStat {
  cellType: string
  edgeFraction: number
  baselineEdgeFraction: number
  ratio: number
  verdict: "edge-enriched" | "core-enriched" | "even"
}

export interface SpatialStats {
  pairwise: PairwiseNnStat[]
  edgeCore: EdgeCoreStat[]
  sampledPerType: Record<string, number>
}

export interface MarkerDefinitions {
  [cellType: string]: string
}

export interface LiteraturePattern {
  label: string
  mechanism: string
  source: string
}

export interface LiteratureEdge {
  pair: [string, string]
  patterns: LiteraturePattern[]
}

export interface LiteratureResult {
  edges: LiteratureEdge[]
  /** True when the backend had no ANTHROPIC_API_KEY configured and returned illustrative demo data instead. */
  demo?: boolean
}
