// Save the Plumber Gen-2 world maps and save slots (conductor save-the-plumber
// t-002, t-011, t-024; projects/kr-arcade/GEN2-STANDARD.md sections 1 and 3):
// the GEN2-WORLDS.md graph as walkable painted maps whose paths open as nodes
// are cleared, nodes not built yet that never block the road, three save
// slots keyed by node, and every older save carried forward.
import assert from 'node:assert/strict'
import { walkRustboltApproach } from './walkSavePlumberRustboltApproach'
import { driveWorldOneCourse } from './reportSavePlumberWorldOneTiming'
import { walkDripGalleries } from './walkSavePlumberDripGalleries'
import { walkSluiceApproach } from './walkSavePlumberSluiceApproach'
import { existsSync } from 'node:fs'
import { UPSTREAM_SKY_DELIVERY_ART } from '../arcade/games/savePlumberArtDelivery'
import { PlumberCloud } from '../../stores/helpers/plumberCloud'
import { emptyInput, type ArcadeButton, type InputFrame } from '../arcade/types'
import {
  createSavePlumberPreview,
  HERO_TALL,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import {
  CAMPAIGN,
  CHAPEL_COURSES,
  GEAR_COURSE_CODES,
  DRIP_PARLOUR,
  LIGHTHOUSE_HUSH,
  LIGHTHOUSE_GALLERIES,
  RUSTBOLT_KEEP,
  PRESSROOM_KEEP,
  BARNACLE_BULWARK,
  SLUICEGATE_STEPS,
  SLUICE_APPROACH_END,
  SLUICE_ESCAPE_GATES,
  SLUICE_ESCAPE_STEPS,
  optionalCourse,
  optionalCourseAtNode,
  HUSH_DOOR_OFFSETS,
  HUSH_FLOOR_ROW,
  hushDestination,
  hushDoorOffset,
  hushRoomWidth,
  parseStage,
  SOLID_BLOCK,
  SOLID_GATE,
  SOLID_LEDGE,
  SOLID_LOCK,
  SOLID_LADDER,
  SOLID_WATER,
  TILE,
  VERDIGRIS_CHAPEL,
  WILDWATER_COURSE_CODES,
} from '../arcade/games/savePlumberLevels'
import { MAP_CLIP_WORLDS } from '../arcade/games/savePlumberMapClips'
import {
  OVERWORLD,
  SECRET_EXITS_READY,
  SKY_WORLD,
  WORLD_COUNT,
  completionPercent,
  mapNode,
  newlyOpened,
  nodeBuilt,
  nodeReachable,
  openPaths,
  stageNode,
  startId,
  stepFrom,
  worldCompletion,
} from '../arcade/games/savePlumberOverworld'
import {
  archivePlumberRun,
  PLUMBER_RUN_HISTORY_LIMIT,
  readPlumberFile,
  readPlumberSave,
  validPlumberCloudSave,
  reconcilePlumberSaves,
} from '../arcade/games/savePlumberSave'

// --- The graph (conductor validate_gen2_worlds.py, ported) ----------------------
assert.equal(WORLD_COUNT, 8)
assert.equal(SKY_WORLD, 9, 'the Upstream Sky is the special ninth map')
const nodes = OVERWORLD.flatMap((w) => w.nodes)
assert.equal(new Set(nodes.map((n) => n.id)).size, nodes.length, 'ids unique')
for (const node of nodes) {
  assert.match(node.id, /^[a-z0-9-]+$/)
  assert.ok(node.x >= 20 && node.x <= 460, `${node.id} sits on screen`)
  assert.ok(node.y >= 40 && node.y <= 230, `${node.id} clears the bars`)
}
for (const path of OVERWORLD.flatMap((w) => w.paths)) {
  assert.ok(mapNode(path.from) && mapNode(path.to), `${path.from}->${path.to}`)
  if (path.unlock) assert.ok(mapNode(path.unlock.node), path.unlock.node)
}
for (const def of CAMPAIGN)
  assert.equal(stageNode(def.code)?.stage, def.code, `${def.code} has a node`)
assert.equal(
  nodes.filter((n) => n.stage).length,
  CAMPAIGN.length,
  'each Gen-1 stage is played from exactly one node',
)
for (const world of MAP_CLIP_WORLDS)
  assert.ok(
    existsSync(`public/save-the-plumber/maps/world-${world}.mp4`) &&
      existsSync(`public/save-the-plumber/maps/world-${world}.webm`),
    `world ${world}'s motion loop ships`,
  )
for (const map of OVERWORLD)
  assert.equal(
    map.clip !== null,
    MAP_CLIP_WORLDS.includes(map.world),
    `world ${map.world} plays a motion loop only once one has shipped`,
  )
for (const map of OVERWORLD) {
  if (map.special) continue
  assert.equal(map.nodes.filter((n) => n.kind === 'castle').length, 1)
  assert.ok(map.plate, `world ${map.world} has a painted plate`)
  assert.ok(existsSync(`public${map.plate}`), `${map.plate} ships`)
}
// The Upstream Sky paints its curated keeper (media-hosted, loaded-image fallback).
const skyMap = OVERWORLD.find((w) => w.special)!
assert.equal(skyMap.world, SKY_WORLD)
assert.equal(skyMap.plate, UPSTREAM_SKY_DELIVERY_ART.upstreamSky.path)
assert.equal(skyMap.clip, null)
// With every node cleared by both exits, everything is reachable.
const all = { done: nodes.map((n) => n.id), secrets: nodes.map((n) => n.id) }
for (const node of nodes) assert.ok(nodeReachable(node.id, all), node.id)
// With normal exits alone, every castle and the last one are still reachable.
const normal = {
  done: nodes.filter((n) => n.world !== SKY_WORLD).map((n) => n.id),
}
for (const map of OVERWORLD.filter((w) => !w.special)) {
  const castle = map.nodes.find((n) => n.kind === 'castle')!
  assert.ok(nodeReachable(castle.id, normal), `${castle.id} needs no secret`)
}
assert.ok(
  OVERWORLD.find((w) => w.world === SKY_WORLD)!.nodes.every(
    (n) => !nodeReachable(n.id, normal),
  ),
  'the Upstream Sky is reached only through secret exits',
)

// --- Walking the first world -----------------------------------------------------
const fresh = { done: [] as string[] }
assert.ok(nodeReachable(startId(1), fresh))
assert.ok(nodeReachable('1-1', fresh), 'the first course is open')
assert.ok(!nodeReachable('1-2', fresh), '1-2 waits for 1-1')
assert.equal(stepFrom(startId(1), 'right', fresh)?.to.id, '1-1')
assert.equal(stepFrom('1-1', 'left', fresh)?.to.id, startId(1), 'both ways')

const afterOne = { done: ['1-1'] }
assert.deepEqual(
  newlyOpened(fresh, afterOne).map((p) => p.to),
  ['1-2'],
  'clearing 1-1 opens exactly the path to 1-2',
)
// The Drip Parlour is now playable. Its ordinary exit opens the main road,
// and its alternate exit opens the bonus cottage.
const h = mapNode('1-h')!
assert.equal(h.kind, 'house')
assert.equal(nodeBuilt(h), true)
const afterTwo = { done: ['1-1', '1-2'] }
assert.ok(nodeReachable('1-h', afterTwo))
assert.ok(!nodeReachable('1-3', afterTwo), 'the playable house must be cleared')
assert.ok(
  !nodeReachable('1-b', afterTwo),
  'the cottage waits for the house secret exit',
)

// Completion counts only what can be played today.
const w1 = worldCompletion(1, { done: ['1-1', '1-2'], gears: ['1-1'] })
assert.deepEqual(
  [w1.stages, w1.stagesDone, w1.gears, w1.gearsFound, w1.secrets],
  [8, 2, 7, 1, 2],
)
assert.equal(completionPercent(fresh), 0)
const everything = CAMPAIGN.map((s) => s.code)
assert.equal(
  completionPercent({
    done: [
      ...everything.map((c) => stageNode(c)!.id),
      ...CHAPEL_COURSES.map((c) => c.code),
      DRIP_PARLOUR.code,
      LIGHTHOUSE_HUSH.code,
      '3-h',
      RUSTBOLT_KEEP.code,
      PRESSROOM_KEEP.code,
      BARNACLE_BULWARK.code,
      '1-4',
      '2-2',
      '3-4',
    ],
    gears: [...GEAR_COURSE_CODES],
    secrets: [...SECRET_EXITS_READY],
  }),
  100,
)
assert.ok(openPaths(fresh).length > 0)

// --- Save files --------------------------------------------------------------
// A version-1 save lands in file 1, everything before its stage cleared, by node.
const v1 = {
  v: 1,
  heroine: 7,
  stage: 5,
  score: 4200,
  lives: 2,
  tokens: 5,
  gears: ['1-1', 'nope'],
}
const migrated = readPlumberFile(v1)
assert.equal(migrated.v, 3)
assert.deepEqual(migrated.slots[0]!.done, [
  '1-1',
  '1-2',
  '1-3',
  '1-castle',
  '2-1',
])
assert.equal(
  migrated.slots[0]!.node,
  '2-3',
  'Gen-1 stage 2-2 is node 2-3: she stands where she left off',
)
assert.deepEqual(migrated.slots[0]!.gears, ['1-1'])
assert.equal(readPlumberSave(v1)!.stage, 5, 'the front page still reads it')
// A version-2 file (Gen-1 codes on the map) moves through each node's stage.
const v2 = readPlumberFile({
  v: 2,
  active: 1,
  endlessBest: 40,
  slots: [
    null,
    {
      heroine: 2,
      stage: 4,
      node: '2-2',
      done: ['1-1', '1-2', '1-3', '1-4'],
      score: 10,
      lives: 3,
      tokens: 0,
      gears: ['1-4'],
    },
    null,
  ],
})
assert.equal(v2.active, 1)
assert.equal(v2.endlessBest, 40)
assert.deepEqual(v2.slots[1]!.done, ['1-1', '1-2', '1-3', '1-castle'])
assert.equal(v2.slots[1]!.node, '2-3')
assert.deepEqual(v2.slots[1]!.gears, ['1-4'], 'gears stay stage codes')
assert.deepEqual(
  readPlumberFile({ v: 3, active: 9, slots: 'x', endlessBest: -1 }),
  {
    v: 3,
    active: 0,
    slots: [null, null, null],
    endlessBest: 0,
    album: { done: [], secrets: [], gears: [], heroines: [], endings: [] },
  },
  'junk reads as an empty file',
)

// Cloud storage accepts the same canonical file as the cabinet, never junk
// that would silently normalize into an empty adventure.
const cloud = readPlumberFile(v2)
assert.ok(validPlumberCloudSave(cloud))
assert.ok(validPlumberCloudSave(readPlumberFile(null)))
assert.ok(
  validPlumberCloudSave({
    album: cloud.album,
    endlessBest: cloud.endlessBest,
    slots: cloud.slots,
    active: cloud.active,
    v: cloud.v,
  }),
  'JSON property order is not part of the save format',
)
assert.ok(!validPlumberCloudSave(v1), 'migrate before writing to cloud')
assert.ok(!validPlumberCloudSave({ ...cloud, active: 3 }))
assert.ok(!validPlumberCloudSave({ ...cloud, slots: [null] }))
assert.ok(!validPlumberCloudSave({ ...cloud, userId: 10 }))
assert.ok(!validPlumberCloudSave({ ...cloud, endlessBest: -1 }))
assert.ok(
  !validPlumberCloudSave({
    ...cloud,
    album: { ...cloud.album, done: ['nonexistent-node'] },
  }),
)
assert.ok(
  !validPlumberCloudSave({
    ...cloud,
    slots: [null, { ...cloud.slots[1], lives: 0 }, null],
  }),
)
assert.ok(
  !validPlumberCloudSave({
    ...cloud,
    slots: [null, { ...cloud.slots[1], power: 'unknown-power' }, null],
  }),
)
assert.ok(
  !validPlumberCloudSave({
    ...cloud,
    album: { ...cloud.album, gears: Array(9000).fill('1-1') },
  }),
)
const erasedSlot = readPlumberFile({
  ...cloud,
  slots: [null, null, null],
})
assert.ok(validPlumberCloudSave(erasedSlot))
assert.deepEqual(erasedSlot.album, cloud.album, 'album survives slot erasure')

const otherDevice = readPlumberFile({
  ...cloud,
  slots: [migrated.slots[0], cloud.slots[1], null],
  endlessBest: 85,
})
const independent = reconcilePlumberSaves(erasedSlot, otherDevice, cloud)
assert.equal(independent.status, 'merged')
if (independent.status === 'merged') {
  assert.deepEqual(independent.save.slots, [migrated.slots[0], null, null])
  assert.equal(independent.save.endlessBest, 85)
  assert.ok(independent.save.album.gears.includes('1-1'))
  assert.ok(independent.save.album.gears.includes('1-4'))
  assert.ok(validPlumberCloudSave(independent.save))
}
const progressed = readPlumberFile({
  ...cloud,
  slots: [null, { ...cloud.slots[1], score: 500 }, null],
})
assert.deepEqual(reconcilePlumberSaves(erasedSlot, progressed, cloud), {
  status: 'conflict',
  slots: [1],
})
assert.deepEqual(reconcilePlumberSaves(cloud, progressed, null), {
  status: 'conflict',
  slots: [1],
})
const firstSync = reconcilePlumberSaves(migrated, cloud, null)
assert.equal(firstSync.status, 'merged')
if (firstSync.status === 'merged') {
  assert.deepEqual(firstSync.save.slots, [
    migrated.slots[0],
    cloud.slots[1],
    null,
  ])
  assert.ok(validPlumberCloudSave(firstSync.save))
}
const sameReset = reconcilePlumberSaves(erasedSlot, erasedSlot, cloud)
assert.equal(sameReset.status, 'merged')
if (sameReset.status === 'merged') assert.deepEqual(sameReset.save, erasedSlot)
const remoteOnly = reconcilePlumberSaves(cloud, progressed, cloud)
assert.equal(remoteOnly.status, 'merged')
if (remoteOnly.status === 'merged')
  assert.deepEqual(remoteOnly.save, progressed)

const memoryId = (n: number) =>
  '00000000-0000-4000-8000-' + n.toString(16).padStart(12, '0')
const memorySlot = cloud.slots[1]!
const recorded = archivePlumberRun(
  cloud.album,
  memorySlot,
  'game-over',
  memoryId(1),
  100,
)
const archived = readPlumberFile({
  ...cloud,
  slots: [null, null, null],
  album: recorded,
})
assert.equal(archived.album.runs?.length, 1)
assert.equal(archived.album.runs?.[0]?.score, memorySlot.score)
assert.ok(validPlumberCloudSave(archived))
assert.deepEqual(
  archivePlumberRun(recorded, memorySlot, 'game-over', memoryId(1), 100),
  recorded,
)
const remoteHistory = readPlumberFile({
  ...archived,
  album: archivePlumberRun(
    cloud.album,
    memorySlot,
    'rivers-run-home',
    memoryId(2),
    200,
  ),
})
const combinedHistory = reconcilePlumberSaves(archived, remoteHistory, null)
assert.equal(combinedHistory.status, 'merged')
if (combinedHistory.status === 'merged') {
  assert.deepEqual(
    combinedHistory.save.album.runs?.map((memory) => memory.id),
    [memoryId(2), memoryId(1)],
  )
  assert.ok(validPlumberCloudSave(combinedHistory.save))
}
let fullHistory = recorded
for (let i = 2; i <= PLUMBER_RUN_HISTORY_LIMIT + 3; i++)
  fullHistory = archivePlumberRun(
    fullHistory,
    memorySlot,
    'game-over',
    memoryId(i),
    i + 100,
  )
assert.equal(fullHistory.runs?.length, PLUMBER_RUN_HISTORY_LIMIT)
assert.equal(fullHistory.runs?.[0]?.id, memoryId(PLUMBER_RUN_HISTORY_LIMIT + 3))
assert.ok(
  validPlumberCloudSave(readPlumberFile({ ...cloud, album: fullHistory })),
)
assert.ok(
  !validPlumberCloudSave({
    ...archived,
    album: { ...archived.album, runs: [{ id: 'invalid' }] },
  }),
)

const options = (resume?: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  resume,
})
const input = emptyInput()
type Game = ReturnType<typeof createSavePlumberPreview>
function press(
  game: Game,
  button: 'a' | 'b' | 'x' | 'y' | 'start' | 'up' | 'down' | 'left' | 'right',
) {
  input.pressed[button] = true
  game.update(input)
  input.pressed[button] = false
}
function settle(game: Game) {
  for (let i = 0; i < 160 && (game.mapWalk || game.mapRevealTimer); i++)
    game.update(input)
}
function walk(game: Game, dir: 'up' | 'down' | 'left' | 'right') {
  press(game, dir)
  settle(game)
}
function clearStage(game: Game) {
  assert.equal(game.mode, 'play')
  ;(game as unknown as { stageClear(): void }).stageClear()
  for (let i = 0; i < 2000 && (game.mode as string) !== 'map'; i++) {
    if ((game.mode as string) === 'victory' && game.modeTimer < 400)
      press(game, 'a')
    else game.update(input)
  }
  assert.equal(game.mode, 'map', 'a cleared stage hands back to the map')
  settle(game)
}

