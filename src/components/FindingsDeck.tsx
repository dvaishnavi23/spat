import type { GameContext, GameState } from '../engine/simulation'

interface Props {
  ctx: GameContext
  state: GameState
  onOpen: (objectiveIndex: number) => void
  onHowTo: () => void
}

/** Bottom dock: one card per objective. Finished cards reopen the paper finding the player unlocked. */
export default function FindingsDeck({ ctx, state, onOpen, onHowTo }: Props) {
  return (
    <footer className="flex h-24 shrink-0 items-stretch gap-3 border-t border-slate-800 bg-slate-950/80 p-3" data-testid="deck">
      {ctx.objectives.map((o, i) => {
        const done = i < state.step
        const active = i === state.step && !state.complete
        return (
          <button
            key={o.id}
            data-finding={i}
            disabled={!done}
            onClick={() => onOpen(i)}
            className={`flex h-full w-60 flex-col overflow-hidden rounded-lg border p-2 text-left transition ${
              done
                ? 'border-emerald-700 bg-emerald-950/50 hover:border-emerald-500'
                : active
                  ? 'border-sky-500 bg-sky-950/60'
                  : 'border-slate-800 bg-slate-900/60 opacity-50'
            } disabled:cursor-default`}
          >
            <span className="text-[10px] uppercase tracking-widest text-slate-400">
              {done ? 'Finding unlocked' : active ? 'In progress' : 'Locked'}
            </span>
            <span className="mt-0.5 text-sm font-semibold leading-tight">{done ? o.finding.title : `Objective ${i + 1}`}</span>
            <span className="mt-0.5 line-clamp-2 text-xs text-slate-400">{done ? 'Click to read it again.' : active ? o.prompt : 'Finish the previous objective.'}</span>
          </button>
        )
      })}
      <div className="ml-auto flex items-center">
        <button onClick={onHowTo} className="rounded-lg border border-slate-600 px-4 py-3 text-sm hover:bg-slate-800">
          How to play
        </button>
      </div>
    </footer>
  )
}
