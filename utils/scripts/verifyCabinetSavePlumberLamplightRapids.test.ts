// Save the Plumber Upstream Sky sky-1 Lamplight Rapids (conductor
// save-the-plumber t-089): the course at map node sky-1, reached by 2-h's
// lantern-roof spout. The river climbs three cascade terraces, crosses 2-1's
// sinking-pier room against a westward current and rides a driftwood raft up
// the gull reach to the top dock, where Gurgle hatches from a rain barrel and
// carries her up three rising rapids pools against the current, launching
// and spout-hopping over each weir. Ledges above the summit hold its Golden
// Gear; its Wildwater, Rapids Freeze, ices the raft reach so she can run it on
// foot to the Pearl; and once 4-c is cleared, Cobalt rests stand over the
// reach. Every crossing is driven by real inputs from the map node; no
// teleport, fixture or clear injection.
import assert from 'node:assert/strict'
import {
  HERO_TALL,
  createSavePlumberPreview,
} from '../arcade/games/savePlumberPreview'
import {
  GEAR_COURSE_CODES,
  LAMPLIGHT_COBALT_RESTS,
  LAMPLIGHT_FREEZE,
  LAMPLIGHT_GEAR,
  LAMPLIGHT_GURGLE_RAPIDS,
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

// Gurgle rapids: the barrel and a checkpoint on the top dock, then three
// pools, each behind a weir four tiles above its surface (beyond a launch
// from the waterline alone), with a westward current through each, and the
// goal past the spillway.
const rapidsDef = LAMPLIGHT_GURGLE_RAPIDS
assert.deepEqual(def.gurgleBarrel, rapidsDef.barrel)
assert.ok(rapidsDef.barrel.col > LAMPLIGHT_RAFT.to + 1, 'barrel past the raft')
assert.equal(def.rows[rapidsDef.barrel.row + 1]![rapidsDef.barrel.col], '#')
assert.equal(def.rows[rapidsDef.checkpoint.row]![rapidsDef.checkpoint.col], 'K')
assert.ok(rapidsDef.checkpoint.col > rapidsDef.barrel.col)
assert.ok(rapidsDef.checkpoint.col < rapidsDef.pools[0].from)
rapidsDef.pools.forEach((pool, i) => {
  const weir = rapidsDef.weirs[i]!
  assert.equal(weir.from, pool.to + 1, 'a weir closes each pool')
  assert.equal(pool.surface - weir.floor, 4, 'each weir stands four tiles up')
  if (i > 0) assert.equal(pool.surface, rapidsDef.weirs[i - 1]!.floor)
  for (let col = pool.from; col <= pool.to; col++) {
    assert.equal(def.rows[pool.surface - 1]![col], '.')
    for (let row = pool.surface; row < 23; row++)
      assert.equal(def.rows[row]![col], 'w', 'rapids water')
    assert.equal(def.rows[23]![col], '#', 'rapids bed')
  }
  for (let col = weir.from; col <= weir.to; col++)
    assert.equal(def.rows[weir.floor]![col], '#', 'weir crest')
  const river = def.currents![i]!
  assert.deepEqual(
    [river.from, river.to, river.top, river.push],
    [pool.from, pool.to, pool.surface - 1, rapidsDef.push],
  )
})
assert.ok(rapidsDef.push < 0, 'the rapids run west, against her')
assert.equal(def.rows[rapidsDef.goal.row]![rapidsDef.goal.col], 'G')
assert.ok(rapidsDef.goal.col > rapidsDef.weirs[2].to)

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
function hold(
  run: ReturnType<typeof createSavePlumberPreview>,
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
function press(
  run: ReturnType<typeof createSavePlumberPreview>,
  b: ArcadeButton,
) {
  const input = emptyInput()
  input.pressed[b] = true
  run.update(input)
}

// A save that found 2-h's roof spout stands on the sky-1 node.
function enterFromNode(done: string[], gurgle = false) {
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
          ...(gurgle ? { gurgle: true } : {}),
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
assert.ok(route.hatched, 'Gurgle hatched from the dock barrel')
assert.ok(route.spoutHops >= rapidsDef.weirs.length, 'a spout hop per weir')
assert.ok(route.swamTicks > 60, 'swam the rapids mounted')
assert.equal(run.gurgle?.state, 'mounted', 'Gurgle carried her to the goal')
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
    launches: route.launches,
    spoutHops: route.spoutHops,
    slurped: route.slurped,
  }),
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

// A file whose Gurgle travels with her rides him from the start. On this run
// a diving gull puddles him while the raft carries her off, and the puddle
// dries up behind her; the one-way raft can't go back, so the strayed Gurgle
// catches up at the dock checkpoint and still carries her up the rapids.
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
