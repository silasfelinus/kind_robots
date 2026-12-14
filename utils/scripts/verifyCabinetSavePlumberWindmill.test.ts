// Real-input regression for Save the Plumber 5-2 Windmill Platform (conductor
// save-the-plumber t-058, GEN2-WORLDS.md 5-2). The Gen-1 street spine runs on
// into the windmill country. The Bellows Glider waits at the street end, and
// seven wind corridors gust over the pits between the mill posts: she glides
// them in the lulls, pumps the bellows for lift against a gust, and waits out
// the mite rain that soaks the canvas over the fifth. The miller's deck is the mid
// checkpoint; two doors open on windmill interiors whose gear wheels turn her
// up to a loft. The sails turn over the tower: one sets her on the east
// gallery for the Test, a long crosswind glide over a gap where paper kites
// fly. A sail ridden to the top drops her into the sail hub for the Gear, or
// lifts her through the updraft above the top sail into the cloud bank, where
// the Bypass Valve (to sky-3) stands on a cloud island. Tailwind (Wildwater)
// reverses every corridor and raises race steps: a high-speed glide race to
// the Pearl. Every check below plays real input frames. The glider's rules on
// their own (and that the Sailwing is unchanged) are in
// verifyCabinetSavePlumberBellows.test.ts.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  TILE,
  WILDWATER_COURSE_CODES,
  WINDMILL,
  WINDMILL_NODE_ID,
  WINDMILL_PLATFORM,
  WINDMILL_RISE,
  WORLD_FIVE,
  enclosedPipeRooms,
  optionalCourse,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { stageNode } from '../arcade/games/savePlumberOverworld'
import {
  BELLOWS_PUMP_COST,
  BELLOWS_REFILL,
  BELLOWS_SOAK,
  HERO_TALL,
  MITE_RAIN_DEPTH,
  PlumberRun,
  TAILWIND,
} from '../arcade/games/savePlumberPreview'
import { PLUMBER_ACTION_CUES } from '../arcade/games/savePlumberMusic'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import {
  emptyInput,
  type ArcadeButton,
  type ArcadeSoundLike,
} from '../arcade/types'
import { feetRow, frame } from './savePlumberCanopiesRoute'

const def = WINDMILL_PLATFORM
const modeOf = (run: PlumberRun): string => run.mode

// Wiring: node 5-2 plays Windmill Platform; Gen-1 5-2 stays the spine.
assert.equal(optionalCourseAtNode(WINDMILL_NODE_ID), def)
assert.equal(optionalCourse(def.code), def)
assert.equal(stageNode(def.code)?.id, WINDMILL_NODE_ID)
assert.ok(GEAR_COURSE_CODES.includes(def.code))
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))

// Layout: the spine extended east, under a rise of sky.
const stage = parseStage(def)
const spine = parseStage(WORLD_FIVE.find((s) => s.code === '5-2')!)
assert.equal(stage.rows, spine.rows + WINDMILL_RISE)
assert.ok(stage.cols > spine.cols, 'the windmill country extends the spine')
const spawnsOf = (kind: string) =>
  stage.spawns.filter((s) => s.kind === kind).map((s) => [s.col, s.row])
assert.deepEqual(
  spawnsOf('goal'),
  [[WINDMILL.home.goal, WINDMILL.floor - 1]],
  'the only goal is past the Test; the street goal is gone',
)
assert.deepEqual(
  spawnsOf('gear'),
  [[WINDMILL.hub.gear, WINDMILL.hub.floor - 1]],
  'the one Gear sits inside the sail hub',
)
assert.deepEqual(def.secretExit, {
  col: WINDMILL.cloud.valve,
  row: WINDMILL.cloud.row - 1,
})
assert.ok(
  spawnsOf('checkpoint').some(
    ([col, row]) =>
      col === WINDMILL.deck.checkpoint && row === WINDMILL.deck.row - 1,
  ),
  "the miller's deck is the mid checkpoint",
)
assert.deepEqual(spawnsOf('power-bellows'), [
  [WINDMILL.deck.glider, WINDMILL.deck.row - 1],
  [WINDMILL.glider.col, WINDMILL.glider.row],
])
assert.equal(
  stage.spawns.filter(
    (s) =>
      s.kind === 'paper-kite' &&
      s.col >= WINDMILL.gap.from &&
      s.col <= WINDMILL.gap.to,
  ).length,
  WINDMILL.kites.length,
  'paper kites fly over the Test gap',
)
assert.deepEqual(
  def.miteRain,
  { ...WINDMILL.rain, offsets: [...WINDMILL.rain.offsets] },
  'mite rain over the fourth post and the fifth corridor',
)
assert.equal(
  WINDMILL.rain.from,
  WINDMILL.posts[3].from,
  'the rain starts on the fourth post',
)
assert.equal(WINDMILL.rain.to, WINDMILL.corridors[4].to)
const windyCols = new Set(
  stage.spawns.filter((s) => s.kind === 'wind').map((s) => s.col),
)
const { stilt } = WINDMILL
for (const span of [...WINDMILL.corridors, WINDMILL.gap])
  for (let col = span.from; col <= span.to; col++) {
    assert.ok(windyCols.has(col), `a wind corridor over column ${col}`)
    if (col >= stilt.from && col <= stilt.to) continue
    for (let row = WINDMILL.floor; row < stage.rows; row++)
      assert.equal(stage.solid[row * stage.cols + col], 0, 'an open pit')
  }
// Doors: the mill door leads into the gear room, whose loft pipe comes out
// on the miller's deck; the gallery door leads into the heart room.
const [gearRoom, heartRoom] = WINDMILL.rooms
assert.deepEqual(
  stage.doors.map((door) => [door.col, door.row, door.to]),
  [
    [WINDMILL.millDoor, WINDMILL.floor, 1],
    [gearRoom.exit, gearRoom.floor, 0],
    [WINDMILL.deck.door, WINDMILL.deck.row, 3],
    [gearRoom.loft.pipe, gearRoom.loft.row, 2],
    [WINDMILL.gallery.door, WINDMILL.gallery.row, 5],
    [heartRoom.exit, heartRoom.floor, 4],
  ],
)
assert.equal(enclosedPipeRooms(stage).length, 2, 'both interiors are sealed')
assert.equal(def.millWheels?.length, 4, 'the sails and three gear wheels')
assert.equal(def.wildwater?.name, 'Tailwind')
assert.equal(def.wildwater?.tailwind, true)

