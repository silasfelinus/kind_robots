// Real-input regression for Save the Plumber 5-castle Thunder Station
// (conductor save-the-plumber t-063, GEN2-WORLDS.md 5-castle). Map node
// 5-castle plays the Gen-1 castle 5-4, whose approach is kept: storm
// galleries in Clocktop's bay pattern lead to the signal house (the mid
// checkpoint), whose roof carries the storm mast with the Gear at its top.
// East of the house a storm gauge starts Eye of the Storm (Wildwater): dead
// calm with zero gravity, so she and every foe in the eye float, and only
// floating reaches the Pearl. The upper galleries lead to Admiral Gust: his
// sails creak before each gale, his second phase turns the station deck a
// quarter turn and his third is fought weightless inside the eye. The Test is
// the boss. Every check below plays ordinary input frames.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  CLOCKTOP_BAY_WIDTH,
  GEAR_COURSE_CODES,
  SOLID_LADDER,
  THUNDER_DECK,
  THUNDER_EYE,
  THUNDER_GATE,
  THUNDER_HOUSE,
  THUNDER_INSERT,
  THUNDER_LOWER_BAYS,
  THUNDER_SPLICE,
  THUNDER_UPPER_BAYS,
  TILE,
  WILDWATER_COURSE_CODES,
  WORLD_FIVE,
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
  GREENHOUSE_TURN_TICKS,
  HERO_TALL,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = WORLD_FIVE.find((course) => course.code === '5-4')!
const stage = parseStage(def)
const modeOf = (run: PlumberRun): string => run.mode
type Input = ReturnType<typeof emptyInput>
const pilotOf = (run: PlumberRun) => run as unknown as { pilotInput(): Input }

// Wiring: node 5-castle plays Gen-1 code 5-4, now Thunder Station.
assert.equal(def.name, 'Thunder Station')
assert.equal(stageNode('5-4')?.id, '5-castle')
assert.equal(mapNode('5-castle')?.kind, 'castle')
assert.ok(nodeBuilt(mapNode('5-castle')))
assert.ok(GEAR_COURSE_CODES.includes(def.code))
assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
assert.equal(def.wildwater?.name, 'Eye of the Storm')
assert.deepEqual(def.galeStation, { deck: THUNDER_DECK })

