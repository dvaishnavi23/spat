import type { ReactNode } from 'react'
import type { Finding, LevelSpec } from '../engine/types'

function Shell({ children, testId }: { children: ReactNode; testId: string }) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 p-4" data-testid={testId}>
      <div className="max-h-full w-full max-w-xl overflow-y-auto rounded-xl border border-slate-600 bg-slate-900 p-5 shadow-2xl">{children}</div>
    </div>
  )
}

export function IntroModal({ spec, onStart }: { spec: LevelSpec; onStart: () => void }) {
  const steps: Array<[string, string]> = [
    ['Light up the tissue', 'Switch genes on in the left panel. Each gene marks a cell type, so bright spots show where that cell type lives.'],
    ['Look for overlaps', 'Switch on two genes and choose Overlap. A spot stays bright only if both genes are high, so you see where cells are neighbors.'],
    ['Click a spot to tag it', 'Each objective asks for three spots. Tag one by clicking it. Drag to pan and scroll to zoom. A wrong tag shows a clue.'],
  ]
  return (
    <Shell testId="intro">
      <div className="text-[11px] uppercase tracking-widest text-sky-300">Level 1</div>
      <h2 className="text-xl font-bold">{spec.title}</h2>
      <p className="mt-1 text-sm text-slate-300">
        Explore a breast tumor slice and find which cells stand next to which. Every objective unlocks a finding from {spec.paper_citation}.
      </p>
      <ol className="mt-4 space-y-3">
        {steps.map(([head, body], i) => (
          <li key={head} className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-700 text-xs font-bold">{i + 1}</span>
            <span className="text-sm">
              <span className="font-semibold">{head}.</span> <span className="text-slate-300">{body}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 rounded-md border border-amber-700/60 bg-amber-950/40 p-2 text-xs text-amber-100">
        The tissue is synthetic, modeled on patterns the paper reports. It is not the paper's data.
      </p>
      <button data-testid="start" className="mt-4 rounded-md bg-sky-600 px-5 py-2 text-sm font-semibold hover:bg-sky-500" onClick={onStart}>
        Start exploring
      </button>
    </Shell>
  )
}

export function FindingModal(props: {
  finding: Finding
  index: number
  total: number
  isLast: boolean
  spec: LevelSpec
  onContinue: () => void
  onPaper: () => void
}) {
  const f = props.finding
  return (
    <Shell testId="finding-modal">
      <div className="text-[11px] uppercase tracking-widest text-emerald-300">
        Finding {props.index + 1} of {props.total} · {props.spec.paper_citation}
      </div>
      <h2 className="mt-1 text-xl font-bold">{f.title}</h2>
      <h3 className="mt-3 text-sm font-semibold text-sky-300">What the paper reports</h3>
      <p className="mt-1 text-sm text-slate-200">{f.reported}</p>
      {f.inferred && (
        <>
          <h3 className="mt-3 text-sm font-semibold text-amber-300">What the authors infer (not tested)</h3>
          <p className="mt-1 text-sm text-slate-200">{f.inferred}</p>
        </>
      )}
      <h3 className="mt-3 text-sm font-semibold text-slate-300">In this game</h3>
      <p className="mt-1 text-sm text-slate-300">{f.game_note}</p>
      <div className="mt-4 flex gap-2">
        <button data-testid="finding-continue" className="rounded-md bg-sky-600 px-4 py-2 text-sm font-semibold hover:bg-sky-500" onClick={props.onContinue}>
          {props.isLast ? 'Close' : 'Next objective'}
        </button>
        {props.isLast && (
          <button className="rounded-md border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800" onClick={props.onPaper}>
            Compare with Real Paper
          </button>
        )}
      </div>
    </Shell>
  )
}

export function PaperModal({ spec, synthetic, wrong, correct, onClose }: { spec: LevelSpec; synthetic: boolean; wrong: number; correct: number; onClose: () => void }) {
  const accuracy = correct + wrong ? Math.round((correct / (correct + wrong)) * 100) : 100
  return (
    <Shell testId="paper-modal">
      <div className="text-[11px] uppercase tracking-widest text-sky-300">Compare with the real paper</div>
      <h2 className="text-lg font-bold">{spec.paper_citation}</h2>
      <p className="mt-1 text-xs text-slate-400">
        Your tagging accuracy: {accuracy}% ({wrong} wrong {wrong === 1 ? 'tag' : 'tags'})
      </p>
      <p className="mt-3 text-sm text-slate-200">{spec.takeaway_summary}</p>
      <h3 className="mt-4 text-sm font-semibold text-slate-100">What you found</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-300">
        {spec.objectives.map((o) => (
          <li key={o.id}>{o.finding.title}</li>
        ))}
      </ul>
      <h3 className="mt-4 text-sm font-semibold text-slate-100">Not covered in this level</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-300">
        <li>The paper&apos;s &quot;ecotypes&quot; are nine patient groups found from bulk tumor data, not regions on a slide.</li>
        <li>It also reports cancer cells in EMT-like and proliferative states that mostly occupy separate regions.</li>
      </ul>
      <h3 className="mt-4 text-sm font-semibold text-amber-300">Check before you rely on it</h3>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-300">
        {synthetic && <li>This tissue is synthetic. It follows the reported patterns but is not a real Visium sample.</li>}
        <li>Marker genes were chosen for the game. The paper used its own cell-type signatures and statistics.</li>
        <li>The finding texts are paraphrased from the paper&apos;s text. Read the paper to confirm details.</li>
      </ul>
      <p className="mt-4 text-xs text-slate-400">
        Paper: doi.org/{spec.paper_doi} · Real spatial data: doi.org/{spec.data_doi}
      </p>
      <div className="mt-2 flex gap-3 text-sm">
        <a className="text-sky-300 underline" href={`https://doi.org/${spec.paper_doi}`} target="_blank" rel="noreferrer">
          Open the paper
        </a>
        <a className="text-sky-300 underline" href={`https://doi.org/${spec.data_doi}`} target="_blank" rel="noreferrer">
          Open the data
        </a>
      </div>
      <button className="mt-4 rounded-md border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800" onClick={onClose}>
        Close
      </button>
    </Shell>
  )
}
