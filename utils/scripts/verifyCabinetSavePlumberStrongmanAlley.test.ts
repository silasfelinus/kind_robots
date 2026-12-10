// Save the Plumber Gen-2 4-2 Strongman Alley (conductor save-the-plumber
// t-049), first slice: the new fairground course at map node 4-2 introduces
// Ballast Boots. Belts cannot push her while she wears them, a boots slam
// breaks the strongman stage's cracked boards into the under-stage basement,
// a one-way hatch lets her climb back out, the weigh-in tent holds the mid
// checkpoint, and the Golden Gear tops the tallest high-striker, reachable
// only after Springstep banks the boots in the reserve. Seesaws (second
// slice): a boots landing on a plank's raised end flips it, and the golem
// catapult Test tosses a gasket golem that comes back down as the
// counterweight and launches her to the prize ledge. Big Top Gravity (the
// Wildwater): the tap triples her gravity so every hop is tiny, and the boots
// smash the crate wall and Pearl cage she walks into. Every beat is driven
// by real held inputs through run.update(); the map entry is a real A press.
import assert from 'node:assert/strict'
import { PlumberRun } from '../arcade/games/savePlumberPreview'
import {
  CAMPAIGN,
  GEAR_COURSE_CODES,
  SOLID_BELT_LEFT,
  SOLID_CRATE,
  SOLID_LEDGE,
  STRONGMAN_ALLEY,
  STRONGMAN_BELTS,
  STRONGMAN_BIG_TOP,
  STRONGMAN_BOOTS,
  STRONGMAN_FINALE,
  STRONGMAN_NODE_ID,
  STRONGMAN_PRACTICE_STRIKER,
  STRONGMAN_SEESAW,
  STRONGMAN_SIDESHOW,
  STRONGMAN_SIDESHOW_ACT_WIDTH,
  STRONGMAN_SIDESHOW_END,
  STRONGMAN_SIDESHOW_START,
  STRONGMAN_STAGE,
  STRONGMAN_STRIKER,
  STRONGMAN_TENT,
  TILE,
  WILDWATER_COURSE_CODES,
  optionalCourse,
  optionalCourseAtNode,
  parseStage,
  type StageDef,
} from '../arcade/games/savePlumberLevels'
import { nodeBuilt, stageNode } from '../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import { emptyInput } from '../arcade/types'
import {
  feetRow,
  frame,
  heroCol,
  jumpTo,
  pilotUntil,
  walkTo,
} from './savePlumberCanopiesRoute'

// Read through modeOf so earlier mode checks do not narrow run.mode.
const modeOf = (run: PlumberRun): string => run.mode
const def = STRONGMAN_ALLEY
const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}

// Wiring: node 4-2 plays the new course; the Gen-1 code 4-2 stays Cottongear.
assert.equal(optionalCourseAtNode(STRONGMAN_NODE_ID), def)
assert.equal(optionalCourse('4-2'), undefined)
assert.equal(optionalCourse(def.code), def)
assert.equal(stageNode(def.code)?.id, STRONGMAN_NODE_ID)
assert.equal(stageNode('4-2')?.id, '4-3')
assert.ok(nodeBuilt(stageNode(def.code)))
assert.ok(GEAR_COURSE_CODES.includes(def.code))

// Layout: boots first, belts, cracked boards over a basement, tent, striker.
const stage = parseStage(def)
const at = (col: number, row: number) => stage.solid[row * stage.cols + col]
const count = (kind: string) =>
  stage.spawns.filter((spawn) => spawn.kind === kind).length
