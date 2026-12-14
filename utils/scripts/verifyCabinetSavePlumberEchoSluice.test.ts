// Real-input regression for Save the Plumber 6-3 Echo Sluice (conductor
// save-the-plumber t-069, GEN2-WORLDS.md 6-3). Map node 6-3 plays the Gen-1
// course 6-3, extended in place: the Gen-1 sluice is kept up to the flat
// floor past its Bottled Storm vial, where the echo works are let in.
// Sluice gates lift to noise (a ground pound, a Ballast Boots landing, a
// Bottled Storm gust), and the same noise wakes the puddle mimics in range.
// The sluice control is the mid checkpoint; its pipe door leads up into the
// flooded gallery for the Tidecoat. The Gear waits behind the hush gate,
// the quietest, which only a dropped crate's thud lifts. Sound Made Solid
// (Wildwater) turns her footsteps into rising ring-waves she can stand on.
// The Test is a noise-gate sequence over open water. Every check below
// plays ordinary input frames.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  ECHO_AQUEDUCT,
  ECHO_BAY,
  ECHO_BELLS,
  ECHO_CISTERN,
  ECHO_CONTROL,
  ECHO_CULVERT,
  ECHO_DRAINS,
  ECHO_FLOOR,
  ECHO_GALLERY,
  ECHO_GATES,
  ECHO_INSERT,
  ECHO_LOCKS,
  ECHO_LOFT,
  ECHO_MARSH,
  ECHO_SHOT,
  ECHO_SPLICE,
  ECHO_STEPS,
  ECHO_TEST,
  ECHO_TOWER,
  ECHO_WATER,
  ECHO_YARD,
  GEAR_COURSE_CODES,
  SOLID_SLUICE,
  SOLID_WATER,
  TILE,
  WILDWATER_COURSE_CODES,
  WORLD_SIX,
  echoLocks,
  echoSpillLocks,
  enclosedPipeRooms,
  parseStage,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import {
  ECHO_HUSH_REACH,
  ECHO_OPEN,
  ECHO_REACH,
  ECHO_RING_RISE,
  HERO_TALL,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { PLUMBER_ROSTER } from '../arcade/games/savePlumberRoster'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = WORLD_SIX.find((course) => course.code === '6-3')!
const stage = parseStage(def)
const modeOf = (run: PlumberRun): string => run.mode
type Input = ReturnType<typeof emptyInput>
const pilotOf = (run: PlumberRun) => run as unknown as { pilotInput(): Input }
const hitsOf = (run: PlumberRun) =>
  (run as unknown as { stageHits: number }).stageHits
const GEN1_COLS = 487

// Wiring: node 6-3 plays Gen-1 code 6-3, now Echo Sluice.
assert.equal(def.name, 'Echo Sluice')
assert.equal(stageNode('6-3')?.id, '6-3')
assert.equal(mapNode('6-3')?.kind, 'level')
assert.ok(nodeBuilt(mapNode('6-3')))
assert.ok(GEAR_COURSE_CODES.includes(def.code))
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
assert.equal(def.wildwater?.name, 'Sound Made Solid')
assert.deepEqual(def.wildwater?.soundSolid, ECHO_BAY.pit)
assert.deepEqual(def.echoGates, ECHO_GATES)
assert.equal(def.secretExit, undefined, '6-3 has only its normal exit')

const solid = (col: number, row: number) => stage.solid[row * stage.cols + col]!
const spawnsOf = (kind: string) =>
  stage.spawns.filter((spawn) => spawn.kind === kind)
const spawnAt = (kind: string, col: number, row: number) =>
  spawnsOf(kind).some((spawn) => spawn.col === col && spawn.row === row)
const gateOf = (col: number) => ECHO_GATES.find((gate) => gate.col === col)!

// Layout: the Gen-1 sluice up to the splice, the insert, then the rest of
// the Gen-1 sluice moved east.
{
  assert.equal(stage.rows, 24)
  assert.equal(stage.cols, GEN1_COLS + ECHO_INSERT)
  // The sections follow one another from the splice to the end of the insert.
  const sections = [
    ECHO_YARD,
    ECHO_LOCKS,
    ECHO_CULVERT,
    ECHO_BELLS,
    ECHO_TOWER,
    ECHO_CONTROL,
    ECHO_SHOT,
    ECHO_STEPS,
    ECHO_AQUEDUCT,
    ECHO_CISTERN,
    ECHO_LOFT,
    ECHO_MARSH,
    ECHO_DRAINS,
    ECHO_BAY,
    ECHO_TEST,
  ]
  assert.equal(sections[0]!.left, ECHO_SPLICE)
  for (let k = 1; k < sections.length; k++)
    assert.ok(sections[k]!.left > sections[k - 1]!.left)
  assert.equal(ECHO_TEST.left + ECHO_TEST.width, ECHO_SPLICE + ECHO_INSERT)
  assert.deepEqual(
    spawnsOf('goal').map((spawn) => [spawn.col, spawn.row]),
    [[482 + ECHO_INSERT, 20]],
    'the Gen-1 goal valve, moved east',
  )
  assert.deepEqual(
    spawnsOf('gear').map((spawn) => [spawn.col, spawn.row]),
    [[ECHO_LOFT.gear.col, ECHO_LOFT.gear.row]],
    'the only Gear is in the hush loft',
  )
  assert.deepEqual(
    spawnsOf('checkpoint').map((spawn) => spawn.col),
    [140, ECHO_CONTROL.checkpoint],
  )
  // The splice joins floor to floor.
  for (const col of [ECHO_SPLICE - 1, ECHO_SPLICE, ECHO_SPLICE + ECHO_INSERT])
    assert.ok(solid(col, ECHO_FLOOR) && !solid(col, ECHO_FLOOR - 1))
  // Every noise gate: sluice cells from top to bottom, and nothing else.
  assert.ok(ECHO_GATES.length >= 30, `${ECHO_GATES.length} noise gates`)
  for (const gate of ECHO_GATES)
    for (let row = gate.top; row <= gate.bottom; row++)
      assert.equal(solid(gate.col, row), SOLID_SLUICE, `gate ${gate.col}`)
  const hush = ECHO_GATES.filter((gate) => gate.hush)
  assert.deepEqual(
    hush.map((gate) => gate.col),
    [ECHO_LOFT.hush],
    'one hush gate',
  )
  // Every open-water pit holds water from ECHO_WATER down, air above.
  const pits = [
    ...echoLocks().map((lock) => lock.pit),
    ...echoSpillLocks().map((lock) => lock.pit),
    ECHO_TOWER.pit,
    ...ECHO_SHOT.shots,
    ...ECHO_DRAINS.shafts,
  ]
  for (const pit of pits)
    for (let col = pit.from; col <= pit.to; col++) {
      assert.equal(solid(col, ECHO_FLOOR), 0, `open pit at ${col}`)
      for (let row = ECHO_WATER; row < 24; row++)
        assert.equal(solid(col, row), SOLID_WATER, `water at ${col},${row}`)
    }
  // The spill locks rise and fall over the water.
  assert.ok(new Set(echoSpillLocks().map((lock) => lock.top)).size >= 3)
  // The long shot: each far gate stands beyond the reach of a noise made on
  // the near lip, but within a gust's flight.
  for (const shot of ECHO_SHOT.shots)
    assert.ok(
      (shot.gate - (shot.from - 0.5)) * TILE > ECHO_REACH,
      'out of reach from the near lip',
    )
  // The bell chain's chambers are narrower than one noise's reach, but the
  // next-but-one gate is beyond it.
  const bells = ECHO_BELLS.gates
  assert.ok((bells[2]! - bells[0]! - 1) * TILE > ECHO_REACH)
  // The sluice control: a roof over walls standing down to doorways; its
  // control wheel lifts the east sluice.
  for (let col = ECHO_CONTROL.roof.from; col <= ECHO_CONTROL.roof.to; col++)
    assert.ok(solid(col, ECHO_CONTROL.roof.row))
  for (const col of ECHO_CONTROL.walls.slice(0, 3))
    for (let row = ECHO_CONTROL.door; row < ECHO_FLOOR; row++)
      assert.equal(solid(col, row), 0, 'the doorway under the wall')
  assert.ok(spawnAt('valve', ECHO_CONTROL.wheel.col, ECHO_CONTROL.wheel.row))
  assert.ok(solid(ECHO_CONTROL.sluice, ECHO_FLOOR - 1), 'the east sluice')
  assert.ok(
    spawnAt(
      'power-tidecoat',
      ECHO_CONTROL.tidecoat.col,
      ECHO_CONTROL.tidecoat.row,
    ),
    'a Tidecoat on the shelf',
  )
  assert.ok(ECHO_CONTROL.shelf.row === ECHO_CONTROL.tidecoat.row + 1)
  // The flooded gallery: the sealed pipe room over the control, full of
  // water past its dry ledge.
  const pipePair = stage.doors.find(
    (door) => door.col === ECHO_CONTROL.pipe && door.row === ECHO_FLOOR,
  )!
  assert.deepEqual(stage.doors[pipePair.to], {
    col: ECHO_GALLERY.exit,
    row: ECHO_GALLERY.floor,
    to: stage.doors.indexOf(pipePair),
  })
  const gallery = enclosedPipeRooms(stage).find(
    (room) => room.left === ECHO_GALLERY.left * TILE,
  )!
  assert.ok(gallery, 'the flooded gallery is a sealed pipe room')
  assert.equal(gallery.top, ECHO_GALLERY.top * TILE)
  let water = 0
  for (let col = ECHO_GALLERY.water.from; col <= ECHO_GALLERY.water.to; col++)
    for (let row = ECHO_GALLERY.top + 1; row < ECHO_GALLERY.floor; row++)
      if (solid(col, row) === SOLID_WATER) water++
  assert.ok(water > 100, `the gallery is flooded (${water} water cells)`)
  assert.ok(spawnAt('heart', ECHO_GALLERY.heart, ECHO_GALLERY.floor - 1))
  // The hush loft: a sealed nook behind the hush gate holds the Gear.
  for (let col = ECHO_LOFT.hush; col <= ECHO_LOFT.to; col++) {
    assert.ok(solid(col, ECHO_LOFT.floor) && solid(col, ECHO_LOFT.ceiling))
  }
  for (let row = ECHO_LOFT.ceiling; row <= ECHO_LOFT.floor; row++)
    assert.ok(solid(ECHO_LOFT.to, row), 'the nook is closed to the east')
  assert.ok(spawnAt('power-lift', ECHO_LOFT.lift.col, ECHO_LOFT.lift.row))
  assert.equal(
    solid(ECHO_LOFT.crate.col, ECHO_LOFT.crate.row),
    stage.solid[ECHO_LOFT.crate.row * stage.cols + ECHO_LOFT.crate.col],
  )
  assert.ok(solid(ECHO_LOFT.crate.col, ECHO_LOFT.crate.row), 'the crate')
  // The bay: posts over open water, the Pearl high over the middle post.
  for (const post of ECHO_BAY.posts)
    for (let row = ECHO_FLOOR; row < 24; row++)
      assert.ok(solid(post, row) && solid(post + 1, row), 'a post')
  assert.equal(ECHO_BAY.pearl.col, ECHO_BAY.posts[2])
  assert.ok(
    (ECHO_FLOOR - ECHO_BAY.pearl.row) * TILE > 86 + 2 * HERO_TALL,
    'the Pearl hangs far above a plain jump from the post',
  )
  // The Test: four gates standing in open water between posts.
  for (const col of ECHO_TEST.gates) {
    assert.equal(gateOf(col).bottom, ECHO_FLOOR)
    for (let row = ECHO_WATER; row < 24; row++)
      assert.equal(solid(col, row), SOLID_WATER, 'the gate stands in water')
  }
  for (const post of ECHO_TEST.posts)
    for (let col = post.from; col <= post.to; col++)
      assert.ok(solid(col, ECHO_FLOOR))
  for (const col of ECHO_TEST.mimics)
    assert.ok(spawnAt('puddle-mimic', col, ECHO_FLOOR - 1))
  assert.ok(spawnAt('power-ballast', ECHO_TEST.boots.col, ECHO_TEST.boots.row))
  // A noise power waits before every run of gates.
  assert.ok(
    spawnAt('power-ballast', ECHO_LOCKS.boots.col, ECHO_LOCKS.boots.row),
  )
  assert.ok(
    spawnAt('power-storm', ECHO_CONTROL.storm.col, ECHO_CONTROL.storm.row),
  )
  assert.ok(spawnAt('power-storm', ECHO_MARSH.storm.col, ECHO_MARSH.storm.row))
}

/** A run of the authored course from a relocated spawn (fixtures only). */
function fixture(col: number, row = ECHO_FLOOR - 1, power?: string) {
  const level: StageDef = {
    ...def,
    rows: def.rows.map((line, r) => {
      const clean = line.replace('@', '.')
      return r === row
        ? clean.slice(0, col) + '@' + clean.slice(col + 1)
        : clean
    }),
  }
  const run = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: level },
  )
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  if (power) run.power = power as PlumberRun['power']
  return run
}

