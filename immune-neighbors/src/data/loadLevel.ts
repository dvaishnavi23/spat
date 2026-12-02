import type { LevelData } from '../engine/types'
import { generateMockVisium } from './mockVisiumCancer'

export interface LoadedLevel {
  data: LevelData
  source: 'real' | 'synthetic'
}

function isLevelData(x: unknown): x is LevelData {
  const d = x as LevelData
  return (
    !!d &&
    Array.isArray(d.genes) &&
    Array.isArray(d.spots) &&
    d.spots.length > 0 &&
    d.spots.every((s) => Array.isArray(s.expr) && s.expr.length === d.genes.length)
  )
}

/** Uses data/<levelId>.json when present and valid, otherwise the built-in synthetic slice. A file flagged `synthetic` is labelled as such in the UI. */
export async function loadLevel(levelId: string): Promise<LoadedLevel> {
  try {
    // Relative path so it also works when the page is hosted under a sub-path.
    const res = await fetch(`data/${levelId}.json`)
    if (res.ok) {
      const json: unknown = await res.json()
      if (isLevelData(json)) return { data: json, source: json.synthetic ? 'synthetic' : 'real' }
    }
  } catch {
    // Missing file, or the dev server answered with index.html: fall through to synthetic data.
  }
  return { data: generateMockVisium({ levelId }), source: 'synthetic' }
}
