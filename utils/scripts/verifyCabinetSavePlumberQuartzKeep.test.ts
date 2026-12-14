// Real-input regression for Save the Plumber 6-f Quartz Keep (conductor
// save-the-plumber t-070, GEN2-WORLDS.md 6-f), first slice: the ricochet
// halls, the cutting room (mid checkpoint) and the geode vault (sub-area)
// with the Gear behind a three-bounce ricochet. Every hall is shut by a
// crystal door that only its prism opens, and only a Bottled Storm gust
// turned off the hall's crystal faces reaches the prism: one face straight
// up, two faces up and over past a decoy, or up and back west. The Echo
// Warden, the Crystal Growth Wildwater and the echo corridor Test (bell
// chambers: low peals jumped, high peals ducked, then changing peals whose
// tilt names the coming height) are covered too. Every replay plays ordinary
// input frames; the localized witnesses start her at the beat they test. No
// heroine special (Y) is pressed anywhere: the route uses the shared moveset.
import assert from 'node:assert/strict'
import {
  QUARTZ_KEEP_ART,
  quartzKeepArt,
  quartzCuttingBackdrop,
  plumberSpriteKeyTolerance,
  plumberSpritePocketArea,
  keyedSprite,
  stagePlate,
} from '../arcade/games/savePlumberArt'
import {
  QUARTZ_KEEP_DELIVERY_CANDIDATES,
  PLUMBER_DELIVERY_ART,
  parsePlumberKeeperKeys,
  plumberKeeperShareRelative,
} from '../arcade/games/savePlumberArtDelivery'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  QUARTZ,
  QUARTZ_BELLS,
  QUARTZ_BELL_PERIOD,
  QUARTZ_CHAMBER_WIDTH,
  QUARTZ_HALL_WIDTH,
  QUARTZ_KEEP,
  QUARTZ_LOCKS,
  QUARTZ_NODE_ID,
  SOLID_BLOCK,
  TILE,
  enclosedPipeRooms,
  optionalCourse,
  optionalCourseAtNode,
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
  ECHO_BELL_HIGH,
  ECHO_BELL_LOW,
  ECHO_BELL_SPEED,
  ECHO_BELL_TILT,
  PlumberRun,
  echoBellPeal,
  echoBellPhase,
  echoBellTilting,
  echoBellWaves,
  type EchoBell,
} from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = QUARTZ_KEEP
const modeOf = (run: PlumberRun): string => run.mode
type Input = ReturnType<typeof emptyInput>
const pilotOf = (run: PlumberRun) => run as unknown as { pilotInput(): Input }
const { halls, cutting, vault, arena, corridor, finish } = QUARTZ
const FLOOR = QUARTZ.floor

// Opt-in paintings for this course only. The empty cache must still play.
assert.equal(quartzKeepArt(def.code), QUARTZ_KEEP_ART)
for (const other of ['6-3', '6-4', '6-drop', '6-h'])
  assert.equal(quartzKeepArt(other), null)
const room = quartzCuttingBackdrop()
assert.equal(room.x, (cutting.from + 1) * TILE)
assert.equal(room.x + room.w, cutting.wall * TILE)
assert.equal(room.y, (cutting.ceiling + 1) * TILE)
assert.equal(room.y + room.h, FLOOR * TILE)
const defaults: readonly string[] = parsePlumberKeeperKeys(undefined)
for (const [key, field, slug, job, image, keyed] of [
  ['quartzKeepBackdrop', 'halls', 'backdrop', 83736, 289844, false],
  [
    'quartzKeepCuttingRoom',
    'cuttingRoom',
    'cutting-room',
    83737,
    289845,
    false,
  ],
  ['quartzKeepWarden', 'warden', 'warden', 83738, 289846, true],
  ['quartzKeepLedge', 'ledge', 'ledge', 83739, 289847, true],
  ['quartzKeepBell', 'bell', 'bell', 83740, 289848, true],
] as const) {
  const path = QUARTZ_KEEP_ART[field]
  const relative = 'arcade/save-the-plumber/props/quartz-keep-' + slug + '.webp'
  assert.equal(path, '/images/' + relative)
  assert.deepEqual(QUARTZ_KEEP_DELIVERY_CANDIDATES[key], { path, job, image })
  assert.equal(PLUMBER_DELIVERY_ART[key], QUARTZ_KEEP_DELIVERY_CANDIDATES[key])
  assert.equal(plumberKeeperShareRelative(PLUMBER_DELIVERY_ART[key]), relative)
  assert.ok(!defaults.includes(key))
  assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  assert.equal(plumberSpriteKeyTolerance(path), keyed ? 110 : 46)
  assert.equal(plumberSpritePocketArea(path), 0)
  assert.equal(keyed ? keyedSprite(path) : stagePlate(path), null)
}