const gateOpen = (run: PlumberRun, col: number) =>
  run.solidAt(col, gateOf(col).bottom) === 0
const mimicNear = (run: PlumberRun, col: number) =>
  run.foes.find(
    (foe) =>
      foe.kind === 'puddle-mimic' &&
      Math.abs(foe.homeX - (col + 0.5) * TILE) < 2,
  )!

/** A hop in place, held full, until she stands again. */
function hop(run: PlumberRun, go = frame) {
  go(run, ['a'], ['a'])
  for (let i = 0; i < 14; i++) go(run, ['a'])
  for (let i = 0; i < 120 && !run.ground && run.mode === 'play'; i++) go(run)
  for (let i = 0; i < 4 && run.mode === 'play'; i++) go(run)
}

/** Swing at any mimic awake and close, until none is left near her. */
function clearMimics(run: PlumberRun, go = frame) {
  for (let i = 0; i < 240 && run.mode === 'play'; i++) {
    const foe = run.foes.find(
      (each) =>
        each.kind === 'puddle-mimic' &&
        each.state !== 'gone' &&
        each.state !== 'idle' &&
        !each.fade &&
        Math.abs(each.x - run.hero.x) < 70 &&
        Math.abs(each.y - (run.hero.y + HERO_TALL)) < 24,
    )
    if (!foe) return
    const face: ArcadeButton = foe.x < run.hero.x ? 'left' : 'right'
    const facing = (run as unknown as { facing: number }).facing
    if ((face === 'left') !== facing < 0) go(run, [face])
    else go(run, [], i % 6 === 0 ? ['x'] : [])
  }
}

