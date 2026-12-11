// /utils/arcade/paintedSpriteBox.ts
//
// A pixel sprite's slot drawn with painted art (conductor kr-arcade t-192): the painted image goes
// in the box `drawSprite` would fill, anchored the same way, and the pixel sprite itself is the
// code-drawn fallback (headless, before the image loads, or if it never does). Presentation only.

import { drawPainted } from './paintedArt'
import { drawSprite, type PixelSprite, type SpriteDrawOptions } from './snes'

export type PaintedSpriteOptions = SpriteDrawOptions & {
  /**
   * Grow the painted box around the sprite's anchor (1 = the pixel sprite's own size). Painted
   * subjects keep a little air inside their image, so a slightly larger box reads the same size.
   */
  grow?: number
}

/** The logical box (x, y, w, h) a pixel sprite occupies when drawn at (x, y), grown by `grow`. */
export function spriteBox(
  sprite: PixelSprite,
  x: number,
  y: number,
  options: PaintedSpriteOptions = {},
): [number, number, number, number] {
  const scale = options.scale ?? 1
  const grow = options.grow ?? 1
  const w0 = sprite.width * scale
  const h0 = sprite.height * scale
  const w = w0 * grow
  const h = h0 * grow
  const anchor = options.anchor ?? 'center'
  if (anchor === 'feet') return [x - w / 2, y - h, w, h]
  if (anchor === 'topleft')
    return [x + w0 / 2 - w / 2, y + h0 / 2 - h / 2, w, h]
  return [x - w / 2, y - h / 2, w, h]
}

/**
 * Draw the painted sprite at `src` in the pixel sprite's box (contain, bottom-aligned), or the
 * pixel sprite when the painting is not available. Returns true when painted art was drawn.
 */
export function drawSpriteOrPainted(
  g: CanvasRenderingContext2D,
  src: string,
  sprite: PixelSprite,
  x: number,
  y: number,
  options: PaintedSpriteOptions = {},
): boolean {
  const { grow: _grow, ...spriteOptions } = options
  const [bx, by, bw, bh] = spriteBox(sprite, x, y, options)
  return drawPainted(
    g,
    src,
    bx,
    by,
    bw,
    bh,
    () => drawSprite(g, sprite, x, y, spriteOptions),
    {
      sprite: true,
      fit: 'contain',
      flipX: options.flipX,
      alpha: options.alpha,
    },
  )
}