// A new adventure: file select, heroine, name, story, map, 1-1, and back to the map.
const game = createSavePlumberPreview(options())
assert.equal(game.save, null, 'nothing is saved before a file exists')
press(game, 'start')
assert.equal(game.mode, 'files')
press(game, 'down')
press(game, 'a')
assert.equal(game.mode, 'select', 'file 2 starts a new adventure')
press(game, 'a')
assert.equal(game.mode, 'name', 'then she is named')
press(game, 'a')
press(game, 'start')
assert.equal(game.mode, 'map')
assert.equal(game.mapNodeId, startId(1))
assert.equal(readPlumberFile(game.save).active, 1, 'playing file 2')
press(game, 'a')
assert.equal(game.mode, 'map', 'a trailhead is not a stage')
walk(game, 'right')
assert.equal(game.mapNodeId, '1-1', 'walks to 1-1')
press(game, 'a')
press(game, 'a')
clearStage(game)
assert.ok(game.done.has('1-1'))
walk(game, 'right')
assert.equal(game.mapNodeId, '1-2', 'the new path is walkable')
press(game, 'a')
press(game, 'a')
clearStage(game)
walk(game, 'right')
assert.equal(game.mapNodeId, '1-h', 'on to the Drip Parlour')
press(game, 'a')
press(game, 'a')
assert.equal(game.stage.code, DRIP_PARLOUR.code)
assert.equal(game.mode, 'play')
const rooms = DRIP_PARLOUR.mazeRooms!
const useHouseDoor = (run: Game, room: number, side: 'left' | 'right') => {
  run.hero = {
    x: (rooms[room]!.col + HUSH_DOOR_OFFSETS[side]) * TILE + TILE / 2,
    y: HUSH_FLOOR_ROW * TILE - 20,
    vx: 0,
    vy: 0,
  }
  run.ground = true
  press(run, 'down')
}
assert.equal(hushDestination(rooms, 0, 'left'), 0)
useHouseDoor(game, 0, 'left')
assert.equal(game.hero.x, 12 * TILE + TILE / 2)
useHouseDoor(game, 0, 'right')
assert.equal(game.hero.x, 36 * TILE + TILE / 2)
assert.ok(game.checkpoints[0]!.reached)
const musicCamera = game.camera
useHouseDoor(game, 1, 'right')
assert.equal(game.hero.x, 12 * TILE + TILE / 2)
assert.ok(game.camera < musicCamera, 'false door loops back')
useHouseDoor(game, 0, 'right')
useHouseDoor(game, 1, 'left')
assert.equal(game.hero.x, 60 * TILE + TILE / 2)
useHouseDoor(game, 2, 'right')
walkDripGalleries(game)
assert.equal(game.hero.x, 108 * TILE + TILE / 2, 'on to the final hallway')
// Stepping to the left door crosses the hallway's left flip line, so the drips
// now rise left and that door is the way out.
useHouseDoor(game, rooms.length - 1, 'left')
assert.equal(game.mode, 'clear')
for (let i = 0; i < 200 && game.modeTimer; i++) game.update(input)
assert.equal(game.mode, 'map')
settle(game)
assert.ok(game.done.has('1-h'))
assert.ok(!game.secrets.has('1-h'))
assert.ok(nodeReachable('1-3', game.progress))
assert.ok(!nodeReachable('1-b', game.progress))
// Re-enter and find the higher hidden door, without changing normal progress.
press(game, 'a')
press(game, 'a')
useHouseDoor(game, 0, 'right')
useHouseDoor(game, 1, 'left')
assert.equal(game.stormPanelOpen, false)
assert.equal(game.solidAt(63, 17), SOLID_BLOCK)
input.held.up = true
for (let i = 0; i < 90 && game.hero.y + 20 > 18 * TILE; i++) game.update(input)
input.held.up = false
assert.ok(game.hero.y + 20 <= 18 * TILE, 'climb the attic ladder')
for (let i = 0; i < 40 && game.power !== 'bottled-storm'; i++) {
  input.held.right = true
  game.update(input)
}
input.held.right = false
assert.equal(game.power, 'bottled-storm')
assert.equal(game.stormPanelOpen, false)
input.pressed.x = true
game.update(input)
input.pressed.x = false
for (let i = 0; i < 60 && !game.stormPanelOpen; i++) game.update(input)
assert.equal(game.stormPanelOpen, true, 'storm opens the wallpaper panel')
assert.equal(game.solidAt(63, 17), 0)
const houseSecret = game.secretGoal!
for (let i = 0; i < 120 && Math.abs(game.hero.x - houseSecret.x) > 4; i++) {
  input.held.right = game.hero.x < houseSecret.x
  input.held.left = game.hero.x > houseSecret.x
  game.update(input)
}
input.held.left = input.held.right = false
assert.ok(Math.abs(game.hero.x - houseSecret.x) <= 4)
press(game, 'down')
assert.equal(game.mode, 'clear')
for (let i = 0; i < 200 && game.modeTimer; i++) game.update(input)
settle(game)
assert.ok(game.secrets.has('1-h'))
assert.ok(nodeReachable('1-b', game.progress))
assert.ok(readPlumberFile(game.save).slots[1]!.secrets?.includes('1-h'))
walk(game, 'up')
assert.equal(game.mapNodeId, '1-3', 'the cleared house opens the road')

