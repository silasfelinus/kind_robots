// Neon Tiles (7-1, Conductor t-074): real input witnesses for the new
// rooftop materials and blinking letter signs, the noodle-stand midpoint and
// the attic laundries sub-room. The legacy spine is retained and the pilot
// clears the connected course from spawn. The secret Gear sits up
// a brass high road across a gap only a full-speed long jump clears. Neon
// Rush (Wildwater) makes the signs slide as marquee bands at sprint pace.
// The Test is one long blink-timed sign only a full sprint on the blink
// crosses.
import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  NEON_ATTIC,
  NEON_HIGH_ROAD,
  NEON_MIDPOINT_COL,
  NEON_NOODLE_AWNING,
  NEON_ROOF_END,
  NEON_ROOF_ROW,
  NEON_ROOF_START,
  NEON_RUSH,
  NEON_SIGNS,
  NEON_TEST,
  SOLID_BLOCK,
  SOLID_BRIDGE,
  SOLID_GROUND,
  SOLID_ICE,
  SOLID_LEDGE,
  TILE,
  enclosedPipeRooms,
  neonSignLetter,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import {
  HERO_TALL,
  NEON_RUSH_LEAD,
  NEON_RUSH_LIT,
  NEON_RUSH_SPACING,
  NEON_RUSH_SPEED,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import {
  NEON_ROOFTOPS_ALPHA,
  NEON_ROOFTOPS_FADE,
  neonRooftopsFade,
  neonTilesArt,
  neonTilesArtSlots,
} from '../arcade/games/savePlumberArt'
import {
  NEON_TILES_DELIVERY_CANDIDATES,
  PLUMBER_DELIVERY_ART,
  parsePlumberKeeperKeys,
  plumberKeeperShareRelative,
} from '../arcade/games/savePlumberArtDelivery'
import { measureClearTime } from './reportSavePlumberClearTimes'
import { feetRow, frame } from './savePlumberCanopiesRoute'

const index = CAMPAIGN.findIndex((course) => course.code === '7-1')
const def = CAMPAIGN[index]!
const stage = parseStage(def)
const modeOf = (run: PlumberRun): string => run.mode
const floor = NEON_ROOF_ROW
const tile = (col: number, row: number) => stage.solid[row * stage.cols + col]
assert.equal(stage.cols, NEON_ROOF_END)
assert.equal(stage.spawns.filter((s) => s.kind === 'gear').length, 1)
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'goal').map((s) => [s.col, s.row]),
  [[NEON_ROOF_END - 5, floor - 1]],
)
for (const sign of NEON_SIGNS) {
  assert.equal(tile(sign.from - 1, floor), SOLID_GROUND)
  assert.equal(tile(sign.to + 1, floor), SOLID_GROUND)
  assert.equal(
    Array.from({ length: sign.word.length }, (_, i) =>
      neonSignLetter(sign.from + i, floor),
    ).join(''),
    sign.word,
  )
  for (let col = sign.from; col <= sign.to; col++) {
    assert.equal(tile(col, floor), SOLID_BRIDGE)
    for (let row = floor + 1; row < stage.rows; row++)
      assert.equal(tile(col, row), 0)
  }
}
// The Test sign: one long letter bridge after the MOON roof, ground on both
// banks, open air below and the goal on the far roof.
assert.ok(NEON_TEST.from > NEON_SIGNS.at(-1)!.to)
assert.equal(NEON_TEST.word.length, NEON_TEST.to - NEON_TEST.from + 1)
assert.equal(tile(NEON_TEST.from - 1, floor), SOLID_GROUND)
assert.equal(tile(NEON_TEST.to + 1, floor), SOLID_GROUND)
assert.equal(tile(NEON_TEST.base + 3, floor), SOLID_ICE, 'glazed run-up')
assert.ok(NEON_ROOF_END - 5 > NEON_TEST.to + 2, 'goal past the Test')
for (let col = NEON_TEST.from; col <= NEON_TEST.to; col++) {
  assert.equal(tile(col, floor), SOLID_BRIDGE)
  assert.equal(neonSignLetter(col, floor), NEON_TEST.word[col - NEON_TEST.from])
  for (let row = floor + 1; row < stage.rows; row++)
    assert.equal(tile(col, row), 0)
}
assert.equal(tile(NEON_ROOF_START + 3, floor), SOLID_ICE)
// Mid: the noodle-stand roof awning and its midpoint lantern.
for (let col = NEON_NOODLE_AWNING.from; col <= NEON_NOODLE_AWNING.to; col++)
  assert.equal(tile(col, NEON_NOODLE_AWNING.row), SOLID_LEDGE)
