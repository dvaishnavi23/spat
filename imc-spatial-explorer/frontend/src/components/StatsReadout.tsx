import { colorForCellType } from "@/lib/colors"
import type { SpatialStats } from "@/lib/types"

interface StatsReadoutProps {
  stats: SpatialStats
  cellTypes: string[]
}

const VERDICT_STYLE: Record<string, string> = {
  "co-localized": "text-accent-soft",
  segregated: "text-[#f06a6a]",
  random: "text-muted-foreground",
  "edge-enriched": "text-[#e8a13a]",
  "core-enriched": "text-accent-soft",
  even: "text-muted-foreground",
}

export function StatsReadout({ stats, cellTypes }: StatsReadoutProps) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-panel-border bg-panel/60 p-4 font-mono text-xs">
      <div>
        <h3 className="mb-1 font-sans text-sm font-medium text-foreground">Pairwise nearest-neighbor</h3>
        <p className="mb-2 font-sans text-[11px] text-muted-foreground">
          Observed vs. label-shuffled expectation ({Object.values(stats.sampledPerType)[0] ? "sampled" : ""}
          , ~10 permutations). A lightweight approximation, not a rigorous statistical test — no p-value.
        </p>
        <div className="flex flex-col gap-1.5">
          {stats.pairwise.map((p) => (
            <div key={`${p.typeA}-${p.typeB}`} className="flex flex-wrap items-center gap-2">
              <span style={{ color: colorForCellType(p.typeA, cellTypes) }}>{p.typeA}</span>
              <span className="text-muted-foreground">↔</span>
              <span style={{ color: colorForCellType(p.typeB, cellTypes) }}>{p.typeB}</span>
              <span className="text-muted-foreground">
                obs {p.observed.toFixed(1)} / exp {p.expected.toFixed(1)} (×{p.ratio.toFixed(2)})
              </span>
              <span className={VERDICT_STYLE[p.verdict]}>{p.verdict.replace("-", " ")}</span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-1 font-sans text-sm font-medium text-foreground">Edge vs. core distribution</h3>
        <p className="mb-2 font-sans text-[11px] text-muted-foreground">
          Share of each type's cells in the outer 30% radial band vs. the ROI baseline.
        </p>
        <div className="flex flex-col gap-1.5">
          {stats.edgeCore.map((e) => (
            <div key={e.cellType} className="flex flex-wrap items-center gap-2">
              <span style={{ color: colorForCellType(e.cellType, cellTypes) }}>{e.cellType}</span>
              <span className="text-muted-foreground">
                edge {(e.edgeFraction * 100).toFixed(0)}% vs. baseline {(e.baselineEdgeFraction * 100).toFixed(0)}%
                (×{e.ratio.toFixed(2)})
              </span>
              <span className={VERDICT_STYLE[e.verdict]}>{e.verdict.replace("-", " ")}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="text-[11px] font-sans text-muted-foreground">
        Sampled per type: {Object.entries(stats.sampledPerType).map(([t, n]) => `${t} (${n})`).join(", ")}
      </div>
    </div>
  )
}
