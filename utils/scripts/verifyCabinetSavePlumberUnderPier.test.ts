import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  enclosedPipeRooms,
  parseStage,
  TILE,
  wharfCol,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'

// Floating Wharves 2-1: the under-pier tunnel beneath the far wharf, entered
// through a pipe in the dip past the midpoint and walked with real input.
const def = CAMPAIGN.find((stage) => stage.code === '2-1')!
const stage = parseStage(def)
assert.equal(stage.doors.length, 2)
const [entrance, tunnel] = stage.doors
assert.ok(entrance && tunnel)
assert.deepEqual(
  [entrance.col, entrance.row, entrance.to],
  [wharfCol(190), 16, 1],
)
assert.deepEqual([tunnel.col, tunnel.row, tunnel.to], [wharfCol(215), 21, 0])
const rooms = enclosedPipeRooms(stage)
assert.equal(rooms.length, 1)
assert.deepEqual(rooms[0], {
  left: wharfCol(213) * TILE,
  top: 15 * TILE,
  right: wharfCol(240) * TILE,
  bottom: 23 * TILE,
})
assert.ok(
  def.wildwater?.tide && def.wildwater.tide.to < wharfCol(213),
  'High Tide never floods the tunnel',
)

const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)
function walkTo(col: number) {
  const target = col * TILE + TILE / 2
  for (
    let frame = 0;
    frame < 240 && Math.abs(run.hero.x - target) > 3;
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
  for (let tick = 0; tick < 18; tick++) {
    const hold = emptyInput()
    hold.held.a = true
    run.update(hold)
  }
  rest(40)
}

// Stand on the wharf beside the pipe (past the midpoint) and go down.
run.hero.x = wharfCol(186) * TILE + TILE / 2
run.hero.y = 16 * TILE - HERO_TALL
run.ground = true
rest(10)
walkTo(entrance.col)
assert.ok(run.ground)
press('down')
assert.equal(run.hero.x, tunnel.col * TILE + TILE / 2)
assert.deepEqual(run.activePipeRoom, rooms[0])

const tokens = run.tokens
walkTo(wharfCol(237))
assert.equal(run.tokens, tokens + 5, 'floor trail under the pier')
// Both one-way catwalks carry a token cluster above them.
hop(wharfCol(218))
walkTo(wharfCol(219))
hop(wharfCol(229))
walkTo(wharfCol(232))
assert.equal(run.tokens, tokens + 11, 'catwalk tokens are reachable')
assert.equal(run.deaths, 0)

walkTo(tunnel.col)
rest(40)
assert.ok(run.ground)
press('down')
assert.equal(run.hero.x, entrance.col * TILE + TILE / 2)
assert.equal(run.activePipeRoom, undefined)
const banked = run.tokens
press('down')
walkTo(wharfCol(237))
assert.equal(run.tokens, banked, 'revisiting cannot farm tokens')
walkTo(tunnel.col)
press('down')
assert.equal(run.activePipeRoom, undefined)
assert.equal(run.deaths, 0)
assert.equal(run.lives, 3)

console.log('Save the Plumber Floating Wharves under-pier tunnel: OK')
