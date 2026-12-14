// Real-input regression for Save the Plumber 5-f Gondola Keep (conductor
// save-the-plumber t-061, GEN2-WORLDS.md 5-f). A fortress whose wind changes
// direction room by room: the gate yard gusts east, the updraft hall lifts
// her gliding fins over its high wall, the winch room (the mid checkpoint)
// hauls a gondola over its well and has a pipe door onto the outside
// walkway, where a steady gale blows from the Gear's end and only Ballast
// Boots walk her upwind to it. Past the winch the wind rooms alternate west
// and east up to the vane loft, where The Weathercock rattles its tail
// before each spin and swings the wind round; the boots hold her in place
// and a Bottled Storm gust in the rattle jams its pivot for a stomp. Beaten,
// it opens the Test: two windmills whose blades carry her over the drop to
// the summit goal. Dead Calm (Wildwater) stops every wind and the updraft,
// so the glider route fails and narrow ledges make a jump course to the
// Pearl. Every replay below plays ordinary input frames from the course
// start (or the map) with no repositioning, except the localized witnesses,
// which start her at the beat they test. No heroine special (Y) is pressed
// anywhere: the route uses the shared moveset only.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  GONDOLA,
  GONDOLA_KEEP,
  GONDOLA_NODE_ID,
  TILE,
  WILDWATER_COURSE_CODES,
  enclosedPipeRooms,
  optionalCourse,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import {
  HERO_TALL,
  PlumberRun,
  WEATHERCOCK_GALE,
  WEATHERCOCK_RATTLE,
  WEATHERCOCK_RATTLE_STEP,
} from '../arcade/games/savePlumberPreview'
import { PLUMBER_ACTION_CUES } from '../arcade/games/savePlumberMusic'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import {
  emptyInput,
  type ArcadeButton,
  type ArcadeSoundLike,
} from '../arcade/types'
import { feetRow, frame } from './savePlumberCanopiesRoute'

const def = GONDOLA_KEEP
const modeOf = (run: PlumberRun): string => run.mode
const { yard, hall, winch, rooms, arena, test, walkway, wildwater } = GONDOLA
const FLOOR = GONDOLA.floor

// Wiring: node 5-f plays Gondola Keep, a new course with its own code.
assert.equal(optionalCourseAtNode(GONDOLA_NODE_ID), def)
assert.equal(optionalCourse(def.code), def)
assert.equal(def.code, '5-f')
assert.ok(nodeBuilt(mapNode(GONDOLA_NODE_ID)), 'node 5-f is playable')
assert.equal(stageNode(def.code)?.id, GONDOLA_NODE_ID)
assert.ok(GEAR_COURSE_CODES.includes(def.code))
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
assert.ok(!CAMPAIGN.some((course) => course.code === def.code))

// Layout.
const stage = parseStage(def)
const spawnsOf = (kind: string) =>
  stage.spawns.filter((s) => s.kind === kind).map((s) => [s.col, s.row])
assert.deepEqual(spawnsOf('goal'), [[test.summit.goal, test.summit.top - 1]])
assert.deepEqual(spawnsOf('gear'), [[walkway.gear, walkway.floor - 1]])
assert.deepEqual(spawnsOf('checkpoint'), [[winch.checkpoint, FLOOR - 1]])
assert.deepEqual(spawnsOf('boss'), [[arena.cock, FLOOR - 1]])
assert.equal(stage.gate, arena.gate)
assert.deepEqual(spawnsOf('power-bellows'), [[GONDOLA.glider, FLOOR - 1]])
assert.deepEqual(spawnsOf('power-ballast'), [
  [arena.boots, FLOOR - 1],
  [walkway.boots, walkway.floor - 1],
])
assert.deepEqual(spawnsOf('power-storm'), [[arena.storm, FLOOR - 1]])
assert.equal(def.secretExit, undefined, 'the beat sheet lists no secret exit')
assert.deepEqual(
  stage.doors.map((door) => [door.col, door.row, door.to]),
  [
    [winch.door, FLOOR, 1],
    [walkway.exit, walkway.floor, 0],
  ],
)
assert.equal(enclosedPipeRooms(stage).length, 1, 'the walkway is sealed')
// Wind direction changes room by room.
const windRooms = def.windRooms!
const dirs = [yard.dir, ...rooms.map((room) => room.dir)]
for (let i = 1; i < dirs.length; i++)
  assert.notEqual(dirs[i], dirs[i - 1], `room ${i} turns the wind round`)