assert.equal(count('goal'), 1)
assert.equal(count('gear'), 1)
assert.equal(count('checkpoint'), 3)
assert.equal(
  count('power-ballast'),
  7,
  'boots at the midway, the Big Top, past the tent, before the seesaw, the Barker, the Funhouse and the Calliope Belts',
)
assert.equal(def.seesaws?.length, 1)
{
  const seesaw = STRONGMAN_SEESAW
  const high = seesaw.row - seesaw.lift
  for (let col = seesaw.pivot - seesaw.arm; col < seesaw.pivot; col++)
    assert.equal(at(col, high), SOLID_LEDGE, 'the west end starts raised')
  for (let col = seesaw.pivot + 1; col <= seesaw.pivot + seesaw.arm; col++)
    assert.equal(at(col, seesaw.row), SOLID_LEDGE, 'the east end starts down')
  assert.ok(
    stage.spawns.some(
      (spawn) => spawn.kind === 'gasket-golem' && spawn.col === seesaw.golem,
    ),
    'a golem rests on the low end',
  )
}
assert.equal(def.strikers?.length, 2)
for (
  let col = STRONGMAN_STRIKER.high.from;
  col <= STRONGMAN_STRIKER.high.to;
  col++
)
  assert.equal(
    at(col, STRONGMAN_STRIKER.high.row),
    0,
    'high ledge waits for the bell',
  )
assert.ok(
  STRONGMAN_STRIKER.pad.to < STRONGMAN_STRIKER.springstep,
  'the striker pad comes before the Thermos',
)
assert.equal(count('power-springstep'), 1)
assert.ok(count('gasket-golem') >= 4)
const boots = stage.spawns.find(
  (spawn) =>
    spawn.kind === 'power-ballast' && spawn.col === STRONGMAN_BOOTS.col,
)!
assert.ok(
  boots.col < STRONGMAN_BELTS[0].from,
  'the boots come before the first belt',
)
for (const col of STRONGMAN_STAGE.cracked)
  assert.equal(at(col, STRONGMAN_STAGE.deck), SOLID_CRATE, 'cracked board')
for (const col of STRONGMAN_STAGE.hatch)
  assert.equal(at(col, STRONGMAN_STAGE.deck), SOLID_LEDGE, 'one-way hatch')
assert.equal(at(130, 18), 0, 'the basement is hollow')
assert.equal(
  stage.spawns.find((spawn) => spawn.kind === 'checkpoint')!.col,
  STRONGMAN_TENT.checkpoint,
)

function freshRun(level: StageDef = def) {
  const run = new PlumberRun(options, { customLevel: level })
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  return run
}
function without(glyph: string): StageDef {
  return { ...def, rows: def.rows.map((line) => line.replaceAll(glyph, '.')) }
}
function holdStill(run: PlumberRun, frames: number) {
  for (let i = 0; i < frames && run.mode === 'play'; i++) frame(run)
}

function hop(run: PlumberRun) {
  frame(run, ['a'], ['a'])
  for (let i = 0; i < 80 && run.mode === 'play' && !(i > 2 && run.ground); i++)
    frame(run, ['a'])
  for (let i = 0; i < 4; i++) frame(run)
}

// 1. The boots: walking the first stall picks them up, and a boots landing on
//    the practice striker's pad rings its bell.
const booted = freshRun()
walkTo(booted, STRONGMAN_BOOTS.col + 3)
assert.equal(booted.power, 'ballast', 'Ballast Boots picked up on foot')
{
  const practice = STRONGMAN_PRACTICE_STRIKER
  walkTo(booted, practice.pad.from + 1.5)
  assert.equal(booted.strikers[0]!.rang, 0, 'walking onto the pad is silent')
  const score = booted.score
  hop(booted)
  assert.ok(booted.strikers[0]!.rang > 0, 'a boots landing rings the bell')
  assert.ok(booted.score >= score + 300)
  const rang = booted.strikers[0]!.rang
  hop(booted)
  assert.equal(booted.strikers[0]!.rang, rang, 'a bell rings once')

  const bare = freshRun(without('5'))
  walkTo(bare, practice.pad.from + 1.5)
  hop(bare)
  assert.equal(bare.strikers[0]!.rang, 0, 'without the boots she is too light')
}

// 2. Belts cannot push her in the boots; without them the belt carries her.
{
  const beltCol = STRONGMAN_BELTS[0].from + 10
  assert.equal(at(beltCol, 21), SOLID_BELT_LEFT)
  walkTo(booted, beltCol)
  const x = booted.hero.x
  holdStill(booted, 90)
  assert.ok(Math.abs(booted.hero.x - x) < 1, 'the boots plant her on a belt')

  const bare = freshRun(without('5'))
  walkTo(bare, beltCol)
  assert.equal(bare.power, null)
  const start = bare.hero.x
  holdStill(bare, 90)
  assert.ok(
    start - bare.hero.x > 3 * TILE,
    'a bare heroine rides the belt west',
  )
}

