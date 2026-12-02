import { useEffect, useMemo, useRef } from 'react'
import { lensValue, visibleNiche, type GameContext, type GameState } from '../engine/simulation'
import { HEX_R, worldBounds, worldCoords } from '../lib/geometry'
import { rampColor, rampForGene } from '../lib/colors'
import { SpatialHash } from '../lib/spatialHash'

export type LensMode = 'any' | 'overlap'

interface Props {
  ctx: GameContext
  state: GameState
  /** Gene indices in the order the player toggled them. */
  activeGenes: number[]
  lensMode: LensMode
  onHover: (i: number | null) => void
  onSpotClick: (i: number) => void
}

interface Pulse {
  from: number
  to: number
  phase: number
}

const BASE: [number, number, number] = [27, 35, 53]
const HEX = Array.from({ length: 6 }, (_, k) => {
  const a = (Math.PI / 180) * (60 * k + 30)
  return [Math.cos(a) * HEX_R * 0.94, Math.sin(a) * HEX_R * 0.94] as const
})

function hexPath(g: CanvasRenderingContext2D, x: number, y: number) {
  g.beginPath()
  g.moveTo(x + HEX[0][0], y + HEX[0][1])
  for (let k = 1; k < 6; k++) g.lineTo(x + HEX[k][0], y + HEX[k][1])
  g.closePath()
}

