// /utils/arcade/butterflyBlaster/paintedScene.ts
//
// Butterfly Blaster's painted backdrop and butterfly (conductor kr-arcade t-192). The village
// huts, their windows and the ground strip stay code-drawn over a painted sky, because they carry
// the village's state; everything falls back to the code-drawn art until the paintings load.
import { drawPainted, paintedSprite } from '../paintedArt'
import { drawPaintedInBox } from '../paintedPixelSprite'
import { RAMPS, cachedLayer, glow, mix } from '../snes'
import type { Ramp } from '../snes'
import { BUTTERFLY_SCALE, paintGround, paintHut } from './art'
import { PAINTED_ART } from './paintedArt'
import type { BackdropId } from './season'
import { GROUND, H, W } from './sky'
import { HUT_COUNT, hutX } from './village'

const PAINTED_MUD = RAMPS.earth.map((c) =>
  mix(c, RAMPS.night[1], 0.55),
) as unknown as Ramp

/**
 * The region's backdrop: its painted sky down to the ground line with the code-drawn ground strip
 * and huts on top, or `fallback` (the code-drawn backdrop) where no plate is painted or loaded.
 */
export function renderRegionBackdrop(
  g: CanvasRenderingContext2D,
  backdrop: BackdropId,
  fallback: () => void,
) {
  const skies: Partial<Record<BackdropId, string>> = PAINTED_ART.skies
  const plate = skies[backdrop]
  if (!plate) {
    fallback()
    return
  }
  if (!drawPainted(g, plate, 0, 0, W, GROUND, fallback, { fit: 'cover' }))
    return
  cachedLayer(g, 'butterfly-blaster-painted-village', W, H, (k) => {
    paintGround(k, PAINTED_MUD)
    for (let i = 0; i < HUT_COUNT; i++) paintHut(k, hutX(i))
  })
}

/**
 * The player's butterfly, painted, under the same turn and scale as the code-drawn one (its head
 * points up the local y axis); the wings close with `flap`. False when the art is not available.
 */
export function renderPaintedButterfly(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  flap: number,
): boolean {
  if (!paintedSprite(PAINTED_ART.butterfly)) return false
  const open = 0.55 + 0.45 * Math.abs(Math.sin(flap))
  glow(g, x, y, 34, RAMPS.pink[3], 0.32)
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.scale(BUTTERFLY_SCALE * open, BUTTERFLY_SCALE)
  drawPaintedInBox(g, PAINTED_ART.butterfly, { x: -14, y: -14, w: 28, h: 26 })
  g.restore()
  return true
}
