// Cell-type palette: distinct, colorblind-conscious hues for scatter/legend/tray.
export const CELL_TYPE_PALETTE = [
  "#5ec8b8", // teal
  "#e8a13a", // amber
  "#c084fc", // violet
  "#f06a6a", // coral
  "#7dd3fc", // sky
  "#a3e635", // lime
  "#f472b6", // pink
  "#fbbf24", // gold
  "#93c5fd", // blue
  "#fb923c", // orange
]

// Edge palette: visually distinct from the cell-type palette above, used for
// pairwise interaction lines + their satellites in the mind map.
export const EDGE_PALETTE = [
  "#38bdf8", // cyan-blue
  "#f97316", // burnt orange
  "#a78bfa", // purple
  "#4ade80", // green
  "#fb7185", // rose
  "#facc15", // yellow
]

export function colorForCellType(cellType: string, allTypes: string[]): string {
  const idx = allTypes.indexOf(cellType)
  if (idx === -1) return CELL_TYPE_PALETTE[0]
  return CELL_TYPE_PALETTE[idx % CELL_TYPE_PALETTE.length]
}

export function colorForEdge(index: number): string {
  return EDGE_PALETTE[index % EDGE_PALETTE.length]
}
