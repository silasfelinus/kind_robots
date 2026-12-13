import { loadedImage } from './bake'
import type { ZuzuPose } from './heroArt'

export type HeroAtlas = {
  src: string
  facing: 1 | -1
  poncho: boolean
  action: ZuzuPose['action']
  airborne?: boolean
  frameWidth: number
  frameHeight: number
  columns: number
  frames: number
  anchorX: number
  anchorY: number
  scale: number
  artImageId: number
}

export const HERO_ATLAS_MIN_FRAMES: Record<ZuzuPose['action'], number> = {
  idle: 6,
  walk: 8,
  jump: 3,
  fall: 2,
  throw: 4,
  cut: 5,
  crouch: 2,
  hit: 4,
  'poncho-loss': 6,
  death: 8,
}

/*
 * Reviewed Gen-2 atlases (conductor kr-arcade t-162, 2026-12-12): packed from the WAN 2.2 first/last-frame
 * clips of GHOST-TRAIL-GEN2-CLIPS-1.yaml after a frame-by-frame review (one katana, hilt over his anatomical
 * right shoulder, never mirrored: each facing is its own clip). White ground and floor shadow keyed out,
 * every frame on a 160x144 cell with his feet on (80, 138); at scale 0.25 he stands 30 logical px, the
 * height of the code-drawn hero. artImageId is the first source clip. Poncho-on idle, walk, jump, fall and
 * ground throw, then the poncho-off set and the katana cut in both costumes; crouch, hit, poncho-loss and
 * death stay code-drawn until their clips pass review.
 */
const HERO_ATLAS_DIR = '/zuzu-ghost-trail/hero'
function hero(
  name: string,
  facing: 1 | -1,
  poncho: boolean,
  action: ZuzuPose['action'],
  frames: number,
  columns: number,
  artImageId: number,
  airborne = false,
): HeroAtlas {
  return {
    src: `${HERO_ATLAS_DIR}/${name}.webp`,
    facing,
    poncho,
    action,
    ...(airborne ? { airborne } : {}),
    frameWidth: 160,
    frameHeight: 144,
    columns,
    frames,
    anchorX: 80,
    anchorY: 138,
    scale: 0.25,
    artImageId,
  }
}

// Only register reviewed, delivered, independently oriented atlases here.
export const VERIFIED_HERO_ATLASES: readonly HeroAtlas[] = [
  hero('right-poncho-idle', 1, true, 'idle', 6, 4, 289112),
  hero('right-poncho-walk', 1, true, 'walk', 8, 4, 289127),
  hero('right-poncho-jump', 1, true, 'jump', 3, 3, 289139, true),
  hero('right-poncho-fall', 1, true, 'fall', 2, 2, 289140, true),
  hero('right-poncho-throw', 1, true, 'throw', 4, 4, 289141),
  hero('left-poncho-idle', -1, true, 'idle', 6, 4, 289098),
  hero('left-poncho-walk', -1, true, 'walk', 8, 4, 289099),
  hero('left-poncho-jump', -1, true, 'jump', 3, 3, 289101, true),
  hero('left-poncho-fall', -1, true, 'fall', 2, 2, 289102, true),
  hero('left-poncho-throw', -1, true, 'throw', 4, 4, 289103),
  // Poncho lost: the bare-shouldered Zuzu, sword still sheathed on his back.
  hero('right-exposed-idle', 1, false, 'idle', 6, 4, 289142),
  hero('right-exposed-walk', 1, false, 'walk', 8, 4, 289193),
  hero('right-exposed-jump', 1, false, 'jump', 3, 3, 289195, true),
  hero('right-exposed-fall', 1, false, 'fall', 2, 2, 289195, true),
  hero('right-exposed-throw', 1, false, 'throw', 4, 4, 289197),
  hero('left-exposed-idle', -1, false, 'idle', 6, 4, 289108),
  hero('left-exposed-walk', -1, false, 'walk', 8, 4, 289109),
  hero('left-exposed-jump', -1, false, 'jump', 3, 3, 289194, true),
  hero('left-exposed-fall', -1, false, 'fall', 2, 2, 289194, true),
  hero('left-exposed-throw', -1, false, 'throw', 4, 4, 289196),
  // Katana cut (GHOST-TRAIL-GEN2-CLIPS-3.yaml): each clip starts and ends on a reviewed one-blade ready key
  // (KEYS-4 unarmed -> KEYS-5 cut-ready), so the only sword in every frame is the one in his paws.
  // Right with poncho came from CLIPS-4 (KEYS-6 one-handed ready key 289303).
  hero('right-poncho-cut', 1, true, 'cut', 5, 5, 289311),
  hero('left-poncho-cut', -1, true, 'cut', 5, 5, 289281),
  hero('right-exposed-cut', 1, false, 'cut', 5, 5, 289283),
  hero('left-exposed-cut', -1, false, 'cut', 5, 5, 289291),
]