// Layout: the Gen-1 approach is kept up to the splice, the galleries, house
// and eye are let in there, and the Gen-1 arena follows the upper galleries.
{
  assert.equal(stage.rows, 24)
  assert.equal(
    THUNDER_INSERT,
    (THUNDER_LOWER_BAYS.length + THUNDER_UPPER_BAYS.length) *
      CLOCKTOP_BAY_WIDTH +
      THUNDER_HOUSE.width +
      (THUNDER_EYE.to + 1 - THUNDER_EYE.from),
  )
  assert.equal(stage.cols, 440 + THUNDER_INSERT)
  assert.equal(stage.gate, THUNDER_GATE)
  assert.equal(stage.gate, 408 + THUNDER_INSERT, 'the Gen-1 gate, moved east')
  const bosses = stage.spawns.filter((spawn) => spawn.kind === 'boss')
  assert.deepEqual(
    bosses.map((spawn) => [spawn.col, spawn.row]),
    [[428 + THUNDER_INSERT, 20]],
  )
  assert.deepEqual(
    stage.spawns
      .filter((spawn) => spawn.kind === 'gear')
      .map((spawn) => [spawn.col, spawn.row]),
    [[THUNDER_HOUSE.gear.col, THUNDER_HOUSE.gear.row]],
    'the only Gear is the storm mast one',
  )
  const flags = stage.spawns.filter((spawn) => spawn.kind === 'checkpoint')
  assert.ok(
    flags.some(
      (flag) => flag.col === THUNDER_HOUSE.checkpoint && flag.row === 20,
    ),
    'the signal house holds the mid checkpoint',
  )
  const solid = (col: number, row: number) =>
    stage.solid[row * stage.cols + col]!
  // Every gallery bay keeps solid ends and its authored drop.
  const bays = [
    ...THUNDER_LOWER_BAYS.map((bay, b) => ({
      bay,
      left: THUNDER_SPLICE + b * CLOCKTOP_BAY_WIDTH,
    })),
    ...THUNDER_UPPER_BAYS.map((bay, b) => ({
      bay,
      left: THUNDER_EYE.to + 1 + b * CLOCKTOP_BAY_WIDTH,
    })),
  ]
  for (const { bay, left } of bays) {
    let drop = 0
    for (let o = 0; o < CLOCKTOP_BAY_WIDTH; o++)
      if (!solid(left + o, 21)) drop++
    assert.equal(drop, 'belt' in bay ? 2 : bay.drop, `bay at ${left} drop`)
  }
  assert.equal(
    THUNDER_HOUSE.left,
    bays[THUNDER_LOWER_BAYS.length - 1]!.left + CLOCKTOP_BAY_WIDTH,
  )
  assert.equal(THUNDER_EYE.from, THUNDER_HOUSE.left + THUNDER_HOUSE.width)
  const hearts = stage.spawns.filter((spawn) => spawn.kind === 'heart')
  assert.equal(hearts.length, 1, 'one heart before the Admiral')
  assert.ok(hearts[0]!.col > THUNDER_EYE.to && hearts[0]!.col < THUNDER_GATE)
  // The house: a roof over walls that stand down to doorways at the floor.
  for (let col = THUNDER_HOUSE.roof.from; col <= THUNDER_HOUSE.roof.to; col++)
    assert.ok(solid(col, THUNDER_HOUSE.roof.row), 'the house roof')
  for (const col of THUNDER_HOUSE.walls) {
    assert.ok(solid(col, THUNDER_HOUSE.door - 1), 'a house wall')
    for (let row = THUNDER_HOUSE.door; row <= 20; row++)
      assert.equal(solid(col, row), 0, 'the doorway under the wall')
  }
  // The storm mast: a ladder from the roof up to the Gear.
  for (let row = THUNDER_HOUSE.mast.top; row < THUNDER_HOUSE.roof.row; row++)
    assert.equal(solid(THUNDER_HOUSE.mast.col, row), SOLID_LADDER)
  assert.equal(THUNDER_HOUSE.gear.row, THUNDER_HOUSE.mast.top - 1)
  // The eye: open sky over the storm gauge yard, so a jump never reaches
  // the Pearl; only floating does.
  for (let col = THUNDER_EYE.from; col <= THUNDER_EYE.to; col++) {
    assert.ok(solid(col, 21), 'the eye yard floor')
    for (let row = 0; row <= 20; row++)
      assert.equal(solid(col, row), 0, `open sky in the eye at ${col},${row}`)
  }
  assert.ok(THUNDER_EYE.tap.row === 21)
  assert.ok(21 - THUNDER_EYE.pearl.row > 12, 'the Pearl hangs high in the eye')
  // The station deck holds the arena's west ledge, clear of the boss.
  const deck = THUNDER_DECK
  assert.ok(deck.left > THUNDER_GATE && deck.top + deck.size <= 20)
  assert.ok((deck.left + deck.size) * TILE < bosses[0]!.col * TILE - 18)
  assert.ok(solid(THUNDER_GATE + 8, 16), 'the ledge on the deck')
}

/** A run of the authored course from a relocated spawn (fixtures only). */
function fixture(col: number, row = 20): PlumberRun {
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
  return run
}

/**
 * Weightless steering: hold a direction toward the speed she should have and
 * fire the X jets; A brakes. `dive` drops straight onto the target.
 */
function jetToward(run: PlumberRun, x: number, y: number, dive = false) {
  const input = emptyInput()
  const hero = run.hero
  const dx = x - hero.x
  const dy = y - (hero.y + HERO_TALL / 2)
  const dist = Math.hypot(dx, dy) || 1
  const want = dive ? 3 : Math.min(2.6, dist / 24)
  const ex = (dx / dist) * want - hero.vx
  const ey = (dy / dist) * want - hero.vy
  const speed = Math.hypot(hero.vx, hero.vy)
  if (
    !dive &&
    (speed > want + 0.6 || (hero.vx * dx + hero.vy * dy < 0 && speed > 0.4))
  )
    input.held.a = true
  const error = Math.hypot(ex, ey)
  if (error > 0.9) {
    input.held.right = ex > 0.38 * error
    input.held.left = ex < -0.38 * error
    input.held.down = ey > 0.38 * error
    input.held.up = ey < -0.38 * error
    input.held.x = true
    input.pressed.x = true
  }
  return input
}

/** Inside the eye: hover over the Admiral, drop on him while he recovers. */
function eyeInput(run: PlumberRun): Input {
  const boss = run.boss!
  const top = boss.y - 66
  const dive =
    boss.state === 'recover' &&
    Math.abs(run.hero.x - boss.x) < 14 &&
    run.hero.y + HERO_TALL < top
  return jetToward(run, boss.x, dive ? boss.y : top - 34 - HERO_TALL / 2, dive)
}