// 1. Noise, localized. A Bottled Storm gust lifts the bell yard's first gate
// and wakes the mimic asleep behind it; the gate drops again in ECHO_OPEN.
{
  const gate = ECHO_YARD.gates[0]!
  const run = fixture(gate - 3, ECHO_FLOOR - 1, 'bottled-storm')
  const mimic = mimicNear(run, ECHO_YARD.mimics[0]!)
  assert.equal(run.solidAt(gate, ECHO_FLOOR - 1), SOLID_SLUICE, 'shut')
  assert.equal(mimic.state, 'idle', 'asleep')
  frame(run, ['right'])
  frame(run, [], ['x'])
  assert.ok(gateOpen(run, gate), 'the gust lifts the gate')
  assert.notEqual(mimic.state, 'idle', 'and wakes the mimic behind it')
  walkTo(run, gate - 6)
  for (let i = 0; i < ECHO_OPEN && run.mode === 'play'; i++) frame(run)
  assert.ok(!gateOpen(run, gate), 'the gate drops again')
  // A gate never drops onto her: standing in it keeps it lifted.
  const stay = fixture(gate - 2, ECHO_FLOOR - 1, 'bottled-storm')
  frame(stay, [], ['x'])
  walkTo(stay, gate + 0.5)
  for (let i = 0; i < ECHO_OPEN + 30; i++) frame(stay)
  assert.ok(gateOpen(stay, gate), 'held up over her')
  // Out of reach, nothing happens; with no noise power, a hop is silent.
  const far = fixture(gate - 9, ECHO_FLOOR - 1, 'bottled-storm')
  frame(far, ['right'])
  frame(far, [], ['x'])
  assert.ok(!gateOpen(far, gate), 'out of reach')
  const quiet = fixture(gate - 3)
  quiet.power = null
  hop(quiet)
  assert.ok(!gateOpen(quiet, gate), 'a light landing is no noise')
  console.log('Echo Sluice noise: gust lifts the gate, wakes the mimic')
}