// The file remembers the map, the clears and the slot.
const saved = readPlumberFile(game.save)
assert.equal(saved.v, 3)
assert.equal(saved.active, 1)
assert.equal(saved.slots[0], null, 'file 1 untouched')
assert.deepEqual(saved.slots[1]!.done, ['1-1', '1-2', '1-h'])
assert.equal(saved.slots[1]!.node, '1-3')

// A new session continues file 2 on the map, where she stood.
const next = createSavePlumberPreview(options(game.save))
press(next, 'start')
assert.equal(next.slotCursor, 1, 'the last file played is highlighted')
press(next, 'a')
assert.equal(next.mode, 'map')
assert.equal(next.mapNodeId, '1-3')
assert.ok(next.done.has('1-2'))

const hidden = createSavePlumberPreview(options(game.save))
press(hidden, 'start')
press(hidden, 'a')
press(hidden, 'a')
press(hidden, 'a')
assert.equal(hidden.stage.code, '1-3')
assert.equal(hidden.mode, 'play')
assert.ok(SECRET_EXITS_READY.has('1-3'))
assert.ok(!nodeReachable('1-c', hidden.progress))
const wheel = hidden.keys.find((key) => key.wheel)!
assert.ok(wheel, 'the meter room contains a valve wheel')
assert.equal(wheel.state, 'waiting')
const meterRoom = parseStage(CAMPAIGN.find((stage) => stage.code === '1-3')!)
assert.equal(meterRoom.doors.length, 4)
assert.deepEqual(meterRoom.doors, [
  { col: 9, row: 21, to: 1 },
  { col: 38, row: 4, to: 0 },
  { col: 34, row: 21, to: 3 },
  { col: 192, row: 8, to: 2 },
])
for (let row = 4; row <= 8; row++)
  assert.equal(hidden.solidAt(45, row), SOLID_LADDER)

function walkMeterTo(col: number) {
  const target = col * TILE + TILE / 2
  for (
    let frame = 0;
    frame < 180 && Math.abs(hidden.hero.x - target) > 3;
    frame++
  ) {
    const movement = emptyInput()
    if (hidden.hero.x < target) movement.held.right = true
    else movement.held.left = true
    hidden.update(movement)
    assert.equal(hidden.mode, 'play')
  }
  assert.ok(Math.abs(hidden.hero.x - target) <= 3, 'meter route is reachable')
}

// The bypass valve is reachable but does not open without its wheel.
const exit = hidden.secretGoal!
const startHero = { ...hidden.hero }
hidden.hero = { x: exit.x, y: exit.y - 20, vx: 0, vy: 0 }
hidden.ground = true
press(hidden, 'down')
assert.equal(hidden.mode, 'play', 'the empty bypass valve refuses Down')
assert.equal(wheel.state, 'waiting')
assert.ok(!nodeReachable('1-c', hidden.progress))
hidden.hero = startHero
hidden.ground = true

walkMeterTo(9)
assert.ok(hidden.ground)
press(hidden, 'down')
assert.equal(hidden.hero.x, 38 * TILE + TILE / 2)
assert.ok(hidden.activePipeRoom)
const meterTokens = hidden.tokens
walkMeterTo(55)
for (let i = 0; i < 20; i++) hidden.update(emptyInput())
assert.equal(hidden.hero.y + 20, 9 * TILE, 'descent reaches the meter floor')
assert.equal(hidden.tokens, meterTokens + 2)
assert.equal(hidden.heldKey, wheel, 'walking into the wheel picks it up')
assert.equal(wheel.state, 'held')
walkMeterTo(45)
const climbInput = emptyInput()
climbInput.held.up = true
hidden.update(climbInput)
assert.ok(hidden.climbing, 'the shaft ladder is reachable from below')
for (let i = 0; i < 100 && hidden.climbing; i++) hidden.update(climbInput)
assert.ok(hidden.ground)
assert.equal(hidden.hero.y + 20, 4 * TILE)
walkMeterTo(38)
press(hidden, 'down')
assert.equal(hidden.hero.x, 9 * TILE + TILE / 2)
assert.equal(hidden.activePipeRoom, undefined)
assert.equal(hidden.deaths, 0)
assert.equal(hidden.mode, 'play')
assert.ok(!nodeReachable('1-c', hidden.progress))
assert.equal(hidden.heldKey, wheel, 'wheel survives the ladder and return pipe')

// Carry the wheel the whole long way to the bypass with real input: the test
// pilot's predicted frames (the same ones the attract demo plays) run the
// course to the foot of the ledge stair, then hand-fed hops climb the three
// ledges to the bypass valve. Nothing is teleported.
const routePilot = hidden as unknown as { pilotInput(): InputFrame }
for (let frame = 0; frame < 3000 && hidden.hero.x < 150 * TILE; frame++) {
  hidden.update(routePilot.pilotInput())
  assert.equal(hidden.mode, 'play', 'the long meter route is survivable')
}
assert.ok(hidden.hero.x >= 150 * TILE, 'the pilot reaches the ledge stair')
assert.equal(hidden.deaths, 0)
assert.equal(hidden.heldKey, wheel, 'the wheel rides the whole route')
walkMeterTo(153)
let airborneDown = false
function hopMeterTo(col: number, row: number) {
  const target = col * TILE + TILE / 2
  const takeoff = emptyInput()
  takeoff.pressed.a = takeoff.held.a = true
  hidden.update(takeoff)
  for (let frame = 0; frame < 120; frame++) {
    const air = emptyInput()
    air.held.a = true
    // Steer only once she is above the ledge, so she lands on top of it.
    if (hidden.hero.y + HERO_TALL < row * TILE - 4) {
      if (hidden.hero.x < target - 3) air.held.right = true
      else if (hidden.hero.x > target + 3) air.held.left = true
    }
    hidden.update(air)
    // Down mid-air is not the bypass press.
    if (row === 7 && !hidden.ground && frame === 10) {
      press(hidden, 'down')
      airborneDown = true
    }
    assert.equal(hidden.mode, 'play', 'airborne Down cannot activate the exit')
    if (hidden.ground) break
  }
  assert.ok(hidden.ground, `lands on the row ${row} ledge`)
  assert.equal(hidden.hero.y + HERO_TALL, row * TILE)
}
hopMeterTo(156, 13)
hopMeterTo(160, 10)
hopMeterTo(164, 7)
assert.ok(airborneDown, 'Down was pressed mid-air on the last hop')
const exitCol = Math.floor(exit.x / TILE)
walkMeterTo(exitCol)
assert.ok(Math.abs(hidden.hero.x - exit.x) <= 3, 'standing at the bypass valve')
assert.equal(hidden.hero.y + HERO_TALL, exit.y)
assert.ok(hidden.ground)
hidden.update(input)
assert.equal(hidden.mode, 'play', 'touching the secret exit does not clear')
input.held.down = true
hidden.update(input)
input.held.down = false
assert.equal(hidden.mode, 'play', 'holding Down is not a fresh exit press')
press(hidden, 'down')
assert.equal(hidden.mode, 'clear')
assert.equal(wheel.state, 'used', 'the bypass consumes the wheel')
assert.equal(hidden.heldKey, null)
for (let i = 0; i < 200 && hidden.modeTimer; i++) hidden.update(input)
assert.equal(hidden.mode, 'map')
assert.ok(hidden.secrets.has('1-3'))
assert.ok(!hidden.done.has('1-3'), 'normal clear remains a separate reward')
assert.ok(nodeReachable('1-c', hidden.progress), 'the chapel path opens')
assert.ok(!nodeReachable('1-f', hidden.progress), 'normal path stays locked')
const resumedSecret = createSavePlumberPreview(options(hidden.save))
assert.ok(resumedSecret.secrets.has('1-3'), 'secret exit survives reload')
assert.ok(nodeReachable('1-c', resumedSecret.progress))
assert.equal(worldCompletion(1, hidden.progress).secretsFound, 2)
assert.equal(exit.y, 7 * TILE)

// The secret branch leads to a real course, not a map-only reward.
assert.ok(nodeBuilt(mapNode('1-c')))
const chapel = createSavePlumberPreview(options(hidden.save))
chapel.loadStage(0)
assert.equal(chapel.solidAt(10, 18), 0, 'outlines are not collision')
press(chapel, 'start')
press(chapel, 'a')
walk(chapel, 'left')
assert.equal(chapel.mapNodeId, '1-c')
press(chapel, 'a')
press(chapel, 'a')
assert.equal(chapel.stage.code, VERDIGRIS_CHAPEL.code)
assert.equal(chapel.mode, 'play')
assert.ok(!chapel.done.has('1-c'), 'entry alone does not press the valve')
assert.equal(
  chapel.solidAt(30, 18),
  0,
  'the chapel previews dormant green stairs',
)
const chapelWalk = emptyInput()
chapelWalk.held.right = true
let chapelTicks = 0
while (chapel.mode === 'play' && chapelTicks < 5400) {
  chapel.update(chapelWalk)
  chapelTicks++
}
assert.equal(chapel.mode, 'clear', 'the complete nave clears with real input')
assert.ok(
  chapelTicks >= 3600,
  'the nave takes at least a minute at walking speed',
)
assert.ok(chapel.checkpoints.every((flag) => flag.reached))
assert.equal(chapel.deaths, 0)
assert.equal(
  chapel.solidAt(30, 18),
  SOLID_BLOCK,
  'the great valve powers the green stairs',
)
for (let i = 0; i < 200 && chapel.modeTimer; i++) chapel.update(input)
assert.equal(chapel.mode, 'map')
assert.ok(chapel.done.has('1-c'))
const powered = createSavePlumberPreview(options(chapel.save))
powered.loadStage(0)
assert.equal(powered.solidAt(10, 18), SOLID_BLOCK)
assert.equal(powered.solidAt(19, 15), SOLID_BLOCK)
powered.loadStage(1)
assert.equal(powered.solidAt(7, 17), SOLID_BLOCK)
const freshSlot = createSavePlumberPreview(options())
freshSlot.loadStage(0)
assert.equal(freshSlot.solidAt(10, 18), 0, 'new slots stay unpowered')