assert.ok(dirs.includes(1) && dirs.includes(-1))
assert.equal(def.wildwater?.name, 'Dead Calm')
assert.deepEqual(def.wildwater?.deadCalm, wildwater.calm)
assert.equal(def.millWheels?.length, 2, 'two windmills over the Test drop')
assert.equal(def.cableCars?.length, 1 + rooms.filter((r) => r.well).length)

type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void
type Notes = Parameters<NonNullable<ArcadeSoundLike['playNotes']>>[0]

function freshRun(notes?: Notes[]) {
  const run = new PlumberRun(
    {
      rng: () => 0.5,
      sound: {
        play() {},
        ...(notes ? { playNotes: (n: Notes) => notes.push(n) } : {}),
      },
      demo: false,
      hiScore: 0,
    },
    { customLevel: def },
  )
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  return run
}
const stepOf =
  (run: PlumberRun): Step =>
  (held, pressed) =>
    frame(run, held, pressed)

/** Walk (no jump) to x = `col` tiles, then settle. */
function walk(run: PlumberRun, go: Step, col: number) {
  const x = col * TILE
  for (let i = 0; i < 900 && Math.abs(run.hero.x - x) > 2; i++) {
    if (modeOf(run) !== 'play') return
    go([run.hero.x < x ? 'right' : 'left'])
  }
  // Settle, leaning into any wind so she stays where she stopped.
  for (let i = 0; i < 6 && modeOf(run) === 'play'; i++) lean(run, go, x)
}

/**
 * A full jump steered to land at x = `col` tiles (running while far off
 * with `dash`); true once she stands on `row`.
 */
