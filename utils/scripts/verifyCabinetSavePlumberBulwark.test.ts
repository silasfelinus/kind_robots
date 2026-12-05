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
  BARNACLE_BULWARK,
  BULWARK,
  BULWARK_APPROACH_START,
  BULWARK_WINGS,
  BULWARK_WING_WIDTH,
  GEAR_COURSE_CODES,
  SOLID_CRATE,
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
  BOSUN_DRAIN,
  HERO_TALL,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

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

type Button = ArcadeButton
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
let framesPlayed = 0
function frame(game: PlumberRun, held: Button[] = [], pressed: Button[] = []) {
  framesPlayed++
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  game.update(input)
}
const solidAt = (game: PlumberRun, col: number, row: number) =>
  (game as unknown as { solid: Uint8Array }).solid[row * stage.cols + col]
const heroCol = (game: PlumberRun) => Math.floor(game.hero.x / TILE)
const feetRow = (game: PlumberRun) =>
  Math.round((game.hero.y + HERO_TALL) / TILE)
const tideClock = (game: PlumberRun) => game.fortTide!.clock % period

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

/** Hold right; hop up a step or out of a basin whenever she is stopped. */
function advance(game: PlumberRun, col: number, frames = 900) {
  const target = col * TILE + TILE / 2
  let last = game.hero.x
  let still = 0
  for (let i = 0; i < frames && game.mode === 'play'; i++) {
    if (game.hero.x >= target) break
    still = Math.abs(game.hero.x - last) < 0.5 ? still + 1 : 0
    last = game.hero.x
    if (still > 2 && game.ground) {
      frame(game, ['right', 'a'], ['a'])
      for (let f = 0; f < 16; f++) frame(game, ['right', 'a'])
      still = 0
    } else frame(game, ['right'])
  }
}
function waitForLowWater(game: PlumberRun) {
  // Wait out the rest of the cycle so a full dry window lies ahead.
  while (tideClock(game) !== 1) frame(game)
}
function hopTo(game: PlumberRun, col: number) {
  const target = col * TILE + TILE / 2
  frame(game, ['a'], ['a'])
  for (let f = 0; f < 90; f++) {
    const dx = target - game.hero.x
    const held: Button[] = f <= 16 ? ['a'] : []
    if (Math.abs(dx) > 3) held.push(dx > 0 ? 'right' : 'left')
    frame(game, held)
    if (f > 3 && game.ground) break
  }
}
function walkTo(game: PlumberRun, col: number) {
  const centre = col * TILE + TILE / 2
  for (let i = 0; i < 600 && game.mode === 'play'; i++) {
    if (Math.abs(game.hero.x - centre) < 3) break
    frame(game, [game.hero.x < centre ? 'right' : 'left'])
  }
  for (let i = 0; i < 4; i++) frame(game)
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

// The full real-input route at low water: basin, key, lock, powder room,
// the Gear cell, the magazine pipe, the last basin, the second lock and the
// arena with Bosun Brine.
{
  const game = fresh()
  const began = framesPlayed
  const [first, yard, last] = BULWARK.basins as unknown as {
    from: number
    to: number
  }[]
  waitForLowWater(game)
  advance(game, first!.to + 4)
  assert.equal(game.mode, 'play', 'crossed basin A dry at low water')
  advance(game, BULWARK.locks[0] + 2)
  assert.equal(game.boltsOpened, 1, 'the bastion key opens the first lock')
  advance(game, BULWARK.powderRoom.checkpoint + 1)
  assert.ok(game.checkpoints[0]?.reached, 'powder-room checkpoint')
  advance(game, BULWARK.keys[1] + 1)
  assert.ok(game.heldKey || game.keys.some((key) => key), 'second key')
  waitForLowWater(game)
  advance(game, yard!.from + 2)
  assert.equal(feetRow(game), 23, 'down in the dry yard basin')
  walkTo(game, BULWARK.cell.gear)
  assert.equal(feetRow(game), 23, 'crouched under the sill in the cell')
  assert.ok(game.gear?.taken, 'the low-water Gear')
  walkTo(game, BULWARK.cell.from - 2)
  hopTo(game, BULWARK.cell.from + 1)
  assert.equal(feetRow(game), 20, 'up onto the yard sill')
  assert.equal(game.mode, 'play')
  // The magazine: a pipe in the yard floor climbs to the sealed armoury.
  walkTo(game, BULWARK.magazine.entry)
  frame(game, ['down'], ['down'])
  for (let i = 0; i < 90; i++) frame(game)
  assert.equal(heroCol(game), BULWARK.magazine.exit, 'out of the magazine pipe')
  assert.equal(feetRow(game), BULWARK.magazine.floor)
  const tokens = game.tokens
  walkTo(game, 102)
  assert.ok(game.tokens > tokens, 'magazine shelf tokens')
  walkTo(game, BULWARK.magazine.exit)
  frame(game, ['down'], ['down'])
  for (let i = 0; i < 90; i++) frame(game)
  assert.equal(heroCol(game), BULWARK.magazine.entry, 'back in the yard')
  waitForLowWater(game)
  advance(game, last!.to + 4)
  assert.equal(game.mode, 'play', 'crossed the last basin dry')
  advance(game, BULWARK.locks[1] + 2)
  assert.equal(game.boltsOpened, 2, 'the powder-room key opens lock two')
  for (const [index, wing] of BULWARK_WINGS.entries()) {
    const start = BULWARK_APPROACH_START + index * BULWARK_WING_WIDTH
    if (wing.crawl) {
      advance(game, start + 41, 1800)
      for (let i = 0; i < 420 && heroCol(game) < start + 59; i++)
        frame(game, ['right', 'down'])
      assert.ok(heroCol(game) >= start + 59, `${wing.name}: crawl clear`)
    }
    advance(game, start + BULWARK_WING_WIDTH - 3, 1800)
    assert.equal(game.mode, 'play', wing.name)
    assert.ok(
      heroCol(game) >= start + BULWARK_WING_WIDTH - 3,
      `${wing.name}: reached far end`,
    )
  }
  assert.ok(game.checkpoints[1]?.reached, 'ramparts recovery checkpoint')
  const shaft = BULWARK.shaft
  walkTo(game, shaft.ladder)
  assert.ok(game.bulwarkShaft && game.bulwarkShaft.clock >= 0)
  assert.equal(game.solidAt(shaft.gate, shaft.bottom), SOLID_GATE)
  for (let i = 0; i < 180 && !game.bulwarkShaft.done; i++) {
    frame(game, ['up'])
    assert.equal(game.mode, 'play')
  }
  assert.ok(game.bulwarkShaft.done, 'climbed above the rising water')
  assert.equal(game.solidAt(shaft.gate, shaft.bottom), SOLID_EMPTY)
  assert.equal(game.bulwarkShaft.depth, 0)
  assert.equal(game.power, null)
  console.log('Barnacle Bulwark shaft: dry climb, gate and reset verified')
  advance(game, BULWARK.gate + 3)
  assert.equal(game.mode, 'play')
  assert.ok(game.locked, 'the arena locks behind her')
  assert.equal(game.boss?.name, 'Bosun Brine')
  assert.equal(game.boss?.hp, 3)
  assert.match(game.boss!.taunts.enter, /clack/)

  const drain = BOSUN_DRAIN
  const bossState = () => game.boss?.state
  for (let hp = 3; hp > 0; hp--) {
    // Stay outside the claw's reach until he retreats to plug the drain.
    walkTo(game, drain.retreat)
    for (let i = 0; i < 500 && bossState() !== 'recover'; i++) {
      frame(game)
      assert.equal(game.mode, 'play')
    }
    assert.equal(bossState(), 'recover')
    for (let i = 0; i < 180; i++) frame(game)
    assert.equal(game.solidAt(drain.from, drain.bottom - 2), SOLID_WATER)
    assert.equal(game.solidAt(drain.from - 1, drain.bottom), SOLID_EMPTY)
    assert.equal(game.solidAt(drain.supply, drain.bottom), SOLID_CRATE)
    assert.equal(game.power, null, 'the crate route needs no powerup')
    walkTo(game, drain.supply - 2)
    frame(game, [], ['x'])
    assert.equal(game.carrying, true, 'X lifts the supplied crate')
    for (let i = 0; i < 24; i++) frame(game)
    walkTo(game, drain.launch)
    frame(game, [], ['x'])
    for (let i = 0; i < 40 && Number(game.boss?.hp) === hp; i++) frame(game)
    assert.equal(game.boss?.hp, hp - 1, 'the thrown crate unplugs the drain')
    assert.equal(game.solidAt(drain.from, drain.bottom), SOLID_EMPTY)
    assert.equal(game.carrying, false)
  }
  for (let i = 0; i < 300 && String(game.mode) === 'play'; i++) frame(game)
  assert.equal(game.mode, 'clear', 'three throws defeat Bosun Brine')
  assert.equal(game.deaths, 0, 'the dry shelf is a fair no-power route')
  const seconds = (framesPlayed - began) / 60
  assert.ok(seconds >= 100, `fortress route too short: ${seconds}s`)
  console.log(`Barnacle Bulwark full input route: ${seconds.toFixed(1)}s`)
}

console.log(
  'Save the Plumber 2-f Barnacle Bulwark: fort tide cycle, drowning at high water, Tidecoat swim, low-water Gear cell, powder room, magazine pipe, both locks and Bosun Brine verified',
)
