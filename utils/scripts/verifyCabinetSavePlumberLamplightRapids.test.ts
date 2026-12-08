// Save the Plumber Upstream Sky sky-1 Lamplight Rapids (conductor
// save-the-plumber t-089): the course at map node sky-1, reached by 2-h's
// lantern-roof spout. The lower river climbs three cascade terraces, crosses
// 2-1's sinking-pier room against a westward current and rides a driftwood
// raft up the gull reach to the top dock. The upper river crosses a longer
// pier wharf (with a Cobalt rest), rides a raft leg under lamp gantries she
// must hop onto and off, crosses the eddy pier room and rides a second leg
// through a gull rookery, then climbs the Lantern Terraces to the barrel
// dock. Gurgle hatches there and carries her up the Gurgle rapids and the
// higher Weir Stair, launching and spout-hopping over each weir, and into the
// Lamplight Flume: the Turning Pool teaches the switching current, and the
// Test, a current-switch slalom, weaves over posts and under culverts while
// the river turns between downstream and a sweeping upstream on a readable
// clock. Ledges above the summit hold its Golden Gear; its Wildwater, Rapids
// Freeze, ices the first raft reach so she can run it on foot to the Pearl;
// and once 4-c is cleared, Cobalt rests stand over the reaches. Every
// crossing is driven by real inputs from the map node; no teleport, fixture
// or clear injection.
import assert from 'node:assert/strict'
import {
  HERO_TALL,
  createSavePlumberPreview,
  type PlumberRun,
} from '../arcade/games/savePlumberPreview'
import {
  GEAR_COURSE_CODES,
  LAMPLIGHT_COBALT_RESTS,
  LAMPLIGHT_FLUME,
  LAMPLIGHT_FLUME_CURRENTS,
  LAMPLIGHT_FREEZE,
  LAMPLIGHT_GEAR,
  LAMPLIGHT_GOAL,
  LAMPLIGHT_GURGLE_RAPIDS,
  LAMPLIGHT_NODE_ID,
  LAMPLIGHT_PIERS,
  LAMPLIGHT_RAFT,
  LAMPLIGHT_RAPIDS,
  LAMPLIGHT_TERRACES,
  LAMPLIGHT_UPPER,
  LAMPLIGHT_UPPER_COBALT,
  LAMPLIGHT_WEIR_STAIR,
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
  driveToTopDock,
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

// Authored spine: one start, one goal, checkpoints, cascades up and down,
// open water under the piers and the raft reach, and ground at both docks.
const flat = def.rows.join('')
assert.equal(flat.split('@').length - 1, 1, 'one start')
assert.equal(flat.split('G').length - 1, 1, 'one goal')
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
assert.ok(parsed.cols > 1200, 'an expert-length course')

// Checkpoints roughly a minute apart: the lower river, the top raft dock, the
// gantry leg's far dock, the barrel dock and the bank before the Test.
const checkpointCols = def.rows[0]!.split('')
  .map((_, col) => col)
  .filter((col) => def.rows.some((line) => line[col] === 'K'))
assert.deepEqual(checkpointCols, [
  106,
  LAMPLIGHT_UPPER.checkpoint.col,
  LAMPLIGHT_UPPER.midCheckpoint.col,
  LAMPLIGHT_GURGLE_RAPIDS.checkpoint.col,
  LAMPLIGHT_FLUME.checkpoint.col,
])

// The upper river: the wharf and the eddy room are pier rooms with their own
// cross-currents (west, then an eastward back-eddy); the wharf's Cobalt rest
// sits in its water between two piers.
const { wharf, eddy, legs } = LAMPLIGHT_UPPER
assert.deepEqual(
  def.sinkingPiers!.rooms,
  [wharf, eddy].map((room) => ({
    row: room.row,
    cols: [...room.cols],
    current: { from: room.water[0], to: room.water[1], push: room.push },
  })),
)
assert.ok(wharf.push < -0.6, 'the wharf runs west, harder than 2-1')
assert.ok(eddy.push > 0, 'the eddy runs east')
for (const room of [wharf, eddy]) {
  assert.equal(def.rows[room.row]![room.water[0] - 1], '#')
  assert.equal(def.rows[room.row]![room.water[1] + 1], '#')
  for (let col = room.water[0]; col <= room.water[1]; col++)
    assert.equal(def.rows[room.row]![col], 'w', 'pier room water')
  for (let i = 1; i < room.cols.length; i++)
    assert.equal(room.cols[i]! - room.cols[i - 1]!, 4, 'piers four apart')
}
assert.ok(
  wharf.cobalt.from > wharf.cols[3]! + 1 && wharf.cobalt.to < wharf.cols[4]!,
  'the wharf rest stands between two piers',
)
// Raft legs: each climbs two rows above the last reach, with a west dock two
// rows above its water, a far dock level with its deck, a lamp gantry at
// head height every so often, gulls overhead and Cobalt rests open until 4-c.
assert.deepEqual(
  def.raftLegs,
  legs.map(({ row, from, to, speed }) => ({ row, from, to, speed })),
)
assert.deepEqual(
  legs.map((leg) => leg.row),
  [LAMPLIGHT_RAFT.row - 2, LAMPLIGHT_RAFT.row - 4],
  'the river rises',
)
for (const leg of legs) {
  assert.equal(def.rows[leg.row - 2]![leg.from - 1], '#', 'west dock')
  assert.equal(def.rows[leg.row - 3]![leg.from - 1], '.', 'dock top')
  assert.equal(def.rows[leg.row]![leg.to + 1], '#', 'far dock')
  assert.equal(def.rows[leg.row - 1]![leg.to + 1], '.', 'level with the deck')
  for (let col = leg.from; col <= leg.to; col++)
    assert.equal(def.rows[leg.row]![col], 'w', 'the leg is open water')
  assert.ok(leg.to - leg.from >= 150, 'a long reach')
  for (const col of leg.spans) {
    assert.equal(def.rows[leg.row - 2]![col], 'B', 'gantry at head height')
    assert.equal(def.rows[leg.row - 2]![col + 1], 'B')
    assert.equal(def.rows[leg.row - 1]![col], '.', 'the raft slides under')
  }
  for (const col of leg.gulls) assert.equal(def.rows[leg.row - 8]![col], 'u')
}
assert.equal(def.rows[legs[0].row]![eddy.water[0] - 1], '#')
// The Lantern Terraces climb from the rookery dock and fall to the barrel
// dock, with white-water chutes between terraces.
const chutes = LAMPLIGHT_TERRACES.filter((step) => step.floor === null)
assert.equal(chutes.length, 3)
for (const chute of chutes)
  for (let col = chute.from; col <= chute.to; col++)
    assert.equal(def.rows[19]![col], 'w', 'chute water')
assert.equal(
  Math.min(
    ...LAMPLIGHT_TERRACES.flatMap((step) =>
      step.floor === null ? [] : [step.floor],
    ),
  ),
  9,
  'the terraces climb high',
)
assert.ok(
  LAMPLIGHT_TERRACES[LAMPLIGHT_TERRACES.length - 1]!.to <
    LAMPLIGHT_GURGLE_RAPIDS.barrel.col,
)

// Gurgle rapids: the barrel and a checkpoint on the dock, then three pools,
// each behind a weir four tiles above its surface (beyond a launch from the
// waterline alone), with a westward current through each. The Weir Stair
// climbs five more pools behind low (two-row) and tall (four-row) weirs.
const rapidsDef = LAMPLIGHT_GURGLE_RAPIDS
assert.deepEqual(def.gurgleBarrel, rapidsDef.barrel)
assert.ok(rapidsDef.barrel.col > legs[1].to + 1, 'barrel past the rafts')
assert.equal(def.rows[rapidsDef.barrel.row + 1]![rapidsDef.barrel.col], '#')
assert.equal(def.rows[rapidsDef.checkpoint.row]![rapidsDef.checkpoint.col], 'K')
assert.ok(rapidsDef.checkpoint.col > rapidsDef.barrel.col)
assert.ok(rapidsDef.checkpoint.col < rapidsDef.pools[0].from)
function checkClimb(
  climb: {
    pools: readonly { from: number; to: number; surface: number }[]
    weirs: readonly { from: number; to: number; floor: number }[]
    push: number
  },
  heights: number[],
) {
  climb.pools.forEach((pool, i) => {
    const weir = climb.weirs[i]!
    assert.equal(weir.from, pool.to + 1, 'a weir closes each pool')
    assert.equal(pool.surface - weir.floor, heights[i], 'weir height')
    if (i > 0) assert.equal(pool.surface, climb.weirs[i - 1]!.floor)
    for (let col = pool.from; col <= pool.to; col++) {
      assert.equal(def.rows[pool.surface - 1]![col], '.')
      for (let row = pool.surface; row < 23; row++)
        assert.equal(def.rows[row]![col], 'w', 'rapids water')
      assert.equal(def.rows[23]![col], '#', 'rapids bed')
    }
    for (let col = weir.from; col <= weir.to; col++)
      assert.equal(def.rows[weir.floor]![col], '#', 'weir crest')
    const river = def.currents!.find((current) => current.from === pool.from)
    assert.deepEqual(
      [river?.from, river?.to, river?.top, river?.push, river?.flip],
      [pool.from, pool.to, pool.surface - 1, climb.push, undefined],
    )
  })
  assert.ok(climb.push < 0, 'the rapids run west, against her')
}
checkClimb(rapidsDef, [4, 4, 4])
checkClimb(LAMPLIGHT_WEIR_STAIR, [2, 4, 2, 4, 4])
assert.ok(LAMPLIGHT_WEIR_STAIR.pools[0]!.from > rapidsDef.spillway[2].to)

// The Lamplight Flume: culverts with a roof three rows above the water (a
// mounted swimmer fits, a launch can't rise), low posts two rows up and tall
// ones four, and a switching current between each pair of posts: downstream
// with her, then upstream harder than Gurgle's stroke (3.2), on one clock.
const { surface, roof } = LAMPLIGHT_FLUME
assert.equal(roof, surface - 3)
assert.ok(LAMPLIGHT_FLUME.downstream > 0)
assert.ok(LAMPLIGHT_FLUME.upstream < -3.2, 'the sweep beats her stroke')
const segments = [...LAMPLIGHT_FLUME.turning, ...LAMPLIGHT_FLUME.slalom]
for (const segment of segments)
  for (let col = segment.from; col <= segment.to; col++) {
    if (segment.kind === 'post') {
      assert.equal(def.rows[segment.top]![col], '#', 'post top')
      assert.equal(def.rows[segment.top - 1]![col], '.')
      continue
    }
    assert.equal(def.rows[surface]![col], 'w', 'flume water')
    assert.ok('.o'.includes(def.rows[surface - 1]![col]!), 'room for her')
    assert.equal(def.rows[surface - 2]![col], '.')
    assert.equal(
      def.rows[roof]![col],
      segment.kind === 'culvert' ? '#' : '.',
      'culvert roof',
    )
  }
const slalomPosts = LAMPLIGHT_FLUME.slalom.filter((s) => s.kind === 'post')
const slalomCulverts = LAMPLIGHT_FLUME.slalom.filter(
  (s) => s.kind === 'culvert',
)
assert.ok(slalomCulverts.length >= 10, 'a long slalom')
assert.deepEqual(
  [...new Set(slalomPosts.map((post) => surface - post.top))].sort(),
  [2, 4],
  'low and tall posts alternate',
)
assert.equal(
  LAMPLIGHT_FLUME_CURRENTS.length,
  LAMPLIGHT_FLUME.turning.filter((s) => s.kind === 'post').length +
    1 +
    slalomPosts.length +
    1,
  'one switching current per stretch between posts',
)
for (const river of LAMPLIGHT_FLUME_CURRENTS) {
  assert.ok(def.currents!.includes(river))
  assert.equal(river.push, LAMPLIGHT_FLUME.downstream)
  assert.deepEqual(river.flip, {
    push: LAMPLIGHT_FLUME.upstream,
    every: LAMPLIGHT_FLUME.every,
    warn: LAMPLIGHT_FLUME.warn,
  })
}
// The falls: a chasm, open to the bottom of the stage, between the Turning
// Pool's bank and the slalom's entry pool.
const { falls, bank } = LAMPLIGHT_FLUME
assert.equal(falls.from, bank.to + 1)
assert.equal(LAMPLIGHT_FLUME.slalom[0]!.from, falls.to + 1)
for (let col = falls.from; col <= falls.to; col++)
  for (let row = 0; row < 24; row++)
    assert.equal(def.rows[row]![col], '.', 'the falls drop out of the stage')
assert.equal(def.rows[surface]![falls.to + 1], 'w', 'the entry pool lip')
assert.equal(def.rows[LAMPLIGHT_GOAL.goal.row]![LAMPLIGHT_GOAL.goal.col], 'G')
assert.equal(surface - LAMPLIGHT_GOAL.bank.floor, 4, 'a tall finish')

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

// Cobalt rests: 4-c switch blocks over the first reach, in the wharf's water
// and over each raft leg, authored as open air or water.
for (const rest of LAMPLIGHT_COBALT_RESTS) {
  assert.equal(rest.chapel, '4-c')
  assert.ok(rest.from > LAMPLIGHT_RAFT.from && rest.to < LAMPLIGHT_RAFT.to)
  for (let col = rest.from; col <= rest.to; col++)
    assert.equal(def.rows[rest.row]![col], '.', 'rests are open until 4-c')
}
for (const rest of LAMPLIGHT_UPPER_COBALT)
  for (let col = rest.from; col <= rest.to; col++)
    assert.ok('.w'.includes(def.rows[rest.row]![col]!), 'open until 4-c')
assert.deepEqual(
  def.switchBlocks,
  [...LAMPLIGHT_COBALT_RESTS, ...LAMPLIGHT_UPPER_COBALT].map((rest) => ({
    ...rest,
  })),
)

const options = (resume?: unknown, sounds?: [string, number][]) => {
  let tick = 0
  return {
    rng: () => 0.5,
    sound: {
      play(name: string) {
        sounds?.push([name, tick])
      },
    },
    demo: false,
    hiScore: 0,
    ...(resume ? { resume } : {}),
    clock: (t: number) => (tick = t),
  }
}
function hold(
  run: PlumberRun,
  held: ArcadeButton[],
  ticks = 1,
  pressed: ArcadeButton[] = [],
) {
  for (let i = 0; i < ticks; i++) {
    const input = emptyInput()
    for (const b of [...held, ...pressed]) input.held[b] = true
    if (i === 0) for (const b of pressed) input.pressed[b] = true
    run.update(input)
  }
}
function press(run: PlumberRun, b: ArcadeButton) {
  const input = emptyInput()
  input.pressed[b] = true
  run.update(input)
}

// A save that found 2-h's roof spout stands on the sky-1 node.
function enterFromNode(
  done: string[],
  gurgle = false,
  sounds?: [string, number][],
) {
  const settings = options(
    {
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
          ...(gurgle ? { gurgle: true } : {}),
        },
        null,
        null,
      ],
    },
    sounds,
  )
  const run = createSavePlumberPreview(settings)
  if (sounds) {
    // Stamp each sound with the course clock it played on.
    const update = run.update.bind(run)
    run.update = (input) => {
      settings.clock(run.tick + 1)
      update(input)
    }
  }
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
for (const rest of [...LAMPLIGHT_COBALT_RESTS, ...LAMPLIGHT_UPPER_COBALT])
  for (let col = rest.from; col <= rest.to; col++)
    assert.notEqual(run.solidAt(col, rest.row), SOLID_BLOCK, 'no rests yet')