// 3. The strongman stage: a slam breaks the cracked boards into the basement.
{
  const run = freshRun()
  pilotUntil(run, () => heroCol(run) >= STRONGMAN_STAGE.left + 4)
  walkTo(run, STRONGMAN_STAGE.cracked[1] + 0.5)
  assert.equal(feetRow(run), STRONGMAN_STAGE.deck, 'on the deck')
  assert.equal(run.power, 'ballast')
  // Walking over the cracked boards does nothing.
  assert.equal(
    run.solidAt(STRONGMAN_STAGE.cracked[1], STRONGMAN_STAGE.deck),
    SOLID_CRATE,
  )
  frame(run, ['a'], ['a'])
  for (let i = 0; i < 80 && !(i > 2 && run.ground); i++)
    frame(run, run.hero.vy > 0 ? ['down'] : ['a'])
  for (let i = 0; i < 60 && run.mode === 'play'; i++) frame(run)
  assert.equal(
    run.solidAt(STRONGMAN_STAGE.cracked[1], STRONGMAN_STAGE.deck),
    0,
    'the slam breaks the cracked board',
  )
  assert.equal(feetRow(run), 21, 'she drops into the basement')
  const tokens = run.tokens
  walkTo(run, STRONGMAN_STAGE.stairs[0].from - 1)
  assert.ok(run.tokens > tokens, 'basement tokens collected on foot')
  for (const stair of STRONGMAN_STAGE.stairs)
    assert.ok(jumpTo(run, stair.from + 1, stair.top), 'basement stair')
  assert.ok(
    jumpTo(run, STRONGMAN_STAGE.stairs[1].from + 1, STRONGMAN_STAGE.deck),
    'up through the hatch onto the deck',
  )
  assert.equal(run.mode, 'play')
}

// 4. The tallest high-striker: Springstep banks the boots and reaches the Gear.
function climbStriker(level: StageDef, ring = true) {
  const run = freshRun(level)
  const striker = STRONGMAN_STRIKER
  pilotUntil(run, () => heroCol(run) >= striker.pad.from - 8)
  walkTo(run, striker.pad.from + 1.5)
  if (ring) hop(run)
  const bell = run.strikers[1]!
  assert.equal(bell.rang > 0, ring && run.power === 'ballast')
  for (let col = striker.high.from; col <= striker.high.to; col++)
    assert.equal(
      run.solidAt(col, striker.high.row) === SOLID_LEDGE,
      bell.rang > 0,
      'the bell raises the high ledge',
    )
  walkTo(run, striker.springstep + 0.5)
  const low = jumpTo(run, striker.low.from + 1.5, striker.low.row)
  const high = low && jumpTo(run, striker.high.from + 1.5, striker.high.row)
  const topped = high && jumpTo(run, striker.mast.cols[0] + 1, striker.mast.top)
  return { run, low, high, topped }
}
{
  const { run, low, high, topped } = climbStriker(def)
  assert.equal(run.reserve, 'ballast', 'the boots wait in the reserve')
  assert.equal(run.power, 'springstep', 'Springstep poured from the Thermos')
  assert.ok(low && high, 'striker ledges')
  assert.ok(topped, 'Springstep clears the striker mast')
  for (let i = 0; i < 10; i++) frame(run)
  assert.ok(run.gears.has(def.code), 'the Golden Gear tops the striker')
}
{
  const { run, low, topped } = climbStriker(without('1'))
  assert.equal(run.power, 'ballast')
  assert.ok(low, 'the boots still climb the low ledge')
  assert.ok(!topped, 'the boots alone cannot reach the striker bell')
  assert.ok(!run.gears.has(def.code))
}
{
  const { run, high, topped } = climbStriker(def, false)
  assert.equal(run.power, 'springstep')
  assert.ok(!high && !topped, 'an unrung striker keeps the high ledge down')
  assert.ok(!run.gears.has(def.code))
}

