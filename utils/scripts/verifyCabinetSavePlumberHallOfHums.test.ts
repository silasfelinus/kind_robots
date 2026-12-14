// Real-input regression for Save the Plumber 6-h Hall of Hums (conductor
// save-the-plumber t-068, GEN2-WORLDS.md 6-h). A Hush House where every door
// hums a pitch: the door that answers the note the chipped haunt sings leads
// on, the other loops back a room. Quiet floors wake the wallpaper shades
// asleep over them unless she crouch-walks. Mid: the Organ Alcove checkpoint.
// Sub: the whispering gallery, by the Wallpaper Gallery's floor pipe, with the
// Bottled Storm and the Gear. Secret (to sky-4): the Listening Room's left
// wall gives no echo, and a Bottled Storm gust breaks it open on the Bypass
// Valve. Wildwater, Hush Breaks: every haunt sings at once and every shade
// gives chase up the organ to the Pearl. Test: a three-note door sequence
// while a shade stalks her. Every check below plays real input frames;
// set-up teleports are named as such.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  HALL_OF_HUMS,
  HALL_OF_HUMS_NODE_ID,
  HUM,
  HUM_NOTES,
  HUM_ROOMS,
  HUSH_FLOOR_ROW,
  SOLID_BLOCK,
  TILE,
  WILDWATER_COURSE_CODES,
  enclosedPipeRooms,
  hushDoorOffset,
  hushRoomWidth,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  HUM_STALK_DELAY,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import {
  SECRET_EXITS_READY,
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import { PLUMBER_ACTION_CUES } from '../arcade/games/savePlumberMusic'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const def = HALL_OF_HUMS
const code = def.code
const stage = parseStage(def)
const rooms = HUM_ROOMS
const hall = def.humHall!
const R = HUM.rooms
type Side = 'left' | 'right'
const other = (side: Side): Side => (side === 'left' ? 'right' : 'left')

// --- The map node and the course's shape ------------------------------------
assert.equal(code, HALL_OF_HUMS_NODE_ID)
assert.equal(optionalCourseAtNode('6-h'), def, 'node 6-h plays the hall')
assert.equal(mapNode('6-h')?.kind, 'house')
assert.ok(nodeBuilt(mapNode('6-h')))
assert.equal(stageNode(code)?.id, '6-h')
assert.ok(GEAR_COURSE_CODES.includes(code))
assert.ok(WILDWATER_COURSE_CODES.includes(code))
assert.ok(SECRET_EXITS_READY.has('6-h'), 'the silent wall counts as built')
assert.ok(!nodeReachable('6-3', { done: ['6-1', '6-2'] }), '6-3 waits on it')
assert.ok(nodeReachable('6-3', { done: ['6-1', '6-2', '6-h'] }))
// The Bypass Valve warps up to sky-4, wired before sky-4 is built (as 3-3's
// secret was to sky-2): the path opens on the secret clear alone.
assert.ok(!nodeReachable('sky-4', { done: ['6-1', '6-2', '6-h'] }))
assert.ok(
  nodeReachable('sky-4', { done: ['6-1', '6-2'], secrets: ['6-h'] }),
  'the secret exit opens the warp up to sky-4',
)
assert.equal(mapNode('sky-4')?.world, mapNode('sky-2')?.world)
assert.equal(stage.spawns.filter((s) => s.kind === 'goal').length, 0)
assert.deepEqual(
  rooms.map((room) => room.name),
  [
    'Foyer',
    'Tuning Parlour',
    'Wallpaper Gallery',
    'Organ Alcove',
    'Listening Room',
    'Portrait Gallery',
    'Antechamber',
    'Score Room',
    'Coda Room',
    'Cadence Room',
  ],
)
const roomAt = (col: number) =>
  rooms.findIndex(
    (room) => col >= room.col && col < room.col + hushRoomWidth(room),
  )
const gears = stage.spawns.filter((s) => s.kind === 'gear')
assert.deepEqual(
  gears.map((s) => [s.col, s.row]),
  [[HUM.whisper.gear.col, HUM.whisper.gear.row]],
  'one Gear, on the whispering gallery ring',
)
const checkpoints = stage.spawns.filter((s) => s.kind === 'checkpoint')
assert.equal(checkpoints.length, 1)
assert.equal(roomAt(checkpoints[0]!.col), R.organ, 'the mid is the alcove')
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'power-storm').map((s) => s.col),
  [HUM.whisper.storm],
  'the Bottled Storm waits in the whispering gallery',
)
// The whispering gallery: a sealed dome beside the hall, by the floor pipe.
assert.deepEqual(
  stage.doors.map((door) => [door.col, door.row]),
  [
    [HUM.wallpaper.pipe, HUSH_FLOOR_ROW],
    [HUM.whisper.exit, HUM.whisper.floor],
  ],
)
assert.equal(roomAt(HUM.wallpaper.pipe), R.wallpaper)
const dome = enclosedPipeRooms(stage)
assert.equal(dome.length, 1)
assert.equal(dome[0]!.left, HUM.whisper.left * TILE)
// Each room's doors hum two different notes; the forward door hums the
// chipped haunt's note. The Test rooms' forward doors hum the phrase.
for (const [index, hum] of hall.hums.entries())
  assert.notEqual(hum.sing, hum.decoy, `${rooms[index]!.name} hums two notes`)