// Every additional built secret route uses the real stage and saved map node.
// A secret clear must open its authored branch, never silently clear the course.
for (const [code, target] of [
  ['3-2', '3-c'],
  ['3-3', 'sky-2'],
  ['4-3', '4-c'],
  ['5-2', 'sky-3'],
  ['6-2', '6-c'],
  ['7-3', 'sky-5'],
] as const) {
  const index = CAMPAIGN.findIndex((stage) => stage.code === code)
  const node = stageNode(code)!
  assert.ok(SECRET_EXITS_READY.has(node.id), code)
  const prior = CAMPAIGN.slice(0, index).map(
    (stage) => stageNode(stage.code)!.id,
  )
  const run = createSavePlumberPreview(
    options({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 3,
          stage: index,
          node: node.id,
          done: prior,
          score: 0,
          lives: 3,
          tokens: 0,
        },
        null,
        null,
      ],
    }),
  )
  press(run, 'start')
  press(run, 'a')
  assert.equal(run.mapNodeId, node.id)
  assert.ok(!nodeReachable(target, run.progress), target + ' starts locked')
  press(run, 'a')
  press(run, 'a')
  assert.equal(run.stage.code, code)
  assert.equal(run.mode, 'play')
  const exit = run.secretGoal!
  run.foes.length = 0
  run.hero = { x: exit.x, y: exit.y - 20, vx: 0, vy: 0 }
  run.ground = true
  run.update(input)
  assert.equal(run.mode, 'play', code + ': no automatic clear')
  if (code === '3-2') {
    // The Rootcellar's Bypass Valve stays hidden until lantern light finds it.
    press(run, 'down')
    assert.equal(run.mode, 'play', '3-2: the unlit valve refuses Down')
    assert.equal(run.bypassValveSeen, false)
    const lantern = run.fruits.find((fruit) => fruit.lantern)!
    lantern.x = exit.x - 24
    lantern.y = exit.y
    run.hero = { x: exit.x, y: exit.y - 20, vx: 0, vy: 0 }
    run.ground = true
    run.update(input)
    assert.equal(run.bypassValveSeen, true, '3-2: lantern light shows it')
  }
  press(run, 'down')
  assert.equal(run.mode, 'clear', code + ': deliberate secret clear')
  for (let i = 0; i < 200 && run.modeTimer; i++) run.update(input)
  assert.equal(run.mode, 'map')
  assert.ok(run.secrets.has(node.id))
  assert.ok(!run.done.has(node.id))
  assert.ok(nodeReachable(target, run.progress))
  const reload = createSavePlumberPreview(options(run.save))
  assert.ok(reload.secrets.has(node.id))
  assert.ok(nodeReachable(target, reload.progress))
  assert.equal(worldCompletion(node.world, reload.progress).secretsFound, 1)
}

// Every chapel is a playable, independently persistent optional course.
for (const course of CHAPEL_COURSES.slice(1)) {
  const target = mapNode(course.code)!
  const stage = parseStage(course)
  assert.ok(nodeBuilt(target), course.code)
  assert.equal(stage.spawns.filter((s) => s.kind === 'goal').length, 1)
  const index = CAMPAIGN.findIndex((s) => s.code === `${target.world}-1`)
  const source = CAMPAIGN[index]!
  const block = source.switchBlocks!.find((b) => b.chapel === course.code)!
  const run = createSavePlumberPreview(
    options({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 3,
          stage: index,
          node: course.code,
          done: [],
          score: 0,
          lives: 3,
          tokens: 0,
        },
        null,
        null,
      ],
    }),
  )
  run.loadStage(index)
  assert.equal(run.solidAt(block.from, block.row), 0)
  press(run, 'start')
  press(run, 'a')
  assert.equal(run.mapNodeId, course.code)
  press(run, 'a')
  press(run, 'a')
  assert.equal(run.stage.code, course.code)
  assert.equal(run.mode, 'play')
  assert.ok(!run.done.has(course.code))
  const lives = run.lives
  run.hero.y = run.stage.rows * TILE + 60
  for (let i = 0; i < 600 && run.lives === lives; i++) run.update(input)
  assert.equal(run.stage.code, course.code, 'death reloads the same chapel')
  assert.equal(run.mode, 'play')
  assert.ok(!run.done.has(course.code))
  if (course.code === '3-c') {
    assert.equal(run.solidAt(27, 18), 0, 'the first stairs are outlined')
    const walking = emptyInput()
    walking.held.right = true
    let ticks = 0
    while (run.mode === 'play' && ticks < 5400) {
      run.update(walking)
      ticks++
    }
    assert.equal(run.mode, 'clear', 'walk the full nave with real input')
    assert.ok(
      ticks >= 3600,
      'the nave takes at least a minute at walking speed',
    )
    assert.equal(run.boltsOpened, 3, 'all three key galleries were crossed')
    assert.equal(
      run.solidAt(652, 14),
      SOLID_BLOCK,
      'the valve lights the stairs',
    )
    assert.equal(
      run.lives,
      lives - 1,
      'no deaths after the intentional respawn',
    )
    console.log(`Brass Chapel walking clear: ${(ticks / 60).toFixed(1)} s`)
  } else if (course.code === '4-c') {
    assert.equal(run.solidAt(40, 21), SOLID_WATER)
    const basins = course.flooded!
    const visited = new Set<number>()
    let ticks = 0
    while (run.mode === 'play' && ticks < 7200) {
      const frame = emptyInput()
      frame.held.right = true
      const col = Math.floor(run.hero.x / TILE)
      const basin = basins.findIndex(
        (water) => col >= water.from && col <= water.to,
      )
      if (basin >= 0) {
        const water = basins[basin]!
        if (col < water.to - 12) frame.held.down = true
        else frame.held.up = true
        if (run.power === 'tidecoat') visited.add(basin)
      }
      run.update(frame)
      ticks++
    }
    assert.equal(run.mode, 'clear', 'swim the entire Cobalt Chapel')
    assert.equal(visited.size, 4, 'all four basins crossed in the oilskin')
    assert.equal(run.lives, lives - 1, 'no further deaths')
    assert.equal(run.solidAt(40, 21), SOLID_BLOCK, 'the valve seals the basin')
    assert.equal(run.seaCurrentAt(40 * TILE, 21 * TILE), 0)
    console.log(`Cobalt Chapel swimming clear: ${(ticks / 60).toFixed(1)} s`)
  } else if (course.code === '6-c') {
    const bridges = course.switchBlocks!
    const crossed = new Set<number>()
    let ticks = 0
    let waits = 0
    while (run.mode === 'play' && ticks < 5400) {
      const frame = emptyInput()
      const upcoming = bridges.find(
        (bridge) =>
          run.hero.x >= (bridge.from - 3) * TILE &&
          run.hero.x < bridge.from * TILE - 22,
      )
      // Stop far enough from the lip to brake. A six-tile crossing needs
      // less than 60 ticks at walking speed; leave a generous lit window.
      if (upcoming && run.tick % 270 > 100) waits++
      else frame.held.right = true
      run.update(frame)
      for (const bridge of bridges)
        if (run.hero.x > (bridge.to + 1) * TILE) crossed.add(bridge.from)
      ticks++
    }
    assert.equal(run.mode, 'clear', 'cross all six timed crystal spans')
    assert.equal(crossed.size, 6)
    assert.ok(waits > 0, 'the route waits for the bridge lights')
    assert.ok(ticks >= 3600 && ticks <= 5400, '60–90 second clear')
    assert.equal(run.lives, lives - 1, 'no further deaths')
    for (const bridge of bridges)
      assert.equal(run.solidAt(bridge.from, bridge.row), SOLID_BLOCK)
    console.log(`Rose Chapel timed clear: ${(ticks / 60).toFixed(1)} s`)
  } else {
    const goal = run.goal!
    run.hero = { x: goal.x, y: goal.y - 20, vx: 0, vy: 0 }
    run.ground = true
    run.update(input)
    assert.equal(run.mode, 'clear')
  }
  for (let i = 0; i < 200 && run.modeTimer; i++) run.update(input)
  assert.equal(run.mode, 'map')
  assert.ok(run.done.has(course.code))
  const reload = createSavePlumberPreview(options(run.save))
  reload.loadStage(index)
  for (let col = block.from; col <= block.to; col++)
    assert.equal(reload.solidAt(col, block.row), SOLID_BLOCK)
  for (const other of CHAPEL_COURSES)
    if (other.code !== course.code) assert.ok(!reload.done.has(other.code))
  const fresh = createSavePlumberPreview(options())
  fresh.loadStage(index)
  assert.equal(fresh.solidAt(block.from, block.row), 0)
  if (course.code === '3-c') {
    for (const code of ['3-3', '4-1', '5-1', '7-1', '8-2']) {
      const courseIndex = CAMPAIGN.findIndex((stage) => stage.code === code)
      const targetStage = CAMPAIGN[courseIndex]!
      reload.loadStage(courseIndex)
      fresh.loadStage(courseIndex)
      const stairs = targetStage.switchBlocks!.filter(
        (entry) => entry.chapel === '3-c',
      )
      assert.equal(stairs.length, 3, code)
      for (const stair of stairs) {
        for (let col = stair.from; col <= stair.to; col++) {
          assert.equal(fresh.solidAt(col, stair.row), 0, code)
          assert.equal(reload.solidAt(col, stair.row), SOLID_BLOCK, code)
        }
      }
    }
  }
  if (course.code === '4-c') {
    for (const code of ['2-3', '6-3', '8-1']) {
      const courseIndex = CAMPAIGN.findIndex((stage) => stage.code === code)
      const dam = CAMPAIGN[courseIndex]!.switchBlocks!.find(
        (entry) => entry.chapel === '4-c',
      )!
      reload.loadStage(courseIndex)
      fresh.loadStage(courseIndex)
      for (let col = dam.from; col <= dam.to; col++) {
        assert.equal(fresh.solidAt(col, dam.row), 0, code)
        assert.equal(reload.solidAt(col, dam.row), SOLID_BLOCK, code)
      }
    }
    for (const done of [[], ['4-c']]) {
      const kelp = createSavePlumberPreview(
        options({
          v: 3,
          active: 0,
          slots: [
            {
              heroine: 3,
              stage: 4,
              node: '2-2',
              done,
              score: 0,
              lives: 3,
              tokens: 0,
            },
            null,
            null,
          ],
        }),
      )
      press(kelp, 'start')
      press(kelp, 'a')
      assert.equal(kelp.mapNodeId, '2-2')
      press(kelp, 'a')
      press(kelp, 'a')
      assert.equal(kelp.stage.code, '2-kelp')
      assert.equal(
        kelp.solidAt(48, 20),
        done.length ? SOLID_BLOCK : SOLID_WATER,
      )
      assert.equal(
        kelp.seaCurrentAt(48 * TILE, 17 * TILE),
        done.length ? 0 : 1.2,
      )
      assert.equal(kelp.seaCurrentAt(42 * TILE, 17 * TILE), 1.2)
    }
  }
  if (course.code === '6-c') {
    for (const code of ['6-2', '7-2', '8-3']) {
      const courseIndex = CAMPAIGN.findIndex((stage) => stage.code === code)
      const bridge = CAMPAIGN[courseIndex]!.switchBlocks!.find(
        (entry) => entry.chapel === '6-c',
      )!
      reload.loadStage(courseIndex)
      fresh.loadStage(courseIndex)
      fresh.tick = 200
      reload.tick = 200
      for (let col = bridge.from; col <= bridge.to; col++) {
        assert.equal(fresh.solidAt(col, bridge.row), 0, code)
        assert.equal(reload.solidAt(col, bridge.row), SOLID_BLOCK, code)
      }
      if (code === '6-2') {
        fresh.tick = 0
        assert.notEqual(fresh.solidAt(bridge.from, bridge.row), 0)
      }
    }
  }
}

