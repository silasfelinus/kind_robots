// Real-input regression for Save the Plumber 6-2 Glowpipe Caverns (conductor
// save-the-plumber t-066, GEN2-WORLDS.md 6-2). Map node 6-2 plays the Gen-1
// course 6-2, extended in place: the Gen-1 caverns are kept up to a flat
// floor near their end, where the glow galleries are let in. Their crystal
// bridges stand only while the glowpipes beside them pulse, and over still
// pools a bridge shows only in its reflection. The miners' lamp room is the
// mid checkpoint; its pipe door leads down to the lower mine, and its shelf
// holds a glowstone only Pocket Lift lifts. Carried to the dead glowpipe at
// the end of the spur tunnel, it lights the pipe and shows the Bypass Valve
// (to 6-c). Blackout Beat (Wildwater) makes the light pulse to the score, so
// she crosses its bay by rhythm to the Pearl. The Gear ends a bridge run of
// three pulses above the upper galleries. The Test is a pulse bridge with a
// puddle mimic at its far end. Every check below plays ordinary input frames.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  GLOW_BAY_WIDTH,
  GLOW_BEAT,
  GLOW_FLOOR,
  GLOW_GEAR,
  GLOW_GEAR_RUN,
  GLOW_INSERT,
  GLOW_LAMP,
  GLOW_LOWER_BAYS,
  GLOW_MINE,
  GLOW_SPLICE,
  GLOW_SPUR,
  GLOW_TEST,
  GLOW_UPPER_BAYS,
  SOLID_BRIDGE,
  TILE,
  WILDWATER_COURSE_CODES,
  WORLD_SIX,
  enclosedPipeRooms,
  glowBaySpan,
  glowBays,
  glowGearSections,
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
  BLACKOUT_BEAT_TICKS,
  BLACKOUT_LIT,
  BLACKOUT_PERIOD,
  HERO_TALL,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { PLUMBER_WILDWATER_MUSIC } from '../arcade/games/savePlumberMusic'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = WORLD_SIX.find((course) => course.code === '6-2')!
const stage = parseStage(def)
const modeOf = (run: PlumberRun): string => run.mode
type Input = ReturnType<typeof emptyInput>
const pilotOf = (run: PlumberRun) => run as unknown as { pilotInput(): Input }
const hitsOf = (run: PlumberRun) =>
  (run as unknown as { stageHits: number }).stageHits
const GEN1_COLS = 442

// Wiring: node 6-2 plays Gen-1 code 6-2, now Glowpipe Caverns.
assert.equal(def.name, 'Glowpipe Caverns')
assert.equal(stageNode('6-2')?.id, '6-2')
assert.equal(mapNode('6-2')?.kind, 'level')
assert.ok(nodeBuilt(mapNode('6-2')))
assert.ok(GEAR_COURSE_CODES.includes(def.code))
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
assert.equal(def.wildwater?.name, 'Blackout Beat')
assert.deepEqual(def.wildwater?.blackoutBeat, {
  from: GLOW_BEAT.from,
  to: GLOW_BEAT.to,
})
assert.deepEqual(def.secretExit, GLOW_SPUR.valve)
assert.equal(def.lanternValve, true)
assert.equal(def.glowstones, true)
assert.ok(def.dark, 'the caverns stay dark')

const solid = (col: number, row: number) => stage.solid[row * stage.cols + col]!
const spawnsOf = (kind: string) =>
  stage.spawns.filter((spawn) => spawn.kind === kind)

