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
const limit = 60 * 60 * 90
const HELD = (1 << buttons.length) - 1
type Override = { start: number; len: number; held: number }

function simulate(prefix: number[], override?: Override, until = limit) {
  const game = create()
  const visits = new Set<number>([1])
  const phases = new Set<string>()
  const inputs: number[] = []
  let previous = 0
  let descent = false
  let escape = false
  let deathTick: number | null = null

  for (let tick = 0; tick < until && !game.over && !game.ending; tick++) {
    let mask: number
    if (tick < prefix.length) mask = prefix[tick]!
    else {
      let held = 0
      if (
        override &&
        tick >= override.start &&
        tick < override.start + override.len
      ) {
        held = override.held
      } else {
        const proposed = game.demoInput()
        buttons.forEach((key, i) => {
          if (proposed.held[key] || proposed.pressed[key]) held |= 1 << i
        })
      }
      mask = held | ((held & ~previous) << buttons.length)
    }
    previous = mask & HELD
    const lives = game.lives
    inputs.push(mask)
    game.update(unpack(mask))
    visits.add(game.level)
    if (game.boss) phases.add(game.boss.kind + ':' + game.boss.phase)
    if (game.deep) {
      if (game.deep.escape) escape = true
      else descent = true
    }
    if (game.lives < lives && tick >= prefix.length) {
      deathTick = tick
      break
    }
  }
  return { game, visits, phases, inputs, descent, escape, deathTick }
}

const springEnd = simulate(spring.inputs, undefined, spring.inputs.length)
assert.equal(
  springEnd.game.level,
  7,
  'accepted Spring input stream reaches Summer',
)
assert.equal(springEnd.game.restored, 6)

// Reuse the Spring verifier's bounded legal-input backtracking approach.
// Never edit engine state, replenish lives or jump to a later checkpoint.
const choices = [0, 16, 32]
for (let d = 0; d < 4; d++)
  choices.push(1 << d, (1 << d) | 16, (1 << d) | 32)
const pick = mulberry32(spring.seed * 7919 + 29)
let budget = 2400
let floor = spring.inputs.length
let run = simulate(spring.inputs)
while (run.deathTick !== null && budget > 0) {
  const death = run.deathTick
  let fixed: ReturnType<typeof simulate> | null = null
  for (let tries = 0; tries < 160 && budget > 0; tries++) {
    budget--
    const span = Math.max(1, Math.min(360, death - floor))
    const start = Math.max(floor, death - 8 - Math.floor(pick() * span))
    const override = {
      start,
      len: 4 + Math.floor(pick() * 44),
      held: choices[Math.floor(pick() * choices.length)]!,
    }
    const trial = simulate(
      run.inputs.slice(0, start),
      override,
      Math.min(limit, death + 300),
    )
    if (
      trial.deathTick === null &&
      !trial.game.over &&
      (trial.inputs.length >= death + 300 || trial.game.ending)
    ) {
      fixed = trial
      break
    }
  }
  console.log('Year detour', {
    garden: run.game.level,
    death,
    saved: !!fixed,
    lives: (fixed ?? run).game.lives,
    budget,
  })
  if (fixed) run = simulate(fixed.inputs)
  else {
    floor = death + 1
    run = simulate(run.inputs)
  }
}
const { game, inputs, visits, phases, descent, escape } = run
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
