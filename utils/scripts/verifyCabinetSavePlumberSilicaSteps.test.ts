// Real-input regression for Save the Plumber 6-1 Silica Steps (conductor
// save-the-plumber t-065, GEN2-WORLDS.md 6-1). Map node 6-1 plays the Gen-1
// course 6-1, kept up to its last flat floor; from there crystal step bays
// run on, each a stair to a terrace cut by a still pool whose stepping
// stones show only in the pool's reflection. The yard hands her a Bottled
// Storm, which ricochets off crystal faces: a face turns her gust up to a
// prism that opens a crystal door. The quartz arch is the mid checkpoint, and
// a pipe on its deck drops into the drip cave under it (the sub-area). Over
// the mirror pool the Gear shows only in the water, so she jumps for it
// blind. The pool's tap starts Through the Pool (Wildwater): she steps into
// the reflection and plays the crystal roof upside down to the Pearl. The
// Test is a ricochet gallery of three prisms that each stay lit only a few
// seconds. Every check below plays ordinary input frames.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  SILICA_ARCH,
  SILICA_BAYS,
  SILICA_BAY_SURFACE,
  SILICA_BAY_WIDTH,
  SILICA_INSERT,
  SILICA_LOCK_BAY,
  SILICA_MIRROR,
  SILICA_POOLS,
  SILICA_SPLICE,
  SILICA_TEST,
  SILICA_TEST_HOLD,
  SILICA_YARD,
  SOLID_BLOCK,
  SOLID_LEDGE,
  SOLID_PIPE,
  TILE,
  WILDWATER_COURSE_CODES,
  WORLD_SIX,
  parseStage,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import {
  mapNode,
  nodeBuilt,
  nodeReachable,
  stageNode,
} from '../arcade/games/savePlumberOverworld'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { PLUMBER_ACTION_CUES } from '../arcade/games/savePlumberMusic'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = WORLD_SIX.find((course) => course.code === '6-1')!
const stage = parseStage(def)
const modeOf = (run: PlumberRun): string => run.mode
type Input = ReturnType<typeof emptyInput>
const pilotOf = (run: PlumberRun) => run as unknown as { pilotInput(): Input }
const GEN1_COLS = 386
const H = 270

// Wiring: node 6-1 plays Gen-1 code 6-1, now Silica Steps.
assert.equal(def.name, 'Silica Steps')
assert.equal(stageNode('6-1')?.id, '6-1')
assert.equal(mapNode('6-1')?.kind, 'level')
assert.ok(nodeBuilt(mapNode('6-1')))
assert.ok(GEAR_COURSE_CODES.includes(def.code))
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
assert.equal(def.wildwater?.name, 'Through the Pool')
assert.ok(def.wildwater?.throughPool)
for (const cue of [
  PLUMBER_ACTION_CUES.crystalPing,
  PLUMBER_ACTION_CUES.prismRing,
])
  for (const note of cue.notes)
    assert.ok(note.dur > 0 && note.dur <= 0.5 && note.freq < 2400)

const solid = (col: number, row: number) => stage.solid[row * stage.cols + col]!

