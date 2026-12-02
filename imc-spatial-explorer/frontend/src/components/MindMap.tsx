import { useMemo } from "react"
import { motion } from "framer-motion"
import { colorForCellType, colorForEdge } from "@/lib/colors"
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion"
import type { LiteratureResult } from "@/lib/types"

interface MindMapProps {
  placedTypes: string[]
  cellTypes: string[]
  result: LiteratureResult | null
  selected: { edgeIndex: number; patternIndex: number } | null
  onSelect: (selection: { edgeIndex: number; patternIndex: number } | null) => void
}

const SIZE = 480
const CENTER = SIZE / 2
const NODE_RADIUS = SIZE * 0.32
const NODE_R = 26
const SATELLITE_R = 19

function polygonPoint(index: number, count: number) {
  const angle = -90 + (index * 360) / count
  const rad = (angle * Math.PI) / 180
  return {
    x: CENTER + NODE_RADIUS * Math.cos(rad),
    y: CENTER + NODE_RADIUS * Math.sin(rad),
  }
}

export function MindMap({ placedTypes, cellTypes, result, selected, onSelect }: MindMapProps) {
  const reducedMotion = usePrefersReducedMotion()

  const nodes = useMemo(
    () => placedTypes.map((type, i) => ({ type, ...polygonPoint(i, placedTypes.length) })),
    [placedTypes]
  )

  const edges = useMemo(() => {
    const list: { a: string; b: string; ax: number; ay: number; bx: number; by: number }[] = []
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        list.push({ a: nodes[i].type, b: nodes[j].type, ax: nodes[i].x, ay: nodes[i].y, bx: nodes[j].x, by: nodes[j].y })
      }
    }
    return list
  }, [nodes])

  return (
    <div className="rounded-lg border border-panel-border bg-panel/60 p-3">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-auto w-full" role="img" aria-label="Cell type interaction network">
        {edges.map((edge, edgeIndex) => {
          const edgeColor = colorForEdge(edgeIndex)
          const literatureEdge = result?.edges.find(
            (e) =>
              (e.pair[0] === edge.a && e.pair[1] === edge.b) || (e.pair[0] === edge.b && e.pair[1] === edge.a)
          )
          const patterns = literatureEdge?.patterns ?? []

          const midX = (edge.ax + edge.bx) / 2
          const midY = (edge.ay + edge.by) / 2
          const outX = midX - CENTER
          const outY = midY - CENTER
          const outLen = Math.hypot(outX, outY) || 1
          const outDirX = outX / outLen
          const outDirY = outY / outLen
          const perpX = -outDirY
          const perpY = outDirX
          const baseOffset = 46

          return (
            <g key={`${edge.a}-${edge.b}`}>
              <line
                x1={edge.ax}
                y1={edge.ay}
                x2={edge.bx}
                y2={edge.by}
                stroke={edgeColor}
                strokeWidth={2}
                strokeOpacity={0.55}
              />
              {patterns.map((pattern, patternIndex) => {
                const spread = (patternIndex - (patterns.length - 1) / 2) * (SATELLITE_R * 2.1)
                const sx = midX + outDirX * baseOffset + perpX * spread
                const sy = midY + outDirY * baseOffset + perpY * spread
                const isSelected = selected?.edgeIndex === edgeIndex && selected?.patternIndex === patternIndex

                return (
                  <motion.g
                    key={pattern.label + patternIndex}
                    tabIndex={0}
                    role="button"
                    aria-label={`${edge.a} and ${edge.b}: ${pattern.label}`}
                    onMouseEnter={() => onSelect({ edgeIndex, patternIndex })}
                    onFocus={() => onSelect({ edgeIndex, patternIndex })}
                    onClick={() => onSelect({ edgeIndex, patternIndex })}
                    initial={reducedMotion ? undefined : { opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{
                      duration: 0.35,
                      delay: reducedMotion ? 0 : edgeIndex * 0.15 + patternIndex * 0.08,
                      ease: [0.34, 1.56, 0.64, 1],
                    }}
                    style={{ cursor: "pointer", outline: "none", transformOrigin: `${sx}px ${sy}px` }}
                    className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <circle
                      cx={sx}
                      cy={sy}
                      r={SATELLITE_R}
                      fill={edgeColor}
                      fillOpacity={isSelected ? 0.35 : 0.18}
                      stroke={edgeColor}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    <text
                      x={sx}
                      y={sy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={8.5}
                      fontFamily="var(--font-mono)"
                      fill={edgeColor}
                      className="select-none"
                    >
                      {pattern.label}
                    </text>
                  </motion.g>
                )
              })}
            </g>
          )
        })}

        {nodes.map((node) => (
          <g key={node.type}>
            <circle
              cx={node.x}
              cy={node.y}
              r={NODE_R}
              fill={colorForCellType(node.type, cellTypes)}
              fillOpacity={0.9}
              stroke="var(--color-background)"
              strokeWidth={3}
            />
            <text
              x={node.x}
              y={node.y + NODE_R + 16}
              textAnchor="middle"
              fontSize={12}
              fontFamily="var(--font-sans)"
              fill="currentColor"
              className="fill-foreground select-none"
            >
              {node.type}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}
