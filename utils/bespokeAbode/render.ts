import {
  ABODE_ITEM_MAP,
  ABODE_SURFACE_MAP,
  ABODE_THEME_MAP,
  type AbodeItem,
} from './catalog'
import { footprintOfPlaced, isStretchable, supportFor } from './placement'
import {
  TILE_H,
  TILE_W,
  WALL_H,
  isoToScreen,
  roomBounds,
  sortByDepth,
  spriteRect,
  type Facing,
  type PlacedFootprint,
} from './iso'
import type { AbodeDye, AbodePlaced, AbodeRoom } from './save'

export interface AbodeGhost {
  item: string
  x: number
  y: number
  facing: Facing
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
  pulse?: { uid: string; at: number } | null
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
  for (const item of Object.values(ABODE_ITEM_MAP)) {
    loadImage(item.src, onLoad)
    if (item.mask) loadImage(item.mask, onLoad)
    if (item.back) loadImage(item.back, onLoad)
    if (item.backMask) loadImage(item.backMask, onLoad)
  }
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
  v = 0.5,
): [number, number, number] {
  const [, s, l] = rgbToHsl(r / 255, g / 255, b / 255)
  const mode = dye.mode ?? 'solid'
  let hue = dye.hue
  if (mode === 'rainbow') hue = (dye.hue + v * 300) % 360
  if (mode === 'ombre') {
    const end = dye.hue2 ?? dye.hue
    const delta = ((end - dye.hue + 540) % 360) - 180
    hue = (dye.hue + delta * v + 360) % 360
  }
  let sat = Math.min(1, Math.max(0, (0.22 + 0.62 * s) * dye.sat))
  let light = l + dye.light
  if (mode === 'metal') {
    const sheen = Math.max(0, 1 - Math.abs(l - 0.62) * 4) * 0.22
    light = 0.25 + l * 0.7 + dye.light + sheen
    sat = Math.min(1, sat * 0.85)
  }
  if (mode === 'neon') {
    sat = 1
    light = 0.38 + l * 0.35 + dye.light
  }
  light = Math.min(1, Math.max(0, light))
  const [nr, ng, nb] = hslToRgb(hue, sat, light)
  return [Math.round(nr * 255), Math.round(ng * 255), Math.round(nb * 255)]
}

type DyeSet = {
  dye: AbodeDye | null
  trim?: AbodeDye | null
  accent?: AbodeDye | null
}

const dyePart = (dye: AbodeDye | null | undefined) =>
  dye
    ? `${dye.hue}|${dye.sat}|${dye.light}|${dye.mode ?? ''}|${dye.hue2 ?? ''}`
    : '-'

function dyeKey(src: string, set: DyeSet): string {
  return `${src}|${dyePart(set.dye)}|${dyePart(set.trim)}|${dyePart(set.accent)}`
}

const masks = new Map<string, ImageData>()

function maskFor(item: AbodeItem): ImageData | null | 'pending' {
  if (!item.mask) return null
  const cached = masks.get(item.mask)
  if (cached) return cached
  const image = images.get(item.mask) ?? loadImage(item.mask)
  if (!image.complete) return 'pending'
  if (!image.naturalWidth) return null
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  masks.set(item.mask, data)
  return data
}

function viewOf(item: AbodeItem, facing: number) {
  return facing >= 2 && item.back
    ? { src: item.back, mask: item.backMask }
    : { src: item.src, mask: item.mask }
}

