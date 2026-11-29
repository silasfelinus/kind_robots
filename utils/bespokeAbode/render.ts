import {
  ABODE_ITEM_MAP,
  ABODE_SURFACE_MAP,
  ABODE_THEME_MAP,
  type AbodeItem,
} from './catalog'
import {
  TILE_H,
  TILE_W,
  WALL_H,
  footprintFor,
  isoToScreen,
  roomBounds,
  sortByDepth,
  spriteRect,
  type PlacedFootprint,
} from './iso'
import type { AbodeDye, AbodePlaced, AbodeRoom } from './save'

export interface AbodeGhost {
  item: string
  x: number
  y: number
  facing: 0 | 1
  valid: boolean
}

export interface AbodeView {
  scale: number
  offsetX: number
  offsetY: number
}

export interface AbodeFrame {
  room: AbodeRoom
  selected: string | null
  ghost: AbodeGhost | null
  hoverTile: { x: number; y: number } | null
  showGrid: boolean
  time: number
  reducedMotion: boolean
  dragging: string | null
  colorSafe?: boolean
}

type Img = HTMLImageElement | HTMLCanvasElement

const images = new Map<string, HTMLImageElement>()
const tinted = new Map<string, HTMLCanvasElement>()
const alphaData = new Map<string, ImageData>()

export function loadImage(src: string, onLoad?: () => void): HTMLImageElement {
  const existing = images.get(src)
  if (existing) return existing
  const image = new Image()
  image.decoding = 'async'
  image.src = src
  if (onLoad) image.addEventListener('load', onLoad, { once: true })
  images.set(src, image)
  return image
}

export function preloadAbodeArt(onLoad: () => void): void {
  for (const item of Object.values(ABODE_ITEM_MAP)) loadImage(item.src, onLoad)
  for (const surface of Object.values(ABODE_SURFACE_MAP))
    if (surface.src) loadImage(surface.src, onLoad)
}

const ready = (
  image: HTMLImageElement | undefined,
): image is HTMLImageElement =>
  !!image && image.complete && image.naturalWidth > 0

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  const h =
    max === r
      ? (g - b) / d + (g < b ? 6 : 0)
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4
  return [h * 60, s, l]
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s
  const hp = (((h % 360) + 360) % 360) / 60
  const x = c * (1 - Math.abs((hp % 2) - 1))
  const [r1, g1, b1] =
    hp < 1
      ? [c, x, 0]
      : hp < 2
        ? [x, c, 0]
        : hp < 3
          ? [0, c, x]
          : hp < 4
            ? [0, x, c]
            : hp < 5
              ? [x, 0, c]
              : [c, 0, x]
  const m = l - c / 2
  return [r1 + m, g1 + m, b1 + m]
}

export function dyePixel(
  r: number,
  g: number,
  b: number,
  dye: AbodeDye,
): [number, number, number] {
  const [, s, l] = rgbToHsl(r / 255, g / 255, b / 255)
  const sat = Math.min(1, Math.max(0, (0.22 + 0.62 * s) * dye.sat))
  const light = Math.min(1, Math.max(0, l + dye.light))
  const [nr, ng, nb] = hslToRgb(dye.hue, sat, light)
  return [Math.round(nr * 255), Math.round(ng * 255), Math.round(nb * 255)]
}

function dyeKey(src: string, dye: AbodeDye | null): string {
  return dye ? `${src}|${dye.hue}|${dye.sat}|${dye.light}` : src
}

function spriteFor(item: AbodeItem, dye: AbodeDye | null): Img | null {
  const image = images.get(item.src)
  if (!ready(image)) return null
  if (!dye) return image
  const key = dyeKey(item.src, dye)
  const cached = tinted.get(key)
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return image
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const px = data.data
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3]! < 8) continue
    const [r, g, b] = dyePixel(px[i]!, px[i + 1]!, px[i + 2]!, dye)
    px[i] = r
    px[i + 1] = g
    px[i + 2] = b
  }
  ctx.putImageData(data, 0, 0)
  if (tinted.size > 160) tinted.clear()
  tinted.set(key, canvas)
  return canvas
}