assert.deepEqual(
  stage.spawns
    .filter((s) => s.kind === 'checkpoint' && s.col >= NEON_ROOF_START)
    .map((s) => [s.col, s.row]),
  [[NEON_MIDPOINT_COL, floor - 1]],
)
// Sub: the attic laundries, a sealed chamber reached by a roof pipe pair
// that sorts after the Gen-1 cloud chamber.
const atticEntry = stage.doors.findIndex(
  (d) => d.col === NEON_ATTIC.pipeCol && d.row === NEON_ATTIC.tank.row - 2,
)
assert.equal(atticEntry, 2, 'attic pipe is the second pair')
const atticExit = stage.doors[stage.doors[atticEntry]!.to]!
assert.deepEqual(
  [atticExit.col, atticExit.row],
  [NEON_ATTIC.exitCol, NEON_ATTIC.bottom - 2],
)
const atticRoom = enclosedPipeRooms(stage).find(
  (r) => r.left === NEON_ATTIC.left * TILE,
)!
assert.deepEqual(atticRoom, {
  left: NEON_ATTIC.left * TILE,
  top: NEON_ATTIC.top * TILE,
  right: (NEON_ATTIC.right + 1) * TILE,
  bottom: (NEON_ATTIC.bottom + 1) * TILE,
})
const atticTokens = stage.spawns.filter(
  (s) =>
    s.kind === 'token' &&
    s.col > NEON_ATTIC.left &&
    s.col < NEON_ATTIC.right &&
    s.row > NEON_ATTIC.top &&
    s.row < NEON_ATTIC.bottom,
).length
assert.ok(atticTokens >= 10, `attic laundries hold ${atticTokens} tokens`)

function fromMap(heroine = 3) {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        { heroine, stage: index, node: '7-1', score: 0, lives: 3, tokens: 0 },
      ],
    }),
  })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && modeOf(run) !== 'play'; j++) frame(run)
  }
  assert.equal(modeOf(run), 'play')
  assert.equal(run.stage.code, def.code)
  return run
}

/** Localized starting position only; every crossing is real input. */
function stand(run: PlumberRun, col: number) {
  run.hero.x = (col + 0.5) * TILE
  run.hero.y = floor * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(run.ground)
  assert.equal(feetRow(run), floor)
}

// The glazed roof holds momentum after releasing a direction. Compare a
// plain roof and the glazed tile with the same initial walking input.
function drift(col: number) {
  const run = fromMap()
  stand(run, col)
  for (let i = 0; i < 20; i++) frame(run, ['right'])
  const x = run.hero.x
  for (let i = 0; i < 12; i++) frame(run)
  return run.hero.x - x
}
const glazed = drift(NEON_ROOF_START + 2)
const plain = drift(NEON_ROOF_START - 12)
assert.ok(glazed > plain + 5, `glazed momentum ${glazed} vs plain ${plain}`)

// A lit sign supports a walking heroine, while the identical unlit
// crossing falls. Wait for a new phase on the bank, not on the sign.
for (const lit of [false, true]) {
  const run = fromMap(lit ? 0 : 3)
  const sign = NEON_SIGNS[0]!
  stand(run, sign.from - 2)
  for (let i = 0; i < 300 && run.bridgeLit(run.tick) === lit; i++) frame(run)
  for (let i = 0; i < 300 && run.bridgeLit(run.tick) !== lit; i++) frame(run)
  assert.equal(run.bridgeLit(run.tick), lit)
  assert.equal(run.solidAt(sign.from, floor), lit ? SOLID_BRIDGE : 0)
  for (
    let i = 0;
    i < 100 && modeOf(run) === 'play' && run.hero.x < (sign.to + 2.5) * TILE;
    i++
  )
    frame(run, ['right'])
  if (lit) {
    assert.equal(modeOf(run), 'play')
    assert.ok(run.hero.x >= (sign.to + 2.5) * TILE)
    assert.equal(feetRow(run), floor)
    assert.equal(run.deaths, 0)
  } else {
    for (let i = 0; i < 100 && modeOf(run) === 'play'; i++) frame(run)
    assert.equal(modeOf(run), 'dying')
  }
}