// Brass Chapel's first return opens a separate reward room.
const cacheFile = {
  v: 3,
  active: 0,
  slots: [
    {
      heroine: 3,
      stage: 8,
      node: '3-c',
      done: ['3-c'],
      score: 0,
      lives: 3,
      tokens: 0,
    },
    null,
    null,
  ],
}
const cacheRun = createSavePlumberPreview(options(cacheFile))
press(cacheRun, 'start')
press(cacheRun, 'a')
assert.equal(cacheRun.mapNodeId, '3-c')
press(cacheRun, 'a')
press(cacheRun, 'a')
assert.equal(cacheRun.stage.name, 'Brass Chapel Cache')
assert.equal(cacheRun.mode, 'play')
const cacheWalk = emptyInput()
cacheWalk.held.right = true
for (let i = 0; i < 600 && cacheRun.mode === 'play'; i++)
  cacheRun.update(cacheWalk)
assert.equal(cacheRun.mode, 'clear')
assert.equal(cacheRun.tokens, 20)
assert.equal(cacheRun.lives, 4)
assert.deepEqual(cacheRun.toolRoll, ['springstep'])
for (let i = 0; i < 200 && cacheRun.modeTimer; i++) cacheRun.update(input)
assert.equal(cacheRun.mode, 'map')
const cacheSave = readPlumberFile(cacheRun.save)
assert.deepEqual(cacheSave.slots[0]?.chapelCaches, ['3-c'])
assert.deepEqual(cacheSave.slots[0]?.toolRoll, ['springstep'])
assert.ok(validPlumberCloudSave(cacheSave))
const cacheReload = createSavePlumberPreview(options(cacheSave))
press(cacheReload, 'start')
press(cacheReload, 'a')
assert.equal(cacheReload.mapNodeId, '3-c')
press(cacheReload, 'x')
assert.equal(cacheReload.power, 'springstep')
assert.deepEqual(cacheReload.toolRoll, [])
assert.equal(readPlumberFile(cacheReload.save).slots[0]?.power, 'springstep')
assert.equal(readPlumberFile(cacheReload.save).slots[0]?.toolRoll, undefined)
press(cacheReload, 'a')
press(cacheReload, 'a')
assert.equal(cacheReload.stage.name, 'Brass Chapel', 'no second cache reward')
assert.equal(cacheReload.tokens, 20)
assert.equal(cacheReload.lives, 4)

const fullCache = readPlumberFile({
  ...cacheFile,
  slots: [
    {
      ...cacheFile.slots[0],
      toolRoll: Array.from({ length: 6 }, () => 'sailwing'),
    },
    null,
    null,
  ],
})
const fullRun = createSavePlumberPreview(options(fullCache))
press(fullRun, 'start')
press(fullRun, 'a')
press(fullRun, 'a')
press(fullRun, 'a')
assert.equal(fullRun.stage.name, 'Brass Chapel Cache')
for (let i = 0; i < 600 && fullRun.mode === 'play'; i++)
  fullRun.update(cacheWalk)
assert.equal(fullRun.mode, 'clear')
assert.equal(fullRun.chapelCaches.size, 0, 'full roll does not burn a reward')
assert.equal(fullRun.lives, 3)
assert.equal(fullRun.tokens, 0)
for (let i = 0; i < 200 && fullRun.modeTimer; i++) fullRun.update(input)
press(fullRun, 'x')
assert.equal(fullRun.toolRoll.length, 5)
press(fullRun, 'a')
press(fullRun, 'a')
for (let i = 0; i < 600 && String(fullRun.mode) === 'play'; i++)
  fullRun.update(cacheWalk)
assert.equal(fullRun.mode, 'clear')
assert.equal(fullRun.toolRoll.length, 6)
assert.ok(fullRun.chapelCaches.has('3-c'))

// Cobalt's sealed hall becomes a separate, one-time Tidecoat cache.
const cobaltCacheFile = {
  ...cacheFile,
  slots: [
    {
      ...cacheFile.slots[0],
      stage: CAMPAIGN.findIndex((stage) => stage.code === '4-1'),
      node: '4-c',
      done: ['4-c'],
    },
    null,
    null,
  ],
}
const cobaltCache = createSavePlumberPreview(options(cobaltCacheFile))
press(cobaltCache, 'start')
press(cobaltCache, 'a')
assert.equal(cobaltCache.mapNodeId, '4-c')
press(cobaltCache, 'a')
press(cobaltCache, 'a')
assert.equal(cobaltCache.stage.name, 'Cobalt Chapel Cache')
for (let i = 0; i < 600 && cobaltCache.mode === 'play'; i++)
  cobaltCache.update(cacheWalk)
assert.equal(cobaltCache.mode, 'clear')
assert.equal(cobaltCache.tokens, 20)
assert.equal(cobaltCache.lives, 4)
assert.deepEqual(cobaltCache.toolRoll, ['tidecoat'])
for (let i = 0; i < 200 && cobaltCache.modeTimer; i++) cobaltCache.update(input)
assert.equal(cobaltCache.mode, 'map')
const cobaltSave = readPlumberFile(cobaltCache.save)
assert.deepEqual(cobaltSave.slots[0]?.chapelCaches, ['4-c'])
assert.deepEqual(cobaltSave.slots[0]?.toolRoll, ['tidecoat'])
assert.ok(validPlumberCloudSave(cobaltSave))
const cobaltReload = createSavePlumberPreview(options(cobaltSave))
press(cobaltReload, 'start')
press(cobaltReload, 'a')
press(cobaltReload, 'x')
assert.equal(cobaltReload.power, 'tidecoat')
assert.deepEqual(cobaltReload.toolRoll, [])
press(cobaltReload, 'a')
press(cobaltReload, 'a')
assert.equal(cobaltReload.stage.name, 'Cobalt Chapel')
assert.equal(cobaltReload.tokens, 20)
assert.equal(cobaltReload.lives, 4)

// Rose's reward hall crosses two already-powered pink spans.
const roseCacheFile = {
  ...cacheFile,
  slots: [
    {
      ...cacheFile.slots[0],
      stage: CAMPAIGN.findIndex((stage) => stage.code === '6-1'),
      node: '6-c',
      done: ['6-c'],
    },
    null,
    null,
  ],
}
const roseCache = createSavePlumberPreview(options(roseCacheFile))
press(roseCache, 'start')
press(roseCache, 'a')
assert.equal(roseCache.mapNodeId, '6-c')
press(roseCache, 'a')
press(roseCache, 'a')
assert.equal(roseCache.stage.name, 'Rose Chapel Cache')
roseCache.tick = 200
assert.equal(roseCache.solidAt(12, 21), SOLID_BLOCK)
assert.equal(roseCache.solidAt(29, 21), SOLID_BLOCK)
for (let i = 0; i < 600 && roseCache.mode === 'play'; i++)
  roseCache.update(cacheWalk)
assert.equal(roseCache.mode, 'clear')
assert.equal(roseCache.tokens, 20)
assert.equal(roseCache.lives, 4)
assert.deepEqual(roseCache.toolRoll, ['sailwing'])
for (let i = 0; i < 200 && roseCache.modeTimer; i++) roseCache.update(input)
assert.equal(roseCache.mode, 'map')
const roseSave = readPlumberFile(roseCache.save)
assert.deepEqual(roseSave.slots[0]?.chapelCaches, ['6-c'])
assert.deepEqual(roseSave.slots[0]?.toolRoll, ['sailwing'])
assert.ok(validPlumberCloudSave(roseSave))
const roseReload = createSavePlumberPreview(options(roseSave))
press(roseReload, 'start')
press(roseReload, 'a')
press(roseReload, 'x')
assert.equal(roseReload.power, 'sailwing')
assert.deepEqual(roseReload.toolRoll, [])
press(roseReload, 'a')
press(roseReload, 'a')
assert.equal(roseReload.stage.name, 'Rose Chapel')
assert.equal(roseReload.tokens, 20)
assert.equal(roseReload.lives, 4)

// Rustbolt's main road is gated by two real keys, not a map bypass.
const keep = createSavePlumberPreview(
  options({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: 2,
        node: '1-f',
        done: ['1-1', '1-2', '1-h', '1-3'],
        score: 0,
        lives: 3,
        tokens: 0,
      },
      null,
      null,
    ],
  }),
)
assert.ok(nodeBuilt(mapNode('1-f')))
assert.ok(!nodeReachable('1-4', keep.progress))
press(keep, 'start')
press(keep, 'a')
assert.equal(keep.mapNodeId, '1-f')
press(keep, 'a')
press(keep, 'a')
assert.equal(keep.stage.code, RUSTBOLT_KEEP.code)
assert.equal(keep.mode, 'play')
assert.equal(keep.keys.length, 2)
assert.equal(keep.solidAt(28, 20), SOLID_LOCK)
assert.equal(keep.solidAt(64, 20), SOLID_LOCK)
walkRustboltApproach(keep)
assert.equal(keep.mode, 'play', 'both key chambers are walkable')
assert.ok(keep.locked, 'the arena locks behind the player')
assert.equal(keep.boss?.name, 'Foreman Flange')
assert.equal(keep.boss?.hp, 3)
assert.ok(!nodeReachable('1-4', keep.progress))
// Approach the axle, stun incoming rollers, then kick them back. This
// exercises actual input and collision rather than calling hitBoss directly.
for (let i = 0; i < 5000 && keep.mode === 'play'; i++) {
  const frame = emptyInput()
  const boss = keep.boss!
  const roller = keep.foes.find(
    (foe) =>
      foe.kind === 'rivet-roller' &&
      !foe.fade &&
      (foe.state === 'walk' || foe.state === 'stunned'),
  )
  if (boss.hp > 0 && boss.state !== 'hurt') {
    const target = boss.x - 120
    if (keep.hero.x < target - 6) frame.held.right = true
    else if (keep.hero.x > target + 6) frame.held.left = true
    if (roller && Math.abs(roller.x - keep.hero.x) <= 42) {
      frame.held.right = roller.x > keep.hero.x
      frame.held.left = roller.x < keep.hero.x
      if (!keep.cooldown) frame.pressed.x = true
    }
  }
  keep.update(frame)
}
assert.equal(keep.boss?.hp, 0, 'roller counters defeat Foreman Flange')
assert.equal(keep.mode, 'clear')
assert.equal(keep.deaths, 0)
assert.ok(!keep.done.has('1-castle'))
assert.equal(keep.boltsOpened, 2)
assert.ok(keep.checkpoints[0]!.reached)
assert.ok(keep.keys.every((key) => key.state === 'used'))
for (let i = 0; i < 200 && keep.modeTimer; i++) keep.update(input)
assert.equal(keep.mode, 'map')
assert.ok(keep.done.has('1-f'))
assert.ok(nodeReachable('1-4', keep.progress))
const keepReload = createSavePlumberPreview(options(keep.save))
assert.ok(keepReload.done.has('1-f'))
assert.ok(nodeReachable('1-4', keepReload.progress))