// The clean expert main route, from the map node to the goal, real inputs.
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
assert.equal(run.deaths, deaths, 'a clean run')
assert.ok(route.rodeRaft, 'crossed the reaches aboard the rafts')
assert.equal(route.rafts, 3, 'rode all three rafts')
assert.equal(route.gantries, 8, 'hopped every lamp gantry')
assert.ok(route.sankPier, 'a pier settled under her')
assert.ok(route.hatched, 'Gurgle hatched from the dock barrel')
assert.ok(
  route.spoutHops >= rapidsDef.weirs.length + 3,
  'a spout hop per tall weir',
)
assert.equal(route.launches, rapidsDef.weirs.length + 5, 'a launch per weir')
assert.ok(route.swamTicks > 300, 'swam the rapids mounted')
const tallWalls = segments.filter((s) => s.kind === 'post' && s.top === 17)
assert.equal(
  route.flume.launches,
  segments.filter((s) => s.kind === 'post').length + 2,
  'launched over every flume post and both banks',
)
assert.equal(route.flume.spoutHops, tallWalls.length + 1, 'tall walls hopped')
assert.ok(
  route.flume.waits >= slalomCulverts.length,
  'waited out the sweep at each gate',
)
assert.equal(run.gurgle?.state, 'mounted', 'Gurgle carried her to the goal')
assert.ok(run.tokens > tokens, 'token trail collected')
const seconds = (run.tick - start) / 60
assert.ok(
  seconds >= 240 && seconds <= 300,
  `an expert clear of four to five minutes, not ${seconds.toFixed(1)}s`,
)
// No stretch between checkpoints runs much over a minute and a half.
const split = (name: string) =>
  route.splits.find((entry) => entry.name === name)!.seconds
