// /utils/arcade/paintedFit.ts
//
// Fitting painted sprites (utils/arcade/paintedArt.ts, conductor kr-arcade t-192) into the box a
// code-drawn pixel sprite occupies. A render comes back as a subject somewhere inside a square of
// white; paintedSprite() keys the white out, and this trims the result to the subject's own
// bounds and steps it down in halves to a play-sized copy (one big bilinear shrink of a 768 px
// render into a 20 px sprite shimmers), so the painted subject fills the same box the pixel sprite
// did, bottom-aligned. Presentation only: positions and boxes come from the existing draw code,
// and headless (no document) every call runs the code-drawn fallback.

import { paintedSprite } from './paintedArt'
import { drawSprite, type PixelSprite, type SpriteDrawOptions } from './snes'

/** Longest edge kept for play; the HD style magnifies logical pixels at most about 6x. */
const PLAY_EDGE = 256
const fitted = new Map<string, HTMLCanvasElement | null>()

function opaqueBounds(c: HTMLCanvasElement) {
  const b = c.getContext('2d', { willReadFrequently: true })
  if (!b) return null
  let data: Uint8ClampedArray
  try {
    data = b.getImageData(0, 0, c.width, c.height).data
  } catch {
    return null
  }
  let x0 = c.width
  let y0 = c.height
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (data[(y * c.width + x) * 4 + 3]! > 24) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

/** The keyed sprite at `src`, trimmed to its subject and shrunk for play; null until loaded. */
export function fittedSprite(src: string): HTMLCanvasElement | null {
  const known = fitted.get(src)
  if (known !== undefined) return known
  const keyed = paintedSprite(src)
  if (!keyed) return null // not loaded yet (or headless): ask again next frame
  const box = opaqueBounds(keyed)
  let out: HTMLCanvasElement | null = null
  if (box) {
    let from: HTMLCanvasElement = keyed
    let sx = box.x
    let sy = box.y
    let w = box.w
    let h = box.h
    // Halve until the longest edge is near the play size, each step a smooth 2:1 shrink.
    while (Math.max(w, h) > PLAY_EDGE * 2) {
      const step = document.createElement('canvas')
      step.width = Math.max(1, Math.round(w / 2))
      step.height = Math.max(1, Math.round(h / 2))
      const s = step.getContext('2d')
      if (!s) break
      s.imageSmoothingEnabled = true
      s.imageSmoothingQuality = 'high'
      s.drawImage(from, sx, sy, w, h, 0, 0, step.width, step.height)
      from = step
      sx = 0
      sy = 0
      w = step.width
      h = step.height
    }
    out = document.createElement('canvas')
    const k = Math.min(1, PLAY_EDGE / Math.max(w, h))
    out.width = Math.max(1, Math.round(w * k))
    out.height = Math.max(1, Math.round(h * k))
    const o = out.getContext('2d')
    if (o) {
      o.imageSmoothingEnabled = true
      o.imageSmoothingQuality = 'high'
      o.drawImage(from, sx, sy, w, h, 0, 0, out.width, out.height)
    } else out = null
  }
  fitted.set(src, out)
  return out
}

export type PaintedBoxOptions = {
  flipX?: boolean
  flipY?: boolean
  alpha?: number
  /** Where the subject sits in the box: on its floor (default) or in its middle. */
  align?: 'bottom' | 'center'
  /** Grow the box about its floor (or middle) by this factor; the default 1 keeps it. */
  grow?: number
}

/**
 * Draw the painted sprite at `src` contained in the box (x, y, w, h), else run `fallback`.
 * Returns true when painted art was drawn.
 */
export function drawPaintedBox(
  g: CanvasRenderingContext2D,
  src: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fallback: () => void,
  options: PaintedBoxOptions = {},
): boolean {
  const art = fittedSprite(src)
  if (!art) {
    fallback()
    return false
  }
  const grow = options.grow ?? 1
  const bw = w * grow
  const bh = h * grow
  const bx = x - (bw - w) / 2
  const by = options.align === 'center' ? y - (bh - h) / 2 : y - (bh - h)
  const s = Math.min(bw / art.width, bh / art.height)
  const dw = art.width * s
  const dh = art.height * s
  const dx = bx + (bw - dw) / 2
  const dy = options.align === 'center' ? by + (bh - dh) / 2 : by + bh - dh
  g.save()
  if (options.alpha !== undefined) g.globalAlpha *= options.alpha
  g.translate(dx + (options.flipX ? dw : 0), dy + (options.flipY ? dh : 0))
  g.scale(options.flipX ? -1 : 1, options.flipY ? -1 : 1)
  g.imageSmoothingEnabled = true
  g.drawImage(art, 0, 0, dw, dh)
  g.restore()
  return true
}

/**
 * drawSprite's drop-in: the painted sprite at `src` in the box `sprite` would fill at (x, y) with
 * the same anchor, flips and alpha; the pixel sprite itself until the art has loaded.
 */
export function drawPaintedSprite(
  g: CanvasRenderingContext2D,
  src: string,
  sprite: PixelSprite,
  x: number,
  y: number,
  options: SpriteDrawOptions & { grow?: number } = {},
): boolean {
  const scale = options.scale ?? 1
  const w = sprite.width * scale
  const h = sprite.height * scale
  const anchor = options.anchor ?? 'center'
  const left = Math.round(anchor === 'topleft' ? x : x - w / 2)
  const top = Math.round(
    anchor === 'topleft' ? y : anchor === 'feet' ? y - h : y - h / 2,
  )
  return drawPaintedBox(
    g,
    src,
    left,
    top,
    w,
    h,
    () => drawSprite(g, sprite, x, y, options),
    {
      flipX: options.flipX,
      flipY: options.flipY,
      alpha: options.alpha,
      align: anchor === 'feet' ? 'bottom' : 'center',
      grow: options.grow,
    },
  )
}
