// Real-input regression for Save the Plumber 5-4 Lightning Rod Run (conductor
// save-the-plumber t-062, GEN2-WORLDS.md 5-4). A storm-tower climb: she
// climbs the lower tower storey by storey, passing a humming lightning rod
// on every storey between its strikes, to the transformer landing (the mid
// checkpoint). Its pipe door leads down into the coil room. Ballast Boots
// wait at the storm gallery: they hold her against the gusts over the
// drop, but draw every strike from five tiles away. The upper tower climbs
// to the roof, where the Test is four rods on rising perches striking in
// sequence; the Gear is at the tip of the top rod over the summit, reached
// between two strikes. Charged (Wildwater) magnetizes her to the iron: she
// walks up the atrium wall and along its ceiling to the Pearl. Every
// replay below plays ordinary input frames from the course start (or the
// map) with no repositioning.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  LIGHTNING_ROD_RUN,
  ROD_RUN,
  ROD_RUN_NODE_ID,
  ROD_STOREY,
  ROD_STOREYS,
  TILE,
  WILDWATER_COURSE_CODES,
  enclosedPipeRooms,
  optionalCourse,
  optionalCourseAtNode,
  parseStage,
  rodClimbSpan,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import {
  CHARGED_CLIMB,
  HERO_TALL,
  PlumberRun,
  ROD_BOLT,
  ROD_HEIGHT,
  ROD_HUM,
  ROD_PULL,
  ROD_REACH,
  lightningRodPhase,
  lightningRodState,
  type LightningRod,
} from '../arcade/games/savePlumberPreview'
import { PLUMBER_ACTION_CUES } from '../arcade/games/savePlumberMusic'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import {
  emptyInput,
  type ArcadeButton,
  type ArcadeSoundLike,
} from '../arcade/types'
import { feetRow, frame } from './savePlumberCanopiesRoute'

const def = LIGHTNING_ROD_RUN
const modeOf = (run: PlumberRun): string => run.mode
const [LOWER, UPPER] = ROD_RUN.towers
const rods = def.lightningRods!

// Wiring: node 5-4 plays Lightning Rod Run; Gen-1 5-4 stays Thunder Station.
assert.equal(optionalCourseAtNode(ROD_RUN_NODE_ID), def)
assert.equal(optionalCourse(def.code), def)
assert.equal(stageNode(def.code)?.id, ROD_RUN_NODE_ID)
assert.equal(stageNode('5-4')?.id, '5-castle', 'Gen-1 5-4 is still the castle')
assert.ok(nodeBuilt(mapNode(ROD_RUN_NODE_ID)), 'node 5-4 is playable')
assert.ok(GEAR_COURSE_CODES.includes(def.code))
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))

// Layout: a vertical course, two towers of storeys joined by the gallery.
const stage = parseStage(def)
assert.ok(stage.rows > 100, 'a tall, vertical course')
const spawnsOf = (kind: string) =>
  stage.spawns.filter((s) => s.kind === kind).map((s) => [s.col, s.row])
const { summit, gearPerch, landing, coil, perches } = ROD_RUN
assert.deepEqual(spawnsOf('goal'), [[summit.goal, summit.row - 1]])
assert.deepEqual(spawnsOf('gear'), [[gearPerch.col, gearPerch.gear]])
assert.deepEqual(spawnsOf('checkpoint'), [
  [landing.checkpoint, landing.row - 1],
])
assert.deepEqual(spawnsOf('power-ballast'), [[landing.boots, landing.row - 1]])
assert.equal(def.secretExit, undefined, 'the beat sheet lists no secret exit')
assert.deepEqual(
  stage.doors.map((door) => [door.col, door.row, door.to]),
  [
    [landing.door, landing.row, 1],
    [coil.exit, coil.floor, 0],
  ],
)
assert.equal(enclosedPipeRooms(stage).length, 1, 'the coil room is sealed')
const rodAt = (col: number, row: number) =>
  rods.find((rod) => rod.col === col && rod.row === row)!
