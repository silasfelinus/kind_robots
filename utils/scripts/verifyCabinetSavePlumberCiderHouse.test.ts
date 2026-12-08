// Save the Plumber 3-h Hollow Cider House (GEN2-WORLDS.md; conductor
// save-the-plumber t-042), a Hush House whose doors ferment: a door changes
// where it leads whenever a teacup haunt passes through it. She follows the
// chipped cup through four teaching rooms, three long sealed galleries where
// a decoy cup chases her to the far door, and the Test, a six-door chase in
// which the decoy dives through each door after the guide to scramble it.
// The Vat Room holds the checkpoint and the Bubbling Over Wildwater; the
// chipped cup's one detour per life opens the attic still hatch to the Gear.
// Every beat below is driven by real button frames from the 3-h map node or
// a fresh run: no teleport, fixture or injected clear.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  CIDER_ATTIC,
  CIDER_CHASE_CROSSING,
  CIDER_CHASE_LAG,
  CIDER_DECOY_CROSSING,
  CIDER_GALLERIES,
  CIDER_GUIDE_CROSSING,
  GEAR_COURSE_CODES,
  HOLLOW_CIDER_HOUSE,
  HUSH_FLOOR_ROW,
  SOLID_WATER,
  TILE,
  WILDWATER_COURSE_CODES,
  enclosedPipeRooms,
  hushRoomWidth,
  optionalCourse,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  CIDER_IN_ATTIC,
  CIDER_OUTSIDE,
  HERO_TALL,
  PlumberRun,
  createSavePlumberPreview,
} from '../arcade/games/savePlumberPreview'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import { emptyInput } from '../arcade/types'
import {
  CIDER_ROOM_LIST,
  CIDER_TEST_ROOMS,
  ciderDoorCol,
  ciderEntryX,
  ciderPilot,
  ciderRoomOf,
} from './savePlumberCiderHouseRoute'

const def = HOLLOW_CIDER_HOUSE
const rooms = CIDER_ROOM_LIST
const code = def.code
const worldOne = ['1-1', '1-2', '1-h', '1-3', '1-f', '1-4', '1-castle']
const worldTwo = ['2-1', '2-2', '2-3', '2-h', '2-4', '2-f', '2-castle']
const before = [...worldOne, ...worldTwo, '3-1', '3-2']
const feet = (run: PlumberRun) => Math.round(run.hero.y + HERO_TALL)