// Wiring: node 6-f plays Quartz Keep, a new course with its own code.
assert.equal(optionalCourseAtNode(QUARTZ_NODE_ID), def)
assert.equal(optionalCourse(def.code), def)
assert.equal(def.code, '6-f')
assert.equal(def.name, 'Quartz Keep')
assert.ok(nodeBuilt(mapNode(QUARTZ_NODE_ID)), 'node 6-f is playable')
assert.equal(stageNode(def.code)?.id, QUARTZ_NODE_ID)
assert.ok(GEAR_COURSE_CODES.includes(def.code))
assert.ok(!CAMPAIGN.some((course) => course.code === def.code))

// Layout.
const stage = parseStage(def)
const spawnsOf = (kind: string) =>
  stage.spawns.filter((s) => s.kind === kind).map((s) => [s.col, s.row])
assert.deepEqual(spawnsOf('goal'), [[finish.goal, FLOOR - 1]])
assert.deepEqual(spawnsOf('gear'), [[vault.gear, FLOOR - 1]])
assert.deepEqual(spawnsOf('checkpoint'), [[cutting.checkpoint, FLOOR - 1]])
assert.equal(stage.gate, arena.gate)
assert.deepEqual(spawnsOf('boss'), [[arena.warden, FLOOR - 1]])
assert.deepEqual(
  stage.doors.map((door) => [door.col, door.row, door.to]),
  [
    [cutting.door, FLOOR, 1],
    [vault.exit, FLOOR, 0],
  ],
)
assert.equal(enclosedPipeRooms(stage).length, 1, 'the geode vault is sealed')
assert.equal(QUARTZ_LOCKS.length, halls.length + 1, 'a lock per hall + vault')
assert.ok(halls.length >= 12, `${halls.length} ricochet halls`)
for (const kind of ['one', 'two', 'back'])
  assert.ok(
    halls.filter((h) => h.kind === kind).length >= 4,
    `the ${kind}-face hall recurs`,
  )
for (let k = 1; k < halls.length; k++)
  assert.notEqual(halls[k]!.kind, halls[k - 1]!.kind, 'no hall repeats twice')
const cuttingAt = halls.findIndex((h) => h.left > cutting.from)
assert.ok(
  cuttingAt > halls.length * 0.3 && cuttingAt < halls.length * 0.6,
  'the cutting room sits mid-course',
)
const solid = (col: number, row: number) => stage.solid[row * stage.cols + col]
// Every crystal door is a shut wall taller than any jump, from the hall
// floor up to the prism row, so the halls cannot be skipped.
for (const lock of QUARTZ_LOCKS)
  for (let row = lock.door.top; row <= lock.door.bottom; row++)
    assert.equal(solid(lock.door.col, row), SOLID_BLOCK)
