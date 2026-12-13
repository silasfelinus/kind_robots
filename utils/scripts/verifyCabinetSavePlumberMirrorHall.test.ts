import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  MIRROR_ARCADE_START,
  MIRROR_ARCADE_WIDTH,
  MIRROR_BOOTHS,
  MIRROR_BOOTH_WIDTH,
  MIRROR_HALL,
  MIRROR_LOOP,
  MIRROR_CRACK,
  SOLID_GROUND,
  MIRROR_TICKET_WINDOW,
  SOLID_LEDGE,
  TILE,
  WILDWATER_COURSE_CODES,
  enclosedPipeRooms,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { measureClearTime } from './reportSavePlumberClearTimes'

const index = CAMPAIGN.findIndex((stage) => stage.code === '4-3')
const def = CAMPAIGN[index]!
const hall = MIRROR_HALL
assert.equal(def.name, 'Mirror Ticket Hall')
assert.equal(def.mirrorHall, hall)
assert.deepEqual(def.secretExit, MIRROR_CRACK.exit)
const stage = parseStage(def)
assert.equal(stage.spawns.filter((s) => s.kind === 'goal').length, 1)
const crack = MIRROR_CRACK
assert.ok(
  stage.spawns.some(
    (s) =>
      s.kind === 'power-ballast' &&
      s.col === crack.boots.col &&
      s.row === crack.boots.row,
  ),
)
for (let col = crack.from; col <= crack.to; col++) {
  assert.equal(stage.solid[crack.row * stage.cols + col], SOLID_GROUND)
  assert.equal(stage.solid[(crack.row + 1) * stage.cols + col], 0)
  assert.equal(stage.solid[(crack.row + 2) * stage.cols + col], SOLID_GROUND)
}
const ticket = MIRROR_TICKET_WINDOW
assert.ok(
  stage.spawns.some(
    (s) =>
      s.kind === 'checkpoint' && s.col === ticket.col && s.row === ticket.row,
  ),
  'the ticket window is a real midpoint checkpoint',
)
assert.ok(stage.solid[(ticket.row + 1) * stage.cols + ticket.col])
assert.ok(!stage.solid[ticket.row * stage.cols + ticket.col])
const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)
function frame(held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}
frame()
const at = (col: number) => (col + 0.5) * TILE
run.hero = {
  x: at(hall.from + 2),
  y: hall.floor * TILE - HERO_TALL,
  vx: 0,
  vy: 0,
}
for (let i = 0; i < 10; i++) frame()
assert.equal(run.mode, 'play')
assert.equal(run.mirrorExitCol, hall.from + 4)
const ledge = hall.ledges[0]!
const reflected = hall.from + hall.to - ledge.from
assert.equal(run.solidAt(ledge.from, ledge.row), SOLID_LEDGE)
assert.equal(run.solidAt(reflected, ledge.row), 0)

// Walk to the false mirror, then reverse direction to reveal its exit.
const right = at(hall.to - 4)
for (let i = 0; i < 400 && run.hero.x < right - 4; i++) frame(['right'])
for (let i = 0; i < 12; i++) frame()
assert.ok(Math.abs(run.hero.x - right) < 12)
frame([], ['down'])
assert.equal(run.mode, 'play', 'false mirror does not end the course')
assert.equal(run.mirrorTurns, 0)
frame(['left'])
assert.equal(run.mirrorTurns, 1)
assert.equal(run.solidAt(ledge.from, ledge.row), 0)
assert.equal(run.solidAt(reflected, ledge.row), SOLID_LEDGE)
assert.equal(run.mirrorExitCol, hall.to - 4)
frame()
frame([], ['down'])
assert.equal(run.mode, 'play', 'the reflected door still needs six tickets')
assert.equal(run.mirrorTestTurns, 1)
const left = at(hall.from + 4)
function travel(target: number, direction: 'left' | 'right') {
  for (
    let i = 0;
    i < 400 &&
    (direction === 'left' ? run.hero.x > target + 4 : run.hero.x < target - 4);
    i++
  )
    frame([direction])
  for (let i = 0; i < 12; i++) frame()
  assert.ok(Math.abs(run.hero.x - target) < 12, 'at the ticket mirror')
}