function spriteFor(
  item: AbodeItem,
  set: DyeSet & { facing?: number },
): Img | null {
  const view = viewOf(item, set.facing ?? 0)
  const image = images.get(view.src) ?? loadImage(view.src)
  if (!ready(image)) return null
  if (!set.dye && !set.trim && !set.accent) return image
  const mask = maskFor({ ...item, mask: view.mask })
  if (mask === 'pending') return image
  const key = dyeKey(view.src, set)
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
  const width = canvas.width
  const height = Math.max(1, canvas.height - 1)
  const sameSize =
    !!mask && mask.width === canvas.width && mask.height === canvas.height
  const channels: [AbodeDye | null | undefined, number][] = [
    [set.dye, 0],
    [set.trim, 1],
    [set.accent, 2],
  ]
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3]! < 8) continue
    const pixel = i / 4
    const row = Math.floor(pixel / width)
    const v = row / height
    const r0 = px[i]!
    const g0 = px[i + 1]!
    const b0 = px[i + 2]!
    if (!mask || !sameSize) {
      if (!set.dye) continue
      const [r, g, b] = dyePixel(r0, g0, b0, set.dye, v)
      px[i] = r
      px[i + 1] = g
      px[i + 2] = b
      continue
    }
    let r = r0
    let g = g0
    let b = b0
    for (const [dye, channel] of channels) {
      if (!dye) continue
      const weight = mask.data[i + channel]! / 255
      if (weight <= 0) continue
      const [dr, dg, db] = dyePixel(r0, g0, b0, dye, v)
      r += (dr - r0) * weight
      g += (dg - g0) * weight
      b += (db - b0) * weight
    }
    px[i] = r
    px[i + 1] = g
    px[i + 2] = b
  }
  ctx.putImageData(data, 0, 0)
  if (tinted.size > 160) tinted.clear()
  tinted.set(key, canvas)
  return canvas
}

function alphaFor(item: AbodeItem, facing = 0): ImageData | null {
  const src = viewOf(item, facing).src
  const cached = alphaData.get(src)
  if (cached) return cached
  const image = images.get(src)
  if (!ready(image)) return null
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
  alphaData.set(src, data)
  return data
}

/**
 * Screen size of a wall piece: it fills most of its span along the wall, and tall art is
 * capped so it keeps a margin under the wall top even on the highest level.
 */
export function wallArtSize(
  span: number,
  aspect: number,
  level: number,
  scale = 1,
): { w: number; h: number; lift: number } {
  const lift = 34 + level * 58
  let w = span * WALL_UNIT * 0.92 * scale
  let h = w * aspect
  const maxH = Math.min(WALL_H * 0.5 * scale, WALL_H - lift - 10)
  if (h > maxH) {
    w *= maxH / h
    h = maxH
  }
  return { w, h, lift }
}

export function placedFootprint(placed: {
  item: string
  x: number
  y: number
  facing: Facing
  length?: number
}): PlacedFootprint {
  return footprintOfPlaced(placed)
}

const WALL_UNIT = TILE_W / 2

interface SpriteGeometry {
  kind: 'sprite'
  item: AbodeItem
  rect: ReturnType<typeof spriteRect>
  flip: boolean
  stretch: { dx: number; dy: number } | null
}

interface QuadGeometry {
  kind: 'quad'
  item: AbodeItem
  origin: { x: number; y: number }
  u: { x: number; y: number }
  v: { x: number; y: number }
  w: number
  h: number
  centre: { x: number; y: number }
}

type Geometry = SpriteGeometry | QuadGeometry

function sizedSprite(
  item: AbodeItem,
  fp: PlacedFootprint,
  image: HTMLImageElement,
  scale: number,
) {
  const rect = spriteRect(
    fp,
    image.naturalWidth,
    image.naturalHeight,
    item.fit,
    scale,
  )
  const cap = (item.mount === 'surface' ? WALL_H * 0.42 : WALL_H * 1.02) * scale
  if (rect.h <= cap) return rect
  const k = cap / rect.h
  const w = rect.w * k
  return {
    ...rect,
    x: rect.footX - w / 2,
    y: rect.footY - cap,
    w,
    h: cap,
  }
}

