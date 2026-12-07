// Save the Plumber, Apricot Slope's Test (conductor save-the-plumber t-039,
// GEN2-WORLDS.md 3-1 "Test: a spring-hare bounce chain up a cliff"). Played
// through the real update loop with real inputs: past the new hilltop
// checkpoint she drops into a pit, walks through the doorway into the hare
// shaft, stomps the floor hare up to the one-way ledge and the ledge hare up
// onto the cliff top. A Springstep jump falls short of each tier, the chain
// works with or without the power (shared moveset), a hare that chases her
// out of the doorway hops back in, and the autopilot's plain staircase exists
// only for the autopilot, which still clears the leg without a death.
import assert from 'node:assert/strict'
import {
  HERO_TALL,
  PlumberRun,
  createSavePlumberPreview,
  type PlumberPower,
} from '../arcade/games/savePlumberPreview'
import {
  APRICOT_HARE_CLIFF as CLIFF,
  CAMPAIGN,
  SOLID_LEDGE,
  TILE,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { emptyInput, type ArcadeButton } from '../arcade/types'

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
}
const apricotIndex = CAMPAIGN.findIndex((stage) => stage.code === '3-1')
const apricot = CAMPAIGN[apricotIndex]!
const FLOOR = CLIFF.shaft.floor * TILE
const LEDGE = CLIFF.ledge.row * TILE
const TOP = CLIFF.cliff.top * TILE
/** Past this a basin hare sits too near the doorway to walk around. */
const DOOR_EDGE = (CLIFF.wall.col - 1.6) * TILE

function startRun(power: PlumberPower | null) {
  const run = new PlumberRun(options, { customLevel: apricot })
  run.heroineSeed = 2
  for (let i = 0; i < 70; i++) run.update(emptyInput())
  assert.equal(run.mode, 'play')
  run.power = power
  return run
}
function frame(
  run: PlumberRun,
  held: ArcadeButton[] = [],
  pressed: ArcadeButton[] = [],
) {
  const input = emptyInput()
  for (const key of held) input.held[key] = true
  for (const key of pressed) input.pressed[key] = true
  run.update(input)
}
const feet = (run: PlumberRun) => run.hero.y + HERO_TALL
function place(run: PlumberRun, col: number, standRow: number) {
  run.hero.x = col * TILE + TILE / 2
  run.hero.y = (standRow + 1) * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 20; i++) frame(run)
  assert.ok(run.ground)
}
function shaftHares(run: PlumberRun) {
  return run.foes.filter(
    (foe) =>
      foe.kind === 'spring-hare' &&
      foe.x > CLIFF.step.to * TILE &&
      foe.x < CLIFF.cliff.from * TILE,
  )
}
/** Her highest feet (smallest y) over one full held jump straight up. */
function jumpPeakFeet(run: PlumberRun) {
  let peak = feet(run)
  frame(run, ['a'], ['a'])
  for (let i = 0; i < 120; i++) {
    frame(run, ['a'])
    peak = Math.min(peak, feet(run))
    if (run.ground && i > 4) break
  }
  return peak
}

// 0. Geometry: the doorway, shaft, ledge, cliff, checkpoint and both hares.
{
  const stage = parseStage(apricot)
  const hares = stage.spawns.filter((s) => s.kind === 'spring-hare')
  for (const hare of CLIFF.hares)
    assert.ok(
      hares.some((s) => s.col === hare.col && s.row === hare.row),
      `a spring hare waits at ${hare.col},${hare.row}`,
    )
  assert.ok(
    stage.spawns.some(
      (s) =>
        s.kind === 'checkpoint' &&
        s.col === CLIFF.checkpoint.col &&
        s.row === CLIFF.checkpoint.row,
    ),
    'a checkpoint stands before the Test',
  )
  const row = (r: number) => apricot.rows[r]!
  for (let r = 0; r < CLIFF.wall.doorTop; r++)
    assert.equal(row(r)[CLIFF.wall.col], '#', `shaft wall row ${r} is solid`)
  for (let r = CLIFF.wall.doorTop; r < CLIFF.shaft.floor; r++)
    assert.equal(row(r)[CLIFF.wall.col], '.', `doorway row ${r} is open`)
  for (let col = CLIFF.ledge.from; col <= CLIFF.ledge.to; col++)
    assert.equal(row(CLIFF.ledge.row)[col], '=', 'the ledge is one-way')
  for (let col = CLIFF.cliff.from; col <= CLIFF.cliff.to; col++) {
    assert.equal(row(CLIFF.cliff.top)[col], '#', 'the cliff top is solid')
    assert.notEqual(row(CLIFF.cliff.top - 1)[col], '#')
  }
  // Each tier is nine tiles.
  assert.equal(FLOOR - LEDGE, 9 * TILE)
  assert.equal(LEDGE - TOP, 9 * TILE)
}