const marks = [
  0,
  split('pier room'),
  split('wharf'),
  split('eddy room'),
  split('barrel dock'),
  split('slalom Test'),
  split('clear'),
]
for (let i = 1; i < marks.length; i++)
  assert.ok(marks[i]! - marks[i - 1]! < 90, 'checkpoints at sensible gaps')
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
    rafts: route.rafts,
    gantries: route.gantries,
    gullHops: route.gullHops,
    launches: route.launches + route.flume.launches,
    spoutHops: route.spoutHops + route.flume.spoutHops,
    slalomWaits: route.flume.waits,
    slurped: route.slurped,
  }),
)
console.log(
  'Lamplight Rapids (sky-1) splits (s from start):',
  route.splits.map((entry) => `${entry.name} ${entry.seconds}`).join(' | '),
)

// The rapids need Gurgle, the current pushes back and a launch alone falls
// short of the weir: on another file, she mounts at the barrel, rides out
// into the first pool and lets go of the stick; the current carries her west.
// Then she launches at the weir without the spout hop and drops back in.
const gauntlet = enterFromNode([...worldOne, ...worldTwo])
driveToTopDock(gauntlet)
assert.equal(gauntlet.mode, 'play')
const firstPool = rapidsDef.pools[0]
const firstWeir = rapidsDef.weirs[0]
const barrelX = rapidsDef.barrel.col * TILE + TILE / 2
for (let i = 0; i < 200 && Math.abs(gauntlet.hero.x - barrelX) > 2; i++)
  hold(gauntlet, [gauntlet.hero.x < barrelX ? 'right' : 'left'])
