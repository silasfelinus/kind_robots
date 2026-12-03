import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  COPPER_HOUSE_LENGTH,
  COPPER_HOUSE_START,
  enclosedPipeRooms,
  parseStage,
  SOLID_CRATE,
  SOLID_LADDER,
  TILE,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { measureClearTime } from './reportSavePlumberClearTimes'

const def = CAMPAIGN.find((stage) => stage.code === '1-2')!
const stage = parseStage(def)
assert.equal(stage.doors.length, 4)
const [entrance, shed, chimneyEntrance, chimney] = stage.doors
assert.ok(entrance && shed && chimneyEntrance && chimney)
assert.equal(entrance.col, 9)
assert.equal(entrance.row, 21)
assert.equal(shed.col, 30)
assert.equal(shed.row, 5)
assert.equal(entrance.to, 1)
assert.equal(shed.to, 0)
const rooms = enclosedPipeRooms(stage)
assert.equal(rooms.length, 2)
const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)

function walkTo(col: number) {
  const target = col * TILE + TILE / 2
  for (
    let frame = 0;
    frame < 180 && Math.abs(run.hero.x - target) > 3;
    frame++
  ) {
    const input = emptyInput()
    if (run.hero.x < target) input.held.right = true
    else input.held.left = true
    run.update(input)
    assert.equal(run.mode, 'play')
  }
  assert.ok(Math.abs(run.hero.x - target) <= 3, 'walk reaches target')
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

// The greenhouse gate stands ahead of the pipes: turn its valve first.
walkTo(3)
press('x')
rest(20)
assert.equal(run.valves[0]?.open, true, 'the wrench turns the greenhouse valve')
walkTo(entrance.col)
assert.ok(run.ground)
press('down')
assert.equal(run.hero.x, shed.col * TILE + TILE / 2)
assert.deepEqual(run.activePipeRoom, rooms[0])
const tokens = run.tokens
walkTo(40)
assert.equal(run.power, 'pocket-lift')
assert.equal(run.tokens, tokens + 2)
assert.equal(run.solidAt(43, 4), SOLID_CRATE)
rest(20)
press('x')
assert.equal(run.carrying, true, 'Pocket Lift carries the practice crate')
assert.notEqual(run.solidAt(43, 4), SOLID_CRATE)
rest(20)
press('x')
assert.equal(run.carrying, false)
assert.equal(run.thrown.length, 1)
rest(60)
assert.equal(run.thrown.length, 0)
assert.ok(
  Array.from({ length: 14 }, (_, i) => 44 + i).some(
    (col) => run.solidAt(col, 4) === SOLID_CRATE,
  ),
  'thrown crate settles as a reusable step',
)
walkTo(shed.col)
press('down')
assert.equal(run.hero.x, entrance.col * TILE + TILE / 2)
assert.equal(run.activePipeRoom, undefined)
assert.equal(run.power, 'pocket-lift')
assert.equal(run.deaths, 0)
assert.equal(run.lives, 3)
assert.equal(run.save, undefined)
press('down')
walkTo(40)
assert.equal(run.tokens, tokens + 2, 'revisiting cannot farm tokens')
assert.equal(run.reserve, null, 'revisiting cannot farm powers')
walkTo(shed.col)
press('down')
assert.equal(run.activePipeRoom, undefined)

walkTo(chimneyEntrance.col)
assert.ok(run.ground)
press('down')
assert.equal(run.hero.x, chimney.col * TILE + TILE / 2)
assert.deepEqual(run.activePipeRoom, rooms[1])
assert.equal(chimney.to, 2)
for (let row = 4; row <= 11; row++)
  assert.equal(run.solidAt(74, row), SOLID_LADDER)
const chimneyTokens = run.tokens
walkTo(79)
rest(30)
assert.equal(run.hero.y + 20, 12 * TILE)
walkTo(77)
walkTo(79)
assert.equal(run.tokens, chimneyTokens + 2, 'both floor tokens are reachable')
walkTo(74)
const climb = emptyInput()
climb.held.up = true
run.update(climb)
assert.ok(run.climbing)
for (let i = 0; i < 120 && run.climbing; i++) run.update(climb)
assert.ok(run.ground)
assert.equal(run.hero.y + 20, 4 * TILE)
walkTo(chimney.col)
press('down')
assert.equal(run.hero.x, chimneyEntrance.col * TILE + TILE / 2)
assert.equal(run.activePipeRoom, undefined)
assert.equal(run.deaths, 0)
assert.equal(run.lives, 3)

console.log('Save the Plumber Copper Greenhouses shed and chimney: OK')

// The final greenhouse Test replaces the old static stepping stones with
// three independently timed pistons over a steam-lined recovery trench.
{
  const crossing = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: def },
  )
  crossing.update(emptyInput())
  const decks = crossing.platforms.filter(
    (p) => p.kind === 'piston' && p.baseX >= (300 + COPPER_HOUSE_LENGTH) * TILE,
  )
  assert.equal(decks.length, 3)
  assert.equal(new Set(decks.map((p) => p.phase)).size, 3)
  assert.equal(
    crossing.vents.filter((v) => v.x >= (300 + COPPER_HOUSE_LENGTH) * TILE)
      .length,
    4,
  )
  for (const deck of decks) {
    const heights = Array.from(
      { length: 220 },
      (_, tick) => crossing.platformAt(deck, tick).y,
    )
    assert.equal(Math.min(...heights), deck.baseY)
    assert.equal(Math.max(...heights), deck.baseY + 64)
  }
  // Start just before the authored Test; no fixture modifies the terrain,
  // motion, collision or steam. All crossing movement is actual input.
  crossing.hero.x = (298.5 + COPPER_HOUSE_LENGTH) * TILE
  crossing.hero.y = 14 * TILE - HERO_TALL
  crossing.hero.vx = crossing.hero.vy = 0
  crossing.ground = true
  function step(held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) {
    const input = emptyInput()
    for (const key of held) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    crossing.update(input)
    assert.equal(crossing.mode, 'play')
  }
  const hearts = crossing.hearts
  for (const deck of decks) {
    // Wait until the next deck will be near its crest at landing. The
    // current deck moves during the wait, so read both live heights.
    for (let i = 0; i < 220; i++) {
      const future = crossing.platformAt(deck, crossing.tick + 35).y
      if (future >= crossing.hero.y + HERO_TALL - 45) break
      step()
    }
    const x = deck.baseX + deck.w / 2
    for (let i = 0; i < 100; i++) {
      const error = x - crossing.hero.x - crossing.hero.vx * 5
      const held: ArcadeButton[] = ['a']
      if (error > 3) held.push('right')
      if (error < -3) held.push('left')
      step(held, i === 0 ? ['a'] : [])
      if (crossing.riding === deck && crossing.ground) break
    }
    assert.equal(crossing.riding, deck, 'boards each moving piston')
    for (let i = 0; i < 8; i++) step()
    assert.equal(crossing.riding, deck)
  }
  // Wait for the final piston to lift her within reach of the far bank.
  for (let i = 0; i < 220 && crossing.hero.y + HERO_TALL > 14 * TILE + 24; i++)
    step()
  for (let i = 0; i < 120; i++) {
    step(['right', 'a'], i === 0 ? ['a'] : [])
    if (crossing.ground && crossing.hero.x > (318 + COPPER_HOUSE_LENGTH) * TILE)
      break
  }
  assert.ok(
    crossing.ground && crossing.hero.x > (318 + COPPER_HOUSE_LENGTH) * TILE,
  )
  assert.equal(crossing.hearts, hearts, 'clears without steam damage')
  assert.equal(crossing.deaths, 0)
}

{
  assert.equal(stage.cols, 351 + COPPER_HOUSE_LENGTH)
  assert.ok(
    run.checkpoints.filter(
      (checkpoint) => checkpoint.x > COPPER_HOUSE_START * TILE,
    ).length >= 3,
  )
  const clear = measureClearTime(1)
  assert.ok(clear.cleared, 'expanded greenhouse main route clears')
  assert.equal(clear.deaths, 0, 'expert route clears without deaths')
  console.log(`Copper Greenhouses full route: ${clear.seconds}s`)
}
