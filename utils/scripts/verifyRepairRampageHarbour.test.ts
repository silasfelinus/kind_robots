import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { mulberry32 } from '../arcade/curve'
import { create } from '../arcade/games/repairRampage'
import {
  emptyInput,
  type ArcadeGameInstance,
  type InputFrame,
} from '../arcade/types'
import type { BossState } from '../arcade/repairRampage/tour'

type Game = ArcadeGameInstance & {
  demoInput(): InputFrame
  boss: BossState | null
  wanda: boolean
  charge: number
  clear: number
  postcards: Record<string, number>
  towers: { standing: boolean; windows: boolean[] }[]
}

const BUTTONS = ['up', 'down', 'left', 'right', 'a', 'b'] as const
const LIMIT = 60 * 60 * 10
function fresh(seed: number) {
  return create({
    rng: mulberry32(seed),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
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

function run(seed: number, replay?: number[]) {
  const game = fresh(seed)
  let previous = 0
  const inputs: number[] = []
  const visits = new Set([1])
  const phases = new Set<string>()
  const repairs = new Set<number>()
  let lastTown = 1
  let lastFixed = game.towers.reduce(
    (sum, t) => sum + t.windows.filter(Boolean).length,
    0,
  )
  for (
    let i = 0;
    i < (replay?.length ?? LIMIT) && !game.over && game.level < 6;
    i++
  ) {
    let mask = replay?.[i]
    if (mask === undefined) {
      const proposed = game.demoInput()
      let held = 0
      BUTTONS.forEach((key, bit) => {
        if (proposed.held[key] || proposed.pressed[key]) held |= 1 << bit
      })
      mask = held | ((held & ~previous) << BUTTONS.length)
    }
    previous = mask & 63
    inputs.push(mask)
    game.update(unpack(mask))
    visits.add(game.level)
    if (game.boss) phases.add(game.boss.kind + ':' + game.boss.phase)
    const fixed = game.towers.reduce(
      (sum, t) => sum + t.windows.filter(Boolean).length,
      0,
    )
    if (game.level === lastTown && !game.boss && fixed > lastFixed)
      repairs.add(game.level)
    lastFixed = fixed
    lastTown = game.level
  }
  return {
    seed,
    inputs,
    level: game.level,
    score: game.score,
    lives: game.lives,
    charge: game.charge,
    wanda: game.wanda,
    visits: [...visits],
    phases: [...phases],
    repairs: [...repairs],
    postcards: { ...game.postcards },
  }
}

type Run = ReturnType<typeof run>
let best: Run | undefined
const complete = (r: Run) =>
  r.level === 6 &&
  r.wanda &&
  r.lives > 0 &&
  r.repairs.length === 5 &&
  Object.keys(r.postcards).length === 5
for (let seed = 1; seed <= 40; seed++) {
  const candidate = run(seed)
  console.log('Harbourside probe', {
    seed,
    level: candidate.level,
    lives: candidate.lives,
    repairs: candidate.repairs,
    phases: candidate.phases,
    ticks: candidate.inputs.length,
  })
  if (
    !best ||
    candidate.level > best.level ||
    (candidate.level === best.level &&
      candidate.phases.length > best.phases.length)
  )
    best = candidate
  if (complete(candidate)) {
    best = candidate
    break
  }
}
assert.ok(best)
const replay = run(best.seed, best.inputs)
assert.deepEqual(
  replay,
  best,
  'controller stream replays exactly without state writes',
)
if (process.env.REPAIR_HARBOUR_REPLAY) {
  const file = process.env.REPAIR_HARBOUR_REPLAY
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(best))
}
assert.equal(best.level, 6, 'Harbourside cleared through normal input')
assert.deepEqual(best.visits, [1, 2, 3, 4, 5, 6])
assert.deepEqual(best.phases, ['wanda:1', 'wanda:2', 'wanda:3'])
assert.deepEqual(
  best.repairs,
  [1, 2, 3, 4, 5],
  'actual repair work in every town',
)
assert.equal(Object.keys(best.postcards).length, 5)
assert.ok(best.wanda && best.lives > 0, 'Wanda joins and a robot survives')
console.log(
  'Repair Rampage Harbourside replay: verified',
  best.seed,
  best.inputs.length,
)