function alphaFor(item: AbodeItem): ImageData | null {
  const cached = alphaData.get(item.src)
  if (cached) return cached
  const image = images.get(item.src)
  if (!ready(image)) return null
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  alphaData.set(item.src, data)
  return data
}

export function placedFootprint(placed: {
  item: string
  x: number
  y: number
  facing: 0 | 1
}): PlacedFootprint {
  const item = ABODE_ITEM_MAP[placed.item]
  const [w, d] = item ? footprintFor(item.footprint, placed.facing) : [1, 1]
  return { x: placed.x, y: placed.y, w, d }
}

function itemRect(placed: AbodePlaced) {
  const item = ABODE_ITEM_MAP[placed.item]
  const image = item ? images.get(item.src) : undefined
  if (!item || !ready(image)) return null
  return {
    item,
    rect: spriteRect(
      placedFootprint(placed),
      image.naturalWidth,
      image.naturalHeight,
      item.fit,
      placed.scale,
    ),
  }
}

export function fitView(
  width: number,
  height: number,
  room: AbodeRoom,
  padding = 0.08,
): AbodeView {
  const bounds = roomBounds(room.width, room.depth)
  const scale = Math.min(
    (width * (1 - padding * 2)) / bounds.w,
    (height * (1 - padding * 2)) / bounds.h,
  )
  return {
    scale,
    offsetX: width / 2 - (bounds.left + bounds.w / 2) * scale,
    offsetY: height / 2 - (bounds.top + bounds.h / 2) * scale,
  }
}

export function screenToWorld(view: AbodeView, sx: number, sy: number) {
  return {
    x: (sx - view.offsetX) / view.scale,
    y: (sy - view.offsetY) / view.scale,
  }
}

export function pickItem(
  room: AbodeRoom,
  worldX: number,
  worldY: number,
): string | null {
  const ordered = sortByDepth(
    room.items.map((placed) => ({ ...placedFootprint(placed), placed })),
  ).reverse()
  for (const entry of ordered) {
    const found = itemRect(entry.placed)
    if (!found) continue
    const { rect, item } = found
    if (
      worldX < rect.x ||
      worldX > rect.x + rect.w ||
      worldY < rect.y ||
      worldY > rect.y + rect.h
    )
      continue
    const alpha = alphaFor(item)
    if (!alpha) return entry.placed.uid
    let u = (worldX - rect.x) / rect.w
    if (entry.placed.facing === 1 && !item.symmetric) u = 1 - u
    const v = (worldY - rect.y) / rect.h
    const px = Math.min(alpha.width - 1, Math.floor(u * alpha.width))
    const py = Math.min(alpha.height - 1, Math.floor(v * alpha.height))
    if (alpha.data[(py * alpha.width + px) * 4 + 3]! > 40)
      return entry.placed.uid
  }
  return null
}

function plane(
  ctx: CanvasRenderingContext2D,
  origin: { x: number; y: number },
  u: { x: number; y: number },
  v: { x: number; y: number },
  draw: () => void,
) {
  ctx.save()
  ctx.transform(u.x, u.y, v.x, v.y, origin.x, origin.y)
  draw()
  ctx.restore()
}

function finishFill(
  ctx: CanvasRenderingContext2D,
  finish: AbodeRoom['wall'],
  themeFinish: { tint: string; tintAlpha: number },
  unitsU: number,
  unitsV: number,
  textureUnits: number,
) {
  const surface = ABODE_SURFACE_MAP[finish.surface]
  const image = surface?.src ? images.get(surface.src) : undefined
  if (surface?.src && ready(image)) {
    const pattern = ctx.createPattern(image, 'repeat')
    if (pattern) {
      const k = textureUnits / image.naturalWidth
      pattern.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]))
      ctx.fillStyle = pattern
      ctx.fillRect(0, 0, unitsU, unitsV)
      if (themeFinish.tintAlpha > 0) {
        ctx.globalAlpha = themeFinish.tintAlpha
        ctx.fillStyle = themeFinish.tint
        ctx.fillRect(0, 0, unitsU, unitsV)
        ctx.globalAlpha = 1
      }
      return
    }
  }
  ctx.fillStyle = finish.paint
  ctx.fillRect(0, 0, unitsU, unitsV)
}