// Layout: the Gen-1 course is kept up to the splice and its finish follows
// the insert; the Gen-1 Gear is gone, so the only Gear is the mirror pool's.
{
  assert.equal(stage.rows, 24)
  assert.equal(stage.cols, GEN1_COLS + SILICA_INSERT)
  assert.equal(stage.gate, null)
  const goals = stage.spawns.filter((spawn) => spawn.kind === 'goal')
  assert.equal(goals.length, 1)
  assert.ok(goals[0]!.col > SILICA_TEST.door.col, 'the goal is after the Test')
  assert.deepEqual(
    stage.spawns
      .filter((spawn) => spawn.kind === 'gear')
      .map((spawn) => [spawn.col, spawn.row]),
    [[SILICA_MIRROR.gear.col, SILICA_MIRROR.gear.row]],
    'the only Gear is the mirror pool one',
  )
  const flags = stage.spawns.filter((spawn) => spawn.kind === 'checkpoint')
  assert.ok(
    flags.some(
      (flag) =>
        flag.col === SILICA_ARCH.checkpoint &&
        flag.row === SILICA_ARCH.deck.row - 1,
    ),
    'the quartz arch holds the mid checkpoint',
  )
  // Every pool is an open pit from its surface down; its stones are solid
  // ledges that the authored rows never draw.
  assert.equal(SILICA_POOLS.length, SILICA_BAYS.length + 1)
  let stones = 0
  for (const pool of SILICA_POOLS) {
    for (let col = pool.from; col <= pool.to; col++)
      for (let row = pool.surface; row < stage.rows; row++)
        assert.equal(solid(col, row), 0, `pool ${pool.from} is open water`)
    assert.ok(solid(pool.from - 1, pool.surface), 'a terrace west of a pool')
    assert.ok(solid(pool.to + 1, pool.surface), 'a terrace east of a pool')
    for (const stone of pool.stones) {
      assert.ok(stone.row < pool.surface && stone.row >= pool.surface - 2)
      for (let col = stone.from; col <= stone.to; col++) {
        stones++
        assert.equal(solid(col, stone.row), SOLID_LEDGE)
        assert.equal(def.rows[stone.row]![col], '.', 'no glyph draws it')
      }
    }
  }
  assert.ok(stones >= 40, `${stones} reflection-only stone tiles`)
  // Each step bay is a crystal stair up to its pool terrace and down again.
  for (const bay of SILICA_BAYS) {
    assert.ok(solid(bay.left, 21) && !solid(bay.left, 20))
    assert.ok(solid(bay.left + 14, SILICA_BAY_SURFACE))
    assert.ok(solid(bay.left + SILICA_BAY_WIDTH - 1, 21))
  }
  // The mirror pool: the Gear hangs over its water, close enough above the
  // surface that its reflection shows from the west terrace's camera, and
  // high enough that no stone is under it within two columns.
  const m = SILICA_MIRROR
  const surfaceY = m.surface * TILE
  const gearY = (m.gear.row + 1) * TILE - 8
  const mirrored = 2 * surfaceY - gearY
  const terraceView = surfaceY - HERO_TALL + HERO_TALL / 2 - H * 0.55 + H
  assert.ok(m.gear.col > m.pool.from && m.gear.col < m.pool.to)
  assert.ok(mirrored < stage.rows * TILE, 'the reflection lies in the pool')
  assert.ok(mirrored < terraceView, 'the terrace view shows the reflection')
  for (const stone of m.stones)
    assert.ok(
      stone.to < m.gear.col - 2 || stone.from > m.gear.col + 1,
      'no stone right under the Gear',
    )
  // The crystal roof over the pool: closed but for its skylights, walls at
  // both ends, and the Pearl hanging just under it over the east terrace.
  for (let col = m.roof.from; col <= m.roof.to; col++) {
    const skylight = m.skylights.some((s) => col >= s.from && col <= s.to)
    assert.equal(solid(col, m.roof.row) === SOLID_BLOCK, !skylight)
  }
  for (const col of m.walls) assert.ok(solid(col, m.wallBottom))
  assert.ok(m.pearl.col > m.pool.to && solid(m.pearl.col, m.surface))
  assert.equal(m.pearl.row, m.roof.row + 2)
  // The quartz arch: a deck on legs over the sealed drip cave.
  const arch = SILICA_ARCH
  for (let col = arch.deck.from; col <= arch.deck.to; col++)
    assert.ok(solid(col, arch.deck.row), 'the arch deck')
  assert.equal(solid(arch.pipe.col, arch.pipe.row), SOLID_PIPE)
  assert.equal(solid(arch.cave.exit, arch.cave.floor - 1), SOLID_PIPE)
  assert.equal(stage.doors.length, 2, 'one pipe pair: the drip cave')
  // The crystal doors are shut walls taller than any jump.
  for (const door of [SILICA_YARD.door, SILICA_LOCK_BAY.door, SILICA_TEST.door])
    for (let row = door.top; row <= door.bottom; row++)
      assert.equal(solid(door.col, row), SOLID_BLOCK)
}