// Layout: the Gen-1 caverns up to the splice, the insert, then the rest of
// the Gen-1 caverns moved east.
{
  assert.equal(stage.rows, 24)
  assert.equal(stage.cols, GEN1_COLS + GLOW_INSERT)
  assert.equal(
    GLOW_INSERT,
    (GLOW_LOWER_BAYS.length + GLOW_UPPER_BAYS.length) * GLOW_BAY_WIDTH +
      GLOW_LAMP.width +
      GLOW_SPUR.width +
      GLOW_BEAT.width +
      GLOW_TEST.width,
  )
  assert.deepEqual(
    spawnsOf('goal').map((spawn) => [spawn.col, spawn.row]),
    [[437 + GLOW_INSERT, 20]],
    'the Gen-1 goal valve, moved east',
  )
  assert.deepEqual(
    spawnsOf('gear').map((spawn) => [spawn.col, spawn.row]),
    [[GLOW_GEAR.col, GLOW_GEAR.row]],
    'the only Gear ends the bridge run',
  )
  const flags = spawnsOf('checkpoint').map((spawn) => spawn.col)
  assert.deepEqual(flags, [134, GLOW_LAMP.checkpoint])
  // The splice joins floor to floor.
  for (const col of [GLOW_SPLICE - 1, GLOW_SPLICE, GLOW_SPLICE + GLOW_INSERT])
    assert.ok(solid(col, GLOW_FLOOR) && !solid(col, GLOW_FLOOR - 1))
  // Every gallery bay: a bottomless pit spanned by a crystal bridge at the
  // floor, a glowpipe at each end.
  const pipes = def.glowpipes!
  for (const { bay, left } of glowBays()) {
    const { from, to } = glowBaySpan(bay, left)
    for (let col = from; col <= to; col++) {
      assert.equal(solid(col, GLOW_FLOOR), SOLID_BRIDGE, `bridge at ${col}`)
      for (let row = GLOW_FLOOR + 1; row < 24; row++)
        assert.equal(solid(col, row), 0, `the pit under ${col} is open`)
    }
    assert.ok(solid(from - 1, GLOW_FLOOR) && solid(to + 1, GLOW_FLOOR))
    for (const col of [from - 1, to + 1])
      assert.ok(pipes.some((pipe) => pipe.col === col && !pipe.dead))
  }
  // Still pools: some bays' bridges show only in reflection.
  assert.ok(def.glowPools!.length >= 6)
  // The lamp room: a roof over walls standing down to doorways.
  for (let col = GLOW_LAMP.roof.from; col <= GLOW_LAMP.roof.to; col++)
    assert.ok(solid(col, GLOW_LAMP.roof.row))
  for (const col of GLOW_LAMP.walls) {
    assert.ok(solid(col, GLOW_LAMP.door - 1))
    for (let row = GLOW_LAMP.door; row < GLOW_FLOOR; row++)
      assert.equal(solid(col, row), 0, 'the doorway under the wall')
  }
  assert.deepEqual(
    spawnsOf('carry-lantern').map((spawn) => [spawn.col, spawn.row]),
    [[GLOW_LAMP.glowstone.col, GLOW_LAMP.glowstone.row]],
    'one glowstone, on the lamp room shelf',
  )
  assert.deepEqual(
    spawnsOf('power-lift').map((spawn) => [spawn.col, spawn.row]),
    [[GLOW_LAMP.lift.col, GLOW_LAMP.lift.row]],
  )
  // The lower mine: the one sealed pipe room, under the lamp room.
  assert.deepEqual(
    stage.doors.map((door) => [door.col, door.row]),
    [
      [GLOW_LAMP.pipe, GLOW_FLOOR],
      [GLOW_MINE.exit, GLOW_MINE.floor],
    ],
  )
  const rooms = enclosedPipeRooms(stage)
  assert.equal(rooms.length, 1)
  assert.equal(rooms[0]!.left, GLOW_MINE.left * TILE)
  assert.equal(rooms[0]!.top, GLOW_MINE.top * TILE)
  // The spur: a tunnel over the main line, closed at its east end, where
  // the dead glowpipe stands over the Bypass Valve.
  for (let col = GLOW_SPUR.mouth; col < GLOW_SPUR.end; col++) {
    assert.ok(solid(col, GLOW_SPUR.floor) && solid(col, GLOW_SPUR.ceiling))
    for (let row = GLOW_SPUR.ceiling + 1; row < GLOW_SPUR.floor; row++)
      assert.equal(solid(col, row), 0)
    for (let row = GLOW_SPUR.floor + 1; row < GLOW_FLOOR; row++)
      assert.equal(solid(col, row), 0, 'the main line passes under it')
  }
  for (let row = GLOW_SPUR.ceiling; row <= GLOW_SPUR.floor; row++)
    assert.ok(solid(GLOW_SPUR.end, row), 'a dead end')
  assert.deepEqual(
    pipes.filter((pipe) => pipe.dead),
    [{ ...GLOW_SPUR.pipe, dead: true }],
  )
  assert.equal(GLOW_SPUR.valve.row, GLOW_SPUR.floor - 1)
  assert.ok(GLOW_SPUR.pipe.col - GLOW_SPUR.valve.col <= 3)
  // The Blackout Beat bay: posts over the pit, crystal spans between.
  for (const post of GLOW_BEAT.posts)
    for (let row = GLOW_FLOOR; row < 24; row++)
      assert.ok(solid(post, row) && solid(post + 1, row), 'a post')
  for (let col = GLOW_BEAT.from; col <= GLOW_BEAT.to; col++)
    if (!GLOW_BEAT.posts.some((post) => col === post || col === post + 1))
      assert.equal(solid(col, GLOW_FLOOR), SOLID_BRIDGE)
  // The Gear run: three bridge sections with landings, high over the
  // upper galleries.
  const sections = glowGearSections()
  assert.equal(sections.length, 3)
  // Two sections and the landing between them outrun one pulse even at her
  // top running speed (4.2 px a tick), so the run takes three pulses.
  const runLit = 180 // a glowpipe pulse, checked against bridgeLit below
  assert.ok(
    (2 * GLOW_GEAR_RUN.section + GLOW_GEAR_RUN.landing) * TILE > 4.2 * runLit,
  )
  for (const section of sections)
    for (let col = section.from; col <= section.to; col++)
      assert.equal(solid(col, GLOW_GEAR_RUN.row), SOLID_BRIDGE)
  // The Test: one long pulse bridge, a puddle mimic at its far end.
  for (let col = GLOW_TEST.from; col <= GLOW_TEST.to; col++)
    assert.equal(solid(col, GLOW_FLOOR), SOLID_BRIDGE)
  assert.ok(
    spawnsOf('puddle-mimic').some(
      (spawn) => spawn.col === GLOW_TEST.mimic && spawn.row === GLOW_FLOOR - 1,
    ),
  )
  assert.ok(GLOW_TEST.mimic - GLOW_TEST.to <= 2, 'at the far end')
}

