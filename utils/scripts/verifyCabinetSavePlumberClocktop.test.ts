import assert from 'node:assert/strict'
import {
  CLOCKTOP_WHEEL,
  TILE,
  WORLD_FOUR,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput } from '../arcade/types'

const wheel = CLOCKTOP_WHEEL
const def = WORLD_FOUR.find((course) => course.code === '4-4')!
assert.equal(def.name, 'Clocktop Big Wheel')
assert.equal(def.clockWheel, wheel)
const stage = parseStage(def)
assert.equal(stage.gate, wheel.insert + wheel.width)
assert.equal(stage.spawns.filter((spawn) => spawn.kind === 'gear').length, 1)
assert.ok(
  stage.spawns.some(
    (spawn) =>
      spawn.kind === 'checkpoint' &&
      spawn.col === wheel.col &&
      spawn.row === wheel.dockRow - 1,
  ),
)

// Local encounter fixture: keep the authored chamber and all collision,
// relocating only the initial spawn to its boarding floor. This is not a
// connected castle replay and never injects a rider or checkpoint.
const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  {
    customLevel: {
      ...def,
      rows: def.rows.map((line, row) => {
        const clean = line.replace('@', '.')
        return row === 20
          ? clean.slice(0, wheel.col) + '@' + clean.slice(wheel.col + 1)
          : clean
      }),
    },
  },
)
for (let i = 0; i < 70; i++) run.update(emptyInput())
assert.equal(run.mode, 'play')
const decks = run.platforms.filter((deck) => deck.kind === 'gondola')
assert.equal(decks.length, wheel.count)
const deck = decks[0]!
const bottom = run.platformAt(deck, 0)
const top = run.platformAt(deck, wheel.period / 2)
assert.equal(bottom.y - top.y, wheel.radiusY * 2 * TILE)
assert.ok(Math.abs(bottom.x - top.x) < 0.01)
assert.deepEqual(run.platformAt(deck, 0), bottom)
const target = (wheel.col + 0.5) * TILE
let boarded = false
let highest = 21 * TILE
for (let i = 0; i < 1800 && run.mode === 'play'; i++) {
  const input = emptyInput()
  if (!run.riding || run.riding.kind !== 'gondola') {
    const error = target - run.hero.x - run.hero.vx * 4
    input.held.right = error > 3
    input.held.left = error < -3
    if (run.ground) {
      input.pressed.a = true
      input.held.a = true
    } else input.held.a = run.hero.vy < 0
  }
  run.update(input)
  if (run.riding?.kind === 'gondola') boarded = true
  if (boarded) highest = Math.min(highest, run.hero.y + HERO_TALL)
  if (run.checkpoints.some((flag) => flag.x === target && flag.reached)) break
}
assert.ok(boarded, 'board a moving gondola using jump input')
assert.ok(highest <= (wheel.dockRow + 2) * TILE, 'ride near the top')
assert.ok(
  run.checkpoints.some((flag) => flag.x === target && flag.reached),
  'reach the upper dock checkpoint by riding',
)
assert.equal(run.deaths, 0)
console.log('Clocktop Big Wheel: real-input gondola ride and upper dock')