// A Ballast Boots landing lifts a lock gate; Tala's ground pound does too.
{
  const lock = echoLocks()[0]!
  const run = fixture(lock.island.from + 1, ECHO_FLOOR - 1, 'ballast')
  assert.ok(!gateOpen(run, lock.gate))
  hop(run)
  assert.ok(gateOpen(run, lock.gate), 'a Ballast Boots landing lifts it')
  const tala = PLUMBER_ROSTER.findIndex((m) => m.special.key === 'pound')
  const pound = fixture(lock.island.from + 1)
  pound.power = null
  pound.heroineSeed = tala
  assert.equal(pound.specialKind, 'pound')
  frame(pound, [], ['y'])
  assert.ok(gateOpen(pound, lock.gate), "Tala's ground pound lifts it")
  console.log('Echo Sluice noise: Ballast landing and ground pound')
}

// The long shot: on the near lip a Ballast hop cannot reach the far gate; a
// Bottled Storm gust fired across cracks against it and rings it open.
{
  const shot = ECHO_SHOT.shots[0]!
  const boots = fixture(shot.from - 1, ECHO_FLOOR - 1, 'ballast')
  hop(boots)
  assert.ok(!gateOpen(boots, shot.gate), 'too far for a landing')
  const run = fixture(shot.from - 1, ECHO_FLOOR - 1, 'bottled-storm')
  frame(run, ['right'])
  frame(run, [], ['x'])
  assert.ok(!gateOpen(run, shot.gate), 'not at the shot itself')
  for (let i = 0; i < 40 && !gateOpen(run, shot.gate); i++) frame(run)
  assert.ok(gateOpen(run, shot.gate), 'the gust rings it on impact')
  assert.ok(jumpTo(run, shot.gate + 2.5, ECHO_FLOOR), 'across and through')
  console.log('Echo Sluice long shot: the gust rings the far gate')
}