// --- The authored house -----------------------------------------------------
assert.equal(optionalCourse(code), def)
assert.equal(optionalCourseAtNode('3-h'), def)
assert.equal(stageNode(code)?.id, '3-h')
assert.ok(nodeBuilt(mapNode('3-h')))
assert.ok(GEAR_COURSE_CODES.includes(code))
assert.ok(WILDWATER_COURSE_CODES.includes(code))
assert.ok(def.fermentDoors)
assert.equal(rooms.length, 13)
assert.deepEqual(
  rooms.slice(0, 4).map((room) => room.name),
  ['Orchard Vestibule', 'Fermentation Hall', 'Vat Room', 'Cider Still Passage'],
)
assert.deepEqual(
  rooms.slice(4, 7).map((room) => room.name),
  CIDER_GALLERIES.map((gallery) => gallery.name),
)
for (const gallery of CIDER_GALLERIES) {
  assert.ok(gallery.sealed && !gallery.chase, gallery.name + ' is sealed')
  assert.ok(hushRoomWidth(gallery) >= 300, gallery.name + ' is a long gallery')
  assert.ok(gallery.barrels.length >= 7, gallery.name + ' has furniture')
}
assert.equal(CIDER_TEST_ROOMS.length, 6, 'a six-door chase')
assert.deepEqual(CIDER_TEST_ROOMS, [7, 8, 9, 10, 11, 12], 'the chase ends it')
for (const index of CIDER_TEST_ROOMS) assert.ok(rooms[index]!.sealed)
const flat = def.rows.join('')
assert.equal(flat.split('@').length - 1, 1, 'one start')
assert.equal(flat.split('*').length - 1, 1, 'one Golden Gear')
assert.equal(flat.split('K').length - 1, 1, 'one checkpoint')
assert.equal(flat.split('G').length - 1, 0, 'no goal valve: doors only')
assert.equal(def.secretExit, undefined, 'normal exit only')
assert.ok(def.rows.every((line) => line.length === def.rows[0]!.length))
const vat = rooms[2]!
assert.equal(vat.name, 'Vat Room')
const checkpointCol = def.rows[20]!.indexOf('K')
assert.ok(checkpointCol > vat.col && checkpointCol < vat.col + 23)
// The attic still: an enclosed pipe room reached only by the Still Passage
// hatch, holding the Gear above its ladder and an open mash vat.
const parsed = parseStage(def)
const attic = enclosedPipeRooms(parsed)
assert.equal(attic.length, 1, 'the attic still is the one sealed pipe room')
assert.equal(parsed.doors.length, 2, 'the hatch and its return pipe only')
assert.deepEqual(
  parsed.doors.map((door) => door.col).sort((a, b) => a - b),
  [CIDER_ATTIC.hatch, CIDER_ATTIC.pipe],
)
const passage = rooms[CIDER_ATTIC.room]!
assert.equal(passage.name, 'Cider Still Passage')
assert.ok(
  CIDER_ATTIC.hatch > passage.col && CIDER_ATTIC.hatch < passage.col + 23,
)
assert.deepEqual(def.ciderDetour, {
  room: CIDER_ATTIC.room,
  hatch: CIDER_ATTIC.hatch,
  ticks: 300,
})
const gearX = (CIDER_ATTIC.gear.col + 0.5) * TILE
assert.ok(gearX > attic[0]!.left && gearX < attic[0]!.right)
for (let col = CIDER_ATTIC.vat.from; col <= CIDER_ATTIC.vat.to; col++)
  assert.equal(def.rows[HUSH_FLOOR_ROW]![col], 'w', 'the mash vat is open')
for (const room of rooms)
  assert.ok(
    gearX < room.col * TILE || gearX >= (room.col + hushRoomWidth(room)) * TILE,
    'the Gear is in no maze room',
  )

const options = (resume?: unknown) => ({
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
  ...(resume ? { resume } : {}),
})
function press(run: PlumberRun, button: 'start' | 'a') {
  const input = emptyInput()
  input.pressed[button] = true
  run.update(input)
}

/** A save standing on the 3-h map node walks into the house. */
function enterFromNode(extra: Record<string, unknown> = {}) {
  const run = createSavePlumberPreview(
    options({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 3,
          stage: CAMPAIGN.findIndex((course) => course.code === '3-2') + 1,
          node: '3-h',
          done: before,
          score: 0,
          lives: 5,
          tokens: 0,
          ...extra,
        },
        null,
        null,
      ],
    }),
  )
  press(run, 'start')
  press(run, 'a')
  assert.equal(run.mode, 'map')
  assert.equal(run.mapNodeId, '3-h')
  if (!run.done.has('3-h'))
    assert.ok(!nodeReachable('3-3', run.progress), '3-3 waits on the house')
  press(run, 'a')
  press(run, 'a')
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, code)
  return run
}

// A stand-in canvas: the cups are code-drawn, recording the colours used.
const styles = new Set<string>()
const canvas = new Proxy(
  {},
  {
    get(_target, key) {
      if (key === 'measureText') return () => ({ width: 10 })
      if (key === 'createLinearGradient' || key === 'createRadialGradient')
        return () => ({ addColorStop() {} })
      return () => {}
    },
    set(_target, key, value) {
      if (key === 'fillStyle') styles.add(String(value))
      return true
    },
  },
) as unknown as CanvasRenderingContext2D
function drawsChippedCup(run: PlumberRun) {
  styles.clear()
  run.render(canvas)
  return styles.has('#f8c76f') && styles.has('#3d3354')
}

function freshRun() {
  const run = new PlumberRun(options(), { customLevel: def })
  const pilot = ciderPilot(run)
  pilot.rest(2)
  return { run, pilot }
}

/** Run back to the map after a clear. */
function toMap(run: PlumberRun) {
  for (let i = 0; i < 1200 && String(run.mode) !== 'map'; i++)
    run.update(emptyInput())
  assert.equal(run.mode, 'map')
}