hold(gauntlet, [], 15)
hold(gauntlet, ['down'], 1, ['x'])
assert.equal(gauntlet.gurgle?.state, 'mounted')
assert.equal(gauntlet.rainBarrel?.hatched, true)
const midPool = ((firstPool.from + firstPool.to) / 2) * TILE
for (let i = 0; i < 300 && gauntlet.hero.x < midPool; i++)
  hold(gauntlet, ['right'])
const afloatAt = gauntlet.hero.x
hold(gauntlet, [], 30)
assert.equal(gauntlet.mode, 'play')
assert.ok(gauntlet.hero.x < afloatAt - TILE, 'the current carries her west')
const crest = firstWeir.floor * TILE
for (let i = 0; i < 300; i++) {
  if (gauntlet.hero.x > (firstPool.to - 0.5) * TILE) break
  hold(gauntlet, ['right'])
}
let peak = Infinity
hold(gauntlet, ['right', 'a'], 1, ['a'])
for (let i = 0; i < 90; i++) {
  hold(gauntlet, ['right', 'a'])
  peak = Math.min(peak, gauntlet.hero.y + HERO_TALL)
}
assert.ok(peak > crest, 'a launch alone falls short of the weir crest')
assert.ok(gauntlet.hero.x < firstWeir.from * TILE, 'back in the first pool')
assert.equal(gauntlet.mode, 'play', 'Gurgle keeps her afloat')

