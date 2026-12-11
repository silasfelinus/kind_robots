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

// Only register reviewed, delivered, independently oriented atlases here.
export const VERIFIED_HERO_ATLASES: readonly HeroAtlas[] = []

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
  const phase = pose.action === 'walk' ? pose.walkPhase * 2 : pose.tick / 5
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