function jumpTo(
  run: PlumberRun,
  go: Step,
  col: number,
  row: number,
  dash = false,
) {
  const x = col * TILE
  for (let i = 0; i < 200; i++) {
    if (modeOf(run) !== 'play') return false
    const held: ArcadeButton[] = ['a']
    const drift = run.hero.vx + run.heroWindAt(run.hero.x, run.tick)
    const error = x - run.hero.x - drift * 5
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    if (dash && Math.abs(error) > 2 * TILE) held.push('b')
    go(held, i === 0 ? ['a'] : [])
    if (i > 2 && run.ground) {
      for (let k = 0; k < 4 && modeOf(run) === 'play'; k++) go()
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** One idle frame that leans into the wind to hold her at x = `x` pixels. */
function lean(run: PlumberRun, go: Step, x: number) {
  const drift = run.hero.x - x
  go(drift < -1 ? ['right'] : drift > 1 ? ['left'] : [])
}

/** Stand on a pipe door and press Down. */
function useDoor(run: PlumberRun, go: Step, col: number) {
  walk(run, go, col + 0.5)
  go([], ['down'])
  for (let i = 0; i < 6; i++) go()
}

/** Jump each pit of a span west to east, from just short of its lip. */
function jumpPits(run: PlumberRun, go: Step, pits: readonly number[]) {
  for (const pit of pits) {
    walk(run, go, pit - 1.5)
    assert.ok(
      jumpTo(run, go, pit + 7, FLOOR, true),
      `over the pit at column ${pit}`,
    )
  }
}

/** The gondola deck of the car whose west dock is `col`. */
const carAt = (run: PlumberRun, col: number) =>
  run.platforms.find((p) => p.cable && p.cable.fromX === col * TILE)!
const centre = (p: { x: number; w: number }) => p.x + p.w / 2

/**
 * Cross a gondola well: wait at the west dock until the car is docked
 * there with time to board, step on, ride it east, step off.
 */
function rideGondola(
  run: PlumberRun,
  go: Step,
  well: { from: number; to: number },
) {
  const car = carAt(run, well.from)
  walk(run, go, well.from - 1.2)
  const docked = () => Math.abs(car.x - well.from * TILE) < 1
  const wait = () => lean(run, go, (well.from - 1.2) * TILE)
  for (let i = 0; i < 1200 && docked(); i++) wait()
  for (let i = 0; i < 1200 && !docked(); i++) wait()
  for (let i = 0; i < 60 && run.riding !== car; i++) {
    const off = centre(car) - run.hero.x
    go(off > 3 ? ['right'] : off < -3 ? ['left'] : [])
  }
  assert.equal(run.riding, car, 'aboard the gondola')
  for (let i = 0; i < 600 && car.x < (well.to - 2) * TILE - 1; i++) {
    const off = centre(car) - run.hero.x
    go(off > 4 ? ['right'] : off < -4 ? ['left'] : [])
  }
  walk(run, go, well.to + 2.5)
  assert.equal(feetRow(run), FLOOR, `across the well at column ${well.from}`)
}

/** The gate yard: take the glider and jump its three pits. */
function crossYard(run: PlumberRun, go: Step) {
  walk(run, go, GONDOLA.glider + 0.5)
  assert.equal(run.power, 'bellows', 'the Bellows Glider at the keep door')
  jumpPits(run, go, yard.pits)
}

/**
 * The updraft hall: jump into the draught with the fins open, rise past the
 * wall top and step onto it, then drop down the far side.
 */
function glideHall(run: PlumberRun, go: Step) {
  const { cliff, updraft } = hall
  walk(run, go, updraft.from - 3)
  go(['a', 'right'], ['a'])
  let lifted = false
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) {
    const high = run.hero.y + HERO_TALL < cliff.top * TILE - 2
    const held: ArcadeButton[] = ['a']
    if (high || run.hero.x < (updraft.from + 2) * TILE) held.push('right')
    go(held)
    if (run.hero.vy < -1 && run.updraftAt(run.hero.x, run.hero.y + 10))
      lifted = true
    if (i > 2 && run.ground) break
  }
  for (let i = 0; i < 4; i++) go()
  assert.ok(lifted, 'the updraft lifts her fins')
  assert.equal(feetRow(run), cliff.top, 'up on the hall wall')
  walk(run, go, cliff.to + 3)
  for (let i = 0; i < 120 && !run.ground; i++) go(['right'])
  for (let i = 0; i < 4; i++) go()
  assert.equal(feetRow(run), FLOOR, 'down the far side of the wall')
}

/** The winch room: checkpoint, then the winch gondola over the well. */
function winchRoom(run: PlumberRun, go: Step) {
  walk(run, go, winch.checkpoint + 0.5)
  assert.ok(
    run.checkpoints.some((c) => c.reached),
    'the winch-room checkpoint',
  )
}

/** The walkway: boots on, upwind to the Gear, back to the pipe. */
function walkwayGear(run: PlumberRun, go: Step) {
  useDoor(run, go, winch.door)
  assert.ok(run.activePipeRoom, 'out on the walkway')
  assert.equal(feetRow(run), walkway.floor)
  walk(run, go, walkway.boots + 0.5)
  assert.equal(run.power, 'ballast', 'she pulls on the Ballast Boots')
  walk(run, go, walkway.gear + 0.5)
  assert.ok(run.gear?.taken, 'the Gear at the upwind end of the walkway')
  useDoor(run, go, walkway.exit)
  assert.equal(run.activePipeRoom, undefined)
  assert.equal(feetRow(run), FLOOR, 'back in the winch room')
}

/** Every wind room past the winch: pits, then gondola wells. */
function windRoomsAhead(run: PlumberRun, go: Step) {
  rideGondola(run, go, winch.well)
  for (const room of rooms) {
    jumpPits(run, go, room.pits)
    if (room.well) rideGondola(run, go, room.well)
  }
  walk(run, go, arena.gate - 2)
}

/** Step toward the Weathercock so it sits just ahead of her, facing it. */
function faceCock(run: PlumberRun, go: Step) {
  const cock = run.boss!.x
  walk(run, go, cock / TILE - 2.4)
  for (let i = 0; i < 20 && run.hero.x < cock - 1.5 * TILE; i++) go(['right'])
}

/**
 * The vane loft: boots on at the stand and stand through the first spin,
 * then Bottled Storm from its stand; a gust into each rattle jams the pivot
 * and a stomp lands. Beaten, the Weathercock opens the east wall.
 */
function fightWeathercock(run: PlumberRun, go: Step) {
  walk(run, go, arena.boots + 0.5)
  assert.equal(run.power, 'ballast', 'boots on at the stand')
  assert.ok(run.locked, 'the loft gate shuts behind her')
  const boss = run.boss!
  assert.equal(boss.name, 'The Weathercock')
  for (let i = 0; i < 600 && boss.state !== 'burst'; i++) go()
  const hold = run.hero.x
  let gale = 0
  while (boss.state === 'burst') {
    gale = Math.max(gale, Math.abs(run.windAt(run.hero.x, run.tick)))
    go()
  }
  assert.equal(gale, WEATHERCOCK_GALE, 'the spin blows a gale over the loft')
  assert.ok(Math.abs(run.hero.x - hold) < 1, 'the boots hold her in place')
  walk(run, go, arena.storm + 0.5)
  assert.equal(run.power, 'bottled-storm', 'Bottled Storm from its stand')
  for (let hp = 3; hp > 0; hp--) {
    if (hp < 3) faceCock(run, go)
    for (let i = 0; i < 600 && boss.state !== 'tell'; i++) go()
    for (let i = 0; i < 12; i++) go()
    // Face the vane, then uncork a gust at it.
    go([run.hero.x < boss.x ? 'right' : 'left'])
    go([], ['x'])
    for (let i = 0; i < 30 && boss.state === 'tell'; i++) go()
    assert.equal(boss.state, 'recover', 'the gust jams the pivot')
    jumpTo(run, go, boss.x / TILE, FLOOR, true)
    assert.equal(boss.hp, hp - 1, 'a stomp on the jammed vane')
  }
  for (let i = 0; i < 400 && !run.weathercockOpen; i++) go()
  assert.ok(run.weathercockOpen, 'the beaten Weathercock opens the east wall')
  assert.equal(run.boss, null)
  walk(run, go, arena.island.to - 0.5)
  assert.ok(jumpTo(run, go, arena.pits[1]! + 4, FLOOR), 'off the island')
  walk(run, go, test.from + 2)
  assert.equal(feetRow(run), FLOOR, 'through the open wall onto the Test')
}

const decksOf = (run: PlumberRun, mill: { col: number; row: number }) => () =>
  run.platforms.filter(
    (p) =>
      p.kind === 'mill' &&
      p.baseX === mill.col * TILE &&
      p.baseY === mill.row * TILE,
  )

/**
 * Board a blade from below: wait until one comes round the bottom toward
 * her from the west, then jump up onto it.
 */
function boardBlade(
  run: PlumberRun,
  go: Step,
  decks: () => PlumberRun['platforms'],
  bottomRow: number,
) {
  for (let i = 0; i < 2400 && modeOf(run) === 'play'; i++) {
    const next = decks().find(
      (p) =>
        p.dx > 0 &&
        Math.abs(p.y - bottomRow * TILE) < 6 &&
        centre(p) < run.hero.x - 6 &&
        centre(p) > run.hero.x - 20,
    )
    if (next) {
      go(['a'], ['a'])
      for (let k = 0; k < 80 && modeOf(run) === 'play'; k++) {
        if (run.riding === next) break
        const off = centre(next) - run.hero.x
        const steer: ArcadeButton[] =
          off > 4 ? ['right'] : off < -4 ? ['left'] : []
        go(['a', ...steer])
      }
      for (let k = 0; k < 4; k++) go()
      if (run.riding === next) return next
    } else go()
  }
  assert.fail('she boards a turning blade')
}

/** Ride a blade up the east side of its turn, keeping to its middle. */
function rideBladeEast(
  run: PlumberRun,
  go: Step,
  deck: PlumberRun['platforms'][number],
  mill: { col: number; row: number },
) {
  for (let i = 0; i < 1200 && modeOf(run) === 'play'; i++) {
    if (deck.dy < 0 && deck.y <= (mill.row + 0.5) * TILE) break
    const off = centre(deck) - run.hero.x
    go(off > 5 ? ['right'] : off < -5 ? ['left'] : [])
  }
  assert.equal(run.riding, deck, 'still aboard the blade')
}

/** The Test: blade to post, blade to summit. */
function crossBlades(run: PlumberRun, go: Step) {
  const low = test.mills[0]!
  const high = test.mills[1]!
  const radius = test.blade.radius
  walk(run, go, low.col + 0.8)
  const first = boardBlade(run, go, decksOf(run, low), low.row + radius)
  rideBladeEast(run, go, first, low)
  // Level with the post's top, she walks off the blade's east end onto it.
  for (let i = 0; i < 120 && (run.riding === first || !run.ground); i++)
    go(run.hero.x < (test.post.from + 2.5) * TILE ? ['right'] : [])
  for (let i = 0; i < 4; i++) go()
  assert.equal(feetRow(run), test.post.top, 'off the first windmill')
  walk(run, go, high.col + 0.8)
  const second = boardBlade(run, go, decksOf(run, high), high.row + radius)
  rideBladeEast(run, go, second, high)
  assert.ok(
    jumpTo(run, go, test.summit.from + 2.5, test.summit.top, true),
    'from the second windmill onto the summit',
  )
}

function finish(run: PlumberRun, go: Step) {
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) go(['right'])
}

// The localized witnesses below start her at the beat they test.
function place(run: PlumberRun, col: number, row: number) {
  run.hero.x = col * TILE
  run.hero.y = row * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), row, `placed on row ${row}`)
}
/** The next tick at which the keep's wind corridors gust. */
const gustTick = (run: PlumberRun) => run.tick - (run.tick % 300) + 300

