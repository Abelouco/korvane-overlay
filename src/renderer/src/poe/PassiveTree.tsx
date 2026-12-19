import { t } from '@shared/i18n'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { MapPoint, PassiveMap } from '@shared/passiveMap'
import type { PassiveView } from '@shared/passiveRoute'
import { BLUE, GOLD, loadTreeArt, sprite, type TreeArt } from './treeAtlas'

type Hover = { point: MapPoint; x: number; y: number }
const CELL = 18
/** Moldura comum e espessura da conexão, em unidades da árvore. */
const FRAME_PX = 108
const LINE_PX = 29
/** Arte de fundo das maestrias: tamanho em unidades da árvore e opacidade. */
const DECOR_PX = 760
/** Brilho do nó: só um pouco além da moldura. */
const GLOW_SCALE = 1.35
const DECOR_ALPHA = 0.25
/** [moldura, ícone] em unidades da árvore. O PathOfBuilding desenha o dobro da tabela. */
function artSizes(frame: string | undefined): [number, number] {
  const [a, b] = baseSizes(frame)
  return [a * 2, b * 2]
}
function baseSizes(frame: string | undefined): [number, number] {
  if (frame === 'Notable') return [80, 54]
  if (frame === 'Keystone') return [120, 82]
  if (frame === 'Socket') return [80, 80]
  if (frame?.endsWith('Large')) return [100, 54]
  if (frame?.endsWith('Small')) return [80, 37]
  return [54, 37]
}

