import assert from 'node:assert/strict'
import { create } from '../arcade/games/repairRampage'
import { mulberry32 } from '../arcade/curve'
import { emptyInput, type InputFrame } from '../arcade/types'
import {
  FIRST_TOWNS,
  TOUR_SCENES,
  sceneFor,
  columnsFor,
  dayPhase,
} from '../arcade/repairRampage/regions'
import {
  readRepairSave,
  townMedals,
  newStormBoss,
  nextBossPhase,
  type BossName,
  type BossState,
  type Upgrade,
} from '../arcade/repairRampage/tour'
import { repairTownForCity } from '../arcade/repairRampage/towns'
import { repairHazardForCity } from '../arcade/repairRampage/hazards'
assert.equal(FIRST_TOWNS.length, 10)
assert.equal(TOUR_SCENES.length, 25)
assert.equal(sceneFor(15)?.special, 'pylons')
assert.equal(sceneFor(20)?.special, 'marquee')
for (let city = 11; city <= 25; city++) assert.ok(sceneFor(city)?.transport)
assert.equal(columnsFor('lighthouse'), 1)
assert.equal(FIRST_TOWNS[4]!.special, 'lamps')
assert.equal(FIRST_TOWNS[9]!.special, 'bells')
assert.deepEqual(
  [0, 250, 500, 750].map((t) => dayPhase(t, 1000)),
  [0, 1, 2, 3],
)
assert.equal(repairHazardForCity(1, 2, 2)?.kind, 'wave')
assert.equal(repairHazardForCity(6, 2, 2)?.kind, 'flowerpot')
for (const kind of ['wanda', 'sulk', 'blimp', 'ironjaw', 'storm'] as const) {
  const b = newStormBoss(kind)
  for (let i = 1; i <= 3; i++) {
    assert.equal(b.phase, i)
    b.progress = b.goal
    assert.equal(nextBossPhase(b), i === 3)
  }
}
type Tower = {
  kind: string
  cols: number
  width: number
  rows: number
  windows: boolean[]
  standing: boolean
  powered: boolean
  rebuild: number
  stability: number
  x: number
}
type Target = { tower: number; row: number; col: number }
type Probe = {
  level: number
  score: number
  charge: number
  lives: number
  letters: number
  wanda: boolean
  girder: boolean
  girderDrop: { tower: number; x: number; y: number } | null
  x: number
  updateGirderDelivery(): void
  save: unknown
  upgrades: Set<Upgrade>
  towers: Tower[]
  boss: BossState | null
  bossTargets: Target[]
  tower: number
  row: number
  col: number
  mode: string
  transport: unknown
  startCity(n: number): void
  advanceTown(n: number): void
  beginBoss(k: BossName): void
  fixBossTarget(): void
  rebuildTower(i: number): void
  buyUpgrade(id: Upgrade): void
  tryTransport(dir: 1 | -1): boolean
  updateTransport(): void
  checkClear(): void
  repairWindow(row: number, col: number): void
  townTick: number
  bossTicks: number
  over: boolean
  scoreBoard: string | null
  clear: number
  menu: number | null
  trialPicker: number | null
  runMode: 'tour' | 'rush' | 'postcard' | 'fixoff'
  primaryKind: number
  crew: {
    x: number
    y: number
    mode: string
    charge: number
    tower: number
    row: number
    col: number
  }[]
  crewFixes: number[]
  setPlayers(count: number): void
  swing(): void
  withCrew(seat: number, run: () => void): void
  update(input: InputFrame, players?: InputFrame[]): void
  rushPressure: number
  update(input: InputFrame): void
}
const game = create({
  rng: mulberry32(3),
  sound: { play: () => {} },
  demo: false,
  hiScore: 0,
}) as unknown as Probe
assert.ok(game.towers.some((t) => t.kind === 'lighthouse' && t.cols === 1))
for (let city = 1; city <= 5; city++) {
  game.startCity(city)
  for (const t of game.towers) {
    assert.equal(t.windows.length, t.rows * t.cols)
    t.windows.fill(true)
    t.powered = true
  }
  game.checkClear()
}
assert.equal(game.boss?.kind, 'wanda')
for (let i = 0; i < 30 && game.boss; i++) {
  const p = game.bossTargets[0]!
  game.tower = p.tower
  game.row = p.row
  game.col = p.col
  game.fixBossTarget()
}
assert.equal(game.boss, null)
assert.equal(game.wanda, true)
game.letters = 20
game.buyUpgrade('battery')
assert.equal(game.charge, 120)
game.buyUpgrade('climb')
assert.ok(game.upgrades.has('climb'))
game.advanceTown(6)
const save = readRepairSave(game.save)!
assert.equal(save.city, 6)
assert.equal(save.wanda, true)
assert.ok(save.upgrades.includes('battery'))
const loaded = create({
  rng: mulberry32(3),
  sound: { play: () => {} },
  demo: false,
  hiScore: 0,
  resume: save,
}) as unknown as Probe
assert.equal(loaded.level, 6)
assert.equal(loaded.wanda, true)
const t = loaded.towers[0]!
t.standing = false
for (let i = 0; i < t.rows; i++) {
  loaded.mode = 'ground'
  loaded.x = t.x + t.width / 2
  for (let n = 0; n < 100; n++) loaded.updateGirderDelivery()
  assert.ok(loaded.girderDrop)
  loaded.rebuildTower(0)
  assert.ok(loaded.girder)
  loaded.rebuildTower(0)
  assert.equal(t.rebuild, i, 'cannot rebuild on the street')
  loaded.mode = 'climb'
  loaded.tower = 0
  loaded.row = i
  loaded.rebuildTower(0)
  assert.equal(t.rebuild, i + 1)
}
assert.ok(t.standing)
assert.ok(t.windows.every((w) => !w))
loaded.tower = 0
loaded.row = t.rows - 1
loaded.col = t.cols - 1
loaded.mode = 'climb'
assert.equal(loaded.tryTransport(1), true)
for (let i = 0; i < 40; i++) loaded.updateTransport()
assert.equal(loaded.tower, 1)
loaded.startCity(10)
loaded.beginBoss('sulk')
for (let i = 0; i < 30 && loaded.boss; i++) {
  const p = loaded.bossTargets[0]!
  loaded.tower = p.tower
  loaded.row = p.row
  loaded.col = p.col
  loaded.fixBossTarget()
}
assert.equal(loaded.boss, null)
assert.equal(
  loaded.towers.length,
  3,
  'restore original town after church encounter',
)
assert.equal(readRepairSave({ ...save, city: 7 }), null)
for (let city = 11; city <= 25; city++) {
  loaded.startCity(city)
  assert.equal(loaded.towers.length, sceneFor(city)!.buildings.length)
  assert.ok(
    loaded.towers.every(
      (t) => t.rows >= 4 && t.windows.length === t.rows * t.cols,
    ),
  )
  if (city >= 16 && city <= 20)
    assert.ok(loaded.towers.some((t) => t.kind === 'glass' && t.rows === 12))
  loaded.tower = 0
  loaded.row = loaded.towers[0]!.rows - 1
  loaded.col = loaded.towers[0]!.cols - 1
  loaded.mode = 'climb'
  assert.equal(loaded.tryTransport(1), true)
  for (let i = 0; i < 40; i++) loaded.updateTransport()
  assert.equal(loaded.tower, 1)
}
for (const [city, kinds] of [
  [11, ['goat', 'runaway-cart', 'mud-slide', 'lightning']],
  [16, ['searchlight', 'lightning']],
] as const) {
  const seen = new Set(
    Array.from({ length: 20 }, (_, i) => repairHazardForCity(city, i, 3)?.kind),
  )
  for (const kind of kinds) assert.ok(seen.has(kind))
}
for (const [city, kind] of [
  [15, 'blimp'],
  [20, 'ironjaw'],
  [25, 'storm'],
] as const) {
  loaded.startCity(city)
  const original: number = loaded.towers.length
  loaded.beginBoss(kind)
  for (let i = 0; i < 40 && loaded.boss; i++) {
    const p = loaded.bossTargets[0]!
    loaded.tower = p.tower
    loaded.row = p.row
    loaded.col = p.col
    loaded.fixBossTarget()
  }
  assert.equal(loaded.boss, null)
  assert.equal(loaded.towers.length, original)
}
console.log(
  'Repair Rampage first two regions: variable towers, transport, scripted harbour clear, two three-phase bosses, upgrades and checkpoints',
)

