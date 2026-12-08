// Save the Plumber 3-4 Hanging Conservatory (conductor save-the-plumber
// t-046; GEN2-WORLDS 3-castle, the map's 3-castle node; not 3-4 Windfall
// Ridge): World 3's finale. Past the Gen-1 orchard spine a glasshouse climb
// of swinging planters runs through the fern wing, the palm house mid (its
// checkpoint, and the Golden Gear on its roof lantern), the orchid gallery,
// the potting terraces, the trellis tower, the mist house, the vine gallery,
// the irrigation sluice (springfruit on a scale plate), the palm spire and
// the misting benches to the gate. Greenhouse Spin turns the square glass
// room a quarter so its planters hang as a stair. The Overripe Baron wobbles
// and drips before every belly-slam; in phase two his seeds sprout leaf
// platforms over a juice flood; in phase three he goes soft and she bounces
// off him to his stem. Every beat is driven by real input from the map node:
// button frames into run.update only, no teleport, fixture or clear.
import assert from 'node:assert/strict'
import {
  BARON_ARENA,
  CAMPAIGN,
  CONSERVATORY_GREENHOUSE,
  CONSERVATORY_PALM_HOUSE,
  CONSERVATORY_SLUICE,
  CONSERVATORY_WINGS_LENGTH,
  CONSERVATORY_WINGS_START,
  HANGING_CONSERVATORY,
  SOLID_EMPTY,
  SOLID_LEDGE,
  SOLID_SLUICE,
  TILE,
  WILDWATER_COURSE_CODES,
  conservatoryCol,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  nodeReachable,
  startId,
  stageNode,
  stepFrom,
} from '../arcade/games/savePlumberOverworld'
import {
  BARON_SPROUT_TICKS,
  GREENHOUSE_TURN_TICKS,
  HERO_TALL,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import {
  baronController,
  driveConservatoryMainRoute,
  driveGreenhouseSpin,
  driveRoofLanternGear,
  driveUntil,
  frame,
} from './savePlumberConservatoryRoute'

const def = HANGING_CONSERVATORY
const index = CAMPAIGN.findIndex((course) => course.code === '3-4')
const stage = parseStage(def)
const palm = CONSERVATORY_PALM_HOUSE
const room = CONSERVATORY_GREENHOUSE
const arena = BARON_ARENA
const feet = (run: PlumberRun) => run.hero.y + HERO_TALL
const col = (run: PlumberRun) => Math.floor(run.hero.x / TILE)
/** Standing on the palm house floor with its checkpoint reached. */
const atPalmCheckpoint = (run: PlumberRun) =>
  run.ground &&
  feet(run) === palm.floor * TILE &&
  run.checkpoints.some(
    (c) => c.reached && Math.floor(c.x / TILE) === palm.checkpoint.col,
  )

// The castle course: the Gen-1 spine with the glasshouse wings let in.
assert.equal(CAMPAIGN[index], def)
assert.equal(def.name, 'Hanging Conservatory')
assert.equal(stageNode('3-4')?.id, '3-castle', 'the 3-castle node plays it')
assert.equal(stage.cols, 430 + CONSERVATORY_WINGS_LENGTH)
assert.equal(stage.gate, arena.gate)
assert.equal(arena.gate, conservatoryCol(398))
assert.equal(conservatoryCol(CONSERVATORY_WINGS_START - 1), 299)
const spawns = (kind: string) => stage.spawns.filter((s) => s.kind === kind)
assert.equal(spawns('boss').length, 1, 'the Overripe Baron')
assert.deepEqual(
  spawns('gear').map(({ col, row }) => ({ col, row })),
  [palm.gear],
  'one Golden Gear, on the roof lantern',
)
assert.ok(
  spawns('checkpoint').some(
    (s) => s.col === palm.checkpoint.col && s.row === palm.checkpoint.row,
  ),
  'the palm house mid has its checkpoint',
)
assert.ok(
  spawns('checkpoint').some((s) => s.col === arena.checkpoint),
  'a checkpoint before the Baron',
)
assert.ok(spawns('checkpoint').length >= 5)
assert.equal(def.roofLanternGear, true)
assert.ok(def.planters!.length >= 100, 'a climb of swinging planters')
// The Gear sits on the lantern cap, seven rows over the palm roof.
for (let row = palm.lantern.top; row <= palm.lantern.bottom; row++)
  assert.equal(def.rows[row]![palm.lantern.from], 'B')
assert.equal(def.rows[palm.roof]![palm.lantern.from], 'B')
assert.equal(def.rows[palm.roof - 1]![palm.lantern.from], '.', 'walk under')
// The sluice wall closes the watering walk from the roof to the floor.
const sluice = CONSERVATORY_SLUICE
for (let row = 0; row <= sluice.gate.bottom; row++)
  assert.notEqual(def.rows[row]![sluice.gate.col], '.', `sluice row ${row}`)
assert.equal(def.rows[sluice.plate.row]![sluice.plate.col], '_')
assert.equal(def.rows[sluice.fruit.row]![sluice.fruit.col], 'x')
// Greenhouse Spin is the Wildwater, with a real quarter turn.
assert.equal(def.wildwater?.name, 'Greenhouse Spin')
assert.ok(WILDWATER_COURSE_CODES.includes('3-4'))
assert.deepEqual(def.wildwater?.spin, room.spin)

const options = (resume?: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  ...(resume ? { resume } : {}),
})
const worldOne = ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
const worldTwo = ['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle']
const worldThree = ['3-1', '3-2', '3-h', '3-3', '3-f', '3-4']
const directions = ['up', 'down', 'left', 'right'] as const
const seeded = (node: string) => ({
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 3,
      stage: index,
      node,
      done: [...worldOne, ...worldTwo, ...worldThree],
      score: 30000,
      lives: 5,
      tokens: 0,
    },
    null,
    null,
  ],
})
function tap(run: PlumberRun, button: ArcadeButton) {
  const input = emptyInput()
  input.pressed[button] = true
  run.update(input)
}
function settle(run: PlumberRun) {
  for (let i = 0; i < 240 && (run.mapWalk || run.mapRevealTimer); i++)
    run.update(emptyInput())
}
function resumeAdventure(save: unknown) {
  const run = new PlumberRun(options(save))
  tap(run, 'start')
  tap(run, 'a')
  assert.equal(run.mode, 'map')
  return run
}
function walkMap(run: PlumberRun, destination: string) {
  const direction = directions.find(
    (dir) => stepFrom(run.mapNodeId, dir, run.progress)?.to.id === destination,
  )
  assert.ok(direction, run.mapNodeId + ' -> ' + destination)
  tap(run, direction)
  settle(run)
  assert.equal(run.mapNodeId, destination)
}
/** From the 3-4 Windfall node, walk to 3-castle and enter the course. */
function enterFromMap() {
  const run = resumeAdventure(seeded('3-4'))
  assert.equal(run.mapNodeId, '3-4')
  assert.ok(!run.done.has('3-castle'))
  assert.ok(!nodeReachable(startId(4), run.progress), 'World 4 still locked')
  walkMap(run, '3-castle')
  tap(run, 'a')
  tap(run, 'a')
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, '3-4')
  assert.equal(run.autopilot, false)
  assert.equal(run.demo, false)
  assert.equal(col(run), stage.start.col)
  return run
}

