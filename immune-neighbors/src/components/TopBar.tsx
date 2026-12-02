interface Props {
  title: string
  citation: string
  done: number
  total: number
  wrong: number
  canCompare: boolean
  onCompare: () => void
  onRestart: () => void
}

export default function TopBar(p: Props) {
  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-800 bg-slate-950/80 px-4 py-2">
      <div>
        <div className="text-[11px] uppercase tracking-widest text-sky-300">Level 1</div>
        <h1 className="text-base font-semibold leading-tight">{p.title}</h1>
        <div className="text-[11px] text-slate-400">{p.citation}</div>
      </div>
      <div className="w-64" data-testid="progress">
        <div className="mb-0.5 flex justify-between text-[11px] text-slate-300">
          <span>Objectives found</span>
          <span className="font-mono">
            {p.done}/{p.total}
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-800">
          <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${(p.done / p.total) * 100}%` }} />
        </div>
      </div>
      <div className="text-xs text-slate-300" data-testid="wrong-count">
        Wrong tags: <span className="font-mono text-rose-300">{p.wrong}</span>
      </div>
      <div className="ml-auto flex gap-2">
        <button
          data-testid="compare"
          onClick={p.onCompare}
          disabled={!p.canCompare}
          className="rounded-md border border-slate-600 px-3 py-1.5 text-xs font-medium hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          title={p.canCompare ? '' : 'Unlocks when you finish all objectives'}
        >
          {p.canCompare ? 'Compare with Real Paper' : 'Compare with Real Paper (locked)'}
        </button>
        <button onClick={p.onRestart} className="rounded-md border border-slate-600 px-3 py-1.5 text-xs hover:bg-slate-800">
          Restart
        </button>
      </div>
    </header>
  )
}