// The hush gate opens only to a dropped crate's thud; loud noise shuts it.
{
  const hushGate = gateOf(ECHO_LOFT.hush)
  assert.ok(ECHO_HUSH_REACH < ECHO_REACH)
  const loud = fixture(ECHO_LOFT.hush - 3, ECHO_LOFT.floor - 1, 'ballast')
  hop(loud)
  assert.ok(!gateOpen(loud, ECHO_LOFT.hush), 'a loud landing cannot lift it')
  const run = fixture(ECHO_LOFT.crate.col - 2, ECHO_LOFT.floor - 1)
  run.power = 'pocket-lift'
  walkTo(run, ECHO_LOFT.crate.col - 1.2)
  frame(run, ['right'])
  frame(run, [], ['x'])
  assert.ok(run.carrying, 'Pocket Lift lifts the crate')
  walkTo(run, ECHO_LOFT.hush - 3)
  frame(run, ['right'])
  frame(run, [], ['x'])
  for (let i = 0; i < 40 && !gateOpen(run, ECHO_LOFT.hush); i++) frame(run)
  assert.ok(gateOpen(run, ECHO_LOFT.hush), "the crate's thud lifts it")
  assert.equal(hushGate.hush, true)
  // A loud noise near it now shuts it again.
  run.power = 'ballast'
  hop(run)
  assert.ok(!gateOpen(run, ECHO_LOFT.hush), 'loud noise shuts the hush gate')
  console.log('Echo Sluice hush gate: only a dropped crate lifts it')
}

/** Ring the gate ahead from where she stands, then wait out any mimic. */
function ringGate(run: PlumberRun, col: number, go = frame) {
  for (let i = 0; i < 3 && !gateOpen(run, col); i++) {
    if (run.power === 'bottled-storm') {
      go(run, ['right'])
      go(run, [], ['x'])
      for (let k = 0; k < 20; k++) go(run)
    } else hop(run, go)
  }
  clearMimics(run, go)
}

// 2. The Test, localized: with the near bank's Ballast Boots she rings each
// gate from the post before it, strikes the mimic it wakes and leaps
// through. Leaping without a noise, she strikes the shut gate and falls into
// the water.
{
  const run = fixture(ECHO_TEST.left + 1)
  walkTo(run, ECHO_TEST.boots.col + 0.5)
  assert.equal(run.power, 'ballast')
  const stands = [
    ECHO_TEST.bank - 1,
    ...ECHO_TEST.posts.slice(0, -1).map((post) => post.to - 1),
  ]
  ECHO_TEST.gates.forEach((gate, k) => {
    walkTo(run, stands[k]! + 0.5)
    ringGate(run, gate)
    assert.ok(gateOpen(run, gate), `gate ${k + 1} rung open`)
    walkTo(run, stands[k]! + 0.5)
    const post = ECHO_TEST.posts[k]!
    assert.ok(jumpTo(run, post.from + 2.5, ECHO_FLOOR), `onto post ${k + 1}`)
    clearMimics(run)
  })
  assert.equal(run.deaths, 0)
  assert.equal(run.mode, 'play')
  assert.equal(hitsOf(run), 0, 'crossed without a hit')
  for (const col of ECHO_TEST.mimics)
    assert.ok(
      mimicNear(run, col).state !== 'idle',
      'every post mimic was woken by noise',
    )
  const careless = fixture(ECHO_TEST.bank - 1, ECHO_FLOOR - 1, 'ballast')
  for (let i = 0; i < 200 && careless.mode === 'play'; i++)
    frame(careless, ['right', 'b'], i % 40 === 0 ? ['a'] : [])
  assert.notEqual(careless.mode, 'play', 'without a noise she falls in')
  console.log('Echo Sluice Test: four gates rung and crossed over open water')
}

/** On the middle post, climb the ring-waves to the Pearl. */
function ringClimb(run: PlumberRun, go = frame): boolean {
  const x = (ECHO_BAY.pearl.col + 0.5) * TILE
  for (let k = 0; k < 12 && !run.pearls.has(def.code); k++) {
    if (run.mode !== 'play') return false
    // Step under the Pearl while the ring rises, then hop from its top.
    for (let i = 0; i < 30 && run.mode === 'play'; i++) {
      const dx = x - run.hero.x - run.hero.vx * 4
      go(run, Math.abs(dx) < 2 ? [] : [dx > 0 ? 'right' : 'left'])
    }
    go(run, ['a'], ['a'])
    for (let i = 0; i < 18; i++) go(run, ['a'])
    for (let i = 0; i < 90 && !run.ground && run.mode === 'play'; i++) {
      if (run.pearls.has(def.code)) break
      go(run)
    }
  }
  return run.pearls.has(def.code)
}