// Without Gurgle, the first pool is deadly.
const alone = enterFromNode([...worldOne, ...worldTwo])
driveToTopDock(alone)
for (let i = 0; i < 400 && alone.mode === 'play'; i++) hold(alone, ['right'])
assert.equal(alone.rainBarrel?.hatched, false)
assert.equal(alone.mode, 'dying', 'unmounted rapids still need a swimmer')

// A lamp gantry is not optional: riding the gantry leg's raft, she stays on
// the deck instead of hopping up, and the gantry sweeps her into the river.
const swept = enterFromNode([...worldOne, ...worldTwo])
const gantryX = legs[0].spans[0]! * TILE
driveLamplightMainRoute(swept, {
  until: () =>
    swept.riding === swept.raftRide?.raft &&
    swept.raftRide.raft.baseX === legs[0].from * TILE &&
    gantryX - swept.hero.x < 3 * TILE,
})
assert.ok(swept.raftRide!.launched, 'aboard the gantry leg raft')
for (let i = 0; i < 300 && swept.mode === 'play'; i++) hold(swept, [])
assert.equal(swept.mode, 'dying', 'the gantry knocks her off the deck')
assert.ok(swept.hero.x < gantryX, 'west of the gantry')

// The slalom Test, wrong timing and respawn: at the falls bank she waits for
// the current to turn upstream, then jumps into the entry pool anyway and
// paddles east. The sweep beats her stroke and carries her back over the
// lip; she falls out of the stage. She respawns at the bank checkpoint with
// Gurgle parked beside her, mounts him, and clears with real inputs.
const surfaceY = surface * TILE
const bodyY = surfaceY - HERO_TALL / 2
const fall = enterFromNode([...worldOne, ...worldTwo])
driveLamplightMainRoute(fall, {
  until: () =>
    fall.ground &&
    fall.hero.x > (falls.from - 1.6) * TILE &&
    fall.gurgle?.state === 'mounted',
})
assert.equal(fall.mode, 'play')
assert.ok(
  fall.checkpoints.some(
    (flag) =>
      flag.reached &&
      Math.abs(flag.x - (LAMPLIGHT_FLUME.checkpoint.col + 0.5) * TILE) < TILE,
  ),
  'the Test checkpoint is reached on the way in',
)
const entryX = (falls.to + 3) * TILE
for (
  let i = 0;
  i < 400 &&
  !(
    fall.seaCurrentAt(entryX, bodyY) < 0 &&
    fall.seaCurrentSwitchIn(entryX, bodyY) > LAMPLIGHT_FLUME.every - 10
  );
  i++
)
  hold(fall, [])