/** A run of the authored course from a relocated spawn (fixtures only). */
function fixture(col: number, row = GLOW_FLOOR - 1, power?: string) {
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

const cycleLit = (run: PlumberRun): number => {
  let lit = 0
  for (let t = 0; t < 270; t++) if (run.bridgeLit(t)) lit++
  return lit
}

/** Wait (standing) for the next pulse of the bridge in column `col`. */
function awaitPulse(run: PlumberRun, col: number, limit = 600) {
  const lit = () => run.bridgeLitAt(col, run.tick)
  for (let i = 0; i < limit && lit() && run.mode === 'play'; i++) frame(run)
  for (let i = 0; i < limit && !lit() && run.mode === 'play'; i++) frame(run)
}

// The reflection pools: a bridge over a pool is seen only as its
// reflection, which pulses in step with it; the bridge itself is just as
// solid while lit.
{
  const run = fixture(GLOW_SPLICE)
  const pool = def.glowPools![0]!
  assert.equal(cycleLit(run), 180, 'a glowpipe pulse lasts 180 of 270 ticks')
  assert.ok(run.poolReflects(pool.from, GLOW_FLOOR))
  assert.ok(!run.poolReflects(pool.from - 1, GLOW_FLOOR))
  assert.ok(pool.surface > GLOW_FLOOR && pool.surface < 24)
  run.tick = 10
  assert.equal(run.solidAt(pool.from, GLOW_FLOOR), SOLID_BRIDGE)
  run.tick = 200
  assert.equal(run.solidAt(pool.from, GLOW_FLOOR), 0)
  const pipe = def.glowpipes!.find((each) => each.col === pool.from - 1)!
  run.tick = 10
  assert.ok(run.glowpipeLit(pipe), 'the glowpipe pulses with its bridge')
  run.tick = 200
  assert.ok(!run.glowpipeLit(pipe))
}

// 1. The Test, localized: she waits on the near bank for a fresh pulse and
// crosses. Walking straight on, the mimic at the far end rises into her and
// hits her; stepping on late, the bridge fades under her; striking it with
// the wrench as it rises crosses clean.
function testRun(strike: boolean, late = false) {
  const run = fixture(GLOW_TEST.from - 3)
  awaitPulse(run, GLOW_TEST.from)
  if (late) for (let i = 0; i < 120; i++) frame(run)
  const mimic = run.foes.find(
    (foe) => Math.abs(foe.homeX - (GLOW_TEST.mimic + 0.5) * TILE) < 2,
  )!
  for (let i = 0; i < 400 && run.mode === 'play'; i++) {
    if (run.hero.x > (GLOW_TEST.to + 4) * TILE) break
    const near = mimic.state !== 'idle' && Math.abs(mimic.x - run.hero.x) < 50
    const swing = strike && near && mimic.state !== 'gone' && !mimic.fade
    frame(run, swing ? [] : ['right'], swing && i % 6 === 0 ? ['x'] : [])
  }
  return { run, mimic }
}
{
  const clean = testRun(true)
  assert.equal(clean.run.deaths, 0)
  assert.ok(clean.run.hero.x > (GLOW_TEST.to + 4) * TILE, 'across')
  assert.ok(clean.mimic.state === 'gone' || clean.mimic.fade > 0, 'struck')
  assert.equal(hitsOf(clean.run), 0, 'crossed without a hit')
  const careless = testRun(false)
  assert.ok(hitsOf(careless.run) > 0, 'the far-end mimic hits a walker')
  const late = testRun(true, true)
  assert.ok(late.run.mode === 'dying' || late.run.deaths > 0, 'late: she falls')
  console.log(
    'Glowpipe Test: struck the far-end mimic; a walker is hit; late falls',
  )
}

// 2. Blackout Beat, localized at its tap: the zone's bridges stand only on
// the score's pulse; crossing post to post on each pulse reaches the Pearl,
// walking straight on falls.
{
  assert.equal(BLACKOUT_BEAT_TICKS, 3600 / PLUMBER_WILDWATER_MUSIC.bpm)
  assert.equal(BLACKOUT_PERIOD, 2 * BLACKOUT_BEAT_TICKS)
  const run = fixture(GLOW_BEAT.tap.col)
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive && run.blackoutActive)
  const span = GLOW_BEAT.posts[0]! + 3
  let lit = 0
  for (let i = 0; i < BLACKOUT_PERIOD; i++) {
    if (run.solidAt(span, GLOW_FLOOR) === SOLID_BRIDGE) lit++
    frame(run)
  }
  assert.equal(lit, BLACKOUT_LIT, 'the beat bridges stand only on the pulse')
  assert.ok(lit < cycleLit(run) / 4, 'far shorter than a glowpipe pulse')
  const pearl = beatCross(run)
  assert.ok(pearl, 'the Pearl, crossed by rhythm')
  assert.equal(run.deaths, 0)
  assert.equal(run.wildwaterActive, false, 'the Pearl ends Blackout Beat')
  const reckless = fixture(GLOW_BEAT.tap.col)
  frame(reckless, [], ['x'])
  for (let i = 0; i < 400 && reckless.mode === 'play'; i++)
    frame(reckless, ['right'])
  assert.notEqual(reckless.mode, 'play', 'walking straight on, she falls')
  assert.equal(reckless.pearls.has(def.code), false)
  console.log('Blackout Beat: bridges on the beat, Pearl crossed by rhythm')
}

