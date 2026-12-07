// Save the Plumber 2-f Barnacle Bulwark (conductor save-the-plumber t-036,
// GEN2-WORLDS.md 2-f): water rises and falls inside a sea fort. Three tide
// basins sunk into the fort floor run dry, flood and drain on a fixed cycle;
// a runner without the Tidecoat crosses at low water, while the optional
// Tidecoat swims them at any time. The powder room is the midpoint, a sealed
// flooded magazine hangs above the inner yard, the Golden Gear waits in a cell
// beneath the yard that is dry only at low water, and Bosun Brine holds the
// arena. Played with real inputs from the bastion start.
import assert from 'node:assert/strict'
import {
  advance,
  driveBulwarkMainRoute,
  feetRow,
  frame,
  heroCol,
  hopTo,
  tideClock,
  waitForLowWater,
  walkTo,
} from './savePlumberBulwarkRoute'
import {
  BARNACLE_BULWARK,
  BULWARK,
  GEAR_COURSE_CODES,
  SOLID_EMPTY,
  SOLID_GATE,
  SOLID_LADDER,
  SOLID_WATER,
  TILE,
  WILDWATER_COURSE_CODES,
  fortTideDepth,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import {
  HERO_TALL,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'

const def = BARNACLE_BULWARK
const period = BULWARK.period

// The fortress is an authored, playable map node that gates the castle.
const stage = parseStage(def)
assert.equal(stage.code, '2-f')
assert.equal(stage.cols, BULWARK.cols)
assert.equal(stage.gate, BULWARK.gate)
assert.equal(stage.doors.length, 2, 'one magazine pipe, paired')
const spawns = (kind: string) => stage.spawns.filter((s) => s.kind === kind)
assert.equal(spawns('gear').length, 1, 'exactly one Golden Gear')
assert.equal(spawns('boss').length, 1, 'one mid-boss')
assert.equal(spawns('key').length, 2, 'a key for each lock')
assert.equal(spawns('checkpoint').length, 2, 'powder room and ramparts')
assert.equal(spawns('power-tidecoat').length, 1, 'an optional Tidecoat')
assert.ok(nodeBuilt(mapNode('2-f')))
assert.equal(optionalCourseAtNode('2-f'), def)
assert.equal(stageNode('2-f')?.id, '2-f')
assert.ok(GEAR_COURSE_CODES.includes('2-f'))
const world = ['2-1', '2-2', '2-3', '2-h', '2-4']
assert.ok(nodeReachable('2-f', { done: world }))
assert.ok(
  !nodeReachable('2-castle', { done: world }),
  'the fort gates 2-castle',
)
assert.ok(nodeReachable('2-castle', { done: [...world, '2-f'] }))

// The tide cycle: dry, rising, high, falling, dry again.
assert.equal(fortTideDepth(period, 2, 0), 0)
assert.equal(fortTideDepth(period, 2, period * 0.3), 0)
assert.equal(fortTideDepth(period, 2, period * 0.5), 2)
assert.equal(fortTideDepth(period, 2, period * 0.7), 2)
assert.equal(fortTideDepth(period, 2, period * 0.95), 1)
assert.equal(fortTideDepth(period, 2, period), 0)
// The Gear cell is the covered end of the inner-yard basin.
const inner = BULWARK.basins[1]!
assert.ok(BULWARK.cell.from >= inner.from && BULWARK.cell.to <= inner.to)
assert.equal(def.rows[20]![BULWARK.cell.gear], 'B', 'the yard sill roofs it')
assert.equal(def.rows[22]![BULWARK.cell.gear], '*')

const options = () => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
})
function fresh(): PlumberRun {
  const game = new PlumberRun(options(), { customLevel: def })
  assert.equal(game.stage.code, '2-f')
  game.mode = 'play'
  return game
}
const solidAt = (game: PlumberRun, col: number, row: number) =>
  (game as unknown as { solid: Uint8Array }).solid[row * stage.cols + col]