/** Cross the bay's posts from the near bank to the middle post. */
function toMiddlePost(run: PlumberRun) {
  for (const post of ECHO_BAY.posts.slice(0, 3)) {
    walkTo(run, post - 4.4)
    assert.ok(jumpTo(run, post + 1, ECHO_FLOOR), `onto the post at ${post}`)
  }
}

// 3. Sound Made Solid, localized at its tap: her footsteps leave rising
// ring-waves, and climbing them from the middle post takes the Pearl.
// Without Wildwater the same hops leave no ring and never reach it.
{
  const run = fixture(ECHO_BAY.tap.col)
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive, 'the tap starts Sound Made Solid')
  toMiddlePost(run)
  const ring = run.echoRing
  assert.ok(ring?.echo, 'her landing left a ring-wave')
  for (let i = 0; i < 60; i++) frame(run)
  assert.ok(
    Math.abs(run.hero.y + HERO_TALL - (ring.echo.y - ECHO_RING_RISE)) < 1,
    `the ring rises and carries her (${run.hero.y + HERO_TALL} vs ${ring.echo.y})`,
  )
  assert.ok(run.ground, 'standing on her own echo')
  assert.ok(ringClimb(run), 'the Pearl, up a stair of ring-waves')
  assert.equal(run.deaths, 0)
  assert.equal(run.wildwaterActive, false, 'the Pearl ends Sound Made Solid')
  assert.equal(run.echoRing, null, 'and its ring-wave')
  for (let i = 0; i < 120 && !run.ground; i++) frame(run)
  assert.equal(feetRow(run), ECHO_FLOOR, 'back down on the post')
  const plain = fixture(ECHO_BAY.tap.col)
  toMiddlePost(plain)
  assert.equal(plain.echoRing, null, 'no ring without Wildwater')
  ringClimb(plain)
  assert.equal(plain.pearls.has(def.code), false, 'no Pearl without it')
  assert.equal(plain.mode, 'play')
  console.log('Sound Made Solid: ring-waves rise under her to the Pearl')
}

/** Start a campaign run on map node 6-3 and press A to play it. */
function fromMap(heroine = 3): PlumberRun {
  const index = CAMPAIGN.findIndex((course) => course.code === def.code)
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      { heroine, stage: index, node: '6-3', score: 0, lives: 3, tokens: 0 },
    ],
  })
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: file,
  })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let t = 0; t < 240 && modeOf(run) !== 'play'; t++) frame(run)
  }
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, '6-3', 'node 6-3 plays Echo Sluice')
  return run
}

const controlFlag = (run: PlumberRun) =>
  run.checkpoints.find(
    (flag) => flag.x === (ECHO_CONTROL.checkpoint + 0.5) * TILE,
  )!

/** A stepper that tracks her largest single-frame move (no teleports). */
function stepper(run: PlumberRun) {
  const state = { jump: 0 }
  const go = (held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) => {
    const x = run.hero.x
    const playing = modeOf(run) === 'play'
    const room = run.activePipeRoom
    frame(run, held, pressed)
    // A pipe door is the one warp: it moves her between gallery and hall.
    if (playing && modeOf(run) === 'play' && run.activePipeRoom === room)
      state.jump = Math.max(state.jump, Math.abs(run.hero.x - x))
  }
  const step = (
    _run: PlumberRun,
    held?: ArcadeButton[],
    pressed?: ArcadeButton[],
  ) => go(held, pressed)
  const pilot = (done: () => boolean, limit = 60 * 300) => {
    for (let i = 0; i < limit && modeOf(run) === 'play' && !done(); i++) {
      const x = run.hero.x
      run.update(pilotOf(run).pilotInput())
      if (modeOf(run) === 'play')
        state.jump = Math.max(state.jump, Math.abs(run.hero.x - x))
    }
  }
  return { state, go, step, pilot }
}