/** The pilot's own frames, and eye steering once the fight is weightless. */
const fightInput = (run: PlumberRun): Input =>
  run.weightless && run.locked ? eyeInput(run) : pilotOf(run).pilotInput()

// 1. The Test: Admiral Gust. A local arena fixture (spawn moved to the gate,
// nothing else changed) that ordinary input fights through all three phases.
{
  const run = fixture(THUNDER_GATE - 2)
  assert.equal(run.autopilot, false)
  const deck = THUNDER_DECK
  const grid = () => (run as unknown as { solid: Uint8Array }).solid
  const deckCells = () => {
    const cells: number[] = []
    for (let j = 0; j < deck.size; j++)
      for (let i = 0; i < deck.size; i++)
        cells.push(grid()[(deck.top + j) * run.stage.cols + deck.left + i]!)
    return cells
  }
  const before = deckCells()
  let tellCreaks = -1
  const creaksPerGale: number[] = []
  let previous = run.boss!.state
  let turned = false
  let turnTicks = 0
  let eyeSeen = false
  let floated = false
  for (let i = 0; i < 60 * 240 && run.mode === 'play'; i++) {
    const boss = run.boss!
    const hp = boss.hp
    run.update(fightInput(run))
    if (!run.locked) continue
    if (boss.state === 'tell' && previous !== 'tell')
      tellCreaks = run.galeCreaks
    if (boss.state === 'burst' && previous !== 'burst' && tellCreaks >= 0)
      creaksPerGale.push(run.galeCreaks - tellCreaks)
    previous = boss.state
    if (run.greenhouseTurn?.spin === deck) turnTicks++
    if (hp === 3 && boss.hp === 2) {
      turned = true
      assert.equal(run.stationTurns, 1, 'phase two turns the station deck')
      assert.equal(run.greenhouseTurn?.ticks, GREENHOUSE_TURN_TICKS - 0)
      // The deck's tiles turned a quarter turn clockwise, as collision.
      const after = deckCells()
      for (let j = 0; j < deck.size; j++)
        for (let i = 0; i < deck.size; i++)
          assert.equal(
            after[i * deck.size + (deck.size - 1 - j)],
            before[j * deck.size + i],
            `deck cell ${i},${j} turned`,
          )
      assert.notDeepEqual(after, before, 'the deck really changed')
    }
    if (hp === 2 && boss.hp === 1) {
      eyeSeen = true
      assert.ok(run.weightless, 'phase three is fought inside the eye')
      // No gravity: her stomp bounce carries on upward with no input.
      const vy = run.hero.vy
      assert.ok(vy < -6)
      for (let k = 0; k < 10; k++) run.update(emptyInput())
      assert.ok(
        Math.abs(run.hero.vy - vy * 0.998 ** 10) < 0.05,
        `weightless: no gravity in the eye (${vy} -> ${run.hero.vy})`,
      )
      assert.ok(run.airPressure > 80, 'her air is topped up for the eye')
      floated = true
    }
    if (boss.state === 'defeat') break
  }
  assert.ok(turned && eyeSeen && floated)
  assert.equal(turnTicks, GREENHOUSE_TURN_TICKS, 'the turn plays out on screen')
  assert.ok(creaksPerGale.length >= 3, 'gales in every phase')
  assert.ok(
    creaksPerGale.every((creaks) => creaks === 3),
    `his sails creak three times before every gale (${creaksPerGale})`,
  )
  assert.equal(run.boss!.state, 'defeat')
  assert.equal(run.boss!.hp, 0)
  assert.equal(run.deaths, 0)
  for (let i = 0; i < 400 && modeOf(run) === 'play'; i++) frame(run)
  assert.equal(modeOf(run), 'clear', 'the Admiral falls and the castle clears')
  console.log(
    `Admiral Gust (Test): creaks ${creaksPerGale.join('/')}, deck turned, eye fought weightless`,
  )
}

// A plain jump under the Pearl tops out far below it.
{
  const run = fixture(THUNDER_EYE.pearl.col)
  let highest = run.hero.y
  for (let i = 0; i < 70; i++) {
    frame(run, ['a'], i === 0 ? ['a'] : [])
    highest = Math.min(highest, run.hero.y)
  }
  assert.ok(highest < 18 * TILE, 'she jumped')
  assert.ok(
    highest - THUNDER_EYE.pearl.row * TILE > 6 * TILE,
    'no jump reaches the Pearl',
  )
  assert.equal(run.pearls.has(def.code), false)
}

