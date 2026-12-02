/**
 * Synthetic stand-in for a 10x Visium breast-tumor slice (50 x 50 = 2,500 spots).
 * It is NOT real data. The layout is modeled on the co-localizations reported by Wu et al. 2021
 * (iCAFs with lymphocytes, PD-L1/PD-L2+ macrophages beside PD-1+ T cells, myCAFs in invasive cancer).
 * Genes are derived from which cell types are present in each spot, then run through the same
 * pipeline as real data prep (counts -> log1p -> per-gene min-max) and emitted in the same JSON shape.
 */
import type { LevelData, Spot } from '../engine/types'

export const MOCK_GENES = [
  'EPCAM', 'KRT19', 'ACTA2', 'TAGLN', 'CXCL12', 'CXCL14', 'MS4A1', 'CD3D',
  'CD8A', 'PDCD1', 'CXCR4', 'CXCR3', 'CD68', 'CD274', 'PDCD1LG2', 'CXCL10',
] as const
type Gene = (typeof MOCK_GENES)[number]

type CellType = 'cancer' | 'myCAF' | 'iCAF' | 'B' | 'T' | 'mac'
const CELL_TYPES: CellType[] = ['cancer', 'myCAF', 'iCAF', 'B', 'T', 'mac']

/** Mean counts per spot when a cell type fully occupies it. Unlisted genes use the background. */
const PROFILE: Record<CellType, Partial<Record<Gene, number>>> = {
  cancer: { EPCAM: 20, KRT19: 16 },
  myCAF: { ACTA2: 14, TAGLN: 12, CXCL12: 1 },
  iCAF: { CXCL12: 12, CXCL14: 10, ACTA2: 1.5 },
  B: { MS4A1: 12, CXCR4: 4 },
  T: { CD3D: 10, CD8A: 7, PDCD1: 9, CXCR3: 5, CXCR4: 5 },
  mac: { CD68: 12, CD274: 11, PDCD1LG2: 8, CXCL10: 8 },
}
const BACKGROUND = 0.15

export type NicheId = 'cancer' | 'mycaf_front' | 'aggregate' | 'contact' | 'lone_macrophage' | 'stroma'

/** Share of each cell type in a spot of the niche: [cancer, myCAF, iCAF, B, T, mac]. */
const MIX: Record<NicheId, number[]> = {
  cancer: [1.0, 0.04, 0.05, 0, 0, 0],
  mycaf_front: [0.8, 1.0, 0.05, 0, 0, 0],
  stroma: [0, 0.25, 0.35, 0.02, 0.03, 0.03],
  aggregate: [0, 0.05, 0.8, 0.9, 0.85, 0.08],
  contact: [0, 0.05, 0.3, 0.2, 0.8, 0.9],
  lone_macrophage: [0, 0.1, 0.2, 0, 0.05, 1.0],
}

function mulberry32(seed: number): () => number {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), a | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface MockOptions {
  seed?: number
  cols?: number
  rows?: number
  levelId?: string
}