for (const hall of halls) {
  assert.equal(hall.wall - hall.left + 1, QUARTZ_HALL_WIDTH)
  assert.ok(hall.prism.col < hall.door.col, 'the prism is west of its door')
}
// The echo corridor: past the Warden's wall and before the goal, a bell in
// every chamber, low peals, then high, then changing ones. Each ring's
// shockwaves die at the chamber walls before the bell tilts again, and the
// tilt is a cue of half a second.
assert.equal(corridor.from, arena.end + 1)
assert.ok(finish.from > corridor.end && finish.goal > corridor.end)
assert.deepEqual(def.echoBells, QUARTZ_BELLS)
assert.equal(QUARTZ_BELLS.length, corridor.chambers.length)
assert.ok(ECHO_BELL_TILT <= 30, 'the tell is half a second or less')
const parts = corridor.chambers.map((c) => c.part)
assert.deepEqual([...new Set(parts)], ['low', 'high', 'changing'])
for (const chamber of corridor.chambers) {
  const peal = new Set(chamber.peal)
  if (chamber.part === 'changing') assert.equal(peal.size, 2, 'it changes')
  else assert.deepEqual([...peal], [chamber.part])
  assert.equal(chamber.wall - chamber.left + 1, QUARTZ_CHAMBER_WIDTH)
  assert.ok(chamber.bell > chamber.left && chamber.bell < chamber.wall)
  // The lintel is overhead only: she walks under it, and no jump skips it.
  assert.equal(solid(chamber.left, 16), SOLID_BLOCK)
  for (let row = 17; row < FLOOR; row++)
    assert.equal(solid(chamber.left, row), 0)
}
for (let k = 1; k < corridor.chambers.length; k++)
  assert.notEqual(
    corridor.chambers[k]!.phase,
    corridor.chambers[k - 1]!.phase,
    'neighbouring bells ring apart',
  )
assert.ok(
  (QUARTZ_CHAMBER_WIDTH * TILE) / ECHO_BELL_SPEED <
    QUARTZ_BELL_PERIOD - ECHO_BELL_TILT,
  'a ring dies before its bell tilts again',
)
// Localized: over a whole cycle every wave stays inside its own chamber.
for (const bell of QUARTZ_BELLS)
  for (let t = 0; t < 3 * bell.period; t++)
    for (const wave of echoBellWaves(bell, 1000 + t)) {
      assert.ok(wave.x >= bell.from * TILE && wave.x <= (bell.to + 1) * TILE)
      assert.ok(!echoBellTilting(bell, 1000 + t), 'no wave while it tilts')
    }

// The vault prism hangs far above any jump shot.
assert.ok(vault.prism.row <= FLOOR - 14)
for (const face of vault.faces.slice(1)) assert.ok(face.row <= FLOOR - 10)

/** A run of the course from a relocated spawn (localized witnesses only). */
function fixture(col: number, row = FLOOR - 1) {
  const rows = def.rows.map((line, r) => {
    const clean = line.replace('@', '.')
    return r === row ? clean.slice(0, col) + '@' + clean.slice(col + 1) : clean
  })
  const level: StageDef = { ...def, rows }
  const run = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: level },
  )
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  return run
}

/** Walk to x = `col` tiles, face east and fire one gust. */
function shootFrom(run: PlumberRun, col: number) {
  walkTo(run, col)
  frame(run, ['right'])
  for (let i = 0; i < 8; i++) frame(run)
  for (let i = 0; i < 30 && run.cooldown; i++) frame(run)
  frame(run, [], ['x'])
  for (let i = 0; i < 160 && run.gusts.length; i++) frame(run)
}

const BOUNCES = { one: 1, two: 2, back: 2 } as const