/** A run of the authored course from a relocated spawn (fixtures only). */
function fixture(col: number, row = 20, edit?: (rows: string[]) => void) {
  const rows = def.rows.map((line, r) => {
    const clean = line.replace('@', '.')
    return r === row ? clean.slice(0, col) + '@' + clean.slice(col + 1) : clean
  })
  edit?.(rows)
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
  for (let i = 0; i < 140 && run.gusts.length; i++) frame(run)
}

// 1. The yard: the vial gives her a Bottled Storm; a gust fired east glances
// off the crystal face, rises to the prism and the crystal door opens.
{
  const run = fixture(SILICA_SPLICE + 1)
  walkTo(run, SILICA_SPLICE + 3)
  assert.equal(run.power, 'bottled-storm', 'the yard vial')
  const lock = run.prismLocks[0]!
  // Straight at the door it only breaks on the crystal.
  walkTo(run, SILICA_YARD.face.col + 2)
  frame(run, ['right'])
  frame(run, [], ['x'])
  for (let i = 0; i < 60; i++) frame(run)
  assert.equal(lock.open, false, 'no face, no prism, the door holds')
  shootFrom(run, SILICA_YARD.face.col - 6)
  assert.equal(run.ricochets, 1, 'the gust ricocheted off the face')
  assert.ok(lock.open, 'the prism lit and the crystal door opened')
  for (let row = SILICA_YARD.door.top; row <= SILICA_YARD.door.bottom; row++)
    assert.equal(run.solidAt(SILICA_YARD.door.col, row), 0)
  walkTo(run, SILICA_YARD.door.col + 3)
  assert.ok(run.hero.x > SILICA_YARD.door.col * TILE, 'through the door')
  assert.equal(run.deaths, 0)
  console.log('Silica yard: storm vial, one-face ricochet, door open')
}

// 2. The lock bay: two faces carry the gust up and over; a shot from too far
// east meets the decoy face and turns into the floor.
{
  const run = fixture(SILICA_LOCK_BAY.left + 1)
  walkTo(run, SILICA_LOCK_BAY.left + 1.5)
  assert.equal(run.power, 'bottled-storm', 'the lock bay vial')
  const lock = run.prismLocks[1]!
  shootFrom(run, SILICA_LOCK_BAY.faces[0]!.col + 1.5)
  assert.equal(lock.open, false, 'the decoy face sends it into the floor')
  assert.equal(run.ricochets, 1)
  shootFrom(run, SILICA_LOCK_BAY.left + 4.5)
  assert.equal(run.ricochets, 3, 'up the first face, over the second')
  assert.ok(lock.open, 'the high prism lit')
  console.log('Silica lock bay: two-face ricochet, decoy face')
}

// 3. The Test: the ricochet gallery's three prisms each stay lit
// SILICA_TEST_HOLD ticks. Too slow and the first goes dark before the last;
// three quick shots open the gallery door. A local fixture at the gallery.
{
  const t = SILICA_TEST
  const run = fixture(t.left + 1)
  walkTo(run, t.left + 1.5)
  assert.equal(run.power, 'bottled-storm', 'the gallery vial')
  const lock = run.prismLocks[2]!
  assert.equal(lock.def.hold, SILICA_TEST_HOLD)
  const spot = (i: number) =>
    (t.prisms[i]!.shot.from + t.prisms[i]!.shot.to + 1) / 2
  shootFrom(run, spot(0))
  assert.ok(lock.lit[0]! >= 0, 'the first prism lit')
  for (let i = 0; i < SILICA_TEST_HOLD; i++) frame(run)
  assert.equal(lock.lit[0], -1, 'and went dark again')
  assert.equal(lock.open, false)
  // The decoy: fired from between the first and second faces, it sinks.
  shootFrom(run, t.decoy.col - 2)
  assert.ok(lock.lit.every((at) => at < 0))
  // Now in one quick run: west to east, three shots.
  const start = run.tick
  shootFrom(run, spot(0))
  shootFrom(run, spot(1))
  shootFrom(run, spot(2))
  const took = run.tick - start
  assert.ok(lock.open, `the gallery door opened (${took} ticks)`)
  walkTo(run, t.door.col + 3)
  assert.ok(run.hero.x > t.door.col * TILE)
  assert.equal(run.deaths, 0)
  console.log(
    `Silica Test: three shots in ${(took / 60).toFixed(2)} s, each prism holding ${(SILICA_TEST_HOLD / 60).toFixed(1)} s`,
  )
}