// 1. The wind changes direction room by room: a gust pushes her west in
// one room and east in the next, and Ballast Boots stand against both.
{
  const run = freshRun()
  const at = gustTick(run)
  for (const room of windRooms.filter((r) => !r.steady)) {
    const mid = ((room.from + room.to) / 2) * TILE
    if (room.from > arena.gate) continue
    assert.equal(Math.sign(run.windAt(mid, at)), room.dir)
  }
  assert.equal(run.windAt(((winch.from + winch.wall) / 2) * TILE, at), 0)
  for (const [k, room] of rooms.slice(0, 2).entries()) {
    const drift = (power: 'ballast' | null) => {
      const probe = freshRun()
      probe.power = power
      for (let i = 0; i < 300 && probe.tick % 300 !== 290; i++) frame(probe)
      place(probe, room.start + (room.dir < 0 ? 4.5 : 2), FLOOR)
      for (let i = 0; i < 300 && probe.tick % 300 !== 0; i++) frame(probe)
      const x = probe.hero.x
      for (let i = 0; i < 40; i++) frame(probe)
      return probe.hero.x - x
    }
    const blown = drift(null)
    assert.equal(Math.sign(blown), room.dir, `room ${k + 1}'s gust`)
    assert.ok(Math.abs(blown) > 20)
    assert.equal(drift('ballast'), 0, 'the boots stand against it')
  }
}