// 1. One witness hall of each kind: a gust fired straight at the door only
// breaks on the crystal; fired from the authored stretch it ricochets off
// the hall's faces to the prism and the crystal door opens.
for (const kind of ['one', 'two', 'back'] as const) {
  const k = halls.findIndex((h) => h.kind === kind)
  const hall = halls[k]!
  const run = fixture(hall.left + 1)
  walkTo(run, hall.left + 1.5)
  assert.equal(run.power, 'bottled-storm', `the ${kind} hall's vial`)
  const lock = run.prismLocks[k]!
  assert.equal(lock.open, false)
  // Point blank at the door: nothing turns it up to the prism.
  shootFrom(run, hall.door.col - 1.5)
  assert.equal(lock.open, false, `${kind}: no face, no prism, the door holds`)
  assert.ok(run.hero.x < hall.door.col * TILE, 'the shut door stops her')
  if (kind === 'two') {
    // Fired from between the first face and the decoy, it sinks.
    const before = run.ricochets
    shootFrom(run, hall.faces[2]!.col - 2)
    assert.equal(lock.open, false, 'the decoy face sends it into the floor')
    assert.equal(run.ricochets - before, 1)
  }
  const before = run.ricochets
  shootFrom(run, (hall.shot.from + hall.shot.to + 1) / 2)
  assert.equal(run.ricochets - before, BOUNCES[kind], `${kind}: bounces`)
  assert.ok(lock.open, `${kind}: the prism lit and the crystal door opened`)
  walkTo(run, hall.door.col + 2.5)
  assert.ok(run.hero.x > hall.door.col * TILE, 'through the crystal door')
  assert.equal(run.deaths, 0)
  console.log(
    `Quartz Keep ${kind}-face hall: ${BOUNCES[kind]} bounce(s), door open`,
  )
}

// 2. The geode vault: a jump shot cannot reach the high faces and dies on
// the shut door; the authored three-bounce ricochet lights the prism, the
// door opens and the Gear is hers.
{
  const run = fixture(vault.exit + 1)
  walkTo(run, vault.vial.col + 0.5)
  assert.equal(run.power, 'bottled-storm', 'the vault vial')
  const lock = run.prismLocks[QUARTZ_LOCKS.length - 1]!
  // A jump shot from past the first face, at the top of the jump.
  walkTo(run, vault.faces[0]!.col + 2.5)
  frame(run, ['right'])
  for (let i = 0; i < 30 && run.cooldown; i++) frame(run)
  frame(run, ['a'], ['a'])
  for (let i = 0; i < 14; i++) frame(run, ['a'])
  frame(run, ['a'], ['x'])
  for (let i = 0; i < 160 && (run.gusts.length || !run.ground); i++) frame(run)
  assert.equal(lock.open, false, 'no jump shot cuts the corner')
  const before = run.ricochets
  shootFrom(run, (vault.shot.from + vault.shot.to + 1) / 2)
  assert.equal(run.ricochets - before, 3, 'three bounces')
  assert.ok(lock.open, 'the vault prism lit and its crystal door opened')
  walkTo(run, vault.gear + 0.5)
  assert.ok(run.gear?.taken && run.gears.has(def.code), 'the Gear')
  assert.equal(run.deaths, 0)
  console.log('Quartz Keep geode vault: three-bounce ricochet, Gear taken')
}

/** Start a campaign run on map node 6-f and press A to play it. */
function fromMap(heroine: number): PlumberRun {
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine,
        stage: CAMPAIGN.findIndex((course) => course.code === '6-3'),
        node: QUARTZ_NODE_ID,
        score: 0,
        lives: 3,
        tokens: 0,
        done: ['6-1', '6-2', '6-h', '6-3'],
      },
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
  assert.equal(run.stage.code, def.code, 'node 6-f plays Quartz Keep')
  return run
}

const cuttingFlag = (run: PlumberRun) =>
  run.checkpoints.find((flag) => flag.x === (cutting.checkpoint + 0.5) * TILE)!

// A repeated action produces three echoes instead of an easy hit.
{
  const run = fixture(arena.gate + 4)
  assert.ok(run.locked)
  assert.equal(run.boss?.name, 'The Echo Warden')
  for (let i = 0; i < 3; i++) {
    frame(run, [], ['x'])
    for (let j = 0; j < 12; j++) frame(run)
  }
  for (let i = 0; i < 400 && !run.echoRings; i++) frame(run)
  assert.equal(run.echoRings, 1)
  assert.equal(run.echoBackfires, 0)
  assert.equal(run.boss?.hp, 3)
  for (let i = 0; i < 66; i++) frame(run)
  assert.equal(run.echoWaves.length, 3)
  assert.equal(run.echoWardenOpen, false)
}