// The dam has a separate runtime identity from the legacy castle stage.
assert.equal(stageNode('1-4')?.id, '1-castle')
assert.equal(stageNode(SLUICEGATE_STEPS.code)?.id, '1-4')
assert.equal(optionalCourse('1-4'), undefined)
assert.equal(optionalCourseAtNode('1-4'), SLUICEGATE_STEPS)
assert.equal(optionalCourseAtNode('1-castle'), undefined)
assert.ok(!nodeReachable('1-castle', keep.progress))
const sluice = createSavePlumberPreview(
  options({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: 2,
        node: '1-4',
        done: ['1-1', '1-2', '1-h', '1-3', '1-f'],
        score: 0,
        lives: 3,
        tokens: 0,
      },
      null,
      null,
    ],
  }),
)
press(sluice, 'start')
press(sluice, 'a')
press(sluice, 'a')
press(sluice, 'a')
assert.equal(sluice.stage.code, SLUICEGATE_STEPS.code)
assert.equal(sluice.mode, 'play')
assert.equal(sluice.boss, null)
for (let row = 13; row <= 20; row++)
  assert.equal(sluice.solidAt(29, row), SOLID_LADDER)
const damInput = emptyInput()
damInput.held.right = true
for (let i = 0; i < 260; i++) sluice.update(damInput)
assert.equal(Math.floor(sluice.hero.x / TILE), 29)
const lowerCamera = sluice.cameraY
damInput.held.right = false
damInput.held.up = true
sluice.update(damInput)
assert.ok(sluice.climbing)
for (let i = 0; i < 100 && sluice.climbing; i++) sluice.update(damInput)
assert.ok(sluice.hero.y + 20 <= 13 * TILE + 1)
assert.ok(sluice.cameraY < lowerCamera)
damInput.held.up = false
damInput.held.right = true
for (let i = 0; i < 200 && !sluice.checkpoints[0]!.reached; i++)
  sluice.update(damInput)
assert.ok(sluice.checkpoints[0]!.reached)
const damRoom = parseStage(SLUICEGATE_STEPS)
assert.deepEqual(damRoom.doors, [
  { col: 47, row: 13, to: 1 },
  { col: 10, row: 5, to: 0 },
])

function walkDamTo(col: number) {
  const target = col * TILE + TILE / 2
  for (
    let frame = 0;
    frame < 180 && Math.abs(sluice.hero.x - target) > 3;
    frame++
  ) {
    const movement = emptyInput()
    if (sluice.hero.x < target) movement.held.right = true
    else movement.held.left = true
    sluice.update(movement)
    assert.equal(sluice.mode, 'play')
  }
  assert.ok(Math.abs(sluice.hero.x - target) <= 3)
}

walkDamTo(47)
press(sluice, 'down')
assert.equal(sluice.hero.x, 10 * TILE + TILE / 2)
assert.ok(sluice.activePipeRoom)
const inspectionTokens = sluice.tokens
walkDamTo(22)
for (let i = 0; i < 20; i++) sluice.update(emptyInput())
assert.equal(sluice.hero.y + 20, 10 * TILE)
assert.equal(sluice.tokens, inspectionTokens + 2)
assert.ok(sluice.gears.has(SLUICEGATE_STEPS.code))
assert.ok(!sluice.gears.has('1-4'))
assert.equal(worldCompletion(1, sluice.progress).gearsFound, 1)
walkDamTo(15)
const damClimb = emptyInput()
damClimb.held.up = true
sluice.update(damClimb)
assert.ok(sluice.climbing)
for (let i = 0; i < 100 && sluice.climbing; i++) sluice.update(damClimb)
assert.ok(sluice.ground)
walkDamTo(10)
press(sluice, 'down')
assert.equal(sluice.hero.x, 47 * TILE + TILE / 2)
assert.equal(sluice.activePipeRoom, undefined)
assert.equal(sluice.deaths, 0)
const damLives = sluice.lives
sluice.hero.y = sluice.stage.rows * TILE + 60
for (let i = 0; i < 600 && sluice.lives === damLives; i++) sluice.update(input)
assert.equal(sluice.stage.code, SLUICEGATE_STEPS.code)
assert.equal(sluice.mode, 'play')
assert.equal(sluice.hero.x, sluice.checkpoint.x)
assert.ok(sluice.checkpoints[0]!.reached)
// The reservoir is dormant until the final terrace, then fills from below.
// Standing still at the first gate is fatal; the midpoint resets the flood.
const approachTicks = walkSluiceApproach(sluice)
assert.ok(approachTicks > 6000, 'the dam has a substantial approach')
assert.ok(sluice.checkpoints.slice(1).every((flag) => flag.reached))
const approachDecks = sluice.platforms.filter(
  (deck) => deck.baseX >= 52 * TILE && deck.baseX < SLUICE_APPROACH_END * TILE,
)
assert.equal(approachDecks.length, 20)
assert.ok(approachDecks.some((deck) => deck.kind === 'piston'))
assert.ok(approachDecks.some((deck) => deck.kind === 'lift'))
assert.ok(
  approachDecks.every((deck) => {
    const at = sluice.platformAt(deck, sluice.tick)
    const later = sluice.platformAt(deck, sluice.tick + 70)
    return at.x !== later.x || at.y !== later.y
  }),
  'the approach platforms move',
)
walkDamTo(SLUICE_APPROACH_END + 2)
assert.ok(sluice.reservoirTicks >= 0)
assert.equal(sluice.valves.filter((v) => v.open).length, 0)
const beforeFlood = sluice.lives
for (let i = 0; i < 900 && sluice.lives === beforeFlood; i++)
  sluice.update(emptyInput())
assert.equal(
  sluice.lives,
  beforeFlood - 1,
  'the rising reservoir catches idling',
)
assert.equal(sluice.mode, 'play')
assert.equal(sluice.reservoirTicks, -1)
assert.equal(sluice.hero.x, sluice.checkpoint.x)

// Open each gate with the wrench, climb the two terraces and reach the
// upper spillway before the rising water. No position fixtures on this route.
walkSluiceApproach(sluice)
const gates = SLUICE_ESCAPE_GATES
const steps = SLUICE_ESCAPE_STEPS
let hold = 0
const beforeEscape = sluice.deaths
for (let i = 0; i < 1500 && sluice.mode === 'play'; i++) {
  const move = emptyInput()
  move.held.right = true
  // Spawn order is row-major; the highest (last) valve is first in the array.
  const valve = sluice.valves
    .filter((v) => !v.open)
    .sort((a, b) => a.x - b.x)[0]
  if (valve && valve.x - sluice.hero.x <= 48) move.pressed.x = true
  const next = steps.find(
    (col) => sluice.hero.x < col * TILE && col * TILE - sluice.hero.x < 32,
  )
  if (hold > 0) {
    move.held.a = true
    hold--
  } else if (next !== undefined && sluice.ground) {
    move.held.a = true
    move.pressed.a = true
    hold = 16
  }
  sluice.update(move)
  const opened = sluice.valves.filter((v) => v.open).length
  for (let index = opened; index < gates.length; index++)
    assert.equal(sluice.solidAt(gates[index]!, 0), SOLID_GATE)
}
assert.equal(
  sluice.mode,
  'clear',
  `escape: x=${sluice.hero.x.toFixed(1)} y=${sluice.hero.y.toFixed(1)} flood=${sluice.reservoirTicks} gates=${sluice.valves.map((v) => v.open).join(',')} ground=${sluice.ground}`,
)
assert.equal(sluice.valves.filter((v) => v.open).length, 3)
assert.equal(sluice.deaths, beforeEscape, 'the timed escape is survivable')
for (let i = 0; i < 200 && sluice.modeTimer; i++) sluice.update(input)
assert.equal(sluice.mode, 'map')
assert.ok(sluice.done.has('1-4'))
assert.ok(!sluice.done.has('1-castle'))
assert.ok(nodeReachable('1-castle', sluice.progress))
const damReload = createSavePlumberPreview(options(sluice.save))
assert.ok(damReload.done.has('1-4'))
assert.ok(!damReload.done.has('1-castle'))
assert.ok(damReload.gears.has(SLUICEGATE_STEPS.code))
assert.ok(!damReload.gears.has('1-4'))
assert.ok(readPlumberFile(sluice.save).album.gears.includes('1-sluice'))

// Deaths are remembered on the slot.
press(next, 'a')
press(next, 'a')
const before = next.deaths
next.hero.y = next.stage.rows * 16 + 60
for (let i = 0; i < 600 && next.deaths === before; i++) next.update(input)
assert.equal(next.deaths, before + 1, 'a lost life is counted')
next.lives = 1
next.score = 12345
next.hero.y = next.stage.rows * TILE + 60
for (let i = 0; i < 600 && String(next.mode) !== 'over'; i++) next.update(input)
assert.equal(next.mode, 'over')
const lostAdventure = readPlumberFile(next.save)
assert.equal(lostAdventure.album.runs?.[0]?.outcome, 'game-over')
assert.equal(lostAdventure.album.runs?.[0]?.score, 12345)
assert.equal(lostAdventure.slots[lostAdventure.active]?.score, 0)
assert.ok(validPlumberCloudSave(lostAdventure))

// Erasing takes two presses of Y, and B backs out.
const eraser = createSavePlumberPreview(options(game.save))
press(eraser, 'start')
press(eraser, 'y')
assert.equal(eraser.eraseArmed, true)
press(eraser, 'b')
assert.equal(eraser.eraseArmed, false, 'B keeps the file')
assert.ok(readPlumberFile(eraser.save).slots[1])
press(eraser, 'y')
press(eraser, 'y')
assert.equal(readPlumberFile(eraser.save).slots[1], null, 'Y twice erases it')

// Actual normal-mode integrated World 1 run. The route drivers only supply
// input frames. Each earned clear opens the next map path and is persisted;
// no stageClear calls, teleports, or prefilled completion flags.
{
  const campaign = createSavePlumberPreview(options())
  press(campaign, 'start')
  press(campaign, 'a')
  press(campaign, 'a')
  press(campaign, 'a')
  press(campaign, 'start')
  assert.equal(campaign.mode, 'map')
  assert.equal(campaign.mapNodeId, startId(1))
  const nodes = ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
  const directions = ['up', 'down', 'left', 'right'] as const
  const advance = (run: Game, destination: string) => {
    const direction = directions.find(
      (dir) =>
        stepFrom(run.mapNodeId, dir, run.progress)?.to.id === destination,
    )
    assert.ok(direction, run.mapNodeId + ' -> ' + destination)
    walk(run, direction)
    assert.equal(run.mapNodeId, destination)
  }
  const timings: string[] = []
  for (const node of nodes) {
    advance(campaign, node)
    assert.ok(!campaign.done.has(node), node + ': first visit')
    press(campaign, 'a')
    press(campaign, 'a')
    assert.equal(campaign.mode, 'play')
    let ticks = 0
    const before = campaign.deaths
    driveWorldOneCourse(campaign, (frame = emptyInput()) => {
      campaign.update(frame)
      ticks++
    })
    assert.equal(
      campaign.mode,
      'clear',
      node + ': earned clear at column ' + Math.round(campaign.hero.x / TILE),
    )
    assert.ok(ticks > 0, node + ': real gameplay time')
    assert.ok(campaign.lives > 0, node + ': survived the course')
    if (node === '1-castle') {
      assert.equal(campaign.boss?.hp, 0)
      assert.equal(campaign.pressureRelief, 3)
    }
    timings.push(
      node +
        ' ' +
        (ticks / 60).toFixed(1) +
        's, ' +
        (campaign.deaths - before) +
        ' deaths',
    )
    for (let i = 0; i < 1000 && (campaign.mode as string) !== 'map'; i++)
      campaign.update(input)
    assert.equal(campaign.mode, 'map')
    settle(campaign)
    assert.ok(campaign.done.has(node))
    const persisted = readPlumberFile(campaign.save)
    assert.ok(persisted.slots[persisted.active]?.done?.includes(node))
    assert.equal(
      nodeReachable(startId(2), campaign.progress),
      node === '1-castle',
      'World 2 cannot open before Madame Pressure falls',
    )
  }
  advance(campaign, startId(2))
  assert.equal(mapNode(campaign.mapNodeId)!.world, 2)
  assert.equal(campaign.stage.code, '2-1')
  const reload = createSavePlumberPreview(options(campaign.save))
  press(reload, 'start')
  press(reload, 'a')
  assert.equal(reload.mode, 'map')
  assert.equal(reload.mapNodeId, startId(2))
  assert.ok(nodes.every((node) => reload.done.has(node)))
  assert.equal(reload.deaths, campaign.deaths)
  assert.ok(nodeReachable('2-1', reload.progress))
  assert.ok(nodeReachable('1-1', reload.progress))
  console.log(
    'World 1 integrated saved-adventure replay: ' + timings.join(', '),
  )
}