assert.ok(fall.seaCurrentAt(entryX, bodyY) < 0, 'the sweep has just turned')
const fallDeaths = fall.deaths
hold(fall, ['right', 'a'], 1, ['a'])
hold(fall, ['right', 'a'], 14)
let swamIn = false
for (let i = 0; i < 300 && fall.mode === 'play'; i++) {
  if (fall.hero.x > (falls.to + 1) * TILE && !fall.ground) swamIn = true
  hold(fall, ['right'])
}
assert.ok(swamIn, 'she made the entry pool')
assert.equal(fall.mode, 'dying', 'swept over the falls')
assert.ok(fall.hero.y > 24 * TILE, 'she fell out of the stage')
assert.ok(fall.hero.x < (falls.to + 1.5) * TILE, 'down the falls')
for (let i = 0; i < 200 && fall.mode !== 'play'; i++) fall.update(emptyInput())
assert.equal(fall.mode, 'play')
assert.equal(fall.deaths, fallDeaths + 1)
assert.ok(
  Math.abs(fall.hero.x - (LAMPLIGHT_FLUME.checkpoint.col + 0.5) * TILE) < TILE,
  'respawned at the Test checkpoint',
)
assert.equal(fall.gurgle?.state, 'parked', 'Gurgle waits at the checkpoint')
assert.ok(Math.abs(fall.gurgle!.x - fall.hero.x) < TILE)
driveLamplightMainRoute(fall)
assert.equal(fall.mode, 'clear', 'the Test cleared after the respawn')
assert.equal(fall.deaths, fallDeaths + 1, 'one death: the falls')
console.log(
  'Lamplight Rapids (sky-1) slalom falls death + checkpoint respawn clear:',
  JSON.stringify({ deaths: fall.deaths - fallDeaths }),
)