// 2. The updraft hall's wall is too high to jump: without the glider she
// cannot pass it; with the fins open the draught lifts her over.
{
  const plain = freshRun()
  const go = stepOf(plain)
  place(plain, hall.updraft.from - 3, FLOOR)
  plain.power = null
  for (let k = 0; k < 3; k++)
    jumpTo(plain, go, hall.cliff.from + 1, hall.cliff.top, true)
  assert.notEqual(feetRow(plain), hall.cliff.top, 'no plain jump tops the wall')
  assert.ok(plain.hero.x < hall.cliff.from * TILE)
  const notes: Notes[] = []
  const run = freshRun(notes)
  place(run, hall.updraft.from - 3, FLOOR)
  run.power = 'bellows'
  glideHall(run, stepOf(run))
  assert.ok(notes.includes(PLUMBER_ACTION_CUES.updraft.notes))
  assert.equal(run.deaths, 0)
}

// 3. Wildwater, Dead Calm: the tap in the gate yard stills every wind and
// the updraft, so the glider route up the hall fails; narrow ledges rise
// in its place, a precise jump course to the Pearl on the wall top.
{
  const { tap, pearl, steps, calm } = wildwater
  const notes: Notes[] = []
  const run = freshRun(notes)
  const go = stepOf(run)
  walk(run, go, GONDOLA.glider + 0.5)
  walk(run, go, tap.col + 0.5)
  go([], ['x'])
  assert.ok(run.wildwaterActive && run.deadCalm, 'the tap brings Dead Calm')
  assert.ok(notes.includes(PLUMBER_ACTION_CUES.deadCalm.notes))
  const at = gustTick(run)
  for (const room of windRooms)
    assert.equal(run.windAt(((room.from + room.to) / 2) * TILE, at), 0)
  assert.equal(
    run.updraftAt((hall.updraft.from + 1) * TILE, 10 * TILE),
    false,
    'the updraft is dead',
  )
  for (const step of steps)
    assert.equal(run.solidAt(step.from, step.row), 3, 'a calm ledge')
  jumpPits(run, go, yard.pits)
  // The glider route fails: the same glide that rides the draught in the
  // wind now sinks short of the wall top.
  const probe = freshRun()
  const probeGo = stepOf(probe)
  walk(probe, probeGo, GONDOLA.glider + 0.5)
  walk(probe, probeGo, tap.col + 0.5)
  probeGo([], ['x'])
  assert.ok(probe.deadCalm && probe.power === 'bellows')
  jumpPits(probe, probeGo, yard.pits)
  walk(probe, probeGo, hall.updraft.from - 3)
  probeGo(['a', 'right'], ['a'])
  let rose = false
  for (let i = 0; i < 300 && !(i > 2 && probe.ground); i++) {
    probeGo(['a', 'right'])
    if (probe.hero.vy < -1 && i > 30) rose = true
  }
  assert.equal(rose, false, 'no draught lifts her fins')
  assert.notEqual(feetRow(probe), hall.cliff.top, 'the glider route fails')
  // The jump course: ledge to ledge up the hall to the wall top.
  const start = run.tick
  walk(run, go, steps[0]!.from - 3)
  for (const step of steps)
    assert.ok(
      jumpTo(run, go, step.from + 1, step.row),
      `onto the calm ledge on row ${step.row}`,
    )
  assert.ok(
    jumpTo(run, go, hall.cliff.from + 1.5, hall.cliff.top),
    'up onto the wall top',
  )
  walk(run, go, pearl.col + 0.5)
  assert.ok(run.pearls.has(def.code), 'the Pearl on the wall top')
  assert.equal(run.wildwaterActive, false, 'the Pearl ends Dead Calm')
  assert.ok(run.windAt(((yard.from + yard.wall) / 2) * TILE, gustTick(run)))
  assert.equal(run.deaths, 0)
  console.log(
    `Gondola Keep Wildwater: Dead Calm jump course to the Pearl in ${((run.tick - start) / 60).toFixed(1)} s`,
  )
  // The calm holds only over its own rooms.
  const away = freshRun()
  const awayGo = stepOf(away)
  walk(away, awayGo, tap.col + 0.5)
  awayGo([], ['x'])
  assert.ok(away.deadCalm)
  place(away, calm.to + 3, FLOOR)
  assert.equal(away.wildwaterActive, false, 'leaving the calm rooms ends it')
}