type Step = (held?: ArcadeButton[], pressed?: ArcadeButton[]) => void
type Sounds = string[]
type Notes = Parameters<NonNullable<ArcadeSoundLike['playNotes']>>[0]

function freshRun(sounds: Sounds = [], notes?: Notes[]) {
  const run = new PlumberRun(
    {
      rng: () => 0.5,
      sound: {
        play: (name: string) => sounds.push(name),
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
function place(run: PlumberRun, col: number, row: number) {
  run.hero.x = col * TILE
  run.hero.y = row * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), row, `placed on row ${row}`)
}

/** Walk (no jump) to x = `col` tiles, then settle. */
function walk(run: PlumberRun, go: Step, col: number) {
  const x = col * TILE
  for (let i = 0; i < 900 && Math.abs(run.hero.x - x) > 2; i++) {
    if (modeOf(run) !== 'play') return
    go([run.hero.x < x ? 'right' : 'left'])
  }
  for (let i = 0; i < 8 && modeOf(run) === 'play'; i++) go()
}

/**
 * A jump with A held (so the Sailwing glides on the way down), steered by
 * where she will come down: toward x = `col` tiles on row `row`. Runs up to
 * x = `launch` tiles first when given. With `swing`, the wrench swats paper
 * kites in reach. True once she stands on `row`.
 */
function glideTo(
  run: PlumberRun,
  go: Step,
  col: number,
  row: number,
  launch?: number,
  swing = false,
): boolean {
  if (launch !== undefined)
    for (let i = 0; i < 400 && run.hero.x < launch * TILE - 2; i++)
      go(['right', 'b'])
  const x = col * TILE
  for (let i = 0; i < 700; i++) {
    if (modeOf(run) !== 'play') return false
    const hero = run.hero
    const feet = hero.y + HERO_TALL
    const rise = hero.vy < 0 ? -hero.vy / 0.43 : 0
    const above = hero.vy < 0 ? (hero.vy * hero.vy) / 0.86 : 0
    const ticks = rise + Math.max(0, row * TILE - feet + above) / 1.8
    const drift = hero.vx + run.heroWindAt(hero.x, run.tick)
    const lands = hero.x + drift * ticks
    const held: ArcadeButton[] = ['a']
    if (lands < x - 6) held.push('right', 'b')
    else if (lands > x + 6) held.push('left')
    const kite =
      swing &&
      i % 2 === 0 &&
      run.foes.some(
        (f) =>
          f.kind === 'paper-kite' &&
          f.state !== 'gone' &&
          !f.fade &&
          Math.abs(f.x - hero.x) < 40 &&
          Math.abs(f.y - 9 - (hero.y + 13)) < 30,
      )
    go(held, i === 0 ? ['a'] : kite ? ['x'] : [])
    if (i > 2 && run.ground) {
      for (let k = 0; k < 6 && modeOf(run) === 'play'; k++) go()
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** Ticks of lull left in the wind corridors' cycle (0 during a gust). */
const lullLeft = (run: PlumberRun) =>
  run.tick % 300 < 150 ? 0 : 300 - (run.tick % 300)

/**
 * Mite rain she can see over the corridor ahead: an umbrella mite floating
 * down between her and x = `col` tiles whose rain column reaches the height
 * of her jump.
 */
const rainAhead = (run: PlumberRun, col: number) =>
  run.foes.some(
    (f) =>
      f.kind === 'umbrella-mite' &&
      f.state !== 'gone' &&
      !f.fade &&
      f.vy > 0 &&
      f.x >= run.hero.x - 8 &&
      f.x <= col * TILE &&
      f.y + MITE_RAIN_DEPTH >= run.hero.y - 6 * TILE &&
      f.y <= run.hero.y + HERO_TALL,
  )

/** Whether she can glide now: a long enough lull, dry fins, no rain ahead. */
const clearToGlide = (run: PlumberRun, col: number, need: number) =>
  lullLeft(run) >= need && !run.bellowsSoaked && !rainAhead(run, col)

/**
 * Glide a wind corridor the way a player reads it: if a gust would catch
 * the glide, or mite rain has soaked her fins or will cross her path, wait
 * at the edge for a dry lull, then run and glide.
 */
function glideCorridor(
  run: PlumberRun,
  go: Step,
  launch: number,
  col: number,
  row: number,
  need = 90,
) {
  walk(run, go, launch - 3)
  for (let i = 0; i < 1200 && !clearToGlide(run, col, need); i++) go()
  return glideTo(run, go, col, row, launch)
}

/** Stand on a door and press Down. */
function useDoor(run: PlumberRun, go: Step, col: number) {
  walk(run, go, col + 0.5)
  go([], ['down'])
  for (let i = 0; i < 6; i++) go()
}

const sailDecks = (run: PlumberRun) =>
  run.platforms.filter(
    (p) =>
      p.kind === 'mill' &&
      p.baseX === WINDMILL.sails.col * TILE &&
      p.baseY === WINDMILL.sails.row * TILE,
  )
const centre = (p: { x: number; w: number }) => p.x + p.w / 2

/**
 * Board a wheel deck from below: wait until one comes round the bottom
 * toward her from the west, then jump up onto it.
 */
function boardWheel(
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
        go([
          'a',
          ...(off > 4 ? ['right' as const] : off < -4 ? ['left' as const] : []),
        ])
      }
      for (let k = 0; k < 4; k++) go()
      if (run.riding === next) return next
    } else go()
  }
  assert.fail('she boards a turning deck')
}

/** Ride `deck`, keeping to its middle, until `done`. */
function rideUntil(
  run: PlumberRun,
  go: Step,
  deck: PlumberRun['platforms'][number],
  done: () => boolean,
) {
  for (let i = 0; i < 2400 && modeOf(run) === 'play' && !done(); i++) {
    const off = centre(deck) - run.hero.x
    go(off > 5 ? ['right'] : off < -5 ? ['left'] : [])
  }
  assert.ok(run.riding === deck, 'still aboard the deck')
}

/** From the tower cap: a sail carries her round to the east gallery. */
function sailToGallery(run: PlumberRun, go: Step) {
  const { tower, sails, gallery } = WINDMILL
  walk(run, go, tower.from + 2.5)
  assert.equal(feetRow(run), tower.top, 'on the tower cap')
  const deck = boardWheel(
    run,
    go,
    () => sailDecks(run),
    sails.row + sails.radius,
  )
  rideUntil(
    run,
    go,
    deck,
    () => deck.dy < 0 && deck.dx < 0 && deck.y < gallery.row * TILE - 2,
  )
  for (
    let i = 0;
    i < 120 && !(run.ground && run.hero.x > gallery.from * TILE + 8);
    i++
  )
    go(['right'])
  for (let i = 0; i < 6; i++) go()
  assert.equal(feetRow(run), gallery.row, 'set down on the east gallery')
}

const wheelDecks = (run: PlumberRun, col: number, row: number) => () =>
  run.platforms.filter(
    (p) =>
      p.kind === 'mill' && p.baseX === col * TILE && p.baseY === row * TILE,
  )

/**
 * The mill door to the miller's deck through the gear room: the first gear
 * wheel turns her up to a shelf, she drops onto a tooth of the second as it
 * comes round, rides it up to the loft and takes the loft pipe out.
 */
function throughGearRoom(run: PlumberRun, go: Step) {
  const room = WINDMILL.rooms[0]
  const [low, high] = room.wheels
  const radius = WINDMILL.gearWheel.radius
  useDoor(run, go, WINDMILL.millDoor)
  assert.equal(feetRow(run), room.floor, 'inside the gear room')
  walk(run, go, low.col + 1)
  const first = boardWheel(
    run,
    go,
    wheelDecks(run, low.col, low.row),
    low.row + radius,
  )
  rideUntil(run, go, first, () => first.y <= (low.row - radius) * TILE + 3)
  assert.ok(
    glideTo(run, go, room.shelf.from + 1.5, room.shelf.row),
    'from the top of the first wheel onto the shelf',
  )
  walk(run, go, room.shelf.to + 0.2)
  const teeth = wheelDecks(run, high.col, high.row)
  let second: PlumberRun['platforms'][number] | undefined
  for (let i = 0; i < 900 && !second; i++) {
    const next = teeth().find(
      (p) =>
        p.dx > 0 &&
        p.y > (high.row + 2) * TILE &&
        centre(p) > (high.col - 1.2) * TILE &&
        centre(p) < (high.col - 0.4) * TILE,
    )
    if (!next) {
      go()
      continue
    }
    for (let k = 0; k < 60 && run.riding !== next; k++) {
      const off = centre(next) - run.hero.x
      go(
        run.ground ? ['right'] : off > 3 ? ['right'] : off < -3 ? ['left'] : [],
      )
    }
    if (run.riding === next) second = next
  }
  assert.ok(second, 'she drops onto a tooth of the second wheel')
  rideUntil(run, go, second, () => second.y <= (high.row - radius) * TILE + 3)
  assert.ok(
    glideTo(run, go, room.loft.from + 0.5, room.loft.row),
    'from the top of the second wheel up to the loft',
  )
  useDoor(run, go, room.loft.pipe)
  assert.equal(feetRow(run), WINDMILL.deck.row, "out on the miller's deck")
}

/** The miller's deck to the tower cap: checkpoint, ledge, cap. */
function climbTower(run: PlumberRun, go: Step) {
  const { deck, ledge, tower } = WINDMILL
  walk(run, go, deck.checkpoint + 0.5)
  assert.ok(glideTo(run, go, ledge.from + 1.5, ledge.row), 'up to the ledge')
  assert.ok(
    glideTo(run, go, tower.from + 1.5, tower.top),
    'up to the tower cap',
  )
}

/** The seven corridors from the street end to the mill yard. */
function glideCorridors(run: PlumberRun, go: Step) {
  const [a, b, c, d, e, f, g] = WINDMILL.corridors
  const [p1, p2, p3, p4, p5, p6] = WINDMILL.posts
  const legs = [
    { launch: a.from - 0.6, col: p1.from + 3, row: p1.row },
    { launch: b.from - 0.6, col: p2.from + 3, row: p2.row },
    { launch: c.from - 0.6, col: p3.from + 3, row: p3.row },
    { launch: d.from - 0.6, col: p4.from + 3, row: p4.row },
    { launch: e.from - 0.6, col: p5.from + 3, row: p5.row },
    { launch: f.from - 0.6, col: p6.from + 3, row: p6.row },
  ]
  for (const [k, leg] of legs.entries())
    assert.ok(
      glideCorridor(run, go, leg.launch, leg.col, leg.row),
      `glides wind corridor ${k + 1}`,
    )
  // The stilt corridor: hop onto the stilt, lean into any gust, hop on.
  walk(run, go, g.from - 1.5)
  assert.ok(glideTo(run, go, stilt.from + 1, stilt.row), 'onto the stilt')
  for (let i = 0; i < 300 && lullLeft(run) < 70; i++) {
    const drift = run.hero.x - (stilt.from + 1) * TILE
    go(drift < -2 ? ['right'] : drift > 2 ? ['left'] : [])
  }
  assert.equal(feetRow(run), stilt.row, 'she holds the stilt through the gust')
  assert.ok(
    glideTo(run, go, g.to + 4, WINDMILL.floor),
    'off the stilt into the mill yard',
  )
}

/** The Test: wait for a lull on the gallery, glide the gap, swat kites. */
function glideTest(run: PlumberRun, go: Step) {
  const { gallery, landing } = WINDMILL
  walk(run, go, gallery.to - 4)
  for (
    let i = 0;
    i < 300 && !(run.tick % 300 >= 140 && run.tick % 300 < 145);
    i++
  )
    go()
  return glideTo(run, go, landing.from + 3, landing.row, gallery.to + 0.4, true)
}

/** Off the landing post and home to the goal. */
function finish(run: PlumberRun, go: Step) {
  for (let i = 0; i < 900 && modeOf(run) === 'play'; i++) go(['right'])
}

// 1. The main path: glider, corridors, mill, sails, the Test, the goal.
{
  const sounds: Sounds = []
  const run = freshRun(sounds)
  const go = stepOf(run)
  place(run, 405.5, WINDMILL.floor)
  walk(run, go, WINDMILL.glider.col + 0.5)
  assert.equal(run.power, 'bellows', 'she picks up the Bellows Glider')
  glideCorridors(run, go)
  throughGearRoom(run, go)
  climbTower(run, go)
  sailToGallery(run, go)
  assert.ok(glideTest(run, go), 'the crosswind glide lands on the far post')
  finish(run, go)
  assert.equal(run.mode, 'clear')
  assert.equal(run.deaths, 0)
}

// 2. The wind corridors need the glider, and their gusts push her back.
{
  const [, b] = WINDMILL.corridors
  const [p1] = WINDMILL.posts
  // Without the glider a running jump drops into the second corridor.
  const plain = freshRun()
  place(plain, p1.from + 2.5, p1.row)
  const go = stepOf(plain)
  for (let i = 0; i < 400 && plain.hero.x < (b.from - 0.6) * TILE; i++)
    go(['right', 'b'])
  go(['right', 'b', 'a'], ['a'])
  for (let i = 0; i < 400 && plain.deaths === 0; i++) go(['right', 'b', 'a'])
  assert.equal(plain.deaths, 1, 'no plain jump crosses a wind corridor')
  // The gust blows west in a corridor for half of each cycle.
  const run = freshRun()
  const x = (b.from + 2) * TILE
  assert.ok(run.windAt(x, 0) < 0, 'a headwind gust')
  assert.equal(run.windAt(x, 200), 0, 'a lull')
  assert.equal(run.windAt((p1.from + 2) * TILE, 0), 0, 'calm on the posts')
  // On the stilt, standing still through a gust blows her off.
  const { stilt } = WINDMILL
  const idle = freshRun()
  idle.power = 'bellows'
  place(idle, stilt.from + 1, stilt.row)
  while (idle.tick % 300 !== 0) frame(idle)
  for (let i = 0; i < 200 && idle.deaths === 0; i++) frame(idle)
  assert.equal(idle.deaths, 1, 'the gust blows a still heroine off the stilt')
}

// 3. The heart room off the gallery: its gear wheel turns her to the loft.
{
  const run = freshRun()
  const go = stepOf(run)
  const room = WINDMILL.rooms[1]
  const [wheel] = room.wheels
  place(run, WINDMILL.gallery.from + 1.5, WINDMILL.gallery.row)
  run.hearts = 1
  useDoor(run, go, WINDMILL.gallery.door)
  assert.equal(feetRow(run), room.floor, 'inside the heart room')
  assert.ok(run.hero.x > room.left * TILE)
  walk(run, go, wheel.col + 1)
  const tokens = run.tokens
  const tooth = boardWheel(
    run,
    go,
    wheelDecks(run, wheel.col, wheel.row),
    wheel.row + WINDMILL.gearWheel.radius,
  )
  rideUntil(
    run,
    go,
    tooth,
    () => tooth.y <= (wheel.row - WINDMILL.gearWheel.radius) * TILE + 3,
  )
  assert.ok(
    glideTo(run, go, room.loft.from + 0.5, room.loft.row),
    'the turning gear lifts her to the loft',
  )
  walk(run, go, room.loft.heart + 0.5)
  assert.ok(run.hearts > 1, 'the water heart restores a heart')
  assert.ok(run.tokens >= tokens + 3, 'the loft keeps tokens')
  walk(run, go, room.exit + 0.5)
  useDoor(run, go, room.exit)
  assert.equal(feetRow(run), WINDMILL.gallery.row, 'back out on the gallery')
  assert.ok(Math.abs(run.hero.x - (WINDMILL.gallery.door + 0.5) * TILE) < 4)
  // The loft is far above the floor: only the wheel reaches it.
  const probe = freshRun()
  probe.power = 'springstep'
  place(probe, room.loft.from - 1.5, room.floor)
  assert.equal(
    glideTo(probe, stepOf(probe), room.loft.from + 1, room.loft.row),
    false,
  )
  assert.equal(run.deaths, 0)
}

// 4. Respawn: a fall in the Test gap returns her to the miller's deck,
// where the spare glider waits.
{
  const run = freshRun()
  const go = stepOf(run)
  place(run, WINDMILL.deck.checkpoint + 0.5, WINDMILL.deck.row)
  const checkpoint = run.checkpoints.find(
    (c) => Math.abs(c.x - (WINDMILL.deck.checkpoint + 0.5) * TILE) < TILE,
  )!
  assert.ok(checkpoint.reached, "the miller's deck checkpoint is reached")
  place(run, WINDMILL.gallery.to - 0.5, WINDMILL.gallery.row)
  for (let i = 0; i < 400 && run.deaths === 0; i++) go(['right'])
  for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) go()
  for (let i = 0; i < 30; i++) go()
  assert.equal(run.deaths, 1, 'the Test gap is a real drop')
  assert.equal(feetRow(run), WINDMILL.deck.row, "back on the miller's deck")
  assert.ok(
    Math.abs(run.hero.x - (WINDMILL.deck.checkpoint + 0.5) * TILE) < TILE,
  )
  walk(run, go, WINDMILL.deck.glider + 0.5)
  assert.equal(run.power, 'bellows', 'the spare glider on the deck')
  climbTower(run, go)
  sailToGallery(run, go)
  assert.ok(glideTest(run, go), 'the Test again after the respawn')
  finish(run, go)
  assert.equal(run.mode, 'clear')
  assert.equal(run.deaths, 1)
}

/** Board a sail from the tower cap and ride it to the top of its turn. */
function sailToTop(run: PlumberRun, go: Step) {
  const { tower, sails } = WINDMILL
  walk(run, go, tower.from + 2.5)
  const deck = boardWheel(
    run,
    go,
    () => sailDecks(run),
    sails.row + sails.radius,
  )
  rideUntil(
    run,
    go,
    deck,
    () => deck.y <= (sails.row - sails.radius) * TILE + 1,
  )
  return deck
}

// 5. The Gear inside the sail hub: a sail ridden to the top lets her drop
// through the hatch in the hub's roof.
{
  const { hub, tower } = WINDMILL
  // No jump from the tower cap reaches the hub, even on Springstep.
  const probe = freshRun()
  probe.power = 'springstep'
  place(probe, hub.from + 0.5, tower.top)
  glideTo(probe, stepOf(probe), hub.hatch[0] + 0.5, hub.floor)
  assert.equal(probe.gear?.taken ?? false, false, 'the hub is out of reach')
  assert.ok(feetRow(probe) !== hub.top && feetRow(probe) !== hub.floor)

  const run = freshRun()
  const go = stepOf(run)
  run.power = 'bellows'
  place(run, tower.from + 2.5, tower.top)
  sailToTop(run, go)
  // Hold still over the hatch while the sail turns out from under her.
  const hatch = (hub.hatch[0] + 1) * TILE
  for (let i = 0; i < 400 && feetRow(run) !== hub.floor; i++) {
    const off = hatch - run.hero.x
    go(
      run.ground && off > 1
        ? ['right']
        : run.ground && off < -1
          ? ['left']
          : [],
    )
  }
  assert.equal(feetRow(run), hub.floor, 'down through the hatch into the hub')
  walk(run, go, hub.gear + 0.5)
  assert.ok(run.gear?.taken, 'the Gear inside the sail hub')
  walk(run, go, hub.hatch[0] + 1)
  assert.ok(
    glideTo(run, go, hub.to + 0.2, hub.top),
    'out through the hatch onto the hub roof',
  )
  assert.equal(run.deaths, 0)
}

// 6. Secret (to sky-3): from the top sail, the updraft lifts her gliding
// into the cloud bank, where the Bypass Valve stands on a cloud island.
{
  const { cloud, updraft } = WINDMILL
  /** Jump from the top sail, hold A, and rise; then steer to the island. */
  const rise = (run: PlumberRun, go: Step, hold: boolean) => {
    go(['a'], ['a'])
    for (let i = 0; i < 500 && modeOf(run) === 'play'; i++) {
      const high = run.hero.y + HERO_TALL < (cloud.row - 1) * TILE
      const held: ArcadeButton[] = hold || i < 18 ? ['a'] : []
      if (high || run.hero.vy > 0) held.push('right')
      go(held)
      if (i > 2 && run.ground) break
    }
    for (let i = 0; i < 6; i++) go()
  }
  // Without the fins open, the jump from the top sail falls short.
  const short = freshRun()
  short.power = 'bellows'
  place(short, WINDMILL.tower.from + 2.5, WINDMILL.tower.top)
  sailToTop(short, stepOf(short))
  rise(short, stepOf(short), false)
  assert.notEqual(feetRow(short), cloud.row, 'no plain jump reaches the cloud')
  // Without the glider, holding A in the updraft lifts nothing.
  const bare = freshRun()
  place(bare, WINDMILL.tower.from + 2.5, WINDMILL.tower.top)
  bare.power = null
  sailToTop(bare, stepOf(bare))
  rise(bare, stepOf(bare), true)
  assert.notEqual(feetRow(bare), cloud.row, 'the updraft lifts only a glider')

  const notes: Notes[] = []
  const run = freshRun([], notes)
  const go = stepOf(run)
  run.power = 'bellows'
  place(run, WINDMILL.tower.from + 2.5, WINDMILL.tower.top)
  sailToTop(run, go)
  assert.ok(
    run.hero.x / TILE >= updraft.from && run.hero.x / TILE <= updraft.to + 1,
  )
  let lifted = false
  const watch: Step = (held, pressed) => {
    go(held, pressed)
    if (run.hero.vy < -1 && run.updraftAt(run.hero.x, run.hero.y + 10))
      lifted = true
  }
  rise(run, watch, true)
  assert.ok(lifted, 'the updraft lifts her fins')
  assert.ok(
    notes.includes(PLUMBER_ACTION_CUES.updraft.notes),
    'the updraft whoosh plays as her fins catch it',
  )
  assert.equal(feetRow(run), cloud.row, 'onto the cloud island')
  walk(run, go, cloud.valve + 0.5)
  assert.equal(run.mode, 'play', 'no automatic clear')
  go([], ['down'])
  assert.equal(run.mode, 'clear', 'the Bypass Valve takes her to sky-3')
  assert.equal(run.deaths, 0)
}

// 7. Wildwater, Tailwind: every corridor blows east, and a stair of race
// steps carries a high-speed glide race over the pits to the Pearl.
{
  const wild = WINDMILL.wildwater
  const steps = wild.steps
  const corridor = (WINDMILL.corridors[1].from + 2) * TILE
  // Only a heroine with the glider can turn the tap.
  const bare = freshRun()
  place(bare, wild.tap.col + 0.5, wild.tap.row)
  bare.power = null
  frame(bare, [], ['x'])
  assert.equal(bare.wildwaterActive, false, 'the tap refuses a heroine on foot')

  /** The race stair from the tap to the top step. */
  const climb = (run: PlumberRun, go: Step) => {
    for (const [k, step] of steps.slice(0, 4).entries())
      assert.ok(
        glideTo(run, go, step.from + 1.5, step.row),
        `race step ${k + 1}`,
      )
    walk(run, go, steps[3].from + 0.5)
  }
  // In still air the first race glide falls short of the next step.
  const still = freshRun()
  still.power = 'bellows'
  place(still, wild.tap.col + 0.5, wild.tap.row)
  frame(still, [], ['x'])
  assert.ok(still.wildwaterActive)
  climb(still, stepOf(still))
  still.windy.fill(0)
  assert.equal(
    glideTo(
      still,
      stepOf(still),
      steps[4].from + 2,
      steps[4].row,
      steps[3].to + 0.4,
    ),
    false,
    'only the tailwind carries the race glide',
  )

  const notes: Notes[] = []
  const run = freshRun([], notes)
  const go = stepOf(run)
  run.power = 'bellows'
  assert.ok(run.windAt(corridor, 0) < 0)
  place(run, wild.tap.col + 0.5, wild.tap.row)
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive, 'the tap turns Tailwind on')
  assert.equal(run.tailwindBlowing, true)
  assert.ok(
    notes.includes(PLUMBER_ACTION_CUES.tailwind.notes),
    'the corridors swing round with the tailwind cue',
  )
  for (const t of [0, 100, 200, 299])
    assert.equal(run.windAt(corridor, run.tick + t), TAILWIND, 'a tailwind')
  const start = run.tick
  climb(run, go)
  assert.ok(
    glideTo(run, go, steps[4].from + 2, steps[4].row, steps[3].to + 0.4),
    'the first tailwind glide',
  )
  walk(run, go, steps[4].from + 0.5)
  assert.ok(
    glideTo(run, go, steps[5].from + 2, steps[5].row, steps[4].to + 0.4),
    'the second tailwind glide',
  )
  walk(run, go, wild.pearl.col + 0.5)
  assert.equal(run.wildwaterActive, false, 'the Pearl ends Tailwind')
  assert.ok(run.pearls.size > 0, 'the Pearl is kept')
  assert.ok(run.windAt(corridor, 0) < 0, 'the corridors gust west again')
  assert.equal(run.deaths, 0)
  console.log(
    `Windmill Platform Wildwater: Tailwind race flown in ${((run.tick - start) / 60).toFixed(1)} s`,
  )
}

