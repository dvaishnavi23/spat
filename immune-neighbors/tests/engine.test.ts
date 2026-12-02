import assert from 'node:assert/strict'
import spec from '../levels/wu-2021-immune-neighbors-spec.json'
import { generateMockVisium } from '../src/data/mockVisiumCancer'
import { CONFIG } from '../src/engine/config'
import { activeObjective, ball, createContext, createGame, lensValue, tag, visibleNiche, type GameContext, type GameState } from '../src/engine/simulation'
import type { LevelSpec } from '../src/engine/types'

const level = generateMockVisium()
const ctx = createContext(level, spec as unknown as LevelSpec)

let passed = 0
function test(name: string, fn: () => void) {
  fn()
  passed++
  console.log(`ok  ${name}`)
}

const gi = (g: string) => level.genes.indexOf(g)
const spotsOf = (...niches: string[]) => ctx.niche.map((n, i) => (niches.includes(n) ? i : -1)).filter((i) => i >= 0)

// ---------- data ----------
test('mock data: 2,500 spots, 16 genes, unique barcodes, expression scaled 0..1', () => {
  assert.equal(level.spots.length, 2500)
  assert.equal(level.genes.length, 16)
  assert.equal(new Set(level.spots.map((s) => s.id)).size, 2500)
  for (let g = 0; g < level.genes.length; g++) {
    const v = level.spots.map((s) => s.expr[g])
    assert.ok(v.every((x) => x >= 0 && x <= 1))
    assert.equal(Math.min(...v), 0)
    assert.equal(Math.max(...v), 1)
  }
})

test('every gene in the spec exists in the data, and every niche id in the data is in the spec', () => {
  for (const g of Object.keys(spec.gene_info)) assert.ok(gi(g) >= 0, g)
  for (const o of spec.objectives) for (const g of o.genes) assert.ok(gi(g) >= 0, g)
  const ids = new Set(spec.niches.map((n) => n.id))
  for (const n of ctx.niche) assert.ok(ids.has(n), n)
  for (const o of spec.objectives) for (const a of o.accept) assert.ok(ids.has(a), a)
})

test('generator is deterministic per seed', () => {
  assert.deepEqual(generateMockVisium({ seed: 3 }).spots[100], generateMockVisium({ seed: 3 }).spots[100])
  assert.notDeepEqual(generateMockVisium({ seed: 3 }).spots[100].expr, generateMockVisium({ seed: 4 }).spots[100].expr)
})

test('niche sizes: every target is findable and not trivially huge', () => {
  const sizes: Record<string, number> = {}
  for (const n of ctx.niche) sizes[n] = (sizes[n] ?? 0) + 1
  console.log('    ' + JSON.stringify(sizes))
  for (const [n, min] of Object.entries({ cancer: 100, mycaf_front: 60, aggregate: 60, contact: 30, lone_macrophage: 40 })) {
    assert.ok(sizes[n] >= min, `${n} has only ${sizes[n]}`)
  }
  assert.ok(sizes.stroma > 1000)
})

test('hex neighbours are symmetric, at most 6, interior spots have exactly 6', () => {
  for (let i = 0; i < ctx.n; i++) {
    assert.ok(ctx.neighbors[i].length <= 6)
    for (const j of ctx.neighbors[i]) assert.ok(ctx.neighbors[j].includes(i))
  }
  const s = level.spots.findIndex((x) => x.row === 20 && x.col === 20)
  assert.equal(ctx.neighbors[s].length, 6)
  assert.equal(ball(ctx, s, 2).length, 19)
})

// ---------- the puzzles teach what they claim ----------
/** Share of spots passing the "high in every suggested gene" overlap rule that belong to the accepted niches. */
function precision(genes: string[], accept: string[], mode: 'any' | 'overlap' = 'overlap') {
  const idx = genes.map(gi)
  const hits = level.spots.map((s, i) => (lensValue(s.expr, idx, mode) >= CONFIG.overlapThreshold ? i : -1)).filter((i) => i >= 0)
  const good = hits.filter((i) => accept.includes(ctx.niche[i])).length
  return { precision: hits.length ? good / hits.length : 0, hits: hits.length, recall: good / spotsOf(...accept).length }
}

test('using the suggested genes in Overlap finds each target with high precision', () => {
  for (const o of spec.objectives) {
    const r = precision(o.genes, o.accept)
    console.log(`    ${o.id}: precision ${(r.precision * 100).toFixed(0)}%, recall ${(r.recall * 100).toFixed(0)}%, ${r.hits} bright spots`)
    assert.ok(r.precision >= 0.85, `${o.id} precision ${r.precision}`)
    assert.ok(r.recall >= 0.25, `${o.id} recall ${r.recall}`)
    assert.ok(r.hits >= o.needed * 3, `${o.id} too few bright spots`)
  }
})

test('one gene alone is NOT enough for the co-localization puzzles (that is the lesson)', () => {
  const contact = spec.objectives.find((o) => o.id === 'find-contact')!
  assert.ok(precision(['CD274'], contact.accept, 'any').precision < 0.6, 'PD-L1 alone should also light up lone macrophages')
  assert.ok(precision(['PDCD1'], contact.accept, 'any').precision < 0.5, 'PD-1 alone should also light up aggregates')
  const myc = spec.objectives.find((o) => o.id === 'find-mycaf')!
  assert.ok(precision(['ACTA2'], myc.accept, 'any').precision < 0.4, 'ACTA2 alone also lights up plain stroma')
  assert.ok(precision(['EPCAM'], myc.accept, 'any').precision < 0.5, 'EPCAM alone also lights up cancer interior')
})