// --- Main route: the expert real-input clear from the map node --------------
{
  const run = enterFromNode()
  // Each time the cup changes room: did it pass through a door, lighting
  // that door to where it went, and was she still behind it?
  const crossings: { room: number; to: number; heroRoom: number }[] = []
  const rejoins: number[] = []
  let cupRoom = run.ciderHaunts!.chipped.room
  let cupGoal = run.ciderHaunts!.chipped.goal
  const pilot = ciderPilot(run, () => {
    const chipped = run.ciderHaunts!.chipped
    if (chipped.room !== cupRoom) {
      const side = cupGoal === 'left' || cupGoal === 'right' ? cupGoal : null
      const to = chipped.room === CIDER_OUTSIDE ? 'normal' : chipped.room
      if (side && run.ciderDoor(cupRoom, side) === to)
        crossings.push({
          room: cupRoom,
          to: chipped.room,
          heroRoom: ciderRoomOf(run),
        })
      else rejoins.push(chipped.room)
      cupRoom = chipped.room
    }
    cupGoal = chipped.goal
  })
  const start = run.tick
  pilot.toExit()
  assert.equal(run.mode, 'clear')
  assert.equal(run.clearedExit, 'normal', 'the house clears by its normal exit')
  const seconds = (run.tick - start) / 60
  const stats = pilot.stats
  assert.equal(run.deaths, 0)
  assert.ok(run.checkpoints[0]?.reached, 'the Vat Room checkpoint')
  assert.ok(seconds >= 100 && seconds <= 130, 'expert route length ' + seconds)
  assert.ok(
    stats.galleryTicks >= 4500,
    'the three galleries are run end to end',
  )
  assert.ok(stats.jumps >= 35, 'barrels and mash vats jumped')
  assert.equal(stats.chaseDoors, 6, 'six Test doors')
  // She dove through each Test door after the guide and before the decoy,
  // which then scrambled it behind her.
  for (const margin of stats.chaseMargins.slice(0, 5))
    assert.ok(margin > 0 && margin <= CIDER_CHASE_LAG, 'inside the window')
  // The guide travels: it passes through each sealed room's door into the
  // next room before she does, and the door it passed is the one lit.
  assert.ok(crossings.length >= 9, 'the cup goes door to door ahead of her')
  for (const step of crossings)
    assert.equal(step.heroRoom, step.room, 'she is still behind the cup')
  assert.deepEqual(
    crossings.slice(-6).map((step) => step.room),
    CIDER_TEST_ROOMS,
    'through all six Test doors',
  )
  assert.equal(crossings[crossings.length - 1]!.to, CIDER_OUTSIDE)
  // Where she outran it (the lit teaching doors), it doubled back to her.
  assert.deepEqual(rejoins, [1, 2, 3, 4])
  toMap(run)
  assert.ok(run.done.has('3-h'))
  assert.ok(nodeReachable('3-3', run.progress), 'the house opens 3-3')
  console.log(
    'Hollow Cider House (3-h) expert real-input clear:',
    JSON.stringify({
      seconds: Math.round(seconds * 10) / 10,
      deaths: run.deaths,
      galleryTicks: stats.galleryTicks,
      jumps: stats.jumps,
      chaseMargins: stats.chaseMargins.slice(0, 5),
      cupCrossings: crossings.length,
    }),
  )
}