/**
 * Waits on the bank for the bridge clock's next dark phase, then `wait`
 * ticks more, then sprints east until she is past the Test sign or falls.
 * Returns the ticks spent.
 */
function testSprint(run: PlumberRun, wait: number, keys = ['right', 'b']) {
  let ticks = 0
  for (let i = 0; i < 300 && !run.bridgeLit(run.tick); i++, ticks++) frame(run)
  for (let i = 0; i < 300 && run.bridgeLit(run.tick); i++, ticks++) frame(run)
  for (let i = 0; i < wait; i++, ticks++) frame(run)
  for (
    let i = 0;
    i < 400 && modeOf(run) === 'play' && run.hero.x < (NEON_TEST.to + 2) * TILE;
    i++, ticks++
  )
    frame(run, keys as ('right' | 'b')[])
  return ticks
}
/** From the run-up's west end, a sprint begun this long into the dark phase
 * reaches the sign as it lights. */
const TEST_FLYING_WAIT = 28

// Play the whole new rooftop extension. Wait on each near bank until a
// fresh lit phase, then run across. Every sign remains optional to timing
// with a sufficiently long jump; this witness deliberately uses the pulse.
{
  const run = fromMap()
  stand(run, NEON_ROOF_START + 1)
  let ticks = 0
  for (const sign of NEON_SIGNS) {
    for (let i = 0; i < 500 && run.hero.x < (sign.from - 4) * TILE; i++) {
      assert.equal(modeOf(run), 'play')
      frame(run, ['right'])
      ticks++
    }
    for (let i = 0; i < 30; i++) {
      frame(run)
      ticks++
    }
    assert.ok(run.hero.x < sign.from * TILE, 'waiting on the bank')
    for (let i = 0; i < 300 && run.bridgeLit(run.tick); i++) {
      frame(run)
      ticks++
    }
    for (let i = 0; i < 300 && !run.bridgeLit(run.tick); i++) {
      frame(run)
      ticks++
    }
    for (let i = 0; i < 140 && run.hero.x < (sign.to + 3) * TILE; i++) {
      assert.equal(modeOf(run), 'play')
      frame(run, ['right', 'b'])
      ticks++
    }
    assert.ok(run.hero.x >= (sign.to + 3) * TILE)
    assert.equal(feetRow(run), floor)
  }
  // The Test: walk over the glazed run-up to the near bank, let her slide
  // to a stop, then sprint as the sign blinks on.
  for (let i = 0; i < 400 && run.hero.x < (NEON_TEST.from - 4) * TILE; i++) {
    frame(run, ['right'])
    ticks++
  }
  for (let i = 0; i < 40; i++) {
    frame(run)
    ticks++
  }
  assert.ok(run.hero.x < NEON_TEST.from * TILE, 'waiting on the Test bank')
  ticks += testSprint(run, 90)
  assert.equal(modeOf(run), 'play')
  for (let i = 0; i < 400 && modeOf(run) === 'play'; i++) {
    frame(run, ['right'])
    ticks++
  }
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.deaths, 0)
  console.log(
    `Neon Tiles rooftop strip: ${(ticks / 60).toFixed(2)} s, zero deaths; glazed drift ${glazed.toFixed(1)} px vs ${plain.toFixed(1)} px`,
  )
}