// Inside the slalom: the post's east face is the only shelter, a late start
// is pushed back, a launch under a culvert roof gains nothing, and the
// switch is telegraphed by sound and by amber arrows. Sounds are stamped with
// the course clock.
const sounds: [string, number][] = []
const weave = enterFromNode([...worldOne, ...worldTwo], false, sounds)
// The upper river's pier rooms push her: west on the wharf, east in the eddy.
function driftOnPier(room: { water: readonly number[] }) {
  driveLamplightMainRoute(weave, {
    until: () =>
      weave.riding?.kind === 'pier' &&
      weave.hero.x > (room.water[0]! + 2) * TILE &&
      weave.hero.x < room.water[1]! * TILE,
  })
  // Let her landing slide die away, then watch the current alone move her.
  hold(weave, [], 12)
  assert.equal(weave.riding?.kind, 'pier')
  const offset = weave.hero.x - weave.riding!.x
  hold(weave, [], 6)
  assert.equal(weave.riding?.kind, 'pier', 'still aboard')
  return weave.hero.x - weave.riding!.x - offset
}
assert.ok(driftOnPier(wharf) < -4, 'the wharf current pushes her west')
assert.ok(driftOnPier(eddy) > 4, 'the eddy pushes her east')
const firstPost = slalomPosts[0]!
const nextPost = slalomPosts[1]!
driveLamplightMainRoute(weave, {
  until: () =>
    weave.hero.x > (firstPost.to + 1.5) * TILE &&
    !weave.ground &&
    Math.abs(weave.hero.y + HERO_TALL - surfaceY) <= 3,
})
assert.equal(weave.mode, 'play')
const shelterX = (firstPost.to + 1) * TILE
const laneX = (firstPost.to + 3) * TILE
const waitFor = (test: () => boolean, limit = 400) => {
  for (let i = 0; i < limit && !test(); i++) hold(weave, [])
  assert.ok(test())
}
// Shelter: through a whole upstream phase she stays pressed to the post.
waitFor(
  () =>
    weave.seaCurrentAt(laneX, bodyY) < 0 &&
    weave.seaCurrentSwitchIn(laneX, bodyY) > LAMPLIGHT_FLUME.every - 5,
)
for (let i = 0; i < LAMPLIGHT_FLUME.every - 10; i++) {
  hold(weave, [])
  assert.ok(weave.hero.x >= shelterX + 8, 'the post shelters her')
}
// Wrong timing: she sets off late in the downstream phase and the sweep
// pushes her back to the post before she reaches the next one.
waitFor(
  () =>
    weave.seaCurrentAt(laneX, bodyY) > 0 &&
    weave.seaCurrentSwitchIn(laneX, bodyY) <= 30,
  LAMPLIGHT_FLUME.every * 2,
)
let furthest = weave.hero.x
for (let i = 0; i < 30 + 60; i++) {
  hold(weave, ['right'])
  furthest = Math.max(furthest, weave.hero.x)
}
assert.ok(furthest < nextPost.from * TILE - 4 * TILE, 'never reached the post')
assert.ok(furthest > (firstPost.to + 8) * TILE, 'she got into the culvert')
assert.ok(weave.hero.x < furthest - 3 * TILE, 'paddling, she loses ground')
// Letting go, the sweep carries her all the way back to the post.
for (let i = 0; i < 80; i++) hold(weave, [])
assert.ok(weave.hero.x < shelterX + TILE, 'pushed back to the post')
assert.equal(weave.mode, 'play')
// Wrong line: a launch under the culvert roof bonks and gains no height.
const culvert = slalomCulverts[1]!
waitFor(
  () =>
    weave.seaCurrentAt(laneX, bodyY) > 0 &&
    weave.seaCurrentSwitchIn(laneX, bodyY) > LAMPLIGHT_FLUME.every - 5,
  LAMPLIGHT_FLUME.every * 2,
)
for (let i = 0; i < 200 && weave.hero.x < (culvert.from + 4) * TILE; i++)
  hold(weave, ['right'])
