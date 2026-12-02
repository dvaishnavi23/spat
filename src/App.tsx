import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import spec from '../levels/wu-2021-immune-neighbors-spec.json'
import FindingsDeck from './components/FindingsDeck'
import GeneScanner from './components/GeneScanner'
import { FindingModal, IntroModal, PaperModal } from './components/Modals'
import ObjectiveCard from './components/ObjectiveCard'
import SpotInspector from './components/SpotInspector'
import TopBar from './components/TopBar'
import VisiumCanvas, { type LensMode } from './components/VisiumCanvas'
import { loadLevel, type LoadedLevel } from './data/loadLevel'
import { activeObjective, createContext, createGame, tag, type GameContext, type GameState } from './engine/simulation'
import type { LevelSpec } from './engine/types'

const LEVEL = spec as unknown as LevelSpec

export default function App() {
  const [loaded, setLoaded] = useState<LoadedLevel | null>(null)
  useEffect(() => {
    void loadLevel(LEVEL.level_id).then(setLoaded)
  }, [])
  const ctx = useMemo(() => (loaded ? createContext(loaded.data, LEVEL) : null), [loaded])
  if (!loaded || !ctx) {
    return <div className="flex h-full items-center justify-center text-slate-400">Preparing tissue…</div>
  }
  return <Game ctx={ctx} synthetic={loaded.source === 'synthetic'} />
}

type Modal = { kind: 'intro' } | { kind: 'finding'; index: number } | { kind: 'paper' } | null

function Game({ ctx, synthetic }: { ctx: GameContext; synthetic: boolean }) {
  const [state, setState] = useState<GameState>(() => createGame(ctx))
  const [activeGenes, setActiveGenes] = useState<number[]>([])
  const [lensMode, setLensMode] = useState<LensMode>('any')
  const [hover, setHover] = useState<number | null>(null)
  const [toast, setToast] = useState('')
  const [modal, setModal] = useState<Modal>({ kind: 'intro' })

  // Clicks come from a native canvas listener, so React may not have re-rendered between two quick clicks.
  // Reading the latest state from a ref keeps every tag based on the previous one.
  const stateRef = useRef(state)

  // Play-testing aid: open the page with ?debug to inspect live state from the console as window.__spGame.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has('debug')) return
    Object.defineProperty(window, '__spGame', {
      configurable: true,
      value: { ctx, get state() { return stateRef.current } },
    })
  }, [ctx])

  const modalRef = useRef<Modal>(modal)
  modalRef.current = modal

  const onSpotClick = useCallback(
    (i: number) => {
      if (modalRef.current) return
      const r = tag(ctx, stateRef.current, i)
      setToast(r.message)
      if (r.state !== stateRef.current) {
        stateRef.current = r.state
        setState(r.state)
      }
      if (r.completedObjective !== null) setModal({ kind: 'finding', index: r.completedObjective })
    },
    [ctx],
  )

  const toggleGene = (gi: number) => setActiveGenes((cur) => (cur.includes(gi) ? cur.filter((x) => x !== gi) : [...cur, gi]))

  const objective = activeObjective(ctx, state)
  const setLensForObjective = () => {
    if (!objective) return
    setActiveGenes(objective.genes.map((g) => ctx.level.genes.indexOf(g)).filter((x) => x >= 0))
    setLensMode(objective.genes.length > 1 ? 'overlap' : 'any')
  }

  const restart = () => {
    const fresh = createGame(ctx)
    stateRef.current = fresh
    setState(fresh)
    setActiveGenes([])
    setLensMode('any')
    setToast('')
    setModal({ kind: 'intro' })
  }

  const correct = state.found.reduce((a, f) => a + f.length, 0)

  return (
    <div className="flex h-full flex-col" data-testid="game">
      <TopBar
        title={LEVEL.title}
        citation={LEVEL.paper_citation + (synthetic ? ' · synthetic tissue' : '')}
        done={state.step}
        total={ctx.objectives.length}
        wrong={state.wrongCount}
        canCompare={state.complete}
        onCompare={() => setModal({ kind: 'paper' })}
        onRestart={restart}
      />
      <div className="flex min-h-0 flex-1">
        <div className="w-64 shrink-0">
          <GeneScanner
            genes={ctx.level.genes}
            geneInfo={LEVEL.gene_info}
            active={activeGenes}
            mode={lensMode}
            onMode={setLensMode}
            onToggle={toggleGene}
            onClear={() => setActiveGenes([])}
          />
        </div>
        <main className="relative min-w-0 flex-1">
          <VisiumCanvas ctx={ctx} state={state} activeGenes={activeGenes} lensMode={lensMode} onHover={setHover} onSpotClick={onSpotClick} />
          {objective && (
            <ObjectiveCard
              index={state.step}
              total={ctx.objectives.length}
              objective={objective}
              tagged={state.found[state.step].length}
              onHintLens={setLensForObjective}
            />
          )}
          {state.complete && (
            <div className="pointer-events-none absolute left-3 top-3 max-w-xs rounded-lg border border-emerald-800 bg-slate-950/90 px-3 py-2 text-sm text-emerald-100" data-testid="complete-banner">
              All objectives found. Open Compare with Real Paper above.
            </div>
          )}
          <SpotInspector ctx={ctx} state={state} index={hover} />
          {toast && (
            <div className="pointer-events-none absolute bottom-3 left-1/2 max-w-md -translate-x-1/2 rounded-md bg-slate-800/95 px-3 py-1.5 text-center text-xs text-slate-100" data-testid="toast">
              {toast}
            </div>
          )}
          {modal?.kind === 'intro' && <IntroModal spec={LEVEL} onStart={() => setModal(null)} />}
          {modal?.kind === 'finding' && (
            <FindingModal
              finding={ctx.objectives[modal.index].finding}
              index={modal.index}
              total={ctx.objectives.length}
              isLast={modal.index === ctx.objectives.length - 1}
              spec={LEVEL}
              onContinue={() => setModal(null)}
              onPaper={() => setModal({ kind: 'paper' })}
            />
          )}
          {modal?.kind === 'paper' && <PaperModal spec={LEVEL} synthetic={synthetic} wrong={state.wrongCount} correct={correct} onClose={() => setModal(null)} />}
        </main>
      </div>
      <FindingsDeck ctx={ctx} state={state} onOpen={(i) => setModal({ kind: 'finding', index: i })} onHowTo={() => setModal({ kind: 'intro' })} />
    </div>
  )
}