// Midpoint: walk the roof from the start, cross NIGHT on a lit phase and
// pass the noodle-stand lantern. A later fall respawns her at the lantern.
{
  const run = fromMap()
  stand(run, NEON_ROOF_START + 1)
  const sign = NEON_SIGNS[0]!
  for (let i = 0; i < 500 && run.hero.x < (sign.from - 4) * TILE; i++)
    frame(run, ['right'])
  for (let i = 0; i < 300 && run.bridgeLit(run.tick); i++) frame(run)
  for (let i = 0; i < 300 && !run.bridgeLit(run.tick); i++) frame(run)
  for (let i = 0; i < 300 && run.hero.x < (NEON_MIDPOINT_COL + 1) * TILE; i++)
    frame(run, ['right', 'b'])
  assert.equal(modeOf(run), 'play')
  assert.equal(run.deaths, 0)
  const flag = run.checkpoints.find(
    (f) => Math.abs(f.x - (NEON_MIDPOINT_COL + 0.5) * TILE) < TILE,
  )
  assert.ok(flag, 'noodle-stand lantern exists at runtime')
  assert.ok(flag.reached, 'walking past the noodle-stand lantern reaches it')
  assert.ok(Math.abs(run.checkpoint.x - flag.x) < TILE)
  // Wait for a dark phase on the next sign and walk into it.
  const next = NEON_SIGNS[1]!
  for (let i = 0; i < 300 && run.hero.x < (next.from - 2) * TILE; i++)
    frame(run, ['right'])
  for (let i = 0; i < 300 && !run.bridgeLit(run.tick); i++) frame(run)
  for (let i = 0; i < 300 && run.bridgeLit(run.tick); i++) frame(run)
  for (let i = 0; i < 200 && modeOf(run) === 'play'; i++) frame(run, ['right'])
  assert.equal(modeOf(run), 'dying')
  for (let i = 0; i < 600 && modeOf(run) !== 'play'; i++) frame(run)
  assert.equal(modeOf(run), 'play')
  assert.ok(
    Math.abs(run.hero.x - flag.x) < 2 * TILE,
    `respawn at the noodle stand (${run.hero.x} vs ${flag.x})`,
  )
}

// Attic laundries: jump onto the water-tank ledge, hop onto the pipe and
// press down. Collect the laundry-line tokens with real input, then return
// through the attic pipe to the roof.
{
  const run = fromMap()
  stand(run, NEON_ATTIC.tank.from - 3)
  const tokens0 = run.tokens
  // Running jump onto the one-way tank ledge, then onto the pipe top.
  frame(run, ['right'], ['a'])
  for (let i = 0; i < 40; i++) frame(run, ['right', 'a'])
  for (let i = 0; i < 60 && !run.ground; i++) frame(run)
  assert.equal(feetRow(run), NEON_ATTIC.tank.row, 'on the tank ledge')
  for (let i = 0; i < 60 && run.hero.x > (NEON_ATTIC.pipeCol - 1.5) * TILE; i++)
    frame(run, ['left'])
  for (let i = 0; i < 20; i++) frame(run)
  frame(run, ['right'], ['a'])
  for (let i = 0; i < 80; i++) {
    const dx = (NEON_ATTIC.pipeCol + 0.5) * TILE - run.hero.x
    frame(run, dx > 3 ? ['right', 'a'] : dx < -3 ? ['left', 'a'] : ['a'])
    if (run.ground && feetRow(run) === NEON_ATTIC.tank.row - 2) break
  }
  assert.equal(feetRow(run), NEON_ATTIC.tank.row - 2, 'on the attic pipe')
  frame(run, [], ['down'])
  for (let i = 0; i < 120 && !run.activePipeRoom; i++) frame(run)
  assert.deepEqual(run.activePipeRoom, atticRoom)
  // Sweep the floor baskets, then climb the laundry lines.
  for (let i = 0; i < 200 && run.hero.x < (NEON_ATTIC.right - 2) * TILE; i++)
    frame(run, ['right'])
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < 200 && run.hero.x > (NEON_ATTIC.left + 9) * TILE; i++)
      frame(run, ['left'], i % 30 === 0 ? ['a'] : [])
    for (let i = 0; i < 200 && run.hero.x < (NEON_ATTIC.right - 3) * TILE; i++)
      frame(run, ['right', 'a'], i % 30 === 0 ? ['a'] : [])
  }
  const gained = run.tokens - tokens0
  assert.ok(gained >= 8, `attic laundries collected ${gained} tokens`)
  assert.deepEqual(run.activePipeRoom, atticRoom)
  // Walk back to the exit pipe, climb on and press down to return.
  for (let i = 0; i < 400; i++) {
    const dx = (NEON_ATTIC.exitCol + 0.5) * TILE - run.hero.x
    if (
      run.ground &&
      feetRow(run) === NEON_ATTIC.bottom - 2 &&
      Math.abs(dx) < 4
    )
      break
    const held: ('left' | 'right' | 'a')[] = []
    if (dx > 3) held.push('right')
    else if (dx < -3) held.push('left')
    if (Math.abs(dx) < 3 * TILE) held.push('a')
    frame(run, held, run.ground && Math.abs(dx) < 3 * TILE ? ['a'] : [])
  }
  assert.equal(feetRow(run), NEON_ATTIC.bottom - 2, 'on the attic exit pipe')
  frame(run, [], ['down'])
  for (let i = 0; i < 120 && run.activePipeRoom; i++) frame(run)
  assert.equal(run.activePipeRoom, undefined)
  assert.ok(Math.abs(run.hero.x - (NEON_ATTIC.pipeCol + 0.5) * TILE) < TILE)
  assert.equal(modeOf(run), 'play')
  assert.equal(run.deaths, 0)
  console.log(
    `Neon Tiles attic laundries: ${gained} of ${atticTokens} tokens by real input, returned to the roof pipe`,
  )
}

