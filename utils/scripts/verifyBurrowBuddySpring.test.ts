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

function attempt(seed: number): Run {
  const game = create(seed)
  const inputs: number[] = []
  const visits = new Set<number>([1])
  const phases = new Set<string>()
  let previous = emptyInput()
  for (
    let tick = 0;
    tick < 60 * 60 * 12 && !game.over && game.level < 7;
    tick++
  ) {
    const proposed = game.demoInput()
    // Only a genuine rising edge becomes a press; holding uses normal
    // engine cooldowns, not the attract pilot's rapid synthetic presses.
    const f = emptyInput()
    for (const key of buttons) {
      f.held[key] = proposed.held[key] || proposed.pressed[key]
      f.pressed[key] = f.held[key] && !previous.held[key]
    }
    previous = f
    inputs.push(pack(f))
    game.update(f)
    visits.add(game.level)
    if (game.boss) phases.add(game.boss.kind + ':' + game.boss.phase)
  }
  return {
    seed,
    inputs,
    level: game.level,
    score: game.score,
    lives: game.lives,
    restored: game.restored,
    phases: [...phases],
    visits: [...visits],
  }
}

let best: Run | undefined
for (let seed = 1; seed <= 24; seed++) {
  const run = attempt(seed)
  console.log('Spring probe', {
    seed,
    level: run.level,
    lives: run.lives,
    restored: run.restored,
    phases: run.phases,
    ticks: run.inputs.length,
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
