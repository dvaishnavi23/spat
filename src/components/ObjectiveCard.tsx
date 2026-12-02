import type { Objective } from '../engine/types'

interface Props {
  index: number
  total: number
  objective: Objective
  tagged: number
  onHintLens: () => void
}

export default function ObjectiveCard({ index, total, objective, tagged, onHintLens }: Props) {
  return (
    <div
      className="absolute left-3 top-3 w-72 rounded-lg border border-sky-900 bg-slate-950/90 p-3 text-sm text-sky-50 shadow-lg"
      data-testid="objective"
    >
      <div className="text-[11px] uppercase tracking-widest text-sky-300">
        Objective {index + 1} of {total}
      </div>
      <div className="mt-0.5 font-semibold leading-snug">{objective.prompt}</div>
      <div className="mt-1 text-xs leading-snug text-slate-300">{objective.lens_hint}</div>
      <div className="mt-2 flex items-center justify-between">
        <div className="flex items-center gap-1" aria-label={`${tagged} of ${objective.needed} tagged`}>
          {Array.from({ length: objective.needed }, (_, i) => (
            <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < tagged ? 'bg-emerald-400' : 'bg-slate-700'}`} />
          ))}
          <span className="ml-1 text-[11px] text-slate-400">click a spot to tag it</span>
        </div>
        <button
          data-testid="hint-lens"
          onClick={onHintLens}
          className="rounded border border-slate-600 px-2 py-0.5 text-[11px] text-slate-200 hover:bg-slate-800"
        >
          Set lens
        </button>
      </div>
    </div>
  )
}