// Medals accumulate independently, persist before the next checkpoint, and
// survive loading an existing Tour without awarding any medals retroactively.
const medalOptions = {
  rng: mulberry32(3),
  sound: { play: () => {} },
  demo: false,
  hiScore: 0,
}
const medalRun = create(medalOptions) as unknown as Probe
const firstTown = repairTownForCity(1).id
const secondTown = repairTownForCity(2).id
assert.equal(readRepairSave(medalRun.save)?.medals, undefined)
const finishRepairs = () => {
  for (const tower of medalRun.towers) tower.windows.fill(true)
  medalRun.checkClear()
}
medalRun.townTick = sceneFor(1)!.par
finishRepairs()
assert.deepEqual(readRepairSave(medalRun.save)?.medals, { [firstTown]: 1 })
medalRun.startCity(1)
medalRun.tower = medalRun.towers.findIndex((tower) => tower.windows.length >= 5)
const chainTower = medalRun.towers[medalRun.tower]!
chainTower.windows.fill(false)
for (let index = 0; index < 5; index++) {
  medalRun.repairWindow(
    Math.floor(index / chainTower.cols),
    index % chainTower.cols,
  )
}
finishRepairs()
assert.equal(readRepairSave(medalRun.save)?.medals?.[firstTown], 7)
medalRun.startCity(2)
finishRepairs()
const earned = { [firstTown]: 7, [secondTown]: 5 }
assert.deepEqual(readRepairSave(medalRun.save)?.medals, earned)
const restoredMedals = create({
  ...medalOptions,
  resume: {
    ...readRepairSave(medalRun.save)!,
    medals: { ...earned, invalid: 8 },
  },
})
assert.ok('save' in restoredMedals)
assert.deepEqual(readRepairSave(restoredMedals.save)?.medals, earned)
assert.equal(townMedals(false, 4, false), 0)