/**
 * Cross the Blackout Beat bay post by post: on each post wait for the pulse,
 * then run to the next post and stop on it. Returns whether the Pearl came.
 */
function beatCross(run: PlumberRun, go = frame): boolean {
  for (const post of GLOW_BEAT.posts) {
    if (run.pearls.has(def.code)) return true
    const stand = (post + 0.5) * TILE
    if (run.hero.x < stand) {
      awaitPulse(run, GLOW_BEAT.from, 200)
      for (let i = 0; i < 60 && run.hero.x < stand - 4; i++) {
        if (run.mode !== 'play' || run.pearls.has(def.code)) break
        go(run, ['right', 'b'])
      }
      for (let i = 0; i < 20 && run.mode === 'play'; i++)
        go(run, run.hero.vx > 0.4 ? ['left'] : [])
    }
    if (run.mode !== 'play') return false
  }
  for (let i = 0; i < 40 && !run.pearls.has(def.code); i++) go(run)
  return run.pearls.has(def.code)
}

/** Start a campaign run on map node 6-2 and press A to play it. */
function fromMap(): PlumberRun {
  const index = CAMPAIGN.findIndex((course) => course.code === def.code)
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      { heroine: 3, stage: index, node: '6-2', score: 0, lives: 3, tokens: 0 },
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
  assert.equal(run.stage.code, '6-2', 'node 6-2 plays Glowpipe Caverns')
  return run
}

