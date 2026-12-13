import assert from 'node:assert/strict'
import {
  BIG_TOP_RIGGING,
  GEAR_COURSE_CODES,
  RIGGING_ACT_FLOOR,
  RIGGING_ACT_LAYOUT,
  RIGGING_ACT_START,
  RIGGING_FINALE,
  RIGGING_HIGH_WIRE,
  RIGGING_NODE_ID,
  RIGGING_POLE,
  RIGGING_TIERS,
  RIGGING_TRAPEZE,
  TILE,
  WILDWATER_COURSE_CODES,
  enclosedPipeRooms,
  optionalCourseAtNode,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput } from '../arcade/types'
import { feetRow, frame, jumpTo, walkTo } from './savePlumberCanopiesRoute'

const def = BIG_TOP_RIGGING
assert.equal(optionalCourseAtNode(RIGGING_NODE_ID), def)
const stage = parseStage(def)
assert.equal(stage.rows, 36)
assert.equal(RIGGING_ACT_START, RIGGING_POLE.start + RIGGING_POLE.width)
assert.equal(stage.cols, RIGGING_FINALE.from + RIGGING_FINALE.width)
assert.equal(def.rows[RIGGING_ACT_FLOOR - 1]!.indexOf('G'), RIGGING_FINALE.goal)
assert.equal(def.rows.filter((line) => line.includes('G')).length, 1)
assert.equal(stage.doors.length, 2)
assert.ok(
  enclosedPipeRooms(stage).some(
    (room) => room.left === RIGGING_POLE.start * TILE,
  ),
)
assert.ok(GEAR_COURSE_CODES.includes(def.code))
const wire = RIGGING_HIGH_WIRE
assert.deepEqual(
  stage.spawns.filter((s) => s.kind === 'gear').map((s) => [s.col, s.row]),
  [[wire.gear, wire.row - 1]],
)
const actSprings = RIGGING_ACT_LAYOUT.reduce((n, act) => n + act.depth, 0)
assert.ok(actSprings >= 24, 'the pacing acts add at least 24 more climbs')
assert.equal(
  stage.spawns.filter((s) => s.kind === 'springstep').length,
  4 + actSprings,
)
assert.equal(RIGGING_TIERS[0]!.floor - RIGGING_TIERS.at(-1)!.floor, 24)
const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)
for (let i = 0; i < 70; i++) run.update(emptyInput())
assert.equal(run.mode, 'play')
const first = RIGGING_TIERS[0]!
const spring = run.springs.find((s) => s.x === (first.spring + 0.5) * TILE)!
assert.ok(spring.ballastSensitive)
walkTo(run, 5.5)
assert.equal(run.power, 'ballast')
walkTo(run, first.spring + 0.5)
assert.equal(run.ground, true, 'boots flatten the spring without bouncing')
assert.equal(spring.squash, 0)
walkTo(run, first.light + 0.5)
assert.equal(run.power, 'springstep')
let bounced = false
for (let i = 0; i < 120 && run.mode === 'play'; i++) {
  frame(run, ['left'])
  if (Number(spring.squash) === 12 && run.hero.vy < 0) {
    bounced = true
    break
  }
}
assert.ok(bounced, 'lighter power launches the trampoline')
const target = (RIGGING_TIERS[1]!.from + 2.5) * TILE
for (let i = 0; i < 140 && run.mode === 'play'; i++) {
  const error = target - run.hero.x - run.hero.vx * 5
  frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
  if (
    run.ground &&
    Math.abs(run.hero.y + HERO_TALL - RIGGING_TIERS[1]!.floor * TILE) < 2
  )
    break
}
assert.ok(run.hero.x >= RIGGING_TIERS[1]!.from * TILE)
assert.ok(run.ground)
assert.equal(
  Math.round((run.hero.y + HERO_TALL) / TILE),
  RIGGING_TIERS[1]!.floor,
)
assert.equal(run.deaths, 0)
console.log(
  'Big Top Rigging: boots suppress bounce, light power reaches the next tier',
)

