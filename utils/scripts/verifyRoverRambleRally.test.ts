import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { mulberry32 } from '../arcade/curve'
import roverRamble from '../arcade/games/roverRamble'
import {
  emptyInput,
  type ArcadeGameInstance,
  type InputFrame,
} from '../arcade/types'
import type { Guardian } from '../arcade/roverRamble/terrain'
import {
  readRallySave,
  type RallySave,
  type Pod,
} from '../arcade/roverRamble/train'

type Game = ArcadeGameInstance & {
  demoInput(): InputFrame
  guardian: Guardian | null
  garage: boolean
  garageChoice: number
  goodwill: number
  pods: Pod[]
  crash: number
  wx: number
  save: RallySave | null
}

const BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b'] as const
const HELD = (1 << BUTTONS.length) - 1
const LIMIT = 60 * 60 * 16
const late = process.env.ROVER_LATE === '1'
const first = late ? 16 : 6

// A normal Rime-start checkpoint, with the minimum goodwill from Pebble.
// No extra health, invulnerability, removed hazards or injected shots.
const checkpoint: RallySave = {
  v: 1,
  section: first,
  score: 0,
  lives: 3,
  goodwill: 3,
  garage: true,
  tyres: false,
  paint: 0,
  scout: false,
  pods: [],
}
assert.deepEqual(readRallySave(checkpoint), checkpoint)

function fresh(seed: number) {
  return roverRamble.create({
    rng: mulberry32(seed),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    selectScreen: true,
    resume: checkpoint,
  }) as Game
}

function unpack(mask: number): InputFrame {
  const f = emptyInput()
  BUTTONS.forEach((key, i) => {
    f.held[key] = !!(mask & (1 << i))
    f.pressed[key] = !!(mask & (1 << (i + BUTTONS.length)))
  })
  return f
}

function pilot(game: Game, previous: number) {
  if (game.garage) {
    // Buy the turret through the ordinary shop, then leave. A fresh edge
    // matters when arriving at an outpost with the fire button held.
    const buy =
      game.goodwill >= 3 &&
      game.pods.length < 3 &&
      !game.pods.some((p) => p.kind === 'turret')
    if (buy) {
      if (game.garageChoice !== 0) return previous & 1 ? 0 : 1
      return previous & 16 ? 0 : 16
    }
    return previous & 32 ? 0 : 32
  }
  const f = game.demoInput()
  let held = 0
  BUTTONS.forEach((key, i) => {
    if (f.held[key] || f.pressed[key]) held |= 1 << i
  })
  return held
}

type Override = { start: number; len: number; held: number }
function simulate(
  seed: number,
  prefix: number[],
  allowedCrashes: number,
  override?: Override,
  until = LIMIT,
) {
  const game = fresh(seed)
  const inputs: number[] = []
  const visits = new Set([first])
  const phases = new Set<string>()
  const garages = new Set<number>()
  let previous = 0
  let crashCount = 0
  let crashTick: number | null = null
  for (
    let tick = 0;
    tick < Math.min(until, LIMIT) && !game.over && (late || game.level < 16);
    tick++
  ) {
    if (game.garage) garages.add(game.level)
    let mask = prefix[tick]
    if (mask === undefined) {
      const held =
        override &&
        tick >= override.start &&
        tick < override.start + override.len
          ? override.held
          : pilot(game, previous)
      mask = held | ((held & ~previous) << BUTTONS.length)
    }
    previous = mask & HELD
    inputs.push(mask)
    const wasCrash = game.crash
    game.update(unpack(mask))
    visits.add(game.level)
    if (game.guardian)
      phases.add(game.guardian.kind + ':' + game.guardian.phase)
    if (
      !wasCrash &&
      game.crash > 0 &&
      ++crashCount > allowedCrashes &&
      tick >= prefix.length
    ) {
      crashTick = tick
      break
    }
  }
  if (game.garage) garages.add(game.level)
  return { game, inputs, visits, phases, garages, crashTick }
}

