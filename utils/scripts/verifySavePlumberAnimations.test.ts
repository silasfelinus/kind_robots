import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  drawPipMotion,
  parsePipMotionManifest,
  pipMotionFrame,
} from '../arcade/games/savePlumberPipMotion'
import {
  ENEMY_ANIMATIONS,
  bossAnimation,
  bossStillFlipX,
} from '../arcade/games/savePlumberAnimations'
import {
  PLUMBER_ENEMIES,
  PLUMBER_WORLDS,
} from '../arcade/games/savePlumberWorlds'

assert.equal(PLUMBER_ENEMIES.length, 14)
assert.equal(new Set(PLUMBER_ENEMIES.map((e) => e.key)).size, 14)

for (const enemy of PLUMBER_ENEMIES) {
  const anim = ENEMY_ANIMATIONS[enemy.key]
  assert.ok(anim, `${enemy.key} has a painted animation`)
  assert.match(
    anim.src,
    /^\/images\/arcade\/save-the-plumber\/anim\/[a-z0-9-]+\.webp$/,
  )
  assert.equal(
    anim.still,
    `/images/arcade/save-the-plumber/enemies/${enemy.key}.webp`,
  )
  assert.ok(anim.loop.length >= 2, `${enemy.key} loops at least two poses`)
  assert.ok(anim.act.length >= 1)
  for (const pose of [...anim.loop, ...anim.act])
    assert.ok(Number.isInteger(pose) && pose >= 0 && pose < anim.frames)
}

const bosses = PLUMBER_WORLDS.map((w) => bossAnimation(w.boss.name))
// Stills face right and mirror when travelling left; Foreman Flange's kept
// renders (ArtImages 280876/280877) face left, so his mirror is inverted.
for (const world of PLUMBER_WORLDS) {
  assert.equal(bossStillFlipX(world.boss.name, -1), true)
  assert.equal(bossStillFlipX(world.boss.name, 1), false)
}
assert.equal(bossStillFlipX('Foreman Flange', -1), false)
assert.equal(bossStillFlipX('Foreman Flange', 1), true)
assert.equal(new Set(bosses.map((b) => b.src)).size, PLUMBER_WORLDS.length)
assert.equal(
  bossAnimation('The Overripe Baron').src,
  '/images/arcade/save-the-plumber/anim/overripe-baron-attack.webp',
)
assert.equal(
  bossAnimation('Madame Pressure').still,
  '/images/arcade/save-the-plumber/bosses/madame-pressure-idle.webp',
)
for (const boss of bosses)
  for (const pose of [...boss.loop, ...boss.act])
    assert.ok(pose >= 0 && pose < boss.frames)

console.log('save the plumber animations: ok')