for (const [k, tower] of [LOWER, UPPER].entries())
  for (let floor = 1; floor < ROD_STOREYS; floor++)
    assert.ok(
      rods.some(
        (rod) =>
          rod.row === tower.ground - ROD_STOREY * floor &&
          rod.col > tower.west &&
          rod.col < tower.east,
      ),
      `tower ${k + 1}, storey ${floor} has a rod`,
    )
const testRods = perches.map((perch) => rodAt(perch.col, perch.row))
const gearRod = rodAt(gearPerch.col, gearPerch.row)
const coilRods = coil.rods.map((col) => rodAt(col, coil.floor))
// The Test's four rods strike in sequence, one after another.
const strikeAt = (rod: LightningRod) => {
  for (let t = rod.period; t < 2 * rod.period; t++)
    if (
      lightningRodState(rod, t) === 'strike' &&
      lightningRodState(rod, t - 1) !== 'strike'
    )
      return t
  return -1
}
const sequence = testRods.map(strikeAt)
for (let i = 1; i < sequence.length; i++)
  assert.equal(
    (sequence[i]! - sequence[i - 1]! + 160) % 160,
    ROD_RUN.test.step,
    'each Test rod strikes a beat after the one below',
  )
// Every strike is telegraphed by a hum first.
for (const rod of rods) {
  const at = strikeAt(rod)
  for (let t = at - ROD_HUM; t < at; t++)
    assert.equal(lightningRodState(rod, t), 'hum')
}
assert.equal(def.wildwater?.name, 'Charged')
assert.equal(def.wildwater?.charged, true)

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
  for (let i = 0; i < 6 && modeOf(run) === 'play'; i++) go()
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
  for (let i = 0; i < 160; i++) {
    if (modeOf(run) !== 'play') return false
    const held: ArcadeButton[] = ['a']
    const error = x - run.hero.x - run.hero.vx * 5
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

/** Pixels from the rod at which a strike reaches her, as she is dressed now. */
const reachOf = (run: PlumberRun) =>
  run.power === 'ballast' ? ROD_PULL : ROD_REACH
/** Ticks until `rod` next strikes (0 while it is striking). */
const toStrike = (run: PlumberRun, rod: LightningRod) => {
  const at = lightningRodPhase(rod, run.tick)
  return Math.max(0, rod.period - ROD_BOLT - at)
}

/**
 * Pass a rod on her storey the way a player reads it: stop short of its
 * reach, and go only when the hum is not about to break into a strike
 * before she is clear; otherwise wait for the strike to pass.
 */
function passRod(run: PlumberRun, go: Step, rod: LightningRod, dir: 1 | -1) {
  const x = (rod.col + 0.5) * TILE
  const reach = reachOf(run)
  const stop = x - dir * (reach + 2 * TILE)
  if ((run.hero.x - stop) * dir < 0) walk(run, go, stop / TILE)
  assert.ok(Math.abs(run.hero.x - x) >= reach, 'she waits out of reach')
  const need = (2 * reach + 3 * TILE) / 2.85 + 12
  for (let i = 0; i < 400 && toStrike(run, rod) < need; i++) go()
  walk(run, go, (x + dir * (reach + 8)) / TILE)
}

/** Climb one storey: pass its rod, then hop up through the next floor's girder. */
function climbStorey(
  run: PlumberRun,
  go: Step,
  tower: (typeof ROD_RUN.towers)[number],
  k: number,
) {
  const floor = tower.ground - ROD_STOREY * k
  assert.equal(feetRow(run), floor, `on storey ${k}`)
  const dir = k % 2 === 0 ? 1 : -1
  const storeyRods = rods
    .filter((r) => r.row === floor && r.col > tower.west && r.col < tower.east)
    .sort((a, b) => (a.col - b.col) * dir)
  for (const rod of storeyRods) passRod(run, go, rod, dir)
  const span = rodClimbSpan(tower, k + 1)
  const centre = (span.from + span.to + 1) / 2
  walk(run, go, centre)
  assert.ok(
    jumpTo(run, go, centre, floor - ROD_STOREY),
    `up through the girder to storey ${k + 1}`,
  )
}

/** The whole of one tower, from its ground storey to its top floor. */
function climbTower(
  run: PlumberRun,
  go: Step,
  tower: (typeof ROD_RUN.towers)[number],
) {
  for (let k = 0; k < ROD_STOREYS; k++) climbStorey(run, go, tower, k)
}

/**
 * A running leap from x = `launch` tiles to land at x = `col` on `row`;
 * true once she stands there.
 */
function leap(
  run: PlumberRun,
  go: Step,
  launch: number,
  col: number,
  row: number,
) {
  for (let i = 0; i < 200 && run.hero.x < launch * TILE - 2; i++)
    go(['right', 'b'])
  const x = col * TILE
  for (let i = 0; i < 160; i++) {
    if (modeOf(run) !== 'play') return false
    const held: ArcadeButton[] = ['a']
    const error = x - run.hero.x - run.hero.vx * 6
    if (error > 3) held.push('right', 'b')
    if (error < -3) held.push('left')
    go(held, i === 0 ? ['a'] : [])
    if (i > 2 && run.ground) {
      for (let k = 0; k < 4 && modeOf(run) === 'play'; k++) go()
      return run.ground && feetRow(run) === row
    }
  }
  return false
}

/** Stand on a pipe door and press Down. */
function useDoor(run: PlumberRun, go: Step, col: number) {
  walk(run, go, col + 0.5)
  go([], ['down'])
  for (let i = 0; i < 6; i++) go()
}

/**
 * The coil room off the transformer landing: down the pipe door, past both
 * coils between strikes to the water heart, and back out the same way.
 */
function coilRoom(run: PlumberRun, go: Step) {
  useDoor(run, go, landing.door)
  assert.equal(feetRow(run), coil.floor, 'down in the coil room')
  assert.ok(run.activePipeRoom, 'the camera keeps to the coil room')
  const [near, far] = coilRods
  assert.ok(near && far, 'two humming rods in the coil room')
  passRod(run, go, near, 1)
  passRod(run, go, far, 1)
  walk(run, go, coil.heart + 0.5)
  const heart = run.pickups.find(
    (p) => p.kind === 'heart' && Math.abs(p.x - (coil.heart + 0.5) * TILE) < 4,
  )
  assert.ok(heart?.taken, 'the water heart at the far end of the coil room')
  passRod(run, go, far, -1)
  passRod(run, go, near, -1)
  useDoor(run, go, coil.exit)
  assert.equal(feetRow(run), landing.row, 'back up on the transformer landing')
  assert.equal(run.activePipeRoom, undefined)
}

/** Ballast Boots, then girder to girder over the drop to the upper tower. */
function crossGallery(run: PlumberRun, go: Step) {
  walk(run, go, landing.boots + 0.5)
  assert.equal(run.power, 'ballast', 'she pulls on the Ballast Boots')
  walk(run, go, landing.boots - 1.5)
  let launch = landing.to + 0.6
  for (const girder of ROD_RUN.girders) {
    const rod = rods.find(
      (r) =>
        r.row === landing.row && r.col >= girder.from && r.col <= girder.to,
    )
    if (rod) for (let i = 0; i < 400 && toStrike(run, rod) < 110; i++) go()
    assert.ok(
      leap(run, go, launch, girder.from + 1.5, landing.row),
      `onto the girder at column ${girder.from}`,
    )
    launch = girder.to + 0.6
    if (girder.to - girder.from > 4) break
    walk(run, go, girder.to - 1.5)
  }
  walk(run, go, UPPER.west + 2.5)
  assert.equal(feetRow(run), UPPER.ground, 'inside the upper tower')
}

/** The Test: hop perch to perch up the four rods as each strike passes. */
function runTest(run: PlumberRun, go: Step) {
  assert.equal(feetRow(run), ROD_RUN.roof, 'up on the roof')
  passRod(run, go, rodAt(142, ROD_RUN.roof), 1)
  walk(run, go, perches[0]!.col - 3.5)
  for (const [i, perch] of perches.entries()) {
    const rod = testRods[i]!
    for (let t = 0; t < 400 && toStrike(run, rod) < 100; t++) go()
    assert.ok(
      jumpTo(run, go, perch.col + 0.5, perch.row, true),
      `up onto Test perch ${i + 1}`,
    )
  }
  assert.ok(
    jumpTo(run, go, summit.from + 1.5, summit.row, true),
    'up onto the summit',
  )
}

/** The Gear: one jump up the top rod in the gap between two strikes. */
function grabGear(run: PlumberRun, go: Step) {
  walk(run, go, gearPerch.col + 0.5)
  for (let t = 0; t < 400 && toStrike(run, gearRod) < 80; t++) go()
  jumpTo(run, go, gearPerch.col + 0.5, gearPerch.row)
  assert.ok(run.gear?.taken, 'the Gear at the tip of the top rod')
  walk(run, go, gearPerch.col + 2.6)
  for (let t = 0; t < 60 && !run.ground; t++) go()
  assert.equal(feetRow(run), summit.row, 'back down on the summit')
}

function finish(run: PlumberRun, go: Step) {
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) go(['right'])
}