const CHOICES = [
  0,
  1,
  4,
  8,
  16,
  1 | 4,
  1 | 8,
  4 | 16,
  8 | 16,
  1 | 16,
  1 | 8 | 16,
]
type Sim = ReturnType<typeof simulate>
function search(seed: number, budget: { left: number }): Sim {
  const pick = mulberry32(seed * 7919 + 17)
  let allowed = 0
  let floor = 0
  let cur = simulate(seed, [], allowed)
  while (cur.crashTick !== null && budget.left > 0) {
    const crash = cur.crashTick
    let fixed: Sim | null = null
    for (let tries = 0; tries < 120 && budget.left > 0; tries++) {
      budget.left--
      const start = Math.max(
        floor,
        crash -
          8 -
          Math.floor(pick() * Math.max(1, Math.min(240, crash - floor))),
      )
      const override = {
        start,
        len: 4 + Math.floor(pick() * 60),
        held: CHOICES[Math.floor(pick() * CHOICES.length)]!,
      }
      const trial = simulate(
        seed,
        cur.inputs.slice(0, start),
        allowed,
        override,
        crash + 180,
      )
      if (trial.crashTick === null && !trial.game.over) {
        fixed = trial
        break
      }
    }
    if (fixed) cur = simulate(seed, fixed.inputs, allowed)
    else {
      allowed++
      floor = crash + 1
      cur = simulate(seed, cur.inputs, allowed)
    }
  }
  return cur
}

function result(seed: number, s: Sim) {
  return {
    seed,
    inputs: s.inputs,
    level: s.game.level,
    lives: s.game.lives,
    score: s.game.score,
    visits: [...s.visits],
    phases: [...s.phases],
    garages: [...s.garages],
    save: s.game.save,
    over: s.game.over,
  }
}

let best: ReturnType<typeof result> | undefined
const budget = { left: 3000 }
for (let seed = 1; seed <= 24 && budget.left > 0; seed++) {
  const run = result(seed, search(seed, budget))
  console.log(late ? 'Prism/Far Side probe' : 'Rime/Cinder probe', {
    seed,
    level: run.level,
    lives: run.lives,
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
  if (
    (late
      ? run.over && readRallySave(run.save)?.rallyCleared
      : run.level === 16) &&
    run.lives > 0
  ) {
    best = run
    break
  }
}
assert.ok(best)
const replay = result(
  best.seed,
  simulate(best.seed, best.inputs, Infinity, undefined, best.inputs.length),
)
assert.deepEqual(
  replay,
  best,
  'normal controller stream replays on fresh engine',
)
if (process.env.ROVER_RALLY_REPLAY) {
  const file = process.env.ROVER_RALLY_REPLAY
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(best))
}
if (late) {
  assert.equal(best.level, 26)
  assert.equal(best.over, true)
  assert.equal(
    readRallySave(best.save)?.rallyCleared,
    true,
    'earned the Rally finish',
  )
  assert.deepEqual(
    best.visits,
    Array.from({ length: 11 }, (_, i) => 16 + i),
  )
  assert.deepEqual(best.phases, [
    'geode:1',
    'geode:2',
    'geode:3',
    'mischief:1',
    'mischief:2',
    'mischief:3',
  ])
  assert.deepEqual(best.garages, [16, 21])
  assert.ok(best.lives > 0)
  console.log(
    'Rover Ramble Prism/Far Side replay: verified',
    best.seed,
    best.inputs.length,
  )
} else {
  assert.equal(best.level, 16, 'Rime and Cinder cleared continuously')
  assert.deepEqual(best.visits, [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])
  assert.deepEqual(best.phases, [
    'grinder:1',
    'grinder:2',
    'grinder:3',
    'kiln:1',
    'kiln:2',
    'kiln:3',
  ])
  assert.deepEqual(best.garages, [6, 11, 16])
  assert.equal(readRallySave(best.save)?.section, 16)
  assert.ok(best.lives > 0)
  console.log(
    'Rover Ramble Rime/Cinder replay: verified',
    best.seed,
    best.inputs.length,
  )
}
