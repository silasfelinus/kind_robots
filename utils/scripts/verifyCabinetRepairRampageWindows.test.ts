import assert from 'node:assert/strict'
import { create } from '../arcade/games/repairRampage'
import { mulberry32 } from '../arcade/curve'
import { emptyInput } from '../arcade/types'
import {
  windowSurprise,
  WINDOW_SURPRISE_REWARDS,
  type WindowSurprise,
} from '../arcade/repairRampage/windowSurprises'
import {
  repairHazardForCity,
  type RepairHazard,
} from '../arcade/repairRampage/hazards'
import type { RepairTool } from '../arcade/repairRampage/powerups'
const seen = new Set<WindowSurprise>()
for (let city = 1; city <= 25; city++)
  for (let tower = 0; tower < 4; tower++)
    for (let i = 0; i < 33; i++) seen.add(windowSurprise(city, tower, i))
assert.equal(
  seen.size,
  12,
  'eleven surprise types plus glass; kittens are a separate timed rescue',
)
assert.equal(Object.keys(WINDOW_SURPRISE_REWARDS).length, 11)
assert.equal(
  new Set(Object.values(WINDOW_SURPRISE_REWARDS).map((s) => s.symbol)).size,
  11,
)
assert.equal(repairHazardForCity(1, 1, 2)?.kind, 'rascal')
type Tower = {
  x: number
  rows: number
  windows: boolean[]
  surprises: WindowSurprise[]
  powered: boolean
  stability: number
}
type Probe = {
  tower: number
  mode: string
  row: number
  col: number
  x: number
  y: number
  charge: number
  tools: RepairTool[]
  towers: Tower[]
  grandpas: Array<{ ticks: number }>
  bees: unknown[]
  balloons: Array<{ x: number; y: number; ticks: number }>
  pigeonTicks: number
  pigeonDirection: number
  pigeonWiggles: number
  radioTicks: number
  rascal: { index: number; ticks: number; x: number; y: number } | null
  hazard: RepairHazard | null
  drones: Array<{
    x: number
    y: number
    dir: number
    leaving: boolean
    warn: number
  }>
  repairWindow(row: number, col: number): void
  updateWindowActors(input: ReturnType<typeof emptyInput>): void
  updateHazards(input: ReturnType<typeof emptyInput>): void
  placeOnTower(): void
  fixCooldown: number
  swing(): void
}
const game = create({
  rng: mulberry32(15),
  sound: { play: () => {} },
  demo: false,
  hiScore: 0,
}) as unknown as Probe
const t = game.towers[0]!
game.tower = 0
game.mode = 'climb'
game.row = 0
game.col = 0
game.placeOnTower()
const put = (s: WindowSurprise, index = 0) => {
  t.windows[index] = false
  t.surprises[index] = s
}
put('grandpa')
game.repairWindow(0, 0)
assert.equal(game.grandpas.length, 1)
game.grandpas[0]!.ticks = 0
game.updateWindowActors(emptyInput())
assert.equal(game.tools.length, 1)
put('leaky-pipe')
game.updateWindowActors(emptyInput())
assert.equal(game.col, 1)
game.col = 0
game.placeOnTower()
game.updateWindowActors(emptyInput())
assert.equal(game.col, 0, 'pipe only pushes once')
put('beehive')
game.updateWindowActors(emptyInput())
assert.equal(game.bees.length, 1)
game.repairWindow(0, 0)
assert.equal(game.bees.length, 0)
put('balloon')
game.repairWindow(0, 0)
assert.equal(game.balloons.length, 1)
game.row = t.rows - 1
game.placeOnTower()
game.balloons[0]!.y = 222 - t.rows * 16 - 9
game.updateWindowActors(emptyInput())
assert.equal(game.balloons.length, 0)
game.row = 0
game.placeOnTower()
game.drones = [{ x: game.x, y: game.y - 8, dir: 1, leaving: false, warn: 20 }]
put('radio')
game.repairWindow(0, 0)
assert.ok(game.drones[0]!.leaving)
assert.equal(game.radioTicks, 300)
game.pigeonTicks = 300
for (const key of ['left', 'right', 'left', 'right'] as const) {
  const input = emptyInput()
  input.pressed[key] = true
  game.updateWindowActors(input)
}
assert.equal(game.pigeonTicks, 0)
game.hazard = { kind: 'rascal', tower: 0, col: 0, row: 0, dir: 1, ticks: 1 }
t.windows[0] = true
game.updateHazards(emptyInput())
assert.ok(game.rascal)
game.rascal!.ticks = 1
const ix = game.rascal!.index
game.updateWindowActors(emptyInput())
assert.equal(t.windows[ix], false)
game.hazard = { kind: 'rascal', tower: 0, col: 0, row: 0, dir: 1, ticks: 1 }
t.windows[1] = true
game.updateHazards(emptyInput())
assert.ok(game.rascal)
game.rascal!.x = game.x
game.rascal!.y = game.y - 14
game.fixCooldown = 0
game.swing()
assert.equal(game.rascal, null)
console.log(
  'Repair Rampage: eleven window encounters and five telegraphed threats',
)