const lampFlag = (run: PlumberRun) =>
  run.checkpoints.find(
    (flag) => flag.x === (GLOW_LAMP.checkpoint + 0.5) * TILE,
  )!

/** A stepper that tracks her largest single-frame move (no teleports). */
function stepper(run: PlumberRun) {
  const state = { jump: 0 }
  const go = (held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) => {
    const x = run.hero.x
    const playing = modeOf(run) === 'play'
    const room = run.activePipeRoom
    frame(run, held, pressed)
    // A pipe door is the one warp: it moves her between the mine and hall.
    if (playing && modeOf(run) === 'play' && run.activePipeRoom === room)
      state.jump = Math.max(state.jump, Math.abs(run.hero.x - x))
  }
  const pilot = (done: () => boolean, limit = 60 * 300) => {
    for (let i = 0; i < limit && modeOf(run) === 'play' && !done(); i++) {
      const x = run.hero.x
      run.update(pilotOf(run).pilotInput())
      if (modeOf(run) === 'play')
        state.jump = Math.max(state.jump, Math.abs(run.hero.x - x))
    }
  }
  return { state, go, pilot }
}

// 3. Connected first clear: A on node 6-2, the predictive pilot plays the
// whole course from the map to the goal valve. Nothing is relocated.
{
  const full = fromMap()
  const { state, pilot } = stepper(full)
  let ticks = 0
  let lampTicks = -1
  pilot(() => {
    ticks++
    if (lampTicks < 0 && lampFlag(full).reached) lampTicks = ticks
    return false
  }, 60 * 400)
  assert.equal(full.mode, 'clear')
  assert.ok(full.cleared.includes('6-2'))
  assert.equal(full.deaths, 0, 'the connected course clears without a death')
  assert.ok(state.jump < 2 * TILE, `no teleport (largest ${state.jump} px)`)
  assert.ok(
    ticks >= 60 * 135 && ticks <= 60 * 270,
    `the course plays in its 4.5-minute band, 135-270 s (${ticks} ticks)`,
  )
  assert.ok(
    lampTicks > ticks * 0.35 && lampTicks < ticks * 0.65,
    `the lamp room is the mid point (${lampTicks} of ${ticks} ticks)`,
  )
  console.log(
    `Glowpipe Caverns connected clear: ${(ticks / 60).toFixed(2)} s, ${full.deaths} deaths, ${stage.cols} columns, lamp room at ${(lampTicks / 60).toFixed(2)} s`,
  )
  for (let i = 0; i < 1200 && modeOf(full) !== 'map'; i++) frame(full)
  assert.equal(modeOf(full), 'map', 'back on the map')
  assert.ok(full.done.has('6-2'))
  assert.ok(
    nodeReachable('6-h', { done: [...full.done], secrets: [...full.secrets] }),
    'the clear opens the road to 6-h',
  )
}

