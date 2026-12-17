import assert from 'node:assert/strict'
// t-076: Midnight Plumbing Bazaar. Localized vendor, drain, Wildwater and
// route-chain witnesses, plus a connected map-to-map ordinary-input replay
// through the Lantern Row approach.
import {
  BAZAAR_DRAIN,
  BAZAAR_LANE_FLAGS,
  BAZAAR_LANE_STALLS,
  BAZAAR_LANE_WIDTH,
  BAZAAR_SPINE,
  BAZAAR_ROADS,
  BAZAAR_FINALES,
  BAZAAR_VENDOR_ROW,
  BAZAAR_ROAD_FLOOR,
  BAZAAR_ROAD_RETURN,
  CAMPAIGN,
  MARKET_FOLDS,
  SOLID_BLOCK,
  SOLID_LEDGE,
  SOLID_GROUND,
  TILE,
  bazaarLaneFloor,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { nodeReachable } from '../arcade/games/savePlumberOverworld'
import type { emptyInput } from '../arcade/types'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import {
  feetRow,
  frame,
  jumpTo,
  pilotUntil,
  walkTo,
} from './savePlumberCanopiesRoute'

const index = CAMPAIGN.findIndex((course) => course.code === '7-3')
const def = CAMPAIGN[index]!
const stage = parseStage(def)
const { grate, tower, outlet, decks, valve } = BAZAAR_DRAIN
const modeOf = (run: PlumberRun): string => run.mode

assert.equal(stage.cols, BAZAAR_FINALES.at(-1)!.right + 1)
assert.equal(
  stage.spawns.find((s) => s.kind === 'gear')!.col,
  BAZAAR_ROADS[1].left + 12,
)
for (const road of BAZAAR_ROADS) {
  assert.ok(stage.solid[BAZAAR_VENDOR_ROW * stage.cols + road.vendor])
  for (let col = road.left; col <= road.right; col++)
    assert.equal(stage.solid[BAZAAR_ROAD_FLOOR * stage.cols + col], SOLID_BLOCK)
}
assert.deepEqual(def.secretExit, valve)
assert.equal(stage.spawns.filter((s) => s.kind === 'gear').length, 1)
assert.equal(stage.spawns.filter((s) => s.kind === 'goal').length, 1)
const entry = stage.doors.find(
  (door) => door.col === grate.col && door.row === grate.row,
)!
assert.ok(entry)
assert.equal(stage.doors[entry.to]!.col, outlet.col)
assert.equal(stage.doors[entry.to]!.row, outlet.row)
for (let row = 0; row < stage.rows; row++)
  assert.equal(stage.solid[row * stage.cols + tower.left], SOLID_BLOCK)
for (const deck of decks)
  for (let col = deck.from; col <= deck.to; col++)
    assert.equal(stage.solid[deck.row * stage.cols + col], SOLID_LEDGE)
assert.equal(valve.row + 1, decks.at(-1)!.row)

// Lantern Row: fourteen stall-roof bays ahead of the inherited spine, each
// with mandatory elevation jumps, two recovery flags and the spawn on bay 0.
assert.ok(BAZAAR_LANE_STALLS.length >= 12)
assert.equal(BAZAAR_SPINE, BAZAAR_LANE_STALLS.length * BAZAAR_LANE_WIDTH)
assert.ok(stage.start.col < BAZAAR_LANE_WIDTH, 'she starts on Lantern Row')
for (const [bay, floors] of BAZAAR_LANE_STALLS.entries()) {
  assert.equal(floors[0], 21)
  assert.equal(floors.at(-1), 21)
  for (const [step, floor] of floors.entries()) {
    const col = bay * BAZAAR_LANE_WIDTH + step * 20 + 2
    assert.equal(bazaarLaneFloor(col), floor)
    assert.equal(stage.solid[floor * stage.cols + col], SOLID_GROUND)
    assert.equal(stage.solid[(floor - 1) * stage.cols + col], 0)
    if (step > 0) {
      assert.notEqual(floor, floors[step - 1], 'each step is a jump')
      assert.ok(floors[step - 1]! - floor <= 3, 'every rise is jumpable')
    }
  }
}
for (const bay of BAZAAR_LANE_FLAGS)
  assert.ok(
    stage.spawns.some(
      (s) => s.kind === 'checkpoint' && s.col === bay * BAZAAR_LANE_WIDTH + 88,
    ),
    `Lantern Row recovery flag in bay ${bay}`,
  )

for (const heroine of [0, 3]) {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        { heroine, stage: index, node: '7-3', score: 0, lives: 3, tokens: 0 },
      ],
    }),
  })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && modeOf(run) !== 'play'; j++) frame(run)
  }
  assert.equal(modeOf(run), 'play')
  assert.equal(run.stage.code, '7-3')

  // Refuse all three: localized at the last vendor, she buys nothing and
  // the predictive pilot's own button frames carry her down the street to
  // the drain grate; the pipe and ascent use player input.
  const lastVendor = BAZAAR_ROADS.at(-1)!.vendor
  run.hero.x = (lastVendor + 0.5) * TILE
  run.hero.y = BAZAAR_VENDOR_ROW * TILE - HERO_TALL
  run.hero.vx = 0
  run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(run.ground)
  const refusedAt = run.tick
  pilotUntil(run, () => run.ground && run.hero.x / TILE >= grate.col - 8)
  assert.equal(modeOf(run), 'play', `heroine ${heroine}: reached the grate`)
  assert.equal(run.deaths, 0)
  assert.equal(run.bazaarRoad, null, 'no vendor paid')
  walkTo(run, grate.col - 2)
  assert.ok(jumpTo(run, grate.col + 0.5, grate.row), 'onto the drain grate')
  frame(run, [], ['down'])
  assert.equal(Math.floor(run.hero.x / TILE), outlet.col)
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), outlet.row)
  for (const deck of decks)
    assert.ok(
      jumpTo(run, deck.from + 2.5, deck.row),
      `water tower deck ${deck.row}`,
    )
  walkTo(run, valve.col + 0.5)
  frame(run, [], ['down'])
  assert.equal(modeOf(run), 'clear')
  const clearedAt = run.tick
  assert.equal(run.deaths, 0)
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map')
  assert.ok(run.secrets.has('7-3'))
  console.log(
    `Midnight Plumbing Bazaar refusal, heroine ${heroine}: past all three vendors, through the drain to the Bypass Valve in ${((clearedAt - refusedAt) / 60).toFixed(2)} s of real input, zero deaths`,
  )
}