// Continue the same live attempt through the other three rising tiers.
// No repositioning or checkpoint injection is used for this connected clear.
for (let i = 1; i < RIGGING_TIERS.length - 1; i++) {
  const tier = RIGGING_TIERS[i]!
  const next = RIGGING_TIERS[i + 1]!
  if (i === 2) {
    const pole = RIGGING_POLE
    walkTo(run, pole.entry + 0.5)
    frame(run, [], ['down'])
    assert.equal(run.hero.x, (pole.exit + 0.5) * TILE)
    assert.ok(run.activePipeRoom, 'enters the sealed tent pole')
    walkTo(run, pole.start + 3.5)
    assert.equal(feetRow(run), pole.floor)
    walkTo(run, pole.exit + 0.5)
    frame(run, [], ['down'])
    assert.equal(run.hero.x, (pole.entry + 0.5) * TILE)
    assert.equal(run.activePipeRoom, undefined)
    assert.equal(feetRow(run), tier.floor)
    assert.deepEqual(run.cleared, [])
  }
  const trampoline = run.springs.find(
    (s) => s.x === (tier.spring + 0.5) * TILE,
  )!
  let launched = false
  for (let tick = 0; tick < 300 && run.mode === 'play'; tick++) {
    frame(run, ['right'])
    if (trampoline.squash === 12 && run.hero.vy < 0) {
      launched = true
      break
    }
  }
  assert.ok(launched, 'launches from tier ' + i)
  const destination = (next.from + 2.5) * TILE
  for (let tick = 0; tick < 180 && run.mode === 'play'; tick++) {
    const error = destination - run.hero.x - run.hero.vx * 5
    frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
    if (run.ground && feetRow(run) === next.floor) break
  }
  assert.ok(run.ground, 'lands at tier ' + (i + 1))
  assert.equal(feetRow(run), next.floor)
}
walkTo(run, wire.gear + 0.5)
assert.ok(jumpTo(run, wire.gear + 0.5, wire.row))
assert.ok(run.gear?.taken, 'connected climb reaches the high-wire Gear')
assert.deepEqual(run.cleared, [], 'the summit no longer ends the course')
console.log('Big Top Rigging: connected five-tier climb and high-wire Gear')

// Same live attempt: hop onto the tent pole's roof, then cross every pacing
// act on ordinary inputs: walk off each staircase of sandbag ledges, take
// the Ballast Boots (a heavy step that flattens trampolines), switch back to
// light power and bounce up each tier to the high rigging.
assert.ok(jumpTo(run, RIGGING_POLE.start + 2.5, RIGGING_POLE.top))
walkTo(run, RIGGING_ACT_START + 2.5)
assert.equal(feetRow(run), RIGGING_ACT_FLOOR)
let heavySteps = 0
for (const act of RIGGING_ACT_LAYOUT) {
  assert.ok(run.hero.x >= act.start * TILE, act.name + ' entered')
  assert.equal(feetRow(run), RIGGING_ACT_FLOOR, act.name + ' starts high')
  const bottom = act.steps.at(-1)!
  walkTo(run, act.tiers[0]!.from + 1.5)
  assert.equal(feetRow(run), bottom.floor, act.name + ' reaches the sawdust')
  walkTo(run, act.boots + 0.5)
  assert.equal(run.power, 'ballast', act.name + ' boots')
  heavySteps++
  act.tiers.forEach((tier, k) => {
    const trampoline = run.springs.find(
      (s) => s.x === (tier.spring + 0.5) * TILE,
    )!
    assert.ok(trampoline.ballastSensitive)
    let launched = false
    for (let tick = 0; tick < 300 && run.mode === 'play'; tick++) {
      frame(run, ['right'])
      if (trampoline.squash === 12 && run.hero.vy < 0) {
        launched = true
        break
      }
    }
    assert.ok(launched, `${act.name}: launches from tier ${k}`)
    assert.equal(run.power, 'springstep')
    const next = act.tiers[k + 1]
    const landing = next ? next.from : act.end + 1
    const floor = next ? next.floor : RIGGING_ACT_FLOOR
    const destination = (landing + 2.5) * TILE
    for (let tick = 0; tick < 180 && run.mode === 'play'; tick++) {
      const error = destination - run.hero.x - run.hero.vx * 5
      frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
      if (run.ground && feetRow(run) === floor) break
    }
    assert.ok(run.ground, `${act.name}: lands above tier ${k}`)
    assert.equal(feetRow(run), floor)
  })
  if (act.checkpoint)
    assert.ok(Math.abs(run.checkpoint.x / TILE - act.start - 3) < 2)
}
assert.equal(heavySteps, RIGGING_ACT_LAYOUT.length)
for (let tick = 0; tick < 600 && run.mode === 'play'; tick++)
  frame(run, ['right'])
assert.deepEqual(run.cleared, [def.code])
assert.equal(run.deaths, 0)
const clearSeconds = run.tick / 60
assert.ok(
  clearSeconds >= 120 && clearSeconds <= 240,
  `4-4 connected expert route: ${clearSeconds}s`,
)
console.log(
  `Big Top Rigging: connected ${RIGGING_ACT_LAYOUT.length}-act clear ${clearSeconds.toFixed(1)} s, ${stage.cols} columns, ${run.deaths} deaths`,
)