// The echo corridor Test, witness by witness. A chamber's bell tilts, then
// rings, and its shockwave runs along the floor at the coming height.
{
  const bellOf = (part: string) => {
    const k = corridor.chambers.findIndex((c) => c.part === part)
    return { chamber: corridor.chambers[k]!, bell: QUARTZ_BELLS[k]! }
  }
  /** Wait at her spot until the bell's next ring reaches her. */
  const untilRing = (run: PlumberRun, bell: EchoBell) => {
    for (let i = 0; i < bell.period + 2; i++) {
      if (echoBellTilting(bell, run.tick)) break
      frame(run)
    }
    assert.ok(echoBellTilting(bell, run.tick), 'the bell tilts first')
    const coming = echoBellPeal(bell, run.tick, 1)
    for (let i = 0; i < ECHO_BELL_TILT + 1; i++) {
      if (echoBellPhase(bell, run.tick) === 0) break
      frame(run)
    }
    assert.equal(echoBellPeal(bell, run.tick), coming, 'the tilt named it')
    return coming
  }
  /** Ticks until the ring's westward wave reaches x. */
  const reach = (bell: EchoBell, x: number) =>
    Math.floor(((bell.col + 0.5) * TILE - x) / ECHO_BELL_SPEED)

  // Low peal: standing still, the low ring knocks her; a hop as it comes
  // clears it.
  {
    const { chamber, bell } = bellOf('low')
    const spot = chamber.left + 6
    const stand = fixture(spot)
    assert.equal(untilRing(stand, bell), 'low')
    for (let i = 0; i < reach(bell, stand.hero.x) + 12; i++) frame(stand)
    assert.equal(stand.bellHits, 1, 'a low ring knocks a standing heroine')
    const hop = fixture(spot)
    untilRing(hop, bell)
    const wait = reach(bell, hop.hero.x) - 5
    for (let i = 0; i < wait; i++) frame(hop)
    frame(hop, ['a'], ['a'])
    for (let i = 0; i < 14; i++) frame(hop, ['a'])
    for (let i = 0; i < 40; i++) frame(hop)
    assert.equal(hop.bellHits, 0, 'a hop clears the low ring')
    assert.equal(hop.deaths, 0)
    // Ducking does not: a low ring runs along the floor.
    const duck = fixture(spot)
    untilRing(duck, bell)
    for (let i = 0; i < reach(bell, duck.hero.x) + 12; i++)
      frame(duck, ['down'])
    assert.equal(duck.bellHits, 1, 'no ducking under a low ring')
  }
  // High peal: standing still, the high ring knocks her; ducking clears it,
  // and a hop into it does not.
  {
    const { chamber, bell } = bellOf('high')
    const spot = chamber.left + 6
    const stand = fixture(spot)
    assert.equal(untilRing(stand, bell), 'high')
    for (let i = 0; i < reach(bell, stand.hero.x) + 12; i++) frame(stand)
    assert.equal(stand.bellHits, 1, 'a high ring knocks a standing heroine')
    const duck = fixture(spot)
    untilRing(duck, bell)
    for (let i = 0; i < reach(bell, duck.hero.x) + 16; i++)
      frame(duck, ['down'])
    assert.equal(duck.bellHits, 0, 'ducking clears the high ring')
    const hop = fixture(spot)
    untilRing(hop, bell)
    for (let i = 0; i < reach(bell, hop.hero.x) - 5; i++) frame(hop)
    frame(hop, ['a'], ['a'])
    for (let i = 0; i < 14; i++) frame(hop, ['a'])
    assert.equal(hop.bellHits, 1, 'a hop meets the high ring')
  }
  // Changing peal: ring after ring the height changes, and each tilt names
  // the ring to come; the ring's height is the one its tilt named.
  {
    const { bell } = bellOf('changing')
    const seen: string[] = []
    for (let t = bell.period; t < 6 * bell.period; t++) {
      if (echoBellPhase(bell, t) !== bell.period - ECHO_BELL_TILT) continue
      const named = echoBellPeal(bell, t, 1)
      const after = t + ECHO_BELL_TILT + 2
      const wave = echoBellWaves(bell, after)[0]!
      const height = bell.row * TILE - wave.y
      assert.equal(height, named === 'high' ? ECHO_BELL_HIGH : ECHO_BELL_LOW)
      seen.push(named)
    }
    assert.ok(new Set(seen).size === 2, `the peal changes (${seen})`)
  }
  // A ring stays in its chamber: past the lintel, the next chamber's west
  // floor is quiet while this bell rings.
  {
    const { chamber, bell } = bellOf('high')
    const next = fixture(chamber.wall + 2)
    for (let i = 0; i < 2 * bell.period; i++) frame(next, ['down'])
    for (let i = 0; i < bell.period; i++) frame(next)
    assert.equal(next.hero.x < (chamber.wall + 4) * TILE, true)
    const neighbour = QUARTZ_BELLS[corridor.chambers.indexOf(chamber) + 1]!
    const theirs = echoBellWaves(neighbour, next.tick)
    assert.ok(theirs.every((w) => w.x >= neighbour.from * TILE))
  }
  console.log(
    `Quartz Keep echo corridor: ${corridor.chambers.length} bell chambers (${parts.filter((p) => p === 'low').length} low, ${parts.filter((p) => p === 'high').length} high, ${parts.filter((p) => p === 'changing').length} changing)`,
  )
}