// 5. The golem catapult: a boots landing on the raised west end tosses the
//    golem, which lands on the raised east end and launches her to the prize.
function catapult(level: StageDef) {
  const run = freshRun(level)
  const seesaw = STRONGMAN_SEESAW
  pilotUntil(run, () => heroCol(run) >= STRONGMAN_STRIKER.springstep + 2)
  walkTo(run, seesaw.boots + 2)
  assert.ok(
    jumpTo(run, seesaw.block.from + 1, seesaw.block.top),
    'onto the hopping block',
  )
  const plank = run.seesaws[0]!
  // A boots landing flips the plank under her before jumpTo settles.
  const landed =
    jumpTo(run, seesaw.pivot - 1.5, seesaw.row - seesaw.lift) ||
    (plank.flips > 0 && heroCol(run) < seesaw.pivot)
  const flipsAfterLanding = plank.flips
  let peak = feetRow(run)
  for (let i = 0; i < 160 && run.mode === 'play'; i++) {
    frame(run)
    peak = Math.min(peak, feetRow(run))
  }
  return { run, plank, landed, flipsAfterLanding, peak }
}
{
  const { run, plank, landed, flipsAfterLanding, peak } = catapult(def)
  assert.ok(landed, 'a boots hop lands on the raised west end')
  assert.equal(flipsAfterLanding, 1, 'the boots landing flips the plank')
  assert.equal(plank.flips, 2, 'the tossed golem lands and flips it back')
  assert.equal(plank.down, 'right', 'the golem holds the east end down')
  assert.equal(run.seesawLaunches, 1, 'the golem launched her')
  assert.ok(run.ground, 'she lands after the launch')
  assert.equal(
    feetRow(run),
    STRONGMAN_SEESAW.prize.row,
    'the launch reaches the prize ledge',
  )
  assert.ok(peak < STRONGMAN_SEESAW.prize.row)
  const golem = (
    run as unknown as { foes: { kind: string; x: number; fade: number }[] }
  ).foes.find(
    (foe) =>
      foe.kind === 'gasket-golem' &&
      Math.abs(foe.x / TILE - STRONGMAN_SEESAW.golem) < 3,
  )
  assert.ok(golem && !golem.fade, 'the counterweight golem is still in play')
}
{
  // Without the seesaw's boots stall she still wears Springstep: too light.
  const level: StageDef = {
    ...def,
    rows: def.rows.map((line, row) =>
      row === 20
        ? line.slice(0, STRONGMAN_SEESAW.boots) +
          '.' +
          line.slice(STRONGMAN_SEESAW.boots + 1)
        : line,
    ),
  }
  const { run, plank, landed } = catapult(level)
  assert.notEqual(run.power, 'ballast')
  assert.ok(landed, 'she can stand on the raised end')
  assert.equal(plank.flips, 0, 'a light landing leaves the plank alone')
  assert.equal(run.seesawLaunches, 0)
}