// --- Teaching rooms: the doors ferment as the chipped cup passes ------------
{
  const { run, pilot } = freshRun()
  const { chipped } = run.ciderHaunts!
  assert.equal(chipped.room, 0)
  assert.equal(run.ciderLive(0), 'right', 'the vestibule starts lit right')
  assert.equal(chipped.goal, 'left', 'the cup heads for the other door')
  pilot.rest(CIDER_GUIDE_CROSSING + 10)
  assert.equal(run.ciderLive(0), 'left', 'the cup passing ferments the door')
  assert.equal(run.ciderDoor(0, 'right'), 0, 'the old door is stale')
  assert.equal(chipped.room, 1, 'the cup travelled into the next room')
  assert.equal(chipped.x, ciderEntryX(1), 'and waits at its entry')
  pilot.walk(ciderDoorCol(0, 'right'))
  pilot.down()
  assert.equal(run.hero.x, ciderEntryX(0), 'the stale door loops back')
  assert.equal(chipped.room, 0, 'the cup doubles back for her')
  assert.equal(chipped.goal, 'right', 'and ferments the room again')
  pilot.rest(CIDER_DECOY_CROSSING + 2)
  assert.ok(run.ciderCue(0).decoyScrambled)
  assert.equal(run.ciderLive(0), 'right')
  pilot.leaveRoom(0)
  assert.equal(chipped.room, 1, 'she followed it into the Fermentation Hall')
  assert.equal(ciderRoomOf(run), 1)
  // The decoy rewires the other door: two rooms back instead of one.
  pilot.leaveRoom(1)
  pilot.rest(CIDER_DECOY_CROSSING + 2)
  const live = run.ciderLive(2)!
  const wrong = live === 'left' ? 'right' : 'left'
  assert.equal(run.ciderDoor(2, wrong), 0, 'the decoy scrambled it')
  pilot.walk(ciderDoorCol(2, wrong))
  pilot.down()
  assert.equal(run.hero.x, ciderEntryX(0), 'the decoy rewires the false door')
  assert.equal(run.deaths, 0)
}

// --- Galleries: the decoy chases her down the gallery ----------------------
{
  const { run, pilot } = freshRun()
  for (let index = 0; index < 4; index++) pilot.leaveRoom(index)
  const index = 4
  const gallery = rooms[index]!
  assert.equal(ciderRoomOf(run), index)
  assert.equal(run.ciderLive(index), null, 'no gallery door leads on yet')
  const { chipped, decoy } = run.ciderHaunts!
  assert.equal(chipped.goal, gallery.drip, 'the cup flies for the far door')
  assert.equal(decoy.goal, gallery.drip, 'the decoy chases it there')
  // Diving back through the near door only loops back.
  const near = gallery.drip === 'right' ? 'left' : 'right'
  assert.equal(run.ciderDoor(index, near), index - 1)
  // Standing still, the cup lights the far door but the decoy gets there too.
  const lit = pilot.waitFor(() => run.ciderLive(index) !== null, 3000)
  assert.equal(run.ciderLive(index), gallery.drip)
  pilot.waitFor(() => run.ciderLive(index) === null, 3000)
  assert.ok(pilot.stats.frames > lit, 'the decoy arrives after the cup')
  assert.equal(run.ciderDoor(index, gallery.drip), index - 2)
  pilot.walk(ciderDoorCol(index, gallery.drip))
  pilot.down()
  assert.equal(run.hero.x, ciderEntryX(index - 2), 'a dawdler is sent back')
  assert.equal(run.deaths, 0)
}