export function generateMockVisium(opts: MockOptions = {}): LevelData {
  const { seed = 11, cols = 50, rows = 50, levelId = 'wu-2021-immune-neighbors' } = opts
  const rng = mulberry32(seed)
  const gauss = () => {
    const u = Math.max(rng(), 1e-12)
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng())
  }
  const makeWobble = () => {
    const waves = Array.from({ length: 3 }, (_, k) => ({
      f: 0.25 + 0.2 * k + 0.1 * rng(),
      th: rng() * Math.PI * 2,
      ph: rng() * Math.PI * 2,
    }))
    return (x: number, y: number) =>
      waves.reduce((s, w) => s + Math.sin(w.f * (x * Math.cos(w.th) + y * Math.sin(w.th)) + w.ph), 0) / 3
  }
  const wobbleEdge = makeWobble()
  const wobbleBand = makeWobble()
  const wobbleAgg = makeWobble()

  const dy = Math.sqrt(3) / 2
  const maxX = cols - 1 + 0.5
  const maxY = (rows - 1) * dy

  // Layout (spot units). Cancer on the left, lymphocyte aggregates on the right, macrophage patches in between.
  const cancer = { cx: 13, cy: 21.2, a: 11.5, b: 12 }
  const aggregates = [
    { cx: 31, cy: 11.5, r: 4.2 },
    { cx: 39.5, cy: 24, r: 4.6 },
    { cx: 32, cy: 35, r: 4.0 },
  ].map((g) => ({ ...g, windows: [rng() * Math.PI * 2, rng() * Math.PI * 2] }))
  const lone = [
    [26.5, 17], [25.5, 28], [20, 37], [19, 5.5], [44, 40], [46, 10],
  ].map(([cx, cy]) => ({ cx, cy, r: 2.3 }))

  const angleDiff = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

  const niches: NicheId[] = []
  const pos: Array<[number, number]> = []
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const px = col + 0.5 * (row & 1)
      const py = row * dy
      pos.push([px, py])

      let niche: NicheId = 'stroma'

      const r = Math.hypot((px - cancer.cx) / cancer.a, (py - cancer.cy) / cancer.b)
      const dEdge = (r - 1) * Math.sqrt(cancer.a * cancer.b) + 1.6 * wobbleEdge(px, py)
      if (dEdge <= 0) {
        niche = dEdge > -3.8 && wobbleBand(px, py) > -0.15 ? 'mycaf_front' : 'cancer'
      } else {
        for (const l of lone) {
          if (Math.hypot(px - l.cx, py - l.cy) < l.r) niche = 'lone_macrophage'
        }
        for (const g of aggregates) {
          const d = Math.hypot(px - g.cx, py - g.cy) + 0.7 * wobbleAgg(px, py)
          if (d < g.r) niche = 'aggregate'
          const ang = Math.atan2(py - g.cy, px - g.cx)
          const inWindow = g.windows.some((w) => angleDiff(ang, w) < 0.6)
          if (inWindow && d >= g.r - 1.6 && d <= g.r + 0.9) niche = 'contact'
        }
      }
      niches.push(niche)
    }
  }

  // Cell-type shares per spot, blurred once with the six neighbours (a real spot mixes its surroundings).
  const index = (row: number, col: number) => row * cols + col
  const shares = niches.map((n) => MIX[n].slice())
  const blurred = shares.map((s, i) => {
    const row = Math.floor(i / cols)
    const col = i % cols
    const odd = row & 1
    const nb: number[] = []
    const cand: Array<[number, number]> = [
      [row, col - 1], [row, col + 1], [row - 1, col - 1 + odd], [row - 1, col + odd], [row + 1, col - 1 + odd], [row + 1, col + odd],
    ]
    for (const [rr, cc] of cand) if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) nb.push(index(rr, cc))
    return s.map((v, k) => 0.7 * v + 0.3 * (nb.reduce((a, j) => a + shares[j][k], 0) / nb.length))
  })

  const barcodes = new Set<string>()
  const barcode = () => {
    for (;;) {
      let s = ''
      for (let i = 0; i < 16; i++) s += 'ACGT'[Math.floor(rng() * 4)]
      s += '-1'
      if (!barcodes.has(s)) {
        barcodes.add(s)
        return s
      }
    }
  }
  const poisson = (lambda: number) => {
    if (lambda > 30) return Math.max(0, Math.round(lambda + Math.sqrt(lambda) * gauss()))
    const L = Math.exp(-lambda)
    let k = 0
    let p = 1
    do {
      k++
      p *= rng()
    } while (p > L)
    return k - 1
  }

  const raw = blurred.map((share) => {
    const depth = Math.exp(0.25 * gauss())
    return MOCK_GENES.map((g) => {
      let mean = BACKGROUND
      CELL_TYPES.forEach((ct, k) => {
        mean += share[k] * (PROFILE[ct][g] ?? 0)
      })
      return poisson(mean * depth)
    })
  })

  // log1p, then min-max per gene so the frontend can map values straight to brightness.
  const geneCount = MOCK_GENES.length
  const lo = new Array<number>(geneCount).fill(Infinity)
  const hi = new Array<number>(geneCount).fill(-Infinity)
  const logged = raw.map((row) =>
    row.map((c, g) => {
      const v = Math.log1p(c)
      if (v < lo[g]) lo[g] = v
      if (v > hi[g]) hi[g] = v
      return v
    }),
  )

  const spots: Spot[] = niches.map((niche, i) => ({
    id: barcode(),
    row: Math.floor(i / cols),
    col: i % cols,
    x: Number((pos[i][0] / maxX).toFixed(4)),
    y: Number((pos[i][1] / maxY).toFixed(4)),
    ground_truth_niche: niche,
    expr: logged[i].map((v, g) => {
      const span = hi[g] - lo[g]
      return span > 0 ? Number(((v - lo[g]) / span).toFixed(3)) : 0
    }),
  }))

  return { level_id: levelId, genes: [...MOCK_GENES], spots }
}