console.log(
  'Save the Plumber Gen-2 overworld: the GEN2-WORLDS graph (8 painted worlds + the Upstream Sky) validated, paths opened by clears, unbuilt nodes never block, castle roads, three node-keyed save files with v1/v2 migration, erase, deaths and time remembered',
)

async function verifyAccountSync() {
  type File = ReturnType<typeof readPlumberFile>
  const cache = new Map<string, unknown>()
  const remote = new Map<string, { save: File; revision: number }>()
  let displayed = readPlumberFile(null)
  const displayedSlot = () => displayed.slots[0]
  let status = ''
  let conflict:
    import('../../stores/helpers/plumberCloud').PlumberCloudConflict | null =
    null
  const getConflict = () => {
    assert.ok(conflict)
    return conflict
  }
  const cloud = new PlumberCloud({
    read: (owner) => cache.get(owner),
    write: (owner, entry) => void cache.set(owner, entry),
    get: async (token) => remote.get(token) ?? null,
    put: async (token, save, revision) => {
      const old = remote.get(token)
      if ((old?.revision ?? null) !== revision) {
        throw Object.assign(new Error('Save conflict'), { statusCode: 409 })
      }
      const next = (old?.revision ?? -1) + 1
      remote.set(token, { save, revision: next })
      return next
    },
    changed: (save, next, details) => {
      displayed = save
      status = next
      conflict = details
    },
  })
  const first = readPlumberFile({
    v: 3,
    active: 0,
    slots: [{ heroine: 3, stage: 0, score: 12, lives: 3, tokens: 0 }],
  })
  cloud.select('guest', first)
  assert.equal(displayedSlot()?.score, 12)
  await cloud.sync('41', '41', first)
  assert.equal(displayedSlot(), null, 'guest progress stays private')
  cloud.record('41', '41', first)
  await cloud.sync('41', '41', first)
  assert.equal(remote.get('41')?.save.slots[0]?.score, 12)
  await cloud.sync('42', '42', first)
  assert.equal(displayedSlot(), null, 'second account cannot see first')
  cloud.record('41', '41', first)
  assert.equal(displayedSlot(), null, 'old cabinet cannot write new owner')
  await cloud.sync('41', '41', first)
  assert.equal(displayedSlot()?.score, 12)
  const before = remote.get('41')!
  const other = readPlumberFile({
    ...before.save,
    slots: [{ ...before.save.slots[0], score: 99 }, null, null],
  })
  remote.set('41', { save: other, revision: before.revision + 1 })
  const local = readPlumberFile({
    ...before.save,
    slots: [{ ...before.save.slots[0], score: 24 }, null, null],
  })
  cloud.record('41', '41', local)
  await cloud.sync('41', '41', first)
  assert.equal(status, 'conflict')
  assert.equal(displayedSlot()?.score, 24, 'local conflicting run survives')
  assert.equal(remote.get('41')?.save.slots[0]?.score, 99)
  const stale = getConflict()
  remote.set('41', {
    save: readPlumberFile({
      ...other,
      slots: [{ ...other.slots[0], score: 101 }, null, null],
    }),
    revision: before.revision + 2,
  })
  await cloud.resolve('41', '41', 'device', stale)
  assert.equal(status, 'conflict', 'stale choice cannot overwrite new progress')
  assert.equal(displayedSlot()?.score, 24)
  assert.equal(remote.get('41')?.save.slots[0]?.score, 101)
  const refreshed = getConflict()
  await cloud.resolve('42', '42', 'device', refreshed)
  assert.equal(status, 'conflict', 'another owner cannot resolve this save')
  await cloud.resolve('41', '41', 'device', refreshed)
  assert.equal(status, 'synced')
  assert.equal(remote.get('41')?.save.slots[0]?.score, 24)
  assert.equal(displayedSlot()?.score, 24)

  const current = remote.get('41')!
  remote.set('41', {
    save: readPlumberFile({
      ...current.save,
      slots: [{ ...current.save.slots[0], score: 75 }, null, first.slots[0]],
    }),
    revision: current.revision + 1,
  })
  cloud.record(
    '41',
    '41',
    readPlumberFile({
      ...current.save,
      slots: [{ ...current.save.slots[0], score: 55 }, first.slots[0], null],
    }),
  )
  await cloud.sync('41', '41', first)
  assert.equal(status, 'conflict')
  await cloud.resolve('41', '41', 'account', getConflict())
  assert.equal(status, 'synced')
  assert.equal(displayedSlot()?.score, 75)
  assert.equal(displayed.slots[1]?.score, 12, 'independent local file survives')
  assert.equal(
    displayed.slots[2]?.score,
    12,
    'independent remote file survives',
  )
  assert.deepEqual(displayed, remote.get('41')?.save)
  remote.delete('41')
  await cloud.sync('41', '41', first)
  assert.equal(status, 'conflict', 'missing account save requires a choice')
  const missing = getConflict()
  assert.equal(missing.revision, null)
  assert.deepEqual(missing.slots, [0, 1, 2])
  await cloud.resolve('41', '41', 'device', missing)
  assert.equal(status, 'synced')
  assert.equal(remote.get('41')?.save.slots[0]?.score, 75)
  const existing = readPlumberFile({
    ...first,
    slots: [{ ...first.slots[0], score: 77 }, null, null],
  })
  remote.set('43', { save: existing, revision: 0 })
  await cloud.sync('43', '43', first)
  assert.equal(displayedSlot()?.score, 77)
  assert.deepEqual(await cloud.importGuest('41', '41', first), {
    status: 'unavailable',
    skipped: 0,
  })
  assert.deepEqual(await cloud.importGuest('43', '43', first), {
    status: 'copied',
    skipped: 0,
  })
  assert.equal(remote.get('43')?.save.slots[0]?.score, 77)
  assert.equal(remote.get('43')?.save.slots[1]?.score, 12)
  assert.deepEqual(await cloud.importGuest('43', '43', first), {
    status: 'unchanged',
    skipped: 0,
  })
  assert.equal(remote.get('43')?.save.slots[2], null)
  const full = readPlumberFile({
    ...existing,
    slots: [0, 1, 2].map((index) => ({
      ...first.slots[0],
      score: 100 + index,
    })),
  })
  remote.set('44', { save: full, revision: 0 })
  await cloud.sync('44', '44', first)
  assert.deepEqual(await cloud.importGuest('44', '44', first), {
    status: 'unchanged',
    skipped: 1,
  })
  assert.deepEqual(remote.get('44')?.save, full)
  cloud.select('guest', null)
  assert.equal(displayedSlot()?.score, 12, 'guest save survives sign-in')
}
await verifyAccountSync()

assert.equal(stageNode('3-4')?.id, '3-castle')
assert.equal(stageNode('3-windfall')?.id, '3-4')
assert.equal(optionalCourseAtNode('3-4')?.code, '3-windfall')
assert.ok(nodeBuilt(mapNode('3-4')))

/** Pressroom Keep is an actual fortress, not a skipped map placeholder. */
{
  const stage = parseStage(PRESSROOM_KEEP)
  assert.equal(stage.cols, 200)
  assert.equal(stage.gate, 150)
  assert.equal(stage.doors.length, 2)
  assert.equal(stage.spawns.filter((spawn) => spawn.kind === 'boss').length, 1)
  assert.ok(nodeBuilt(mapNode('3-f')))
  assert.equal(stageNode(PRESSROOM_KEEP.code)?.id, '3-f')
  const prior = ['3-1', '3-2', '3-h', '3-3']
  assert.ok(nodeReachable('3-f', { done: prior }))
  assert.ok(!nodeReachable('3-4', { done: prior }))
  assert.ok(nodeReachable('3-4', { done: [...prior, '3-f'] }))
  const pressroom = createSavePlumberPreview(
    options({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 3,
          stage: CAMPAIGN.findIndex((course) => course.code === '3-3'),
          node: '3-f',
          done: prior,
          score: 0,
          lives: 3,
          tokens: 0,
        },
        null,
        null,
      ],
    }),
  )
  press(pressroom, 'start')
  press(pressroom, 'a')
  press(pressroom, 'a')
  press(pressroom, 'a')
  assert.equal(pressroom.stage.code, '3-f')
  assert.equal(pressroom.mode, 'play')
  assert.equal(pressroom.keys.length, 2)
  assert.equal(pressroom.solidAt(48, 20), SOLID_LOCK)
  assert.equal(pressroom.solidAt(124, 20), SOLID_LOCK)
  const fruit = pressroom.fruits.find(
    (item) => item.homeX === 23 * TILE + TILE / 2,
  )!
  const home = fruit.x
  for (let i = 0; i < 60; i++) pressroom.update(emptyInput())
  assert.ok(fruit.x > home + TILE, 'the bottling belt transports fruit')
  const right = emptyInput()
  right.held.right = true
  for (let i = 0; i < 3000 && !pressroom.locked; i++) pressroom.update(right)
  assert.equal(pressroom.mode, 'play')
  assert.ok(pressroom.locked)
  assert.equal(pressroom.boltsOpened, 2)
  assert.ok(pressroom.checkpoints[0]?.reached)
  assert.equal(pressroom.boss?.name, 'Old Pulpjaw')
  assert.equal(pressroom.boss?.hp, 3)
  assert.ok(!nodeReachable('3-4', pressroom.progress))
}

assert.ok(nodeBuilt(mapNode('3-h')))
assert.equal(optionalCourseAtNode('3-h')?.name, 'Hollow Cider House')
assert.equal(stageNode('3-h')?.id, '3-h')
assert.ok(!nodeReachable('3-3', { done: ['3-1', '3-2'] }))
assert.ok(nodeReachable('3-3', { done: ['3-1', '3-2', '3-h'] }))

assert.ok(nodeBuilt(mapNode('2-h')))
assert.equal(optionalCourseAtNode('2-h'), LIGHTHOUSE_HUSH)
assert.equal(stageNode('2-h')?.id, '2-h')
assert.ok(GEAR_COURSE_CODES.includes('2-h'))
assert.ok(!nodeReachable('2-4', { done: ['2-1', '2-2', '2-3'] }))
assert.ok(nodeReachable('2-4', { done: ['2-1', '2-2', '2-3', '2-h'] }))