// Turning halfway invalidates the first ticket. The player must cross
// the actual corridor, rather than twitching the directional buttons.
travel((left + right) / 2, 'left')
frame(['right'])
assert.equal(run.mirrorTestTurns, 0, 'wrong turn resets the tickets')
travel(right, 'right')
for (let turn = 1; turn <= 6; turn++) {
  const direction = turn % 2 === 1 ? 'left' : 'right'
  frame([direction])
  assert.equal(run.mirrorTestTurns, turn, 'ticket ' + turn)
  if (turn < 6) travel(direction === 'left' ? left : right, direction)
}
frame()
frame([], ['down'])
assert.deepEqual(
  run.cleared,
  ['4-3'],
  'six correct turns unlock the reflected exit',
)
assert.equal(run.deaths, 0)

// A separate run approaches the midpoint on foot, then falls in the
// existing gap east of the window. The reached ticket survives the death.
{
  const approach = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: def },
  )
  approach.update(emptyInput())
  approach.hero = {
    x: at(ticket.col - 4),
    y: (ticket.row + 1) * TILE - HERO_TALL,
    vx: 0,
    vy: 0,
  }
  const rightInput = emptyInput()
  rightInput.held.right = true
  const target = at(ticket.col)
  for (let i = 0; i < 180 && Math.abs(approach.checkpoint.x - target) > 2; i++)
    approach.update(rightInput)
  assert.ok(Math.abs(approach.checkpoint.x - target) <= 2)
  const reached = { ...approach.checkpoint }
  const deaths = approach.deaths
  for (let i = 0; i < 400 && approach.mode === 'play'; i++)
    approach.update(rightInput)
  assert.equal(approach.mode, 'dying', 'walking into the existing pit falls')
  for (let i = 0; i < 240 && String(approach.mode) !== 'play'; i++)
    approach.update(emptyInput())
  assert.equal(approach.mode, 'play')
  assert.equal(approach.deaths, deaths + 1)
  assert.deepEqual(approach.checkpoint, reached)
  assert.ok(Math.abs(approach.hero.x - target) <= 2)
}

// Hall of Two: the real tap creates a mirrored twin. Walking past the plates
// cannot open the Pearl; stand still with both reflections on their marks.
{
  const wild = def.wildwater!
  const pair = wild.mirrorPair!
  assert.equal(wild.name, 'Hall of Two')
  assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
  const twinRun = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: def },
  )
  twinRun.update(emptyInput())
  twinRun.hero = {
    x: at(wild.tap.col),
    y: hall.floor * TILE - HERO_TALL,
    vx: 0,
    vy: 0,
  }
  function step(held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) {
    const input = emptyInput()
    for (const key of held) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    twinRun.update(input)
  }
  function walk(col: number) {
    const target = at(col)
    for (let i = 0; i < 300; i++) {
      const distance = target - twinRun.hero.x
      if (Math.abs(distance) <= 3 && Math.abs(twinRun.hero.vx) < 0.25) break
      const coast = twinRun.hero.vx * 2.5
      if (Math.abs(distance - coast) <= 3) step()
      else step([distance < coast ? 'left' : 'right'])
      assert.equal(twinRun.mode, 'play')
    }
    assert.ok(Math.abs(twinRun.hero.x - target) <= 6)
  }
  for (let i = 0; i < 10; i++) step()
  assert.equal(twinRun.mirrorTwinX, null)
  step([], ['x'])
  assert.equal(twinRun.wildwaterActive, true)
  assert.equal(twinRun.mirrorTwinX, at(hall.to - 2))
  walk(wild.pearl.col)
  assert.equal(twinRun.pearls.has(def.code), false)
  assert.equal(twinRun.mirrorPairTicks, 0)
  walk(pair.left)
  assert.ok(Math.abs(twinRun.mirrorTwinX! - at(pair.right)) <= 6)
  for (let i = 0; i < pair.hold; i++) step()
  assert.equal(twinRun.mirrorPairTicks, pair.hold)
  walk(wild.pearl.col)
  assert.ok(twinRun.pearls.has(def.code))
  assert.equal(twinRun.wildwaterActive, false)
  assert.equal(twinRun.mirrorTwinX, null)
  assert.equal(twinRun.deaths, 0)
}