// Wildwater, Crystal Growth: the tap in the cutting room makes every landing
// plant a crystal that grows two rows once she steps off it. The Pearl hangs
// out of reach of a plain jump from the floor or from one crystal; a second
// crystal grown on the first puts it in reach. Leaving the cutting room
// shatters the crystals and ends the Wildwater.
{
  const { tap, pearl } = cutting
  const growth = def.wildwater?.crystalGrowth
  assert.equal(def.wildwater?.name, 'Crystal Growth')
  assert.ok(growth && growth.from > cutting.from && growth.to < cutting.wall)
  assert.ok(pearl.col > growth.from && pearl.col < growth.to)
  assert.ok(tap.col !== cutting.door, 'the tap is not the vault pipe')
  const hop = (run: PlumberRun) => {
    frame(run, ['a'], ['a'])
    for (let i = 0; i < 120 && !(i > 2 && run.ground); i++) frame(run, ['a'])
    for (let i = 0; i < 6; i++) frame(run)
  }
  const run = fixture(cutting.checkpoint + 1)
  const start = run.tick
  walkTo(run, tap.col + 0.5)
  frame(run, [], ['x'])
  assert.ok(
    run.wildwaterActive && run.crystalGrowing,
    'the tap: Crystal Growth',
  )
  const col = pearl.col
  // A plain jump from the floor under the Pearl falls short.
  walkTo(run, col + 0.5)
  assert.equal(run.crystalCells.size, 0, 'nothing grows before a landing')
  hop(run)
  assert.ok(!run.pearls.has(def.code), 'no plain jump reaches the Pearl')
  assert.equal(run.crystalCells.size, 0, 'the crystal waits while she is on it')
  // Off it, the crystal grows two rows: a ledge where she landed.
  walkTo(run, col + 4.5)
  for (const c of [col, col + 1])
    for (const r of [FLOOR - 1, FLOOR - 2])
      assert.equal(run.solidAt(c, r), SOLID_BLOCK, `crystal at ${c},${r}`)
  assert.ok(run.solidAt(col, FLOOR - 3) === 0, 'two rows, no more')
  // One crystal is not enough either.
  assert.ok(jumpTo(run, col + 0.5, FLOOR - 2), 'up onto the crystal')
  hop(run)
  assert.ok(!run.pearls.has(def.code), 'one crystal falls short')
  assert.equal(feetRow(run), FLOOR - 2, 'no crystal grows under a hop')
  assert.equal(run.solidAt(col, FLOOR - 3), 0)
  // Step off: the crystal planted on the first grows two rows more.
  walkTo(run, col + 4.5)
  assert.equal(run.solidAt(col, FLOOR - 4), SOLID_BLOCK, 'a second crystal')
  assert.equal(feetRow(run), FLOOR, 'back on the floor')
  assert.ok(jumpTo(run, col + 0.5, FLOOR - 4), 'up onto the stacked crystal')
  hop(run)
  assert.ok(run.pearls.has(def.code), 'the Pearl, from two crystals')
  assert.equal(run.wildwaterActive, false, 'the Pearl ends Crystal Growth')
  assert.equal(run.crystalCells.size, 0, 'and its crystals shatter')
  assert.equal(run.solidAt(col, FLOOR - 1), 0)
  assert.equal(run.deaths, 0)
  console.log(
    `Quartz Keep Wildwater: Crystal Growth, two crystals to the Pearl in ${((run.tick - start) / 60).toFixed(1)} s`,
  )
  // The crystals hold only over the cutting room: leaving it ends them.
  const away = fixture(cutting.checkpoint + 1)
  walkTo(away, tap.col + 0.5)
  frame(away, [], ['x'])
  assert.ok(away.crystalGrowing)
  hop(away)
  walkTo(away, tap.col - 3.5)
  assert.ok(away.crystalCells.size > 0, 'a crystal grew')
  walkTo(away, cutting.from - 2)
  assert.equal(away.wildwaterActive, false, 'leaving the room ends it')
  assert.equal(away.crystalCells.size, 0)
  assert.equal(away.solidAt(tap.col, FLOOR - 1), 0, 'the crystal shattered')
}