// 1. The autopilot's staircase exists only for the autopilot.
{
  const run = startRun(null)
  const pilot = createSavePlumberPreview(options, {
    stage: apricotIndex,
    autopilot: true,
  })
  for (const ledge of CLIFF.pilotLedges)
    for (let col = ledge.from; col <= ledge.to; col++) {
      assert.equal(run.solidAt(col, ledge.row), 0, 'no pilot ledge in play')
      assert.equal(pilot.solidAt(col, ledge.row), SOLID_LEDGE)
    }
}

// 2. A Springstep jump falls short of each tier (hares cleared away).
{
  const run = startRun('springstep')
  for (const hare of shaftHares(run)) hare.state = 'gone'
  place(run, CLIFF.shaft.from + 2, CLIFF.shaft.floor - 1)
  assert.equal(feet(run), FLOOR)
  const fromFloor = jumpPeakFeet(run)
  assert.ok(
    fromFloor > LEDGE + 16,
    `Springstep from the floor peaks at ${fromFloor}, a tile short of ${LEDGE}`,
  )
  for (let i = 0; i < 60; i++) frame(run)
  assert.equal(feet(run), FLOOR, 'she lands back on the shaft floor')
  place(run, CLIFF.shaft.from + 2, CLIFF.ledge.row - 1)
  assert.equal(feet(run), LEDGE)
  const fromLedge = jumpPeakFeet(run)
  assert.ok(
    fromLedge > TOP + 16,
    `Springstep from the ledge peaks at ${fromLedge}, a tile short of ${TOP}`,
  )
}

/**
 * Real-input chain from the checkpoint: walk into the shaft, jump and steer
 * onto the hare of her tier, ride each bounce straight up through the ledge
 * and, from the second, steer onto the cliff top.
 */
function climbChain(run: PlumberRun) {
  place(run, CLIFF.checkpoint.col, CLIFF.checkpoint.row)
  const hares = shaftHares(run)
  assert.equal(hares.length, 2)
  let bounces = 0
  let sprung = false
  for (let t = 0; t < 3000; t++) {
    const hero = run.hero
    if (run.ground && feet(run) === TOP) break
    const tierFeet = feet(run) <= LEDGE ? LEDGE : FLOOR
    const hare = hares.find(
      (foe) => foe.state !== 'gone' && Math.abs(foe.y - tierFeet) < 72,
    )
    const held: ArcadeButton[] = []
    const pressed: ArcadeButton[] = []
    const inBasin = hero.x < CLIFF.shaft.from * TILE
    const entering = hero.x < (CLIFF.shaft.from + 0.6) * TILE
    const doorX = (CLIFF.shaft.from + 1) * TILE
    // A hare tucked against the doorway is jumped from its left; one behind
    // her is left behind (it follows her into the shaft).
    const blocking = hare && hare.x > hero.x - 4 && hare.x > DOOR_EDGE
    const gap = hare ? Math.abs(hare.x - hero.x) : Infinity
    // Jump just after her hare lands: it rests a full second, longer than
    // she is airborne, so she comes down on it.
    const rested = hare && hare.vy === 0 && hare.timer > 48
    if (run.ground && entering && !blocking) held.push('right')
    else if (run.ground) {
      // About to hop at her: step back so it lands short.
      const winding = hare && hare.vy === 0 && hare.timer < 24 && gap < 64
      if (rested && gap < 26) {
        pressed.push('a')
        held.push('a')
      } else if (rested && gap > 22)
        held.push(hare.x > hero.x ? 'right' : 'left')
      else if (winding && !inBasin)
        held.push(hare.x > hero.x ? 'left' : 'right')
    } else {
      held.push('a')
      let target: number
      if (sprung)
        target =
          feet(run) < LEDGE - 4
            ? (CLIFF.cliff.from + 2) * TILE
            : inBasin && blocking
              ? hare.x - 30
              : (CLIFF.shaft.from + 2) * TILE
      else if (inBasin && blocking) target = hare.x - 30
      else if (inBasin) target = doorX
      else target = hare?.x ?? hero.x
      if (Math.abs(target - hero.x) > 3)
        held.push(target > hero.x ? 'right' : 'left')
    }
    const before = hero.vy
    frame(run, held, pressed)
    if (run.hero.vy < -10.5 && before >= 0) {
      bounces++
      sprung = true
    }
    if (run.ground) sprung = false
  }
  return bounces
}