// The two ticket-hall mirrors form a real optional loop through a sealed
// bonus chamber. Traverse both directions with ordinary walk and Down input.
{
  const room = MIRROR_LOOP
  assert.equal(stage.doors.length, 4)
  assert.ok(enclosedPipeRooms(stage).some((r) => r.left === room.start * TILE))
  const loop = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: def },
  )
  for (let i = 0; i < 70; i++) loop.update(emptyInput())
  loop.hero.x = at(room.west)
  loop.hero.y = room.floor * TILE - HERO_TALL
  loop.hero.vx = 0
  loop.hero.vy = 0
  const idle = () => loop.update(emptyInput())
  const down = () => {
    const input = emptyInput()
    input.pressed.down = true
    loop.update(input)
  }
  const walk = (col: number) => {
    const target = at(col)
    for (let i = 0; i < 400; i++) {
      const error = target - loop.hero.x
      if (Math.abs(error) <= 3 && Math.abs(loop.hero.vx) < 0.25) break
      const input = emptyInput()
      const coast = loop.hero.vx * 2.5
      if (Math.abs(error - coast) > 3) {
        input.held.left = error < coast
        input.held.right = error > coast
      }
      loop.update(input)
      assert.equal(loop.mode, 'play')
    }
    assert.ok(Math.abs(loop.hero.x - target) <= 6)
  }
  for (let i = 0; i < 10; i++) idle()
  down()
  assert.equal(loop.hero.x, at(room.westRoom))
  walk(room.eastRoom)
  down()
  assert.equal(loop.hero.x, at(room.east))
  idle()
  down()
  assert.equal(loop.hero.x, at(room.eastRoom))
  walk(room.westRoom)
  down()
  assert.equal(loop.hero.x, at(room.west))
  assert.equal(loop.deaths, 0)
  assert.equal(loop.mirrorTestTurns, 0, 'loop cannot farm exit tickets')
  assert.deepEqual(loop.cleared, [], 'bonus room is not a shortcut clear')
}

// Reflection Arcade: sixteen mirror-symmetric booths between the approach and
// the ticket hall carry the course to Hush House length.
{
  const width = MIRROR_BOOTH_WIDTH
  assert.equal(MIRROR_ARCADE_WIDTH, MIRROR_BOOTHS.length * width)
  assert.equal(hall.from, MIRROR_ARCADE_START + MIRROR_ARCADE_WIDTH)
  assert.equal(MIRROR_LOOP.west, hall.from + 8)
  assert.equal(MIRROR_LOOP.start, hall.to + 14)
  MIRROR_BOOTHS.forEach((booth, b) => {
    const left = MIRROR_ARCADE_START + b * width
    for (let row = 9; row < 24; row++)
      for (let o = 0; o < width / 2; o++) {
        const a = stage.solid[row * stage.cols + left + o]
        const z = stage.solid[row * stage.cols + left + width - 1 - o]
        assert.equal(a, z, `booth ${b} is mirror-symmetric (row ${row})`)
      }
    // Its central pit opens to the void; the floor is whole either side.
    const mid = left + width / 2
    assert.equal(stage.solid[21 * stage.cols + mid], 0, `booth ${b} pit`)
    assert.ok(stage.solid[21 * stage.cols + left], `booth ${b} floor`)
    if (booth.pit === 6)
      for (let col = mid - 3; col < mid + 3; col++)
        assert.equal(
          stage.solid[12 * stage.cols + col],
          SOLID_LEDGE,
          'the wide pit has a high bridge',
        )
  })
  const arcadeCheckpoints = stage.spawns.filter(
    (s) =>
      s.kind === 'checkpoint' &&
      s.col >= MIRROR_ARCADE_START &&
      s.col < hall.from,
  )
  assert.equal(arcadeCheckpoints.length, 1, 'one arcade checkpoint')
}

