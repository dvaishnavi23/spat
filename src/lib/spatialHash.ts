/** Uniform-grid spatial hash for sub-millisecond nearest-spot lookup under the mouse. */
export class SpatialHash {
  private cells = new Map<number, number[]>()
  private readonly offset = 64

  constructor(
    private readonly points: Float32Array, // x0, y0, x1, y1, ... in world units
    private readonly cellSize = 1,
  ) {
    for (let i = 0; i < points.length / 2; i++) {
      const key = this.key(points[2 * i], points[2 * i + 1])
      const bucket = this.cells.get(key)
      if (bucket) bucket.push(i)
      else this.cells.set(key, [i])
    }
  }

  private key(x: number, y: number): number {
    return (Math.floor(x / this.cellSize) + this.offset) * 4096 + (Math.floor(y / this.cellSize) + this.offset)
  }

  /** Index of the nearest point within `maxDist` of (x, y), or -1. */
  nearest(x: number, y: number, maxDist: number): number {
    const cx = Math.floor(x / this.cellSize)
    const cy = Math.floor(y / this.cellSize)
    let best = -1
    let bestD = maxDist * maxDist
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const bucket = this.cells.get((cx + dx + this.offset) * 4096 + (cy + dy + this.offset))
        if (!bucket) continue
        for (const i of bucket) {
          const ex = this.points[2 * i] - x
          const ey = this.points[2 * i + 1] - y
          const d = ex * ex + ey * ey
          if (d <= bestD) {
            bestD = d
            best = i
          }
        }
      }
    }
    return best
  }
}
