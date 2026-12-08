// Save the Plumber Upstream Sky sky-1 Lamplight Rapids (conductor
// save-the-plumber t-089): the course at map node sky-1, reached by 2-h's
// lantern-roof spout. The river climbs three cascade terraces, crosses 2-1's
// sinking-pier room against a westward current and rides a driftwood raft up
// the gull reach to the top dock. Ledges above the summit hold its Golden
// Gear; its Wildwater, Rapids Freeze, ices the raft reach so she can run it on
// foot to the Pearl; and once 4-c is cleared, Cobalt rests stand over the
// reach. Every crossing is driven by real inputs from the map node; no
// teleport, fixture or clear injection.
import assert from 'node:assert/strict'
import { createSavePlumberPreview } from '../arcade/games/savePlumberPreview'
import {
  GEAR_COURSE_CODES,
  LAMPLIGHT_COBALT_RESTS,
  LAMPLIGHT_FREEZE,
  LAMPLIGHT_GEAR,
  LAMPLIGHT_NODE_ID,
  LAMPLIGHT_PIERS,
  LAMPLIGHT_RAFT,
  LAMPLIGHT_RAPIDS,
  SOLID_BLOCK,
  SOLID_EMPTY,
  SOLID_ICE,
  SOLID_WATER,
  TILE,
  WILDWATER_COURSE_CODES,
  optionalCourse,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  SKY_WORLD,
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import {
  climbLamplightGear,
  crossRapidsFreeze,
  driveLamplightMainRoute,
} from './savePlumberLamplightRoute'

const def = LAMPLIGHT_RAPIDS
const worldOne = ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
const worldTwo = ['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle']

// The course is bound to its Upstream Sky node and borrows World 2's look.
assert.equal(optionalCourse(def.code), def)
assert.equal(optionalCourseAtNode(LAMPLIGHT_NODE_ID), def)
assert.equal(stageNode(def.code)?.id, LAMPLIGHT_NODE_ID)
assert.equal(mapNode(LAMPLIGHT_NODE_ID)?.world, SKY_WORLD)
assert.ok(nodeBuilt(mapNode(LAMPLIGHT_NODE_ID)))
assert.equal(def.hostWorld, 2)

// Authored spine: one start, one goal, a checkpoint, cascades up and down,
// open water under the piers and the raft reach, and ground at both docks.
const flat = def.rows.join('')
assert.equal(flat.split('@').length - 1, 1, 'one start')
assert.equal(flat.split('G').length - 1, 1, 'one goal')
assert.ok(flat.includes('K'), 'mid-course checkpoint')
assert.ok(def.rows.every((line) => line.length === def.rows[0]!.length))
const parsed = parseStage(def)
const topOf = (col: number) =>
  def.rows.findIndex((line) => line[col] === '#' || line[col] === 'w')
assert.ok(topOf(48) < topOf(20) - 4, 'the cascades climb')
for (const col of LAMPLIGHT_PIERS.cols)
  assert.equal(def.rows[21]![col], 'w', 'piers float over open water')
assert.equal(def.rows[21]![LAMPLIGHT_PIERS.water[0] - 1], '#')
assert.equal(def.rows[21]![LAMPLIGHT_PIERS.water[1] + 1], '#')
assert.equal(def.rows[21]![LAMPLIGHT_RAFT.from - 1], '#', 'west raft dock')
assert.equal(def.rows[21]![LAMPLIGHT_RAFT.to + 1], '#', 'top raft dock')
for (let col = LAMPLIGHT_RAFT.from; col <= LAMPLIGHT_RAFT.to; col++)
  assert.equal(def.rows[21]![col], 'w', 'the raft reach is open water')
assert.ok(parsed.cols > 240)

// The Gear sits above two one-way ledges over the top cascade terrace.
assert.ok(GEAR_COURSE_CODES.includes(def.code))
assert.equal(flat.split('*').length - 1, 1, 'one Golden Gear')
assert.equal(def.rows[LAMPLIGHT_GEAR.gear.row]![LAMPLIGHT_GEAR.gear.col], '*')
for (const ledge of LAMPLIGHT_GEAR.ledges)
  for (let col = ledge.from; col <= ledge.to; col++)
    assert.equal(def.rows[ledge.row]![col], '=', 'one-way summit ledge')
assert.ok(
  LAMPLIGHT_GEAR.ledges[0].row < topOf(LAMPLIGHT_GEAR.ledges[0].from),
  'the ledges stand above the summit terrace',
)

// Rapids Freeze: the tap stands on the west raft dock, the Pearl on the top
// dock, and the freeze covers exactly the open surface of the raft reach.
const wild = def.wildwater!
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
assert.equal(wild.name, 'Rapids Freeze')
assert.deepEqual(wild.freeze, {
  row: LAMPLIGHT_RAFT.row,
  from: LAMPLIGHT_RAFT.from,
  to: LAMPLIGHT_RAFT.to,
})
assert.deepEqual(wild.tap, LAMPLIGHT_FREEZE.tap)
assert.deepEqual(wild.pearl, LAMPLIGHT_FREEZE.pearl)
for (const spot of [wild.tap, wild.pearl]) {
  assert.equal(def.rows[spot.row]![spot.col], '#', 'on dock ground')
  assert.equal(def.rows[spot.row - 1]![spot.col], '.', 'open above')
}
assert.ok(wild.tap.col < LAMPLIGHT_RAFT.from)
assert.ok(wild.pearl.col > LAMPLIGHT_RAFT.to, 'the Pearl is past the thaw')

// Cobalt rests: 4-c switch blocks over the raft reach, authored as open air.
for (const rest of LAMPLIGHT_COBALT_RESTS) {
  assert.equal(rest.chapel, '4-c')
  assert.ok(rest.from > LAMPLIGHT_RAFT.from && rest.to < LAMPLIGHT_RAFT.to)
  for (let col = rest.from; col <= rest.to; col++)
    assert.equal(def.rows[rest.row]![col], '.', 'rests are open until 4-c')
}
assert.deepEqual(
  def.switchBlocks,
  LAMPLIGHT_COBALT_RESTS.map((rest) => ({ ...rest })),
)

const options = (resume?: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  ...(resume ? { resume } : {}),
})
function press(
  run: ReturnType<typeof createSavePlumberPreview>,
  b: ArcadeButton,
) {
  const input = emptyInput()
  input.pressed[b] = true
  run.update(input)
}

