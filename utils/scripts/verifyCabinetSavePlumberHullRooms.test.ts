import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  enclosedPipeRooms,
  parseStage,
  SOLID_LADDER,
  TILE,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

// Glassboat Boneyard 2-3 (Gen-1 stage 2-2): the beached hull past the midpoint
// checkpoint. A hatch pipe drops her onto the hull deck, she walks through the
// cargo hold, galley and mast well by their doorways, and climbs the mast's
// rope ladder to the crow's nest, which a plain jump from the deck can't reach.
const def = CAMPAIGN.find((stage) => stage.code === '2-2')!
const stage = parseStage(def)
assert.equal(stage.doors.length, 4)
const hatch = stage.doors[2]!
const deck = stage.doors[3]!
assert.deepEqual([hatch.col, hatch.row, hatch.to], [102, 19, 3])
assert.deepEqual([deck.col, deck.row, deck.to], [53, 10, 2])
const checkpoint = def.rows[18]!.indexOf('K')
assert.ok(
  checkpoint > 0 && checkpoint < hatch.col,
  'hatch is past the midpoint',
)
const hull = {
  left: 50 * TILE,
  top: 1 * TILE,
  right: 97 * TILE,
  bottom: 12 * TILE,
}
assert.deepEqual(
  enclosedPipeRooms(stage).find((room) => room.left === hull.left),
  hull,
)
for (let row = 4; row <= 9; row++)
  assert.equal(stage.solid[row * stage.cols + 88], SOLID_LADDER, 'mast rope')

const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)
function walkTo(col: number) {
  const target = col * TILE + TILE / 2
  for (
    let frame = 0;
    frame < 400 && Math.abs(run.hero.x - target) > 3;
    frame++
  ) {
    const input = emptyInput()
    if (run.hero.x < target) input.held.right = true
    else input.held.left = true
    run.update(input)
    assert.equal(run.mode, 'play')
  }
  assert.ok(Math.abs(run.hero.x - target) <= 3, `walk reaches col ${col}`)
}
function press(button: ArcadeButton) {
  const input = emptyInput()
  input.pressed[button] = true
  run.update(input)
}
function rest(frames: number) {
  for (let tick = 0; tick < frames; tick++) {
    run.update(emptyInput())
    assert.equal(run.mode, 'play')
  }
}
function hop(col: number) {
  walkTo(col)
  const input = emptyInput()
  input.pressed.a = true
  input.held.a = true
  run.update(input)
  let peak = run.hero.y
  for (let tick = 0; tick < 18; tick++) {
    const hold = emptyInput()
    hold.held.a = true
    run.update(hold)
    peak = Math.min(peak, run.hero.y)
  }
  rest(40)
  return peak
}

// Stand on the ground past the midpoint checkpoint, beside the hatch.
run.hero.x = (hatch.col - 3) * TILE + TILE / 2
run.hero.y = 19 * TILE - HERO_TALL
run.ground = true
rest(10)
walkTo(hatch.col)
assert.ok(run.ground)
press('down')
assert.equal(run.hero.x, deck.col * TILE + TILE / 2)
assert.deepEqual(run.activePipeRoom, hull)
rest(20)
assert.ok(run.ground)
assert.equal(run.hero.y, 10 * TILE - HERO_TALL, 'she lands on the hull deck')

// Cargo hold: a floor trail of four tokens.
const tokens = run.tokens
walkTo(64)
assert.equal(run.tokens, tokens + 4, 'cargo hold trail')

// Galley: through the first doorway, hop onto the shelf for four more.
walkTo(68)
hop(70)
walkTo(75)
assert.equal(run.hero.y, 7 * TILE - HERO_TALL, 'she stands on the galley shelf')
assert.equal(run.tokens, tokens + 8, 'galley shelf tokens')

// Mast well: through the second doorway. A plain jump falls short of the nest.
walkTo(86)
assert.ok(run.ground)
const peak = hop(86)
assert.ok(peak + HERO_TALL > 4 * TILE, 'the crow’s nest is out of jump reach')
assert.equal(run.tokens, tokens + 8)

// Climb the mast with real input, stand on the top rung, walk the nest.
walkTo(88)
let frames = 0
const up = () => {
  const input = emptyInput()
  input.held.up = true
  run.update(input)
}
up()
assert.equal(run.climbing, true, 'up grabs the mast rope')
while (run.climbing && frames++ < 300) up()
assert.equal(run.climbing, false)
assert.ok(run.ground)
assert.equal(
  run.hero.y,
  4 * TILE - HERO_TALL,
  'she tops out in the crow’s nest',
)
walkTo(84)
walkTo(92)
assert.equal(run.tokens, tokens + 13, 'every crow’s-nest token')
assert.equal(run.deaths, 0)

// Back down and out through the deck pipe to the main road.
walkTo(88)
const down = () => {
  const input = emptyInput()
  input.held.down = true
  run.update(input)
}
rest(10)
down()
assert.equal(run.climbing, true, 'down on the top rung grabs the mast')
frames = 0
while (run.climbing && frames++ < 300) down()
rest(30)
assert.ok(run.ground)
assert.equal(run.hero.y, 10 * TILE - HERO_TALL, 'she climbs back to the deck')
walkTo(deck.col)
press('down')
assert.equal(run.hero.x, hatch.col * TILE + TILE / 2)
assert.equal(run.activePipeRoom, undefined)

// Revisiting the hull cannot farm tokens.
const banked = run.tokens
press('down')
assert.deepEqual(run.activePipeRoom, hull)
walkTo(64)
assert.equal(run.tokens, banked, 'revisiting cannot farm tokens')
walkTo(deck.col)
press('down')
assert.equal(run.activePipeRoom, undefined)
assert.equal(run.deaths, 0)
assert.equal(run.lives, 3)

console.log('Save the Plumber Glassboat Boneyard beached hull rooms: OK')