let top = Infinity
hold(weave, ['right', 'a'], 1, ['a'])
for (let i = 0; i < 20; i++) {
  hold(weave, ['right', 'a'])
  top = Math.min(top, weave.hero.y)
}
assert.ok(top >= (roof + 1) * TILE, 'the culvert roof caps the launch')
assert.ok(
  Math.abs(weave.hero.y + HERO_TALL - surfaceY) <= 4,
  'back on the water at once',
)
// The telegraph: a hiss `warn` ticks before every switch while she is in the
// flume, and amber arrows on the water only in that window.
const every = LAMPLIGHT_FLUME.every
const hisses = sounds.filter(
  ([name, tick]) =>
    name === 'warn' && tick % every === every - LAMPLIGHT_FLUME.warn,
)
assert.ok(hisses.length >= 3, 'the switch hisses before it turns')
function paint(): Set<string> {
  const styles = new Set<string>()
  const g = new Proxy(
    {},
    {
      get(_target, key) {
        if (key === 'measureText') return () => ({ width: 10 })
        if (key === 'createLinearGradient' || key === 'createRadialGradient')
          return () => ({ addColorStop() {} })
        if (key === 'createPattern') return () => null
        return () => {}
      },
      set(_target, key, value) {
        if (key === 'fillStyle') styles.add(String(value))
        return true
      },
    },
  ) as unknown as CanvasRenderingContext2D
  weave.render(g)
  return styles
}
waitFor(() => weave.seaCurrentSwitchIn(laneX, bodyY) > every - 5, every * 2)
const calm = paint()
assert.ok(calm.has('#e8f8ff'), 'white arrows point the way it runs')
assert.ok(!calm.has('#ffc45c') && !calm.has('#ffe9b0'), 'no warning yet')
waitFor(
  () =>
    weave.seaCurrentSwitchIn(laneX, bodyY) <= LAMPLIGHT_FLUME.warn &&
    Math.floor(weave.seaCurrentSwitchIn(laneX, bodyY) / 8) % 2 === 0,
  every,
)
const warned = paint()
assert.ok(warned.has('#ffc45c'), 'amber arrows flash before the switch')
assert.ok(!warned.has('#e8f8ff'))
const weaveDeaths = weave.deaths
driveLamplightMainRoute(weave)
assert.equal(weave.mode, 'clear')
assert.equal(weave.deaths, weaveDeaths, 'pushed back, never swept away')
console.log(
  'Lamplight Rapids (sky-1) slalom shelter, push-back, culvert and telegraph:',
  JSON.stringify({
    furthestCol: Math.round(furthest / TILE),
    nextPostCol: nextPost.from,
    culvertTopRow: Math.floor(top / TILE),
    hisses: hisses.length,
  }),
)

// Second file: 4-c is cleared, so the Cobalt rests stand solid over the
// reaches and in the wharf. Real jumps take the summit Gear, X turns the
// Rapids Freeze tap on the west dock, she runs the frozen reach to the
// Pearl, the river thaws, and the course still clears to the goal with both
// kept on the file.
const cobalt = enterFromNode([...worldOne, ...worldTwo, '4-c'])
for (const rest of [...LAMPLIGHT_COBALT_RESTS, ...LAMPLIGHT_UPPER_COBALT])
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

// A file whose Gurgle travels with her rides him from the start. On this run
// a diving gull puddles him while the raft carries her off, and the puddle
// dries up behind her; the one-way raft can't go back, so the strayed Gurgle
// catches up at each new checkpoint and still carries her up the rapids and
// through the flume.
const traveler = enterFromNode([...worldOne, ...worldTwo], true)
assert.equal(traveler.gurgle?.state, 'mounted', 'he rides from the start')
assert.equal(traveler.rainBarrel?.hatched, true, 'the dock barrel stays empty')
const travel = driveLamplightMainRoute(traveler)
assert.equal(traveler.mode, 'clear')
assert.equal(traveler.deaths, 0)
assert.ok(travel.caughtUp, 'a strayed Gurgle waits at the dock checkpoint')
assert.ok(!travel.hatched)
assert.ok(travel.spoutHops >= rapidsDef.weirs.length)
assert.equal(traveler.gurgle?.state, 'mounted')
console.log(
  'Lamplight Rapids (sky-1) traveling Gurgle clear:',
  JSON.stringify({ caughtUp: travel.caughtUp, spoutHops: travel.spoutHops }),
)