function geometryFor(room: AbodeRoom, placed: AbodePlaced): Geometry | null {
  const item = ABODE_ITEM_MAP[placed.item]
  const image = item
    ? (images.get(viewOf(item, placed.facing).src) ??
      loadImage(viewOf(item, placed.facing).src))
    : undefined
  if (!item || !ready(image)) return null
  const aspect = image.naturalHeight / Math.max(1, image.naturalWidth)
  if (item.mount === 'wall') {
    const span = item.footprint[0]
    const { w, h, lift } = wallArtSize(span, aspect, placed.y, placed.scale)
    const a0 = placed.x * WALL_UNIT + (span * WALL_UNIT - w) / 2
    const half = TILE_H / TILE_W
    const origin =
      placed.facing === 0
        ? { x: a0, y: a0 * half - lift - h }
        : { x: -(a0 + w), y: (a0 + w) * half - lift - h }
    const u = placed.facing === 0 ? { x: 1, y: half } : { x: 1, y: -half }
    const v = { x: 0, y: 1 }
    return {
      kind: 'quad',
      item,
      origin,
      u,
      v,
      w,
      h,
      centre: {
        x: origin.x + (u.x * w) / 2,
        y: origin.y + (u.y * w) / 2 + h / 2,
      },
    }
  }
  if (item.mount === 'rug') {
    const fp = placedFootprint(placed)
    const ax = { x: TILE_W / 2, y: TILE_H / 2 }
    const ay = { x: -TILE_W / 2, y: TILE_H / 2 }
    const origin = isoToScreen(fp.x, fp.y)
    const centre = isoToScreen(fp.x + fp.w / 2, fp.y + fp.d / 2)
    return placed.facing % 2 === 0
      ? { kind: 'quad', item, origin, u: ax, v: ay, w: fp.w, h: fp.d, centre }
      : { kind: 'quad', item, origin, u: ay, v: ax, w: fp.d, h: fp.w, centre }
  }
  const extra = isStretchable(item) ? (placed.length ?? 0) : 0
  const fp = placedFootprint({ ...placed, length: 0 })
  const rect = sizedSprite(item, fp, image, placed.scale)
  const along = extra
    ? placed.facing % 2 === 0
      ? isoToScreen(extra, 0)
      : isoToScreen(0, extra)
    : null
  if (item.mount === 'surface') {
    const support = supportFor(room, placed)
    if (support) {
      const supportGeometry = geometryFor(room, support)
      if (supportGeometry?.kind === 'sprite') {
        const supportItem = ABODE_ITEM_MAP[support.item]!
        const lift = supportGeometry.rect.h * supportItem.surface * 0.92
        rect.y -= lift
        rect.footY -= lift
      }
    }
  }
  return {
    kind: 'sprite',
    item,
    rect,
    flip: placed.facing % 2 === 1 && !item.symmetric,
    stretch: along ? { dx: along.x, dy: along.y } : null,
  }
}

function spriteBounds(geometry: SpriteGeometry) {
  const { rect, stretch } = geometry
  if (!stretch) return { x: rect.x, y: rect.y, w: rect.w, h: rect.h }
  const x = Math.min(rect.x, rect.x + stretch.dx)
  const y = Math.min(rect.y, rect.y + stretch.dy)
  return {
    x,
    y,
    w: rect.w + Math.abs(stretch.dx),
    h: rect.h + Math.abs(stretch.dy),
  }
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Img,
  geometry: SpriteGeometry,
  lift: number,
) {
  const { rect, flip, stretch } = geometry
  ctx.save()
  if (flip) {
    ctx.translate(rect.x + rect.w, rect.y - lift)
    ctx.scale(-1, 1)
  } else {
    ctx.translate(rect.x, rect.y - lift)
  }
  if (!stretch) {
    ctx.drawImage(sprite, 0, 0, rect.w, rect.h)
    ctx.restore()
    return
  }
  const sw = sprite.width
  const sh = sprite.height
  const half = sw / 2
  const strip = Math.max(2, sw * 0.04)
  const stripW = rect.w * (strip / sw)
  const ox = flip ? -stretch.dx : stretch.dx
  const oy = stretch.dy
  ctx.drawImage(sprite, 0, 0, half, sh, 0, 0, rect.w / 2, rect.h)
  const steps = Math.max(1, Math.ceil(Math.abs(ox) / (stripW * 0.6)))
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    ctx.drawImage(
      sprite,
      half - strip / 2,
      0,
      strip,
      sh,
      rect.w / 2 - stripW / 2 + ox * t,
      oy * t,
      stripW,
      rect.h,
    )
  }
  ctx.drawImage(
    sprite,
    half,
    0,
    half,
    sh,
    rect.w / 2 + ox,
    oy,
    rect.w / 2,
    rect.h,
  )
  ctx.restore()
}

