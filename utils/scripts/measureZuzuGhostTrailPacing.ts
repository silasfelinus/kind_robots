// A timing witness, not a simulated human verdict. All traversal and combat
// run through the actual normal-mode engine, with the attract pilot supplying
// ordinary input frames. No position writes, invulnerability, boss HP edits,
// direct clear calls or artificial idle time.
import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import { create } from '../arcade/games/zuzuGhostTrail'
import { ACTS } from '../arcade/ghostTrail/campaign'
import { emptyInput, type InputFrame } from '../arcade/types'

const FPS = 60
const MAX_SECONDS = 90 * 60
const STALL_SECONDS = 90

type Pilot = {
  update(input: InputFrame): void
  demoInput(): InputFrame
  startAct(index: number): void
  act: (typeof ACTS)[number]
  x: number
  y: number
  checkpoint: number
  card: { kind: string; then: string; age: number } | null
  boss: {
    hp: number
    phase: number
    mode: string
    x: number
    timer: number
  } | null
  weapon: string
  poncho: boolean
  guard: number
  throwCooldown: number
  lastDeathCause: string | null
  won: boolean
  over: boolean
  lives: number
  road: { done: string[]; deaths: number; ticks: number }
  foundSecrets: Set<string>
  defeated: Set<string>
}

type Split = {
  act: string
  seconds: number
  deaths: number
}

function attempt(seed: number, onlyIndex?: number) {
  const game = create({
    rng: mulberry32(seed),
    sound: { play() {} },
    demo: false,
    hiScore: 0,
  }) as unknown as Pilot
  // Isolated level measurements deliberately start fresh at that level.
  // The continuous witness does not call startAct; it earns every transition.
  if (onlyIndex !== undefined) game.startAct(onlyIndex)
  const target = onlyIndex === undefined ? null : ACTS[onlyIndex]!
  const maxTicks = FPS * (target ? target.seconds * 2 + 240 : MAX_SECONDS)
  const splits: Split[] = []
  let elapsed = 0
  let lastSplitTick = 0
  let lastDeaths = 0
  let lastProgress = 0
  let frontier = game.x
  let fingerprint = ''
  let lowestBossHp = Infinity
  // A two-phase boss refills its bar when it turns: progress is the phase, then the bar.
  let bestBossProgress = -Infinity
  let bossAct = ''
  let deathsAtLastBossProgress = 0
  let outcome = 'time-limit'
  let observedDeaths = 0
  const deathTrace: Array<{
    act: string
    elapsedSeconds: number
    x: number
    y: number
    weapon: string
    poncho: boolean
    guard: number
    cooldown: number
    cause: string | null
    bossMode: string | null
    bossHp: number | null
    bossDistance: number | null
    bossTimer: number | null
  }> = []
  while (elapsed < maxTicks) {
    if (game.over) {
      outcome = 'game-over'
      break
    }
    const input = game.card ? emptyInput() : game.demoInput()
    // Read and dismiss cards normally. Continue from earned checkpoints.
    if (game.card && game.card.age >= 30) input.pressed.a = true
    game.update(input)
    elapsed++
    if (game.road.deaths > observedDeaths) {
      observedDeaths = game.road.deaths
      deathTrace.push({
        act: game.act.id,
        elapsedSeconds: elapsed / FPS,
        x: Math.round(game.x),
        y: Math.round(game.y),
        weapon: game.weapon,
        poncho: game.poncho,
        guard: game.guard,
        cooldown: game.throwCooldown,
        cause: game.lastDeathCause,
        bossMode: game.boss?.mode ?? null,
        bossHp: game.boss?.hp ?? null,
        bossDistance: game.boss ? Math.round(game.boss.x - game.x) : null,
        bossTimer: game.boss?.timer ?? null,
      })
      if (deathTrace.length > 12) deathTrace.shift()
    }
    for (const id of game.road.done.slice(splits.length)) {
      splits.push({
        act: id,
        seconds: (game.road.ticks - lastSplitTick) / FPS,
        deaths: game.road.deaths - lastDeaths,
      })
      lastSplitTick = game.road.ticks
      lastDeaths = game.road.deaths
    }
    if (target && game.road.done.includes(target.id)) {
      outcome = 'cleared'
      break
    }
    if (!target && game.won) {
      outcome = 'cleared'
      break
    }
    // A boss respawn is not progress. Track its lifetime low-water mark.
    if (bossAct !== game.act.id) {
      bossAct = game.act.id
      lowestBossHp = Infinity
      bestBossProgress = -Infinity
      deathsAtLastBossProgress = game.road.deaths
    }
    if (game.boss) {
      lowestBossHp = Math.min(lowestBossHp, game.boss.hp)
      const progress = game.boss.phase * 1000 - game.boss.hp
      if (progress > bestBossProgress) {
        bestBossProgress = progress
        deathsAtLastBossProgress = game.road.deaths
      }
    }
    if (game.road.deaths - deathsAtLastBossProgress >= 12 && game.act.boss) {
      outcome = 'retry-limit'
      break
    }
    // Progress includes boss damage, defeated foes, keys and checkpoints.
    // A stalled pilot is not evidence that a human cannot clear the level.
    const marker = [
      game.act.id,
      game.checkpoint,
      game.foundSecrets.size,
      game.defeated.size,
      bestBossProgress,
      game.road.done.length,
    ].join(':')
    if (marker !== fingerprint) {
      fingerprint = marker
      lastProgress = elapsed
      frontier = game.x
    } else if (game.x > frontier + 12) {
      frontier = game.x
      lastProgress = elapsed
    }
    if (elapsed - lastProgress >= FPS * STALL_SECONDS) {
      outcome = 'pilot-stalled'
      break
    }
  }
  return {
    seed,
    scope: target?.id ?? 'continuous',
    outcome,
    activeSeconds: game.road.ticks / FPS,
    elapsedSeconds: elapsed / FPS,
    deaths: game.road.deaths,
    deathTrace,
    clears: splits,
    stoppedAt: {
      act: game.act.id,
      x: Math.round(game.x),
      y: Math.round(game.y),
      checkpoint: game.checkpoint,
      bossHp: game.boss?.hp ?? null,
      bossMode: game.boss?.mode ?? null,
      weapon: game.weapon,
      bestBossHp: Number.isFinite(lowestBossHp) ? lowestBossHp : null,
      bestBossPhase: Number.isFinite(bestBossProgress)
        ? Math.floor((bestBossProgress + 999) / 1000)
        : null,
      relics: game.foundSecrets.size,
      relicIds: [...game.foundSecrets].sort(),
    },
  }
}