// 6. Big Top Gravity: only a booted heroine turns the tap; tripled gravity
//    keeps every hop under two tiles, the boots smash the crate wall and the
//    Pearl cage side-on, and the Pearl restores ordinary gravity.
{
  const bigTop = STRONGMAN_BIG_TOP
  assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
  assert.equal(def.wildwater?.name, 'Big Top Gravity')
  assert.equal(def.wildwater?.bigTop, true)
  assert.equal(def.wildwater?.pearl.col, bigTop.pearl.col)
  for (let row = bigTop.wall.top; row <= 20; row++)
    assert.equal(at(bigTop.wall.col, row), SOLID_CRATE, 'crate wall')
  for (let col = bigTop.cage.from; col <= bigTop.cage.to; col++)
    assert.equal(at(col, bigTop.cage.top), SOLID_CRATE, 'cage lid')
  for (let row = bigTop.cage.top; row <= 20; row++) {
    assert.equal(at(bigTop.cage.from, row), SOLID_CRATE, 'cage west wall')
    assert.equal(at(bigTop.cage.to, row), SOLID_CRATE, 'cage east wall')
  }
  assert.ok(
    bigTop.cage.from < bigTop.pearl.col && bigTop.pearl.col < bigTop.cage.to,
    'the Pearl waits inside the cage',
  )
  assert.ok(
    STRONGMAN_STAGE.right < bigTop.boots &&
      bigTop.cage.to < STRONGMAN_TENT.from,
    'the Big Top sits between the stage and the weigh-in tent',
  )

  const rise = (run: PlumberRun) => {
    const start = feetRow(run)
    let peak = start
    frame(run, ['a'], ['a'])
    for (
      let i = 0;
      i < 80 && run.mode === 'play' && !(i > 2 && run.ground);
      i++
    ) {
      frame(run, ['a'])
      peak = Math.min(peak, feetRow(run))
    }
    for (let i = 0; i < 6; i++) frame(run)
    return start - peak
  }
  const toTap = (level: StageDef) => {
    const run = freshRun(level)
    pilotUntil(run, () => heroCol(run) >= STRONGMAN_STAGE.right + 2)
    walkTo(run, bigTop.tap.col + 0.5)
    assert.equal(feetRow(run), 21, 'on the floor by the tap')
    return run
  }

  // Without the boots the tap only warns.
  const bare = toTap(without('5'))
  assert.notEqual(bare.power, 'ballast')
  frame(bare, [], ['x'])
  assert.equal(bare.wildwaterActive, false, 'a light heroine cannot turn it')

  const run = toTap(def)
  assert.equal(run.power, 'ballast', 'fresh boots before the tap')
  const plainRise = rise(run)
  assert.ok(plainRise >= 3, `an ordinary boots hop rises ${plainRise} rows`)
  // Under ordinary gravity walking into the wall smashes nothing.
  walkTo(run, bigTop.wall.col - 0.5)
  assert.equal(run.solidAt(bigTop.wall.col, 20), SOLID_CRATE)
  walkTo(run, bigTop.tap.col + 0.5)
  frame(run, [], ['x'])
  assert.equal(run.wildwaterActive, true, 'the boots turn the Big Top tap')
  const bigRise = rise(run)
  assert.ok(
    bigRise < 21 - bigTop.wall.top && bigRise < plainRise,
    `a Big Top hop rises only ${bigRise} row(s), below the crate wall`,
  )

  const score = run.score
  walkTo(run, bigTop.wall.col + 1.5)
  assert.ok(heroCol(run) > bigTop.wall.col + 1, 'through the crate wall')
  assert.equal(run.solidAt(bigTop.wall.col, 20), 0, 'the boots smash it')
  assert.ok(run.bigTopSmashes >= 1)
  assert.ok(run.score > score, 'smashed crates score')
  walkTo(run, bigTop.pearl.col + 0.5)
  assert.equal(run.solidAt(bigTop.cage.from, 20), 0, 'the cage wall smashed')
  for (let i = 0; i < 10; i++) frame(run)
  assert.ok(run.pearls.has(def.code), 'the Pearl taken from the cage')
  assert.equal(run.wildwaterActive, false, 'the Pearl ends the Big Top')
  assert.equal(
    run.solidAt(bigTop.cage.from + 1, bigTop.cage.top),
    SOLID_CRATE,
    'the cage lid still stands over her',
  )
  // Ordinary gravity returns: she leaves back through the breach and hops
  // up onto the cage lid, four rows above the floor.
  walkTo(run, bigTop.cage.from - 0.7)
  assert.ok(
    jumpTo(run, bigTop.cage.from + 1, bigTop.cage.top),
    'an ordinary hop clears the cage lid again',
  )
  assert.equal(run.mode, 'play')
}