// 3. Connected clear from the map, for two heroines (the shared moveset):
// A on node 6-f and the predictive pilot's own frames open every hall's
// crystal door and reach the goal. Nothing is relocated.
for (const heroine of [3, 0]) {
  const full = fromMap(heroine)
  const pilot = pilotOf(full)
  let ticks = 0
  let jump = 0
  let cutTicks = -1
  let corridorTicks = -1
  while (modeOf(full) === 'play' && ticks < 60 * 330) {
    const x = full.hero.x
    full.update(pilot.pilotInput())
    jump = Math.max(jump, Math.abs(full.hero.x - x))
    if (modeOf(full) === 'play') ticks++
    if (cutTicks < 0 && cuttingFlag(full).reached) cutTicks = ticks
    if (corridorTicks < 0 && full.hero.x > corridor.from * TILE)
      corridorTicks = ticks
  }
  assert.equal(full.mode, 'clear')
  assert.ok(full.cleared.includes(def.code), 'Quartz Keep cleared')
  assert.equal(full.deaths, 0, 'the connected course clears without a death')
  assert.equal(full.echoBackfires, 3, 'three varied sequences beat the Warden')
  assert.ok(full.echoWardenOpen, 'the Warden opened the eastern wall')
  assert.ok(jump < 2 * TILE, `no teleport (largest step ${jump} px)`)
  assert.ok(
    full.prismLocks.slice(0, halls.length).every((lock) => lock.open),
    'every hall door opened on the way',
  )
  assert.equal(full.gear?.taken, false, 'the Gear is a secret off the route')
  assert.equal(full.bellHits, 0, 'the corridor is crossed without a knock')
  assert.ok(
    ticks >= 60 * 150 && ticks <= 60 * 300,
    `the fortress plays in 150-300 s (${ticks} ticks)`,
  )
  assert.ok(
    ticks - corridorTicks >= 60 * 30,
    `the echo corridor is a real Test (${((ticks - corridorTicks) / 60).toFixed(1)} s)`,
  )
  assert.ok(
    cutTicks > ticks * 0.3 && cutTicks < ticks * 0.6,
    `the cutting room is mid-course (${cutTicks} of ${ticks} ticks)`,
  )
  console.log(
    `Quartz Keep connected clear (heroine ${heroine}): ${(ticks / 60).toFixed(2)} s, cutting room at ${(cutTicks / 60).toFixed(2)} s, corridor from ${(corridorTicks / 60).toFixed(2)} s, ${full.ricochets} ricochets, ${stage.cols}x${stage.rows} tiles, ${full.deaths} deaths`,
  )
  for (let i = 0; i < 1200 && modeOf(full) !== 'map'; i++) frame(full)
  assert.equal(modeOf(full), 'map', 'back on the map')
  assert.ok(full.done.has(QUARTZ_NODE_ID), 'node 6-f is cleared on the map')
  assert.ok(nodeReachable('6-4', full.progress), 'the road on to 6-4 opens')
}