// 1. The expert real-input clear from the map node, boss and world clear
// included.
{
  const run = enterFromMap()
  const start = run.tick
  const deaths = run.deaths
  const result = driveConservatoryMainRoute(run)
  const seconds = (run.tick - start) / 60
  const { baron, sluice } = result
  console.log(
    'Hanging Conservatory expert real-input clear',
    JSON.stringify({
      seconds: Number(seconds.toFixed(1)),
      deaths: run.deaths - deaths,
      planterJumps: result.planters.jumps,
      plantersRidden: result.planters.rides.size,
      sluice,
      baron: { ...baron, phases: [...baron.phases] },
      tells: run.baronTells,
    }),
  )
  assert.equal(run.mode, 'clear', 'cleared at col ' + col(run))
  assert.equal(run.boss?.hp, 0)
  assert.ok(seconds >= 220 && seconds <= 260, `about four minutes: ${seconds}`)
  assert.equal(run.deaths, deaths, 'a clean, deathless expert route')
  assert.ok(run.checkpoints.every((checkpoint) => checkpoint.reached))
  assert.ok(sluice.lifted && sluice.setOnPlate && sluice.opened)
  // The tell: he wobbles and drips for the full tell before every slam.
  assert.ok(run.baronTells.length >= 3, 'a tell before each slam')
  for (const ticks of run.baronTells) assert.ok(ticks >= 60, `tell ${ticks}`)
  assert.deepEqual([...baron.phases], [1, 2, 3, 4])
  // Phase two: up a sprout through the whole juice flood, then onto him.
  assert.ok(baron.juiceTicks > 0, 'the slam floods the floor')
  assert.equal(baron.juiceOnFloor, 0)
  assert.ok(baron.juiceOnLeaf > 0, 'she rides out the juice on a leaf')
  assert.equal(baron.leafStomps, 1, 'stepped off the leaf onto his head')
  // Phase three: bounced off him and plucked the stem.
  assert.ok(baron.bounces >= 1)
  assert.ok(baron.bounceApex < (arena.stem.row + 1) * TILE)
  assert.ok(baron.plucked)
  // The world clear: victory scene, then the map, World 4 open.
  const modes = new Set<string>()
  for (let i = 0; i < 1500 && String(run.mode) !== 'map'; i++) {
    run.update(emptyInput())
    modes.add(run.mode)
  }
  assert.ok(modes.has('victory'), 'the world-clear scene plays')
  assert.equal(run.mode, 'map')
  settle(run)
  assert.ok(run.done.has('3-castle'))
  assert.equal(run.mapNodeId, '3-castle')
  assert.ok(nodeReachable(startId(4), run.progress))
  const saved = readPlumberFile(run.save)
  assert.ok(saved.slots[saved.active]?.done?.includes('3-castle'))
  const reloaded = resumeAdventure(JSON.parse(JSON.stringify(saved)))
  assert.deepEqual(reloaded.progress, run.progress)
  assert.equal(reloaded.mapNodeId, '3-castle')
  walkMap(reloaded, startId(4))
  const final = resumeAdventure(JSON.parse(JSON.stringify(reloaded.save)))
  assert.equal(final.mapNodeId, startId(4), 'the warp to World 4 is saved')
  console.log('Hanging Conservatory: Baron, world clear and warp OK')
}

