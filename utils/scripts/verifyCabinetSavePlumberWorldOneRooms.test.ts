import assert from 'node:assert/strict'
import { walkDripGalleries } from './walkSavePlumberDripGalleries'
import {
  CAMPAIGN,
  DRIP_PARLOUR,
  enclosedPipeRooms,
  parseStage,
  RUSTBOLT_KEEP,
  SOLID_LOCK,
  SOLID_WATER,
  TILE,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { nodeGearCode, mapNode } from '../arcade/games/savePlumberOverworld'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}

function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
  assert.equal(run.mode, 'play')
}

function makeRun(def: StageDef) {
  const stage = parseStage(def)
  assert.equal(stage.doors.length, 2)
  assert.equal(enclosedPipeRooms(stage).length, 1)
  const run = new PlumberRun(options, { customLevel: def })
  for (let i = 0; i < 8; i++) frame(run)
  return run
}

function walkTo(run: PlumberRun, col: number, crouch = false) {
  const x = col * TILE + TILE / 2
  for (let i = 0; i < 600 && Math.abs(run.hero.x - x) > 3; i++) {
    const held: ArcadeButton[] = [run.hero.x < x ? 'right' : 'left']
    if (crouch) held.push('down')
    frame(run, held)
  }
  assert.ok(Math.abs(run.hero.x - x) <= 3, 'walk reaches its destination')
}

function enter(run: PlumberRun, col: number, exit: number) {
  walkTo(run, col)
  assert.ok(run.ground)
  frame(run, [], ['down'])
  assert.equal(run.hero.x, exit * TILE + TILE / 2)
  assert.ok(run.activePipeRoom)
}

function leave(run: PlumberRun, col: number, exit: number) {
  walkTo(run, col)
  frame(run, [], ['down'])
  assert.equal(run.hero.x, exit * TILE + TILE / 2)
  assert.equal(run.activePipeRoom, undefined)
  assert.equal(run.deaths, 0)
  assert.equal(run.save, undefined)
}

{
  const run = makeRun(RUSTBOLT_KEEP)
  enter(run, 35, 32)
  assert.notEqual(run.solidAt(28, 20), SOLID_LOCK)
  const tokens = run.tokens
  for (let i = 0; i < 100; i++) frame(run, ['right'])
  assert.ok(run.hero.x < 36 * TILE, 'standing cannot enter the low duct')
  walkTo(run, 43, true)
  assert.equal(run.tokens, tokens + 2)
  walkTo(run, 32, true)
  leave(run, 32, 35)
  assert.equal(run.hearts, 3)
}

{
  const run = makeRun(RUSTBOLT_KEEP)
  enter(run, 35, 32)
  walkTo(run, 40, true)
  const press = RUSTBOLT_KEEP.gearPress!
  for (let i = 0; i < press.period && run.tick % press.period !== 0; i++)
    frame(run)
  assert.equal(run.gearPressOpen, false)
  walkTo(run, 42)
  assert.equal(run.gear?.taken, false, 'closed press protects the Gear')
  for (let i = 0; i < press.period && !run.gear?.taken; i++) frame(run)
  assert.equal(run.gearPressOpen, true)
  assert.equal(run.gear?.taken, true)
  assert.ok(run.gears.has('1-f'))
  const score = run.score
  for (let i = 0; i < press.period; i++) frame(run)
  assert.equal(run.score, score, 'a second press cycle cannot farm the Gear')
  assert.equal(nodeGearCode(mapNode('1-f')!), '1-f')
  assert.deepEqual(
    readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 3,
          stage: 2,
          node: '1-f',
          gears: ['1-f'],
          score: 0,
          lives: 3,
          tokens: 0,
        },
        null,
        null,
      ],
    }).slots[0]?.gears,
    ['1-f'],
  )
  assert.equal(run.save, undefined)
}

{
  const tower = CAMPAIGN.find((stage) => stage.code === '1-4')!
  const run = makeRun(tower)
  run.hearts = 2
  enter(run, 7, 28)
  const tokens = run.tokens
  walkTo(run, 38)
  assert.equal(run.hearts, 3)
  assert.equal(run.tokens, tokens + 2)
  leave(run, 28, 7)
  run.hearts = 2
  enter(run, 7, 28)
  walkTo(run, 38)
  assert.equal(run.hearts, 2, 'boiler heart cannot be farmed by re-entry')
  assert.equal(run.tokens, tokens + 2)
  leave(run, 28, 7)
}

{
  const meter = CAMPAIGN.find((stage) => stage.code === '1-3')!
  const stage = parseStage(meter)
  assert.equal(enclosedPipeRooms(stage).length, 2)
  // Start at the optional crawlway's entrance, not inside the room.
  const rows = meter.rows.map((row, index) =>
    index === 20
      ? row.replace('@', '.').slice(0, 34) + '@' + row.slice(35)
      : row,
  )
  const run = new PlumberRun(options, { customLevel: { ...meter, rows } })
  for (let i = 0; i < 8; i++) frame(run)
  const tokens = run.tokens
  enter(run, 34, 192)
  assert.equal(run.solidAt(195, 8), SOLID_WATER)
  assert.equal(run.solidAt(196, 9), SOLID_WATER)

  const jumpTo = (col: number) => {
    const target = col * TILE + TILE / 2
    assert.ok(run.ground)
    const direction = run.hero.x < target ? 'right' : 'left'
    frame(run, [direction, 'a'], ['a'])
    for (let tick = 0; tick < 90 && !run.ground; tick++) {
      const held: ArcadeButton[] = ['a']
      if (run.hero.x < target - 3) held.push('right')
      else if (run.hero.x > target + 3) held.push('left')
      frame(run, held)
    }
    assert.ok(run.ground, 'the flood can be crossed without a Tidecoat')
    walkTo(run, col)
  }

  walkTo(run, 193)
  jumpTo(198)
  for (let i = 0; i < 60; i++) frame(run, ['right'])
  assert.ok(run.hero.x < 200 * TILE, 'the standing hitbox stops at the beam')
  assert.equal(run.tokens, tokens)
  walkTo(run, 202, true)
  assert.equal(run.tokens, tokens + 2, 'ducking reaches the hidden tokens')
  walkTo(run, 198, true)
  for (let i = 0; i < 8; i++) frame(run)
  jumpTo(193)
  leave(run, 192, 34)
  assert.equal(run.hearts, 3)
  enter(run, 34, 192)
  walkTo(run, 193)
  jumpTo(198)
  walkTo(run, 202, true)
  assert.equal(run.tokens, tokens + 2, 'the crawlway cannot farm tokens')
}

