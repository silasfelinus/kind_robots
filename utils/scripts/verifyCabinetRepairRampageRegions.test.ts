import assert from 'node:assert/strict'
import { create } from '../arcade/games/repairRampage'
import { mulberry32 } from '../arcade/curve'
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