assert.equal(hall.hums.length, rooms.length)
assert.deepEqual(hall.test, [R.score, R.coda, R.cadence])
const phrase = hall.test.map((room) => hall.hums[room]!.sing)
assert.equal(new Set(phrase).size, 3, 'a three-note phrase')
for (const room of hall.test)
  assert.ok(phrase.includes(hall.hums[room]!.decoy), 'decoys from the phrase')
// The secret: the Listening Room's left wall, solid to the ceiling.
assert.equal(def.stormPanel?.col, HUM.listening.wall)
assert.equal(roomAt(HUM.listening.wall), R.listening)
assert.deepEqual(def.secretExit, { col: HUM.listening.valve, row: 20 })
for (let row = 8; row <= 20; row++)
  assert.equal(
    stage.solid[row * stage.cols + HUM.listening.wall],
    SOLID_BLOCK,
    'the silent wall seals the valve',
  )
assert.equal(hall.silentRoom, R.listening)
// Two shades (one in the parlour) sleep over every quiet floor.
for (const span of hall.quietFloors) {
  const over = hall.shades.filter(
    (shade) => shade.col >= span.from && shade.col <= span.to,
  )
  assert.ok(over.length >= 1 && over.length <= 2, 'shades over each floor')
}
assert.equal(hall.quietFloors.length, 12)
// Portrait frames hang to knee height: one row to crawl under.
for (const frame of HUM.portraits.frames)
  for (let col = frame.from; col <= frame.to; col++) {
    assert.equal(stage.solid[19 * stage.cols + col], SOLID_BLOCK)
    assert.equal(stage.solid[20 * stage.cols + col], 0, 'a crawl space')
  }
for (const name of [
  'humDoor0',
  'humSing0',
  'humShadeWake',
  'hushBreaks',
] as const)
  assert.ok(PLUMBER_ACTION_CUES[name].notes.every((note) => note.dur <= 0.5))
assert.equal(HUM_NOTES.length, 5)

// --- Real-input helpers ---------------------------------------------------
type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void
type Driver = { run: PlumberRun; step: Step }

function freshRun(sounds: string[] = []): Driver {
  const run = new PlumberRun(
    {
      rng: () => 0.5,
      sound: {
        play: (name: string) => sounds.push(name),
        playNotes: (notes) => {
          for (const [cue, effect] of Object.entries(PLUMBER_ACTION_CUES))
            if (effect.notes === notes) sounds.push(cue)
        },
      },
      demo: false,
      hiScore: 0,
    },
    { customLevel: def },
  )
  const step: Step = (held = [], pressed = []) => {
    const input = emptyInput()
    for (const key of [...held, ...pressed]) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    run.update(input)
  }
  for (let i = 0; i < 70; i++) step()
  assert.equal(run.mode, 'play')
  return { run, step }
}