const LIGHT_GRADE = {
  day: { color: '#fff6e0', alpha: 0, lamp: 0.18 },
  dusk: { color: '#5a2a6e', alpha: 0.22, lamp: 0.55 },
  night: { color: '#0b1030', alpha: 0.48, lamp: 0.95 },
}

export function drawRoom(
  ctx: CanvasRenderingContext2D,
  view: AbodeView,
  frame: AbodeFrame,
) {
  const { room } = frame
  const theme = ABODE_THEME_MAP[room.theme]
  const W = room.width
  const D = room.depth
  ctx.save()
  ctx.translate(view.offsetX, view.offsetY)
  ctx.scale(view.scale, view.scale)

  const back = isoToScreen(0, 0)
  const right = isoToScreen(W, 0)
  const left = isoToScreen(0, D)
  const front = isoToScreen(W, D)

  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.45)'
  ctx.shadowBlur = 60
  ctx.shadowOffsetY = 30
  ctx.beginPath()
  ctx.moveTo(back.x, back.y - WALL_H)
  ctx.lineTo(right.x, right.y - WALL_H)
  ctx.lineTo(right.x, right.y + 22)
  ctx.lineTo(front.x, front.y + 22)
  ctx.lineTo(left.x, left.y + 22)
  ctx.lineTo(left.x, left.y - WALL_H)
  ctx.closePath()
  ctx.fillStyle = '#1a1424'
  ctx.fill()
  ctx.restore()

  const slab = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    shade: string,
  ) => {
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.lineTo(b.x, b.y + 22)
    ctx.lineTo(a.x, a.y + 22)
    ctx.closePath()
    ctx.fillStyle = shade
    ctx.fill()
  }
  slab(left, front, '#3b2f45')
  slab(front, right, '#2a2133')

  const unit = TILE_W / 2
  plane(
    ctx,
    { x: back.x, y: back.y - WALL_H },
    { x: 1, y: TILE_H / TILE_W },
    { x: 0, y: 1 },
    () => finishFill(ctx, room.wall, theme.wall, W * unit, WALL_H, 150),
  )
  plane(
    ctx,
    { x: back.x, y: back.y - WALL_H },
    { x: -1, y: TILE_H / TILE_W },
    { x: 0, y: 1 },
    () => finishFill(ctx, room.wall, theme.wall, D * unit, WALL_H, 150),
  )

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(back.x, back.y - WALL_H)
  ctx.lineTo(left.x, left.y - WALL_H)
  ctx.lineTo(left.x, left.y)
  ctx.lineTo(back.x, back.y)
  ctx.closePath()
  ctx.fillStyle = 'rgba(255,240,220,0.07)'
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(back.x, back.y - WALL_H)
  ctx.lineTo(right.x, right.y - WALL_H)
  ctx.lineTo(right.x, right.y)
  ctx.lineTo(back.x, back.y)
  ctx.closePath()
  ctx.fillStyle = 'rgba(10,0,20,0.16)'
  ctx.fill()
  const corner = ctx.createLinearGradient(back.x - 40, 0, back.x + 40, 0)
  corner.addColorStop(0, 'rgba(0,0,0,0)')
  corner.addColorStop(0.5, 'rgba(0,0,0,0.22)')
  corner.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = corner
  ctx.fillRect(back.x - 40, back.y - WALL_H, 80, WALL_H + 10)
  ctx.restore()

  const trim = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    ctx.beginPath()
    ctx.moveTo(a.x, a.y - WALL_H)
    ctx.lineTo(b.x, b.y - WALL_H)
    ctx.lineTo(b.x, b.y - WALL_H + 10)
    ctx.lineTo(a.x, a.y - WALL_H + 10)
    ctx.closePath()
    ctx.fillStyle = theme.accent
    ctx.globalAlpha = 0.7
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.beginPath()
    ctx.moveTo(a.x, a.y - 14)
    ctx.lineTo(b.x, b.y - 14)
    ctx.lineTo(b.x, b.y)
    ctx.lineTo(a.x, a.y)
    ctx.closePath()
    ctx.fillStyle = 'rgba(0,0,0,0.28)'
    ctx.fill()
  }
  trim(left, back)
  trim(back, right)

  plane(
    ctx,
    back,
    { x: 1, y: TILE_H / TILE_W },
    { x: -1, y: TILE_H / TILE_W },
    () => finishFill(ctx, room.floor, theme.floor, W * unit, D * unit, 170),
  )

  const ao = ctx.createLinearGradient(0, back.y, 0, back.y + TILE_H * 2)
  ao.addColorStop(0, 'rgba(0,0,0,0.28)')
  ao.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(back.x, back.y)
  ctx.lineTo(right.x, right.y)
  ctx.lineTo(front.x, front.y)
  ctx.lineTo(left.x, left.y)
  ctx.closePath()
  ctx.clip()
  ctx.fillStyle = ao
  ctx.fillRect(left.x, back.y, right.x - left.x, TILE_H * 2)
  ctx.restore()

  if (frame.showGrid || frame.ghost || frame.dragging) {
    ctx.save()
    ctx.strokeStyle = 'rgba(255,255,255,0.16)'
    ctx.lineWidth = 1.2
    for (let i = 0; i <= W; i++) {
      const a = isoToScreen(i, 0)
      const b = isoToScreen(i, D)
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
    }
    for (let j = 0; j <= D; j++) {
      const a = isoToScreen(0, j)
      const b = isoToScreen(W, j)
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
    }
    ctx.restore()
  }

  const diamond = (fp: PlacedFootprint, fill: string, stroke: string) => {
    const a = isoToScreen(fp.x, fp.y)
    const b = isoToScreen(fp.x + fp.w, fp.y)
    const c = isoToScreen(fp.x + fp.w, fp.y + fp.d)
    const d = isoToScreen(fp.x, fp.y + fp.d)
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.lineTo(c.x, c.y)
    ctx.lineTo(d.x, d.y)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = stroke
    ctx.lineWidth = 2.5
    ctx.stroke()
  }

  const selected = room.items.find((placed) => placed.uid === frame.selected)
  if (selected)
    diamond(placedFootprint(selected), 'rgba(255,255,255,0.14)', theme.accent)
  if (frame.ghost) {
    diamond(
      placedFootprint(frame.ghost),
      frame.ghost.valid
        ? frame.colorSafe
          ? 'rgba(77,163,255,0.3)'
          : 'rgba(120,255,170,0.25)'
        : frame.colorSafe
          ? 'rgba(255,176,32,0.35)'
          : 'rgba(255,80,100,0.3)',
      frame.ghost.valid
        ? frame.colorSafe
          ? '#4da3ff'
          : '#7dffb0'
        : frame.colorSafe
          ? '#ffb020'
          : '#ff5a6e',
    )
  }

  const drawables: (PlacedFootprint & {
    placed: AbodePlaced
    ghost: boolean
  })[] = room.items.map((placed) => ({
    ...placedFootprint(placed),
    placed,
    ghost: false,
  }))
  if (frame.ghost) {
    drawables.push({
      ...placedFootprint(frame.ghost),
      placed: {
        uid: '__ghost',
        item: frame.ghost.item,
        x: frame.ghost.x,
        y: frame.ghost.y,
        facing: frame.ghost.facing,
        scale: 1,
        dye: null,
      },
      ghost: true,
    })
  }

  for (const entry of sortByDepth(drawables)) {
    const found = itemRect(entry.placed)
    if (!found) continue
    const { item, rect } = found
    const sprite = spriteFor(item, entry.placed.dye)
    if (!sprite) continue
    const lift = entry.placed.uid === frame.dragging ? 10 : 0
    ctx.save()
    ctx.globalAlpha = entry.ghost ? 0.6 : 0.32
    ctx.fillStyle = '#000'
    ctx.beginPath()
    ctx.ellipse(
      rect.footX,
      rect.footY - 2,
      rect.w * 0.42,
      rect.w * 0.13,
      0,
      0,
      Math.PI * 2,
    )
    ctx.filter = 'blur(6px)'
    ctx.fill()
    ctx.filter = 'none'
    ctx.restore()

    ctx.save()
    if (entry.ghost) ctx.globalAlpha = 0.72
    const flip = entry.placed.facing === 1 && !item.symmetric
    if (flip) {
      ctx.translate(rect.x + rect.w, rect.y - lift)
      ctx.scale(-1, 1)
      ctx.drawImage(sprite, 0, 0, rect.w, rect.h)
    } else {
      ctx.drawImage(sprite, rect.x, rect.y - lift, rect.w, rect.h)
    }
    ctx.restore()
    if (entry.placed.uid === frame.selected) {
      ctx.save()
      ctx.globalAlpha = 0.5 + 0.25 * Math.sin(frame.time / 260)
      ctx.strokeStyle = '#ffffff'
      ctx.setLineDash([8, 6])
      ctx.lineWidth = 2
      ctx.strokeRect(rect.x - 6, rect.y - 6 - lift, rect.w + 12, rect.h + 12)
      ctx.restore()
    }
  }

  const grade = LIGHT_GRADE[room.lighting]
  if (grade.alpha > 0) {
    ctx.save()
    ctx.globalCompositeOperation = 'source-atop'
    ctx.globalAlpha = grade.alpha * 1.3
    ctx.fillStyle = grade.color
    const bounds = roomBounds(W, D)
    ctx.fillRect(
      bounds.left - 40,
      bounds.top - 40,
      bounds.w + 80,
      bounds.h + 100,
    )
    ctx.restore()
  }

  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const placed of room.items) {
    const item = ABODE_ITEM_MAP[placed.item]
    if (!item?.glows) continue
    const found = itemRect(placed)
    if (!found) continue
    const { rect } = found
    const flicker = frame.reducedMotion
      ? 1
      : 0.92 + 0.08 * Math.sin(frame.time / 140 + rect.x)
    const radius = rect.h * 0.9
    const cx = rect.footX
    const cy = rect.y + rect.h * 0.22
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius)
    glow.addColorStop(0, theme.glow)
    glow.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.globalAlpha = grade.lamp * 0.55 * flicker
    ctx.fillStyle = glow
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2)
    const pool = ctx.createRadialGradient(
      cx,
      rect.footY,
      2,
      cx,
      rect.footY,
      radius * 1.3,
    )
    pool.addColorStop(0, theme.glow)
    pool.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.globalAlpha = grade.lamp * 0.35 * flicker
    ctx.fillStyle = pool
    ctx.beginPath()
    ctx.ellipse(cx, rect.footY, radius * 1.3, radius * 0.6, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  if (!frame.reducedMotion) drawMotes(ctx, room, frame.time)
  ctx.restore()
}