// 3. The chain: with Springstep and without it (the shared moveset).
for (const power of ['springstep', null] as const) {
  const run = startRun(power)
  const tokens = run.tokens
  const bounces = climbChain(run)
  assert.ok(run.ground, `${power ?? 'plain'}: she stands on the cliff`)
  assert.equal(feet(run), TOP, `${power ?? 'plain'}: hare chain tops the cliff`)
  assert.ok(bounces >= 2, `${power ?? 'plain'}: ${bounces} hare bounces`)
  assert.equal(run.deaths, 0)
  assert.equal(run.hearts, 3, `${power ?? 'plain'}: no hare hits her`)
  assert.ok(
    run.checkpoints.some(
      (c) =>
        c.reached && Math.abs(c.x - (CLIFF.checkpoint.col + 0.5) * TILE) < 9,
    ),
    'the Test checkpoint is reached',
  )
  // Over the cliff and down the far side, toward the goal.
  for (let i = 0; i < 400 && run.hero.x < 263 * TILE; i++) frame(run, ['right'])
  for (let i = 0; i < 60; i++) frame(run)
  assert.ok(run.hero.x >= 262 * TILE, 'she carries on past the cliff')
  assert.ok(run.ground)
  assert.ok(run.tokens >= tokens + 3, 'the cliff-top coins are collected')
  assert.equal(run.hearts, 3)
}

// 4. The hutch: however long she waits in the basin or on the step, both
// hares stay in the shaft, the floor hare on the floor and the ledge hare on
// the ledge; a hare elsewhere in the stage still roams.
{
  assert.deepEqual(apricot.hareHutch, {
    from: CLIFF.shaft.from,
    to: CLIFF.shaft.to,
  })
  const run = startRun(null)
  const hares = shaftHares(run)
  const left = CLIFF.shaft.from * TILE
  const right = (CLIFF.shaft.to + 1) * TILE
  for (const spot of [
    { col: CLIFF.pit.from, row: CLIFF.shaft.floor - 1 },
    { col: CLIFF.checkpoint.col, row: CLIFF.checkpoint.row },
  ]) {
    place(run, spot.col, spot.row)
    for (let i = 0; i < 600; i++) {
      frame(run)
      for (const hare of hares) {
        assert.ok(hare.x - 9 >= left, 'no hare hops out of the doorway')
        assert.ok(hare.x + 9 <= right, 'no hare climbs into the cliff')
      }
    }
    for (let i = 0; i < 120 && hares.some((hare) => hare.vy !== 0); i++)
      frame(run)
    assert.deepEqual(
      hares.map((hare) => hare.y).sort((a, b) => a - b),
      [LEDGE, FLOOR],
      'one hare on the ledge, one on the floor',
    )
    assert.equal(run.hearts, 3)
  }
  const roamer = run.foes.find(
    (foe) => foe.kind === 'spring-hare' && foe.x < CLIFF.step.from * TILE,
  )
  assert.ok(roamer, 'the hillside hares are outside the hutch')
}

// 5. The autopilot still clears Apricot Slope without a death.
{
  const pilot = createSavePlumberPreview(options, {
    stage: apricotIndex,
    autopilot: true,
  })
  let deaths = 0
  let ticks = 0
  while (!pilot.cleared.length && ticks < 60 * 180) {
    const before = pilot.mode
    pilot.update(emptyInput())
    if (pilot.mode === 'dying' && before !== 'dying') deaths++
    ticks++
  }
  assert.deepEqual(pilot.cleared, ['3-1'])
  assert.equal(deaths, 0)
  console.log(`3-1 autopilot clear ${(ticks / 60).toFixed(1)} s`)
}

console.log('save-the-plumber spring-hare cliff ok')