// 2. Greenhouse Spin from the course start: the tap turns the room a full
// quarter and the planters hang as a stair she climbs to the Pearl.
{
  const run = enterFromMap()
  const wildBefore = run.wildwaterActive
  const spin = driveGreenhouseSpin(run)
  assert.equal(wildBefore, false)
  assert.ok(spin.swungBefore, 'the planters swing before the tap')
  assert.equal(spin.turnFrames, GREENHOUSE_TURN_TICKS, 'the turn plays out')
  assert.deepEqual(
    spin.stairs,
    room.stairs.map(({ col, row }) => ({ x: col, y: row })),
    'a quarter turn hangs the planters as a stair',
  )
  assert.equal(spin.ridden.size, 3, 'she stands on each stair planter')
  assert.equal(spin.shelfFeet, room.shelf.row * TILE, 'up on the trellis shelf')
  assert.ok(spin.pearl)
  assert.equal(spin.returnTurnFrames, GREENHOUSE_TURN_TICKS, 'turns back')
  assert.equal(run.greenhouseTurned, false)
  assert.equal(run.wildwaterActive, false)
  assert.ok(spin.out, 'back out of the pipe')
  assert.equal(run.deaths, 0)
  const saved = readPlumberFile(run.save)
  assert.ok(saved.slots[saved.active]?.pearls?.includes('3-4'))
  console.log('Hanging Conservatory Greenhouse Spin: OK')
}