// 8. The fairground finale: Ring-Toss pits are open to the void under the
//    stall roofs, the Barker Belts run both ways, the Funhouse slam drops a
//    booted heroine into the mirror hall and its hatch lets her back up, and
//    the Funhouse checkpoint is the second one she touches.
{
  const finale = STRONGMAN_FINALE
  assert.ok(finale.start > STRONGMAN_SEESAW.pivot + STRONGMAN_SEESAW.arm)
  assert.equal(stage.cols, finale.cols)
  for (const pit of finale.ringToss.pits)
    for (let col = pit.from; col <= pit.to; col++)
      for (let row = 21; row < 24; row++)
        assert.equal(at(col, row), 0, 'a sawdust pit is open')
  for (const stall of finale.ringToss.stalls)
    for (let col = stall.from; col <= stall.to; col++)
      assert.ok(at(col, stall.roof), 'a stall roof to hop')
  const dirs = finale.barker.belts.map((belt) => belt.dir)
  assert.ok(dirs.includes('<') && dirs.includes('>'), 'belts run both ways')
  const fun = finale.funhouse
  for (const col of fun.cracked)
    assert.equal(at(col, fun.deck), SOLID_CRATE, 'funhouse cracked board')
  for (const col of fun.hatch)
    assert.equal(at(col, fun.deck), SOLID_LEDGE, 'funhouse hatch')
  const checkpoints = stage.spawns.filter(
    (spawn) => spawn.kind === 'checkpoint',
  )
  assert.equal(checkpoints[1]!.col, fun.checkpoint, 'the second checkpoint')
  assert.ok(
    stage.spawns.some(
      (spawn) => spawn.kind === 'goal' && spawn.col === finale.gate.goal,
    ),
    'the goal stands past the Ferris Steps',
  )

  const run = freshRun()
  pilotUntil(run, () => heroCol(run) >= fun.left + 4)
  assert.equal(run.mode, 'play')
  assert.equal(run.deaths, 0, 'the pilot crosses Ring-Toss Row unhurt')
  assert.ok(
    Math.abs(run.checkpoint.x / TILE - fun.checkpoint) < 2,
    'the Funhouse checkpoint is live',
  )
  walkTo(run, fun.cracked[1] + 0.5)
  assert.equal(feetRow(run), fun.deck, 'on the funhouse deck')
  assert.equal(run.power, 'ballast', 'fresh boots before the funhouse')
  frame(run, ['a'], ['a'])
  for (let i = 0; i < 80 && !(i > 2 && run.ground); i++)
    frame(run, run.hero.vy > 0 ? ['down'] : ['a'])
  for (let i = 0; i < 60 && run.mode === 'play'; i++) frame(run)
  assert.equal(run.solidAt(fun.cracked[1], fun.deck), 0, 'boards broken')
  assert.equal(feetRow(run), 21, 'down in the mirror hall')
  const tokens = run.tokens
  walkTo(run, fun.stairs[0].from - 1)
  assert.ok(run.tokens > tokens, 'mirror hall tokens collected on foot')
  for (const stair of fun.stairs)
    assert.ok(jumpTo(run, stair.from + 1, stair.top), 'mirror hall stair')
  assert.ok(
    jumpTo(run, fun.stairs[1].from + 1, fun.deck),
    'up through the funhouse hatch',
  )
  pilotUntil(run, () => heroCol(run) >= finale.gate.goal - 2)
  assert.equal(run.deaths, 0, 'over the Ferris Steps to the gate')
}