// The tide floods every basin to the floor line and drains it again, never
// touching walls, the sill over the cell or ground.
{
  const game = fresh()
  game.hero.x = 4 * TILE
  const basinCells = (wanted: number) =>
    BULWARK.basins.every((basin) => {
      for (let col = basin.from; col <= basin.to; col++)
        for (const row of [21, 22]) {
          const solid = solidAt(game, col, row)
          if (solid !== wanted && !(wanted === SOLID_WATER && solid === 0))
            return false
          if (wanted === SOLID_EMPTY && solid !== SOLID_EMPTY) return false
        }
      return true
    })
  assert.ok(basinCells(SOLID_EMPTY), 'low water at the start')
  // Stand still on the start bastion while the tide comes in.
  while (tideClock(game) < period * 0.6) frame(game)
  assert.equal(game.mode, 'play', 'the bastion stays dry')
  for (const basin of BULWARK.basins)
    for (let col = basin.from; col <= basin.to; col++)
      for (const row of [21, 22])
        if (def.rows[row]![col] !== '*' && def.rows[row]![col] !== 'o')
          assert.equal(
            solidAt(game, col, row),
            SOLID_WATER,
            `high ${col},${row}`,
          )
  assert.notEqual(solidAt(game, BULWARK.cell.gear, 20), SOLID_WATER)
  assert.notEqual(solidAt(game, 28, 21), SOLID_WATER, 'basin walls hold')
  while (tideClock(game) !== 0) frame(game)
  assert.ok(basinCells(SOLID_EMPTY), 'the basins drain back to low water')
}

// Barnacle Bloom: dry runners can grow and climb the wall handholds.
{
  const game = fresh()
  const wild = def.wildwater!
  const { col, top, bottom } = wild.barnacles![0]!
  assert.equal(wild.name, 'Barnacle Bloom')
  assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
  waitForLowWater(game)
  advance(game, BULWARK.basins[0]!.to + 4)
  advance(game, col)
  walkTo(game, col)
  frame(game, ['up'])
  assert.equal(game.climbing, false, 'no handholds before the tap')
  assert.equal(game.solidAt(col, bottom), SOLID_EMPTY)
  walkTo(game, wild.tap.col)
  frame(game, [], ['x'])
  assert.ok(game.wildwaterActive)
  assert.equal(game.power, null)
  for (let row = top; row <= bottom; row++)
    assert.equal(game.solidAt(col, row), SOLID_LADDER)
  walkTo(game, col)
  frame(game, ['up'])
  assert.ok(game.climbing, 'up grabs the barnacles')
  for (let i = 0; i < 240 && game.wildwaterActive; i++) {
    frame(game, ['up'])
    assert.equal(game.mode, 'play')
  }
  assert.ok(game.pearls.has(def.code), 'climbing reaches the Wild Pearl')
  assert.equal(game.wildwaterActive, false)
  for (let row = top; row <= bottom; row++)
    assert.equal(game.solidAt(col, row), SOLID_EMPTY)
  for (let i = 0; i < 120 && !game.ground; i++) frame(game)
  assert.equal(feetRow(game), 21, 'safe return to the bastion floor')
  walkTo(game, wild.tap.col)
  frame(game, [], ['x'])
  assert.equal(game.wildwaterActive, false, 'spent tap cannot farm Pearls')
  const save = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: 4,
        node: '2-f',
        score: 0,
        lives: 3,
        tokens: 0,
        pearls: [def.code, 'invalid'],
      },
    ],
  })
  assert.deepEqual(save.slots[0]?.pearls, [def.code])
  assert.equal(game.save, undefined)
  console.log('Barnacle Bloom: tap, climb, Pearl and safe return verified')
}