// 3. The roof-lantern Gear: out of plain reach, taken by a springfruit bounce.
{
  const run = enterFromMap()
  assert.ok(
    driveUntil(run, () => atPalmCheckpoint(run)),
    'the palm house mid',
  )
  const gear = driveRoofLanternGear(run)
  console.log('Hanging Conservatory roof-lantern Gear', JSON.stringify(gear))
  assert.ok(gear.climbed, 'up the roof ladder')
  const gearCellBottom = (palm.gear.row + 1) * TILE
  assert.ok(
    gear.plainApexFeet - HERO_TALL > gearCellBottom + 12,
    'a plain jump from the roof falls short of the Gear',
  )
  assert.ok(gear.lifted && gear.setDown, 'fetched the springfruit')
  assert.ok(gear.sprung, 'bounced on the springfruit')
  assert.ok(gear.gear, 'took the Golden Gear')
  assert.equal(run.deaths, 0)
  const saved = readPlumberFile(run.save)
  assert.ok(saved.slots[saved.active]?.gears?.includes('3-4'))
  console.log('Hanging Conservatory roof-lantern Gear: OK')
}

// 4. Respawn replays: a fall into the palm bed respawns at the palm house
// checkpoint; a loss to the Baron respawns at the gate checkpoint with the
// fight reset; and the replay goes on to beat him.
{
  const run = enterFromMap()
  assert.ok(driveUntil(run, () => atPalmCheckpoint(run)))
  // Walk off the floor into the sunken bed.
  const lives = run.lives
  for (let i = 0; i < 400 && run.mode === 'play'; i++) frame(run, ['right'])
  assert.equal(run.mode, 'dying', 'the bed is a fall')
  for (let i = 0; i < 400 && String(run.mode) !== 'play'; i++) frame(run)
  assert.equal(run.lives, lives - 1)
  assert.equal(col(run), palm.checkpoint.col, 'back at the palm checkpoint')
  assert.equal(run.wildwaterActive, false)
  // On to the Baron and stand idle on his floor until his slams win.
  assert.ok(driveUntil(run, () => run.locked && !!run.boss))
  const deaths = run.deaths
  for (let i = 0; i < 60 * 60 && String(run.mode) === 'play'; i++) frame(run)
  assert.equal(run.mode, 'dying', 'his slams and waves are a real threat')
  for (let i = 0; i < 400 && String(run.mode) !== 'play'; i++) frame(run)
  assert.equal(run.deaths, deaths + 1)
  assert.equal(col(run), arena.checkpoint, 'respawned at the gate checkpoint')
  assert.equal(run.boss?.hp, 3, 'the fight resets')
  assert.equal(run.locked, false)
  assert.ok(run.baronSprouts.every((grown) => grown === 0))
  for (const spot of arena.sprouts.keys())
    for (const leaf of run.baronLeaves(spot))
      assert.equal(run.solidAt(leaf.col, leaf.row), SOLID_EMPTY)
  // Into the arena again and win: phase two's leaves grow on the replay.
  const baron = baronController(run)
  let leaves = false
  for (let i = 0; i < 60 * 240 && String(run.mode) === 'play'; i++) {
    if (!baron()) frame(run, ['right'])
    leaves ||= run.baronSprouts.some((grown) => grown > BARON_SPROUT_TICKS)
    if (leaves && run.baronPhase === 2) {
      const [leaf] = run.baronLeaves(0)
      assert.equal(run.solidAt(leaf!.col, leaf!.row), SOLID_LEDGE)
    }
  }
  assert.ok(leaves, 'the seeds sprout leaf platforms')
  assert.equal(run.mode, 'clear', 'the replay beats the Baron')
  assert.ok(baron.stats.plucked)
  console.log('Hanging Conservatory respawn replays: OK')
}

// 5. The sluice stays shut without weight: light feet open nothing.
{
  const run = new PlumberRun(options(), { customLevel: def })
  run.mode = 'play'
  frame(run)
  assert.equal(run.sluiceOpen, false)
  assert.equal(
    run.solidAt(sluice.gate.col, sluice.gate.bottom),
    SOLID_SLUICE,
    'the gate is shut',
  )
}

console.log(
  'Save the Plumber 3-4 Hanging Conservatory: map entry, planter climb, palm house mid, roof-lantern Gear, Greenhouse Spin, sluice, Overripe Baron, world clear and respawns verified',
)