// 4. Connected first clear: A on node 6-3, the predictive pilot plays the
// whole course from the map to the goal valve, ringing every gate with the
// noise powers it picks up on the way. Nothing is relocated. The pilot rings
// with those powers before any special, so each heroine plays the same clear.
for (const heroine of [3, 2]) {
  const full = fromMap(heroine)
  const { state, pilot } = stepper(full)
  let ticks = 0
  let midTicks = -1
  pilot(() => {
    ticks++
    if (midTicks < 0 && controlFlag(full).reached) midTicks = ticks
    return false
  }, 60 * 400)
  assert.equal(full.mode, 'clear')
  assert.ok(full.cleared.includes('6-3'))
  assert.equal(full.deaths, 0, 'the connected course clears without a death')
  assert.ok(state.jump < 2 * TILE, `no teleport (largest ${state.jump} px)`)
  assert.ok(
    ticks >= 60 * 150 && ticks <= 60 * 300,
    `the course plays in its 5-minute band, 150-300 s (${ticks} ticks)`,
  )
  assert.ok(
    midTicks > ticks * 0.35 && midTicks < ticks * 0.65,
    `the sluice control is the mid point (${midTicks} of ${ticks} ticks)`,
  )
  const opened = full.echoGates.filter((gate) => !gate.hush)
  assert.ok(opened.length > 0)
  console.log(
    `Echo Sluice connected clear (${full.member.name}): ${(ticks / 60).toFixed(2)} s, ${full.deaths} deaths, ${stage.cols} columns, sluice control at ${(midTicks / 60).toFixed(2)} s`,
  )
  for (let i = 0; i < 1200 && modeOf(full) !== 'map'; i++) frame(full)
  assert.equal(modeOf(full), 'map', 'back on the map')
  assert.ok(full.done.has('6-3'))
  assert.ok(
    nodeReachable('6-f', { done: [...full.done], secrets: [...full.secrets] }),
    'the clear opens the road to 6-f',
  )
}

// 5. The flooded gallery and the Gear, from the map with ordinary input: the
// pilot reaches the sluice control; she takes the Tidecoat from the shelf,
// goes up the pipe into the flooded gallery, swims past its pillars to the
// heart and back out. The pilot plays on to the hush loft (taking Bottled
// Storm outside the control); she climbs the ledge into the loft, takes
// Pocket Lift, lifts the crate, carries it to the hush gate and drops it:
// the thud lifts the gate and the Gear is hers. Then the pilot finishes.
{
  const run = fromMap()
  const { state, go, step, pilot } = stepper(run)
  pilot(() => controlFlag(run).reached)
  assert.ok(controlFlag(run).reached)
  walkTo(run, ECHO_CONTROL.shelf.from - 1.5)
  assert.ok(
    jumpTo(run, ECHO_CONTROL.tidecoat.col + 0.5, ECHO_CONTROL.shelf.row),
    'onto the shelf',
  )
  assert.equal(run.power, 'tidecoat', 'the shelf hands out the Tidecoat')
  walkTo(run, ECHO_CONTROL.shelf.to + 1.5)
  for (let i = 0; i < 60 && !run.ground; i++) go()
  walkTo(run, ECHO_CONTROL.pipe + 0.5)
  go([], ['down'])
  for (let i = 0; i < 8; i++) go()
  assert.equal(feetRow(run), ECHO_GALLERY.floor, 'up in the flooded gallery')
  assert.ok(run.activePipeRoom, 'the camera keeps to the gallery')
  // Swim east past the pillars to the heart.
  const heartX = (ECHO_GALLERY.heart + 0.5) * TILE
  const heart = run.pickups.find(
    (p) => p.kind === 'heart' && Math.abs(p.x - heartX) < 4,
  )!
  for (let i = 0; i < 1200 && !heart.taken && run.mode === 'play'; i++) {
    const col = Math.floor((run.hero.x + 12) / TILE)
    const row = Math.floor((run.hero.y + HERO_TALL / 2) / TILE)
    const blockedLow =
      ECHO_GALLERY.low.includes(col) && row >= ECHO_GALLERY.floor - 3
    const blockedHigh = col === ECHO_GALLERY.high && row <= ECHO_GALLERY.top + 4
    const held: ArcadeButton[] = ['right']
    if (blockedLow) held.push('a')
    else if (blockedHigh || run.hero.x > heartX - 40) held.push('down')
    go(held)
  }
  assert.ok(heart.taken, 'the heart at the far end of the flooded gallery')
  assert.equal(run.deaths, 0)
  for (
    let i = 0;
    i < 1500 && run.hero.x > (ECHO_GALLERY.exit + 0.5) * TILE + 2;
    i++
  ) {
    const col = Math.floor((run.hero.x - 12) / TILE)
    const row = Math.floor((run.hero.y + HERO_TALL / 2) / TILE)
    const blockedLow =
      ECHO_GALLERY.low.includes(col) && row >= ECHO_GALLERY.floor - 3
    const blockedHigh = col === ECHO_GALLERY.high && row <= ECHO_GALLERY.top + 4
    const held: ArcadeButton[] = ['left']
    if (blockedLow) held.push('a')
    else if (blockedHigh) held.push('down')
    go(held)
  }
  for (let i = 0; i < 120 && !run.ground; i++) go()
  walkTo(run, ECHO_GALLERY.exit + 0.5)
  go([], ['down'])
  for (let i = 0; i < 8; i++) go()
  assert.equal(feetRow(run), ECHO_FLOOR, 'back down in the sluice control')
  assert.equal(run.activePipeRoom, undefined)
  // On to the loft: the pilot takes Bottled Storm outside the control and
  // rings the long shot and echo steps open on the way.
  pilot(() => run.ground && run.hero.x >= (ECHO_LOFT.ledge.from - 2) * TILE)
  assert.equal(feetRow(run), ECHO_FLOOR)
  walkTo(run, ECHO_LOFT.ledge.from - 1.5)
  assert.ok(
    jumpTo(run, ECHO_LOFT.ledge.to - 0.5, ECHO_LOFT.ledge.row),
    'onto the ledge',
  )
  assert.ok(
    jumpTo(run, ECHO_LOFT.from + 1.5, ECHO_LOFT.floor),
    'up into the hush loft',
  )
  walkTo(run, ECHO_LOFT.lift.col + 0.5)
  assert.equal(run.power, 'pocket-lift')
  walkTo(run, ECHO_LOFT.crate.col - 1.2)
  go(['right'])
  go([], ['x'])
  assert.ok(run.carrying, 'the crate, lifted')
  assert.ok(!gateOpen(run, ECHO_LOFT.hush), 'the hush gate is shut')
  walkTo(run, ECHO_LOFT.hush - 3)
  go(['right'])
  go([], ['x'])
  for (let i = 0; i < 40 && !gateOpen(run, ECHO_LOFT.hush); i++) go()
  assert.ok(gateOpen(run, ECHO_LOFT.hush), 'one dropped crate lifts it')
  for (let i = 0; i < 200 && !run.gear?.taken; i++) go(['right'])
  assert.ok(run.gear?.taken, 'the Gear behind the quietest gate')
  assert.ok(run.gears.has(def.code))
  // Back down to the main line; the marsh's Bottled Storm rings on.
  walkTo(run, ECHO_LOFT.from + 0.5)
  for (let i = 0; i < 120 && run.mode === 'play'; i++) {
    step(run, ['left'])
    if (run.ground && feetRow(run) === ECHO_FLOOR) break
  }
  assert.equal(feetRow(run), ECHO_FLOOR)
  pilot(() => false, 60 * 300)
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.deaths, 0)
  assert.ok(state.jump < 2 * TILE, `no teleport (largest ${state.jump} px)`)
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map')
  assert.ok(run.gears.has(def.code), 'the Gear is kept')
  console.log(
    'Echo Sluice secret: flooded gallery heart, crate thud lifts the hush gate, Gear',
  )
}