// 4. The secret, from the map with ordinary input: the pilot reaches the
// lamp room (taking the Pocket Lift vial on the way); she visits the lower
// mine through the pipe door, lifts the glowstone from the shelf, carries it
// up into the spur tunnel to the dead glowpipe, which lights and shows the
// Bypass Valve, and takes the secret exit to the map, opening 6-c.
{
  const run = fromMap()
  const { state, go, pilot } = stepper(run)
  pilot(() => lampFlag(run).reached)
  assert.ok(lampFlag(run).reached)
  walkTo(run, GLOW_LAMP.lift.col + 0.5)
  assert.equal(run.power, 'pocket-lift', 'the lamp room hands out Pocket Lift')
  // The lower mine, through the pipe door, and back.
  walkTo(run, GLOW_LAMP.pipe + 0.5)
  go([], ['down'])
  for (let i = 0; i < 8; i++) go()
  assert.equal(feetRow(run), GLOW_MINE.floor, 'down in the lower mine')
  assert.ok(run.activePipeRoom, 'the camera keeps to the mine')
  walkTo(run, GLOW_MINE.carts[0]! - 1.5)
  assert.ok(
    jumpTo(run, GLOW_MINE.carts.at(-1)! + 4, GLOW_MINE.floor),
    'over the ore carts',
  )
  for (let i = 0; i < 600 && run.hero.x < (GLOW_MINE.heart + 0.5) * TILE; i++) {
    const foe = run.foes.find(
      (each) =>
        each.state !== 'gone' &&
        each.state !== 'idle' &&
        !each.fade &&
        Math.abs(each.x - run.hero.x) < 44 &&
        Math.abs(each.y - (run.hero.y + HERO_TALL)) < 20,
    )
    go(foe ? [] : ['right'], foe && i % 8 === 0 ? ['x'] : [])
  }
  const heart = run.pickups.find(
    (p) =>
      p.kind === 'heart' && Math.abs(p.x - (GLOW_MINE.heart + 0.5) * TILE) < 4,
  )
  assert.ok(heart?.taken, 'the heart at the far end of the lower mine')
  walkTo(run, GLOW_MINE.carts.at(-1)! + 1.5)
  assert.ok(
    jumpTo(run, GLOW_MINE.carts[0]! - 3, GLOW_MINE.floor),
    'back over the ore carts',
  )
  walkTo(run, GLOW_MINE.exit + 0.5)
  go([], ['down'])
  for (let i = 0; i < 8; i++) go()
  assert.equal(feetRow(run), GLOW_FLOOR, 'back up in the lamp room')
  assert.equal(run.activePipeRoom, undefined)
  assert.equal(run.power, 'pocket-lift')
  // The glowstone: up on the shelf, and X lifts it with Pocket Lift.
  assert.ok(
    jumpTo(run, GLOW_LAMP.shelf.from + 0.5, GLOW_LAMP.shelf.row),
    'onto the shelf',
  )
  walkTo(run, GLOW_LAMP.glowstone.col - 0.6)
  go(['right'])
  go([], ['x'])
  const stone = run.fruits.find((fruit) => fruit.lantern)!
  assert.equal(stone.state, 'held', 'Pocket Lift lifts the glowstone')
  assert.equal(run.secretExitShown, false, 'the valve is still hidden')
  // East out of the lamp room and up into the spur tunnel.
  walkTo(run, GLOW_SPUR.mouth - 3)
  assert.equal(feetRow(run), GLOW_FLOOR)
  assert.ok(
    jumpTo(run, GLOW_SPUR.mouth + 1.5, GLOW_SPUR.floor),
    'up into the spur tunnel',
  )
  assert.equal(stone.state, 'held', 'still carrying the glowstone')
  for (let i = 0; i < 300 && !run.bypassValveSeen; i++) go(['right'])
  assert.ok(run.bypassValveSeen, 'the glowstone lights the dead glowpipe')
  const dead = run.glowpipes.find((pipe) => pipe.dead)!
  assert.ok(run.glowpipeLit(dead))
  assert.ok(run.secretExitShown, 'lit, it shows the Bypass Valve')
  walkTo(run, GLOW_SPUR.valve.col + 0.5)
  go([], ['down'])
  assert.equal(modeOf(run), 'clear', 'the Bypass Valve takes her out')
  assert.ok(state.jump < 2 * TILE, `no teleport (largest ${state.jump} px)`)
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map')
  assert.ok(run.secrets.has('6-2'), 'the secret exit is recorded')
  assert.ok(
    nodeReachable('6-c', { done: [...run.done], secrets: [...run.secrets] }),
    'the Bypass Valve opens Rose Chapel',
  )
  assert.equal(run.deaths, 0)
  console.log(
    'Glowpipe secret: lower mine, glowstone to the dead glowpipe, Bypass Valve to 6-c',
  )
}