// A save that found 2-h's roof spout stands on the sky-1 node.
function enterFromNode(done: string[]) {
  const run = createSavePlumberPreview(
    options({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 3,
          stage: 4,
          node: LAMPLIGHT_NODE_ID,
          done,
          secrets: ['2-h'],
          score: 0,
          lives: 5,
          tokens: 0,
        },
        null,
        null,
      ],
    }),
  )
  press(run, 'start')
  press(run, 'a')
  assert.equal(run.mode, 'map')
  assert.equal(run.mapNodeId, LAMPLIGHT_NODE_ID)
  assert.ok(!nodeReachable('sky-2', run.progress), 'sky-2 starts locked')
  press(run, 'a')
  press(run, 'a')
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, def.code)
  return run
}
const run = enterFromNode([...worldOne, ...worldTwo])
assert.equal(run.world, 2, 'World 2 palette, tiles and foes')
assert.equal(run.solidAt(LAMPLIGHT_RAFT.from + 10, 15), SOLID_EMPTY)
for (const rest of LAMPLIGHT_COBALT_RESTS)
  for (let col = rest.from; col <= rest.to; col++)
    assert.equal(run.solidAt(col, rest.row), SOLID_EMPTY, 'no rests before 4-c')

const start = run.tick
const deaths = run.deaths
const tokens = run.tokens
const route = driveLamplightMainRoute(run)
assert.equal(
  run.mode,
  'clear',
  'earned clear at column ' + Math.round(run.hero.x / TILE),
)
assert.equal(run.clearedExit, 'normal')
assert.ok(route.rodeRaft, 'crossed the reach aboard the raft')
assert.ok(route.sankPier, 'a pier settled under her')
assert.ok(run.tokens > tokens, 'token trail collected')
const seconds = (run.tick - start) / 60
for (let i = 0; i < 1200 && String(run.mode) !== 'map'; i++)
  run.update(emptyInput())
assert.equal(run.mode, 'map')
assert.ok(run.done.has(LAMPLIGHT_NODE_ID))
assert.ok(nodeReachable('sky-2', run.progress), 'sky-1 clear opens sky-2')

console.log(
  'Lamplight Rapids (sky-1) real-input clear:',
  JSON.stringify({
    seconds: Math.round(seconds * 10) / 10,
    deaths: run.deaths - deaths,
    tokens: run.tokens - tokens,
  }),
)

// Second file: 4-c is cleared, so the Cobalt rests stand solid over the
// reach. Real jumps take the summit Gear, X turns the Rapids Freeze tap on
// the west dock, she runs the frozen reach to the Pearl, the river thaws, and
// the course still clears to the goal with both kept on the file.
const cobalt = enterFromNode([...worldOne, ...worldTwo, '4-c'])
for (const rest of LAMPLIGHT_COBALT_RESTS)
  for (let col = rest.from; col <= rest.to; col++)
    assert.equal(cobalt.solidAt(col, rest.row), SOLID_BLOCK, 'Cobalt rest')
const cobaltDeaths = cobalt.deaths
const climb = climbLamplightGear(cobalt)
assert.deepEqual(
  [climb.first, climb.second],
  LAMPLIGHT_GEAR.ledges.map((ledge) => ledge.row),
  'landed on each summit ledge',
)
assert.ok(cobalt.gears.has(def.code), 'the summit Gear by real jumps')
const reachMid = Math.round((LAMPLIGHT_RAFT.from + LAMPLIGHT_RAFT.to) / 2)
assert.equal(cobalt.solidAt(reachMid, LAMPLIGHT_RAFT.row), SOLID_WATER)
const freeze = crossRapidsFreeze(cobalt)
assert.ok(freeze.iceTicks > 60, 'ran the frozen reach on foot')
assert.ok(cobalt.pearls.has(def.code), 'Rapids Freeze Pearl')
assert.equal(
  cobalt.solidAt(reachMid, LAMPLIGHT_RAFT.row),
  SOLID_WATER,
  'the reach thaws on the Pearl',
)
assert.notEqual(cobalt.solidAt(reachMid, LAMPLIGHT_RAFT.row), SOLID_ICE)
driveLamplightMainRoute(cobalt)
assert.equal(cobalt.mode, 'clear')
assert.equal(cobalt.deaths, cobaltDeaths, 'no deaths on the bonus route')
for (let i = 0; i < 1200 && String(cobalt.mode) !== 'map'; i++)
  cobalt.update(emptyInput())
assert.equal(cobalt.mode, 'map')
assert.ok(cobalt.done.has(LAMPLIGHT_NODE_ID))
assert.ok(cobalt.gears.has(def.code) && cobalt.pearls.has(def.code))
console.log(
  'Lamplight Rapids (sky-1) Gear + Rapids Freeze Pearl with Cobalt rests:',
  JSON.stringify({ ...climb, iceTicks: freeze.iceTicks }),
)