/**
 * A glide that pumps the bellows: A held, and whenever she sinks below the
 * height of `row` less a tile and a half while short of x = `col` tiles, a
 * tap of A (one frame released, then pressed) pumps a lift. Runs up to
 * x = `launch` tiles first. Records the gauge after each tap.
 */
function pumpGlideTo(
  run: PlumberRun,
  go: Step,
  col: number,
  row: number,
  launch: number,
) {
  for (let i = 0; i < 400 && run.hero.x < launch * TILE - 2; i++)
    go(['right', 'b'])
  const gauges: number[] = []
  let release = false
  for (let i = 0; i < 700; i++) {
    if (modeOf(run) !== 'play') return { landed: false, gauges }
    const hero = run.hero
    const steer: ArcadeButton[] = hero.x < col * TILE - 6 ? ['right', 'b'] : []
    if (release) {
      release = false
      go(steer)
      continue
    }
    const pump =
      i > 2 &&
      hero.vy > 0 &&
      hero.y + HERO_TALL > (row - 1.5) * TILE &&
      run.bellowsPressure >= BELLOWS_PUMP_COST &&
      hero.x < col * TILE - 24
    const tap = i === 0 || (pump && !run.jumpHeld)
    go(['a', ...steer], tap ? ['a'] : [])
    if (pump && tap) gauges.push(run.bellowsPressure)
    if (pump && !tap) release = true
    if (i > 2 && run.ground) {
      for (let k = 0; k < 6 && modeOf(run) === 'play'; k++) go()
      return { landed: run.ground && feetRow(run) === row, gauges }
    }
  }
  return { landed: false, gauges }
}

