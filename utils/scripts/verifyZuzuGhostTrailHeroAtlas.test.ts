import assert from 'node:assert/strict'
import {
  drawGhostHeroAtlas,
  HERO_ATLAS_MIN_FRAMES,
  heroAtlasFor,
  heroAtlasFrame,
  type HeroAtlas,
} from '../arcade/ghostTrail/heroAtlas'
import type { ZuzuPose } from '../arcade/ghostTrail/heroArt'

const pose: ZuzuPose = {
  x: 100,
  y: 200,
  facing: 1,
  poncho: true,
  action: 'walk',
  tick: 0,
  walkPhase: 2.5,
}
const atlas: HeroAtlas = {
  src: '/fixture.webp',
  facing: 1,
  poncho: true,
  action: 'walk',
  frameWidth: 128,
  frameHeight: 128,
  columns: 4,
  frames: 8,
  anchorX: 64,
  anchorY: 112,
  scale: 0.25,
  artImageId: 1,
}
const calls: unknown[][] = []
const ctx = {
  drawImage: (...args: unknown[]) => calls.push(args),
} as unknown as CanvasRenderingContext2D
const image = {
  naturalWidth: 512,
  naturalHeight: 256,
} as HTMLImageElement

assert.equal(heroAtlasFor(pose, [atlas]), atlas)
assert.equal(heroAtlasFor({ ...pose, facing: -1 }, [atlas]), undefined)
assert.equal(heroAtlasFor({ ...pose, poncho: false }, [atlas]), undefined)
assert.equal(heroAtlasFor(pose, [{ ...atlas, frames: 7 }]), undefined)
assert.equal(heroAtlasFrame(pose, 8), 5)
assert.equal(heroAtlasFrame({ ...pose, walkPhase: 4 }, 8), 0)
assert.equal(heroAtlasFrame({ ...pose, action: 'throw', progress: 1 }, 4), 3)
assert.equal(heroAtlasFrame({ ...pose, action: 'cut', progress: -1 }, 5), 0)

assert.equal(
  drawGhostHeroAtlas(ctx, pose, [atlas], () => null),
  false,
)
assert.equal(
  drawGhostHeroAtlas(
    ctx,
    pose,
    [atlas],
    () =>
      ({
        naturalWidth: 128,
        naturalHeight: 128,
      }) as HTMLImageElement,
  ),
  false,
)
assert.equal(
  drawGhostHeroAtlas(ctx, { ...pose, facing: -1 }, [atlas], () => image),
  false,
)
assert.equal(calls.length, 0)
assert.equal(
  drawGhostHeroAtlas(ctx, pose, [atlas], () => image),
  true,
)
assert.deepEqual(calls[0], [image, 128, 128, 128, 128, 84, 172, 32, 32])
const left = { ...atlas, facing: -1 as const, src: '/left.webp' }
assert.equal(
  drawGhostHeroAtlas(ctx, { ...pose, facing: -1 }, [atlas, left], (src) => {
    assert.equal(src, left.src)
    return image
  }),
  true,
)
const transitions = [
  ['crouch', 2],
  ['hit', 4],
  ['poncho-loss', 6],
  ['death', 8],
] as const
for (const [action, frames] of transitions) {
  const transition = { ...pose, action, tick: 9999 }
  const candidate = { ...atlas, action, frames }
  assert.equal(HERO_ATLAS_MIN_FRAMES[action], frames)
  assert.equal(heroAtlasFor(transition, [candidate]), candidate)
  assert.equal(
    heroAtlasFor(transition, [{ ...candidate, frames: frames - 1 }]),
    undefined,
  )
  assert.equal(
    heroAtlasFor({ ...transition, facing: -1 }, [candidate]),
    undefined,
  )
  assert.equal(
    heroAtlasFor({ ...transition, poncho: false }, [candidate]),
    undefined,
  )
  assert.equal(heroAtlasFrame(transition, frames), 0)
  assert.equal(heroAtlasFrame({ ...transition, progress: -1 }, frames), 0)
  assert.equal(
    heroAtlasFrame({ ...transition, progress: 0.5 }, frames),
    Math.floor(frames / 2),
  )
  assert.equal(
    heroAtlasFrame({ ...transition, progress: 1 }, frames),
    frames - 1,
  )
  assert.equal(
    heroAtlasFrame({ ...transition, progress: 2 }, frames),
    frames - 1,
  )
}
console.log('Ghost Trail atlas frame and independent facing contract passed')