// 4. The walkway Gear is upwind: without the boots the gale blows her back
// however she runs or jumps; in the boots she walks up to it.
{
  const plain = freshRun()
  const go = stepOf(plain)
  place(plain, walkway.boots + 2, walkway.floor)
  plain.power = null
  let furthest = 0
  for (let i = 0; i < 600; i++) {
    const hop: ArcadeButton[] = i % 40 < 20 ? ['a'] : []
    go(['right', 'b', ...hop], i % 40 === 0 ? ['a'] : [])
    furthest = Math.max(furthest, plain.hero.x)
  }
  assert.ok(furthest < (walkway.wind.from + 1) * TILE, 'the gale holds her off')
  assert.equal(plain.gear?.taken, false, 'the Gear is out of reach')
  assert.equal(
    plain.heroWindAt(plain.hero.x + TILE, plain.tick),
    -walkway.wind.gust,
  )
  const run = freshRun()
  const runGo = stepOf(run)
  place(run, winch.checkpoint + 0.5, FLOOR)
  walkwayGear(run, runGo)
  assert.ok(run.gears.has(def.code))
  assert.equal(run.deaths, 0)
}

// 5. The Weathercock: its tail rattles before every spin, each spin swings
// the wind round in a gale only the boots stand against, a gust outside the
// rattle and a stomp on a turning vane do nothing, and a gust into the
// rattle jams the pivot for a stomp.
{
  const notes: Notes[] = []
  const bare = freshRun(notes)
  const go = stepOf(bare)
  place(bare, arena.storm - 1, FLOOR)
  bare.power = null
  walk(bare, go, arena.storm + 0.5)
  assert.equal(bare.power, 'bottled-storm')
  assert.ok(bare.locked && bare.boss?.name === 'The Weathercock')
  const boss = bare.boss!
  // A gust while it stands is turned aside; a stomp only glances off.
  for (let i = 0; i < 400 && boss.state !== 'walk'; i++) go()
  for (let i = 0; i < 400 && boss.state === 'walk' && boss.timer > 40; i++) go()
  assert.equal(boss.state, 'walk', 'it stands idle a moment')
  go(['right'])
  go([], ['x'])
  for (let i = 0; i < 30; i++) go()
  assert.equal(bare.weathercockJams, 0, 'a gust outside the rattle')
  let heard = -1
  let spun = -1
  const before = bare.weathercockDir
  for (let i = 0; i < 600 && spun < 0; i++) {
    const at = notes.length
    go()
    const now = notes.slice(at)
    if (heard < 0 && now.includes(PLUMBER_ACTION_CUES.tailRattle.notes))
      heard = bare.tick
    if (now.includes(PLUMBER_ACTION_CUES.vaneSpin.notes)) spun = bare.tick
  }
  assert.ok(
    heard > 0 && spun - heard >= WEATHERCOCK_RATTLE - WEATHERCOCK_RATTLE_STEP,
    'the tail rattles first',
  )
  assert.equal(
    bare.weathercockRattles,
    WEATHERCOCK_RATTLE / WEATHERCOCK_RATTLE_STEP - 1,
  )
  assert.equal(bare.weathercockDir, -before, 'the spin swings the wind round')
  for (let i = 0; i < 200 && bare.deaths === 0; i++) go()
  assert.equal(bare.deaths, 1, 'without boots the spin blows her off the loft')

  const run = freshRun(notes)
  const runGo = stepOf(run)
  place(run, arena.gate - 2, FLOOR)
  run.power = null
  const start = run.tick
  const heardBefore = notes.length
  fightWeathercock(run, runGo)
  assert.ok(
    notes.slice(heardBefore).includes(PLUMBER_ACTION_CUES.pivotJam.notes),
  )
  assert.equal(run.deaths, 0)
  assert.deepEqual(run.cleared, [], 'The Weathercock is a mid-boss')
  console.log(
    `Gondola Keep mid-boss: The Weathercock beaten in ${((run.tick - start) / 60).toFixed(1)} s, ${run.weathercockSpins} spins, ${run.weathercockJams} jams`,
  )
}