// Without Pocket Lift the glowstone stays put.
{
  const run = fixture(GLOW_LAMP.shelf.from, GLOW_LAMP.shelf.row - 1)
  run.power = null
  walkTo(run, GLOW_LAMP.glowstone.col - 0.6)
  frame(run, ['right'])
  frame(run, [], ['x'])
  const stone = run.fruits.find((fruit) => fruit.lantern)!
  assert.equal(stone.state, 'resting', 'bare hands cannot lift a glowstone')
}

// 5. Pearl, Gear, respawn and return, in one run from the map with ordinary
// input: the pilot reaches the lamp room; she turns Blackout Beat on at its
// tap and crosses by rhythm to the Pearl, climbs to the Gear's bridge run
// and crosses its three sections on three pulses to the Gear, drops back to
// the galleries, falls into a dark pit and respawns at the lamp room, then
// the pilot plays on to the goal and the map.
{
  const run = fromMap()
  const { state, go, pilot } = stepper(run)
  pilot(() => lampFlag(run).reached)
  walkTo(run, GLOW_BEAT.tap.col + 0.5)
  assert.equal(feetRow(run), GLOW_FLOOR)
  go([], ['x'])
  assert.ok(run.blackoutActive, 'Blackout Beat')
  assert.ok(
    beatCross(run, (_r, held, pressed) => go(held, pressed)),
    'the Pearl, crossed by rhythm',
  )
  assert.equal(run.deaths, 0)
  // Up the stair to the Gear run's first landing.
  awaitPulse(run, GLOW_BEAT.from, 300)
  walkTo(run, GLOW_BEAT.stair.from - 1.5)
  assert.equal(feetRow(run), GLOW_FLOOR)
  assert.ok(jumpTo(run, GLOW_BEAT.stair.from + 1.5, GLOW_BEAT.stair.row))
  assert.ok(jumpTo(run, GLOW_GEAR_RUN.start + 1.5, GLOW_GEAR_RUN.row))
  const pulses: number[] = []
  for (const section of glowGearSections()) {
    awaitPulse(run, section.from, 300)
    pulses.push(Math.floor(run.tick / 270))
    walkTo(run, section.to + 2.5)
    assert.equal(feetRow(run), GLOW_GEAR_RUN.row, 'on the next landing')
  }
  assert.equal(new Set(pulses).size, 3, `three pulses (${pulses})`)
  assert.ok(run.gear?.taken, 'the Gear at the end of the bridge run')
  assert.ok(run.gears.has(def.code))
  // Down off the landing and into the galleries; a dark pit is a fall.
  for (let i = 0; i < 1200 && modeOf(run) === 'play'; i++) go(['right'])
  assert.equal(modeOf(run), 'dying', 'the dark pit is a real fall')
  assert.ok(run.hero.y > GLOW_FLOOR * TILE, 'she fell below the bridges')
  for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) frame(run)
  assert.equal(run.deaths, 1)
  assert.ok(
    Math.abs(run.hero.x - (GLOW_LAMP.checkpoint + 0.5) * TILE) < TILE,
    'she respawns in the lamp room',
  )
  assert.ok(run.gears.has(def.code) && run.pearls.has(def.code))
  pilot(() => false, 60 * 300)
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.deaths, 1)
  assert.ok(state.jump < 2 * TILE, `no teleport (largest ${state.jump} px)`)
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map', 'back on the map')
  assert.ok(run.done.has('6-2'))
  assert.ok(run.gears.has(def.code) && run.pearls.has(def.code))
  console.log(
    'Glowpipe: Blackout Beat Pearl, three-pulse Gear run, respawn, return',
  )
}

console.log('Save the Plumber Glowpipe Caverns: ok')