// 8. Bellows Glider pumps: launched into a gust over the third corridor, a
// held glide is blown short, but pumping the bellows carries her over. Each
// pump drains the gauge, and it refills once she stands on the post.
{
  const [, , c] = WINDMILL.corridors
  const [, p2, p3] = WINDMILL.posts
  const intoGust = (run: PlumberRun) => {
    run.power = 'bellows'
    place(run, p2.from + 2, p2.row)
    while (run.tick % 300 !== 0) frame(run)
  }
  const held = freshRun()
  intoGust(held)
  glideTo(held, stepOf(held), p3.from + 3, p3.row, c.from - 0.6)
  for (let i = 0; i < 300 && held.deaths === 0; i++) frame(held)
  assert.equal(held.deaths, 1, 'a held glide into the gust drops short')

  const sounds: Sounds = []
  const run = freshRun(sounds)
  const go = stepOf(run)
  intoGust(run)
  assert.equal(run.bellowsPressure, 1, 'a full gauge on the post')
  const { landed, gauges } = pumpGlideTo(
    run,
    go,
    p3.from + 3,
    p3.row,
    c.from - 0.6,
  )
  assert.ok(landed, 'pumping the bellows carries her over the gust')
  assert.ok(gauges.length >= 2, `she pumps (${gauges.length} pumps)`)
  for (const [k, gauge] of gauges.entries())
    assert.ok(
      Math.abs(gauge - (1 - BELLOWS_PUMP_COST * (k + 1))) < 1e-9,
      `pump ${k + 1} drains the gauge`,
    )
  assert.ok(run.bellowsPressure < 1, 'still refilling as she lands')
  for (let i = 0; i < 1 / BELLOWS_REFILL; i++) go()
  assert.equal(run.bellowsPressure, 1, 'standing on the post refills it')
  assert.equal(run.deaths, 0)
}