// 6. Localized Test witness: the windmill blades carry her over the drop
// to the summit; a plain leap across the drop falls.
{
  // Neither the post nor the summit is within a jump of the ground below.
  const jumpRows = 86 / TILE
  assert.ok(FLOOR - test.post.top > jumpRows, 'the post is out of reach')
  assert.ok(test.post.top - test.summit.top > jumpRows, 'so is the summit')
  const leap = freshRun()
  const leapGo = stepOf(leap)
  place(leap, test.post.to - 0.5, test.post.top)
  jumpTo(leap, leapGo, test.summit.from + 1, test.summit.top, true)
  for (let i = 0; i < 300 && leap.deaths === 0; i++) frame(leap)
  assert.equal(leap.deaths, 1, 'a leap from the post falls into the drop')
  const run = freshRun()
  const go = stepOf(run)
  place(run, test.from + 2, FLOOR)
  assert.equal(run.locked, false, 'the Test is past the loft')
  const start = run.tick
  crossBlades(run, go)
  finish(run, go)
  assert.equal(run.mode, 'clear', 'the summit goal clears the keep')
  assert.equal(run.deaths, 0)
  console.log(
    `Gondola Keep Test: windmill blades crossed in ${((run.tick - start) / 60).toFixed(1)} s`,
  )
}