// Connected full clear: A on map node 4-h opens the course, the predictive
// pilot plays the approach and the Reflection Arcade with real frames, then
// ordinary input reads the six ticket mirrors and takes the reflected exit.
{
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: index,
        node: '4-h',
        score: 0,
        lives: 3,
        tokens: 0,
      },
    ],
  })
  const full = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: file,
  })
  const modeOf = () => full.mode as string
  let ticks = 0
  const step = (held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) => {
    const input = emptyInput()
    for (const key of held) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    full.update(input)
    if (modeOf() === 'play') ticks++
  }
  step([], ['start'])
  for (let i = 0; i < 6 && modeOf() !== 'play'; i++) {
    step([], ['a'])
    for (let t = 0; t < 240 && modeOf() !== 'play'; t++) step()
  }
  assert.equal(full.mode, 'play')
  assert.equal(full.stage.code, '4-3', 'node 4-h plays Mirror Ticket Hall')
  const pilot = full as unknown as {
    pilotInput(): ReturnType<typeof emptyInput>
  }
  const booth6 = MIRROR_ARCADE_START + 5 * MIRROR_BOOTH_WIDTH + 2
  let sawArcadeCheckpoint = false
  while (
    modeOf() === 'play' &&
    full.hero.x < (hall.from + 2) * TILE &&
    ticks < 60 * 200
  ) {
    full.update(pilot.pilotInput())
    ticks++
    if (Math.abs(full.checkpoint.x - at(booth6)) <= 2)
      sawArcadeCheckpoint = true
  }
  assert.equal(full.mode, 'play')
  assert.ok(sawArcadeCheckpoint, 'the arcade checkpoint goes live on the way')
  assert.equal(full.deaths, 0, 'the pilot crosses the arcade unhurt')
  assert.equal(full.mirrorTurns, 0, 'no turn spent before the hall')
  const east = at(hall.to - 4)
  const west = at(hall.from + 4)
  const walkTo = (target: number, direction: 'left' | 'right') => {
    for (
      let i = 0;
      i < 600 &&
      (direction === 'left'
        ? full.hero.x > target + 4
        : full.hero.x < target - 4);
      i++
    )
      step([direction])
    for (let i = 0; i < 12; i++) step()
    assert.ok(Math.abs(full.hero.x - target) < 12, 'at a ticket mirror')
  }
  walkTo(east, 'right')
  for (let turn = 1; turn <= 6; turn++) {
    const direction = turn % 2 === 1 ? 'left' : 'right'
    step([direction])
    assert.equal(full.mirrorTestTurns, turn, 'connected ticket ' + turn)
    if (turn < 6) walkTo(direction === 'left' ? west : east, direction)
  }
  step()
  step([], ['down'])
  assert.ok(full.cleared.includes('4-3'), 'Mirror Ticket Hall cleared')
  assert.equal(full.deaths, 0, 'the connected route clears without a death')
  assert.ok(
    ticks >= 60 * 115 && ticks <= 60 * 205,
    `the full course plays at medium expert pacing, 115-205 s (${ticks} ticks)`,
  )
  console.log(
    `Mirror Ticket Hall connected route: ${(ticks / 60).toFixed(2)} s, ${stage.cols} columns`,
  )
}

const time = measureClearTime(index)
assert.ok(time.cleared, 'the attract pilot retains the legacy route')
console.log('Save the Plumber Mirror Ticket Hall reflection: ok')
