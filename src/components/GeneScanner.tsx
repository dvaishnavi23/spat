import { rampForGene, rampGradient } from '../lib/colors'
import type { LensMode } from './VisiumCanvas'

interface Props {
  genes: string[]
  geneInfo: Record<string, string>
  /** Active gene indices in toggle order (decides which ramp each gene uses). */
  active: number[]
  mode: LensMode
  onMode: (m: LensMode) => void
  onToggle: (geneIndex: number) => void
  onClear: () => void
}

export default function GeneScanner({ genes, geneInfo, active, mode, onMode, onToggle, onClear }: Props) {
  return (
    <aside className="flex h-full min-h-0 flex-col border-r border-slate-800 bg-slate-950/70 p-3" data-testid="gene-scanner">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide text-slate-200">Transcriptome Lens</h2>
        <button
          className="rounded px-2 py-0.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-30"
          onClick={onClear}
          disabled={!active.length}
        >
          Clear
        </button>
      </div>
      <div className="mb-2 grid grid-cols-2 gap-1 rounded-md bg-slate-900 p-0.5 text-xs" role="group" aria-label="Lens view">
        {(['any', 'overlap'] as const).map((m) => (
          <button
            key={m}
            data-mode={m}
            aria-pressed={mode === m}
            onClick={() => onMode(m)}
            className={`rounded px-2 py-1 transition ${mode === m ? 'bg-sky-700 text-white' : 'text-slate-300 hover:bg-slate-800'}`}
          >
            {m === 'any' ? 'Strongest' : 'Overlap'}
          </button>
        ))}
      </div>
      <p className="mb-2 text-[11px] leading-snug text-slate-400">
        {mode === 'overlap' ? 'Overlap: a spot is bright only if every switched-on gene is high.' : 'Strongest: each spot shows its highest switched-on gene.'}
      </p>
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1">
        {genes.map((gene, gi) => {
          const order = active.indexOf(gi)
          const on = order >= 0
          return (
            <li key={gene}>
              <button
                role="switch"
                aria-checked={on}
                data-gene={gene}
                onClick={() => onToggle(gi)}
                className={`flex w-full items-center gap-2 rounded-md border px-2 py-1 text-left transition ${
                  on ? 'border-slate-500 bg-slate-800 text-white' : 'border-transparent text-slate-300 hover:bg-slate-900'
                }`}
              >
                <span className={`relative h-4 w-7 shrink-0 rounded-full transition ${on ? 'bg-emerald-500' : 'bg-slate-700'}`}>
                  <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all ${on ? 'left-3.5' : 'left-0.5'}`} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-mono text-xs leading-tight">{gene}</span>
                  <span className="block truncate text-[10px] leading-tight text-slate-400">{geneInfo[gene] ?? ''}</span>
                </span>
                <span
                  className="h-1.5 w-10 shrink-0 rounded-sm"
                  style={{ background: on ? rampGradient(mode === 'overlap' ? 'viridis' : rampForGene(order)) : '#1e293b' }}
                />
              </button>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