// 7. Respawn: past the winch-room checkpoint she walks into the empty
// well, respawns at the winch and plays on, bootless through the wind
// rooms, to the goal.
{
  const run = freshRun()
  const go = stepOf(run)
  crossYard(run, go)
  glideHall(run, go)
  winchRoom(run, go)
  const car = carAt(run, winch.well.from)
  for (let i = 0; i < 600 && car.x < (winch.well.from + 6) * TILE; i++) go()
  for (let i = 0; i < 300 && run.deaths === 0; i++) go(['right'])
  for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) go()
  for (let i = 0; i < 30; i++) go()
  assert.equal(run.deaths, 1, 'the well is a real drop')
  assert.ok(
    Math.abs(run.hero.x - (winch.checkpoint + 0.5) * TILE) < TILE,
    'back at the winch-room checkpoint',
  )
  assert.equal(run.power, null)
  windRoomsAhead(run, go)
  fightWeathercock(run, go)
  crossBlades(run, go)
  finish(run, go)
  assert.equal(run.mode, 'clear')
  assert.equal(run.deaths, 1)
  console.log(`respawn replay cleared in ${(run.tick / 60).toFixed(1)} s`)
}

// 8. Connected clear from the map, for two heroines (the shared moveset):
// node 5-f plays Gondola Keep, and ordinary input crosses the yard, glides
// the hall, takes the walkway Gear, crosses every wind room, beats The
// Weathercock, crosses the windmill blades and clears the summit goal,
// then returns to the map with the road on to Lightning Rod Run open.
for (const heroine of [3, 0]) {
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine,
        stage: CAMPAIGN.findIndex((course) => course.code === '5-3'),
        node: GONDOLA_NODE_ID,
        score: 0,
        lives: 3,
        tokens: 0,
        done: ['5-1', '5-2', '5-h', '5-3'],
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
  let ticks = 0
  let teleports = 0
  let lastX = full.hero.x
  const go: Step = (held = [], pressed = []) => {
    frame(full, held, pressed)
    if (modeOf(full) === 'play') {
      ticks++
      if (Math.abs(full.hero.x - lastX) > 2 * TILE && !full.activePipeRoom)
        teleports++
    }
    lastX = full.hero.x
  }
  go([], ['start'])
  for (let i = 0; i < 6 && modeOf(full) !== 'play'; i++) {
    go([], ['a'])
    for (let t = 0; t < 240 && modeOf(full) !== 'play'; t++) go()
  }
  assert.equal(full.mode, 'play')
  assert.equal(full.stage.code, def.code, 'node 5-f plays Gondola Keep')
  assert.ok(!nodeReachable('5-4', full.progress), 'Lightning Rod Run waits')
  lastX = full.hero.x
  ticks = 0
  crossYard(full, go)
  glideHall(full, go)
  const opening = ticks
  winchRoom(full, go)
  walkwayGear(full, go)
  const walkwayDone = ticks
  windRoomsAhead(full, go)
  const roomsDone = ticks
  fightWeathercock(full, go)
  const bossDone = ticks
  crossBlades(full, go)
  const testDone = ticks
  finish(full, go)
  assert.equal(full.mode, 'clear', 'Gondola Keep cleared from the map')
  assert.ok(full.cleared.includes(def.code))
  assert.ok(full.gears.has(def.code), 'the Gear came home with her')
  assert.equal(full.deaths, 0, 'the connected route clears without a death')
  assert.ok(
    teleports <= 2,
    `no position jumps besides the two pipes (${teleports})`,
  )
  assert.ok(
    ticks >= 60 * 150 && ticks <= 60 * 300,
    `the full course plays in its five-minute fortress band, 150-300 s (${ticks} ticks)`,
  )
  console.log(
    `Gondola Keep connected route (heroine ${heroine}): ${(ticks / 60).toFixed(2)} s (yard and hall ${(opening / 60).toFixed(1)}, winch and walkway ${((walkwayDone - opening) / 60).toFixed(1)}, ${rooms.length} wind rooms ${((roomsDone - walkwayDone) / 60).toFixed(1)}, Weathercock ${((bossDone - roomsDone) / 60).toFixed(1)}, Test ${((testDone - bossDone) / 60).toFixed(1)}), ${stage.cols}x${stage.rows} tiles, ${full.deaths} deaths`,
  )
  for (let i = 0; i < 900 && modeOf(full) !== 'map'; i++) frame(full)
  assert.equal(modeOf(full), 'map', 'back on the map')
  assert.ok(full.done.has(GONDOLA_NODE_ID), 'node 5-f is cleared on the map')
  assert.ok(
    nodeReachable('5-4', full.progress),
    'the road on to Lightning Rod Run opens',
  )
}

console.log('Save the Plumber Gondola Keep: ok')
