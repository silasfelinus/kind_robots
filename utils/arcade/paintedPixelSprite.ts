// /utils/arcade/paintedPixelSprite.ts
//
// Painted stand-ins for code-drawn pixel sprites (conductor kr-arcade t-192). A painted sprite is
// rendered on plain white with a margin round the subject; paintedArt.ts keys the white out, and
// this module trims what is left to the subject's own bounds so it fills the same logical box the
// pixel sprite covered, instead of shrinking by the render's margin.
//
// Presentation only: positions and boxes come from the pixel sprite and the caller's coordinates,
// exactly as drawSprite would place them. Headless (tests, campaign witnesses) and until the image
// has loaded, the pixel sprite draws as before.

import { paintedSprite } from './paintedArt'
import { drawSprite, type PixelSprite, type SpriteDrawOptions } from './snes'

type Box = { x: number; y: number; w: number; h: number }

const trims = new WeakMap<HTMLCanvasElement, Box>()

/** The bounds of a keyed sprite's visible pixels (alpha above a faint threshold), cached. */
export function opaqueBounds(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  minAlpha = 24,
): Box {
  let x0 = width
  let y0 = height
  let x1 = -1
  let y1 = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3]! < minAlpha) continue
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  }
  if (x1 < 0) return { x: 0, y: 0, w: width, h: height }
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 }
}

function trimOf(canvas: HTMLCanvasElement): Box {
  const cached = trims.get(canvas)
  if (cached) return cached
  let box: Box = { x: 0, y: 0, w: canvas.width, h: canvas.height }
  const k = canvas.getContext('2d', { willReadFrequently: true })
  if (k) {
    try {
      const pixels = k.getImageData(0, 0, canvas.width, canvas.height)
      box = opaqueBounds(pixels.data, canvas.width, canvas.height)
    } catch {
      // keep the whole canvas
    }
  }
  trims.set(canvas, box)
  return box
}

/** The logical box drawSprite covers for this sprite, anchor and scale. */
export function pixelSpriteBox(
  sprite: PixelSprite,
  x: number,
  y: number,
  options: SpriteDrawOptions = {},
): Box {
  const scale = options.scale ?? 1
  const w = sprite.width * scale
  const h = sprite.height * scale
  const anchor = options.anchor ?? 'center'
  const left = Math.round(anchor === 'topleft' ? x : x - w / 2)
  const top = Math.round(
    anchor === 'topleft' ? y : anchor === 'feet' ? y - h : y - h / 2,
  )
  return { x: left, y: top, w, h }
}

export type PaintedSpriteOptions = {
  flipX?: boolean
  alpha?: number
  /** Grow the box about its bottom centre (1 = the pixel sprite's own box). */
  grow?: number
  /** Turn about the box centre, in radians (a top-down sprite following its heading). */
  rotate?: number
}

/**
 * Draw the trimmed painted sprite at `src` contained in the box (x, y, w, h), bottom-aligned and
 * centred across; returns false (drawing nothing) when it is not available.
 */
export function drawPaintedInBox(
  g: CanvasRenderingContext2D,
  src: string,
  box: Box,
  options: PaintedSpriteOptions = {},
): boolean {
  const art = paintedSprite(src)
  if (!art) return false
  const t = trimOf(art)
  const grow = options.grow ?? 1
  const bw = box.w * grow
  const bh = box.h * grow
  const bx = box.x + (box.w - bw) / 2
  const by = box.y + box.h - bh
  const s = Math.min(bw / t.w, bh / t.h)
  const dw = t.w * s
  const dh = t.h * s
  const dx = bx + (bw - dw) / 2
  const dy = by + bh - dh
  g.save()
  if (options.alpha !== undefined) g.globalAlpha *= options.alpha
  if (options.rotate) {
    const cx = box.x + box.w / 2
    const cy = box.y + box.h / 2
    g.translate(cx, cy)
    g.rotate(options.rotate)
    g.translate(-cx, -cy)
  }
  if (options.flipX) {
    g.translate(dx * 2 + dw, 0)
    g.scale(-1, 1)
  }
  g.imageSmoothingEnabled = true
  g.drawImage(art, t.x, t.y, t.w, t.h, dx, dy, dw, dh)
  g.restore()
  return true
}

/**
 * A pixel sprite's painted stand-in: drawn in the box `drawSprite(g, sprite, x, y, options)` would
 * cover, or that very drawSprite call when the painted art is not available.
 */
export function drawPaintedSprite(
  g: CanvasRenderingContext2D,
  src: string,
  sprite: PixelSprite,
  x: number,
  y: number,
  options: SpriteDrawOptions & { grow?: number } = {},
): boolean {
  const box = pixelSpriteBox(sprite, x, y, options)
  if (
    drawPaintedInBox(g, src, box, {
      flipX: options.flipX,
      alpha: options.alpha,
      grow: options.grow,
    })
  )
    return true
  drawSprite(g, sprite, x, y, options)
  return false
}