test('real-biology signals the Findings rely on are present in the data', () => {
  const mean = (niche: string, gene: string) => {
    const rows = spotsOf(niche)
    return rows.reduce((a, i) => a + level.spots[i].expr[gi(gene)], 0) / rows.length
  }
  // iCAF genes ride along with lymphocytes (Finding 2).
  assert.ok(mean('aggregate', 'CXCL12') > mean('stroma', 'CXCL12') + 0.2)
  assert.ok(mean('aggregate', 'CXCL14') > mean('cancer', 'CXCL14') + 0.2)
  // PD-1 and PD-L1/PD-L2 are both present only in contact spots (Finding 3).
  assert.ok(mean('contact', 'PDCD1') > 0.4 && mean('contact', 'CD274') > 0.4 && mean('contact', 'PDCD1LG2') > 0.35)
  assert.ok(mean('lone_macrophage', 'PDCD1') < 0.25 && mean('aggregate', 'CD274') < 0.25)
  // myCAF genes sit in the cancer band, not the cancer interior (Finding 4).
  assert.ok(mean('mycaf_front', 'ACTA2') > mean('cancer', 'ACTA2') + 0.3)
})

// ---------- rules ----------
function firstFar(c: GameContext, niches: string[], taken: number[]): number {
  for (let i = 0; i < c.n; i++) {
    if (niches.includes(c.niche[i]) && taken.every((t) => !ball(c, t, CONFIG.minTagSpacing).includes(i))) return i
  }
  throw new Error('none')
}

function solve(c: GameContext, s: GameState, stepIdx: number): GameState {
  const o = c.objectives[stepIdx]
  const picks: number[] = []
  while (picks.length < o.needed) picks.push(firstFar(c, [o.accept[0]], picks))
  for (const p of picks) s = tag(c, s, p).state
  return s
}

test('wrong tags return the clue for that niche, count against accuracy, and do not advance', () => {
  const g = createGame(ctx)
  const stroma = spotsOf('stroma')[0]
  const r = tag(ctx, g, stroma)
  assert.equal(r.outcome, 'wrong')
  assert.equal(r.message, ctx.objectives[0].wrong_clues.stroma)
  assert.equal(r.state.wrongCount, 1)
  assert.equal(r.state.step, 0)
  assert.equal(tag(ctx, r.state, stroma).outcome, 'duplicate')
})

test('every clue is under 20 words and every niche that can be wrong has one', () => {
  for (const o of ctx.objectives) {
    for (const n of new Set(ctx.niche)) {
      if (o.accept.includes(n)) continue
      assert.ok(o.wrong_clues[n], `${o.id} lacks a clue for ${n}`)
    }
    for (const clue of Object.values(o.wrong_clues)) assert.ok(clue.split(/\s+/).length < 20, clue)
    assert.ok(o.lens_hint.split(/\s+/).length < 20, o.lens_hint)
  }
})

test('tags must be spaced apart; completing an objective reveals its niche and advances', () => {
  let g = createGame(ctx)
  const a = firstFar(ctx, ['cancer', 'mycaf_front'], [])
  g = tag(ctx, g, a).state
  const next = ctx.neighbors[a].find((j) => ['cancer', 'mycaf_front'].includes(ctx.niche[j]))!
  assert.equal(tag(ctx, g, next).outcome, 'too-close')
  g = solve(ctx, createGame(ctx), 0)
  assert.equal(g.step, 1)
  assert.ok(g.revealedNiches.includes('cancer'))
  assert.equal(activeObjective(ctx, g)!.id, 'find-aggregate')
})

test('earning a niche never spoils a later objective', () => {
  const myc = spotsOf('mycaf_front')[0]
  const contact = spotsOf('contact')[0]
  let g = createGame(ctx)
  assert.equal(visibleNiche(ctx, g, myc), null)
  g = solve(ctx, g, 0)
  assert.equal(visibleNiche(ctx, g, myc), 'cancer', 'myofibroblast band still looks like plain cancer after objective 1')
  g = solve(ctx, g, 1)
  assert.equal(visibleNiche(ctx, g, contact), 'aggregate', 'contact zones still look like the aggregate after objective 2')
  assert.equal(g.revealedNiches.includes('contact'), false)
  g = solve(ctx, g, 2)
  assert.equal(visibleNiche(ctx, g, contact), 'contact')
  assert.equal(visibleNiche(ctx, g, myc), 'cancer')
  g = solve(ctx, g, 3)
  assert.equal(visibleNiche(ctx, g, myc), 'mycaf_front')
})

test('tags from an earlier objective never count toward a later one', () => {
  const g = solve(ctx, createGame(ctx), 0)
  assert.equal(g.found[1].length, 0)
})

test('completing all four objectives finishes the level, and finished games ignore more tags', () => {
  let g = createGame(ctx)
  for (let k = 0; k < ctx.objectives.length; k++) g = solve(ctx, g, k)
  assert.equal(g.complete, true)
  assert.equal(g.step, 4)
  assert.equal(g.wrongCount, 0)
  assert.equal(tag(ctx, g, 0).outcome, 'done')
})

test('tagging never mutates the previous state', () => {
  const g = createGame(ctx)
  const before = JSON.stringify(g)
  tag(ctx, g, spotsOf('cancer')[0])
  tag(ctx, g, spotsOf('stroma')[0])
  assert.equal(JSON.stringify(g), before)
})

console.log(`\n${passed} tests passed`)
