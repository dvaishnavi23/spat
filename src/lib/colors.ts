/** Color-blind-safe sequential ramps: viridis and magma, plus a blue single-hue ramp as a third distinct option. */
const VIRIDIS = ['#440154', '#482878', '#3e4a89', '#31688e', '#26828e', '#1f9e89', '#35b779', '#6ece58', '#b5de2b', '#fde725']
const MAGMA = ['#000004', '#180f3e', '#451077', '#721f81', '#9f2f7f', '#cd4071', '#f1605d', '#fd9567', '#fec98d', '#fcfdbf']

export type RampName = 'viridis' | 'magma' | 'ice'
export type RGB = [number, number, number]

const ICE = ['#06142e', '#0b2a5b', '#154c9c', '#2f78d0', '#5ea5ef', '#9cd0fb', '#e3f4ff']

const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]
const RAMPS: Record<RampName, RGB[]> = { viridis: VIRIDIS.map(hex), magma: MAGMA.map(hex), ice: ICE.map(hex) }

export function rampColor(name: RampName, v: number): RGB {
  const stops = RAMPS[name]
  const t = Math.min(1, Math.max(0, v)) * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(t))
  const f = t - i
  const a = stops[i]
  const b = stops[i + 1]
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]
}

/** CSS gradient for UI swatches. */
export function rampGradient(name: RampName): string {
  const stops = name === 'viridis' ? VIRIDIS : name === 'magma' ? MAGMA : ICE
  return `linear-gradient(90deg, ${stops.join(', ')})`
}

/** Cycle ramps per toggled gene so the first three overlays are always distinguishable. */
export function rampForGene(geneIndexInToggleOrder: number): RampName {
  return (['viridis', 'magma', 'ice'] as const)[geneIndexInToggleOrder % 3]
}