// --- Test: the six-door chase ----------------------------------------------
{
  const { run, pilot } = freshRun()
  for (let index = 0; index < 7; index++) pilot.leaveRoom(index)
  const first = CIDER_TEST_ROOMS[0]!
  assert.equal(ciderRoomOf(run), first)
  const { chipped, decoy } = run.ciderHaunts!
  let side = chipped.goal as 'left' | 'right'
  assert.equal(side, rooms[first]!.drip)
  assert.equal(decoy.goal, side, 'the decoy trails the cup to its door')
  assert.ok(decoy.trail)
  assert.equal(decoy.end, chipped.end + CIDER_CHASE_LAG)
  // Too early: before the cup passes, its door still loops back.
  pilot.walk(ciderDoorCol(first, side))
  assert.equal(run.ciderLive(first), null)
  pilot.down()
  assert.equal(run.hero.x, ciderEntryX(first - 1), 'diving early loops back')
  // The cup doubles back into the gallery and, its far door already lit,
  // ferments the near one instead: a short way back into the chase.
  const near = rooms[first - 1]!.drip === 'right' ? 'left' : 'right'
  assert.equal(chipped.room, first - 1)
  assert.equal(chipped.goal, near)
  pilot.leaveRoom(first - 1)
  assert.equal(ciderRoomOf(run), first)
  // Too late: she waits at the cup's door through the whole window.
  side = chipped.goal as 'left' | 'right'
  pilot.walk(ciderDoorCol(first, side))
  pilot.waitFor(() => run.ciderLive(first) === side, 200)
  assert.equal(decoy.room, first, 'the decoy is a beat behind the cup')
  assert.ok(drawsChippedCup(run), 'the chipped cup is drawn in the chase')
  const window = pilot.waitFor(() => run.ciderLive(first) === null, 200)
  assert.ok(window > 0 && window <= CIDER_CHASE_LAG, 'the window closes')
  assert.equal(run.ciderDoor(first, side), first - 2, 'scrambled two back')
  assert.equal(decoy.room, first + 1, 'the decoy chases the cup on')
  assert.equal(decoy.goal, chipped.goal)
  // The chase never waits for her: the cup crosses every Test door in turn.
  const path: number[] = []
  for (let i = 0; i < 5 * CIDER_CHASE_CROSSING + 10; i++) {
    pilot.frame()
    if (path[path.length - 1] !== chipped.room) path.push(chipped.room)
  }
  assert.deepEqual(
    path,
    [first + 1, first + 2, first + 3, first + 4, first + 5, CIDER_OUTSIDE],
    'the cup flies on through the Test and out of the house',
  )
  for (const index of CIDER_TEST_ROOMS.slice(1))
    assert.equal(run.ciderLive(index), null, 'each door scrambled behind it')
  pilot.down()
  assert.equal(run.hero.x, ciderEntryX(first - 2), 'a late dive is sent back')
  // Following properly from there, the chase replays and the house still
  // clears only by its normal exit.
  pilot.toExit()
  assert.equal(run.mode, 'clear')
  assert.equal(run.clearedExit, 'normal')
  assert.equal(pilot.stats.chaseDoors, 6)
  assert.equal(run.deaths, 0)
}

// --- Gear: the chipped cup's one detour past the attic still ---------------
{
  const { run, pilot } = freshRun()
  for (let index = 0; index < 3; index++) pilot.leaveRoom(index)
  const { chipped } = run.ciderHaunts!
  assert.equal(chipped.goal, 'hatch', 'the cup detours to the attic hatch')
  // Before the cup dips through, the hatch is sealed.
  pilot.walk(CIDER_ATTIC.hatch)
  assert.equal(run.ciderHatchOpen, false)
  const atHatch = run.hero.x
  pilot.down()
  pilot.rest(2)
  assert.equal(run.hero.x, atHatch, 'the sealed hatch does not carry her')
  assert.equal(ciderRoomOf(run), CIDER_ATTIC.room)
  pilot.waitFor(() => run.ciderHatchOpen, 200)
  assert.equal(chipped.room, CIDER_IN_ATTIC, 'the cup went up into the attic')
  // She does not follow: it gives up, comes back out and the hatch seals.
  pilot.waitFor(() => chipped.room !== CIDER_IN_ATTIC, 400)
  assert.equal(run.ciderHatchOpen, false)
  assert.ok(run.ciderDetourDone)
  assert.equal(chipped.room, CIDER_ATTIC.room)
  pilot.down()
  pilot.rest(2)
  assert.equal(run.hero.x, atHatch, 'sealed again')
  assert.equal(ciderRoomOf(run), CIDER_ATTIC.room)
  // Only once: back through a stale door and in again, the cup goes
  // straight for a door.
  pilot.waitFor(() => run.ciderLive(CIDER_ATTIC.room) !== null, 200)
  const stale = run.ciderLive(CIDER_ATTIC.room) === 'left' ? 'right' : 'left'
  pilot.walk(ciderDoorCol(CIDER_ATTIC.room, stale))
  pilot.down()
  assert.equal(ciderRoomOf(run), CIDER_ATTIC.room - 1)
  pilot.leaveRoom(CIDER_ATTIC.room - 1)
  assert.notEqual(chipped.goal, 'hatch', 'the detour happens once')
  assert.equal(run.gears.has(code), false, 'no Gear without the detour')
}
{
  const { run, pilot } = freshRun()
  for (let index = 0; index < 3; index++) pilot.leaveRoom(index)
  const waited = pilot.followDetour()
  assert.ok(waited > 0, 'she waited for the cup to open the hatch')
  assert.ok(run.ciderFollowedDetour, 'she followed it up')
  assert.ok(run.gears.has(code), 'the attic Gear by ladder and ledge')
  assert.ok(run.ciderDetourDone)
  assert.equal(run.ciderHatchOpen, false, 'the cup followed her out')
  assert.equal(run.ciderHaunts!.chipped.room, CIDER_ATTIC.room)
  pilot.toExit()
  assert.equal(run.mode, 'clear')
  assert.equal(run.clearedExit, 'normal')
  assert.equal(run.deaths, 0)
}