// Measure the whole course, not the localized vendor and drain beats.
// No placement or injected clears: ordinary inputs from the map entry.
for (const heroine of [3, 0]) {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        {
          heroine,
          stage: index,
          node: '7-3',
          score: 0,
          lives: 3,
          tokens: 0,
          done: ['6-castle', '7-1', '7-2'],
        },
      ],
    }),
  })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && modeOf(run) !== 'play'; j++) frame(run)
  }
  assert.equal(modeOf(run), 'play')
  const pilot = run as unknown as {
    pilotInput(): ReturnType<typeof emptyInput>
  }
  const start = run.tick
  let spineAt = -1
  let pennantAt = -1
  for (let i = 0; i < 60 * 400 && modeOf(run) === 'play'; i++) {
    run.update(pilot.pilotInput())
    const col = run.hero.x / TILE
    if (spineAt < 0 && col >= BAZAAR_SPINE) spineAt = run.tick - start
    if (pennantAt < 0 && col >= BAZAAR_ROADS[0].vendor)
      pennantAt = run.tick - start
  }
  const seconds = (run.tick - start) / 60
  console.log(
    `Midnight Plumbing Bazaar connected heroine ${heroine}: ${seconds.toFixed(2)} s, ${run.deaths} deaths, Lantern Row left at ${(spineAt / 60).toFixed(2)} s, pennant at ${(pennantAt / 60).toFixed(2)} s`,
  )
  assert.ok(
    seconds >= 140 && seconds <= 300,
    `expanded expert replay: ${seconds}s`,
  )
  assert.ok(spineAt >= 60 * 100, 'Lantern Row is played before the spine')
  assert.ok(pennantAt > spineAt)
  assert.equal(modeOf(run), 'clear', 'connected course clears unplaced')
  assert.equal(run.clearedExit, 'normal')
  assert.equal(run.deaths, 0)
  assert.equal(run.bazaarRoad, null, 'the ordinary street buys nothing')
  for (let i = 0; i < 1200 && modeOf(run) !== 'map'; i++) frame(run)
  assert.equal(modeOf(run), 'map')
  assert.ok(run.done.has('7-3'))
  assert.ok(nodeReachable('7-h', run.progress))
  const save = readPlumberFile(run.save)
  assert.ok(save.slots[save.active]?.done?.includes('7-3'))
}

console.log('Midnight Plumbing Bazaar: drain and tower secret input witnesses')

