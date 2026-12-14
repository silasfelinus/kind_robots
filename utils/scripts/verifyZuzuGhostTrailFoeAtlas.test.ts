import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {
  VERIFIED_FOE_ATLASES,
  drawFoeAtlas,
  foeAtlasFor,
  foeAtlasFrame,
  type FoeAtlas,
} from '../arcade/ghostTrail/foeAtlas'

const loop: FoeAtlas = {
  clip: 'coyote-walk',
  src: '/fixture.webp',
  frameWidth: 100,
  frameHeight: 80,
  columns: 4,
  frames: 8,
  anchorX: 50,
  anchorY: 74,
  scale: 0.25,
  ticksPerFrame: 4,
  loop: true,
  artImageId: 1,
}
const shot: FoeAtlas = { ...loop, clip: 'slinger-fire', frames: 5, columns: 5 }

assert.equal(foeAtlasFor('coyote-walk', [loop]), loop)
assert.equal(foeAtlasFor('crow-fly', [loop]), undefined)
assert.equal(foeAtlasFrame(loop, 0), 0)
assert.equal(foeAtlasFrame(loop, 7), 1)
assert.equal(foeAtlasFrame(loop, 4 * 8 + 5), 1)
assert.equal(foeAtlasFrame(loop, -3), 0)
assert.equal(foeAtlasFrame(loop, Number.NaN), 0)
assert.equal(foeAtlasFrame(shot, 4 * 99), 4)

type Call = [string, ...unknown[]]
const calls: Call[] = []
const ctx = {
  globalAlpha: 1,
  save: () => calls.push(['save']),
  restore: () => calls.push(['restore']),
  translate: (...a: unknown[]) => calls.push(['translate', ...a]),
  scale: (...a: unknown[]) => calls.push(['scale', ...a]),
  drawImage: (...a: unknown[]) => calls.push(['drawImage', ...a]),
} as unknown as CanvasRenderingContext2D
const image = { naturalWidth: 400, naturalHeight: 160 } as HTMLImageElement

// No atlas, no image yet, or a wrong-sized image: draw nothing, so the code-drawn foe paints.
assert.equal(
  drawFoeAtlas(ctx, 'crow-fly', 0, 0, -1, 0, { atlases: [loop] }),
  false,
)
assert.equal(
  drawFoeAtlas(ctx, 'coyote-walk', 0, 0, -1, 0, {
    atlases: [loop],
    load: () => null,
  }),
  false,
)
assert.equal(
  drawFoeAtlas(ctx, 'coyote-walk', 0, 0, -1, 0, {
    atlases: [loop],
    load: () => ({ naturalWidth: 100, naturalHeight: 80 }) as HTMLImageElement,
  }),
  false,
)
assert.equal(calls.length, 0)

// Facing left: frame 5 of the loop (t = 21) from the second row, pivot on (x, y), no mirror.
assert.equal(
  drawFoeAtlas(ctx, 'coyote-walk', 30, 200, -1, 21, {
    atlases: [loop],
    load: () => image,
  }),
  true,
)
assert.deepEqual(calls, [
  ['save'],
  ['translate', 30, 200],
  ['drawImage', image, 100, 80, 100, 80, -12.5, -18.5, 25, 20],
  ['restore'],
])
calls.length = 0
// Facing right mirrors about the pivot (foes carry no handedness canon).
assert.equal(
  drawFoeAtlas(ctx, 'coyote-walk', 30, 200, 1, 0, {
    atlases: [loop],
    load: () => image,
  }),
  true,
)
assert.deepEqual(calls[2], ['scale', -1, 1])

// The registered atlases (kr-arcade t-162): one per clip, each a committed file whose pixel size is
// exactly its declared grid, with transparency, from a reviewed ArtImage.
const seen = new Set<string>()
for (const a of VERIFIED_FOE_ATLASES) {
  assert.ok(!seen.has(a.clip), `duplicate foe atlas ${a.clip}`)
  seen.add(a.clip)
  assert.ok(a.artImageId > 0 && a.frames >= 2, a.src)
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
}
// A foe's set is all-or-nothing, so it never changes art style mid-behaviour.
const SETS: Record<string, readonly string[]> = {
  coyote: ['coyote-walk'],
  ghost: ['ghost-float'],
  crow: ['crow-fly'],
  slinger: ['slinger-walk', 'slinger-aim', 'slinger-fire'],
}
for (const [foe, clips] of Object.entries(SETS)) {
  const have = clips.filter((c) => seen.has(c)).length
  assert.ok(have === 0 || have === clips.length, `${foe} atlas set is partial`)
}
for (const clip of [
  'coyote-walk',
  'ghost-float',
  'crow-fly',
  'slinger-walk',
  'slinger-aim',
  'slinger-fire',
] as const)
  assert.ok(seen.has(clip), `${clip} is not registered`)
// The shot plays once over the 24-tick smoke beat of the rest phase, then holds its settled frame.
const fire = foeAtlasFor('slinger-fire')
assert.ok(fire && !fire.loop && fire.frames * fire.ticksPerFrame === 24)
// The gunslinger's three clips share one cell and pivot, so he never jumps between poses.
const slinger = (['slinger-walk', 'slinger-aim', 'slinger-fire'] as const).map(
  (c) => foeAtlasFor(c),
)
for (const a of slinger)
  assert.deepEqual(
    [a?.frameWidth, a?.frameHeight, a?.anchorX, a?.anchorY],
    [160, 160, 80, 154],
  )
assert.equal(
  foeAtlasFor('crow-fly')?.anchorY,
  96,
  'the crow pivots on its body centre',
)

console.log('Ghost Trail foe atlas frame, mirror and set contract passed')