function lighthouseRoomContains(run: PlumberRun, index: number) {
  const room = LIGHTHOUSE_HUSH.mazeRooms![index]!
  return (
    run.hero.x >= room.col * TILE &&
    run.hero.x < (room.col + hushRoomWidth(room)) * TILE
  )
}

function walkLighthouse(
  run: PlumberRun,
  col: number,
  frame: (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void,
  rest: (ticks?: number) => void,
) {
  const x = (col + 0.5) * TILE
  const direction = x > run.hero.x ? 1 : -1
  const room = LIGHTHOUSE_GALLERIES.find(
    (gallery) =>
      col >= gallery.col && col < gallery.col + hushRoomWidth(gallery),
  )
  const obstacles = (room?.hops ?? []).map(
    (hop) => (room!.col + hop) * TILE + TILE / 2,
  )
  let hold = 0
  for (let i = 0; i < (room ? 12000 : 300); i++) {
    const error = x - run.hero.x - run.hero.vx * (room ? 4 : 3)
    if (Math.abs(error) < 2 && (!room || run.ground)) break
    const held: ArcadeButton[] = []
    if (room) {
      if (error > 3) held.push('right')
      if (error < -3) held.push('left')
    } else held.push(error > 0 ? 'right' : 'left')
    const approach = obstacles.some((obstacle) => {
      const distance = (obstacle - run.hero.x) * direction
      return distance >= 0 && distance < 42
    })
    const jump = hold === 0 && run.ground && approach
    if (jump) hold = 24
    if (hold > 0) {
      held.push('a')
      hold--
    }
    frame(held, jump ? ['a'] : [])
  }
  rest()
  assert.ok(Math.abs(run.hero.x - x) < 8, 'reaches tile ' + col)
  assert.ok(run.ground)
}

// Real-input tour through the six lens chambers, including both long wings.
{
  const rooms = LIGHTHOUSE_HUSH.mazeRooms!
  const lighthouse = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: LIGHTHOUSE_HUSH },
  )
  let frames = 0
  let galleryTicks = 0
  function frame(held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) {
    frames++
    const input = emptyInput()
    for (const key of held) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    lighthouse.update(input)
  }
  function rest(ticks = 24) {
    for (let i = 0; i < ticks; i++) frame()
  }
  function walk(col: number) {
    walkLighthouse(lighthouse, col, frame, rest)
  }
  function door(room: number, side: 'left' | 'right') {
    walk(rooms[room]!.col + hushDoorOffset(rooms[room]!, side))
    frame(['down'], ['down'])
    rest()
  }
  rest()
  walk(10)
  assert.equal(lighthouse.power, 'bottled-storm')
  for (const [index, room] of rooms.entries()) {
    const forward = room.drip
    const back = forward === 'right' ? 'left' : 'right'
    assert.equal(lighthouse.hushDripNow(index), back)
    const gallery = hushRoomWidth(room) > 24
    const started = frames
    if (!gallery) {
      door(index, forward)
      assert.ok(lighthouseRoomContains(lighthouse, index))
    }
    walk(room.col + 12)
    frame(['right'])
    rest()
    frame([], ['x'])
    rest(30)
    assert.equal(lighthouse.hushDripNow(index), forward, 'storm turns lens')
    if (index === 2) {
      const lamp = LIGHTHOUSE_HUSH.wildwater!
      assert.equal(lamp.name, 'Lamp Out')
      walk(64)
      frame(['down'], ['down'])
      rest()
      assert.equal(lighthouse.hero.x, 100 * TILE + TILE / 2)
      assert.equal(lighthouse.darknessActive, false)
      assert.equal(
        lighthouse.foes.filter((foe) => foe.wallpaperShade).length,
        0,
      )
      walk(lamp.tap.col)
      frame([], ['x'])
      assert.ok(lighthouse.lampOutActive)
      assert.ok(lighthouse.darknessActive)
      const shades = lighthouse.foes.filter((foe) => foe.wallpaperShade)
      assert.equal(shades.length, 2)
      const home = shades[0]!.x
      rest(20)
      assert.ok(shades[0]!.x < home, 'standing still releases a shade')
      walk(108)
      for (let i = 0; i < 100 && lighthouse.hero.y + HERO_TALL > 15 * TILE; i++)
        frame(['up'])
      assert.ok(lighthouse.ground)
      assert.equal(lighthouse.hero.y + HERO_TALL, 15 * TILE)
      walk(lamp.pearl.col)
      assert.ok(lighthouse.pearls.has('2-h'))
      assert.ok(WILDWATER_COURSE_CODES.includes('2-h'))
      assert.deepEqual(
        readPlumberFile({
          v: 3,
          active: 0,
          slots: [
            {
              heroine: 3,
              stage: 4,
              node: '2-h',
              score: 0,
              lives: 3,
              tokens: 0,
              pearls: ['2-h'],
            },
            null,
            null,
          ],
        }).slots[0]?.pearls,
        ['2-h'],
      )
      assert.equal(lighthouse.lampOutActive, false)
      assert.equal(lighthouse.darknessActive, false)
      assert.equal(
        lighthouse.foes.filter((foe) => foe.wallpaperShade).length,
        0,
      )
      walk(109)
      for (
        let i = 0;
        i < 180 &&
        !(lighthouse.ground && lighthouse.hero.y + HERO_TALL === 21 * TILE);
        i++
      )
        frame(['left'])
      walk(100)
      frame(['down'], ['down'])
      rest()
      assert.equal(lighthouse.hero.x, 64 * TILE + TILE / 2)
      assert.equal(lighthouse.deaths, 0)
      // Returning from the cellar resets the beam to the room's entry state.
      // Turn it again before taking the onward door.
      walk(room.col + 12)
      frame(['right'])
      rest()
      frame([], ['x'])
      rest(30)
      assert.equal(lighthouse.hushDripNow(index), forward)
    }
    if (index < rooms.length - 1) {
      door(index, forward)
      assert.ok(lighthouseRoomContains(lighthouse, index + 1))
      if (gallery) galleryTicks += frames - started
    } else {
      const stair = LIGHTHOUSE_HUSH.lighthouseStair!
      for (const step of stair.steps)
        assert.equal(lighthouse.solidAt(step.from, step.row), SOLID_LEDGE)
      rest(stair.ticks)
      assert.equal(lighthouse.lensStairUntil, 0)
      for (const step of stair.steps)
        assert.equal(lighthouse.solidAt(step.from, step.row), 0)
      door(index, forward)
      assert.equal(
        lighthouse.mode,
        'play',
        'floor exit cannot bypass the stair',
      )
      // A new turn recreates the steps even on the return-facing sweep;
      // the next forward sweep refreshes the entire two-second window.
      walk(room.col + 12)
      frame(['right'])
      rest()
      frame([], ['x'])
      rest(30)
      rest(20)
      frame([], ['x'])
      for (let i = 0; i < 30 && lighthouse.hushDripNow(index) !== forward; i++)
        frame()
      assert.equal(lighthouse.hushDripNow(index), forward)
      assert.ok(lighthouse.lensStairUntil > lighthouse.tick)
      function hop(col: number, row: number) {
        const target = (col + 0.5) * TILE
        for (let i = 0; i < 65; i++) {
          const error = target - lighthouse.hero.x - lighthouse.hero.vx * 5
          const held: ArcadeButton[] = ['a']
          if (error > 3) held.push('right')
          if (error < -3) held.push('left')
          frame(held, i === 0 ? ['a'] : [])
          if (i > 0 && lighthouse.ground) break
        }
        assert.equal(lighthouse.hero.y + HERO_TALL, row * TILE)
      }
      hop(82, 18)
      hop(room.col + HUSH_DOOR_OFFSETS[forward], 15)
      assert.ok(lighthouse.lensStairUntil > lighthouse.tick)
      frame(['down'], ['down'])
      assert.ok(lighthouse.cleared.includes('2-h'))
    }
  }
  assert.ok(lighthouse.checkpoints[0]?.reached, 'keeper study checkpoint')
  assert.equal(lighthouse.deaths, 0)
  assert.ok(galleryTicks >= 3000, 'both long wings must be traversed')
  console.log(
    `Lighthouse Hush scripted clear with cellar: ${(frames / 60).toFixed(1)}s; wings ${(galleryTicks / 60).toFixed(1)}s`,
  )
}

// The Lighthouse secret: the Lantern Gallery's third beam turn unseals the
// roof hatch, and the rungs climb past the lamp to the Bypass Valve (⇢ sky-1).
{
  assert.ok(SECRET_EXITS_READY.has('2-h'))
  const hatch = LIGHTHOUSE_HUSH.lighthouseHatch!
  const rooms = LIGHTHOUSE_HUSH.mazeRooms!
  const gallery = rooms[hatch.room]!
  const run = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: LIGHTHOUSE_HUSH },
  )
  function frame(held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) {
    const input = emptyInput()
    for (const key of held) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    run.update(input)
  }
  function rest(ticks = 24) {
    for (let i = 0; i < ticks; i++) frame()
  }
  function walk(col: number) {
    walkLighthouse(run, col, frame, rest)
  }
  function door(room: number, side: 'left' | 'right') {
    walk(rooms[room]!.col + hushDoorOffset(rooms[room]!, side))
    frame(['down'], ['down'])
    rest()
  }
  function stormLens(room: number) {
    walk(rooms[room]!.col + 12)
    frame(['right'])
    rest()
    frame([], ['x'])
    rest(30)
  }
  function climb(ticks: number) {
    for (let i = 0; i < ticks; i++) frame(['up'])
    rest()
  }
  rest()
  walk(10)
  for (let index = 0; index < hatch.room; index++) {
    stormLens(index)
    door(index, rooms[index]!.drip)
  }
  assert.ok(lighthouseRoomContains(run, hatch.room))
  const floorY = run.hero.y
  // Sealed: the rungs end under the roof and she cannot get out.
  walk(hatch.col)
  climb(240)
  assert.ok(run.hero.y >= (hatch.row + 1) * TILE, 'hatch holds her inside')
  frame([], ['a'])
  rest(60)
  assert.equal(run.hero.y, floorY)
  // Two turns are not enough; the third opens the hatch.
  stormLens(hatch.room)
  stormLens(hatch.room)
  assert.equal(run.lighthouseHatchOpen, false)
  stormLens(hatch.room)
  assert.equal(run.lighthouseHatchOpen, true)
  // Gallery doors still follow the beam: three turns lights the way onward.
  assert.equal(run.hushDripNow(hatch.room), gallery.drip)
  walk(hatch.col)
  climb(320)
  assert.ok(run.hero.y < hatch.row * TILE, 'stands on the lantern roof')
  assert.ok(run.ground)
  const tokens = run.tokens
  walk(LIGHTHOUSE_HUSH.secretExit!.col)
  assert.ok(run.tokens > tokens, 'gallery token trail')
  frame(['down'], ['down'])
  assert.equal(run.mode, 'clear', 'deliberate Bypass Valve clear')
  assert.equal(run.clearedExit, 'secret')
  assert.ok(run.cleared.includes('2-h'))
  assert.equal(run.deaths, 0)
}
