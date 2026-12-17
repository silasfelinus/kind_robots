import assert from 'node:assert/strict'
import { walkDripGalleries } from './walkSavePlumberDripGalleries'
import { climbLightsOn } from './savePlumberCanopiesRoute'
import {
  CAMPAIGN,
  PUMP_READING_ROOM,
  PUMP_FINAL_BOOTHS,
  PUMP_FINAL_BOOTH_ROW,
  CANOPY_TREETOP,
  CONSERVATORY_GREENHOUSE,
  COPPER_HOUSE_LENGTH,
  COPPER_HOUSE_START,
  DRIP_PARLOUR,
  HUSH_CEILING_ROW,
  HUSH_FLOOR_ROW,
  parseStage,
  RUSTBOLT_KEEP,
  SLUICEGATE_STEPS,
  SOLID_BELT_RIGHT,
  SOLID_LADDER,
  SOLID_LEDGE,
  SOLID_SLOPE_UP,
  SOLID_WATER,
  TILE,
  WILDWATER_COURSE_CODES,
} from '../arcade/games/savePlumberLevels'
import {
  PLUMBER_WILDWATER_MUSIC,
  PLUMBER_WORLD_MUSIC,
} from '../arcade/games/savePlumberMusic'
import {
  GREENHOUSE_TURN_TICKS,
  HERO_TALL,
  PlumberRun,
} from '../arcade/games/savePlumberPreview'
import {
  readPlumberFile,
  validPlumberCloudSave,
} from '../arcade/games/savePlumberSave'
import { emptyInput, type ArcadeButton } from '../arcade/types'
import { driveGreenhouseSpin } from './savePlumberConservatoryRoute'

const def = CAMPAIGN[0]!
const wild = def.wildwater!
const stage = parseStage(def)
assert.ok(wild)
for (const step of wild.steps) {
  for (let col = step.from; col <= step.to; col++) {
    assert.equal(stage.solid[step.row * stage.cols + col], 0)
  }
}