// Secret Gear: climb the brass steps to the high road with real jumps, then
// clear the lantern gap to the Gear's perch. A walking jump off the road's
// end falls short to the roof; the same jump at full speed lands the perch.
{
  const road = NEON_HIGH_ROAD
  const gearSpawn = stage.spawns.find((s) => s.kind === 'gear')!
  assert.deepEqual(
    [gearSpawn.col, gearSpawn.row],
    [road.gear.col, road.gear.row],
  )
  for (const run of [...road.steps, road.road, road.perch])
    for (let col = run.from; col <= run.to; col++)
      assert.equal(tile(col, run.row), SOLID_BLOCK)
  for (let col = road.road.to + 1; col < road.perch.from; col++)
    for (let row = road.road.row - 2; row < floor; row++)
      assert.equal(tile(col, row), 0, 'the lantern gap is open air')

  const climb = () => {
    const run = fromMap()
    stand(run, road.steps[0]!.from - 3)
    for (const step of [...road.steps, road.road]) {
      const target = (step.from + 1.5) * TILE
      frame(run, [], ['a'])
      for (let i = 0; i < 90; i++) {
        const dx = target - run.hero.x
        frame(run, dx > 3 ? ['right', 'a'] : dx < -3 ? ['left', 'a'] : ['a'])
        if (run.ground && i > 2) break
      }
      assert.equal(
        feetRow(run),
        step.row,
        `on the brass step at row ${step.row}`,
      )
      for (let i = 0; i < 20; i++) frame(run)
    }
    return run
  }

  // Walking pace off the far end of the road: short of the perch.
  {
    const run = climb()
    const tokens0 = run.tokens
    for (let i = 0; i < 120 && run.hero.x < (road.road.to - 1) * TILE; i++)
      frame(run, ['right'])
    assert.ok(run.tokens > tokens0, 'the high road carries tokens')
    frame(run, ['right'], ['a'])
    for (let i = 0; i < 160 && !(run.ground && i > 2); i++)
      frame(run, ['right', 'a'])
    assert.equal(run.gear!.taken, false, 'a walking jump misses the Gear')
    assert.ok(feetRow(run) >= floor || modeOf(run) !== 'play')
  }

  // Full speed: run back to the road's start, sprint and jump at the edge.
  {
    const run = climb()
    for (let i = 0; i < 60 && run.hero.x > (road.road.from + 0.6) * TILE; i++)
      frame(run, ['left'])
    for (let i = 0; i < 20; i++) frame(run)
    for (let i = 0; i < 120 && run.hero.x < (road.road.to + 0.2) * TILE; i++)
      frame(run, ['right', 'b'])
    frame(run, ['right', 'b'], ['a'])
    for (let i = 0; i < 160 && !(run.ground && i > 2); i++)
      frame(run, ['right', 'b', 'a'])
    assert.equal(modeOf(run), 'play')
    assert.equal(feetRow(run), road.perch.row, 'landed on the Gear perch')
    for (let i = 0; i < 30 && !run.gear!.taken; i++) frame(run, ['right'])
    assert.equal(
      run.gear!.taken,
      true,
      'the full-speed long jump takes the Gear',
    )
    assert.equal(run.deaths, 0)
    console.log(
      `Neon Tiles secret Gear: brass high road climbed by real jumps; full-speed long jump lands the perch, walking jump falls short`,
    )
  }
}