// 9. The gauge runs dry: over the Test gap, three pumps lift her and drain
// it; a fourth tap finds it empty and only wheezes. The gallery refills it.
{
  const sounds: Sounds = []
  const notes: Notes[] = []
  const run = freshRun(sounds, notes)
  const go = stepOf(run)
  const { gallery } = WINDMILL
  run.power = 'bellows'
  place(run, gallery.to - 4, gallery.row)
  for (let i = 0; i < 400 && run.hero.x < (gallery.to + 0.4) * TILE; i++)
    go(['right', 'b'])
  go(['a', 'right'], ['a'])
  const after: { gauge: number; vy: number }[] = []
  for (let i = 0; i < 400 && after.length < 4 && !run.ground; i++) {
    if (run.hero.vy > 1) {
      go(['right'])
      const warned = sounds.length
      go(['a', 'right'], ['a'])
      after.push({ gauge: run.bellowsPressure, vy: run.hero.vy })
      if (after.length === 4)
        assert.ok(sounds.slice(warned).includes('warn'), 'an empty wheeze')
    } else go(['a', 'right'])
  }
  assert.equal(after.length, 4, 'four taps while she glides')
  for (const [k, tap] of after.slice(0, 3).entries()) {
    assert.ok(tap.vy < 0, `pump ${k + 1} lifts her`)
    assert.ok(Math.abs(tap.gauge - (1 - BELLOWS_PUMP_COST * (k + 1))) < 1e-9)
  }
  assert.ok(after[3]!.vy > 0, 'the fourth tap lifts nothing')
  assert.equal(after[3]!.gauge, after[2]!.gauge, 'and drains nothing')
  assert.ok(
    notes.includes(PLUMBER_ACTION_CUES.updraft.notes),
    'each pump puffs with the air cue',
  )
  // Back on the gallery the gauge refills, a little each tick.
  const dry = freshRun()
  dry.power = 'bellows'
  place(dry, gallery.from + 2, gallery.row)
  dry.bellowsPressure = 0.1
  frame(dry)
  assert.ok(Math.abs(dry.bellowsPressure - (0.1 + BELLOWS_REFILL)) < 1e-9)
  for (let i = 0; i < 1 / BELLOWS_REFILL; i++) frame(dry)
  assert.equal(dry.bellowsPressure, 1, 'full again on the ground')
}

