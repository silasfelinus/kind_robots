import assert from 'node:assert/strict'
import { create } from '../arcade/games/repairRampage'
import { mulberry32 } from '../arcade/curve'
import {
  FIRST_TOWNS,
  columnsFor,
  dayPhase,
} from '../arcade/repairRampage/regions'
import {
  readRepairSave,
  newStormBoss,
  nextBossPhase,
  type BossState,
  type Upgrade,
} from '../arcade/repairRampage/tour'
import { repairHazardForCity } from '../arcade/repairRampage/hazards'
assert.equal(FIRST_TOWNS.length, 10)
assert.equal(columnsFor('lighthouse'), 1)
assert.equal(FIRST_TOWNS[4]!.special, 'lamps')
assert.equal(FIRST_TOWNS[9]!.special, 'bells')
assert.deepEqual(
  [0, 250, 500, 750].map((t) => dayPhase(t, 1000)),
  [0, 1, 2, 3],
)
assert.equal(repairHazardForCity(1, 2, 2)?.kind, 'wave')
assert.equal(repairHazardForCity(6, 2, 2)?.kind, 'flowerpot')
for (const kind of ['wanda', 'sulk'] as const) {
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
  beginBoss(k: 'wanda' | 'sulk'): void
  fixBossTarget(): void
  rebuildTower(i: number): void
  buyUpgrade(id: Upgrade): void
  tryTransport(dir: 1 | -1): boolean
  updateTransport(): void
  checkClear(): void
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
for (let i = 0; i < t.rows * 2; i++) loaded.rebuildTower(0)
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
assert.equal(readRepairSave({ ...save, city: 7 }), null)
console.log(
  'Repair Rampage first two regions: variable towers, transport, scripted harbour clear, two three-phase bosses, upgrades and checkpoints',
)