// Neon Rush (Wildwater): turn the tap on the NIGHT roof and every letter sign
// lights only under a marquee band running east at full sprint pace. A
// sprint from the tap rides one band across all six signs to the Pearl; a
// walker is left behind by the band and drops through a dark sign.
{
  assert.deepEqual(def.wildwater?.neonRush, {
    from: NEON_SIGNS[0]!.from,
    to: NEON_SIGNS.at(-1)!.to,
  })
  assert.equal(def.wildwater?.name, 'Neon Rush')
  assert.ok(NEON_RUSH.tap.col < NEON_SIGNS[0]!.from)
  assert.ok(NEON_RUSH.pearl.col > NEON_SIGNS.at(-1)!.to)
  assert.ok(NEON_RUSH.pearl.col < NEON_ROOF_END - 5, 'Pearl before the goal')
  assert.equal(tile(NEON_RUSH.tap.col, floor), SOLID_GROUND)
  assert.equal(tile(NEON_RUSH.pearl.col, floor), SOLID_GROUND)

  const atTap = () => {
    const run = fromMap()
    stand(run, NEON_RUSH.tap.col)
    frame(run, [], ['x'])
    assert.ok(run.wildwaterActive && run.neonRushActive, 'Neon Rush is on')
    return run
  }

  // The bands slide: a sign cell is lit for one band's passage per spacing.
  {
    const run = atTap()
    const col = NEON_SIGNS[2]!.from
    const period = Math.round(NEON_RUSH_SPACING / NEON_RUSH_SPEED)
    let lit = 0
    for (let i = 0; i < period; i++) {
      if (run.solidAt(col, floor) === SOLID_BRIDGE) lit++
      frame(run)
    }
    const expected = NEON_RUSH_LIT / NEON_RUSH_SPEED
    assert.ok(Math.abs(lit - expected) <= 1, `lit ${lit} of ${period} ticks`)
    // The band moves east: the next letter lights after this one.
    const a = run.neonRushBehind(col, run.tick)
    const b = run.neonRushBehind(col + 1, run.tick)
    assert.ok(
      (a - b + NEON_RUSH_SPACING) % NEON_RUSH_SPACING === TILE,
      'the band reaches the next letter later',
    )
  }

  // A full sprint from the tap rides the band to the Pearl.
  {
    const run = atTap()
    let ticks = 0
    for (
      let i = 0;
      i < 1200 && modeOf(run) === 'play' && !run.pearls.has(def.code);
      i++
    ) {
      frame(run, ['right', 'b'])
      ticks++
    }
    assert.equal(
      modeOf(run),
      'play',
      `sprinting, still playing at x=${run.hero.x}`,
    )
    assert.equal(run.deaths, 0)
    assert.ok(run.pearls.has(def.code), 'the sprint takes the Pearl')
    assert.equal(run.wildwaterActive, false, 'the Pearl ends Neon Rush')
    console.log(
      `Neon Rush: one sprint from the tap rides the marquee band over all six signs to the Pearl in ${ticks} ticks`,
    )
  }

  // The rhythm: she may stop on a roof between signs, let bands go by, and
  // sprint again on the beat as a band front reaches her, still to the Pearl.
  {
    const run = atTap()
    const rest = NEON_SIGNS[3]!.from - 6
    for (let i = 0; i < 600 && run.hero.x < rest * TILE; i++)
      frame(run, ['right', 'b'])
    for (let i = 0; i < 60; i++) frame(run)
    assert.equal(modeOf(run), 'play')
    assert.ok(run.hero.x < NEON_SIGNS[3]!.from * TILE, 'resting on the roof')
    const col = () => Math.floor(run.hero.x / TILE)
    let waited = 0
    for (
      let i = 0;
      i < 200 &&
      Math.abs(run.neonRushBehind(col(), run.tick) - NEON_RUSH_LEAD) > 3;
      i++
    ) {
      frame(run)
      waited++
    }
    for (
      let i = 0;
      i < 1200 && modeOf(run) === 'play' && !run.pearls.has(def.code);
      i++
    )
      frame(run, ['right', 'b'])
    assert.equal(run.deaths, 0)
    assert.ok(run.pearls.has(def.code), 'rejoined on the beat, the Pearl')
    console.log(
      `Neon Rush: rested on the MARKET roof, rejoined a band after ${waited} ticks, took the Pearl`,
    )
  }

  // At walking pace the band leaves her behind and a dark sign drops her;
  // the fall ends Neon Rush, so the tap can be turned again.
  {
    const run = atTap()
    for (let i = 0; i < 900 && modeOf(run) === 'play'; i++)
      frame(run, ['right'])
    assert.notEqual(modeOf(run), 'play', 'walking, she falls through a sign')
    assert.equal(run.pearls.has(def.code), false)
    for (let i = 0; i < 400 && modeOf(run) !== 'play'; i++) frame(run)
    assert.equal(modeOf(run), 'play', 'respawned')
    assert.equal(run.neonRushActive, false, 'a fall ends Neon Rush')
    console.log('Neon Rush: a walker falls behind the band through a dark sign')
  }
}

