import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { mulberry32 } from '../arcade/curve'
import burrowBuddy from '../arcade/games/burrowBuddy'
import {
  emptyInput,
  type ArcadeGameInstance,
  type InputFrame,
} from '../arcade/types'
import type { SeasonBoss } from '../arcade/burrowBuddy/bosses'

type Game = ArcadeGameInstance & {
  demoInput(): InputFrame
  boss: SeasonBoss | null
  restored: number
  ending: 'normal' | 'true' | null
  deep: { escape: boolean } | null
  remainingTargets: unknown[]
  enemies: unknown[]
}
const buttons = ['up', 'down', 'left', 'right', 'a', 'b'] as const
const spring = JSON.parse(
  readFileSync(
    process.env.BURROW_SPRING_REPLAY ??
      'cabinet-contract-shots/burrow-buddy/spring-replay.json',
    'utf8',
  ),
) as { seed: number; inputs: number[] }
function create(): Game {
  return burrowBuddy.create({
    rng: mulberry32(spring.seed),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    selectScreen: true,
  }) as Game
}
function unpack(mask: number): InputFrame {
  const f = emptyInput()
  buttons.forEach((key, i) => {
    f.held[key] = !!(mask & (1 << i))
    f.pressed[key] = !!(mask & (1 << (i + 6)))
  })
  return f
}
const game = create()
const visits = new Set<number>([1])
const phases = new Set<string>()
const inputs = [...spring.inputs]
let previous = 0
let lastLevel = 1
let descent = false
let escape = false
function step(mask: number) {
  previous = mask & 63
  game.update(unpack(mask))
  visits.add(game.level)
  if (game.boss) phases.add(game.boss.kind + ':' + game.boss.phase)
  if (game.deep) {
    if (game.deep.escape) escape = true
    else descent = true
  }
  if (lastLevel !== game.level) {
    lastLevel = game.level
    console.log(
      'Year garden',
      lastLevel,
      'lives',
      game.lives,
      'score',
      game.score,
    )
  }
}
for (const mask of spring.inputs) step(mask)
assert.equal(game.level, 7, 'accepted Spring input stream reaches Summer')
const limit = 60 * 60 * 90
for (
  let tick = inputs.length;
  tick < limit && !game.over && !game.ending;
  tick++
) {
  const proposed = game.demoInput()
  let held = 0
  buttons.forEach((key, i) => {
    if (proposed.held[key] || proposed.pressed[key]) held |= 1 << i
  })
  const mask = held | ((held & ~previous) << buttons.length)
  inputs.push(mask)
  step(mask)
}
const report = {
  seed: spring.seed,
  inputs,
  level: game.level,
  restored: game.restored,
  lives: game.lives,
  score: game.score,
  ending: game.ending,
  phases: [...phases],
  visits: [...visits],
  descent,
  escape,
}
if (process.env.BURROW_YEAR_REPLAY)
  writeFileSync(process.env.BURROW_YEAR_REPLAY, JSON.stringify(report))
console.log('Full-year input replay', {
  ...report,
  inputs: inputs.length,
  remaining: game.remainingTargets.length,
  enemies: game.enemies.length,
})
assert.ok(
  game.ending,
  'continuous campaign reaches credits without private-state mutation',
)
assert.equal(game.restored, 24)
assert.ok(descent && escape)
for (let level = 1; level <= 25; level++)
  assert.ok(visits.has(level), 'visited garden ' + level)
for (const kind of ['thimble', 'kettle', 'tangle', 'glacier', 'wiggleworth'])
  for (let phase = 1; phase <= 3; phase++)
    assert.ok(
      phases.has(kind + ':' + phase),
      'played ' + kind + ' phase ' + phase,
    )
const replay = create()
for (const mask of inputs) replay.update(unpack(mask))
assert.deepEqual(
  [replay.ending, replay.restored, replay.score, replay.lives],
  [game.ending, game.restored, game.score, game.lives],
)
replay.update(unpack(1 << 10))
assert.equal(replay.level, 1, 'credits unlock Second Year')
console.log('Burrow Buddy full year verified', inputs.length)
