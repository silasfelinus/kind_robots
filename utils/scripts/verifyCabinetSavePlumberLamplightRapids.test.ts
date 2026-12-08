// Save the Plumber Upstream Sky sky-1 Lamplight Rapids (conductor
// save-the-plumber t-089, first slice): the course spine at map node sky-1,
// reached by 2-h's lantern-roof spout. The river climbs three cascade
// terraces, crosses 2-1's sinking-pier room against a westward current and
// rides a driftwood raft up the gull reach to the top dock. Every crossing is
// driven by real inputs from the map node; no teleport, fixture or clear
// injection.
import assert from 'node:assert/strict'
import { createSavePlumberPreview } from '../arcade/games/savePlumberPreview'
import {
  LAMPLIGHT_NODE_ID,
  LAMPLIGHT_PIERS,
  LAMPLIGHT_RAFT,
  LAMPLIGHT_RAPIDS,
  SOLID_EMPTY,
  TILE,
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
import { driveLamplightMainRoute } from './savePlumberLamplightRoute'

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
const run = createSavePlumberPreview(
  options({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: 4,
        node: LAMPLIGHT_NODE_ID,
        done: [...worldOne, ...worldTwo],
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
assert.equal(run.world, 2, 'World 2 palette, tiles and foes')
assert.equal(run.solidAt(LAMPLIGHT_RAFT.from + 10, 15), SOLID_EMPTY)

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
