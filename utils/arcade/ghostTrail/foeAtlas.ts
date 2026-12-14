// /utils/arcade/ghostTrail/foeAtlas.ts
//
// Painted Gen-2 foe atlases (conductor kr-arcade t-162). Each atlas is one reviewed WAN clip of a
// foe facing left on white, keyed out and packed on fixed cells with the foot (or centre) pivot at
// (anchorX, anchorY). At scale 0.25 a cell pixel is a quarter logical pixel, so the painted foe
// stands at the height of the code-drawn one it replaces. Foes have no handedness canon, so the
// right-facing side mirrors about the pivot (unlike Zuzu, whose katana shoulder forbids it).
// foeArt.ts keeps every live effect (haunt glow, ground shadow, grave, sink fade, tells) and only
// swaps the baked body for the atlas frame; a missing or unloaded atlas falls back to the code art.
import { loadedImage } from './bake'

export type FoeAtlasClip =
  | 'coyote-walk'
  | 'ghost-float'
  | 'crow-fly'
  | 'slinger-walk'
  | 'slinger-aim'
  | 'slinger-fire'

export type FoeAtlas = {
  clip: FoeAtlasClip
  src: string
  frameWidth: number
  frameHeight: number
  columns: number
  frames: number
  anchorX: number
  anchorY: number
  scale: number
  /** Game ticks each frame holds. */
  ticksPerFrame: number
  /** Loops cycle forever; one-shots hold their last frame. */
  loop: boolean
  artImageId: number
}

const FOE_ATLAS_DIR = '/zuzu-ghost-trail/foes'
function foe(
  clip: FoeAtlasClip,
  frameWidth: number,
  frameHeight: number,
  frames: number,
  columns: number,
  ticksPerFrame: number,
  loop: boolean,
  artImageId: number,
  pivot: 'feet' | 'centre' = 'feet',
): FoeAtlas {
  return {
    clip,
    src: `${FOE_ATLAS_DIR}/${clip}.webp`,
    frameWidth,
    frameHeight,
    columns,
    frames,
    anchorX: frameWidth / 2,
    anchorY: pivot === 'feet' ? frameHeight - 6 : frameHeight / 2,
    scale: 0.25,
    ticksPerFrame,
    loop,
    artImageId,
  }
}

// Only register reviewed, delivered atlases here, and only a foe's complete set: a foe whose
// behaviour needs several clips stays code-drawn until all of them pass review, so it never
// switches art style mid-behaviour.
export const VERIFIED_FOE_ATLASES: readonly FoeAtlas[] = [
  // CLIPS-1 loops (clips_1_review): the bone coyote's prowl and the grave ghost's hover.
  foe('coyote-walk', 224, 160, 8, 4, 4, true, 289145),
  foe('ghost-float', 160, 160, 8, 4, 7, true, 289180),
  // FOE-CLIPS-1 (foe_clips_1_review): the storm crow's wingbeat, pivoted on its body centre.
  foe('crow-fly', 160, 192, 16, 4, 3, true, 289484, 'centre'),
  // The skeleton gunslinger's full set, all from walk key 289176 on one scale and pivot: the walk
  // loop (FOE-CLIPS-2), the hip aim held through the tell and the hip shot (FOE-CLIPS-3).
  foe('slinger-walk', 160, 160, 8, 4, 5, true, 289523),
  foe('slinger-aim', 160, 160, 8, 4, 6, true, 289525),
  foe('slinger-fire', 160, 160, 8, 4, 3, false, 289539),
]

export function foeAtlasFor(
  clip: FoeAtlasClip,
  atlases: readonly FoeAtlas[] = VERIFIED_FOE_ATLASES,
): FoeAtlas | undefined {
  return atlases.find((atlas) => atlas.clip === clip)
}

export function foeAtlasFrame(atlas: FoeAtlas, t: number): number {
  const { frames, ticksPerFrame } = atlas
  if (!Number.isSafeInteger(frames) || frames < 1) return 0
  const step =
    Number.isFinite(t) && ticksPerFrame > 0
      ? Math.floor(Math.max(0, t) / ticksPerFrame)
      : 0
  return atlas.loop ? step % frames : Math.min(frames - 1, step)
}

function validAtlas(atlas: FoeAtlas): boolean {
  const { frameWidth, frameHeight, columns, frames, scale, anchorX, anchorY } =
    atlas
  return (
    [frameWidth, frameHeight, columns, frames, atlas.artImageId].every(
      (n) => Number.isSafeInteger(n) && n > 0,
    ) &&
    Number.isFinite(scale) &&
    scale > 0 &&
    Number.isFinite(atlas.ticksPerFrame) &&
    atlas.ticksPerFrame > 0 &&
    anchorX >= 0 &&
    anchorX <= frameWidth &&
    anchorY >= 0 &&
    anchorY <= frameHeight
  )
}

/**
 * Draw frame `t` of `clip` with its pivot at (x, y), mirrored when `face` > 0 (the art faces
 * left). Returns false, drawing nothing, when the clip has no verified atlas or its image is not
 * loaded yet (or has the wrong size), so the caller paints the code-drawn foe instead.
 */
export function drawFoeAtlas(
  g: CanvasRenderingContext2D,
  clip: FoeAtlasClip,
  x: number,
  y: number,
  face: number,
  t: number,
  opts: {
    alpha?: number
    atlases?: readonly FoeAtlas[]
    load?: (src: string) => HTMLImageElement | null
  } = {},
): boolean {
  const atlas = foeAtlasFor(clip, opts.atlases)
  if (!atlas || !validAtlas(atlas)) return false
  const image = (opts.load ?? loadedImage)(atlas.src)
  const { frameWidth, frameHeight, columns, frames, scale, anchorX, anchorY } =
    atlas
  if (
    !image ||
    image.naturalWidth !== columns * frameWidth ||
    image.naturalHeight !== Math.ceil(frames / columns) * frameHeight
  )
    return false
  const frame = foeAtlasFrame(atlas, t)
  g.save()
  if (opts.alpha !== undefined) g.globalAlpha *= opts.alpha
  g.translate(x, y)
  if (face > 0) g.scale(-1, 1)
  g.drawImage(
    image,
    (frame % columns) * frameWidth,
    Math.floor(frame / columns) * frameHeight,
    frameWidth,
    frameHeight,
    -anchorX * scale,
    -anchorY * scale,
    frameWidth * scale,
    frameHeight * scale,
  )
  g.restore()
  return true
}