// --- Respawn and revisit: die in the attic after the Gear, come back --------
{
  const run = enterFromNode()
  let collected = 0
  const pilot = ciderPilot(run, () => {
    if (run.gearFlash === 120) collected++
  })
  for (let index = 0; index < 3; index++) pilot.leaveRoom(index)
  pilot.walk(CIDER_ATTIC.hatch)
  pilot.waitFor(() => run.ciderHatchOpen, 200)
  pilot.down()
  pilot.rest(2)
  pilot.climbForGear()
  assert.ok(run.gears.has(code), 'Gear taken')
  assert.equal(collected, 1)
  assert.equal(run.ciderHaunts!.chipped.room, CIDER_IN_ATTIC)
  assert.ok(drawsChippedCup(run), 'the cup circles the attic Gear')
  // Back up the ladder, she steps off its top rung into the mash vat.
  pilot.walk(CIDER_ATTIC.ladder)
  for (let i = 0; i < 120 && feet(run) > CIDER_ATTIC.ledge.row * TILE; i++)
    pilot.frame(['up'])
  pilot.rest(4)
  for (let i = 0; i < 200 && run.mode === 'play'; i++) pilot.frame(['left'])
  assert.equal(run.mode, 'dying', 'the mash vat drowns her')
  const col = Math.floor(run.hero.x / TILE)
  assert.ok(col >= CIDER_ATTIC.vat.from && col <= CIDER_ATTIC.vat.to)
  assert.equal(run.solidAt(col, HUSH_FLOOR_ROW), SOLID_WATER)
  for (let i = 0; i < 300 && String(run.mode) !== 'play'; i++)
    run.update(emptyInput())
  assert.equal(String(run.mode), 'play')
  assert.equal(run.deaths, 1)
  assert.equal(run.hero.x, (checkpointCol + 0.5) * TILE, 'respawn at the vats')
  assert.equal(ciderRoomOf(run), 2)
  assert.ok(run.gears.has(code), 'the Gear stays on the file')
  assert.equal(run.gear?.taken, true, 'and stays collected in the attic')
  assert.equal(run.ciderDetourDone, false, 'a new life, a new detour')
  assert.equal(run.ciderHatchOpen, false)
  // Revisit: the cup rejoins her, detours again and she climbs back up to
  // the empty Gear spot, then follows the cup out to the normal exit.
  pilot.rest(2)
  assert.equal(run.ciderHaunts!.chipped.room, 2, 'the cup rejoins her')
  pilot.leaveRoom(2)
  pilot.followDetour()
  assert.ok(run.ciderFollowedDetour)
  assert.equal(collected, 1, 'a taken Gear is not collected twice')
  pilot.toExit()
  assert.equal(run.mode, 'clear')
  assert.equal(run.clearedExit, 'normal')
  assert.equal(run.deaths, 1)
  toMap(run)
  assert.ok(run.done.has('3-h') && run.gears.has(code))
}
{
  // A later visit from the map with the Gear already on the file.
  const run = enterFromNode({ gears: [code], done: [...before, '3-h'] })
  assert.equal(run.gear?.taken, true)
  let collected = 0
  const pilot = ciderPilot(run, () => {
    if (run.gearFlash === 120) collected++
  })
  for (let index = 0; index < 3; index++) pilot.leaveRoom(index)
  pilot.followDetour()
  assert.equal(collected, 0, 'the revisit finds the Gear spot empty')
  pilot.toExit()
  assert.equal(run.clearedExit, 'normal')
  assert.equal(run.deaths, 0)
  toMap(run)
  assert.ok(run.gears.has(code))
}

console.log(
  'Hollow Cider House (3-h): ferment doors, galleries, six-door chase, attic Gear detour, respawn and revisit OK',
)
