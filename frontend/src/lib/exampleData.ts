import type { RawRow, RoiContext } from "./types"
import { mulberry32 } from "./random"

function gaussian(rand: () => number, mean: number, sd: number): number {
  const u1 = Math.max(rand(), 1e-9)
  const u2 = rand()
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
  return mean + z * sd
}

interface ClusterSpec {
  cellType: string
  n: number
  cx: number
  cy: number
  sd: number
}

interface RoiSpec {
  id: string
  tissue: string
  region: string
  size: number
  clusters: ClusterSpec[]
  backgroundTypes: { cellType: string; n: number }[]
}

function buildRoi(rand: () => number, spec: RoiSpec): RawRow[] {
  const rows: RawRow[] = []
  let cellId = 0

  for (const cluster of spec.clusters) {
    for (let i = 0; i < cluster.n; i++) {
      const x = clamp(gaussian(rand, cluster.cx, cluster.sd), 0, spec.size)
      const y = clamp(gaussian(rand, cluster.cy, cluster.sd), 0, spec.size)
      rows.push({
        cell_id: String(cellId++),
        centroid_x: x.toFixed(2),
        centroid_y: y.toFixed(2),
        cell_type: cluster.cellType,
        roi_id: spec.id,
      })
    }
  }

  for (const bg of spec.backgroundTypes) {
    for (let i = 0; i < bg.n; i++) {
      const x = rand() * spec.size
      const y = rand() * spec.size
      rows.push({
        cell_id: String(cellId++),
        centroid_x: x.toFixed(2),
        centroid_y: y.toFixed(2),
        cell_type: bg.cellType,
        roi_id: spec.id,
      })
    }
  }

  return rows
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}

export interface ExampleDataset {
  rows: RawRow[]
  contexts: Record<string, RoiContext>
}

/** Generates synthetic multi-ROI IMC-like cell data client-side, with a
 * spatial structure deliberately built to produce interesting hotspots and
 * co-localization/segregation signal when explored. */
export function generateExampleDataset(seed = 42): ExampleDataset {
  const rand = mulberry32(seed)
  const size = 1000

  const specs: RoiSpec[] = [
    {
      id: "ROI-01",
      tissue: "Lymph node",
      region: "Paracortex",
      size,
      clusters: [
        // T cells and dendritic cells co-mingle in the paracortex (co-localized)
        { cellType: "T cell", n: 260, cx: 350, cy: 500, sd: 160 },
        { cellType: "Dendritic cell", n: 90, cx: 370, cy: 480, sd: 150 },
        // B cells form a distinct follicle, segregated from the T zone
        { cellType: "B cell", n: 220, cx: 780, cy: 250, sd: 90 },
      ],
      backgroundTypes: [
        { cellType: "Macrophage", n: 70 },
        { cellType: "Stromal cell", n: 60 },
      ],
    },
    {
      id: "ROI-02",
      tissue: "Lymph node",
      region: "Germinal center",
      size,
      clusters: [
        // dense B cell germinal center hotspot
        { cellType: "B cell", n: 320, cx: 500, cy: 500, sd: 95 },
        // Tfh cells ring/overlap the GC (co-localized with B)
        { cellType: "Tfh cell", n: 110, cx: 520, cy: 470, sd: 130 },
        { cellType: "Dendritic cell", n: 60, cx: 500, cy: 500, sd: 110 },
      ],
      backgroundTypes: [
        { cellType: "Macrophage", n: 50 },
      ],
    },
    {
      id: "ROI-03",
      tissue: "Tumor",
      region: "Invasive margin",
      size,
      clusters: [
        // tumor core cluster, dense center
        { cellType: "Tumor cell", n: 300, cx: 350, cy: 350, sd: 150 },
        // T cells infiltrate mostly at the margin (edge-enriched), away from core
        { cellType: "T cell", n: 150, cx: 750, cy: 700, sd: 220 },
        { cellType: "Cytotoxic T cell", n: 90, cx: 800, cy: 750, sd: 180 },
        // macrophages scattered throughout, near tumor
        { cellType: "Macrophage", n: 120, cx: 450, cy: 450, sd: 260 },
      ],
      backgroundTypes: [
        { cellType: "Stromal cell", n: 80 },
      ],
    },
  ]

  const rows: RawRow[] = []
  const contexts: Record<string, RoiContext> = {}
  for (const spec of specs) {
    rows.push(...buildRoi(rand, spec))
    contexts[spec.id] = { tissue: spec.tissue, region: spec.region }
  }

  return { rows, contexts }
}

export const EXAMPLE_HEADERS = ["cell_id", "centroid_x", "centroid_y", "cell_type", "roi_id"]