/**
 * Inverted on the roof: walk east, and at the lip of a stalactite (or, with
 * `skylights`, a skylight) hop it with a short press of jump.
 */
function roofWalker(run: PlumberRun, skylights = true) {
  const m = SILICA_MIRROR
  let hold = 0
  const hazard = (c: number) =>
    (skylights && m.skylights.some((s) => c >= s.from && c <= s.to)) ||
    m.stalactites.some((s) => c >= s.from && c <= s.to)
  return (): Input => {
    const input = emptyInput()
    input.held.right = true
    if (!run.ground) {
      input.held.a = hold > 0
      if (hold) hold--
    } else if (hazard(Math.floor((run.hero.x + 15) / TILE))) {
      input.pressed.a = true
      input.held.a = true
      hold = 10
    }
    return input
  }
}

// 4. Through the Pool, local fixture on the west terrace: the tap turns
// gravity over; she rises to the crystal roof and walks it upside down,
// hopping stalactites and skylights, to the Pearl, then drops back to the
// east terrace. A plain jump never reaches the Pearl.
{
  const m = SILICA_MIRROR
  const plain = fixture(m.pearl.col, m.surface - 1)
  let top = plain.hero.y
  for (let i = 0; i < 70; i++) {
    frame(plain, ['a'], i === 0 ? ['a'] : [])
    top = Math.min(top, plain.hero.y)
  }
  assert.ok(top < (m.surface - 3) * TILE, 'she jumped')
  assert.ok(top - m.pearl.row * TILE > 3 * TILE, 'no jump reaches the Pearl')
  assert.equal(plain.pearls.has(def.code), false)

  const run = fixture(m.tap.col, m.surface - 1)
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive, 'the tap starts Through the Pool')
  for (let i = 0; i < 120 && !run.ground; i++) frame(run)
  assert.ok(run.ground, 'she lands on the roof')
  assert.ok(
    Math.abs(run.hero.y - (m.roof.row + 1) * TILE) < 2,
    'standing upside down under the crystal roof',
  )
  let hops = 0
  const walker = roofWalker(run)
  for (let i = 0; i < 60 * 30 && !run.pearls.has(def.code); i++) {
    const input = walker()
    if (input.pressed.a) hops++
    run.update(input)
    assert.equal(run.mode, 'play')
    assert.ok(run.hero.y + HERO_TALL < 12 * TILE, 'she stays on the roof')
  }
  assert.ok(run.pearls.has(def.code), 'the Pearl, reached upside down')
  assert.ok(hops >= 5, `she hopped the roof's hazards (${hops})`)
  assert.equal(run.wildwaterActive, false, 'the Pearl ends it')
  for (let i = 0; i < 120 && !run.ground; i++) frame(run)
  assert.equal(feetRow(run), m.surface, 'back down on the east terrace')
  assert.equal(run.deaths, 0)

  // Walking into a skylight, she falls up out of the cave: Through the Pool
  // ends and she drops back through it into the pool.
  const lost = fixture(m.tap.col, m.surface - 1)
  frame(lost, [], ['x'])
  for (let i = 0; i < 120 && !lost.ground; i++) frame(lost)
  const careless = roofWalker(lost, false)
  for (let i = 0; i < 600 && lost.wildwaterActive; i++) lost.update(careless())
  assert.equal(lost.wildwaterActive, false, 'the skylight ends it')
  for (let i = 0; i < 400 && modeOf(lost) === 'play'; i++) frame(lost)
  assert.equal(modeOf(lost), 'dying', 'and the pool takes her')
  console.log(`Through the Pool: roof walked upside down, ${hops} hops, Pearl`)
}