// Localized starting position at the pennant; purchases, re-entry and the
// new routes themselves are driven only by actual cabinet input.
for (const road of BAZAAR_ROADS) {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 0,
          stage: index,
          node: '7-3',
          score: 0,
          lives: 3,
          tokens: 0,
          ...(road.id === 'high' ? { power: 'springstep' } : {}),
          ...(road.id === 'middle' ? { gurgle: true } : {}),
        },
      ],
    }),
  })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && modeOf(run) !== 'play'; j++) frame(run)
  }
  assert.equal(modeOf(run), 'play')
  const placeAtVendor = () => {
    run.hero.x = (road.vendor + 0.5) * TILE
    run.hero.y = BAZAAR_VENDOR_ROW * TILE - HERO_TALL
    run.hero.vx = run.hero.vy = 0
    for (let i = 0; i < 8; i++) frame(run)
    assert.ok(run.ground)
  }
  placeAtVendor()
  const hearts = run.hearts
  if (road.id === 'high') assert.equal(run.power, 'springstep')
  if (road.id === 'middle') assert.equal(run.gurgle?.state, 'mounted')
  frame(run, [], ['down'])
  assert.equal(Math.floor(run.hero.x / TILE), road.left + 3)
  if (road.id === 'high') assert.equal(run.power, null)
  if (road.id === 'middle') {
    assert.equal(run.gurgle, null)
    assert.ok(run.gurgleWaiting)
  }
  assert.equal(run.hearts, hearts - (road.id === 'low' ? 1 : 0))
  for (let i = 0; i < 8; i++) frame(run)
  frame(run, [], ['down'])
  assert.equal(Math.floor(run.hero.x / TILE), road.vendor)
  for (let i = 0; i < 8; i++) frame(run)
  frame(run, [], ['down'])
  assert.equal(Math.floor(run.hero.x / TILE), road.left + 3)
  assert.equal(run.hearts, hearts - (road.id === 'low' ? 1 : 0))
  for (let i = 0; i < 8; i++) frame(run)
  if (road.id === 'middle') {
    assert.ok(jumpTo(run, road.left + 10.5, 18))
    walkTo(run, road.left + 14.5)
    assert.ok(jumpTo(run, road.left + 17.5, 15))
    assert.ok(jumpTo(run, road.left + 12.5, 12))
    assert.ok(run.gears.has('7-3'))
  }
  walkTo(run, road.right - 2.5)
  frame(run, [], ['down'])
  const finale = BAZAAR_FINALES.find((room) => room.id === road.id)!
  assert.equal(Math.floor(run.hero.x / TILE), finale.left + 3)
  for (let i = 0; i < 8; i++) frame(run)
  frame(run, [], ['down'])
  assert.equal(Math.floor(run.hero.x / TILE), road.right - 3)
  for (let i = 0; i < 8; i++) frame(run)
  frame(run, [], ['down'])
  assert.equal(Math.floor(run.hero.x / TILE), finale.left + 3)
  for (let i = 0; i < 8; i++) frame(run)
  if (road.id === 'low') {
    walkTo(run, finale.left + 7.5)
    assert.ok(jumpTo(run, finale.left + 10.5, 19))
    assert.ok(jumpTo(run, finale.left + 15.5, 21))
    walkTo(run, finale.left + 17.5)
    assert.ok(jumpTo(run, finale.left + 20.5, 19))
    assert.ok(jumpTo(run, finale.left + 25.5, 21))
  } else {
    assert.ok(jumpTo(run, finale.left + 9.5, 18))
    walkTo(run, finale.left + 11.5)
    assert.ok(jumpTo(run, finale.left + 16.5, 15))
    if (road.id === 'high') {
      walkTo(run, finale.left + 17.5)
      assert.ok(jumpTo(run, finale.left + 22.5, 12))
    }
  }
  walkTo(run, finale.right - 2.5)
  assert.equal(feetRow(run), finale.exitRow)
  frame(run, [], ['down'])
  assert.equal(Math.floor(run.hero.x / TILE), BAZAAR_ROAD_RETURN.col)
  if (road.id === 'middle') assert.ok(run.gears.has('7-3'))
  assert.equal(run.deaths, 0)
}

console.log(
  'Midnight Plumbing Bazaar: three paid roads, re-entry and middle Gear',
)

// The refusal is the only key: after paying any vendor, the drain grate stays
// shut and pressing down there neither enters the pipe nor costs anything.
for (const road of BAZAAR_ROADS) {
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        {
          heroine: 0,
          stage: index,
          node: '7-3',
          score: 0,
          lives: 3,
          tokens: 0,
          ...(road.id === 'high' ? { power: 'springstep' } : {}),
          ...(road.id === 'middle' ? { gurgle: true } : {}),
        },
      ],
    }),
  })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && modeOf(run) !== 'play'; j++) frame(run)
  }
  assert.equal(modeOf(run), 'play')
  const place = (col: number, row: number) => {
    run.hero.x = (col + 0.5) * TILE
    run.hero.y = row * TILE - HERO_TALL
    run.hero.vx = run.hero.vy = 0
    for (let i = 0; i < 8; i++) frame(run)
    assert.ok(run.ground)
  }
  place(road.vendor, BAZAAR_VENDOR_ROW)
  frame(run, [], ['down'])
  assert.equal(Math.floor(run.hero.x / TILE), road.left + 3, 'paid the vendor')
  for (let i = 0; i < 8; i++) frame(run)
  frame(run, [], ['down'])
  assert.equal(Math.floor(run.hero.x / TILE), road.vendor, 'back on the street')
  const hearts = run.hearts
  place(grate.col, grate.row)
  frame(run, [], ['down'])
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(
    Math.floor(run.hero.x / TILE),
    grate.col,
    `${road.id}: grate shut`,
  )
  assert.equal(feetRow(run), grate.row)
  assert.equal(run.hearts, hearts)
  assert.equal(modeOf(run), 'play')
  assert.ok(!run.secrets.has('7-3'))
}

