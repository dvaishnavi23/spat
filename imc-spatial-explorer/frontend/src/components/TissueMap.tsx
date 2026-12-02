import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { computeHotspots } from "@/lib/hotspots"
import { sampleForRender } from "@/lib/sampling"
import { colorForCellType } from "@/lib/colors"
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion"
import type { CellRow } from "@/lib/types"

interface TissueMapProps {
  cells: CellRow[]
  cellTypes: string[]
  roiId: string
}

const PADDING_FRACTION = 0.06
const VIEW_SIZE = 1000

export function TissueMap({ cells, cellTypes, roiId }: TissueMapProps) {
  const reducedMotion = usePrefersReducedMotion()
  const [hoveredHotspot, setHoveredHotspot] = useState<string | null>(null)

  const extent = useMemo(() => {
    if (cells.length === 0) return { minX: 0, maxX: 1, minY: 0, maxY: 1 }
    const xs = cells.map((c) => c.x)
    const ys = cells.map((c) => c.y)
    return {
      minX: Math.min(...xs),
      maxX: Math.max(...xs),
      minY: Math.min(...ys),
      maxY: Math.max(...ys),
    }
  }, [cells])

  const spanX = Math.max(extent.maxX - extent.minX, 1e-6)
  const spanY = Math.max(extent.maxY - extent.minY, 1e-6)
  const padX = spanX * PADDING_FRACTION
  const padY = spanY * PADDING_FRACTION

  const toSvgX = (x: number) =>
    ((x - extent.minX + padX) / (spanX + 2 * padX)) * VIEW_SIZE
  const toSvgY = (y: number) =>
    ((y - extent.minY + padY) / (spanY + 2 * padY)) * VIEW_SIZE
  const scaleLen = (v: number) => (v / (spanX + 2 * padX)) * VIEW_SIZE
  const scaleLenY = (v: number) => (v / (spanY + 2 * padY)) * VIEW_SIZE

  const rendered = useMemo(() => sampleForRender(cells), [cells])
  const hotspots = useMemo(() => computeHotspots(cells), [cells])
  const aspect = (spanY + 2 * padY) / (spanX + 2 * padX)

  return (
    <div className="viewport-texture rounded-lg border border-panel-border bg-panel/60 p-3">
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {cells.length.toLocaleString()} cells
          {rendered.length < cells.length ? ` · rendering ${rendered.length.toLocaleString()} sampled` : ""}
        </span>
        <span className="font-mono">
          x [{extent.minX.toFixed(0)}, {extent.maxX.toFixed(0)}] · y [{extent.minY.toFixed(0)}, {extent.maxY.toFixed(0)}]
        </span>
      </div>
      <div className="w-full overflow-hidden rounded-md border border-panel-border/70 bg-[#0a0910]">
        <svg
          viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE * aspect}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Tissue map for ${roiId} showing ${cells.length} cells across ${cellTypes.length} cell types`}
        >
          <motion.g
            key={roiId}
            initial={reducedMotion ? undefined : { opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            style={{ transformOrigin: "center" }}
          >
            {rendered.map((cell, i) => (
              <circle
                key={i}
                cx={toSvgX(cell.x)}
                cy={toSvgY(cell.y)}
                r={2.2}
                fill={colorForCellType(cell.cellType, cellTypes)}
                fillOpacity={0.82}
              />
            ))}
          </motion.g>

          {hotspots.map((h, i) => {
            const x = toSvgX(h.x1)
            const y = toSvgY(h.y1)
            const w = scaleLen(h.x2 - h.x1)
            const hgt = scaleLenY(h.y2 - h.y1)
            const isHovered = hoveredHotspot === h.id
            return (
              <motion.g
                key={h.id}
                tabIndex={0}
                role="button"
                aria-label={`Hotspot: ${h.pctOfRoi.toFixed(0)}% of cells, dominant type ${h.dominantType}`}
                onMouseEnter={() => setHoveredHotspot(h.id)}
                onMouseLeave={() => setHoveredHotspot(null)}
                onFocus={() => setHoveredHotspot(h.id)}
                onBlur={() => setHoveredHotspot(null)}
                initial={reducedMotion ? undefined : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  duration: 0.4,
                  delay: reducedMotion ? 0 : 0.15 + i * 0.08,
                  ease: [0.34, 1.56, 0.64, 1],
                }}
                style={{ transformOrigin: `${x + w / 2}px ${y + hgt / 2}px`, cursor: "pointer", outline: "none" }}
                className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={hgt}
                  rx={6}
                  fill={colorForCellType(h.dominantType, cellTypes)}
                  fillOpacity={isHovered ? 0.22 : 0.12}
                  stroke={colorForCellType(h.dominantType, cellTypes)}
                  strokeOpacity={isHovered ? 1 : 0.7}
                  strokeWidth={isHovered ? 2 : 1.4}
                  strokeDasharray="6 5"
                />
                <text
                  x={x + 8}
                  y={y + 18}
                  fontSize={13}
                  fontFamily="var(--font-mono)"
                  fill={colorForCellType(h.dominantType, cellTypes)}
                  className="select-none"
                >
                  {h.pctOfRoi.toFixed(0)}% · {h.dominantType}
                </text>
              </motion.g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