// 5a. What the screen shows from the mirror pool's west terrace: the hidden
// stones and the Gear are painted only inside the pool's mirror transform,
// never upright over the water.
{
  const m = SILICA_MIRROR
  const run = fixture(m.pool.from - 3, m.surface - 1)
  for (let i = 0; i < 90; i++) frame(run)
  const stack: boolean[] = []
  let flipped = false
  const upright: string[] = []
  const mirrored: string[] = []
  const canvas = new Proxy(
    {},
    {
      get(_target, key) {
        if (key === 'measureText') return () => ({ width: 10 })
        if (key === 'createLinearGradient' || key === 'createRadialGradient')
          return () => ({ addColorStop() {} })
        if (key === 'save') return () => stack.push(flipped)
        if (key === 'restore') return () => (flipped = stack.pop() ?? false)
        if (key === 'scale')
          return (_x: number, y: number) => {
            if (y < 0) flipped = !flipped
          }
        if (key === 'fillRect')
          return (x: number, y: number, w: number, h: number) =>
            (flipped ? mirrored : upright).push(`${x},${y},${w},${h}`)
        return () => {}
      },
      set() {
        return true
      },
    },
  ) as unknown as CanvasRenderingContext2D
  run.render(canvas)
  const gear = run.gear!
  const glow = `${gear.x - 20},${gear.y - 20},40,40`
  assert.ok(mirrored.includes(glow), 'the Gear glows in the reflection')
  assert.ok(!upright.includes(glow), 'and nowhere over the water')
  let seen = 0
  for (const stone of m.stones)
    for (let col = stone.from; col <= stone.to; col++) {
      const x = col * TILE
      const y = stone.row * TILE
      if (x < run.camera - TILE || x > run.camera + 480) continue
      seen++
      assert.ok(mirrored.includes(`${x},${y},${TILE},6`), 'a stone mirrored')
      assert.ok(
        !upright.some((call) => call.startsWith(`${x},${y},${TILE},`)),
        'a stone never drawn upright',
      )
    }
  assert.ok(seen >= 4, `${seen} stone tiles on screen`)
  console.log('Mirror pool render: stones and Gear only in the reflection')
}

/** Hop the mirror pool's stones east from the west terrace to stone `n`. */
function hopStones(run: PlumberRun, n: number) {
  const m = SILICA_MIRROR
  walkTo(run, m.pool.from - 1)
  for (let k = 0; k < n; k++) {
    const stone = m.stones[k]!
    assert.ok(
      jumpTo(run, (stone.from + stone.to + 1) / 2, stone.row),
      `onto mirror stone ${k}`,
    )
  }
}

/** From the stone west of the Gear: a blind jump up into the empty air. */
function blindJump(run: PlumberRun) {
  const m = SILICA_MIRROR
  const target = (m.gear.col + 0.5) * TILE
  for (let i = 0; i < 90 && run.mode === 'play'; i++) {
    const held: ArcadeButton[] = ['a']
    const error = target - run.hero.x - run.hero.vx * 6
    if (error > 2) held.push('right')
    else if (error < -2) held.push('left')
    frame(run, held, i === 0 ? ['a'] : [])
    if (run.gear?.taken) break
  }
}

// 5. The Gear, local fixture on the west terrace: nothing over the pool shows
// it but the water. She hops the hidden stones to the one west of it and
// jumps blind into the empty air where the reflection put it.
{
  const m = SILICA_MIRROR
  const run = fixture(m.pool.from - 3, m.surface - 1)
  assert.equal(run.gear?.taken, false)
  hopStones(run, 4)
  blindJump(run)
  assert.ok(run.gear?.taken, 'the reflected Gear, taken blind')
  for (let i = 0; i < 120 && !run.ground && run.mode === 'play'; i++)
    frame(run, ['right'])
  assert.equal(run.mode, 'play')
  assert.equal(run.deaths, 0)
  console.log('Mirror pool Gear: taken by a blind jump over the water')
}

/** Start a campaign run on map node 6-1 and press A to play it. */
function fromMap(): PlumberRun {
  const index = CAMPAIGN.findIndex((course) => course.code === def.code)
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      { heroine: 3, stage: index, node: '6-1', score: 0, lives: 3, tokens: 0 },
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
  assert.equal(run.stage.code, '6-1', 'node 6-1 plays Silica Steps')
  return run
}