export function heroAtlasFor(
  pose: ZuzuPose,
  atlases: readonly HeroAtlas[] = VERIFIED_HERO_ATLASES,
): HeroAtlas | undefined {
  return atlases.find(
    (atlas) =>
      atlas.facing === pose.facing &&
      atlas.poncho === pose.poncho &&
      atlas.action === pose.action &&
      Boolean(atlas.airborne) === Boolean(pose.airborne) &&
      atlas.frames >= HERO_ATLAS_MIN_FRAMES[pose.action],
  )
}

export function heroAtlasFrame(pose: ZuzuPose, frames: number): number {
  if (!Number.isSafeInteger(frames) || frames < 1) return 0
  if (
    pose.action === 'throw' ||
    pose.action === 'cut' ||
    pose.action === 'crouch' ||
    pose.action === 'hit' ||
    pose.action === 'poncho-loss' ||
    pose.action === 'death'
  ) {
    const progress =
      pose.progress ??
      (pose.action === 'throw' || pose.action === 'cut' ? 0.5 : 0)
    const clamped = Number.isFinite(progress)
      ? Math.max(0, Math.min(1, progress))
      : 0
    return Math.min(frames - 1, Math.floor(clamped * frames))
  }
  // Walk follows the stride; idle breathes about once a second; jump and fall flutter slowly through
  // airborne-only frames (no take-off or landing frame, so the loop never shows him on the ground).
  const phase =
    pose.action === 'walk'
      ? pose.walkPhase * 2
      : pose.action === 'idle'
        ? pose.tick / 10
        : pose.tick / 8
  const step = Number.isFinite(phase) ? Math.floor(phase) : 0
  return ((step % frames) + frames) % frames
}

export function drawGhostHeroAtlas(
  g: CanvasRenderingContext2D,
  pose: ZuzuPose,
  atlases: readonly HeroAtlas[] = VERIFIED_HERO_ATLASES,
  load: (src: string) => HTMLImageElement | null = loadedImage,
): boolean {
  const atlas = heroAtlasFor(pose, atlases)
  if (!atlas) return false
  const { frameWidth, frameHeight, columns, frames, scale, anchorX, anchorY } =
    atlas
  if (
    ![frameWidth, frameHeight, columns, frames, atlas.artImageId].every(
      (n) => Number.isSafeInteger(n) && n > 0,
    ) ||
    !Number.isFinite(scale) ||
    scale <= 0 ||
    !Number.isFinite(anchorX) ||
    !Number.isFinite(anchorY) ||
    anchorX < 0 ||
    anchorX > frameWidth ||
    anchorY < 0 ||
    anchorY > frameHeight
  )
    return false
  const image = load(atlas.src)
  if (
    !image ||
    image.naturalWidth !== columns * frameWidth ||
    image.naturalHeight !== Math.ceil(frames / columns) * frameHeight
  )
    return false
  const frame = heroAtlasFrame(pose, frames)
  g.drawImage(
    image,
    (frame % columns) * frameWidth,
    Math.floor(frame / columns) * frameHeight,
    frameWidth,
    frameHeight,
    pose.x - anchorX * scale,
    pose.y - anchorY * scale,
    frameWidth * scale,
    frameHeight * scale,
  )
  return true
}