export default function VisiumCanvas(props: Props) {
  const { ctx } = props
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latest = useRef(props)
  latest.current = props

  const coords = useMemo(() => worldCoords(ctx.level.spots), [ctx])
  const bounds = useMemo(() => worldBounds(coords), [coords])
  const hash = useMemo(() => new SpatialHash(coords, 1), [coords])
  const nicheColor = useMemo(() => {
    const m: Record<string, string> = {}
    for (const n of ctx.spec.niches) m[n.id] = n.color
    return m
  }, [ctx])

  const pulses = useRef<Pulse[]>([])
  const view = useRef({ k: 1, ox: 0, oy: 0, userMoved: false })
  const size = useRef({ w: 0, h: 0, dpr: 1 })
  const hover = useRef(-1)

  // Once the player has found the PD-1 / PD-L1 contact zones, show signaling pulses between neighbouring contact spots.
  useEffect(() => {
    const list: Pulse[] = []
    if (props.state.revealedNiches.includes('contact')) {
      for (let i = 0; i < ctx.n; i++) {
        if (ctx.niche[i] !== 'contact') continue
        for (const j of ctx.neighbors[i]) {
          if (ctx.niche[j] === 'contact' && i < j) list.push({ from: i, to: j, phase: Math.random() })
        }
      }
    }
    pulses.current = list
  }, [ctx, props.state.revealedNiches])

  useEffect(() => {
    const wrap = wrapRef.current!
    const canvas = canvasRef.current!
    let raf = 0

    const fit = () => {
      const { w, h } = size.current
      const bw = bounds.maxX - bounds.minX
      const bh = bounds.maxY - bounds.minY
      const k = Math.min(w / bw, h / bh)
      view.current.k = k
      view.current.ox = (w - bw * k) / 2 - bounds.minX * k
      view.current.oy = (h - bh * k) / 2 - bounds.minY * k
    }

    const resize = () => {
      const r = wrap.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      size.current = { w: r.width, h: r.height, dpr }
      canvas.width = Math.max(1, Math.round(r.width * dpr))
      canvas.height = Math.max(1, Math.round(r.height * dpr))
      canvas.style.width = `${r.width}px`
      canvas.style.height = `${r.height}px`
      if (!view.current.userMoved) fit()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    resize()

    const draw = (time: number) => {
      raf = requestAnimationFrame(draw)
      const { ctx: game, state, activeGenes, lensMode } = latest.current
      const g = canvas.getContext('2d')!
      const { w, h, dpr } = size.current
      const v = view.current
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      g.fillStyle = '#0a0f1c'
      g.fillRect(0, 0, w, h)
      g.setTransform(dpr * v.k, 0, 0, dpr * v.k, dpr * v.ox, dpr * v.oy)

      const spots = game.level.spots
      const px = 1 / v.k

      // 1. Spot bodies: faint by default, lit by the gene lens.
      for (let i = 0; i < game.n; i++) {
        let r = BASE[0]
        let gr = BASE[1]
        let b = BASE[2]
        if (activeGenes.length) {
          const expr = spots[i].expr
          let val: number
          let c: [number, number, number]
          if (lensMode === 'overlap') {
            val = lensValue(expr, activeGenes, 'overlap')
            c = rampColor('viridis', val)
          } else {
            let best = 0
            val = -1
            for (let a = 0; a < activeGenes.length; a++) {
              if (expr[activeGenes[a]] > val) {
                val = expr[activeGenes[a]]
                best = a
              }
            }
            c = rampColor(rampForGene(best), val)
          }
          const al = 0.1 + 0.9 * val
          r = r + (c[0] - r) * al
          gr = gr + (c[1] - gr) * al
          b = b + (c[2] - b) * al
        }
        hexPath(g, coords[2 * i], coords[2 * i + 1])
        g.fillStyle = `rgb(${r | 0},${gr | 0},${b | 0})`
        g.fill()
      }

      // 2. Niches the player has earned are outlined in their own color.
      if (state.revealedNiches.length) {
        g.lineWidth = 2 * px
        g.globalAlpha = 0.85
        for (let i = 0; i < game.n; i++) {
          const n = visibleNiche(game, state, i)
          if (!n) continue
          hexPath(g, coords[2 * i], coords[2 * i + 1])
          g.strokeStyle = nicheColor[n] ?? '#94a3b8'
          g.stroke()
        }
        g.globalAlpha = 1
      }

      // 3. The player's tags: green rings for correct, red crosses for wrong.
      g.lineWidth = 3 * px
      g.strokeStyle = '#ffffff'
      for (const list of state.found) {
        for (const i of list) {
          hexPath(g, coords[2 * i], coords[2 * i + 1])
          g.stroke()
          g.beginPath()
          g.arc(coords[2 * i], coords[2 * i + 1], 0.16, 0, Math.PI * 2)
          g.fillStyle = '#4ade80'
          g.fill()
        }
      }
      g.lineWidth = 2 * px
      g.strokeStyle = '#f87171'
      for (const i of state.wrongSpots) {
        const x = coords[2 * i]
        const y = coords[2 * i + 1]
        g.beginPath()
        g.moveTo(x - 0.22, y - 0.22)
        g.lineTo(x + 0.22, y + 0.22)
        g.moveTo(x + 0.22, y - 0.22)
        g.lineTo(x - 0.22, y + 0.22)
        g.stroke()
      }

      // 4. Animated signaling pulses between neighbouring contact spots.
      for (const p of pulses.current) {
        const f = (time / 1400 + p.phase) % 1
        const x = coords[2 * p.from] + (coords[2 * p.to] - coords[2 * p.from]) * f
        const y = coords[2 * p.from + 1] + (coords[2 * p.to + 1] - coords[2 * p.from + 1]) * f
        g.globalAlpha = 0.95 * Math.sin(Math.PI * f)
        g.fillStyle = '#f9a8d4'
        g.beginPath()
        g.arc(x, y, 0.11, 0, Math.PI * 2)
        g.fill()
      }
      g.globalAlpha = 1

      // 5. Hover outline.
      const hv = hover.current
      if (hv >= 0) {
        hexPath(g, coords[2 * hv], coords[2 * hv + 1])
        g.lineWidth = 2.5 * px
        g.strokeStyle = '#ffffff'
        g.stroke()
      }
    }
    raf = requestAnimationFrame(draw)

    // ----- interaction -----
    let down: { x: number; y: number; ox: number; oy: number } | null = null
    let dragged = false

    const local = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    const pick = (mx: number, my: number) => {
      const v = view.current
      return hash.nearest((mx - v.ox) / v.k, (my - v.oy) / v.k, HEX_R * 1.02)
    }
    const setHover = (i: number) => {
      if (i === hover.current) return
      hover.current = i
      latest.current.onHover(i >= 0 ? i : null)
    }

    const onDown = (e: MouseEvent) => {
      const p = local(e)
      down = { x: p.x, y: p.y, ox: view.current.ox, oy: view.current.oy }
      dragged = false
    }
    const onMove = (e: MouseEvent) => {
      const p = local(e)
      if (down && e.buttons & 1) {
        const dx = p.x - down.x
        const dy = p.y - down.y
        if (dragged || Math.hypot(dx, dy) > 4) {
          dragged = true
          view.current.ox = down.ox + dx
          view.current.oy = down.oy + dy
          view.current.userMoved = true
          canvas.style.cursor = 'grabbing'
        }
      }
      setHover(pick(p.x, p.y))
    }
    const onUp = (e: MouseEvent) => {
      const p = local(e)
      if (down && !dragged) {
        const i = pick(p.x, p.y)
        if (i >= 0) latest.current.onSpotClick(i)
      }
      down = null
      canvas.style.cursor = 'crosshair'
    }
    const onLeave = () => {
      down = null
      setHover(-1)
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = canvas.getBoundingClientRect()
      const p = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      const v = view.current
      const wx = (p.x - v.ox) / v.k
      const wy = (p.y - v.oy) / v.k
      const { w, h } = size.current
      const kFit = Math.min(w / (bounds.maxX - bounds.minX), h / (bounds.maxY - bounds.minY))
      const k = Math.min(kFit * 10, Math.max(kFit * 0.6, v.k * Math.exp(-e.deltaY * 0.0015)))
      v.k = k
      v.ox = p.x - wx * k
      v.oy = p.y - wy * k
      v.userMoved = true
    }
    const onDouble = () => {
      view.current.userMoved = false
      fit()
    }

    canvas.addEventListener('mousedown', onDown)
    canvas.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    canvas.addEventListener('mouseleave', onLeave)
    canvas.addEventListener('wheel', onWheel, { passive: false })
    canvas.addEventListener('dblclick', onDouble)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      canvas.removeEventListener('mousedown', onDown)
      canvas.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      canvas.removeEventListener('mouseleave', onLeave)
      canvas.removeEventListener('wheel', onWheel)
      canvas.removeEventListener('dblclick', onDouble)
    }
  }, [bounds, coords, hash, nicheColor])

  return (
    <div ref={wrapRef} className="stage relative h-full w-full overflow-hidden" data-testid="stage">
      <canvas ref={canvasRef} style={{ cursor: 'crosshair' }} data-testid="visium-canvas" />
    </div>
  )
}