export function PassiveTree({ view, highlight = [] }: { view: PassiveView; highlight?: number[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [map, setMap] = useState<PassiveMap | null>(null)
  const [hover, setHover] = useState<Hover | null>(null)
  const [failed, setFailed] = useState(false)
  const [art, setArt] = useState<TreeArt | null>(null)
  const camera = useRef({ x: 0, y: 0, zoom: 1 })
  const render = useRef<() => void>(() => {})
  const taken = useRef(new Set<number>())
  const highlighted = useRef(new Set<number>())
  const destination = useRef<number | undefined>(undefined)
  /** Muda quando pontos gastos ou o caminho mudam; invalida o cache da cena. */
  const version = useRef(0)
  const pathIds = highlight.join(',')
  const ids = view.allocated.join(',')

  useEffect(() => {
    let active = true
    setFailed(false)
    void window.korvane.getPassiveMap().then((result) => {
      if (active) setMap(result)
    }).catch(() => {
      if (active) setFailed(true)
    })
    return () => { active = false }
  }, [view.mapVersion])

  useEffect(() => {
    if (!map || art) return
    let active = true
    void loadTreeArt().then((result) => {
      if (active && result) setArt(result)
    })
    return () => { active = false }
  }, [map, art])

  useEffect(() => {
    taken.current = new Set(ids ? ids.split(',').map(Number) : [])
    version.current++
    render.current()
  }, [ids])

  useEffect(() => {
    const path = pathIds ? pathIds.split(',').map(Number) : []
    highlighted.current = new Set(path)
    destination.current = path[path.length - 1]
    version.current++
    render.current()
  }, [pathIds])

  function reset() {
    camera.current = { x: 0, y: 0, zoom: 1 }
    render.current()
  }

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx || !map) return
    const { points, edges } = map
    const grid = new Map<string, Hover[]>()
    let frame = 0
    let drag: { x: number; y: number } | null = null

    // Limites da árvore (coordenadas do mapa), para o cache da cena inteira.
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (const p of points) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x)
      minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y)
    }
    const PAD = 48
    const MAX_CACHE = 3072
    let cache: { canvas: HTMLCanvasElement; scale: number; ratio: number; version: number } | null = null
    let rebuild = 0

    /** Pinta a árvore em `ctx`, com a origem do mapa em (ox, oy) e só o que cabe em vw × vh. */
    const paint = (ctx: CanvasRenderingContext2D, ox: number, oy: number, scale: number, ratio: number, vw: number, vh: number) => {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, vw, vh)
      const width = vw
      const view = { left: -ox / scale, top: -oy / scale, right: (vw - ox) / scale, bottom: (vh - oy) / scale }
      const visible = (x0: number, y0: number, x1: number, y1: number, pad: number) =>
        Math.max(x0, x1) + pad >= view.left && Math.min(x0, x1) - pad <= view.right && Math.max(y0, y1) + pad >= view.top && Math.min(y0, y1) - pad <= view.bottom
      const unit = points[0]?.unit ?? 0.02
      const textured = Boolean(art) && FRAME_PX * unit * scale >= 7

      // Arte de fundo das maestrias, sob tudo (como no jogo, bem suave).
      if (art) {
        ctx.globalAlpha = DECOR_ALPHA
        for (const point of points) {
          if (!point.decor) continue
          const effect = sprite(art, art.manifest.nodes[point.id]?.effect)
          if (!effect) continue
          const size = DECOR_PX * point.unit * scale
          const px = ox + point.x * scale
          const py = oy + point.y * scale
          if (px + size < 0 || py + size < 0 || px - size > width || py - size > width) continue
          const h = size * effect[4] / effect[3]
          ctx.drawImage(art.pages[effect[0]], effect[1], effect[2], effect[3], effect[4], px - size / 2, py - h / 2, size, h)
        }
        ctx.globalAlpha = 1
      }

      // Conexões: 0 comum, 1 build (azul), 2 alocada (dourada, por cima).
      const groups: [number, number, number, number][][] = [[], [], []]
      const paths = [new Path2D(), new Path2D(), new Path2D()]
      for (const edge of edges) {
        const a = points[edge[0]]
        const b = points[edge[1]]
        const ta = taken.current.has(a.id)
        const tb = taken.current.has(b.id)
        const ha = highlighted.current.has(a.id)
        const hb = highlighted.current.has(b.id)
        const state = ta && tb ? 2 : (ha || hb) && (ha || ta) && (hb || tb) ? 1 : 0
        const segments = groups[state]
        if (edge.length === 4) {
          const [, , cx, cy] = edge
          const radius = Math.hypot(a.x - cx, a.y - cy)
          if (!visible(cx - radius, cy - radius, cx + radius, cy + radius, 2)) continue
          const start = Math.atan2(a.y - cy, a.x - cx)
          let sweep = Math.atan2(b.y - cy, b.x - cx) - start
          if (sweep > Math.PI) sweep -= Math.PI * 2
          if (sweep < -Math.PI) sweep += Math.PI * 2
          const steps = Math.max(2, Math.min(48, Math.ceil(Math.abs(sweep) * radius * scale / 10)))
          let px = a.x
          let py = a.y
          paths[state].moveTo(ox + a.x * scale, oy + a.y * scale)
          for (let i = 1; i <= steps; i++) {
            const angle = start + sweep * i / steps
            const nx = i === steps ? b.x : cx + Math.cos(angle) * radius
            const ny = i === steps ? b.y : cy + Math.sin(angle) * radius
            segments.push([px, py, nx, ny])
            paths[state].lineTo(ox + nx * scale, oy + ny * scale)
            px = nx
            py = ny
          }
        } else {
          if (!visible(a.x, a.y, b.x, b.y, 2)) continue
          segments.push([a.x, a.y, b.x, b.y])
          paths[state].moveTo(ox + a.x * scale, oy + a.y * scale)
          paths[state].lineTo(ox + b.x * scale, oy + b.y * scale)
        }
      }
      const thick = Math.max(1, LINE_PX * unit * scale)
      const strips = art ? [art.lines.normal, art.lines.blue, art.lines.gold] : null
      const colors = ['rgba(157, 163, 174, 0.32)', BLUE, GOLD]
      for (let state = 0; state < 3; state++) {
        if (state > 0) {
          // Brilho da linha: traço largo e translúcido, sem shadowBlur.
          ctx.globalAlpha = 0.18
          ctx.lineWidth = thick * 1.3
          ctx.strokeStyle = colors[state]
          ctx.stroke(paths[state])
          ctx.globalAlpha = 1
        }
        if (textured && strips) {
          const strip = strips[state]
          for (const [x0, y0, x1, y1] of groups[state]) {
            const length = Math.hypot(x1 - x0, y1 - y0) * scale
            if (length < 0.5) continue
            const cos = (x1 - x0) * scale / length
            const sin = (y1 - y0) * scale / length
            ctx.setTransform(ratio * cos, ratio * sin, -ratio * sin, ratio * cos, ratio * (ox + x0 * scale), ratio * (oy + y0 * scale))
            const source = Math.min(strip.width, length * strip.height / thick)
            ctx.drawImage(strip, 0, 0, source, strip.height, 0, -thick / 2, length, thick)
          }
          ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
        } else {
          ctx.lineWidth = state ? thick * 1.2 : Math.min(2, thick)
          ctx.strokeStyle = colors[state]
          ctx.stroke(paths[state])
        }
      }

      const shown: { point: MapPoint; px: number; py: number; owned: boolean; active: boolean }[] = []
      for (const point of points) {
        const px = ox + point.x * scale
        const py = oy + point.y * scale
        if (point.decor || px < -120 || py < -120 || px > width + 120 || py > vh + 120) continue
        shown.push({ point, px, py, owned: taken.current.has(point.id), active: highlighted.current.has(point.id) })
      }
      const frameOf = (point: MapPoint) => art?.manifest.nodes[point.id]
      const artSize = (point: MapPoint) => artSizes(frameOf(point)?.frame)[0] * point.unit * scale
      // Brilhos: azul (build) primeiro, dourado (alocadas) por cima.
      if (art) {
        for (const pass of [0, 1]) {
          const glow = pass ? art.glow.gold : art.glow.blue
          for (const item of shown) {
            if (pass ? !item.owned : !item.active || item.owned) continue
            const size = Math.max(10, artSize(item.point) * GLOW_SCALE)
            ctx.drawImage(glow, item.px - size / 2, item.py - size / 2, size, size)
          }
        }
      }
      for (const { point, px, py, owned, active } of shown) {
        const info = frameOf(point)
        if (textured && art && info) {
          const icon = sprite(art, info.icon)
          if (icon) {
            const size = artSizes(info.frame)[1] * point.unit * scale
            ctx.globalAlpha = owned || active ? 1 : 0.62
            ctx.drawImage(art.pages[icon[0]], icon[1], icon[2], icon[3], icon[4], px - size / 2, py - size / 2, size, size)
            ctx.globalAlpha = 1
          }
          const set = info.frame ? art.manifest.frames[info.frame] : undefined
          const frame = sprite(art, set?.[owned ? 2 : active ? 1 : 0])
          if (frame) {
            const w = artSizes(info.frame)[0] * point.unit * scale
            const h = w * frame[4] / frame[3]
            ctx.drawImage(art.pages[frame[0]], frame[1], frame[2], frame[3], frame[4], px - w / 2, py - h / 2, w, h)
          } else if (!icon) {
            ctx.fillStyle = owned ? GOLD : active ? BLUE : point.color
            ctx.beginPath()
            ctx.arc(px, py, Math.max(2, 20 * point.unit * scale), 0, Math.PI * 2)
            ctx.fill()
          }
        } else {
          const size = Math.min(4, Math.max(0.8, Math.sqrt(scale * 2))) * (0.5 + point.size * 0.55)
          ctx.fillStyle = owned ? GOLD : active ? BLUE : point.color
          ctx.beginPath()
          ctx.arc(px, py, size + (owned || active ? 0.45 : 0), 0, Math.PI * 2)
          ctx.fill()
        }
        if (point.id === destination.current) {
          ctx.lineWidth = 2
          ctx.strokeStyle = BLUE
          ctx.beginPath()
          ctx.arc(px, py, (textured ? artSize(point) / 2 : 4) + 3, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
    }

    const draw = () => {
      frame = 0
      const width = el.getBoundingClientRect().width
      if (!width) return
      const pixels = Math.round(width * window.devicePixelRatio)
      if (el.width !== pixels || el.height !== pixels) el.width = el.height = pixels
      const ratio = pixels / width
      const { x, y, zoom } = camera.current
      const scale = width * zoom / 1000
      const ox = width / 2 + x
      const oy = width / 2 + y

      grid.clear()
      for (const point of points) {
        const px = ox + point.x * scale
        const py = oy + point.y * scale
        if (point.decor || px < 0 || py < 0 || px > width || py > width) continue
        const key = Math.floor(px / CELL) + ',' + Math.floor(py / CELL)
        const bucket = grid.get(key) ?? []
        bucket.push({ point, x: px, y: py })
        grid.set(key, bucket)
      }

      // Zoom afastado: a árvore inteira cabe numa imagem; pinta uma vez e só copia ao arrastar.
      const cw = (maxX - minX) * scale + PAD * 2
      const chh = (maxY - minY) * scale + PAD * 2
      const cacheable = cw * ratio <= MAX_CACHE && chh * ratio <= MAX_CACHE
      if (!cacheable) {
        cache = null
        paint(ctx, ox, oy, scale, ratio, width, width)
        return
      }
      const fresh = cache && cache.scale === scale && cache.ratio === ratio && cache.version === version.current
      const build = () => {
        const off = cache?.canvas ?? document.createElement('canvas')
        off.width = Math.ceil(cw * ratio)
        off.height = Math.ceil(chh * ratio)
        const octx = off.getContext('2d')
        if (!octx) return null
        paint(octx, PAD - minX * scale, PAD - minY * scale, scale, ratio, cw, chh)
        return { canvas: off, scale, ratio, version: version.current }
      }
      // Durante o zoom com a roda, estica a imagem antiga e refaz quando parar.
      if (!fresh && cache && cache.ratio === ratio && cache.version === version.current) {
        clearTimeout(rebuild)
        rebuild = window.setTimeout(() => { cache = build(); schedule() }, 140)
      } else if (!fresh) {
        cache = build()
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, width, width)
      if (!cache) return
      const k = scale / cache.scale
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(cache.canvas, ox + (minX * cache.scale - PAD) * k, oy + (minY * cache.scale - PAD) * k, cache.canvas.width / ratio * k, cache.canvas.height / ratio * k)
    }

    const schedule = () => {
      setHover(null)
      if (!frame) frame = requestAnimationFrame(draw)
    }
    render.current = schedule
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      const cam = camera.current
      const zoom = Math.max(1, Math.min(32, cam.zoom * Math.exp(-event.deltaY * 0.0015)))
      const half = el.getBoundingClientRect().width / 2
      cam.x += (event.offsetX - half - cam.x) * (1 - zoom / cam.zoom)
      cam.y += (event.offsetY - half - cam.y) * (1 - zoom / cam.zoom)
      cam.zoom = zoom
      schedule()
    }
    const down = (event: PointerEvent) => {
      if (event.button !== 0) return
      el.setPointerCapture(event.pointerId)
      drag = { x: event.clientX - camera.current.x, y: event.clientY - camera.current.y }
      setHover(null)
    }
    const release = () => { drag = null }
    const hide = () => setHover(null)
    const move = (event: PointerEvent) => {
      if (drag) {
        camera.current.x = event.clientX - drag.x
        camera.current.y = event.clientY - drag.y
        schedule()
        return
      }
      if (frame) return
      const col = Math.floor(event.offsetX / CELL)
      const row = Math.floor(event.offsetY / CELL)
      let distance = 10
      let closest: MapPoint | null = null
      for (let i = col - 1; i <= col + 1; i++) {
        for (let j = row - 1; j <= row + 1; j++) {
          for (const hit of grid.get(i + ',' + j) ?? []) {
            const d = Math.hypot(hit.x - event.offsetX, hit.y - event.offsetY)
            if (d >= distance) continue
            distance = d
            closest = hit.point
          }
        }
      }
      setHover(closest ? { point: closest, x: event.clientX, y: event.clientY } : null)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(el, { box: 'device-pixel-content-box' })
    window.addEventListener('resize', schedule)
    window.addEventListener('scroll', hide, true)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('pointerdown', down)
    el.addEventListener('lostpointercapture', release)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', hide)
    schedule()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      clearTimeout(rebuild)
      cache = null
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', hide, true)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('lostpointercapture', release)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', hide)
    }
  }, [map, art])

  return (
    <div className="px-tree">
      <canvas ref={canvas} onDoubleClick={reset} aria-label={t('Árvore de passivas. Pontos gastos: {count}. Livres: {free}.', { count: view.count, free: view.free })} />
      <button type="button" onClick={reset} title={t('Reenquadrar árvore')}>{t('Reenquadrar')}</button>
      {failed ? <small>{t('Não foi possível carregar a árvore.')}</small> : null}
      {hover ? <Tooltip hover={hover} owned={view.allocated.includes(hover.point.id)} /> : null}
    </div>
  )
}

function Tooltip({ hover, owned }: { hover: Hover; owned: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const box = ref.current!
    const place = (at: number, size: number, limit: number) =>
      Math.max(4, at + size + 16 <= limit ? at + 12 : Math.min(limit - size - 4, at - size - 12))
    box.style.left = place(hover.x, box.offsetWidth, window.innerWidth) + 'px'
    box.style.top = place(hover.y, box.offsetHeight, window.innerHeight) + 'px'
  }, [hover, owned])
  return createPortal(
    <div ref={ref} role="tooltip" className="px-tree-tip">
      <div>{hover.point.name}</div>
      {hover.point.lines.map((line, index) => <div key={index}>{line}</div>)}
      {owned ? <small>{t('Você já tem')}</small> : null}
    </div>,
    document.body,
  )
}