const archFlag = (run: PlumberRun) =>
  run.checkpoints.find(
    (flag) => flag.x === (SILICA_ARCH.checkpoint + 0.5) * TILE,
  )!

// 6. Connected first clear: A on node 6-1 and the predictive pilot's own
// frames play the whole course, prism locks and the Test included, to the
// goal. Nothing is relocated.
{
  const full = fromMap()
  const pilot = pilotOf(full)
  let ticks = 0
  let jump = 0
  let archTicks = -1
  let testOpen = -1
  while (modeOf(full) === 'play' && ticks < 60 * 400) {
    const x = full.hero.x
    full.update(pilot.pilotInput())
    jump = Math.max(jump, Math.abs(full.hero.x - x))
    if (modeOf(full) === 'play') ticks++
    if (archTicks < 0 && archFlag(full).reached) archTicks = ticks
    if (testOpen < 0 && full.prismLocks[2]?.open) testOpen = ticks
  }
  assert.equal(full.mode, 'clear')
  assert.ok(full.cleared.includes('6-1'), 'Silica Steps cleared')
  assert.equal(full.deaths, 0, 'the connected course clears without a death')
  assert.ok(jump < 2 * TILE, `no teleport (largest step ${jump} px)`)
  assert.ok(
    full.prismLocks.every((lock) => lock.open),
    'every prism lock opened on the way',
  )
  assert.ok(full.ricochets >= 6, `${full.ricochets} ricochets`)
  assert.equal(full.gear?.taken, false, 'the Gear is a secret off the route')
  assert.ok(
    ticks >= 60 * 120 && ticks <= 60 * 240,
    `the course plays in its 4-minute band, 120-240 s (${ticks} ticks)`,
  )
  assert.ok(
    archTicks > ticks * 0.35 && archTicks < ticks * 0.65,
    `the quartz arch is the mid point (${archTicks} of ${ticks} ticks)`,
  )
  console.log(
    `Silica Steps connected clear: ${(ticks / 60).toFixed(2)} s, ${full.deaths} deaths, ${stage.cols} columns, quartz arch at ${(archTicks / 60).toFixed(2)} s, Test door at ${(testOpen / 60).toFixed(2)} s`,
  )
  // The listed exits: the clear opens 6-2 and the Prospector's Cabin.
  for (let i = 0; i < 1200 && modeOf(full) !== 'map'; i++) frame(full)
  assert.equal(modeOf(full), 'map', 'back on the map')
  assert.ok(full.done.has('6-1'), 'node 6-1 is cleared')
  const progress = { done: [...full.done], secrets: [...full.secrets] }
  assert.ok(nodeReachable('6-2', progress), 'the clear opens 6-2')
  assert.ok(nodeReachable('6-b', progress), "and the Prospector's Cabin")
}