const options = {
  rng: () => 0.5,
  sound: { play() {} },
  demo: false,
  hiScore: 0,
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

function walkTo(run: PlumberRun, col: number) {
  const x = col * TILE + TILE / 2
  for (let i = 0; i < 240 && Math.abs(run.hero.x - x) > 3; i++) {
    frame(run, [run.hero.x < x ? 'right' : 'left'])
    assert.equal(run.mode, 'play')
  }
  assert.ok(Math.abs(run.hero.x - x) <= 3, 'walk reaches its destination')
  for (let i = 0; i < 8; i++) frame(run)
}

function turnTap(run: PlumberRun) {
  walkTo(run, 5)
  frame(run, [], ['down'])
  assert.ok(run.activePipeRoom)
  walkTo(run, wild.tap.col)
  frame(run, [], ['x'])
  assert.equal(run.wildwaterActive, true)
  assert.equal(run.music, PLUMBER_WILDWATER_MUSIC)
  for (const step of wild.steps)
    assert.equal(run.solidAt(step.from, step.row), SOLID_LEDGE)
  walkTo(run, 27)
  frame(run, [], ['down'])
  assert.equal(run.activePipeRoom, undefined)
  for (let i = 0; i < 8; i++) frame(run)
}

function jumpTo(run: PlumberRun, col: number, row: number) {
  const x = col * TILE + TILE / 2
  assert.equal(run.ground, true)
  for (let i = 0; i < 100; i++) {
    const held: ArcadeButton[] = ['a']
    const error = x - run.hero.x - run.hero.vx * 5
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    frame(run, held, i === 0 ? ['a'] : [])
    assert.equal(run.mode, 'play')
    if (
      i > 0 &&
      run.ground &&
      Math.abs(run.hero.y + HERO_TALL - row * TILE) < 0.1
    ) {
      for (let settle = 0; settle < 8; settle++) frame(run)
      assert.equal(run.ground, true)
      return
    }
  }
  assert.fail(`cannot reach frozen rain step ${col},${row}`)
}

const run = new PlumberRun(options, { customLevel: def })
frame(run)
assert.equal(run.wildwaterActive, false)
assert.equal(run.solidAt(6, 18), 0)
frame(run, [], ['x'])
assert.equal(run.wildwaterActive, false, 'distant wrench is not a tap')
turnTap(run)
assert.equal(run.power, null, 'the route uses the shared base jump')
for (const [col, row] of [
  [7, 18],
  [10, 15],
  [13, 12],
  [16, 9],
  [19, 6],
  [22, 3],
] as const)
  jumpTo(run, col, row)
walkTo(run, wild.pearl.col)
assert.ok(run.pearls.has(def.code))
assert.equal(run.wildwaterActive, false)
assert.equal(run.solidAt(6, 18), 0)
assert.equal(run.music, PLUMBER_WORLD_MUSIC[0])
assert.equal(run.save, undefined, 'Maker runs do not write campaign saves')

const retry = new PlumberRun(options, { customLevel: def })
frame(retry)
turnTap(retry)
;(retry as unknown as { die(): void }).die()
assert.equal(retry.wildwaterActive, false)
assert.equal(retry.solidAt(6, 18), 0)
for (let i = 0; i < 100 && retry.mode !== 'play'; i++) frame(retry)
assert.equal(retry.mode, 'play')
turnTap(retry)
assert.equal(retry.pearls.size, 0)

const seed = readPlumberFile({
  v: 3,
  active: 0,
  slots: [{ heroine: 3, stage: 0, node: '1-1', score: 0, lives: 3, tokens: 0 }],
})
const campaign = new PlumberRun({ ...options, resume: seed })
frame(campaign, [], ['start'])
frame(campaign, [], ['a'])
frame(campaign, [], ['a'])
frame(campaign, [], ['a'])
assert.equal(campaign.mode, 'play')
turnTap(campaign)
for (const [col, row] of [
  [7, 18],
  [10, 15],
  [13, 12],
  [16, 9],
  [19, 6],
  [22, 3],
] as const)
  jumpTo(campaign, col, row)
walkTo(campaign, wild.pearl.col)
const saved = readPlumberFile(campaign.save)
assert.deepEqual(saved.slots[0]?.pearls, ['1-1'])
assert.deepEqual(saved.album.pearls, ['1-1'])
assert.ok(validPlumberCloudSave(saved))
assert.deepEqual(
  readPlumberFile({ ...saved, slots: [null, null, null] }).album.pearls,
  ['1-1'],
)
const resumed = new PlumberRun({ ...options, resume: saved })
assert.ok(resumed.pearls.has('1-1'))
assert.equal(resumed.wildwaterActive, false)
assert.equal(
  readPlumberFile({
    ...saved,
    slots: [{ ...saved.slots[0], pearls: ['invalid', 'not-a-course'] }],
  }).slots[0]?.pearls,
  undefined,
)
console.log('Save the Plumber Rain Stands Still Wildwater: OK')

const greenhouse = CAMPAIGN.find((course) => course.code === '1-2')!
const overgrowth = greenhouse.wildwater!
assert.equal(overgrowth.name, 'Overgrowth')
const garden = new PlumberRun(options, { customLevel: greenhouse })
frame(garden)
const pistons = garden.platforms.filter(
  (platform) => platform.kind === 'piston',
)
assert.equal(pistons.length, 10)
assert.equal(
  pistons.filter((piston) => piston.baseX < COPPER_HOUSE_START * TILE).length,
  3,
)
assert.equal(
  pistons.filter(
    (piston) =>
      piston.baseX >= COPPER_HOUSE_START * TILE &&
      piston.baseX < (COPPER_HOUSE_START + COPPER_HOUSE_LENGTH) * TILE,
  ).length,
  4,
)
assert.notEqual(
  garden.platformAt(pistons[0]!, 0).y,
  garden.platformAt(pistons[0]!, 110).y,
)
// The greenhouse gate stands ahead of the pipes and pistons: turn its valve.
walkTo(garden, 3)
frame(garden, [], ['x'])
for (let i = 0; i < 20; i++) frame(garden)
assert.equal(garden.valves[0]?.open, true)
walkTo(garden, 9)
frame(garden, [], ['down'])
assert.ok(garden.activePipeRoom)
walkTo(garden, overgrowth.tap.col)
frame(garden, [], ['x'])
assert.equal(garden.wildwaterActive, true)
for (const piston of pistons) {
  assert.equal(garden.platformAt(piston, 0).y, piston.baseY)
  assert.equal(garden.platformAt(piston, 110).y, piston.baseY)
}
walkTo(garden, 30)
frame(garden, [], ['down'])
assert.equal(garden.activePipeRoom, undefined)
for (let i = 0; i < 8; i++) frame(garden)
jumpTo(garden, 7, 18)

function bounceTo(col: number, jump: boolean) {
  const x = col * TILE + TILE / 2
  for (let i = 0; i < 120; i++) {
    const held: ArcadeButton[] = jump ? ['a'] : []
    const error = x - garden.hero.x - garden.hero.vx * 5
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    frame(garden, held, jump && i === 0 ? ['a'] : [])
    assert.equal(garden.mode, 'play')
    if (Math.abs(garden.hero.x - x) < TILE * 2 && garden.hero.vy < -11) return
  }
  assert.fail(`could not bounce on bloom at column ${col}`)
}
bounceTo(10, true)
bounceTo(14, false)
const summit = overgrowth.pearl.col * TILE + TILE / 2
for (let i = 0; i < 120 && garden.wildwaterActive; i++) {
  const error = summit - garden.hero.x - garden.hero.vx * 5
  frame(garden, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
  assert.equal(garden.mode, 'play')
}
assert.ok(garden.pearls.has('1-2'), 'the bloom chain reaches the pearl')
assert.equal(garden.wildwaterActive, false)
assert.equal(garden.solidAt(6, 18), 0)
assert.notEqual(
  garden.platformAt(pistons[0]!, 0).y,
  garden.platformAt(pistons[0]!, 110).y,
)
assert.equal(garden.save, undefined)
assert.deepEqual(
  readPlumberFile({
    ...saved,
    slots: [{ ...saved.slots[0], pearls: ['1-1', '1-2', 'invalid'] }],
  }).slots[0]?.pearls,
  ['1-1', '1-2'],
)
console.log('Save the Plumber Overgrowth bloom chain: OK')

const meterDef = CAMPAIGN.find((course) => course.code === '1-3')!
const backward = meterDef.wildwater!
assert.equal(backward.name, 'Meter Runs Backward')
const meter = new PlumberRun(options, { customLevel: meterDef })
frame(meter)
const lift = meter.platforms.find(
  (platform) => platform.kind === 'lift' && platform.baseX < 20 * TILE,
)!
assert.ok(lift)
walkTo(meter, 9)
frame(meter, [], ['down'])
assert.ok(meter.activePipeRoom)
walkTo(meter, backward.tap.col)
const activation = meter.tick + 1
const oldAt = meter.platformAt(lift, activation)
const oldBefore = meter.platformAt(lift, activation - 10)
const oldAfter = meter.platformAt(lift, activation + 10)
frame(meter, [], ['x'])
assert.equal(meter.wildwaterActive, true)
assert.deepEqual(meter.platformAt(lift, activation), oldAt)
assert.deepEqual(meter.platformAt(lift, activation + 10), oldBefore)
assert.notEqual(oldAfter.x, oldBefore.x)
walkTo(meter, 38)
frame(meter, [], ['down'])
assert.equal(meter.activePipeRoom, undefined)
for (let i = 0; i < 8; i++) frame(meter)
jumpTo(meter, 9, 18)
jumpTo(meter, 11, 15)

for (let i = 0; i < 120; i++) {
  const future = meter.platformAt(lift, meter.tick + 1)
  const target = future.x + lift.w / 2
  const error = target - meter.hero.x - meter.hero.vx * 5
  const held: ArcadeButton[] = ['a']
  if (error > 3) held.push('right')
  if (error < -3) held.push('left')
  frame(meter, held, i === 0 ? ['a'] : [])
  assert.equal(meter.mode, 'play')
  if (meter.ground && Math.abs(meter.hero.y + HERO_TALL - lift.y) < 0.1) break
}
assert.ok(meter.ground)
assert.equal(meter.hero.y + HERO_TALL, lift.y)
for (let i = 0; i < 300 && meter.hero.x > 120; i++) {
  frame(meter)
  assert.equal(meter.mode, 'play')
  assert.ok(meter.ground, 'the reversing lift carries its rider')
}
assert.ok(meter.hero.x <= 120, 'lift reaches the left-hand return path')
jumpTo(meter, 4, 9)
for (let i = 0; i < 100 && meter.wildwaterActive; i++) frame(meter, ['left'])
assert.ok(meter.pearls.has('1-3'))
assert.equal(meter.wildwaterActive, false)
for (const step of backward.steps)
  assert.equal(meter.solidAt(step.from, step.row), 0)
assert.ok(Math.abs(lift.x - meter.platformAt(lift, meter.tick).x) < 0.1)
assert.equal(meter.save, undefined)
assert.deepEqual(
  readPlumberFile({
    ...saved,
    slots: [{ ...saved.slots[0], pearls: ['1-1', '1-2', '1-3'] }],
  }).slots[0]?.pearls,
  ['1-1', '1-2', '1-3'],
)
console.log('Save the Plumber Meter Runs Backward: OK')

const parlour = new PlumberRun(options, { customLevel: DRIP_PARLOUR })
frame(parlour)
frame(parlour, [], ['x'])
assert.equal(parlour.wildwaterActive, true)
for (let i = 0; i < 100 && !parlour.ground; i++) frame(parlour)
assert.equal(parlour.hero.y, HUSH_CEILING_ROW * TILE)
assert.equal(parlour.ground, true)
walkTo(parlour, 5)
frame(parlour, [], ['down'])
assert.equal(parlour.hero.x, 12 * TILE + TILE / 2, 'wrong door loops back')
assert.equal(parlour.pearls.has('1-h'), false)
for (let i = 0; i < 40; i++) frame(parlour, ['right'])
assert.ok(parlour.hero.x < 16 * TILE, 'ceiling beam blocks walking')
assert.equal(parlour.ground, true)
const doorX = 18 * TILE + TILE / 2
for (let i = 0; i < 120; i++) {
  const error = doorX - parlour.hero.x - parlour.hero.vx * 5
  const held: ArcadeButton[] = ['a']
  if (error > 3) held.push('right')
  if (error < -3) held.push('left')
  frame(parlour, held, i === 0 ? ['a'] : [])
  if (i > 0 && parlour.ground && Math.abs(parlour.hero.x - doorX) < 10) break
}
assert.ok(Math.abs(parlour.hero.x - doorX) < 10)
assert.equal(parlour.hero.y, HUSH_CEILING_ROW * TILE)
frame(parlour, [], ['down'])
assert.equal(parlour.hero.x, 36 * TILE + TILE / 2)
walkTo(parlour, 29)
frame(parlour, [], ['down'])
assert.equal(parlour.hero.x, 60 * TILE + TILE / 2)
walkTo(parlour, 66)
frame(parlour, [], ['down'])
walkDripGalleries(parlour)
assert.equal(parlour.hero.x, 108 * TILE + TILE / 2, 'final hallway ceiling')
walkTo(parlour, 102)
assert.equal(parlour.hushDripNow(6), 'left')
walkTo(parlour, 114)
assert.equal(parlour.hushDripNow(6), 'right')
frame(parlour, [], ['down'])
assert.equal(parlour.hero.x, 12 * TILE + TILE / 2)
assert.equal(parlour.mode, 'play', 'ceiling exit loops rather than clearing')
walkTo(parlour, 8)
assert.equal(parlour.pearls.has('1-h'), true)
assert.equal(parlour.wildwaterActive, false)
for (let i = 0; i < 100 && !parlour.ground; i++) frame(parlour)
assert.equal(parlour.hero.y + HERO_TALL, HUSH_FLOOR_ROW * TILE)
assert.equal(parlour.save, undefined)
assert.deepEqual(
  readPlumberFile({
    ...saved,
    slots: [{ ...saved.slots[0], pearls: ['1-h', 'not-a-course'] }],
  }).slots[0]?.pearls,
  ['1-h'],
)
console.log('Save the Plumber Upside Parlour ceiling loop: OK')

const spillway = SLUICEGATE_STEPS.wildwater!
assert.equal(spillway.name, 'Spillway Opens')
assert.ok(WILDWATER_COURSE_CODES.includes(SLUICEGATE_STEPS.code))
const damStage = parseStage(SLUICEGATE_STEPS)
for (const step of spillway.steps) {
  for (let col = step.from; col <= step.to; col++)
    assert.equal(damStage.solid[step.row * damStage.cols + col], 0)
}
const sheet = spillway.escalators![0]!
for (let row = sheet.top; row <= sheet.bottom; row++) {
  for (let col = sheet.col; col <= sheet.col + sheet.width; col++)
    assert.equal(damStage.solid[row * damStage.cols + col], 0, 'sheet is open')
}
assert.notEqual(
  damStage.solid[(sheet.bottom + 1) * damStage.cols + sheet.col],
  0,
  'the sheet rises from the dam crest',
)
assert.notEqual(
  damStage.solid[spillway.tap.row * damStage.cols + spillway.tap.col],
  0,
  'the tap stands on the crest',
)

const dam = new PlumberRun(options, { customLevel: SLUICEGATE_STEPS })
frame(dam)
walkTo(dam, 29)
assert.equal(dam.solidAt(29, 20), SOLID_LADDER)
frame(dam, ['up'])
assert.ok(dam.climbing, 'the dam rope is reachable')
for (let i = 0; i < 120 && dam.climbing; i++) frame(dam, ['up'])
for (let i = 0; i < 12; i++) frame(dam, ['right'])
for (let i = 0; i < 12; i++) frame(dam)
assert.equal(dam.hero.y + HERO_TALL, 13 * TILE, 'she stands on the dam crest')

// Before the Tap, the spillway column is ordinary dry air.
walkTo(dam, sheet.col)
for (let i = 0; i < 30; i++) frame(dam)
assert.equal(dam.ground, true)
assert.equal(dam.hero.y + HERO_TALL, 13 * TILE)
walkTo(dam, spillway.tap.col)
frame(dam, [], ['x'])
assert.equal(dam.wildwaterActive, true)
assert.equal(dam.music, PLUMBER_WILDWATER_MUSIC)
for (const step of spillway.steps)
  assert.equal(dam.solidAt(step.from, step.row), SOLID_LEDGE)

walkTo(dam, sheet.col)
let crest = Infinity
for (let i = 0; i < 160; i++) {
  frame(dam)
  assert.equal(dam.mode, 'play')
  crest = Math.min(crest, dam.hero.y + HERO_TALL)
}
assert.ok(crest <= sheet.top * TILE + 4, 'the sheet carries her to its crest')
assert.ok(crest > (sheet.top - 2) * TILE, 'she bobs at the crest, not beyond')
assert.ok(dam.hero.y + HERO_TALL < 5 * TILE, 'she keeps riding near the top')
assert.equal(dam.ground, false)

for (let i = 0; i < 80 && !dam.ground; i++) {
  frame(dam, ['right'])
  assert.equal(dam.mode, 'play')
}
assert.equal(dam.ground, true)
assert.equal(dam.hero.y + HERO_TALL, spillway.pearl.row * TILE)
for (let i = 0; i < 100 && dam.wildwaterActive; i++) {
  const target = spillway.pearl.col * TILE + TILE / 2
  frame(dam, [dam.hero.x < target ? 'right' : 'left'])
}
assert.equal(dam.wildwaterActive, false)
assert.ok(dam.pearls.has(SLUICEGATE_STEPS.code))
for (const step of spillway.steps)
  assert.equal(dam.solidAt(step.from, step.row), 0)
for (let i = 0; i < 120; i++) frame(dam)
assert.equal(dam.ground, true)
assert.equal(dam.hero.y + HERO_TALL, 13 * TILE, 'she drops safely to the crest')
assert.equal(dam.mode, 'play')

// After the Pearl the spillway runs dry again.
walkTo(dam, sheet.col)
for (let i = 0; i < 30; i++) frame(dam)
assert.equal(dam.hero.y + HERO_TALL, 13 * TILE)
frame(dam, [], ['x'])
assert.equal(dam.wildwaterActive, false, 'a spent tap stays spent')
assert.equal(dam.save, undefined)
assert.deepEqual(
  readPlumberFile({
    ...saved,
    slots: [{ ...saved.slots[0], pearls: ['1-sluice', 'invalid', '1-h'] }],
  }).slots[0]?.pearls,
  ['1-sluice', '1-h'],
)
console.log('Save the Plumber Spillway Opens: OK')

// 2-1 Floating Wharves, "High Tide": the sea rises over the wharves.
const wharves = CAMPAIGN.find((course) => course.code === '2-1')!
const highTide = wharves.wildwater!
const tide = highTide.tide!
assert.equal(highTide.name, 'High Tide')
assert.ok(WILDWATER_COURSE_CODES.includes('2-1'))
const wharfStage = parseStage(wharves)
assert.notEqual(
  wharfStage.solid[highTide.tap.row * wharfStage.cols + highTide.tap.col],
  0,
  'the tap stands on the dry pierhead',
)
assert.ok(highTide.tap.col < tide.from, 'the pierhead stays above the tide')
assert.ok(highTide.pearl.row < tide.row, 'the Pearl waits above high water')
const flooded = (run: PlumberRun) => {
  let cells = 0
  for (let col = tide.from; col <= tide.to; col++)
    for (let row = tide.row; row < wharfStage.rows; row++)
      if (run.solidAt(col, row) === SOLID_WATER) cells++
  return cells
}

const sea = new PlumberRun(options, { customLevel: wharves })
frame(sea)
const dryWater = flooded(sea)
sea.hero = {
  x: highTide.tap.col * TILE + TILE / 2,
  y: highTide.tap.row * TILE - HERO_TALL,
  vx: 0,
  vy: 0,
}
for (let i = 0; i < 20; i++) frame(sea)
assert.equal(sea.ground, true)
assert.equal(sea.power, null)
frame(sea, [], ['x'])
assert.equal(sea.wildwaterActive, false, 'a non-swimmer cannot raise the sea')
assert.equal(flooded(sea), dryWater)

sea.power = 'tidecoat'
frame(sea, [], ['x'])
assert.equal(sea.wildwaterActive, true)
assert.equal(sea.music, PLUMBER_WILDWATER_MUSIC)
assert.ok(flooded(sea) > dryWater + 200, 'the wharves become a swim course')
assert.equal(
  sea.solidAt(highTide.steps[0]!.from, highTide.steps[0]!.row),
  SOLID_LEDGE,
)
for (let i = 0; i < 20; i++) frame(sea)
assert.equal(sea.mode, 'play', 'the pierhead stays dry')

// Swim and leap crane top to crane top with real input to the Pearl.
const pearlX = highTide.pearl.col * TILE + TILE / 2
let swam = false
for (let i = 0; i < 900 && sea.wildwaterActive; i++) {
  const held: ArcadeButton[] = ['up']
  if (sea.hero.x < pearlX - 3) held.push('right')
  else if (sea.hero.x > pearlX + 3) held.push('left')
  frame(sea, held)
  assert.equal(sea.mode, 'play')
  if (sea.solidAt(Math.floor(sea.hero.x / TILE), 20) === SOLID_WATER)
    swam = true
}
assert.ok(swam, 'she crossed flooded wharves')
assert.equal(sea.wildwaterActive, false)
assert.ok(sea.pearls.has('2-1'))
assert.equal(flooded(sea), dryWater, 'the tide goes back out')
for (let i = 0; i < 90; i++) frame(sea)
assert.equal(sea.mode, 'play')
assert.equal(sea.ground, true, 'she lands on the drained wharf')
frame(sea, [], ['x'])
assert.equal(sea.wildwaterActive, false)

// Drowning in the tide restores the dry wharves for a drowned.
const drowned = new PlumberRun(options, { customLevel: wharves })
frame(drowned)
drowned.hero = {
  x: highTide.tap.col * TILE + TILE / 2,
  y: highTide.tap.row * TILE - HERO_TALL,
  vx: 0,
  vy: 0,
}
for (let i = 0; i < 20; i++) frame(drowned)
drowned.power = 'tidecoat'
frame(drowned, [], ['x'])
assert.equal(drowned.wildwaterActive, true)
drowned.power = null
for (let i = 0; i < 120 && drowned.mode === 'play'; i++)
  frame(drowned, ['right'])
assert.notEqual(
  drowned.mode,
  'play',
  'losing the Tidecoat in the tide is fatal',
)
assert.equal(drowned.wildwaterActive, false)
assert.equal(flooded(drowned), dryWater)
console.log('Save the Plumber High Tide: OK')

const assembly = RUSTBOLT_KEEP.wildwater!
const factory = new PlumberRun(options, { customLevel: RUSTBOLT_KEEP })
frame(factory)
walkTo(factory, 35)
frame(factory, [], ['down'])
assert.ok(factory.activePipeRoom)
walkTo(factory, assembly.tap.col)
const foesBefore = factory.foes.length
assert.ok(foesBefore > 0)
frame(factory, [], ['x'])
assert.equal(factory.wildwaterActive, true)
assert.equal(factory.foes.length, 0)
assert.equal(factory.solidAt(38, 21), SOLID_BELT_RIGHT)
const crates = factory.platforms.filter((p) => p.kind === 'assembly')
assert.equal(crates.length, 3)
assert.notEqual(
  factory.platformAt(crates[0]!, 0).x,
  factory.platformAt(crates[0]!, 25).x,
)
walkTo(factory, 32)
frame(factory, [], ['down'])
assert.equal(factory.activePipeRoom, undefined)
for (let i = 0; i < 8; i++) frame(factory)
for (const crate of crates) {
  for (let i = 0; i < 100; i++) {
    const target = factory.platformAt(crate, factory.tick + 1).x + crate.w / 2
    const error = target - factory.hero.x - factory.hero.vx * 5
    const held: ArcadeButton[] = ['a']
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    frame(factory, held, i === 0 ? ['a'] : [])
    assert.equal(factory.mode, 'play')
    if (factory.ground && Math.abs(factory.hero.y + HERO_TALL - crate.y) < 0.1)
      break
  }
  assert.equal(factory.hero.y + HERO_TALL, crate.y)
  frame(factory, [], ['x'])
  assert.equal(crate.sign, 0, 'X secures the crate stack')
}
for (let i = 0; i < 80 && factory.wildwaterActive; i++) {
  const target = assembly.pearl.col * TILE + TILE / 2
  const error = target - factory.hero.x
  frame(factory, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
}
assert.ok(factory.pearls.has('1-f'))
assert.equal(factory.wildwaterActive, false)
assert.equal(
  factory.platforms.some((p) => p.kind === 'assembly'),
  false,
)
assert.notEqual(factory.solidAt(38, 21), SOLID_BELT_RIGHT)
assert.equal(factory.foes.length, foesBefore)
assert.equal(factory.save, undefined)
assert.deepEqual(
  readPlumberFile({
    ...saved,
    slots: [{ ...saved.slots[0], pearls: ['1-f', '1-h', 'invalid'] }],
  }).slots[0]?.pearls,
  ['1-f', '1-h'],
)
console.log('Save the Plumber Assembly Line: OK')

const towerDef = CAMPAIGN.find((course) => course.code === '1-4')!
const tilt = towerDef.wildwater!
const ramp = tilt.tilt!
const tower = new PlumberRun(options, { customLevel: towerDef })
frame(tower)
for (const tile of ramp.ramps)
  assert.equal(tower.solidAt(tile.col, tile.row), 0)
walkTo(tower, 7)
frame(tower, [], ['down'])
assert.ok(tower.activePipeRoom)
walkTo(tower, tilt.tap.col)
frame(tower, [], ['x'])
assert.equal(tower.wildwaterActive, true)
assert.equal(tower.music, PLUMBER_WILDWATER_MUSIC)
for (const tile of ramp.ramps)
  assert.equal(tower.solidAt(tile.col, tile.row), SOLID_SLOPE_UP)
const roller = tower.foes.find(
  (foe) => foe.homeX === ramp.roller.col * TILE + TILE / 2,
)!
assert.ok(roller)
let rolled = false
for (let i = 0; i < 400 && roller.state !== 'gone'; i++) {
  frame(tower)
  if (roller.vx < -2) rolled = true
}
assert.ok(rolled, 'the pumpbug accelerates downhill')
assert.equal(roller.state, 'gone', 'the roller exits into the drain')
walkTo(tower, 28)
frame(tower, [], ['down'])
assert.equal(tower.activePipeRoom, undefined)
for (let i = 0; i < 8; i++) frame(tower)
let climbed = false
for (let i = 0; i < 120 && tower.wildwaterActive; i++) {
  frame(tower, ['right'])
  assert.equal(tower.mode, 'play')
  if (
    tower.ground &&
    tower.hero.y + HERO_TALL < 20 * TILE &&
    tower.hero.y + HERO_TALL > 18 * TILE
  )
    climbed = true
}
assert.ok(climbed, 'the slope carries walking input upward without jumping')
assert.ok(tower.pearls.has('1-4'))
assert.equal(tower.wildwaterActive, false)
for (const tile of ramp.ramps)
  assert.equal(tower.solidAt(tile.col, tile.row), 0)
assert.ok(!tower.foes.includes(roller))
assert.equal(tower.hero.y + HERO_TALL, 18 * TILE)
assert.equal(tower.save, undefined)
assert.deepEqual(
  readPlumberFile({
    ...saved,
    slots: [{ ...saved.slots[0], pearls: ['1-4', '1-f', 'invalid'] }],
  }).slots[0]?.pearls,
  ['1-4', '1-f'],
)
console.log('Save the Plumber Tower Tilt: OK')

const canopies = CAMPAIGN.find((course) => course.code === '3-3')!
const lights = canopies.wildwater!
assert.equal(lights.name, 'Lights On')
assert.ok(WILDWATER_COURSE_CODES.includes('3-3'))
const canopyStage = parseStage(canopies)
assert.equal(canopyStage.doors.length, 2)
assert.equal(canopyStage.doors[0]?.col, 8)
assert.equal(canopyStage.doors[1]?.col, 37)
const canopyRun = new PlumberRun(options, { customLevel: canopies })
frame(canopyRun)
assert.ok(canopyRun.darknessActive)
assert.deepEqual(
  canopyRun.fireflies.slice(0, 6).map((swarm) => swarm.count),
  [3, 3, 3, 4, 3, 1],
)
const falseSwarm = canopyRun.fireflies.find((swarm) => swarm.count === 4)!
assert.equal(
  canopyRun.solidAt(falseSwarm.col, 23),
  0,
  'the four-firefly swarm is over an open pit',
)
assert.ok(
  canopyRun.fireflies.some(
    (swarm) =>
      swarm.count === 1 &&
      swarm.blue &&
      swarm.col === CANOPY_TREETOP.firefly.col,
  ),
  'the blue firefly marks the treetop secret',
)
walkTo(canopyRun, 8)
frame(canopyRun, [], ['down'])
assert.ok(canopyRun.activePipeRoom)
walkTo(canopyRun, lights.tap.col)
for (const step of lights.steps)
  assert.equal(canopyRun.solidAt(step.from, step.row), 0)
frame(canopyRun, [], ['x'])
assert.ok(canopyRun.wildwaterActive)
assert.equal(canopyRun.darknessActive, false)
for (const step of lights.steps)
  assert.equal(canopyRun.solidAt(step.from, step.row), SOLID_LEDGE)
assert.ok(lights.hares?.length, 'Lights On has sleeping spring hares')
for (const hare of lights.hares)
  assert.ok(
    canopyRun.foes.some(
      (foe) =>
        foe.kind === 'spring-hare' &&
        foe.x === (hare.col + 0.5) * TILE &&
        foe.y === (hare.row + 1) * TILE,
    ),
    'Lights On wakes the sleeping spring hares',
  )
climbLightsOn(canopyRun, lights.steps, lights.pearl)
assert.ok(canopyRun.pearls.has('3-3'))
assert.equal(canopyRun.wildwaterActive, false)
assert.ok(canopyRun.darknessActive)
for (const step of lights.steps)
  assert.equal(canopyRun.solidAt(step.from, step.row), 0)
for (let i = 0; i < 60; i++) frame(canopyRun)
walkTo(canopyRun, 37)
frame(canopyRun, [], ['down'])
assert.equal(canopyRun.activePipeRoom, undefined)
assert.equal(canopyRun.deaths, 0)
assert.deepEqual(
  readPlumberFile({
    ...saved,
    slots: [{ ...saved.slots[0], pearls: ['3-3', 'invalid'] }],
  }).slots[0]?.pearls,
  ['3-3'],
)
console.log('Save the Plumber Firefly Canopies Lights On: OK')

const conservatory = CAMPAIGN.find((course) => course.code === '3-4')!
const spin = conservatory.wildwater!
const glassRoom = CONSERVATORY_GREENHOUSE
assert.equal(spin.name, 'Greenhouse Spin')
assert.ok(WILDWATER_COURSE_CODES.includes('3-4'))
assert.deepEqual(spin.spin, glassRoom.spin, 'the square room turns')
const greenhouseRun = new PlumberRun(options, { customLevel: conservatory })
greenhouseRun.mode = 'play'
frame(greenhouseRun)
const inRoom = (platform: { baseX: number }) =>
  platform.baseX >= glassRoom.left * TILE &&
  platform.baseX <= glassRoom.right * TILE
const planters = greenhouseRun.platforms.filter(
  (platform) => platform.kind === 'planter' && inRoom(platform),
)
assert.equal(planters.length, 3)
assert.notDeepEqual(
  greenhouseRun.platformAt(planters[0]!, 0),
  greenhouseRun.platformAt(planters[0]!, 45),
  'planters swing on their chains before the tap',
)
// The real-input route: tap, the quarter turn, the planter stair, the shelf
// and the Pearl, the turn back and out of the pipe.
const turn = driveGreenhouseSpin(greenhouseRun)
assert.equal(turn.turnFrames, GREENHOUSE_TURN_TICKS, 'the turn plays out')
assert.deepEqual(
  turn.stairs,
  glassRoom.stairs.map(({ col, row }) => ({ x: col, y: row })),
  'the turned planters hang as a stair from the floor',
)
assert.equal(turn.ridden.size, 3, 'she climbs each stair planter')
assert.equal(turn.shelfFeet, glassRoom.shelf.row * TILE, 'the trellis shelf')
assert.ok(turn.pearl && greenhouseRun.pearls.has('3-4'))
assert.equal(turn.returnTurnFrames, GREENHOUSE_TURN_TICKS, 'it turns back')
assert.equal(greenhouseRun.wildwaterActive, false)
assert.equal(greenhouseRun.greenhouseTurned, false)
for (const planter of planters)
  assert.notDeepEqual(
    greenhouseRun.platformAt(planter, 0),
    greenhouseRun.platformAt(planter, 45),
    'back home, the planters swing again',
  )
assert.ok(turn.out, 'out of the pipe')
assert.equal(greenhouseRun.deaths, 0)
console.log('Save the Plumber Greenhouse Spin planters: OK')

const archiveDef = CAMPAIGN.find((course) => course.code === '8-2')!
const archiveWild = archiveDef.wildwater!
assert.equal(archiveWild.name, 'Archives Open')
assert.ok(WILDWATER_COURSE_CODES.includes(archiveDef.code))

function atArchiveTap() {
  // A localized checkpoint-style entry isolates the drawer climb from the
  // inherited approach. Every activation and jump uses controller input.
  const run = new PlumberRun(options, {
    customLevel: {
      ...archiveDef,
      rows: archiveDef.rows.map((line, row) => {
        const clean = line.replace('@', '.')
        const col = archiveWild.tap.col
        return row === archiveWild.tap.row - 1
          ? clean.slice(0, col) + '@' + clean.slice(col + 1)
          : clean
      }),
    },
  })
  frame(run)
  for (let i = 0; i < 60 && !run.ground; i++) frame(run)
  assert.ok(run.ground)
  for (const step of archiveWild.steps)
    for (let col = step.from; col <= step.to; col++)
      assert.equal(run.solidAt(col, step.row), 0, 'drawer starts closed')
  frame(run, [], ['x'])
  assert.equal(run.wildwaterActive, true)
  for (const step of archiveWild.steps)
    for (let col = step.from; col <= step.to; col++)
      assert.equal(run.solidAt(col, step.row), SOLID_LEDGE)
  return run
}

const archives = atArchiveTap()
for (const [col, row] of [
  [35, 18],
  [39, 15],
  [43, 12],
] as const)
  jumpTo(archives, col, row)
const archiveTarget = archiveWild.pearl.col * TILE + TILE / 2
for (let i = 0; i < 100 && archives.wildwaterActive; i++) {
  const held: ArcadeButton[] = ['a']
  const error = archiveTarget - archives.hero.x - archives.hero.vx * 5
  if (error > 3) held.push('right')
  if (error < -3) held.push('left')
  frame(archives, held, i === 0 ? ['a'] : [])
}
assert.ok(archives.pearls.has('8-2'), 'drawer staircase reaches the Pearl')
assert.equal(archives.wildwaterActive, false)
assert.equal(archives.deaths, 0)
for (const step of archiveWild.steps)
  for (let col = step.from; col <= step.to; col++)
    assert.equal(archives.solidAt(col, step.row), 0, 'drawer retracts')
const archiveRetry = atArchiveTap()
;(archiveRetry as unknown as { die(): void }).die()
assert.equal(archiveRetry.wildwaterActive, false)
for (const step of archiveWild.steps)
  assert.equal(archiveRetry.solidAt(step.from, step.row), 0)
assert.ok(
  readPlumberFile({
    ...saved,
    slots: [{ ...saved.slots[0], pearls: ['8-2'] }],
  }).slots[0]?.pearls?.includes('8-2'),
)
console.log('Save the Plumber Archives Open drawer staircase: OK')

const archiveBooths = [
  [65, 16, 'springstep'],
  [108, 16, 'bottled-storm'],
  [158, 13, 'pocket-lift'],
  [208, 13, 'sailwing'],
  [275, 16, 'ballast'],
  [315, 16, 'tidecoat'],
  [365, 20, 'bellows'],
] as const
const boothRun = new PlumberRun(options, { customLevel: archiveDef })
let priorPower: typeof boothRun.power = null
for (const [col, row, kind] of archiveBooths) {
  const pickup = boothRun.pickups.find(
    (item) => Math.floor(item.x / TILE) === col && item.kind === kind,
  )
  assert.ok(pickup, `the ${kind} booth is stocked`)
  // Localized entry on the same dry platform, then walk into the booth.
  boothRun.hero = {
    x: (col - 1.5) * TILE,
    y: (row + 1) * TILE - HERO_TALL,
    vx: 0,
    vy: 0,
  }
  for (let i = 0; i < 60 && !pickup.taken; i++) frame(boothRun, ['right'])
  assert.ok(pickup.taken, `walk into the ${kind} booth`)
  assert.equal(boothRun.power, kind)
  assert.equal(boothRun.reserve, priorPower)
  assert.equal(boothRun.deaths, 0)
  priorPower = kind
}
console.log('Save the Plumber Pump Archives seven power booths: OK')

// Mid-course reading room: ordinary walking claims a safe recovery flag,
// and the death/reload path preserves it. This is not the full course replay.
{
  const room = PUMP_READING_ROOM
  const run = new PlumberRun(options, { customLevel: archiveDef })
  const flagX = (room.checkpoint + 0.5) * TILE
  const flag = run.checkpoints.find((checkpoint) => checkpoint.x === flagX)
  assert.ok(flag, 'reading room recovery flag')
  assert.equal(flag.y, room.floor * TILE)
  assert.equal(flag.reached, false)
  for (let col = room.from; col <= room.to; col++) {
    assert.ok(run.solidAt(col, room.floor), 'reading room floor')
    assert.equal(run.solidAt(col, room.floor - 1), 0, 'clear walking band')
  }
  run.hero = {
    x: (room.from + 0.5) * TILE,
    y: room.floor * TILE - HERO_TALL,
    vx: 0,
    vy: 0,
  }
  frame(run)
  walkTo(run, room.checkpoint)
  assert.ok(flag.reached, 'walk through the reading room checkpoint')
  assert.equal(run.deaths, 0)
  ;(run as unknown as { die(): void }).die()
  for (let i = 0; i < 400 && run.mode !== 'play'; i++) frame(run)
  assert.equal(run.mode, 'play')
  assert.equal(run.deaths, 1)
  assert.ok(Math.abs(run.hero.x - flagX) <= TILE)
  assert.equal(run.hero.y + HERO_TALL, room.floor * TILE)
  assert.ok(
    run.checkpoints.find((checkpoint) => checkpoint.x === flagX)?.reached,
  )
  console.log('Pump Archives reading room: safe walk and checkpoint recovery')
}

// Final six-booth stock sequence: the sixth cabinet is visibly broken,
// never generates a power pickup, and leaves the banked Bellows available.
{
  const run = new PlumberRun(options, { customLevel: archiveDef })
  const row = PUMP_FINAL_BOOTH_ROW
  const expected = [
    'springstep',
    'bottled-storm',
    'pocket-lift',
    'bellows',
    'tidecoat',
  ] as const
  assert.equal(PUMP_FINAL_BOOTHS.length, 6)
  const broken = PUMP_FINAL_BOOTHS[5]!
  assert.equal(broken.stock, null)
  assert.equal(archiveDef.rows[row]![broken.col], '.')
  assert.ok(
    !run.pickups.some((item) => Math.floor(item.x / TILE) === broken.col),
  )
  run.hero = {
    x: 446.5 * TILE,
    y: (row + 1) * TILE - HERO_TALL,
    vx: 0,
    vy: 0,
  }
  for (const [index, kind] of expected.entries()) {
    const booth = PUMP_FINAL_BOOTHS[index]!
    const pickup = run.pickups.find(
      (item) => Math.floor(item.x / TILE) === booth.col && item.kind === kind,
    )
    assert.ok(pickup, 'stocked final booth')
    for (let tick = 0; tick < 90 && !pickup.taken; tick++) frame(run, ['right'])
    assert.ok(pickup.taken)
    assert.equal(run.power, kind)
    assert.equal(run.deaths, 0)
  }
  assert.equal(run.reserve, 'bellows')
  walkTo(run, broken.col)
  assert.equal(run.power, 'tidecoat')
  assert.equal(run.reserve, 'bellows')
  assert.equal(run.deaths, 0)
  console.log('Pump Archives final six booths: five pickups and broken Bellows')
}