// The Test: a blink-timed sign run at full speed. The long sign lights on
// the shared bridge clock for less time than a walk across it takes.
{
  const bankRun = () => {
    const run = fromMap()
    stand(run, NEON_TEST.from - 2)
    return run
  }
  // Walking from the instant it lights, she is still on it when it goes dark.
  {
    const run = bankRun()
    testSprint(run, 90, ['right'])
    for (let i = 0; i < 100 && modeOf(run) === 'play'; i++) frame(run)
    assert.equal(modeOf(run), 'dying', 'a walker drops through the Test sign')
  }
  // A walker who hops along it still comes down on a dark letter.
  {
    const run = bankRun()
    for (let i = 0; i < 300 && run.bridgeLit(run.tick); i++) frame(run)
    for (let i = 0; i < 300 && !run.bridgeLit(run.tick); i++) frame(run)
    for (let i = 0; i < 400 && modeOf(run) === 'play'; i++)
      frame(run, ['right', 'a'], i % 45 === 0 ? ['a'] : [])
    assert.notEqual(modeOf(run), 'play', 'hops at walking pace fall short')
  }
  // A full sprint from the bank on the blink crosses with zero deaths.
  {
    const run = bankRun()
    const ticks = testSprint(run, 90)
    assert.equal(modeOf(run), 'play')
    assert.equal(run.deaths, 0)
    assert.equal(feetRow(run), floor)
    console.log(
      `Neon Tiles Test: a sprint on the blink crosses the ${NEON_TEST.word.length}-letter sign (${ticks} ticks incl. wait); a walker falls`,
    )
  }
  // The same sprint started late in the lit phase drops through.
  {
    const run = bankRun()
    testSprint(run, 90 + 40)
    for (let i = 0; i < 100 && modeOf(run) === 'play'; i++) frame(run)
    assert.equal(modeOf(run), 'dying', 'a late sprint misses the blink')
  }
  // A flying start off the glazed run-up timed to the blink crosses; set out
  // too early and she reaches the sign while it is still dark.
  for (const [wait, crosses] of [
    [TEST_FLYING_WAIT, true],
    [0, false],
  ] as const) {
    const run = fromMap()
    stand(run, NEON_TEST.base + 1)
    testSprint(run, wait)
    for (let i = 0; i < 100 && modeOf(run) === 'play' && !crosses; i++)
      frame(run)
    assert.equal(modeOf(run), crosses ? 'play' : 'dying', `flying wait ${wait}`)
  }
}

// Connected timing: the predictive pilot plays the whole course from the
// spawn, Gen-1 spine through the Test, with no placed starts. It settles on
// the Test bank and sprints the long sign on the blink.
{
  const time = measureClearTime(index)
  console.log(
    `Neon Tiles connected expert pilot: ${time.seconds}s, ${time.deaths} deaths`,
  )
  assert.ok(time.cleared, 'Neon Tiles clears from spawn')
  assert.equal(time.deaths, 0)
  assert.ok(time.seconds >= 60, 'a substantial connected route')
}