// 7. Sub-area, secrets, respawn and return, in one run from the map with
// ordinary input: the pilot reaches the quartz arch; she drops down its pipe
// into the drip cave, takes its heart and climbs back out; the pilot plays on
// to the mirror pool, where she turns the tap and walks the roof upside down
// to the Pearl, then hops back west over the hidden stones and jumps blind
// for the Gear; a fall into the pool respawns her at the quartz arch; then
// the pilot plays on through the Test to the map.
{
  const run = fromMap()
  let jump = 0
  const step = (input: Input) => {
    const x = run.hero.x
    const playing = modeOf(run) === 'play'
    run.update(input)
    if (playing && modeOf(run) === 'play')
      jump = Math.max(jump, Math.abs(run.hero.x - x))
  }
  const go = (held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) => {
    const input = emptyInput()
    for (const key of [...held, ...pressed]) input.held[key] = true
    for (const key of pressed) input.pressed[key] = true
    step(input)
  }
  const pilot = pilotOf(run)
  for (let i = 0; i < 60 * 200 && !archFlag(run).reached; i++)
    step(pilot.pilotInput())
  assert.ok(archFlag(run).reached, 'the quartz arch checkpoint goes live')
  assert.equal(run.deaths, 0)
  // The drip cave: down the deck pipe, along the cave under the drips.
  const arch = SILICA_ARCH
  walkTo(run, arch.pipe.col - 2)
  assert.ok(jumpTo(run, arch.pipe.col + 0.5, arch.pipe.row), 'onto the pipe')
  walkTo(run, arch.pipe.col + 0.5)
  frame(run, ['down'], ['down'])
  assert.equal(feetRow(run), arch.cave.floor - 1, 'down in the drip cave')
  assert.ok(Math.abs(run.hero.x - (arch.cave.exit + 0.5) * TILE) < TILE)
  const hearts = run.hearts
  run.hearts = 1
  walkTo(run, arch.cave.heart + 0.5)
  assert.equal(feetRow(run), arch.cave.floor, 'along the drip cave floor')
  assert.ok(run.hearts > 1, 'the drip cave heart')
  run.hearts = Math.max(run.hearts, hearts)
  assert.ok(
    run.icicles.some((icicle) => icicle.state !== 'idle'),
    'the cave drips fall as she passes',
  )
  walkTo(run, arch.cave.exit + 2)
  assert.ok(jumpTo(run, arch.cave.exit + 0.5, arch.cave.floor - 1))
  walkTo(run, arch.cave.exit + 0.5)
  frame(run, ['down'], ['down'])
  assert.equal(feetRow(run), arch.pipe.row, 'back up on the arch deck')
  assert.equal(run.mode, 'play')
  // On to the mirror pool's west terrace.
  const m = SILICA_MIRROR
  for (
    let i = 0;
    i < 60 * 200 && !(run.ground && run.hero.x > (m.left + 8) * TILE);
    i++
  )
    step(pilot.pilotInput())
  assert.equal(feetRow(run), m.surface, 'on the mirror pool terrace')
  walkTo(run, m.tap.col + 0.5)
  go([], ['x'])
  assert.ok(run.wildwaterActive, 'Through the Pool')
  for (let i = 0; i < 120 && !run.ground; i++) go()
  const walker = roofWalker(run)
  for (let i = 0; i < 60 * 30 && !run.pearls.has(def.code); i++) step(walker())
  assert.ok(run.pearls.has(def.code), 'the Pearl')
  for (let i = 0; i < 120 && !run.ground; i++) go()
  assert.equal(feetRow(run), m.surface)
  // Back west over the hidden stones, then the blind jump for the Gear.
  walkTo(run, m.pool.to + 1)
  for (let k = m.stones.length - 1; k >= 4; k--) {
    const stone = m.stones[k]!
    assert.ok(
      jumpTo(run, (stone.from + stone.to + 1) / 2, stone.row),
      `back onto mirror stone ${k}`,
    )
  }
  const stone = m.stones[3]!
  assert.ok(jumpTo(run, (stone.from + stone.to + 1) / 2, stone.row))
  blindJump(run)
  assert.ok(run.gear?.taken && run.gears.has(def.code), 'the Gear')
  for (let i = 0; i < 120 && !run.ground && run.mode === 'play'; i++) go()
  assert.equal(run.deaths, 0)
  // Off the stone into the pool: back to the quartz arch.
  for (let i = 0; i < 400 && modeOf(run) === 'play'; i++) go(['left'])
  assert.equal(modeOf(run), 'dying', 'the pool is a real fall')
  for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) go()
  assert.equal(run.deaths, 1)
  assert.ok(
    Math.abs(run.hero.x - (arch.checkpoint + 0.5) * TILE) < TILE,
    'she respawns at the quartz arch',
  )
  assert.ok(run.gears.has(def.code) && run.pearls.has(def.code))
  for (let i = 0; i < 60 * 300 && modeOf(run) === 'play'; i++)
    step(pilot.pilotInput())
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.deaths, 1)
  assert.ok(jump < 2 * TILE, `no teleport (largest step ${jump} px)`)
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map', 'back on the map')
  assert.ok(run.done.has('6-1'))
  assert.ok(run.gears.has(def.code) && run.pearls.has(def.code))
  console.log(
    'Silica Steps: drip cave, Through the Pool Pearl, blind Gear, respawn',
  )
}

console.log('Save the Plumber Silica Steps: ok')
