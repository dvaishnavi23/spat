/**
 * Pure game logic. No DOM, no canvas, no React. Every function takes a state and returns a new one.
 * The player answers each objective by tagging spots; tags are checked against the ground-truth niche.
 */
import { CONFIG } from './config'
import type { LevelData, LevelSpec, Objective } from './types'

export interface GameContext {
  level: LevelData
  spec: LevelSpec
  n: number
  neighbors: number[][]
  /** Ground-truth niche id per spot (hidden from the player until they earn it). */
  niche: string[]
  objectives: Objective[]
}

export interface GameState {
  /** Index of the active objective; equals objectives.length when finished. */
  step: number
  /** Correct tags per objective. */
  found: number[][]
  /** Spots tagged wrongly (any objective). */
  wrongSpots: number[]
  wrongCount: number
  /** Niche ids the player has earned the right to see outlined on the map. */
  revealedNiches: string[]
  complete: boolean
}

export type TagOutcome = 'correct' | 'wrong' | 'too-close' | 'duplicate' | 'done'

export interface TagResult {
  state: GameState
  outcome: TagOutcome
  message: string
  /** Set when this tag finished an objective: that objective's index. */
  completedObjective: number | null
}

export function createContext(level: LevelData, spec: LevelSpec): GameContext {
  const n = level.spots.length
  const index = new Map<number, number>()
  level.spots.forEach((s, i) => index.set(s.row * 10000 + s.col, i))
  const neighbors: number[][] = level.spots.map((s) => {
    const odd = s.row & 1
    const cand: Array<[number, number]> = [
      [s.row, s.col - 1],
      [s.row, s.col + 1],
      [s.row - 1, s.col - 1 + odd],
      [s.row - 1, s.col + odd],
      [s.row + 1, s.col - 1 + odd],
      [s.row + 1, s.col + odd],
    ]
    const out: number[] = []
    for (const [r, c] of cand) {
      const j = index.get(r * 10000 + c)
      if (j !== undefined) out.push(j)
    }
    return out
  })
  return { level, spec, n, neighbors, niche: level.spots.map((s) => s.ground_truth_niche), objectives: spec.objectives }
}

export function createGame(ctx: GameContext): GameState {
  return {
    step: 0,
    found: ctx.objectives.map(() => []),
    wrongSpots: [],
    wrongCount: 0,
    revealedNiches: [],
    complete: false,
  }
}

/** All spots within `radius` hex steps of `center`, including the centre. */
export function ball(ctx: GameContext, center: number, radius: number): number[] {
  const seen = new Set<number>([center])
  let frontier = [center]
  for (let r = 0; r < radius; r++) {
    const next: number[] = []
    for (const i of frontier) {
      for (const j of ctx.neighbors[i]) {
        if (!seen.has(j)) {
          seen.add(j)
          next.push(j)
        }
      }
    }
    frontier = next
  }
  return [...seen]
}

export function activeObjective(ctx: GameContext, s: GameState): Objective | null {
  return s.step < ctx.objectives.length ? ctx.objectives[s.step] : null
}

/** Tag a spot as an answer to the active objective. */
export function tag(ctx: GameContext, state: GameState, i: number): TagResult {
  const obj = activeObjective(ctx, state)
  if (!obj) return { state, outcome: 'done', message: 'All objectives complete.', completedObjective: null }

  if (state.found[state.step].includes(i) || state.wrongSpots.includes(i)) {
    return { state, outcome: 'duplicate', message: 'You already tagged this spot.', completedObjective: null }
  }

  const niche = ctx.niche[i]
  if (!obj.accept.includes(niche)) {
    const clue = obj.wrong_clues[niche] ?? 'Not this one. Recheck the genes.'
    return {
      state: { ...state, wrongSpots: [...state.wrongSpots, i], wrongCount: state.wrongCount + 1 },
      outcome: 'wrong',
      message: clue,
      completedObjective: null,
    }
  }

  const mine = state.found[state.step]
  const tooClose = mine.some((j) => ball(ctx, j, CONFIG.minTagSpacing - 1).includes(i))
  if (tooClose) {
    return { state, outcome: 'too-close', message: 'Correct area. Tag a spot a little further away.', completedObjective: null }
  }

  const found = state.found.map((f, k) => (k === state.step ? [...f, i] : f))
  if (found[state.step].length < obj.needed) {
    return {
      state: { ...state, found },
      outcome: 'correct',
      message: `Correct. ${found[state.step].length} of ${obj.needed}.`,
      completedObjective: null,
    }
  }

  const step = state.step + 1
  return {
    state: {
      ...state,
      found,
      step,
      // Only the objective's main niche is revealed. Other accepted niches stay shown as their parent region.
      revealedNiches: [...new Set([...state.revealedNiches, obj.accept[0]])],
      complete: step >= ctx.objectives.length,
    },
    outcome: 'correct',
    message: 'Objective complete.',
    completedObjective: state.step,
  }
}

/** The niche id the player is allowed to see for a spot: its own once earned, else its parent region, else none. */
export function visibleNiche(ctx: GameContext, state: GameState, i: number): string | null {
  const n = ctx.niche[i]
  if (state.revealedNiches.includes(n)) return n
  const parent = ctx.spec.niches.find((x) => x.id === n)?.display_as
  return parent && state.revealedNiches.includes(parent) ? parent : null
}

/** Brightness of the lens at one spot. `any` = strongest gene, `overlap` = weakest of the switched-on genes. */
export function lensValue(expr: number[], geneIdx: number[], mode: 'any' | 'overlap'): number {
  if (!geneIdx.length) return 0
  let v = mode === 'overlap' ? 1 : 0
  for (const g of geneIdx) v = mode === 'overlap' ? Math.min(v, expr[g]) : Math.max(v, expr[g])
  return v
}