const replayInput = (button: 'up' | 'down' | 'left' | 'right' | 'a' | 'b') => {
  const input = emptyInput()
  input.pressed[button] = true
  return input
}
const replaySave = readRepairSave(restoredMedals.save)!
const replay = () =>
  create({
    ...medalOptions,
    selectScreen: true,
    resume: replaySave,
  }) as unknown as Probe
{
  const rush = replay()
  for (let i = 0; i < 3; i++) rush.update(replayInput('down'))
  rush.update(replayInput('a'))
  assert.equal(rush.runMode, 'rush')
  assert.equal(rush.scoreBoard, 'repair-rampage')
  rush.startCity(25)
  const before = rush.rushPressure
  rush.clear = 1
  rush.update(emptyInput())
  assert.equal(rush.level, 26, 'Rush Hour continues past the story finale')
  assert.ok(rush.rushPressure < before)
  assert.equal(rush.over, false)
  assert.deepEqual(readRepairSave(rush.save), replaySave)
}
{
  const trial = replay()
  trial.update(replayInput('up'))
  trial.update(replayInput('a'))
  assert.equal(trial.trialPicker, 0)
  trial.update(replayInput('right'))
  assert.equal(trial.trialPicker, 5)
  trial.update(replayInput('a'))
  assert.equal(trial.level, 6)
  assert.equal(trial.runMode, 'postcard')
  assert.equal(trial.scoreBoard, null)
  trial.townTick = 600
  for (const tower of trial.towers) tower.windows.fill(true)
  trial.checkClear()
  const record = readRepairSave(trial.save)!
  assert.equal(record.trialBest?.[repairTownForCity(6).id], 600)
  assert.deepEqual(record.medals, replaySave.medals)
  assert.equal(record.city, replaySave.city)
  assert.equal(record.score, replaySave.score)
  for (let i = 0; i < 150; i++) trial.update(emptyInput())
  assert.equal(trial.over, true, 'time trial stops after one town')
  const reloaded = readRepairSave({
    ...record,
    trialBest: { ...record.trialBest, invalid: 1, [firstTown]: -2 },
  })
  assert.deepEqual(reloaded?.trialBest, record.trialBest)
}
{
  const startTrial = (seed: number, resume = replaySave) => {
    const trial = create({
      ...medalOptions,
      rng: mulberry32(seed),
      selectScreen: true,
      resume,
    }) as unknown as Probe
    trial.update(replayInput('up'))
    trial.update(replayInput('a'))
    trial.update(replayInput('a'))
    return trial
  }
  const first = startTrial(1)
  const second = startTrial(99)
  assert.deepEqual(
    first.towers.map((tower) => tower.windows),
    second.towers.map((tower) => tower.windows),
    'the same postcard town always starts with the same damage',
  )
  first.townTick = 900
  for (const tower of first.towers) tower.windows.fill(true)
  first.checkClear()
  const best = readRepairSave(first.save)!
  assert.equal(best.trialBest?.[firstTown], 900)
  const slower = startTrial(10, best)
  slower.townTick = 1200
  for (const tower of slower.towers) tower.windows.fill(true)
  slower.checkClear()
  assert.equal(readRepairSave(slower.save)?.trialBest?.[firstTown], 900)
  const failed = startTrial(10, best)
  failed.townTick = 100
  failed.towers[0]!.standing = false
  for (const tower of failed.towers) tower.windows.fill(true)
  failed.checkClear()
  assert.equal(
    readRepairSave(failed.save)?.trialBest?.[firstTown],
    900,
    'a collapsed tower cannot create a faster record',
  )
  const faster = startTrial(10, best)
  faster.townTick = 800
  for (const tower of faster.towers) tower.windows.fill(true)
  faster.checkClear()
  assert.equal(readRepairSave(faster.save)?.trialBest?.[firstTown], 800)
}
console.log('Repair Rampage Rush Hour and Postcard Run: ok')

