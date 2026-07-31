import { colorForEdge } from "@/lib/colors"
import type { LiteratureResult } from "@/lib/types"

interface DetailPanelProps {
  result: LiteratureResult | null
  selected: { edgeIndex: number; patternIndex: number } | null
}

export function DetailPanel({ result, selected }: DetailPanelProps) {
  if (!result || !selected) {
    return (
      <div className="rounded-lg border border-dashed border-panel-border p-4 text-sm text-muted-foreground">
        Hover, focus, or tap a satellite in the network above to see its mechanism and source here.
      </div>
    )
  }

  const edge = result.edges[selected.edgeIndex]
  const pattern = edge?.patterns[selected.patternIndex]
  if (!edge || !pattern) return null

  const color = colorForEdge(selected.edgeIndex)

  return (
    <div
      className="rounded-lg border p-4"
      style={{ borderColor: color, backgroundColor: `${color}14` }}
    >
      <div className="mb-1 flex items-center gap-2">
        <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} aria-hidden />
        <span className="font-mono text-sm font-medium" style={{ color }}>
          {pattern.label}
        </span>
        <span className="text-xs text-muted-foreground">
          {edge.pair[0]} &harr; {edge.pair[1]}
        </span>
      </div>
      <p className="text-sm text-foreground/90">{pattern.mechanism}</p>
      {pattern.source && (
        <p className="mt-2 text-xs text-muted-foreground">Source: {pattern.source}</p>
      )}
    </div>
  )
}