// 1. Respawn: past the transformer landing's checkpoint a misjudged leap
// drops her into the storm; she respawns on the landing and climbs on.
{
  const run = freshRun()
  const go = stepOf(run)
  climbTower(run, go, LOWER)
  walk(run, go, landing.checkpoint + 0.5)
  const flag = run.checkpoints.find(
    (c) => Math.abs(c.x - (landing.checkpoint + 0.5) * TILE) < TILE,
  )!
  assert.ok(flag.reached, 'the transformer landing checkpoint is reached')
  walk(run, go, landing.to - 1.5)
  for (let i = 0; i < 600 && run.deaths === 0; i++) go(['right'])
  for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) go()
  for (let i = 0; i < 30; i++) go()
  assert.equal(run.deaths, 1, 'the gallery gaps are a real drop')
  assert.equal(feetRow(run), landing.row, 'back on the transformer landing')
  assert.ok(
    Math.abs(run.hero.x - (landing.checkpoint + 0.5) * TILE) < TILE,
    'at the checkpoint',
  )
  crossGallery(run, go)
  climbTower(run, go, UPPER)
  runTest(run, go)
  finish(run, go)
  assert.equal(run.mode, 'clear')
  assert.equal(run.deaths, 1)
  console.log(`respawn replay cleared in ${(run.tick / 60).toFixed(1)} s`)
}