// 10. The updraft refills the gauge: from the top sail the updraft carries
// her up past its top, where she pumps twice and drifts back over it; the
// gauge fills as the updraft takes her fins again, and she still reaches
// the cloud island.
{
  const { cloud, updraft } = WINDMILL
  const run = freshRun()
  const go = stepOf(run)
  run.power = 'bellows'
  place(run, WINDMILL.tower.from + 2.5, WINDMILL.tower.top)
  sailToTop(run, go)
  const inDraft = () => run.updraftAt(run.hero.x, run.hero.y + HERO_TALL / 2)
  go(['a'], ['a'])
  let pumps = 0
  let low = 1
  let refilled = false
  let risen = false
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) {
    if (!risen) {
      risen = !inDraft() && run.hero.vy > 0.5
      go(['a'])
      continue
    }
    const off = (updraft.from + updraft.to + 1) * (TILE / 2) - run.hero.x
    const centre: ArcadeButton[] =
      off > 8 ? ['right'] : off < -8 ? ['left'] : []
    if (pumps < 2) {
      if (run.hero.vy > 0.5) {
        go(centre)
        go(['a', ...centre], ['a'])
        pumps++
        low = run.bellowsPressure
      } else go(['a', ...centre])
      continue
    }
    if (!refilled) {
      go(['a', ...centre])
      refilled = inDraft() && !run.ground && run.bellowsPressure > low + 0.2
      continue
    }
    const high = run.hero.y + HERO_TALL < (cloud.row - 1) * TILE
    go(['a', ...(high || run.hero.vy > 0 ? ['right' as const] : [])])
    if (run.ground) break
  }
  for (let i = 0; i < 6; i++) go()
  assert.equal(pumps, 2, 'two pumps over the top of the updraft')
  assert.ok(low < 1 - BELLOWS_PUMP_COST, 'the pumps drained the gauge')
  assert.ok(refilled, 'the updraft refills the gauge while she is aloft')
  assert.equal(feetRow(run), cloud.row, 'onto the cloud island')
  assert.equal(run.deaths, 0)
}