/** From the map: a save standing on node 6-h, A to play it. */
function fromMap(sounds: string[] = []): Driver & { ticks: () => number } {
  const index = CAMPAIGN.findIndex((s) => s.code === '6-2')
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: index,
        node: '6-h',
        done: ['6-1', '6-2'],
        score: 0,
        lives: 3,
        tokens: 0,
      },
    ],
  })
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: {
      play: (name: string) => sounds.push(name),
      playNotes: (notes) => {
        for (const [cue, effect] of Object.entries(PLUMBER_ACTION_CUES))
          if (effect.notes === notes) sounds.push(cue)
      },
    },
    demo: false,
    hiScore: 0,
    resume: file,
  })
  const modeOf = () => run.mode as string
  let ticks = 0
  const step: Step = (held = [], pressed = []) => {
    const input = emptyInput()
    for (const key of [...held, ...pressed]) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    run.update(input)
    if (modeOf() === 'play') ticks++
  }
  step([], ['start'])
  for (let i = 0; i < 6 && modeOf() !== 'play'; i++) {
    step([], ['a'])
    for (let t = 0; t < 240 && modeOf() !== 'play'; t++) step()
  }
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, code, 'node 6-h plays the Hall of Hums')
  return { run, step, ticks: () => ticks }
}

const feetRow = (run: PlumberRun) => Math.round((run.hero.y + HERO_TALL) / TILE)
const roomOf = (run: PlumberRun) => roomAt(Math.floor(run.hero.x / TILE))
const doorCol = (index: number, side: Side) =>
  rooms[index]!.col + hushDoorOffset(rooms[index]!, side)
const HOPS: readonly number[] = [
  ...HUM.wallpaper.hops,
  ...HUM.organ.hops,
  ...HUM.portraits.hops,
]
/** Where she crouch-walks: every quiet floor and under every low portrait. */
const CROUCH = [...hall.quietFloors, ...HUM.portraits.frames]
const shades = (run: PlumberRun) =>
  run.foes.filter((foe) => foe.humShade && !foe.humShade.stalker)
const awake = (run: PlumberRun) =>
  shades(run).filter((foe) => foe.humShade!.awake).length

/** Set-up only: stand her at a column on the floor. */
function place({ run, step }: Driver, col: number, row = 21) {
  run.hero.x = (col + 0.5) * TILE
  run.hero.y = row * TILE - HERO_TALL
  run.hero.vx = run.hero.vy = 0
  for (let i = 0; i < 8; i++) step()
  assert.equal(feetRow(run), row)
}

/**
 * Walk to a column: crouch-walk (Down held) over every quiet floor and under
 * every low portrait, and hop the side tables on the plain boards. With
 * `upright` she never crouches.
 */
function walk({ run, step }: Driver, col: number, upright = false) {
  const x = (col + 0.5) * TILE
  let hold = 0
  let crouched = false
  for (let i = 0; i < 8000 && run.mode === 'play'; i++) {
    const error = x - run.hero.x - run.hero.vx * 4
    if (Math.abs(error) < 2 && run.ground) break
    const dir = error > 0 ? 1 : -1
    const held: ArcadeButton[] = []
    if (Math.abs(error) > 3) held.push(dir > 0 ? 'right' : 'left')
    const here = run.hero.x / TILE
    const crouch =
      !upright &&
      run.ground &&
      CROUCH.some(
        (span) => here + 1.5 >= span.from - 1 && here - 1.5 <= span.to + 1,
      )
    if (crouch) held.push('down')
    crouched = crouch
    const stair = HUM.wallpaper.stair
    const rises = (dir > 0 ? [0, 4, 8] : [19, 15, 11]).map(
      (k) => stair.from + k,
    )
    const hop =
      (!crouch &&
        HOPS.some((h) => {
          const ahead = ((h + 0.5) * TILE - run.hero.x) * dir
          return ahead > 0 && ahead < 42 && Math.abs((h + 0.5) * TILE - x) > 20
        })) ||
      rises.some((r) => {
        const ahead = ((r + (dir > 0 ? 0 : 1)) * TILE - run.hero.x) * dir
        return ahead > 0 && ahead < 26
      })
    const jump = hold === 0 && run.ground && hop
    if (jump) hold = 24
    if (hold > 0) {
      held.push('a')
      hold--
    }
    step(held, jump ? ['a'] : [])
  }
  for (let i = 0; i < 10 && run.mode === 'play'; i++)
    step(crouched ? ['down'] : [])
  assert.ok(
    Math.abs(run.hero.x - x) < 8,
    `reaches column ${col} (at ${(run.hero.x / TILE).toFixed(1)})`,
  )
}

