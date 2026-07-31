import type { CellRow, EdgeCoreStat, PairwiseNnStat, SpatialStats } from "./types"
import { mulberry32 } from "./random"

const SAMPLE_CAP = 400
const PERMUTATIONS = 10
const CO_LOCALIZED_THRESHOLD = 0.85
const SEGREGATED_THRESHOLD = 1.15
const EDGE_ZONE_FRACTION = 0.3
const EDGE_ENRICHED_THRESHOLD = 1.2
const CORE_ENRICHED_THRESHOLD = 0.8

interface Point {
  x: number
  y: number
}

/** Deterministically samples down to `cap` items so large ROIs stay fast. */
function sample<T>(items: T[], cap: number, rand: () => number): T[] {
  if (items.length <= cap) return items
  const pool = [...items]
  // partial Fisher-Yates, just enough to pull `cap` random items
  for (let i = pool.length - 1; i > pool.length - 1 - cap && i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(pool.length - cap)
}

function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** Average nearest-neighbor distance from every point in `from` to the closest point in `to`. */
function meanNearestNeighbor(from: Point[], to: Point[]): number {
  if (from.length === 0 || to.length === 0) return NaN
  let sum = 0
  for (const p of from) {
    let best = Infinity
    for (const q of to) {
      const d = dist(p, q)
      if (d < best) best = d
    }
    sum += best
  }
  return sum / from.length
}

function verdictForRatio(ratio: number): PairwiseNnStat["verdict"] {
  if (ratio < CO_LOCALIZED_THRESHOLD) return "co-localized"
  if (ratio > SEGREGATED_THRESHOLD) return "segregated"
  return "random"
}

/**
 * Pairwise nearest-neighbor permutation test between two cell type point
 * sets. This is a lightweight approximation, not a rigorous statistical
 * test: the null distribution comes from ~10 label shuffles (not hundreds
 * or thousands), so there is no real p-value here, only a directional
 * "closer/farther/similar to chance" read. Communicate it as such in the UI.
 */
function pairwiseNearestNeighborTest(
  aPoints: Point[],
  bPoints: Point[],
  rand: () => number
): { observed: number; expected: number; ratio: number } {
  const observed = meanNearestNeighbor(aPoints, bPoints)

  const pooled = [...aPoints, ...bPoints]
  const nA = aPoints.length
  const expectedSamples: number[] = []

  for (let p = 0; p < PERMUTATIONS; p++) {
    const shuffled = [...pooled]
    // Fisher-Yates shuffle of pooled coordinates, then re-split into groups
    // of the original sizes -> preserves group sizes, randomizes labels.
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1))
      ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
    }
    const shuffledA = shuffled.slice(0, nA)
    const shuffledB = shuffled.slice(nA)
    expectedSamples.push(meanNearestNeighbor(shuffledA, shuffledB))
  }

  const expected = expectedSamples.reduce((s, v) => s + v, 0) / expectedSamples.length
  const ratio = expected === 0 ? 1 : observed / expected
  return { observed, expected, ratio }
}

function edgeCoreVerdict(ratio: number): EdgeCoreStat["verdict"] {
  if (ratio > EDGE_ENRICHED_THRESHOLD) return "edge-enriched"
  if (ratio < CORE_ENRICHED_THRESHOLD) return "core-enriched"
  return "even"
}

/**
 * Computes pairwise nearest-neighbor and edge-vs-core stats for the
 * selected cell types within one ROI, using the real uploaded coordinates.
 */
export function computeSpatialStats(
  allRoiCells: CellRow[],
  selectedTypes: string[],
  seed = 7
): SpatialStats {
  const rand = mulberry32(seed)

  const byType = new Map<string, CellRow[]>()
  for (const type of selectedTypes) {
    byType.set(
      type,
      allRoiCells.filter((c) => c.cellType === type)
    )
  }

  const sampledPerType: Record<string, number> = {}
  const sampledByType = new Map<string, Point[]>()
  for (const type of selectedTypes) {
    const cells = byType.get(type) ?? []
    const sampled = sample(cells, SAMPLE_CAP, rand)
    sampledPerType[type] = sampled.length
    sampledByType.set(
      type,
      sampled.map((c) => ({ x: c.x, y: c.y }))
    )
  }

  // a. pairwise nearest-neighbor test for every pair among selected types
  const pairwise: PairwiseNnStat[] = []
  for (let i = 0; i < selectedTypes.length; i++) {
    for (let j = i + 1; j < selectedTypes.length; j++) {
      const typeA = selectedTypes[i]
      const typeB = selectedTypes[j]
      const aPoints = sampledByType.get(typeA) ?? []
      const bPoints = sampledByType.get(typeB) ?? []
      if (aPoints.length === 0 || bPoints.length === 0) continue
      const { observed, expected, ratio } = pairwiseNearestNeighborTest(aPoints, bPoints, rand)
      pairwise.push({ typeA, typeB, observed, expected, ratio, verdict: verdictForRatio(ratio) })
    }
  }

  // b. edge-vs-core distribution
  const allX = allRoiCells.map((c) => c.x)
  const allY = allRoiCells.map((c) => c.y)
  const centroidX = allX.reduce((s, v) => s + v, 0) / (allX.length || 1)
  const centroidY = allY.reduce((s, v) => s + v, 0) / (allY.length || 1)
  const radii = allRoiCells.map((c) => Math.hypot(c.x - centroidX, c.y - centroidY))
  const maxRadius = Math.max(...radii, 1e-6)
  const edgeRadiusThreshold = maxRadius * (1 - EDGE_ZONE_FRACTION)

  const isEdge = (c: CellRow) => Math.hypot(c.x - centroidX, c.y - centroidY) >= edgeRadiusThreshold
  const roiEdgeCount = allRoiCells.filter(isEdge).length
  const baselineEdgeFraction = roiEdgeCount / (allRoiCells.length || 1)

  const edgeCore: EdgeCoreStat[] = []
  for (const type of selectedTypes) {
    const cells = byType.get(type) ?? []
    if (cells.length === 0) continue
    const edgeCount = cells.filter(isEdge).length
    const edgeFraction = edgeCount / cells.length
    const ratio = baselineEdgeFraction === 0 ? 1 : edgeFraction / baselineEdgeFraction
    edgeCore.push({
      cellType: type,
      edgeFraction,
      baselineEdgeFraction,
      ratio,
      verdict: edgeCoreVerdict(ratio),
    })
  }

  return { pairwise, edgeCore, sampledPerType }
}