// 11. Mite rain over the fifth corridor soaks the canvas. Umbrella mites
// float down ahead of her on the fourth post; launched into their rain at
// the start of a lull, the soaked fins will not glide and she drops into
// the pit. Waiting on the post for a dry lull, she glides it.
{
  const p4 = WINDMILL.posts[3]
  const p5 = WINDMILL.posts[4]
  const e = WINDMILL.corridors[4]
  // She steps onto the post (into the rain band) just before a lull, so the
  // first mite floats down over the corridor during it.
  const toPost = (run: PlumberRun) => {
    run.power = 'bellows'
    while (run.tick % 300 !== 130) frame(run)
    place(run, e.from - 3.6, p4.row)
  }
  const notes: Notes[] = []
  const wet = freshRun([], notes)
  toPost(wet)
  // A lull with dry fins, but a mite raining over the corridor ahead at
  // the height of her glide.
  const rainyLull = () =>
    lullLeft(wet) >= 90 &&
    !wet.bellowsSoaked &&
    wet.foes.some(
      (f) =>
        f.rain &&
        f.state !== 'gone' &&
        f.x > wet.hero.x + 3 * TILE &&
        f.x < wet.hero.x + 8 * TILE &&
        f.y > (p4.row - 11) * TILE &&
        f.y < (p4.row - 8) * TILE,
    )
  for (let i = 0; i < 1500 && !rainyLull(); i++) frame(wet)
  assert.ok(rainyLull(), 'a mite rains over the corridor in a lull')
  let soakedAt = -1
  let fastest = 0
  const watch: Step = (held, pressed) => {
    frame(wet, held, pressed)
    if (soakedAt < 0 && wet.bellowsSoaked) soakedAt = wet.tick
    if (wet.bellowsSoaked) fastest = Math.max(fastest, wet.hero.vy)
  }
  glideTo(wet, watch, p5.from + 3, p5.row, e.from - 0.6)
  assert.ok(soakedAt > 0, 'the rain soaks her fins mid-glide')
  assert.ok(fastest > 1.8, 'soaked fins no longer glide')
  assert.ok(
    notes.includes(PLUMBER_ACTION_CUES.crateCreak.notes),
    'the soaked canvas sags with a creak',
  )
  for (let i = 0; i < 300 && wet.deaths === 0; i++) frame(wet)
  assert.equal(wet.deaths, 1, 'she drops into the corridor pit')
  // A soak lasts three seconds: a pump tapped while soaked lifts nothing.
  const pump = freshRun()
  pump.power = 'bellows'
  place(pump, WINDMILL.gallery.from + 2, WINDMILL.gallery.row)
  pump.bellowsSoaked = BELLOWS_SOAK
  frame(pump, ['a'], ['a'])
  for (let i = 0; i < 80 && pump.hero.vy <= 1; i++) frame(pump, ['a'])
  frame(pump)
  frame(pump, ['a'], ['a'])
  assert.ok(pump.hero.vy > 0, 'no pump while soaked')
  assert.equal(pump.bellowsPressure, 1, 'and the gauge is untouched')
  for (let i = 0; i < 400 && !pump.ground; i++) frame(pump)
  for (let i = 0; i < BELLOWS_SOAK && pump.bellowsSoaked; i++) frame(pump)
  assert.equal(pump.bellowsSoaked, 0, 'the canvas dries within three seconds')

  const run = freshRun()
  const go = stepOf(run)
  toPost(run)
  assert.ok(
    glideCorridor(run, go, e.from - 0.6, p5.from + 3, p5.row),
    'waiting for a dry lull, she glides the rain corridor',
  )
  assert.equal(run.bellowsSoaked, 0)
  assert.equal(run.deaths, 0)
}