const manifest = {
  status: 'reviewed',
  asset: 'pip-motion.webp',
  cell: 160,
  cols: 12,
  rows: 10,
  pivot: [80, 152],
  clips: {
    idle: {
      first: 0,
      count: 32,
      fps: 16,
      loop: true,
      sourceImageIds: [279510],
    },
    run: {
      first: 32,
      count: 32,
      fps: 16,
      loop: true,
      sourceImageIds: [279511, 279512],
    },
    jump: {
      first: 64,
      count: 16,
      fps: 16,
      loop: false,
      sourceImageIds: [279513],
    },
    landing: {
      first: 80,
      count: 16,
      fps: 16,
      loop: false,
      sourceImageIds: [279514],
    },
    climb: {
      first: 96,
      count: 24,
      fps: 16,
      loop: true,
      sourceImageIds: [287957, 287958],
    },
  },
}
const atlas = parsePipMotionManifest(manifest)
assert.ok(atlas)
assert.equal(
  parsePipMotionManifest({ ...manifest, status: 'unreviewed' }),
  null,
)
assert.equal(parsePipMotionManifest({ ...manifest, rows: 1 }), null)
assert.equal(parsePipMotionManifest({ ...manifest, pivot: [0, 0] }), null)
assert.equal(
  parsePipMotionManifest({
    ...manifest,
    clips: {
      ...manifest.clips,
      jump: { ...manifest.clips.jump, sourceImageIds: [1] },
    },
  }),
  null,
)
assert.equal(
  parsePipMotionManifest({
    ...manifest,
    clips: { ...manifest.clips, run: { ...manifest.clips.run, first: 31 } },
  }),
  null,
)
const pose = {
  tick: 0,
  climbing: false,
  grounded: true,
  vx: 0,
  vy: 0,
  landed: 0,
  climbStride: 0,
}
assert.equal(pipMotionFrame(atlas, pose), 0)
assert.equal(pipMotionFrame(atlas, { ...pose, tick: 60, vx: 2 }), 48)
assert.equal(pipMotionFrame(atlas, { ...pose, grounded: false, vy: -10 }), 64)
assert.equal(pipMotionFrame(atlas, { ...pose, grounded: false, vy: 10 }), 79)
assert.equal(pipMotionFrame(atlas, { ...pose, landed: 6 }), 80)
assert.equal(
  pipMotionFrame(atlas, { ...pose, climbing: true, climbStride: 60 }),
  112,
)
// A reviewed atlas may omit a rejected clip; that pose keeps the painted art.
const withoutClimb = Object.fromEntries(
  Object.entries(manifest.clips).filter(([name]) => name !== 'climb'),
)
const partial = parsePipMotionManifest({
  ...manifest,
  rows: 8,
  clips: withoutClimb,
})
assert.ok(partial, 'rejected climb clip may be omitted')
assert.equal(pipMotionFrame(partial, { ...pose, climbing: true }), null)
assert.equal(pipMotionFrame(partial, { ...pose, tick: 60, vx: 2 }), 48)
const withoutIdle = Object.fromEntries(
  Object.entries(manifest.clips).filter(([name]) => name !== 'idle'),
)
assert.equal(
  parsePipMotionManifest({ ...manifest, clips: withoutIdle }),
  null,
  'idle is required',
)
assert.equal(
  parsePipMotionManifest({
    ...manifest,
    clips: { ...manifest.clips, dance: manifest.clips.idle },
  }),
  null,
  'unknown clips are rejected',
)
assert.equal(
  drawPipMotion({} as CanvasRenderingContext2D, pose, 0, 0, 36, false),
  false,
  'headless retains the existing fallback',
)
assert.equal(
  parsePipMotionManifest({
    ...manifest,
    clips: {
      ...manifest.clips,
      climb: { ...manifest.clips.climb, sourceImageIds: [279515] },
    },
  }),
  null,
  'the retired rope-prop climb 279515 is rejected',
)
// The delivered atlas manifest must parse and animate climbing, not fall back.
const shipped = parsePipMotionManifest(
  JSON.parse(
    readFileSync(
      new URL('../../public/save-the-plumber/pip-motion.json', import.meta.url),
      'utf8',
    ),
  ),
)
assert.ok(shipped, 'shipped pip-motion.json is a valid reviewed atlas')
assert.deepEqual(Object.keys(shipped.clips), [
  'idle',
  'run',
  'jump',
  'landing',
  'climb',
  'skid',
  'hurt',
])
assert.notEqual(
  pipMotionFrame(shipped, { ...pose, climbing: true, climbStride: 30 }),
  null,
  'shipped atlas animates the climb',
)
// Skid and hurt play their trimmed clips once, then yield to the body pose.
const skidClip = shipped.clips.skid!
const hurtClip = shipped.clips.hurt!
const braking = { ...pose, vx: 3, skid: 0 }
assert.equal(pipMotionFrame(shipped, braking), skidClip.first)
assert.equal(
  pipMotionFrame(shipped, { ...braking, skid: 600 }),
  skidClip.first + skidClip.count - 1,
  'a long brake holds the final lean',
)
assert.equal(
  pipMotionFrame(shipped, { ...braking, skid: -1 }),
  shipped.clips.run!.first,
  'no brake keeps the run',
)
assert.equal(
  pipMotionFrame(shipped, { ...braking, vx: 0.2 }),
  shipped.clips.idle!.first,
  'a stopped brake returns to idle',
)
const knocked = { ...pose, grounded: false, vx: -3.2, vy: -4.4, hurt: 0 }
assert.equal(pipMotionFrame(shipped, knocked), hurtClip.first)
assert.equal(
  pipMotionFrame(shipped, { ...knocked, hurt: 30 }),
  hurtClip.first + Math.floor((30 * 16) / 60),
)
assert.equal(
  pipMotionFrame(shipped, { ...knocked, hurt: 60 }),
  pipMotionFrame(shipped, { ...knocked, hurt: -1 }),
  'after the hurt clip the knockback arc uses the jump clip',
)
assert.equal(
  pipMotionFrame(shipped, { ...knocked, climbing: true }),
  pipMotionFrame(shipped, { ...knocked, climbing: true, hurt: -1 }),
  'climbing outranks a stale hurt clip',
)
// The earlier reviewed atlas without skid/hurt still parses and keeps the run.
const older = parsePipMotionManifest(manifest)
assert.ok(older && !older.clips.skid && !older.clips.hurt)
assert.equal(pipMotionFrame(older, { ...pose, vx: 3, skid: 0 }), 32)