// 9. The sideshow encore: five authored acts between the Ferris Steps and
//    the gate. Carousel steps climb and fall, the dunk tanks and the
//    trestle gaps open to the void, the trestles hold the third checkpoint,
//    the Calliope Belts run both ways under fresh boots, and the Coconut Shy
//    hops stall roofs over its pits. The pilot plays
//    the whole encore with real frames, without a death.
{
  const finale = STRONGMAN_FINALE
  const ferrisEnd = finale.ferris.steps[finale.ferris.steps.length - 1]!.to
  assert.ok(
    STRONGMAN_SIDESHOW_START > ferrisEnd,
    'the encore follows the wheel',
  )
  assert.ok(
    STRONGMAN_SIDESHOW_END < finale.gate.golems[0],
    'the encore ends before the gate',
  )
  assert.equal(
    new Set(STRONGMAN_SIDESHOW.map((act) => act.name)).size,
    STRONGMAN_SIDESHOW.length,
    'every encore act is distinct',
  )
  const base = (index: number) =>
    STRONGMAN_SIDESHOW_START + index * STRONGMAN_SIDESHOW_ACT_WIDTH
  STRONGMAN_SIDESHOW.forEach((act, index) => {
    if ('steps' in act) {
      const tops = act.steps.map((step) => step.top)
      assert.ok(Math.min(...tops) <= 15, 'the carousel climbs')
      for (const step of act.steps)
        assert.ok(at(base(index) + step.from, step.top), 'a carousel step')
    }
    if ('pits' in act)
      for (const pit of act.pits)
        for (let row = 21; row < 24; row++)
          assert.equal(at(base(index) + pit.from + 1, row), 0, 'a dunk tank')
    if ('pillars' in act) {
      const p = act.pillars
      const gap = base(index) + p.from + p.width
      for (let row = p.top; row < 24; row++)
        assert.equal(at(gap, row), 0, 'a trestle gap is open to the void')
      assert.ok(at(base(index) + p.from, p.top), 'a trestle pillar')
    }
    if ('belts' in act) {
      const dirs = act.belts.map((belt) => belt.dir)
      assert.ok(dirs.includes('<') && dirs.includes('>'), 'calliope belts')
    }
  })
  const checkpoints = stage.spawns.filter(
    (spawn) => spawn.kind === 'checkpoint',
  )
  const trestles = STRONGMAN_SIDESHOW.findIndex((act) => 'pillars' in act)
  const trestleAct = STRONGMAN_SIDESHOW[trestles]!
  assert.ok('checkpoint' in trestleAct)
  assert.equal(
    checkpoints[2]!.col,
    base(trestles) + trestleAct.checkpoint,
    'the third checkpoint stands at the trestles',
  )

  const run = freshRun()
  pilotUntil(run, () => heroCol(run) >= STRONGMAN_SIDESHOW_START)
  const deaths = run.deaths
  const tokens = run.tokens
  pilotUntil(
    run,
    () => heroCol(run) >= base(trestles) + trestleAct.checkpoint + 2,
  )
  assert.ok(
    Math.abs(
      run.checkpoint.x / TILE - (base(trestles) + trestleAct.checkpoint),
    ) < 2,
    'the trestle checkpoint is live',
  )
  pilotUntil(run, () => heroCol(run) >= STRONGMAN_SIDESHOW_END)
  assert.equal(run.mode, 'play')
  assert.equal(run.deaths, deaths, 'the pilot plays the encore unhurt')
  assert.ok(run.tokens > tokens, 'encore tokens collected')
}

// 7. Map entry and a full clear: A on node 4-2 opens the course; the
//    predictive pilot plays it through to the goal valve with real frames.
{
  const file = readPlumberFile({
    v: 3,
    active: 0,
    slots: [
      {
        heroine: 3,
        stage: CAMPAIGN.findIndex((course) => course.code === '4-2'),
        node: STRONGMAN_NODE_ID,
        score: 0,
        lives: 3,
        tokens: 0,
      },
    ],
  })
  const run = new PlumberRun({ ...options, resume: file })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let t = 0; t < 240 && modeOf(run) !== 'play'; t++) frame(run)
  }
  assert.equal(run.mode, 'play')
  assert.equal(run.stage.code, def.code, 'node 4-2 plays Strongman Alley')
  let ticks = 0
  const pilot = run as unknown as {
    pilotInput(): ReturnType<typeof emptyInput>
  }
  while (modeOf(run) === 'play' && ticks < 60 * 300) {
    run.update(pilot.pilotInput())
    ticks++
  }
  assert.ok(run.cleared.includes(def.code), 'Strongman Alley cleared')
  assert.equal(run.deaths, 0, 'the expert route clears without a death')
  assert.ok(
    ticks >= 60 * 115 && ticks <= 60 * 205,
    `the full course plays at medium expert pacing, 115-205 s (${ticks} ticks)`,
  )
  console.log(
    `Strongman Alley expert route: ${(ticks / 60).toFixed(2)} s, ${stage.cols} columns`,
  )
}

console.log('Save the Plumber Strongman Alley: all checks passed')