// 6. Pearl, respawn and return, in one run from the map with ordinary input:
// the pilot reaches the bay; she turns Sound Made Solid on at its tap,
// crosses the posts and climbs the ring-waves to the Pearl, then walks off a
// post into the water and respawns at the sluice control; the pilot plays on
// to the goal and the map.
{
  const run = fromMap()
  const { state, step, pilot } = stepper(run)
  pilot(() => run.ground && run.hero.x >= (ECHO_BAY.tap.col - 3) * TILE)
  assert.ok(controlFlag(run).reached)
  walkTo(run, ECHO_BAY.tap.col + 0.5)
  assert.equal(feetRow(run), ECHO_FLOOR)
  step(run, [], ['x'])
  assert.ok(run.wildwaterActive, 'Sound Made Solid')
  toMiddlePost(run)
  assert.ok(ringClimb(run, step), 'the Pearl, up the ring-waves')
  assert.equal(run.deaths, 0)
  for (let i = 0; i < 120 && !run.ground; i++) step(run)
  // Off the post into open water: a real death.
  for (let i = 0; i < 300 && modeOf(run) === 'play'; i++) step(run, ['right'])
  assert.equal(modeOf(run), 'dying', 'the water is a real death')
  for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) frame(run)
  assert.equal(run.deaths, 1)
  assert.ok(
    Math.abs(run.hero.x - (ECHO_CONTROL.checkpoint + 0.5) * TILE) < TILE,
    'she respawns at the sluice control',
  )
  assert.ok(run.pearls.has(def.code), 'the Pearl is kept')
  pilot(() => false, 60 * 300)
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.deaths, 1)
  assert.ok(state.jump < 2 * TILE, `no teleport (largest ${state.jump} px)`)
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map', 'back on the map')
  assert.ok(run.done.has('6-3'))
  assert.ok(run.pearls.has(def.code))
  console.log('Echo Sluice: Sound Made Solid Pearl, respawn, return')
}

console.log('Save the Plumber Echo Sluice: ok')