function quadLocal(geometry: QuadGeometry, wx: number, wy: number) {
  const { u, v, origin } = geometry
  const det = u.x * v.y - u.y * v.x
  if (!det) return null
  const dx = wx - origin.x
  const dy = wy - origin.y
  return {
    a: (dx * v.y - dy * v.x) / det,
    b: (u.x * dy - u.y * dx) / det,
  }
}

function drawOrder(room: AbodeRoom, placedList: AbodePlaced[]) {
  return sortByDepth(
    placedList.map((placed) => {
      const support = supportFor(room, placed)
      const fp = placedFootprint(support ?? placed)
      return support
        ? { ...fp, x: fp.x + 0.001, y: fp.y + 0.001, placed }
        : { ...fp, placed }
    }),
  )
}

export function pickItem(
  room: AbodeRoom,
  worldX: number,
  worldY: number,
): string | null {
  const mountOf = (placed: AbodePlaced) =>
    ABODE_ITEM_MAP[placed.item]?.mount ?? 'floor'
  const standing = drawOrder(
    room,
    room.items.filter((placed) => {
      const mount = mountOf(placed)
      return mount === 'floor' || mount === 'surface'
    }),
  ).reverse()
  const walls = room.items.filter((placed) => mountOf(placed) === 'wall')
  const rugs = room.items.filter((placed) => mountOf(placed) === 'rug')
  for (const placed of [
    ...standing.map((entry) => entry.placed),
    ...walls,
    ...rugs,
  ]) {
    const geometry = geometryFor(room, placed)
    if (!geometry) continue
    const alpha = alphaFor(geometry.item, placed.facing)
    let u: number
    let v: number
    if (geometry.kind === 'sprite') {
      const { rect, stretch } = geometry
      const bounds = spriteBounds(geometry)
      if (
        worldX < bounds.x ||
        worldX > bounds.x + bounds.w ||
        worldY < bounds.y ||
        worldY > bounds.y + bounds.h
      )
        continue
      let px = worldX
      let py = worldY
      if (stretch) {
        const inBase =
          worldX >= rect.x &&
          worldX <= rect.x + rect.w &&
          worldY >= rect.y &&
          worldY <= rect.y + rect.h
        if (!inBase) {
          px = worldX - stretch.dx
          py = worldY - stretch.dy
          if (
            px < rect.x ||
            px > rect.x + rect.w ||
            py < rect.y ||
            py > rect.y + rect.h
          )
            return placed.uid
        }
      }
      u = (px - rect.x) / rect.w
      if (geometry.flip) u = 1 - u
      v = (py - rect.y) / rect.h
    } else {
      const local = quadLocal(geometry, worldX, worldY)
      if (!local) continue
      u = local.a / geometry.w
      v = local.b / geometry.h
      if (u < 0 || u > 1 || v < 0 || v > 1) continue
    }
    if (!alpha) return placed.uid
    const px = Math.min(alpha.width - 1, Math.floor(u * alpha.width))
    const py = Math.min(alpha.height - 1, Math.floor(v * alpha.height))
    if (alpha.data[(py * alpha.width + px) * 4 + 3]! > 40) return placed.uid
  }
  return null
}

