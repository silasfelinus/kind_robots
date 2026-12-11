// /utils/arcade/paintedArt.ts
//
// Shared painted-art layer for the Arcade cabinets (conductor kr-arcade t-192). Gameplay art is
// generated raster art delivered to `/images/arcade/<cabinet>/<name>.webp` on the media origin.
// Backdrops and plates draw as-is; sprites are rendered on a plain white ground and have that
// ground keyed out once, here, into a cached transparent canvas.
//
// Painted art is presentation only: collision boxes, timing and simulation never read it. Every
// draw takes a `fallback` that paints the existing code-drawn version, used until the image has
// loaded, if it fails, and always headless (tests and the campaign witnesses have no document).

import { loadedImage } from './ghostTrail/bake'

/** The served path of a cabinet's painted asset. */
export function arcadeArt(cabinet: string, name: string): string {
  return `/images/arcade/${cabinet}/${name}.webp`
}

/**
 * Key out the near-white ground connected to the image border, in place.
 * Only pixels reachable from the edge through near-white pixels are cleared, so white inside a
 * sprite (eyes, highlights, a white shirt) survives. Pixels bordering the cleared ground get
 * partial alpha by how white they are, to avoid a white halo.
 */
export function matteWhiteGround(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  threshold = 232,
): number {
  const total = width * height
  const ground = new Uint8Array(total)
  const whiteish = (i: number) => {
    const p = i * 4
    const r = data[p]!
    const g = data[p + 1]!
    const b = data[p + 2]!
    return (
      r >= threshold &&
      g >= threshold &&
      b >= threshold &&
      Math.max(r, g, b) - Math.min(r, g, b) <= 18
    )
  }
  const stack: number[] = []
  const seed = (i: number) => {
    if (!ground[i] && whiteish(i)) {
      ground[i] = 1
      stack.push(i)
    }
  }
  for (let x = 0; x < width; x++) {
    seed(x)
    seed((height - 1) * width + x)
  }
  for (let y = 0; y < height; y++) {
    seed(y * width)
    seed(y * width + width - 1)
  }
  let cleared = 0
  while (stack.length) {
    const i = stack.pop()!
    cleared++
    const x = i % width
    const y = (i - x) / width
    if (x > 0) seed(i - 1)
    if (x < width - 1) seed(i + 1)
    if (y > 0) seed(i - width)
    if (y < height - 1) seed(i + width)
  }
  for (let i = 0; i < total; i++) {
    if (ground[i]) {
      data[i * 4 + 3] = 0
      continue
    }
    const x = i % width
    const y = (i - x) / width
    const touches =
      (x > 0 && ground[i - 1]) ||
      (x < width - 1 && ground[i + 1]) ||
      (y > 0 && ground[i - width]) ||
      (y < height - 1 && ground[i + width])
    if (!touches) continue
    const p = i * 4
    const light = Math.min(data[p]!, data[p + 1]!, data[p + 2]!)
    // 255 → fully clear, 180 and darker → fully opaque.
    const keep = Math.max(0, Math.min(1, (255 - light) / 75))
    data[p + 3] = Math.round(data[p + 3]! * keep)
  }
  return cleared
}

const mattes = new Map<string, HTMLCanvasElement | null>()

/** The sprite at `src` with its white ground keyed out, once loaded; else null. */
export function paintedSprite(src: string): HTMLCanvasElement | null {
  const cached = mattes.get(src)
  if (cached !== undefined) return cached
  const img = loadedImage(src)
  if (!img || typeof document === 'undefined') return null
  let made: HTMLCanvasElement | null = document.createElement('canvas')
  made.width = img.naturalWidth
  made.height = img.naturalHeight
  const b = made.getContext('2d', { willReadFrequently: true })
  if (b) {
    b.drawImage(img, 0, 0)
    try {
      const pixels = b.getImageData(0, 0, made.width, made.height)
      matteWhiteGround(pixels.data, made.width, made.height)
      b.putImageData(pixels, 0, 0)
    } catch {
      made = null // a tainted canvas cannot be keyed; fall back rather than draw a white box
    }
  } else made = null
  mattes.set(src, made)
  return made
}

/** A backdrop or plate drawn as delivered, once loaded; else null. */
export function paintedPlate(src: string): HTMLImageElement | null {
  return loadedImage(src)
}

export type PaintedDrawOptions = {
  /** Key out the white ground (sprites). Plates and backdrops leave this off. */
  sprite?: boolean
  flipX?: boolean
  alpha?: number
  /** contain: whole image inside the box; cover: fill the box, cropping overflow. Default stretch. */
  fit?: 'contain' | 'cover' | 'stretch'
}

/**
 * Draw painted art into the logical box (x, y, w, h), or run `fallback` (the code-drawn version)
 * when it is not available. Returns true when painted art was drawn.
 */
export function drawPainted(
  g: CanvasRenderingContext2D,
  src: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fallback: () => void,
  options: PaintedDrawOptions = {},
): boolean {
  const art = options.sprite ? paintedSprite(src) : paintedPlate(src)
  if (!art) {
    fallback()
    return false
  }
  const iw = art instanceof HTMLCanvasElement ? art.width : art.naturalWidth
  const ih = art instanceof HTMLCanvasElement ? art.height : art.naturalHeight
  let dx = x
  let dy = y
  let dw = w
  let dh = h
  let sx = 0
  let sy = 0
  let sw = iw
  let sh = ih
  if (options.fit === 'contain') {
    const s = Math.min(w / iw, h / ih)
    dw = iw * s
    dh = ih * s
    dx = x + (w - dw) / 2
    dy = y + (h - dh)
  } else if (options.fit === 'cover') {
    const s = Math.max(w / iw, h / ih)
    sw = w / s
    sh = h / s
    sx = (iw - sw) / 2
    sy = (ih - sh) / 2
  }
  g.save()
  if (options.alpha !== undefined) g.globalAlpha *= options.alpha
  if (options.flipX) {
    g.translate(dx + dw, dy)
    g.scale(-1, 1)
    dx = 0
    dy = 0
  }
  g.imageSmoothingEnabled = true
  g.drawImage(art, sx, sy, sw, sh, dx, dy, dw, dh)
  g.restore()
  return true
}