// 2. Eye of the Storm, local fixture at the storm gauge: the calm makes her
// weightless and floats the eye's foes; drifting out of the eye ends it.
{
  const run = fixture(THUNDER_EYE.tap.col)
  const floaters = run.foes.filter(
    (foe) =>
      foe.homeX >= THUNDER_EYE.from * TILE &&
      foe.homeX < (THUNDER_EYE.to + 1) * TILE,
  )
  assert.equal(floaters.length, THUNDER_EYE.floaters.length)
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive && run.eyeCalm && run.weightless)
  const y0 = run.hero.y
  for (let i = 0; i < 60; i++) frame(run)
  assert.ok(Math.abs(run.hero.y - y0) < 1, 'she hangs in the calm')
  for (const foe of floaters)
    assert.ok(foe.homeY - foe.y > 2 * TILE, `${foe.kind} floats in the eye`)
  for (let i = 0; i < 600 && run.eyeCalm; i++)
    run.update(jetToward(run, (THUNDER_EYE.to + 4) * TILE, run.hero.y + 10))
  assert.equal(run.wildwaterActive, false, 'leaving the eye ends the calm')
  assert.equal(run.weightless, false)
  for (let i = 0; i < 120; i++) frame(run)
  assert.ok(run.ground, 'gravity returns')
  assert.equal(run.deaths, 0)
  console.log('Eye of the Storm: weightless calm, floating foes, eye passes')
}

/** Start a campaign run on map node 5-castle and press A to play it. */
function fromMap(): PlumberRun {
  const index = CAMPAIGN.findIndex((course) => course.code === def.code)
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: index,
        node: '5-castle',
        score: 0,
        lives: 3,
        tokens: 0,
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
  assert.equal(run.stage.code, '5-4', 'node 5-castle plays Thunder Station')
  return run
}

const houseFlag = (run: PlumberRun) =>
  run.checkpoints.find(
    (flag) => flag.x === (THUNDER_HOUSE.checkpoint + 0.5) * TILE,
  )!

// 3. Connected first clear: A on node 5-castle, the predictive pilot plays
// the approach, both galleries and the signal house, and fights the Admiral
// (eye steering in phase three) to the clear. Nothing is relocated.
{
  const full = fromMap()
  let ticks = 0
  let jump = 0
  let houseTicks = -1
  let gateTicks = -1
  while (modeOf(full) === 'play' && ticks < 60 * 400) {
    const x = full.hero.x
    full.update(fightInput(full))
    jump = Math.max(jump, Math.abs(full.hero.x - x))
    if (modeOf(full) === 'play') ticks++
    if (houseTicks < 0 && houseFlag(full).reached) houseTicks = ticks
    if (gateTicks < 0 && full.locked) gateTicks = ticks
  }
  assert.equal(full.mode, 'clear')
  assert.ok(full.cleared.includes('5-4'), 'Thunder Station cleared')
  assert.equal(full.boss?.hp, 0, 'Admiral Gust is beaten')
  assert.equal(full.stationTurns, 1)
  assert.equal(full.deaths, 0, 'the connected castle clears without a death')
  assert.ok(jump < 2 * TILE, `no teleport (largest step ${jump} px)`)
  assert.ok(
    ticks >= 60 * 180 && ticks <= 60 * 360,
    `the castle plays in its 6-minute band, 180-360 s (${ticks} ticks)`,
  )
  assert.ok(
    houseTicks > ticks * 0.35 && houseTicks < ticks * 0.65,
    `the signal house is the mid point (${houseTicks} of ${ticks} ticks)`,
  )
  console.log(
    `Thunder Station connected castle: ${(ticks / 60).toFixed(2)} s, ${full.deaths} deaths, ${stage.cols} columns, signal house at ${(houseTicks / 60).toFixed(2)} s, gate at ${(gateTicks / 60).toFixed(2)} s`,
  )
  // The listed exit: the castle clear opens the road to World 6.
  for (let i = 0; i < 1200 && modeOf(full) !== 'map'; i++) frame(full)
  assert.equal(modeOf(full), 'map', 'back on the map')
  assert.ok(full.done.has('5-castle'), 'node 5-castle is cleared')
  assert.ok(
    nodeReachable('w6-start', {
      done: [...full.done],
      secrets: [...full.secrets],
    }),
    'the castle clear opens the warp to World 6',
  )
}