export function wallAt(
  view: AbodeView,
  room: AbodeRoom,
  sx: number,
  sy: number,
): { facing: 0 | 1; along: number; level: number } | null {
  const world = screenToWorld(view, sx, sy)
  const facing: 0 | 1 = world.x >= 0 ? 0 : 1
  const along = Math.abs(world.x) / WALL_UNIT
  const height = Math.abs(world.x) * (TILE_H / TILE_W) - world.y
  const length = facing === 0 ? room.width : room.depth
  if (along < 0 || along > length || height < 0 || height > WALL_H) return null
  return {
    facing,
    along,
    level: Math.max(0, Math.min(2, Math.floor((height - 30) / 58))),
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
  themeFinish: { surface: string; tint: string; tintAlpha: number },
  unitsU: number,
  unitsV: number,
  textureUnits: number,
) {
  const surface = ABODE_SURFACE_MAP[finish.surface]
  const image = surface?.src ? images.get(surface.src) : undefined
  if (surface?.src && ready(image)) {
    const tinted = finish.surface === themeFinish.surface
    const pattern = ctx.createPattern(image, 'repeat')
    if (pattern) {
      const k = textureUnits / image.naturalWidth
      pattern.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]))
      ctx.fillStyle = pattern
      ctx.fillRect(0, 0, unitsU, unitsV)
      if (tinted && themeFinish.tintAlpha > 0) {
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

  const ghostTint = (valid: boolean) =>
    valid
      ? frame.colorSafe
        ? ['rgba(77,163,255,0.3)', '#4da3ff']
        : ['rgba(120,255,170,0.25)', '#7dffb0']
      : frame.colorSafe
        ? ['rgba(255,176,32,0.35)', '#ffb020']
        : ['rgba(255,80,100,0.3)', '#ff5a6e']

  const ghostPlaced: AbodePlaced | null = frame.ghost
    ? {
        uid: '__ghost',
        item: frame.ghost.item,
        x: frame.ghost.x,
        y: frame.ghost.y,
        facing: frame.ghost.facing,
        scale: 1,
        dye: null,
      }
    : null
  const ghostItem = ghostPlaced ? ABODE_ITEM_MAP[ghostPlaced.item] : undefined
  const roomWithGhost: AbodeRoom = ghostPlaced
    ? { ...room, items: [...room.items, ghostPlaced] }
    : room

  const outlineQuad = (
    geometry: QuadGeometry,
    stroke: string,
    fill: string,
  ) => {
    plane(ctx, geometry.origin, geometry.u, geometry.v, () => {
      ctx.fillStyle = fill
      ctx.fillRect(0, 0, geometry.w, geometry.h)
    })
    ctx.save()
    ctx.strokeStyle = stroke
    ctx.lineWidth = 2.5
    ctx.setLineDash([8, 6])
    ctx.beginPath()
    const { origin, u, v, w, h } = geometry
    ctx.moveTo(origin.x, origin.y)
    ctx.lineTo(origin.x + u.x * w, origin.y + u.y * w)
    ctx.lineTo(origin.x + u.x * w + v.x * h, origin.y + u.y * w + v.y * h)
    ctx.lineTo(origin.x + v.x * h, origin.y + v.y * h)
    ctx.closePath()
    ctx.stroke()
    ctx.restore()
  }

  const drawQuad = (placed: AbodePlaced, ghost: boolean) => {
    const geometry = geometryFor(roomWithGhost, placed)
    if (!geometry || geometry.kind !== 'quad') return
    const sprite = spriteFor(geometry.item, placed)
    if (!sprite) return
    if (geometry.item.mount === 'wall') {
      ctx.save()
      ctx.globalAlpha = 0.28
      plane(
        ctx,
        { x: geometry.origin.x + 4, y: geometry.origin.y + 6 },
        geometry.u,
        geometry.v,
        () => {
          ctx.fillStyle = '#000'
          ctx.filter = 'blur(5px)'
          ctx.fillRect(0, 0, geometry.w, geometry.h)
          ctx.filter = 'none'
        },
      )
      ctx.restore()
    }
    ctx.save()
    if (ghost) ctx.globalAlpha = 0.72
    plane(ctx, geometry.origin, geometry.u, geometry.v, () =>
      ctx.drawImage(sprite, 0, 0, geometry.w, geometry.h),
    )
    ctx.restore()
    if (ghost && frame.ghost) {
      const [fill, stroke] = ghostTint(frame.ghost.valid)
      outlineQuad(geometry, stroke!, fill!)
    } else if (placed.uid === frame.selected) {
      outlineQuad(geometry, '#ffffff', 'rgba(255,255,255,0.08)')
    }
  }

  const mountOf = (placed: AbodePlaced) =>
    ABODE_ITEM_MAP[placed.item]?.mount ?? 'floor'

  for (const placed of room.items.filter((entry) => mountOf(entry) === 'wall'))
    drawQuad(placed, false)
  if (ghostPlaced && ghostItem?.mount === 'wall') drawQuad(ghostPlaced, true)
  for (const placed of room.items.filter((entry) => mountOf(entry) === 'rug'))
    drawQuad(placed, false)
  if (ghostPlaced && ghostItem?.mount === 'rug') drawQuad(ghostPlaced, true)

  const selected = room.items.find((placed) => placed.uid === frame.selected)
  if (
    selected &&
    (mountOf(selected) === 'floor' || mountOf(selected) === 'surface')
  )
    diamond(placedFootprint(selected), 'rgba(255,255,255,0.14)', theme.accent)
  if (frame.ghost && ghostItem && ghostItem.mount !== 'wall') {
    const [fill, stroke] = ghostTint(frame.ghost.valid)
    diamond(placedFootprint(frame.ghost), fill!, stroke!)
  }

  const standing = roomWithGhost.items.filter((placed) => {
    const mount = mountOf(placed)
    return mount === 'floor' || mount === 'surface'
  })

  for (const entry of drawOrder(roomWithGhost, standing)) {
    const ghost = entry.placed.uid === '__ghost'
    const geometry = geometryFor(roomWithGhost, entry.placed)
    if (!geometry || geometry.kind !== 'sprite') continue
    const { item, rect, stretch } = geometry
    const sprite = spriteFor(item, entry.placed)
    if (!sprite) continue
    const lift = entry.placed.uid === frame.dragging ? 10 : 0
    const pulse =
      frame.pulse && frame.pulse.uid === entry.placed.uid
        ? (frame.time - frame.pulse.at) / 380
        : 1
    ctx.save()
    ctx.globalAlpha = ghost ? 0.6 : item.mount === 'surface' ? 0.2 : 0.32
    ctx.fillStyle = '#000'
    ctx.beginPath()
    ctx.ellipse(
      rect.footX + (stretch?.dx ?? 0) / 2,
      rect.footY - 2 + (stretch?.dy ?? 0) / 2,
      rect.w * 0.42 + Math.abs(stretch?.dx ?? 0) / 2,
      rect.w * 0.13 + Math.abs(stretch?.dy ?? 0) / 4,
      0,
      0,
      Math.PI * 2,
    )
    ctx.filter = 'blur(6px)'
    ctx.fill()
    ctx.filter = 'none'
    ctx.restore()

    ctx.save()
    if (ghost) ctx.globalAlpha = 0.72
    if (pulse >= 0 && pulse < 1 && !frame.reducedMotion) {
      const k = 1 + 0.14 * Math.sin(pulse * Math.PI) * (1 - pulse)
      ctx.translate(rect.footX, rect.footY)
      ctx.scale(k, 2 - k)
      ctx.translate(-rect.footX, -rect.footY)
    }
    drawSprite(ctx, sprite, geometry, lift)
    ctx.restore()
    if (pulse >= 0 && pulse < 1 && !frame.reducedMotion) {
      ctx.save()
      ctx.globalAlpha = 0.45 * (1 - pulse)
      ctx.fillStyle = '#f3e6d0'
      for (let i = 0; i < 7; i++) {
        const angle = (i / 7) * Math.PI * 2
        const r = rect.w * (0.25 + pulse * 0.45)
        ctx.beginPath()
        ctx.ellipse(
          rect.footX + Math.cos(angle) * r,
          rect.footY + Math.sin(angle) * r * 0.35,
          6 + pulse * 8,
          3 + pulse * 4,
          0,
          0,
          Math.PI * 2,
        )
        ctx.fill()
      }
      ctx.restore()
    }
    if (entry.placed.uid === frame.selected) {
      ctx.save()
      ctx.globalAlpha = 0.5 + 0.25 * Math.sin(frame.time / 260)
      ctx.strokeStyle = '#ffffff'
      ctx.setLineDash([8, 6])
      ctx.lineWidth = 2
      const bounds = spriteBounds(geometry)
      ctx.strokeRect(
        bounds.x - 6,
        bounds.y - 6 - lift,
        bounds.w + 12,
        bounds.h + 12,
      )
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
    const geometry = geometryFor(room, placed)
    if (!geometry) continue
    const rect =
      geometry.kind === 'sprite'
        ? geometry.rect
        : {
            x: geometry.centre.x - geometry.w / 2,
            y: geometry.centre.y - geometry.h / 2,
            w: geometry.w,
            h: Math.max(geometry.h, 60),
            footX: geometry.centre.x,
            footY: geometry.centre.y + geometry.h / 2 + 40,
          }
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
