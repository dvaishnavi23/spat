import { visibleNiche, type GameContext, type GameState } from '../engine/simulation'

interface Props {
  ctx: GameContext
  state: GameState
  index: number | null
}

/** Real-time gene expression bars for the spot under the cursor. */
export default function SpotInspector({ ctx, state, index }: Props) {
  if (index === null) return null
  const spot = ctx.level.spots[index]
  // The niche name is only shown once the player has earned that niche, so the discovery is theirs.
  const shown = visibleNiche(ctx, state, index)
  const niche = shown ? ctx.spec.niches.find((n) => n.id === shown) : null
  return (
    <div
      className="pointer-events-none absolute right-3 top-3 w-52 rounded-lg border border-slate-700 bg-slate-950/90 p-2 text-xs shadow-lg"
      data-testid="inspector"
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] text-slate-400">{spot.id.slice(0, 10)}…</span>
        <span className="truncate font-medium" style={{ color: niche?.color ?? '#94a3b8' }}>
          {niche ? niche.name : 'Unidentified'}
        </span>
      </div>
      <ul className="space-y-0.5">
        {ctx.level.genes.map((gene, g) => (
          <li key={gene} className="flex items-center gap-1.5">
            <span className="w-14 font-mono text-[10px] text-slate-300">{gene}</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-sm bg-slate-800">
              <span className="block h-full bg-sky-400" style={{ width: `${Math.round(spot.expr[g] * 100)}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