// Death retracts unspent handholds; respawn can activate them again.
{
  const game = fresh()
  const wild = def.wildwater!
  waitForLowWater(game)
  advance(game, BULWARK.basins[0]!.to + 4)
  advance(game, wild.tap.col)
  walkTo(game, wild.tap.col)
  frame(game, [], ['x'])
  assert.ok(game.wildwaterActive)
  ;(game as unknown as { die(): void }).die()
  assert.equal(game.wildwaterActive, false)
  assert.equal(game.solidAt(BULWARK.bloom.col, BULWARK.bloom.bottom), 0)
  assert.equal(game.pearls.size, 0)
  for (let i = 0; i < 120 && game.mode !== 'play'; i++) frame(game)
  assert.equal(game.mode, 'play')
  waitForLowWater(game)
  advance(game, BULWARK.basins[0]!.to + 4)
  advance(game, wild.tap.col)
  walkTo(game, wild.tap.col)
  frame(game, [], ['x'])
  assert.ok(game.wildwaterActive, 'tap works after death')
}

// Caught in a basin bed when the tide comes in drowns a dry runner.
{
  const game = fresh()
  const basin = BULWARK.basins[0]!
  advance(game, basin.from + 3)
  assert.equal(feetRow(game), 23, 'down on the dry basin bed')
  while (game.mode === 'play' && tideClock(game) < period * 0.6) frame(game)
  assert.equal(game.mode, 'dying', 'the rising tide drowns her')
}

// With the Tidecoat she swims the flooded basin at high water.
{
  const game = fresh()
  const coat = BULWARK.tidecoat
  advance(game, coat.col - 4)
  walkTo(game, coat.col - 3)
  hopTo(game, coat.col)
  assert.equal(feetRow(game), coat.ledge.row, 'up on the lookout ledge')
  for (let i = 0; i < 10; i++) frame(game)
  assert.equal(game.power, 'tidecoat', 'the optional Tidecoat')
  // Back west to basin A, wait for high water and swim across it.
  for (let i = 0; i < 200 && heroCol(game) > 29; i++) frame(game, ['left'])
  while (tideClock(game) < period * 0.6) frame(game)
  for (let i = 0; i < 260 && heroCol(game) > 12; i++)
    frame(game, ['left', 'a'], i % 20 ? [] : ['a'])
  assert.equal(game.mode, 'play', 'a Tidecoat swimmer survives high water')
  assert.ok(heroCol(game) <= 14, 'she swam the flooded basin')
}

// The shaft is a real rising-water hazard, not just a countdown. A stalled
// runner drowns even while standing in the ladder column; retry resets it.
{
  const game = fresh()
  const shaft = BULWARK.shaft
  game.hero.x = (shaft.ladder + 0.5) * TILE
  game.hero.y = 21 * TILE - HERO_TALL
  frame(game)
  assert.equal(game.solidAt(shaft.gate, shaft.bottom), SOLID_GATE)
  assert.equal(game.solidAt(shaft.ladder, shaft.bottom), SOLID_LADDER)
  for (let i = 0; i < shaft.warning + 10 && game.mode === 'play'; i++)
    frame(game)
  assert.equal(game.mode, 'dying', 'standing in the shaft is unsafe')
  for (let i = 0; i < 120 && String(game.mode) !== 'play'; i++) frame(game)
  assert.equal(game.mode, 'play')
  assert.equal(game.bulwarkShaft?.clock, -1)
  assert.equal(game.bulwarkShaft?.depth, 0)
  assert.equal(game.bulwarkShaft?.done, false)
  assert.equal(game.solidAt(shaft.from, shaft.bottom), SOLID_EMPTY)
  assert.equal(game.solidAt(shaft.gate, shaft.bottom), SOLID_GATE)
}

// The full real-input route from spawn to the mid-boss.
{
  const seconds = driveBulwarkMainRoute(fresh(), true)
  console.log(`Barnacle Bulwark full input route: ${seconds.toFixed(1)}s`)
}

console.log(
  'Save the Plumber 2-f Barnacle Bulwark: fort tide cycle, drowning at high water, Tidecoat swim, low-water Gear cell, powder room, magazine pipe, both locks and Bosun Brine verified',
)
