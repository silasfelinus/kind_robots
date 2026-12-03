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
  enemies: Array<{ kind: string; segments: number; ghost: boolean }>
  player: { tx: number; ty: number; nx: number; ny: number; p: number }
  banner: { text: string } | null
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
  const game = burrowBuddy.create({
    rng: mulberry32(spring.seed),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    selectScreen: true,
  }) as Game
  const select = emptyInput()
  select.pressed.a = true
  game.update(select)
  return game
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
const STALL_TICKS = 2400

function progress(game: Game) {
  return JSON.stringify([
    game.level,
    game.restored,
    game.score,
    game.remainingTargets.length,
    game.enemies.length,
    game.enemies.reduce((sum, e) => sum + e.segments, 0),
    game.boss?.kind,
    game.boss?.phase,
    game.boss?.hp,
    game.deep?.escape,
    game.ending,
  ])
}

function simulate(prefix: number[], override?: Override, until = limit) {
  const game = create()
  const visits = new Set<number>([1])
  const phases = new Set<string>()
  const inputs: number[] = []
  let previous = 0
  let descent = false
  let escape = false
  let deathTick: number | null = null
  let stalledAt: number | null = null
  let lastProgress = 0
  let signature = progress(game)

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
    const next = progress(game)
    if (next !== signature) {
      signature = next
      lastProgress = tick
    }
    if (game.lives < lives && tick >= prefix.length) {
      deathTick = tick
      break
    }
    if (
      tick >= prefix.length + STALL_TICKS &&
      tick - lastProgress >= STALL_TICKS
    ) {
      stalledAt = tick
      break
    }
  }
  return {
    game,
    visits,
    phases,
    inputs,
    descent,
    escape,
    deathTick,
    stalledAt,
    lastProgress,
    signature,
  }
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
for (let d = 0; d < 4; d++) choices.push(1 << d, (1 << d) | 16, (1 << d) | 32)
const pick = mulberry32(spring.seed * 7919 + 29)
let budget = 2400
let floor = spring.inputs.length
let run = simulate(spring.inputs)
while (budget > 0) {
  const failure = run.deathTick ?? run.stalledAt
  if (failure === null) break
  const stalled = run.stalledAt !== null
  const anchor = stalled ? run.lastProgress : failure
  let fixed: ReturnType<typeof simulate> | null = null
  for (let tries = 0; tries < (stalled ? 320 : 160) && budget > 0; tries++) {
    budget--
    const span = Math.max(
      1,
      Math.min(stalled ? STALL_TICKS : 480, failure - floor),
    )
    // A detour after the last progress can reproduce the same trap. Sample
    // the approach to that point as well, so the pilot can take another
    // tunnel before the enemies and ice funnel it into a repeated crossing.
    const earliest = Math.max(floor, anchor - span)
    const latest = Math.min(failure, anchor + span)
    const start = stalled
      ? earliest + Math.floor(pick() * Math.max(1, latest - earliest))
      : Math.max(floor, failure - 8 - Math.floor(pick() * span))
    const override = {
      start,
      len: 4 + Math.floor(pick() * (stalled ? 300 : 68)),
      held: choices[Math.floor(pick() * choices.length)]!,
    }
    const horizon = Math.min(limit, failure + (stalled ? 900 : 300))
    const trial = simulate(run.inputs.slice(0, start), override, horizon)
    if (
      trial.deathTick === null &&
      trial.stalledAt === null &&
      !trial.game.over &&
      (trial.inputs.length >= horizon || trial.game.ending) &&
      (!stalled || trial.signature !== run.signature) &&
      trial.game.level >= run.game.level
    ) {
      fixed = trial
      break
    }
  }
  console.log('Year detour', {
    garden: run.game.level,
    failure,
    stalled,
    cause: run.game.banner?.text,
    player: run.game.player,
    enemies: run.game.enemies.map((e) => ({
      kind: e.kind,
      ghost: e.ghost,
      segments: e.segments,
    })),
    saved: !!fixed,
    lives: (fixed ?? run).game.lives,
    budget,
  })
  if (fixed) run = simulate(fixed.inputs)
  else if (stalled) break
  else {
    floor = failure + 1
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
  enemies: game.enemies.map((e) => ({
    kind: e.kind,
    ghost: e.ghost,
    segments: e.segments,
  })),
  player: game.player,
  lastProgress: run.lastProgress,
  stalledAt: run.stalledAt,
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

// Two independent seat frames share the same world.
{
  const co = burrowBuddy.create({
    rng: mulberry32(81),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    players: 2,
  }) as unknown as ArcadeGameInstance & {
    player: { tx: number; ty: number; nx: number; ny: number; p: number }
    partner: {
      player: { tx: number; ty: number; nx: number; ny: number; p: number }
    } | null
    occupied(x: number, y: number): boolean
  }
  assert.ok(co.partner)
  const first = emptyInput()
  const second = emptyInput()
  first.held.left = true
  second.held.right = true
  const before = { ...co.partner.player }
  for (let i = 0; i < 8; i++) co.update(first, [first, second])
  assert.notDeepEqual(co.partner.player, before, 'seat two independently moves')
  assert.ok(
    co.occupied(
      co.partner.player.p < 0.5 ? co.partner.player.tx : co.partner.player.nx,
      co.partner.player.p < 0.5 ? co.partner.player.ty : co.partner.player.ny,
    ),
  )
  co.setPlayers?.(1)
  assert.equal(co.partner, null)
  co.setPlayers?.(2)
  assert.ok(co.partner)
}