{
  const team = create({
    ...medalOptions,
    players: 3,
    selectScreen: true,
  }) as unknown as Probe
  team.update(replayInput('a'))
  assert.equal(team.crew.length, 2)
  const before = team.crew[0]!.x
  const right = emptyInput()
  right.held.right = true
  team.update(emptyInput(), [emptyInput(), right, emptyInput()])
  assert.ok(team.crew[0]!.x > before, 'seat two moves independently')
  assert.equal(team.crew[1]!.x, 60, 'seat three stays put')
  const tower = team.towers.find((t) => t.cols > 1)!
  const index = team.towers.indexOf(tower)
  tower.windows.fill(false)
  team.withCrew(2, () => {
    team.tower = index
    team.mode = 'climb'
    team.row = 0
    team.col = 0
    team.swing()
  })
  assert.equal(team.crewFixes[2], 2, 'Gizmo repairs two adjacent windows')
  assert.ok(tower.windows[0] && tower.windows[1])
  team.x = tower.x + tower.width / 2
  team.mode = 'ground'
  team.crew[0]!.x = team.x
  team.crew[0]!.mode = 'ground'
  tower.stability = 50
  const lift = emptyInput()
  lift.held.a = true
  team.update(lift, [lift, lift, emptyInput()])
  assert.ok(tower.stability > 600, 'two seats steady a wobbling tower')
  const versus = create({
    ...medalOptions,
    players: 2,
    selectScreen: true,
    resume: replaySave,
  }) as unknown as Probe
  versus.update(replayInput('up'))
  versus.update(replayInput('up'))
  versus.update(replayInput('a'))
  assert.equal(versus.runMode, 'fixoff')
  assert.equal(versus.scoreBoard, null)
  versus.crewFixes = [4, 5, 0]
  for (const t of versus.towers) t.windows.fill(true)
  versus.checkClear()
  assert.equal(versus.over, true)
  assert.deepEqual(
    readRepairSave(versus.save),
    replaySave,
    'versus preserves tour',
  )
}
console.log('Repair Rampage three seats, Gizmo, Team Lift and Fix-Off: ok')

{
  const solo = create({
    ...medalOptions,
    selectScreen: true,
  }) as unknown as Probe
  solo.update(replayInput('right'))
  assert.equal(solo.primaryKind, 1, 'Rivet is selectable solo')
  solo.update(replayInput('right'))
  assert.equal(solo.primaryKind, 2, 'Gizmo is selectable solo')
  solo.update(replayInput('a'))
  assert.equal(solo.runMode, 'tour')
  const team = create({ ...medalOptions, players: 3 }) as unknown as Probe
  team.crew[0]!.charge = 0
  team.charge = 0
  const before = team.crew[1]!.x
  const right = emptyInput()
  right.held.right = true
  team.update(emptyInput(), [emptyInput(), emptyInput(), right])
  assert.ok(team.crew[1]!.x > before, 'remaining robot can keep playing')
  assert.equal(team.over, false)
  team.startCity(2)
  assert.ok(
    team.charge > 0 && team.crew[0]!.charge > 0,
    'crew returns next town',
  )
}