// Localized Tent Collapse witness: the tap drops a continuous bounce sheet.
{
  const wild = def.wildwater!
  const sheet = wild.tentCollapse!
  assert.equal(wild.name, 'Tent Collapse')
  assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
  const tent = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    { customLevel: def },
  )
  for (let tick = 0; tick < 70; tick++) frame(tent)
  tent.hero.x = (wild.tap.col + 0.5) * TILE
  tent.hero.y = sheet.row * TILE - HERO_TALL
  tent.hero.vx = 0
  tent.hero.vy = 0
  for (let tick = 0; tick < 10; tick++) frame(tent)
  assert.equal(
    tent.springs.some((s) => s.canvasWidth),
    false,
  )
  frame(tent, [], ['x'])
  assert.equal(tent.wildwaterActive, true)
  const canvas = tent.springs.find((s) => s.canvasWidth)!
  assert.equal(canvas.canvasWidth, (sheet.to - sheet.from + 1) * TILE)
  const pearlX = (wild.pearl.col + 0.5) * TILE
  let sprang = false
  for (let tick = 0; tick < 160 && tent.wildwaterActive; tick++) {
    const error = pearlX - tent.hero.x - tent.hero.vx * 5
    frame(tent, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
    if (canvas.squash === 12 && tent.hero.vy < 0) sprang = true
  }
  assert.ok(sprang, 'the fallen canvas launches the heroine')
  assert.ok(tent.pearls.has(def.code))
  assert.equal(tent.wildwaterActive, false)
  assert.equal(
    tent.springs.some((s) => s.canvasWidth),
    false,
  )
  assert.equal(tent.deaths, 0)
}

// Localized summit witness: start below the high wire, then use only inputs
// to jump to it. The connected climb is a separate acceptance requirement.
const summit = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  { customLevel: def },
)
for (let i = 0; i < 70; i++) summit.update(emptyInput())
summit.hero.x = (wire.gear + 0.5) * TILE
summit.hero.y = RIGGING_TIERS.at(-1)!.floor * TILE - HERO_TALL
summit.hero.vx = 0
summit.hero.vy = 0
for (let i = 0; i < 10; i++) frame(summit)
assert.equal(feetRow(summit), RIGGING_TIERS.at(-1)!.floor)
assert.equal(summit.gear?.taken, false, 'the ground route misses the Gear')
assert.ok(jumpTo(summit, wire.gear + 0.5, wire.row))
assert.ok(summit.gear?.taken, 'the high-wire jump collects the Gear')
assert.ok(summit.gears.has(def.code))
assert.equal(summit.deaths, 0)

// The trapeze is a real moving collision platform. A local midpoint
// encounter uses ordinary jump/steering input to board it and ride a swing.
{
  const swing = RIGGING_TRAPEZE
  const sounds: string[] = []
  const midpoint = new PlumberRun(
    {
      rng: () => 0.5,
      sound: { play: (cue) => sounds.push(cue) },
      demo: false,
      hiScore: 0,
    },
    {
      customLevel: {
        ...def,
        rows: def.rows.map((line, row) => {
          const clean = line.replace('@', '.')
          return row === RIGGING_TIERS[2]!.floor - 1
            ? clean.slice(0, swing.col) + '@' + clean.slice(swing.col + 1)
            : clean
        }),
      },
    },
  )
  for (let i = 0; i < 70; i++) frame(midpoint)
  const deck = midpoint.platforms.find((p) => p.kind === 'trapeze')!
  assert.ok(deck)
  const center = midpoint.platformAt(deck, 0)
  const right = midpoint.platformAt(deck, swing.period / 4)
  const left = midpoint.platformAt(deck, (swing.period * 3) / 4)
  assert.ok(right.x > center.x && center.x > left.x)
  assert.ok(right.y < center.y)
  assert.equal(right.y, left.y)
  const cycleEnd = midpoint.platformAt(deck, swing.period)
  assert.ok(Math.abs(cycleEnd.x - center.x) < 1e-9)
  assert.ok(Math.abs(cycleEnd.y - center.y) < 1e-9)
  let boarded = false
  for (let i = 0; i < 900 && midpoint.mode === 'play'; i++) {
    const input = emptyInput()
    const error = deck.x + deck.w / 2 - midpoint.hero.x - midpoint.hero.vx * 4
    input.held.right = error > 3
    input.held.left = error < -3
    if (midpoint.ground) input.pressed.a = true
    input.held.a = input.pressed.a || midpoint.hero.vy < 0
    midpoint.update(input)
    if (midpoint.riding === deck) {
      boarded = true
      break
    }
  }
  assert.ok(boarded, 'ordinary input boards the moving trapeze')
  const aboard = midpoint.hero.x
  sounds.length = 0
  let travelled = 0
  for (let i = 0; i < swing.period / 2; i++) {
    frame(midpoint)
    assert.equal(midpoint.riding, deck)
    travelled = Math.max(travelled, Math.abs(midpoint.hero.x - aboard))
  }
  assert.ok(travelled > TILE)
  assert.ok(sounds.includes('blip'), 'a chime marks the turn')
  assert.equal(midpoint.deaths, 0)
}
console.log('Big Top Rigging: rideable trapeze and endpoint chime')