/** A full jump steered to a column; true once she stands on `row`. */
function jumpTo({ run, step }: Driver, col: number, row: number): boolean {
  const x = (col + 0.5) * TILE
  for (let i = 0; i < 160 && run.mode === 'play'; i++) {
    const held: ArcadeButton[] = i === 0 || run.hero.vy < 0 ? ['a'] : []
    const error = x - run.hero.x - run.hero.vx * 5
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    step(held, i === 0 ? ['a'] : [])
    if (i > 2 && run.ground) {
      for (let k = 0; k < 6; k++) step()
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** Down at a hall door. */
function door(driver: Driver, index: number, side: Side) {
  walk(driver, doorCol(index, side))
  driver.step(['down'], ['down'])
  for (let i = 0; i < 12 && driver.run.mode === 'play'; i++) driver.step()
}

/** Wait for the chipped haunt's first note in this room. */
function listen({ run, step }: Driver, notes = 1): number[] {
  for (let i = 0; i < 400 && run.humHeard.length < notes; i++) step()
  assert.ok(run.humHeard.length >= notes, 'the chipped haunt sings')
  return run.humHeard.slice(0, notes)
}

/** The door of her room that hums `note`. */
function answering(run: PlumberRun, index: number, note: number): Side {
  const sides = (['left', 'right'] as const).filter(
    (side) => run.humDoorNote(index, side) === note,
  )
  assert.equal(sides.length, 1, 'exactly one door answers the note')
  return sides[0]!
}

/** Read a room: hear the chipped haunt, take the door that answers it. */
function readAndGo(driver: Driver, index: number): Side {
  assert.equal(roomOf(driver.run), index, `in the ${rooms[index]!.name}`)
  const [note] = listen(driver)
  const side = answering(driver.run, index, note!)
  door(driver, index, side)
  return side
}

/** Respawn after a death, back in play. */
function respawn({ run, step }: Driver) {
  for (let i = 0; i < 400 && run.mode !== 'play'; i++) step()
  assert.equal(run.mode, 'play')
}

// --- The route, room by room -------------------------------------------------
type RouteOptions = { sub?: boolean }

function foyerToOrgan(driver: Driver, options: RouteOptions = {}) {
  const { run, step } = driver
  readAndGo(driver, R.foyer)
  readAndGo(driver, R.parlour)
  assert.equal(roomOf(run), R.wallpaper)
  const [note] = listen(driver)
  const side = answering(run, R.wallpaper, note!)
  if (options.sub) {
    walk(driver, HUM.wallpaper.pipe)
    step(['down'], ['down'])
    for (let i = 0; i < 12; i++) step()
    walk(driver, HUM.whisper.storm)
    walk(driver, HUM.whisper.exit)
    step(['down'], ['down'])
    for (let i = 0; i < 12; i++) step()
    assert.equal(roomOf(run), R.wallpaper, 'back down the pipe')
  }
  door(driver, R.wallpaper, side)
  assert.equal(roomOf(run), R.organ)
}

function organToListening(driver: Driver) {
  const { run } = driver
  const [note] = listen(driver)
  const side = answering(run, R.organ, note!)
  walk(driver, HUM.organ.checkpoint - 2)
  assert.ok(run.checkpoints[0]?.reached, 'the Organ Alcove checkpoint')
  climbOrgan(driver)
  door(driver, R.organ, side)
}

/** Up the organ pipes, step by step, onto the organ loft. */
function climbOrganTo(driver: Driver, upright = true) {
  const rising = HUM.organ.pipes.slice(0, 4)
  walk(driver, rising[0]!.col + 4, upright)
  for (const pipe of rising)
    assert.ok(
      jumpTo(driver, pipe.col + 0.5, HUSH_FLOOR_ROW - pipe.height),
      `up the ${pipe.height}-tile pipe`,
    )
  const { loft } = HUM.organ
  assert.ok(jumpTo(driver, loft.to - 1, loft.row), 'onto the organ loft')
}

/** Over the organ: up to the loft, along it and off its far end. */
function climbOrgan(driver: Driver) {
  climbOrganTo(driver, false)
  const { loft } = HUM.organ
  walk(driver, loft.from + 1)
  walk(driver, loft.from - 3)
}

function listeningToTest(driver: Driver) {
  readAndGo(driver, R.listening)
  assert.equal(roomOf(driver.run), R.portraits)
  readAndGo(driver, R.portraits)
  readAndGo(driver, R.antechamber)
  assert.equal(roomOf(driver.run), R.score)
}

/** The Test: hear the phrase in the Score Room, then answer it door by door. */
function playTest(driver: Driver) {
  const { run } = driver
  const song = listen(driver, 3)
  assert.deepEqual(song, phrase, 'the Score Room haunt sings the phrase')
  for (const [k, room] of hall.test.entries()) {
    assert.equal(roomOf(run), room)
    door(driver, room, answering(run, room, song[k]!))
  }
}

/** A stand-in canvas that records the fill colours a frame uses. */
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

// --- Exit logic: the chipped haunt's note, the humming doors -----------------
{
  const sounds: string[] = []
  const driver = freshRun(sounds)
  const { run, step } = driver
  assert.equal(roomOf(run), R.foyer)
  const hum = hall.hums[R.foyer]!
  const [note] = listen(driver)
  assert.equal(note, hum.sing, 'the chipped haunt sings the Foyer note')
  assert.ok(sounds.includes(`humSing${hum.sing}`))
  for (let i = 0; i < 60; i++) step()
  assert.ok(
    sounds.includes(`humSing${hum.decoy}`),
    'the plain haunt sings the other note',
  )
  assert.deepEqual(run.humHeard, [hum.sing], 'only the chipped note counts')
  styles.clear()
  run.render(canvas)
  assert.ok(
    styles.has(HUM_NOTES[hum.sing]!.color) &&
      styles.has(HUM_NOTES[hum.decoy]!.color),
    'both door notes drawn over the doors',
  )
  const forward = answering(run, R.foyer, note!)
  assert.equal(forward, rooms[R.foyer]!.drip)
  // Each door hums its own pitch as she comes up to it.
  walk(driver, doorCol(R.foyer, other(forward)))
  assert.ok(sounds.includes(`humDoor${hum.decoy}`), 'the back door hums')
  door(driver, R.foyer, other(forward))
  assert.equal(roomOf(run), R.foyer, 'the door that does not answer loops')
  walk(driver, doorCol(R.foyer, forward))
  assert.ok(sounds.includes(`humDoor${hum.sing}`), 'the forward door hums')
  door(driver, R.foyer, forward)
  assert.equal(roomOf(run), R.parlour, 'the answering door leads on')
  // In the Tuning Parlour the wrong door sends her back a room.
  const [parlourNote] = listen(driver)
  const parlourWay = answering(run, R.parlour, parlourNote!)
  assert.notEqual(parlourWay, forward, 'not always the same side')
  door(driver, R.parlour, other(parlourWay))
  assert.equal(roomOf(run), R.foyer, 'back to the Foyer')
  readAndGo(driver, R.foyer)
  readAndGo(driver, R.parlour)
  assert.equal(roomOf(run), R.wallpaper)
  assert.equal(run.humNoises, 0)
  assert.equal(run.deaths, 0)
}

// --- Quiet floors: upright steps wake the shades, a crouch-walk does not ----
{
  const sounds: string[] = []
  const driver = freshRun(sounds)
  const { run, step } = driver
  readAndGo(driver, R.foyer)
  assert.equal(roomOf(run), R.parlour)
  const span = HUM.parlour.quiet[0]!
  assert.ok(
    run.hero.x > span.from * TILE && run.hero.x < (span.to + 1) * TILE,
    'she comes in on the parlour quiet floor',
  )
  assert.equal(awake(run), 0, 'its shade sleeps')
  for (let i = 0; i < 10; i++) step(['left'])
  assert.equal(run.humNoises, 1, 'an upright step is loud')
  assert.ok(sounds.includes('humShadeWake'))
  assert.equal(awake(run), 1, 'the parlour shade wakes')
  const hearts = run.hearts
  for (let i = 0; i < 300 && run.hearts === hearts; i++) step()
  assert.ok(run.hearts < hearts, 'the woken shade drifts to her and hurts')
  // A stomp does not pop a shade, and leaving the room lulls it back.
  door(driver, R.parlour, rooms[R.parlour]!.drip)
  assert.equal(roomOf(run), R.wallpaper)
  assert.equal(awake(run), 0, 'the house falls quiet behind her')
  assert.equal(run.deaths, 0)
}
{
  const driver = freshRun()
  const { run, step } = driver
  readAndGo(driver, R.foyer)
  walk(driver, doorCol(R.parlour, 'left'))
  assert.equal(run.humNoises, 0, 'a crouch-walk is silent')
  assert.equal(awake(run), 0)
  // Back onto the floor, stand, and hop on the spot: the landing is loud.
  walk(driver, HUM.start + 24)
  for (let i = 0; i < 6; i++) step()
  assert.equal(run.humNoises, 0, 'standing still is silent')
  step(['a'], ['a'])
  for (let i = 0; i < 80 && !(i > 3 && run.ground); i++) step(['a'])
  for (let i = 0; i < 4; i++) step()
  assert.equal(run.humNoises, 1, 'a landing on a quiet floor wakes it')
  assert.equal(awake(run), 1)
}

// --- Sub: the whispering gallery, the Bottled Storm and the Gear ------------
{
  const driver = freshRun()
  const { run, step } = driver
  readAndGo(driver, R.foyer)
  readAndGo(driver, R.parlour)
  walk(driver, HUM.wallpaper.pipe)
  step(['down'], ['down'])
  for (let i = 0; i < 12; i++) step()
  assert.equal(run.hero.x, (HUM.whisper.exit + 0.5) * TILE, 'up the pipe')
  assert.equal(run.activePipeRoom?.left, HUM.whisper.left * TILE)
  assert.equal(roomOf(run), -1, 'outside the humming rooms')
  styles.clear()
  run.render(canvas)
  walk(driver, HUM.whisper.storm)
  assert.equal(run.power, 'bottled-storm', 'the whispering gallery storm')
  const tokens = run.tokens
  const { ladder } = HUM.whisper
  walk(driver, ladder.col)
  step(['up'])
  assert.ok(run.climbing, 'she takes the gallery ladder')
  for (let i = 0; i < 400 && !(run.ground && !run.climbing); i++) step(['up'])
  assert.equal(feetRow(run), ladder.top, 'up to the gallery ring')
  walk(driver, HUM.whisper.gear.col)
  assert.ok(run.gears.has(code), 'the whispering gallery Gear')
  assert.ok(run.tokens > tokens, 'ring tokens')
  walk(driver, HUM.whisper.left + 1)
  walk(driver, HUM.whisper.exit)
  step(['down'], ['down'])
  for (let i = 0; i < 12; i++) step()
  assert.equal(run.hero.x, (HUM.wallpaper.pipe + 0.5) * TILE, 'back down')
  assert.equal(roomOf(run), R.wallpaper)
  assert.equal(run.power, 'bottled-storm', 'the storm comes along')
  assert.equal(run.deaths, 0)
}

// --- Secret, from the map: the silent wall and the Bypass Valve to sky-4 ----
{
  const driver = fromMap()
  const { run, step } = driver
  foyerToOrgan(driver, { sub: true })
  assert.equal(run.power, 'bottled-storm')
  assert.ok(run.gears.size === 0 || !run.gears.has(code))
  organToListening(driver)
  assert.equal(roomOf(run), R.listening)
  listen(driver)
  assert.deepEqual(run.humEchoes(R.listening), ['right'], 'one silent wall')
  for (const index of rooms.keys())
    if (index !== R.listening)
      assert.deepEqual(run.humEchoes(index), ['left', 'right'])
  assert.ok(!run.stormPanelOpen, 'the wall stands')
  // Down at the wall with no storm thrown does nothing.
  walk(driver, HUM.listening.wall + 1)
  step(['down'], ['down'])
  for (let i = 0; i < 6; i++) step()
  assert.equal(run.mode, 'play')
  assert.ok(run.facing < 0, 'she faces the silent wall')
  step([], ['x'])
  for (let i = 0; i < 30 && !run.stormPanelOpen; i++) step()
  assert.ok(run.stormPanelOpen, 'a Bottled Storm gust breaks the silent wall')
  assert.ok(run.secretExitShown)
  walk(driver, HUM.listening.valve)
  step(['down'], ['down'])
  assert.equal(run.mode, 'clear', 'the Bypass Valve takes her out')
  assert.equal(run.clearedExit, 'secret')
  assert.equal(run.deaths, 0)
  assert.equal(run.humNoises, 0)
  for (let i = 0; i < 400 && run.mode !== 'map'; i++) step()
  assert.equal(run.mode, 'map', 'back on the map')
  assert.ok(run.secrets.has('6-h'))
  assert.ok(nodeReachable('sky-4', run.progress), 'the warp up to sky-4 opens')
  assert.ok(!nodeBuilt(mapNode('sky-4')), 'sky-4 itself is still to come')
  console.log(
    `Hall of Hums secret route: ${(driver.ticks() / 60).toFixed(2)} s, ${run.deaths} deaths`,
  )
}

// --- Mid: the Organ Alcove checkpoint respawn, from the map -----------------
{
  const driver = fromMap()
  const { run, step } = driver
  foyerToOrgan(driver)
  listen(driver)
  walk(driver, HUM.organ.checkpoint - 2)
  assert.ok(run.checkpoints[0]?.reached, 'the Organ Alcove checkpoint')
  // Upright on the alcove's quiet floor: its shades wake and close in.
  walk(driver, HUM.organ.quiet[0]!.to - 6, true)
  assert.ok(run.humNoises > 0 && awake(run) > 0)
  for (let i = 0; i < 2000 && run.deaths === 0; i++) step()
  assert.equal(run.deaths, 1, 'the shades wear her down')
  respawn(driver)
  assert.ok(
    Math.abs(run.hero.x - (HUM.organ.checkpoint + 0.5) * TILE) < TILE,
    'back at the Organ Alcove checkpoint',
  )
  assert.equal(roomOf(run), R.organ)
  assert.equal(awake(run), 0, 'the shades sleep again')
  organToListening(driver)
  listeningToTest(driver)
  playTest(driver)
  assert.equal(run.mode, 'clear')
  assert.equal(run.deaths, 1)
  for (let i = 0; i < 400 && (run.mode as string) !== 'map'; i++) step()
  assert.equal(run.mode, 'map')
  assert.ok(run.done.has('6-h'))
}

// --- Wildwater: Hush Breaks, a chase up the organ to the Pearl --------------
{
  const sounds: string[] = []
  const driver = freshRun(sounds)
  const { run, step } = driver
  // Set-up teleport: the Hush Breaks tap in the Organ Alcove.
  place(driver, HUM.organ.tap)
  step([], ['x'])
  assert.ok(run.wildwaterActive && run.hushBreaking, 'Hush Breaks')
  assert.ok(sounds.includes('hushBreaks'), 'every haunt sings at once')
  const chasers = run.foes.filter((foe) => foe.humShade?.chaser)
  assert.equal(chasers.length, HUM.organ.chasers.length)
  assert.equal(awake(run), shades(run).length, 'every shade in the house wakes')
  styles.clear()
  run.render(canvas)
  assert.ok(
    HUM_NOTES.every((note) => styles.has(note.color)),
    'the choir sings every note',
  )
  const start = run.tick
  const near = () =>
    Math.min(
      ...shades(run).map((foe) =>
        Math.hypot(foe.x - run.hero.x, foe.y - run.hero.y),
      ),
    )
  const before = near()
  for (let i = 0; i < 60; i++) step()
  assert.ok(near() < before, 'the shades give chase')
  // Up the organ ahead of them, to the Pearl at the far end of the loft.
  climbOrganTo(driver)
  walk(driver, HUM.organ.pearl.col, true)
  assert.ok(run.pearls.has(code), 'the Hush Breaks Pearl')
  assert.ok(!run.wildwaterActive, 'the house falls quiet on the Pearl')
  assert.ok(sounds.filter((s) => s === 'hushBreaks').length > 1)
  step()
  assert.equal(run.foes.filter((foe) => foe.humShade?.chaser).length, 0)
  assert.equal(awake(run), 0, 'every shade back asleep')
  assert.equal(run.deaths, 0)
  console.log(
    `Hush Breaks chase: ${((run.tick - start) / 60).toFixed(2)} s, ${3 - run.hearts} hits`,
  )
}

// --- Test: the three-note door sequence with a shade stalking her -----------
{
  const driver = freshRun()
  const { run, step } = driver
  // Set-up teleport: the Antechamber, the room before the Test.
  place(driver, rooms[R.antechamber]!.col + 12)
  const stalker = run.humStalker!
  for (let i = 0; i < 4; i++) step()
  assert.ok(stalker.humShade!.parked, 'no stalker before the Test')
  readAndGo(driver, R.antechamber)
  assert.equal(roomOf(run), R.score)
  assert.ok(!stalker.humShade!.parked, 'the stalker drops in after her')
  const hearts = run.hearts
  const song = listen(driver, 3)
  assert.deepEqual(song, phrase)
  for (let i = 0; i < 400 && run.hearts === hearts; i++) step()
  assert.ok(run.hearts < hearts, 'a heroine who lingers is caught')
}
{
  const sounds: string[] = []
  const driver = freshRun(sounds)
  const { run, step } = driver
  // Set-up teleport: the Antechamber, the room before the Test.
  place(driver, rooms[R.antechamber]!.col + 12)
  readAndGo(driver, R.antechamber)
  const stalker = run.humStalker!
  const gap = () =>
    Math.hypot(stalker.x - run.hero.x, stalker.y - run.hero.y - HERO_TALL)
  const entered = run.tick
  const song = listen(driver, 3)
  assert.deepEqual(song, phrase, 'the haunt sings the three-note phrase')
  for (const note of phrase) assert.ok(sounds.includes(`humSing${note}`))
  styles.clear()
  run.render(canvas)
  assert.ok(phrase.every((note) => styles.has(HUM_NOTES[note]!.color)))
  assert.ok(run.tick - entered > HUM_STALK_DELAY)
  const first = gap()
  door(driver, R.score, answering(run, R.score, song[0]!))
  assert.equal(roomOf(run), R.coda, 'note one opens the Coda Room')
  // A wrong door in the Coda sends her back to the Score Room to hear it again.
  const codaWay = answering(run, R.coda, song[1]!)
  door(driver, R.coda, other(codaWay))
  assert.equal(roomOf(run), R.score, 'the wrong note goes back a room')
  assert.ok(first > 0)
  const again = listen(driver, 3)
  assert.deepEqual(again, phrase, 'she hears the phrase again')
  door(driver, R.score, answering(run, R.score, song[0]!))
  const closing = gap()
  for (let i = 0; i < HUM_STALK_DELAY + 20; i++) step()
  assert.ok(gap() < closing, 'the stalker drifts after her')
  door(driver, R.coda, codaWay)
  assert.equal(roomOf(run), R.cadence, 'note two opens the Cadence Room')
  door(driver, R.cadence, answering(run, R.cadence, song[2]!))
  assert.equal(run.mode, 'clear', 'note three is the normal exit')
  assert.equal(run.clearedExit, 'normal')
  assert.equal(run.deaths, 0)
  assert.equal(run.hearts, 3, 'no shade caught her on the sequence')
}

// --- The connected clear, from the map ---------------------------------------
{
  const driver = fromMap()
  const { run } = driver
  foyerToOrgan(driver)
  organToListening(driver)
  listeningToTest(driver)
  playTest(driver)
  assert.equal(run.mode, 'clear', 'the Hall of Hums cleared from the map')
  assert.equal(run.clearedExit, 'normal')
  assert.equal(run.deaths, 0, 'the connected route clears without a death')
  assert.equal(run.humNoises, 0, 'she crouch-walked every quiet floor')
  const ticks = driver.ticks()
  console.log(
    `Hall of Hums connected route: ${(ticks / 60).toFixed(2)} s, ${run.deaths} deaths, ${stage.cols} columns`,
  )
  assert.ok(
    ticks >= 60 * 135 && ticks <= 60 * 270,
    `the course plays in its 4.5-minute band, 135-270 s (${ticks} ticks)`,
  )
  for (let i = 0; i < 400 && (run.mode as string) !== 'map'; i++) driver.step()
  assert.equal(run.mode, 'map', 'back on the map')
  assert.ok(run.done.has('6-h'))
  assert.ok(nodeReachable('6-3', run.progress), 'the road on to 6-3 opens')
  assert.ok(!nodeReachable('sky-4', run.progress), 'no warp without the valve')
}
console.log('Save the Plumber Hall of Hums: ok')