{
  const run = new PlumberRun(options, { customLevel: DRIP_PARLOUR })
  for (let i = 0; i < 8; i++) frame(run)
  const shades = run.foes.filter((foe) => foe.wallpaperShade)
  assert.equal(shades.length, 2)
  const shade = shades[0]!
  const home = shade.x
  walkTo(run, 18)
  frame(run, [], ['down'])
  assert.equal(run.hero.x, 36 * TILE + TILE / 2)
  walkTo(run, 40)
  assert.equal(shade.x, home, 'cellar shades sleep outside the cellar')
  frame(run, [], ['down'])
  assert.equal(run.hero.x, 75 * TILE + TILE / 2)
  const enteredAt = shade.x
  for (let i = 0; i < 8; i++) frame(run, ['right'])
  assert.equal(shade.x, enteredAt, 'moving freezes the wallpaper shades')
  for (let i = 0; i < 30; i++) frame(run)
  assert.ok(shade.x < enteredAt, 'standing still releases the shades')
  const stoppedAt = shade.x
  for (let i = 0; i < 8; i++) frame(run, ['left'])
  assert.equal(shade.x, stoppedAt)
  for (const enemy of shades) {
    for (let i = 0; i < 150 && enemy.x - run.hero.x > 36; i++)
      frame(run, ['right'])
    frame(run, ['right'], ['x'])
    assert.ok(enemy.fade > 0, 'wrench hits the shade')
    for (let i = 0; i < 32 && enemy.state !== 'gone'; i++) frame(run)
    assert.equal(enemy.state, 'gone')
  }
  walkTo(run, 91)
  assert.ok(run.gears.has('1-h'))
  assert.equal(run.gear?.taken, true)
  assert.equal(run.hearts, 3)
  walkTo(run, 75)
  frame(run, [], ['down'])
  assert.equal(run.hero.x, 40 * TILE + TILE / 2)
  assert.equal(run.deaths, 0)
  assert.equal(run.save, undefined)
  assert.equal(nodeGearCode(mapNode('1-h')!), '1-h')
  assert.deepEqual(
    readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 3,
          stage: 2,
          node: '1-h',
          gears: ['1-h'],
          score: 0,
          lives: 3,
          tokens: 0,
        },
        null,
        null,
      ],
    }).slots[0]?.gears,
    ['1-h'],
  )
}

// The final hallway: the drips flip mid-room twice, so the true door is
// whichever way they rise when she reaches it, not when she arrives.
{
  const run = new PlumberRun(options, { customLevel: DRIP_PARLOUR })
  for (let i = 0; i < 8; i++) frame(run)
  const rooms = DRIP_PARLOUR.mazeRooms!
  assert.equal(rooms.length, 7)
  assert.deepEqual(rooms[6]!.flips, [15, 8])
  const hallway = 108 * TILE + TILE / 2
  const throughHouse = () => {
    walkTo(run, 18)
    frame(run, [], ['down'])
    walkTo(run, 29)
    frame(run, [], ['down'])
    assert.equal(run.hero.x, 60 * TILE + TILE / 2)
    walkTo(run, 66)
    frame(run, [], ['down'])
    walkDripGalleries(run)
    assert.equal(run.hero.x, hallway, 'the galleries lead to the hallway')
  }
  throughHouse()
  assert.equal(run.hushDripNow(6), 'right', 'drips first rise right')
  walkTo(run, 114)
  assert.equal(run.hushDripNow(6), 'left', 'rushing right flips them')
  frame(run, [], ['down'])
  assert.equal(
    run.hero.x,
    (920 + 12) * TILE + TILE / 2,
    'the stale door loops back',
  )
  // The same real-input wing traversal returns to the hallway. A stale door
  // is a real setback, not a teleport to the exit.
  walkDripGalleries(run, undefined, 2)
  assert.equal(run.hero.x, hallway)
  assert.equal(run.hushDripNow(6), 'right', 'a new visit resets the drips')
  walkTo(run, 102)
  assert.equal(run.hushDripNow(6), 'left', 'first flip')
  walkTo(run, 107)
  assert.equal(run.hushDripNow(6), 'left', 'a crossed line stays spent')
  walkTo(run, 114)
  assert.equal(run.hushDripNow(6), 'right', 'second flip')
  assert.equal(run.deaths, 0)
  const input = emptyInput()
  input.pressed.down = true
  run.update(input)
  assert.equal(run.mode, 'clear', 'the door the drips point to clears')
}

console.log('Save the Plumber World One press duct, boiler and cellar: OK')
console.log('Save the Plumber Drip Parlour final hallway flips: OK')