// Reviewed Neon Tiles keepers are opt-in delivery candidates, all five
// including the lantern string (ArtJob 83869, reviewed after it rendered).
{
  const keeperDefaults: readonly string[] = parsePlumberKeeperKeys(undefined)
  for (const [key, slug, job, image] of [
    ['neonTilesRooftopsBackdrop', 'rooftops-backdrop', 83865, 290115],
    ['neonTilesAtticLaundries', 'attic-laundries-interior', 83866, 290116],
    ['neonTilesNoodleAwning', 'noodle-awning', 83867, 290117],
    ['neonTilesWaterTank', 'water-tank', 83868, 290118],
    ['neonTilesLanternString', 'lantern-string', 83869, 290119],
  ] as const) {
    const relative =
      'arcade/save-the-plumber/props/neon-tiles-' + slug + '.webp'
    const keeper = NEON_TILES_DELIVERY_CANDIDATES[key]
    assert.deepEqual(keeper, { path: '/images/' + relative, job, image })
    assert.equal(PLUMBER_DELIVERY_ART[key], keeper)
    assert.equal(plumberKeeperShareRelative(keeper), relative)
    assert.ok(!keeperDefaults.includes(key))
    assert.deepEqual(parsePlumberKeeperKeys([key]), [key])
  }
}

// The keepers are wired into 7-1 only: the rooftops fade in over the
// extension, the attic fills the Sub chamber inside its walls, the awning
// and tank stand on the roof under their ledges, and lantern strings hang
// clear of the roof route and the Gear long-jump gap.
{
  const c = NEON_TILES_DELIVERY_CANDIDATES
  assert.deepEqual(neonTilesArt('7-1'), {
    rooftops: c.neonTilesRooftopsBackdrop.path,
    attic: c.neonTilesAtticLaundries.path,
    awning: c.neonTilesNoodleAwning.path,
    tank: c.neonTilesWaterTank.path,
    lanterns: c.neonTilesLanternString.path,
  })
  assert.equal(neonTilesArt('7-2'), null)
  assert.equal(neonRooftopsFade('7-2', NEON_ROOF_START + 40), null)
  assert.equal(neonRooftopsFade('7-1', NEON_ROOF_START - 1), null)
  assert.equal(neonRooftopsFade('7-1', NEON_ROOF_END + 1), null)
  assert.deepEqual(neonRooftopsFade('7-1', NEON_ROOF_START + 100), {
    over: c.neonTilesRooftopsBackdrop.path,
    alpha: NEON_ROOFTOPS_ALPHA,
  })
  const half = neonRooftopsFade('7-1', NEON_ROOF_START + NEON_ROOFTOPS_FADE / 4)
  assert.ok(half && half.alpha > 0 && half.alpha < NEON_ROOFTOPS_ALPHA)

  const slots = neonTilesArtSlots()
  const a = NEON_ATTIC
  assert.equal(slots.attic.x, (a.left + 1) * TILE)
  assert.equal(slots.attic.y, (a.top + 1) * TILE)
  assert.equal(slots.attic.x + slots.attic.w, a.right * TILE)
  assert.equal(slots.attic.y + slots.attic.h, a.bottom * TILE)
  const roof = NEON_ROOF_ROW * TILE
  assert.equal(slots.awning.y, roof)
  assert.equal(slots.awning.y - slots.awning.h, NEON_NOODLE_AWNING.row * TILE)
  assert.equal(slots.tank.y, roof)
  assert.equal(slots.tank.y - slots.tank.h, a.tank.row * TILE)
  assert.ok(slots.tank.x > a.tank.from * TILE)
  assert.ok(slots.tank.x < (a.tank.to + 1) * TILE)
  const gearFrom = NEON_HIGH_ROAD.road.from * TILE
  const gearTo = (NEON_HIGH_ROAD.perch.to + 1) * TILE
  assert.equal(slots.lanterns.length, NEON_SIGNS.length - 1)
  for (const l of slots.lanterns) {
    assert.ok(l.y + l.h <= (NEON_ROOF_ROW - 5) * TILE, 'well above the roof')
    assert.ok(l.x + l.w <= gearFrom || l.x >= gearTo, 'clear of the Gear gap')
  }
}