// 4. Sub-area, secret, respawn and return, in one run from the map: the
// pilot reaches the cutting room; she drops down its floor pipe into the
// geode vault, takes the Gear by the three-bounce ricochet and climbs back
// out; a fall into the last lower hall's pit respawns her at the cutting
// room with the Gear kept; the pilot plays on to the goal and the map.
{
  const run = fromMap(3)
  const pilot = pilotOf(run)
  const go = (held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) =>
    frame(run, held, pressed)
  for (let i = 0; i < 60 * 200 && !cuttingFlag(run).reached; i++)
    run.update(pilot.pilotInput())
  assert.ok(cuttingFlag(run).reached, 'the cutting room checkpoint goes live')
  assert.equal(run.deaths, 0)
  walkTo(run, cutting.door + 0.5)
  go([], ['down'])
  for (let i = 0; i < 6; i++) go()
  assert.ok(run.activePipeRoom, 'down in the geode vault')
  assert.equal(feetRow(run), FLOOR, 'on the vault floor')
  walkTo(run, vault.vial.col + 0.5)
  assert.equal(run.power, 'bottled-storm', 'the vault vial')
  const before = run.ricochets
  shootFrom(run, (vault.shot.from + vault.shot.to + 1) / 2)
  assert.equal(run.ricochets - before, 3, 'three bounces to the prism')
  walkTo(run, vault.gear + 0.5)
  assert.ok(run.gear?.taken && run.gears.has(def.code), 'the Gear')
  walkTo(run, vault.exit + 0.5)
  go([], ['down'])
  for (let i = 0; i < 6; i++) go()
  assert.ok(!run.activePipeRoom, 'back up in the cutting room')
  assert.ok(Math.abs(run.hero.x - (cutting.door + 0.5) * TILE) < TILE)
  // West into the last lower hall's pit: a real fall.
  for (let i = 0; i < 600 && modeOf(run) === 'play'; i++) go(['left'])
  assert.equal(modeOf(run), 'dying', 'the hall pit is a real fall')
  for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) go()
  assert.equal(run.deaths, 1)
  assert.ok(
    Math.abs(run.hero.x - (cutting.checkpoint + 0.5) * TILE) < TILE,
    'she respawns at the cutting room',
  )
  assert.ok(run.gears.has(def.code), 'the Gear is kept')
  for (let i = 0; i < 60 * 260 && modeOf(run) === 'play'; i++)
    run.update(pilot.pilotInput())
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.deaths, 1)
  assert.equal(run.echoBackfires, 3)
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map', 'back on the map')
  assert.ok(run.done.has(QUARTZ_NODE_ID) && run.gears.has(def.code))
  console.log('Quartz Keep: geode vault Gear, cutting room respawn, return')
}

console.log('Save the Plumber Quartz Keep: ok')
