import assert from 'node:assert/strict'
import {
  BULWARK,
  BULWARK_APPROACH_START,
  BULWARK_WINGS,
  BULWARK_WING_WIDTH,
  SOLID_CRATE,
  SOLID_EMPTY,
  SOLID_GATE,
  SOLID_WATER,
  TILE,
} from '../arcade/games/savePlumberLevels'
import {
  BOSUN_DRAIN,
  HERO_TALL,
  type PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

type Button = ArcadeButton
const period = BULWARK.period

export function frame(
  game: PlumberRun,
  held: Button[] = [],
  pressed: Button[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  game.update(input)
}

export const heroCol = (game: PlumberRun) => Math.floor(game.hero.x / TILE)
export const feetRow = (game: PlumberRun) =>
  Math.round((game.hero.y + HERO_TALL) / TILE)
export const tideClock = (game: PlumberRun) => game.fortTide!.clock % period

/** Hold right; hop up a step or out of a basin whenever she is stopped. */
export function advance(game: PlumberRun, col: number, frames = 900) {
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
export function waitForLowWater(game: PlumberRun) {
  // Wait out the rest of the cycle so a full dry window lies ahead.
  for (let i = 0; i <= period && tideClock(game) !== 1; i++) frame(game)
  assert.equal(tideClock(game), 1, 'low-water window reached')
}
export function hopTo(game: PlumberRun, col: number) {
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
export function walkTo(game: PlumberRun, col: number) {
  const centre = col * TILE + TILE / 2
  for (let i = 0; i < 600 && game.mode === 'play'; i++) {
    if (Math.abs(game.hero.x - centre) < 3) break
    frame(game, [game.hero.x < centre ? 'right' : 'left'])
  }
  for (let i = 0; i < 4; i++) frame(game)
}

/** Traverse the fort from spawn, then defeat Bosun Brine with supplied crates. */
export function driveBulwarkMainRoute(game: PlumberRun, unpowered = false) {
  const began = game.tick
  const deaths = game.deaths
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
  const lives = game.lives
  walkTo(game, 102)
  assert.ok(
    game.tokens > tokens || game.lives > lives,
    'magazine shelf tokens (a hundred can become a life)',
  )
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
  if (unpowered) assert.equal(game.power, null)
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
    if (unpowered)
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
  assert.equal(game.deaths, deaths, 'the dry shelf is a fair route')
  const seconds = (game.tick - began) / 60
  assert.ok(seconds >= 100, `fortress route too short: ${seconds}s`)
  return seconds
}