console.log('Midnight Plumbing Bazaar: paying any vendor seals the drain grate')

// Wildwater, "Market Folds Up": past the pennant the Wild Tap folds the
// stalls into one tall tower. Its awnings are Wildwater-only, so the street
// is unchanged until real input turns the tap and climbs to the Pearl.
{
  const wild = def.wildwater!
  assert.equal(wild.name, 'Market Folds Up')
  assert.deepEqual(wild.marketFolds, MARKET_FOLDS.tower)
  const tile = (col: number, row: number) => stage.solid[row * stage.cols + col]
  assert.notEqual(tile(wild.tap.col, wild.tap.row), 0, 'tap on the street')
  const { from, to, top, bottom } = MARKET_FOLDS.tower
  for (let row = top; row <= bottom; row++)
    for (let col = from; col <= to; col++)
      assert.equal(tile(col, row), 0, 'the tower footprint is open air')
  assert.notEqual(tile(from, bottom + 1), 0, 'the tower stands on the street')
  assert.ok(
    wild.steps.some(
      (s) =>
        s.row === wild.pearl.row &&
        wild.pearl.col >= s.from &&
        wild.pearl.col <= s.to,
    ),
    'the Pearl waits on the crown awning',
  )
}
for (const heroine of [0, 3]) {
  const wild = def.wildwater!
  const run = new PlumberRun({
    rng: () => 0.5,
    sound: { play() {} },
    demo: false,
    hiScore: 0,
    resume: readPlumberFile({
      v: 3,
      active: 0,
      slots: [
        { heroine, stage: index, node: '7-3', score: 0, lives: 3, tokens: 0 },
      ],
    }),
  })
  frame(run, [], ['start'])
  for (let i = 0; i < 6 && modeOf(run) !== 'play'; i++) {
    frame(run, [], ['a'])
    for (let j = 0; j < 240 && modeOf(run) !== 'play'; j++) frame(run)
  }
  assert.equal(modeOf(run), 'play')
  // Localized start on the last stall roof before the street drops to the tap.
  run.hero.x = (wild.tap.col - 4.5) * TILE
  run.hero.y = (wild.tap.row - 2) * TILE - HERO_TALL
  run.hero.vx = run.hero.vy = 0
  for (let i = 0; i < 8; i++) frame(run)
  assert.ok(run.ground)
  for (const s of wild.steps) assert.equal(run.solidAt(s.from, s.row), 0)
  walkTo(run, wild.tap.col + 0.5)
  for (let i = 0; i < 30; i++) frame(run)
  assert.equal(feetRow(run), wild.tap.row)
  walkTo(run, wild.tap.col + 0.5)
  const start = run.tick
  frame(run, [], ['x'])
  assert.equal(run.wildwaterActive, true, `heroine ${heroine}: tap turned`)
  for (const s of wild.steps)
    assert.equal(run.solidAt(s.from, s.row), SOLID_LEDGE)
  const [first, second, third, crown] = wild.steps
  assert.ok(jumpTo(run, first!.from + 2.5, first!.row), 'first awning')
  walkTo(run, first!.to - 0.5)
  assert.ok(jumpTo(run, second!.from + 2.5, second!.row), 'second awning')
  walkTo(run, second!.from + 0.5)
  assert.ok(jumpTo(run, third!.to - 2.5, third!.row), 'third awning')
  walkTo(run, third!.to - 0.5)
  assert.ok(jumpTo(run, crown!.from + 2.5, crown!.row), 'crown awning')
  walkTo(run, wild.pearl.col + 0.5)
  assert.equal(run.wildwaterActive, false)
  assert.ok(run.pearls.has('7-3'), `heroine ${heroine}: Pearl taken`)
  for (const s of wild.steps) assert.equal(run.solidAt(s.from, s.row), 0)
  assert.equal(modeOf(run), 'play')
  assert.equal(run.deaths, 0)
  console.log(
    `Midnight Plumbing Bazaar Market Folds Up, heroine ${heroine}: tap to Pearl up four folded awnings in ${((run.tick - start) / 60).toFixed(2)} s of real input, zero deaths`,
  )
}