const seed = 20261210
const continuous = attempt(seed)
const levels = ACTS.map((_, index) => attempt(seed + index, index))
assert.equal(levels.length, ACTS.length)
assert.equal(new Set(levels.map((row) => row.scope)).size, ACTS.length)
for (const row of [continuous, ...levels]) {
  assert.ok(row.activeSeconds <= row.elapsedSeconds)
  assert.ok(row.activeSeconds >= 0)
  assert.ok(Number.isFinite(row.elapsedSeconds))
}
const cleared = levels.filter((row) => row.outcome === 'cleared')
const report = {
  target: '60-90 minutes, successful continuous normal campaign',
  pilot: 'existing attract policy, normal mode, input-only',
  continuous,
  marshalCleared: continuous.clears.some((split) => split.act === 's1a4'),
  independentLevelClears: cleared.length,
  independentLevelCount: levels.length,
  levels,
  targetWitnessed:
    continuous.outcome === 'cleared' &&
    continuous.activeSeconds >= 3600 &&
    continuous.elapsedSeconds <= 5400,
}
console.log(JSON.stringify(report, null, 2))
// The default CI run emits diagnostic evidence even when a pilot stalls.
// Strict mode is for the final successful continuous-run acceptance.
if (process.argv.includes('--require-target')) {
  assert.ok(report.targetWitnessed, 'campaign pacing target not witnessed')
}
