import type { CellRow, HotspotRegion } from "./types"

const GRID_SIZE = 5
const DENSITY_THRESHOLD = 0.1 // >10% of ROI's total cells in a bin flags it

interface Bin {
  row: number
  col: number
  cells: CellRow[]
}

/**
 * Bins the ROI into a 5x5 grid, flags bins holding >10% of total cells,
 * merges adjacent flagged bins via flood fill, and returns one overlay
 * region per merged cluster with its dominant cell type and cell share.
 */
export function computeHotspots(cells: CellRow[]): HotspotRegion[] {
  if (cells.length === 0) return []

  const xs = cells.map((c) => c.x)
  const ys = cells.map((c) => c.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const spanX = Math.max(maxX - minX, 1e-6)
  const spanY = Math.max(maxY - minY, 1e-6)

  const cellW = spanX / GRID_SIZE
  const cellH = spanY / GRID_SIZE

  const bins: Bin[][] = Array.from({ length: GRID_SIZE }, (_, r) =>
    Array.from({ length: GRID_SIZE }, (_, c) => ({ row: r, col: c, cells: [] }))
  )

  for (const cell of cells) {
    let col = Math.floor((cell.x - minX) / cellW)
    let row = Math.floor((cell.y - minY) / cellH)
    col = Math.min(GRID_SIZE - 1, Math.max(0, col))
    row = Math.min(GRID_SIZE - 1, Math.max(0, row))
    bins[row][col].cells.push(cell)
  }

  const total = cells.length
  const threshold = total * DENSITY_THRESHOLD
  const flagged: boolean[][] = bins.map((row) => row.map((b) => b.cells.length > threshold))

  const visited: boolean[][] = Array.from({ length: GRID_SIZE }, () =>
    Array(GRID_SIZE).fill(false)
  )
  const regions: HotspotRegion[] = []
  let regionIdx = 0

  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (!flagged[r][c] || visited[r][c]) continue

      // flood fill (4-connectivity) over adjacent flagged bins
      const stack = [[r, c]]
      visited[r][c] = true
      const members: [number, number][] = []
      while (stack.length) {
        const [cr, cc] = stack.pop()!
        members.push([cr, cc])
        const neighbors = [
          [cr - 1, cc],
          [cr + 1, cc],
          [cr, cc - 1],
          [cr, cc + 1],
        ]
        for (const [nr, nc] of neighbors) {
          if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue
          if (visited[nr][nc] || !flagged[nr][nc]) continue
          visited[nr][nc] = true
          stack.push([nr, nc])
        }
      }

      const rows = members.map(([mr]) => mr)
      const cols = members.map(([, mc]) => mc)
      const rowMin = Math.min(...rows)
      const rowMax = Math.max(...rows)
      const colMin = Math.min(...cols)
      const colMax = Math.max(...cols)

      const regionCells = members.flatMap(([mr, mc]) => bins[mr][mc].cells)
      const typeCounts = new Map<string, number>()
      for (const cell of regionCells) {
        typeCounts.set(cell.cellType, (typeCounts.get(cell.cellType) ?? 0) + 1)
      }
      let dominantType = ""
      let dominantCount = -1
      for (const [type, count] of typeCounts) {
        if (count > dominantCount) {
          dominantType = type
          dominantCount = count
        }
      }

      regions.push({
        id: `hotspot-${regionIdx++}`,
        x1: minX + colMin * cellW,
        x2: minX + (colMax + 1) * cellW,
        y1: minY + rowMin * cellH,
        y2: minY + (rowMax + 1) * cellH,
        cellCount: regionCells.length,
        pctOfRoi: (regionCells.length / total) * 100,
        dominantType,
      })
    }
  }

  return regions
}