// 2. Wildwater, Charged: the tap in the atrium magnetizes her. She walks up
// the atrium's west wall, sticks to its ceiling and walks along it upside
// down to the Pearl, far above any jump.
{
  const { tap, pearl } = ROD_RUN.wildwater
  const { atrium } = ROD_RUN
  /** Up the west wall and along the ceiling toward the Pearl. */
  const magnetWalk = (run: PlumberRun, go: Step) => {
    let walled = false
    for (let i = 0; i < 400 && !run.ceilingWalking; i++) {
      go(['left'])
      if (run.wallWalking) walled = true
    }
    for (let i = 0; i < 300 && run.wildwaterActive; i++) {
      if (run.hero.x > (pearl.col + 0.5) * TILE) break
      go(['right'])
    }
    return walled
  }
  // Without the charge the wall is only a wall and the Pearl is out of reach.
  const plain = freshRun()
  const plainGo = stepOf(plain)
  walk(plain, plainGo, atrium.wall + 1.6)
  for (let i = 0; i < 120; i++) plainGo(['left'])
  assert.equal(plain.wallWalking, false)
  assert.equal(feetRow(plain), ROD_RUN.base, 'she cannot walk up a wall')
  walk(plain, plainGo, pearl.col + 0.5)
  for (let i = 0; i < 3; i++)
    jumpTo(plain, plainGo, pearl.col + 0.5, ROD_RUN.base)
  assert.equal(plain.pearls.size, 0, 'no jump reaches the Pearl')

  const notes: Notes[] = []
  const run = freshRun(notes)
  const go = stepOf(run)
  walk(run, go, tap.col + 0.5)
  go([], ['x'])
  assert.ok(run.wildwaterActive && run.charged, 'the tap charges her')
  assert.ok(notes.includes(PLUMBER_ACTION_CUES.rodHum.notes), 'a charged hum')
  const start = run.tick
  assert.ok(magnetWalk(run, go), 'she walks up the iron wall')
  assert.equal(run.wildwaterActive, false, 'the Pearl ends Charged')
  assert.ok(run.pearls.has(def.code), 'the Pearl is kept')
  assert.equal(run.charged, false)
  for (let i = 0; i < 120 && !run.ground; i++) go()
  assert.equal(feetRow(run), ROD_RUN.base, 'she drops back to the floor')
  assert.equal(run.deaths, 0)
  console.log(
    `Lightning Rod Run Wildwater: Charged walk to the Pearl in ${((run.tick - start) / 60).toFixed(1)} s`,
  )

  // On the ceiling she hangs upside down until Down lets go; the climb is
  // a steady walk, not a jump.
  const hang = freshRun()
  const hangGo = stepOf(hang)
  walk(hang, hangGo, tap.col + 0.5)
  hangGo([], ['x'])
  walk(hang, hangGo, atrium.wall + 1.6)
  const rises: number[] = []
  for (let i = 0; i < 400 && !hang.ceilingWalking; i++) {
    const y = hang.hero.y
    hangGo(['left'])
    if (hang.wallWalking) rises.push(y - hang.hero.y)
  }
  assert.ok(rises.length > 30)
  assert.ok(
    rises.slice(5).every((dy) => Math.abs(dy - CHARGED_CLIMB) < 0.01),
    'a steady walk up the wall',
  )
  assert.equal(
    Math.round(hang.hero.y / TILE),
    atrium.ceiling + 1,
    'feet on the ceiling',
  )
  for (let i = 0; i < 20; i++) hangGo(['right'])
  assert.ok(hang.ceilingWalking, 'she walks along the ceiling')
  assert.ok(hang.hero.x > (atrium.wall + 3) * TILE)
  hangGo([], ['down'])
  assert.equal(hang.ceilingWalking, false, 'Down lets go')
  for (let i = 0; i < 120 && !hang.ground; i++) hangGo()
  assert.equal(feetRow(hang), ROD_RUN.base)
  assert.ok(hang.charged, 'still charged after letting go')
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

// 3. Each strike is telegraphed by the rod's hum, and Ballast Boots draw the
// strike: three tiles off the rod a plain heroine is safe, but a heroine in
// the boots is struck and the hit knocks the boots off.
{
  const rod = rods.find((r) => r.row === LOWER.ground - ROD_STOREY)!
  const spot = rod.col + 0.5 + 3
  assert.ok(3 * TILE >= ROD_REACH && 3 * TILE < ROD_PULL)
  const notes: Notes[] = []
  const plain = freshRun(notes)
  place(plain, spot, rod.row)
  const hearts = plain.hearts
  let hummed = -1
  let struck = -1
  for (let i = 0; i < 2 * rod.period && struck < 0; i++) {
    const before = notes.length
    frame(plain)
    const heard = notes.slice(before)
    if (heard.includes(PLUMBER_ACTION_CUES.rodHum.notes) && hummed < 0)
      hummed = plain.tick
    if (heard.includes(PLUMBER_ACTION_CUES.rodStrike.notes) && hummed > 0)
      struck = plain.tick
  }
  assert.ok(hummed > 0 && struck > hummed, 'the rod hums, then strikes')
  assert.equal(struck - hummed, ROD_HUM, 'a full second of humming first')
  assert.equal(plain.rodStrikes, 0, 'out of reach without the boots')
  assert.equal(plain.hearts, hearts)

  const booted = freshRun()
  place(booted, spot, rod.row)
  booted.power = 'ballast'
  for (let i = 0; i < rod.period + 20 && booted.rodStrikes === 0; i++)
    frame(booted)
  assert.equal(booted.rodStrikes, 1, 'the boots draw the strike to her')
  assert.equal(booted.power, null, 'the strike knocks the boots off')
  assert.equal(booted.hearts, hearts, 'the boots took the hit, not a heart')
  assert.equal(lightningRodState(rod, booted.tick), 'strike')

  // Standing right by a rod through a strike costs a heart.
  const close = freshRun()
  place(close, rod.col + 0.5 + 1, rod.row)
  for (let i = 0; i < rod.period + 20 && close.rodStrikes === 0; i++)
    frame(close)
  assert.equal(close.rodStrikes, 1)
  assert.equal(close.hearts, hearts - 1)
  // The strike fills only its own storey: the storey above stays safe.
  const above = freshRun()
  place(above, rod.col + 0.5 + 1, rod.row - ROD_STOREY)
  for (let i = 0; i < rod.period + 20; i++) frame(above)
  assert.equal(above.rodStrikes, 0, `${ROD_HEIGHT} rows of air, no more`)
}

// 4. The storm gallery: a gust shortens a plain jump over a gap into the
// drop; the same jump in Ballast Boots, which the gust cannot push, lands.
{
  const [first, second] = ROD_RUN.girders
  const rod = rods.find((r) => r.col >= second.from && r.col <= second.to)!
  const tryJump = (boots: boolean) => {
    const run = freshRun()
    const go = stepOf(run)
    place(run, first.to - 0.2, landing.row)
    if (boots) run.power = 'ballast'
    // She leans into the gusts to hold the girder's edge while she waits.
    const hold = run.hero.x
    for (
      let i = 0;
      i < 2000 && !(run.tick % 300 === 0 && toStrike(run, rod) > 90);
      i++
    ) {
      const drift = run.hero.x - hold
      go(drift < -1 ? ['right'] : drift > 1 ? ['left'] : [])
    }
    assert.equal(run.deaths, 0, 'she held the girder through the gusts')
    assert.ok(run.windAt(run.hero.x, run.tick) < 0, 'a gust is blowing')
    jumpTo(run, go, second.from + 1.5, landing.row)
    for (let i = 0; i < 400 && modeOf(run) === 'play' && !run.ground; i++) go()
    return run
  }
  const plain = tryJump(false)
  for (let i = 0; i < 400 && plain.deaths === 0; i++) frame(plain)
  assert.equal(plain.deaths, 1, 'the gust drops a plain jump into the storm')
  const heavy = tryJump(true)
  assert.equal(feetRow(heavy), landing.row, 'the boots hold the line')
  assert.ok(heavy.hero.x >= second.from * TILE)
  assert.equal(heavy.deaths, 0)
}

// 5. Localized Test witness: from the terrace, four rods in a strike
// sequence. Idling on a perch is struck; reading the sequence climbs all
// four untouched.
{
  const idle = freshRun()
  const idleGo = stepOf(idle)
  place(idle, perches[0]!.col - 3.5, ROD_RUN.roof)
  for (let t = 0; t < 400 && toStrike(idle, testRods[0]!) < 100; t++) idleGo()
  assert.ok(jumpTo(idle, idleGo, perches[0]!.col + 0.5, perches[0]!.row, true))
  for (let t = 0; t < 200 && idle.rodStrikes === 0; t++) idleGo()
  assert.equal(idle.rodStrikes, 1, 'a perch is struck in its turn')

  const run = freshRun()
  const go = stepOf(run)
  place(run, perches[0]!.col - 3.5, ROD_RUN.roof)
  const start = run.tick
  const struck = new Set<number>()
  const watch: Step = (held, pressed) => {
    go(held, pressed)
    testRods.forEach((rod, i) => {
      if (lightningRodState(rod, run.tick) === 'strike') struck.add(i)
    })
  }
  for (const [i, perch] of perches.entries()) {
    for (let t = 0; t < 400 && toStrike(run, testRods[i]!) < 100; t++) watch()
    assert.ok(jumpTo(run, watch, perch.col + 0.5, perch.row, true))
  }
  assert.ok(jumpTo(run, watch, summit.from + 1.5, summit.row, true))
  assert.equal(struck.size, 4, 'every rod struck as she climbed past it')
  assert.equal(run.rodStrikes, 0, 'the Test climbed untouched')
  finish(run, go)
  assert.equal(run.mode, 'clear', 'the summit goal clears the course')
  assert.equal(run.deaths, 0)
  console.log(
    `Lightning Rod Run Test: four rods climbed in ${((run.tick - start) / 60).toFixed(1)} s`,
  )
}

// 6. The Gear on the top rod: a jump into a strike is struck; the same jump
// in the gap between two strikes takes the Gear. No jump from the summit
// off to the side reaches it.
{
  const early = freshRun()
  const earlyGo = stepOf(early)
  place(early, gearPerch.col + 0.5, summit.row)
  for (let t = 0; t < 400 && toStrike(early, gearRod) !== 12; t++) earlyGo()
  jumpTo(early, earlyGo, gearPerch.col + 0.5, gearPerch.row)
  assert.equal(early.rodStrikes, 1, 'a jump into the strike is struck')
  const run = freshRun()
  const go = stepOf(run)
  place(run, gearPerch.col - 2.5, summit.row)
  grabGear(run, go)
  assert.ok(run.gears.has(def.code))
  assert.equal(run.rodStrikes, 0)
}

// 7. Connected clear from the map: node 5-4 plays Lightning Rod Run, and
// ordinary input climbs both towers, visits the coil room, crosses the
// gallery, runs the Test, takes the Gear and clears the summit goal, then
// returns to the map with the road on to Thunder Station open.
{
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: CAMPAIGN.findIndex((course) => course.code === '5-4'),
        node: ROD_RUN_NODE_ID,
        score: 0,
        lives: 3,
        tokens: 0,
        done: ['5-1', '5-2', '5-h', '5-3', '5-f'],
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
    frame(full, held, pressed)
    if (modeOf(full) === 'play') ticks++
  }
  go([], ['start'])
  for (let i = 0; i < 6 && modeOf(full) !== 'play'; i++) {
    go([], ['a'])
    for (let t = 0; t < 240 && modeOf(full) !== 'play'; t++) go()
  }
  assert.equal(full.mode, 'play')
  assert.equal(full.stage.code, def.code, 'node 5-4 plays Lightning Rod Run')
  assert.ok(!nodeReachable('5-castle', full.progress), 'the castle waits')
  climbTower(full, go, LOWER)
  const lower = ticks
  walk(full, go, landing.checkpoint + 0.5)
  assert.ok(
    full.checkpoints.some((c) => c.reached),
    'the mid checkpoint',
  )
  coilRoom(full, go)
  const room = ticks
  crossGallery(full, go)
  const gallery = ticks
  climbTower(full, go, UPPER)
  const upper = ticks
  runTest(full, go)
  const test = ticks
  grabGear(full, go)
  finish(full, go)
  assert.equal(full.mode, 'clear', 'Lightning Rod Run cleared from the map')
  assert.ok(full.cleared.includes(def.code))
  assert.ok(full.gears.has(def.code), 'the Gear came home with her')
  assert.equal(full.deaths, 0, 'the connected route clears without a death')
  assert.equal(full.rodStrikes, 0, 'and without a strike')
  assert.ok(
    ticks >= 60 * 135 && ticks <= 60 * 270,
    `the full course plays in its 4.5-minute band, 135-270 s (${ticks} ticks)`,
  )
  console.log(
    `Lightning Rod Run connected route: ${(ticks / 60).toFixed(2)} s (lower tower ${(lower / 60).toFixed(1)}, coil room ${((room - lower) / 60).toFixed(1)}, gallery ${((gallery - room) / 60).toFixed(1)}, upper tower ${((upper - gallery) / 60).toFixed(1)}, Test ${((test - upper) / 60).toFixed(1)}), ${stage.cols}x${stage.rows} tiles, ${rods.length} rods, ${full.deaths} deaths`,
  )
  for (let i = 0; i < 900 && modeOf(full) !== 'map'; i++) frame(full)
  assert.equal(modeOf(full), 'map', 'back on the map')
  assert.ok(full.done.has(ROD_RUN_NODE_ID), 'node 5-4 is cleared on the map')
  assert.ok(
    nodeReachable('5-castle', full.progress),
    'the road on to Thunder Station opens',
  )
}

console.log('Save the Plumber Lightning Rod Run: ok')
