import type { Spot } from '../engine/types'

/** Vertical spacing between rows, in spot widths. */
export const ROW_STEP = Math.sqrt(3) / 2
/** Circumradius of a pointy-top hexagon whose width is one spot spacing. */
export const HEX_R = 1 / Math.sqrt(3)

/**
 * World position of each spot in spot-spacing units (dx = 1).
 * Odd rows are shifted right by dx * 0.5; rows are dx * sqrt(3) / 2 apart.
 */
export function worldCoords(spots: Spot[]): Float32Array {
  const out = new Float32Array(spots.length * 2)
  spots.forEach((s, i) => {
    out[2 * i] = s.col + 0.5 * (s.row & 1)
    out[2 * i + 1] = s.row * ROW_STEP
  })
  return out
}

export function worldBounds(coords: Float32Array) {
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (let i = 0; i < coords.length; i += 2) {
    minX = Math.min(minX, coords[i])
    maxX = Math.max(maxX, coords[i])
    minY = Math.min(minY, coords[i + 1])
    maxY = Math.max(maxY, coords[i + 1])
  }
  return { minX: minX - 0.6, minY: minY - 0.6, maxX: maxX + 0.6, maxY: maxY + 0.6 }
}
