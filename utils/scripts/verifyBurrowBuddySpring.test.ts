import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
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
  remainingTargets: unknown[]
  enemies: unknown[]
}

const buttons = ['up', 'down', 'left', 'right', 'a', 'b'] as const
type Run = {
  seed: number
  inputs: number[]
  level: number
  score: number
  lives: number
  restored: number
  phases: string[]
  visits: number[]
}

function create(seed: number): Game {
  return burrowBuddy.create({
    rng: mulberry32(seed),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
  }) as Game
}

// Pack controller frames. Replaying these requires no private engine mutation.
function pack(frame: InputFrame) {
  let mask = 0
  buttons.forEach((key, i) => {
    if (frame.held[key]) mask |= 1 << i
    if (frame.pressed[key]) mask |= 1 << (i + 6)
  })
  return mask
}

function unpack(mask: number): InputFrame {
  const f = emptyInput()
  buttons.forEach((key, i) => {
    f.held[key] = !!(mask & (1 << i))
    f.pressed[key] = !!(mask & (1 << (i + 6)))
  })
  return f
}

const MAX_TICKS = 60 * 60 * 12
const HELD = (1 << buttons.length) - 1

type Override = { start: number; len: number; held: number }
type Sim = {
  game: Game
  inputs: number[]
  deathTick: number | null
  phases: Set<string>
  visits: Set<number>
}

// Drive the engine from fresh: replay a recorded prefix, then let the pilot
// steer, optionally holding one fixed controller state for a short window.
// Only genuine rising edges become presses, so holding obeys the normal engine
// cooldowns rather than the attract pilot's rapid synthetic presses. Stops at
// the first death beyond `allowedDeaths`, at Summer, at game over or `until`.
function simulate(
  seed: number,
  prefix: number[],
  allowedDeaths: number,
  override?: Override,
  until = MAX_TICKS,
): Sim {
  const game = create(seed)
  const inputs: number[] = []
  const phases = new Set<string>()
  const visits = new Set<number>([1])
  let deaths = 0
  let lives = game.lives
  let previous = 0
  let deathTick: number | null = null
  for (
    let tick = 0;
    tick < Math.min(until, MAX_TICKS) && !game.over && game.level < 7;
    tick++
  ) {
    let mask: number
    if (tick < prefix.length) mask = prefix[tick]!
    else {
      let held = 0
      if (
        override &&
        tick >= override.start &&
        tick < override.start + override.len
      )
        held = override.held
      else {
        const proposed = game.demoInput()
        buttons.forEach((key, i) => {
          if (proposed.held[key] || proposed.pressed[key]) held |= 1 << i
        })
      }
      mask = held | ((held & ~previous) << buttons.length)
    }
    previous = mask & HELD
    inputs.push(mask)
    game.update(unpack(mask))
    visits.add(game.level)
    if (game.boss) phases.add(game.boss.kind + ':' + game.boss.phase)
    if (
      game.lives < lives &&
      ++deaths > allowedDeaths &&
      tick >= prefix.length
    ) {
      deathTick = tick
      break
    }
    lives = game.lives
  }
  return { game, inputs, deathTick, phases, visits }
}

// A held state the search may try: nothing, one direction, or one direction
// with the pump (a) or tool (b) button. All are ordinary controller states.
const CHOICES = [0]
for (let d = 0; d < 4; d++) CHOICES.push(1 << d, (1 << d) | 16, (1 << d) | 32)

// Deterministic backtracking search over legitimate controller input. The
// pilot steers; when Buddy would lose a life, rewind a little and try a short
// held-input detour, keeping it only if Buddy then survives well past the
// point of the old death. A death no detour avoids is accepted.
function attempt(seed: number, budget: { left: number }): Run {
  const pick = mulberry32(seed * 7919 + 17)
  let allowed = 0
  let floor = 0
  let cur = simulate(seed, [], allowed)
  while (cur.deathTick !== null && budget.left > 0) {
    const death = cur.deathTick
    let fixed: Sim | null = null
    for (let tries = 0; tries < 160 && budget.left > 0; tries++) {
      budget.left--
      const span = Math.max(1, Math.min(360, death - floor))
      const start = Math.max(floor, death - 8 - Math.floor(pick() * span))
      const override = {
        start,
        len: 4 + Math.floor(pick() * 44),
        held: CHOICES[Math.floor(pick() * CHOICES.length)]!,
      }
      const trial = simulate(
        seed,
        cur.inputs.slice(0, start),
        allowed,
        override,
        death + 300,
      )
      if (trial.deathTick === null && !trial.game.over) {
        fixed = trial
        break
      }
    }
    if (fixed) cur = simulate(seed, fixed.inputs, allowed)
    else {
      allowed++
      floor = death + 1
      cur = simulate(seed, cur.inputs, allowed)
    }
  }
  return {
    seed,
    inputs: cur.inputs,
    level: cur.game.level,
    score: cur.game.score,
    lives: cur.game.lives,
    restored: cur.game.restored,
    phases: [...cur.phases],
    visits: [...cur.visits].sort((a, b) => a - b),
  }
}

let best: Run | undefined
const budget = { left: 6000 }
for (let seed = 1; seed <= 24 && budget.left > 0; seed++) {
  const run = attempt(seed, budget)
  console.log('Spring probe', {
    seed,
    level: run.level,
    lives: run.lives,
    restored: run.restored,
    phases: run.phases,
    ticks: run.inputs.length,
    budgetLeft: budget.left,
  })
  if (
    !best ||
    run.level > best.level ||
    (run.level === best.level && run.phases.length > best.phases.length)
  )
    best = run
  if (run.level === 7 && run.restored === 6 && run.lives > 0) {
    best = run
    break
  }
}
assert.ok(best)
const replay = create(best.seed)
for (const mask of best.inputs) replay.update(unpack(mask))
assert.deepEqual(
  [replay.level, replay.score, replay.lives, replay.restored],
  [best.level, best.score, best.lives, best.restored],
  'input stream replays exactly on a fresh engine',
)
if (process.env.BURROW_SPRING_REPLAY) {
  const file = process.env.BURROW_SPRING_REPLAY
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(best))
}
assert.equal(best.level, 7, 'continuous Spring run reaches Summer')
assert.equal(best.restored, 6, 'all six gardens restored')
assert.deepEqual(best.visits, [1, 2, 3, 4, 5, 6, 7])
assert.deepEqual(best.phases, ['thimble:1', 'thimble:2', 'thimble:3'])
assert.ok(best.lives > 0)
console.log(
  'Burrow Buddy Spring replay: verified',
  best.seed,
  best.inputs.length,
)