// 12. Paper kites tangle the fins over the Test gap. Gliding the gap without
// swatting them, a kite catches her fins: it crumples, she is not hurt, but
// the glide ends and she drops into the gap. Landing frees the fins.
{
  const { gallery, landing } = WINDMILL
  const run = freshRun()
  run.power = 'bellows'
  place(run, gallery.to - 4, gallery.row)
  while (run.tick % 300 !== 140) frame(run)
  const hearts = run.hearts
  let tangledAt = -1
  let kite: PlumberRun['foes'][number] | undefined
  let fastest = 0
  const watch: Step = (held, pressed) => {
    frame(run, held, pressed)
    if (tangledAt < 0 && run.bellowsTangled) {
      tangledAt = run.tick
      kite = run.foes.find((f) => f.kind === 'paper-kite' && f.fade > 0)
    }
    if (run.bellowsTangled) fastest = Math.max(fastest, run.hero.vy)
  }
  glideTo(run, watch, landing.from + 3, landing.row, gallery.to + 0.4)
  assert.ok(tangledAt > 0, 'a paper kite tangles her fins')
  assert.ok(kite, 'the kite crumples on her fins')
  assert.equal(run.hearts, hearts, 'a tangle is not a hit')
  assert.ok(fastest > 1.8, 'tangled fins no longer glide')
  for (let i = 0; i < 300 && run.deaths === 0; i++) frame(run)
  assert.equal(run.deaths, 1, 'she drops into the Test gap')
  // A tangle lasts only until she lands.
  const fins = freshRun()
  fins.power = 'bellows'
  place(fins, gallery.from + 2, gallery.row)
  fins.bellowsTangled = true
  frame(fins)
  assert.equal(fins.bellowsTangled, false, 'landing frees the fins')
}

// 13. No carrying while gliding. Windmill Platform has nothing to lift, so
// the rule is played in verifyCabinetSavePlumberBellows.test.ts; here the
// glider is shown to fail while her hands are full.
{
  const run = freshRun()
  run.power = 'bellows'
  place(run, WINDMILL.gallery.from + 2, WINDMILL.gallery.row)
  assert.equal(run.finsOpen, true)
  run.carrying = true
  assert.equal(run.finsOpen, false, 'full hands close the fins')
}

// 14. Connected clear from the map.
{
  const index = CAMPAIGN.findIndex((course) => course.code === '5-2')
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: index,
        node: WINDMILL_NODE_ID,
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
  let ticks = 0
  const go: Step = (held = [], pressed = []) => {
    const input = emptyInput()
    for (const key of [...held, ...pressed]) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    full.update(input)
    if (modeOf(full) === 'play') ticks++
  }
  go([], ['start'])
  for (let i = 0; i < 6 && modeOf(full) !== 'play'; i++) {
    go([], ['a'])
    for (let t = 0; t < 240 && modeOf(full) !== 'play'; t++) go()
  }
  assert.equal(full.mode, 'play')
  assert.equal(full.stage.code, def.code, 'node 5-2 plays Windmill Platform')
  const pilot = full as unknown as {
    pilotInput(): ReturnType<typeof emptyInput>
  }
  while (
    modeOf(full) === 'play' &&
    full.hero.x < 404 * TILE &&
    ticks < 60 * 200
  ) {
    full.update(pilot.pilotInput())
    ticks++
  }
  assert.equal(full.deaths, 0, 'the pilot plays the street unhurt')
  const street = ticks
  walk(full, go, WINDMILL.glider.col + 0.5)
  assert.equal(full.power, 'bellows')
  glideCorridors(full, go)
  const corridors = ticks
  throughGearRoom(full, go)
  climbTower(full, go)
  sailToGallery(full, go)
  const mill = ticks
  assert.ok(glideTest(full, go), 'the Test glide lands')
  finish(full, go)
  assert.equal(full.mode, 'clear', 'Windmill Platform cleared from the map')
  assert.equal(full.deaths, 0, 'the connected route clears without a death')
  assert.ok(
    ticks >= 60 * 115 && ticks <= 60 * 205,
    `the full course plays at medium expert pacing, 115-205 s (${ticks} ticks)`,
  )
  console.log(
    `Windmill Platform connected route: ${(ticks / 60).toFixed(2)} s (street ${(street / 60).toFixed(1)}, corridors ${((corridors - street) / 60).toFixed(1)}, mill ${((mill - corridors) / 60).toFixed(1)}, test ${((ticks - mill) / 60).toFixed(1)})`,
  )
}
console.log('Save the Plumber Windmill Platform: ok')