const MOTE_STYLE: Record<
  AbodeRoom['theme'],
  { color: string; rise: number; size: number }
> = {
  haunted: { color: '#cdb6ff', rise: -6, size: 2.4 },
  villain: { color: '#ff5468', rise: -18, size: 1.8 },
  opulent: { color: '#ffe7a8', rise: -4, size: 2.2 },
  kawaii: { color: '#ffd1ec', rise: -10, size: 3 },
  conventional: { color: '#fff4dc', rise: -3, size: 1.6 },
  treehouse: { color: '#e9ff8a', rise: -8, size: 2.6 },
}

function drawMotes(
  ctx: CanvasRenderingContext2D,
  room: AbodeRoom,
  time: number,
) {
  const style = MOTE_STYLE[room.theme]
  const bounds = roomBounds(room.width, room.depth)
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.fillStyle = style.color
  for (let i = 0; i < 26; i++) {
    const seed = (i * 9301 + 49297) % 233280
    const fx = (seed / 233280) * bounds.w + bounds.left
    const period = 9000 + (i % 7) * 1300
    const phase = ((time + i * 977) % period) / period
    const fy = bounds.bottom - phase * bounds.h * 0.9
    const sway = Math.sin(time / 900 + i) * 18
    ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.55
    ctx.beginPath()
    ctx.arc(fx + sway, fy + style.rise, style.size, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function tileAt(
  view: AbodeView,
  room: AbodeRoom,
  sx: number,
  sy: number,
) {
  const world = screenToWorld(view, sx, sy)
  const a = world.x / (TILE_W / 2)
  const b = world.y / (TILE_H / 2)
  const x = (a + b) / 2
  const y = (b - a) / 2
  if (x < 0 || y < 0 || x >= room.width || y >= room.depth) return null
  return { x: Math.floor(x), y: Math.floor(y), fx: x, fy: y }
}