// 4. Secrets, respawn and return, in one run from the map with ordinary
// input: the pilot reaches the signal house; she climbs to its roof and up
// the storm mast to the Gear, drops to the storm gauge and floats through
// Eye of the Storm to the Pearl; a fall in the upper galleries respawns her
// at the signal house; then she plays on through the Admiral to the map.
{
  const run = fromMap()
  let jump = 0
  const go = (held: ArcadeButton[] = [], pressed: ArcadeButton[] = []) => {
    const x = run.hero.x
    const playing = modeOf(run) === 'play'
    frame(run, held, pressed)
    if (playing && modeOf(run) === 'play')
      jump = Math.max(jump, Math.abs(run.hero.x - x))
  }
  const pilot = pilotOf(run)
  for (let i = 0; i < 60 * 200 && !houseFlag(run).reached; i++) {
    const x = run.hero.x
    run.update(pilot.pilotInput())
    jump = Math.max(jump, Math.abs(run.hero.x - x))
  }
  assert.ok(houseFlag(run).reached, 'the signal house checkpoint goes live')
  assert.equal(run.deaths, 0)
  // Out the west door, up the step and onto the roof.
  walkTo(run, THUNDER_HOUSE.step.from + 1.5)
  assert.ok(
    jumpTo(run, THUNDER_HOUSE.step.from + 1.5, THUNDER_HOUSE.step.row),
    'onto the step by the west door',
  )
  assert.ok(
    jumpTo(run, THUNDER_HOUSE.roof.from + 2.5, THUNDER_HOUSE.roof.row),
    'up onto the signal house roof',
  )
  walkTo(run, THUNDER_HOUSE.mast.col + 0.5)
  assert.equal(feetRow(run), THUNDER_HOUSE.roof.row)
  for (let i = 0; i < 400 && !run.gear?.taken; i++) go(['up'])
  assert.ok(run.gear?.taken, 'the Gear at the top of the storm mast')
  assert.ok(run.gears.has(def.code))
  for (let i = 0; i < 400 && !run.ground; i++) go(['down'])
  walkTo(run, THUNDER_HOUSE.roof.to + 2)
  for (let i = 0; i < 120 && !run.ground; i++) go()
  assert.equal(feetRow(run), 21, 'back down in the yard')
  // Eye of the Storm: the storm gauge, then float up to the Pearl.
  walkTo(run, THUNDER_EYE.tap.col + 0.5)
  go([], ['x'])
  assert.ok(run.eyeCalm && run.weightless, 'the calm takes her weight')
  const pearl = {
    x: (THUNDER_EYE.pearl.col + 0.5) * TILE,
    y: THUNDER_EYE.pearl.row * TILE - 10,
  }
  for (let i = 0; i < 1800 && !run.pearls.has(def.code); i++) {
    const x = run.hero.x
    run.update(jetToward(run, pearl.x, pearl.y))
    jump = Math.max(jump, Math.abs(run.hero.x - x))
  }
  assert.ok(run.pearls.has(def.code), 'the Pearl, reached floating')
  assert.equal(run.wildwaterActive, false, 'the Pearl ends the calm')
  for (let i = 0; i < 240 && !run.ground; i++) go()
  assert.equal(feetRow(run), 21)
  assert.equal(run.deaths, 0)
  // A fall into the first upper gallery's drop: back to the signal house.
  for (let i = 0; i < 1200 && run.mode === 'play'; i++) {
    const blocked = run.ground && Math.abs(run.hero.vx) < 0.1 && i % 8 === 0
    go(['right'], blocked ? ['a'] : [])
  }
  assert.equal(modeOf(run), 'dying', 'the gallery drop is a real fall')
  for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) go()
  assert.equal(run.deaths, 1)
  assert.ok(
    Math.abs(run.hero.x - (THUNDER_HOUSE.checkpoint + 0.5) * TILE) < TILE,
    'she respawns at the signal house',
  )
  assert.ok(run.gears.has(def.code) && run.pearls.has(def.code))
  for (let i = 0; i < 60 * 300 && modeOf(run) === 'play'; i++) {
    const x = run.hero.x
    run.update(fightInput(run))
    if (modeOf(run) === 'play') jump = Math.max(jump, Math.abs(run.hero.x - x))
  }
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.deaths, 1)
  assert.ok(jump < 2 * TILE, `no teleport (largest step ${jump} px)`)
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map', 'back on the map')
  assert.ok(run.done.has('5-castle'))
  assert.ok(run.gears.has(def.code) && run.pearls.has(def.code))
  console.log('Thunder Station: mast Gear, Eye of the Storm Pearl, respawn')
}

console.log('Save the Plumber Thunder Station: ok')
