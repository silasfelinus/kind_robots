import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {
  drawGhostHeroAtlas,
  HERO_ATLAS_MIN_FRAMES,
  VERIFIED_HERO_ATLASES,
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

// The registered atlases (kr-arcade t-162): one per facing/poncho/action/airborne, each a committed file
// whose pixel size is exactly its declared grid, and both facings for every action (never a mirror).
const seen = new Set<string>()
for (const a of VERIFIED_HERO_ATLASES) {
  const id = `${a.facing}/${a.poncho}/${a.action}/${Boolean(a.airborne)}`
  assert.ok(!seen.has(id), `duplicate hero atlas ${id}`)
  seen.add(id)
  assert.ok(
    a.frames >= HERO_ATLAS_MIN_FRAMES[a.action],
    `${a.src} too few frames`,
  )
  assert.ok(a.anchorX >= 0 && a.anchorX <= a.frameWidth, a.src)
  assert.ok(a.anchorY >= 0 && a.anchorY <= a.frameHeight, a.src)
  const file = path.join(process.cwd(), 'public', a.src)
  assert.ok(existsSync(file), `${a.src} is not committed`)
  const meta = await sharp(file).metadata()
  assert.equal(meta.width, a.columns * a.frameWidth, `${a.src} width`)
  assert.equal(
    meta.height,
    Math.ceil(a.frames / a.columns) * a.frameHeight,
    `${a.src} height`,
  )
  assert.equal(meta.hasAlpha, true, `${a.src} has no alpha`)
  assert.ok(
    VERIFIED_HERO_ATLASES.some(
      (b) =>
        b.facing === -a.facing &&
        b.poncho === a.poncho &&
        b.action === a.action &&
        Boolean(b.airborne) === Boolean(a.airborne) &&
        b.src !== a.src,
    ),
    `${a.src} has no independently drawn opposite facing`,
  )
}
assert.ok(VERIFIED_HERO_ATLASES.length >= 22)
// Poncho-off katana cut is painted for both facings (CLIPS-3, one blade per frame).
for (const facing of [1, -1] as const)
  assert.ok(
    VERIFIED_HERO_ATLASES.some(
      (a) => !a.poncho && a.action === 'cut' && a.facing === facing,
    ),
    `missing ${facing}/false/cut`,
  )
// Movement art covers both costumes: losing the poncho must not drop Zuzu back to code-drawn idle/walk/jump/fall/throw.
for (const poncho of [true, false])
  for (const action of ['idle', 'walk', 'jump', 'fall', 'throw'] as const)
    for (const facing of [1, -1] as const)
      assert.ok(
        VERIFIED_HERO_ATLASES.some(
          (a) =>
            a.poncho === poncho && a.action === action && a.facing === facing,
        ),
        `missing ${facing}/${poncho}/${action}`,
      )
// Airborne jump/fall only ever match an airborne pose; ground actions only a grounded one.
for (const a of VERIFIED_HERO_ATLASES)
  assert.equal(
    Boolean(a.airborne),
    a.action === 'jump' || a.action === 'fall',
    a.src,
  )

console.log('Ghost Trail atlas frame and independent facing contract passed')
