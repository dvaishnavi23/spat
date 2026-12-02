import type { CellRow } from "./types"
import { mulberry32 } from "./random"

const MAX_RENDERED_POINTS = 4000

/**
 * Deterministic stride sample so very large ROIs stay smooth to render and
 * pan/zoom without freezing the tab, while keeping the spatial distribution
 * of the plotted point cloud visually representative.
 */
export function sampleForRender(cells: CellRow[]): CellRow[] {
  if (cells.length <= MAX_RENDERED_POINTS) return cells
  const rand = mulberry32(1234)
  const step = cells.length / MAX_RENDERED_POINTS
  const out: CellRow[] = []
  for (let i = 0; i < MAX_RENDERED_POINTS; i++) {
    const idx = Math.min(cells.length - 1, Math.floor(i * step + rand() * step))
    out.push(cells[idx])
  }
  return out
}
