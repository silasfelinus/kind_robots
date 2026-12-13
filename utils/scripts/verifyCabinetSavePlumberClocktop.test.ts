import assert from 'node:assert/strict'
import {
  CLOCKTOP_STOPS,
  CLOCKTOP_WHEEL,
  WILDWATER_COURSE_CODES,
  TILE,
  WORLD_FOUR,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import { emptyInput } from '../arcade/types'
import { frame, walkTo } from './savePlumberCanopiesRoute'

const wheel = CLOCKTOP_WHEEL
const def = WORLD_FOUR.find((course) => course.code === '4-4')!
assert.equal(def.name, 'Clocktop Big Wheel')
assert.equal(def.clockWheel, wheel)
const stage = parseStage(def)
assert.equal(stage.gate, wheel.insert + wheel.width)
assert.deepEqual(
  stage.spawns
    .filter((spawn) => spawn.kind === 'gear')
    .map((spawn) => [spawn.col, spawn.row]),
  [[wheel.col, wheel.row - 1]],
)
assert.ok(
  stage.spawns.some(
    (spawn) =>
      spawn.kind === 'checkpoint' &&
      spawn.col === wheel.col &&
      spawn.row === wheel.dockRow - 1,
  ),
)

// Local encounter fixture: keep the authored chamber and all collision,
// relocating only the initial spawn to its boarding floor. This is not a
// connected castle replay and never injects a rider or checkpoint.
const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  {
    customLevel: {
      ...def,
      rows: def.rows.map((line, row) => {
        const clean = line.replace('@', '.')
        return row === 20
          ? clean.slice(0, wheel.col) + '@' + clean.slice(wheel.col + 1)
          : clean
      }),
    },
  },
)
for (let i = 0; i < 70; i++) run.update(emptyInput())
assert.equal(run.mode, 'play')
const decks = run.platforms.filter((deck) => deck.kind === 'gondola')
assert.equal(decks.length, wheel.count)
const deck = decks[0]!
const bottom = run.platformAt(deck, 0)
const top = run.platformAt(deck, wheel.period / 2)
assert.equal(bottom.y - top.y, wheel.radiusY * 2 * TILE)
assert.ok(Math.abs(bottom.x - top.x) < 0.01)
assert.deepEqual(run.platformAt(deck, 0), bottom)
const target = (wheel.col + 0.5) * TILE
let boarded = false
let highest = 21 * TILE
for (let i = 0; i < 1800 && run.mode === 'play'; i++) {
  const input = emptyInput()
  if (!run.riding || run.riding.kind !== 'gondola') {
    const error = target - run.hero.x - run.hero.vx * 4
    input.held.right = error > 3
    input.held.left = error < -3
    if (run.ground) {
      input.pressed.a = true
      input.held.a = true
    } else input.held.a = run.hero.vy < 0
  }
  run.update(input)
  if (run.riding?.kind === 'gondola') boarded = true
  if (boarded) highest = Math.min(highest, run.hero.y + HERO_TALL)
  if (run.checkpoints.some((flag) => flag.x === target && flag.reached)) break
}
assert.ok(boarded, 'board a moving gondola using jump input')
assert.ok(highest <= (wheel.dockRow + 2) * TILE, 'ride near the top')
assert.ok(
  run.checkpoints.some((flag) => flag.x === target && flag.reached),
  'reach the upper dock checkpoint by riding',
)
assert.equal(run.deaths, 0)
console.log('Clocktop Big Wheel: real-input gondola ride and upper dock')

// The wheel's hub is an optional stop below the upper dock. Start a local
// encounter at that dock and step off its lip, then steer into the hub.
const hub = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  {
    customLevel: {
      ...def,
      rows: def.rows.map((line, row) => {
        const clean = line.replace('@', '.')
        const start = wheel.col + 2
        return row === wheel.dockRow - 1
          ? clean.slice(0, start) + '@' + clean.slice(start + 1)
          : clean
      }),
    },
  },
)
for (let i = 0; i < 70; i++) hub.update(emptyInput())
assert.equal(hub.gear?.taken, false)
let leftDock = false
for (let i = 0; i < 900 && !hub.gear?.taken; i++) {
  const input = emptyInput()
  if (hub.hero.y + HERO_TALL > (wheel.dockRow + 1) * TILE) leftDock = true
  if (!leftDock) {
    input.held.right = true
  } else {
    const error = target - hub.hero.x - hub.hero.vx * 4
    input.held.right = error > 3
    input.held.left = error < -3
    if (hub.ground && hub.hero.y + HERO_TALL > wheel.row * TILE) {
      input.pressed.a = true
      input.held.a = true
    } else if (hub.hero.vy < 0) input.held.a = true
  }
  hub.update(input)
}
assert.ok(leftDock, 'steps down from the upper dock')
assert.ok(hub.gear?.taken, 'ordinary inputs reach the hub Gear')
assert.ok(hub.gears.has(def.code))
assert.equal(hub.deaths, 0)
console.log('Clocktop Big Wheel: optional hub Gear reached from the dock')

// Start at the entrance to the actual castle arena and let ordinary pilot
// button frames earn the first hit. Neither boss HP nor timers are injected.
const arena = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  {
    customLevel: {
      ...def,
      rows: def.rows.map((line, row) => {
        const clean = line.replace('@', '.')
        const start = stage.gate! - 2
        return row === 20
          ? clean.slice(0, start) + '@' + clean.slice(start + 1)
          : clean
      }),
    },
  },
)
for (let i = 0; i < 70; i++) arena.update(emptyInput())
assert.equal(arena.autopilot, false)
const pilot = arena as unknown as {
  pilotInput(): ReturnType<typeof emptyInput>
}
const firstChimes = new Set<number>()
let firstSwing = false
let secondSwing = false
let observedRewind = false
let previousRewinds = 0
let rollerMoved = false
for (let i = 0; i < 18000 && arena.mode !== 'over'; i++) {
  arena.update(pilot.pilotInput())
  const boss = arena.boss
  if (!arena.locked || !boss) continue
  if (boss.hp === 3 && boss.state === 'tell')
    firstChimes.add(arena.duchessChimes)
  if (boss.hp === 3 && boss.state === 'burst') {
    assert.equal(arena.duchessChimes, 4)
    firstSwing = true
  }
  if (boss.hp === 2 && boss.state === 'tell' && arena.duchessChimes < 3)
    rollerMoved ||= arena.foes.some(
      (foe) =>
        foe.kind === 'rivet-roller' &&
        foe.homeX > (stage.gate! + 3) * TILE &&
        foe.state !== 'gone' &&
        Math.abs(foe.x - foe.homeX) > 1,
    )
  if (arena.duchessRewinds > previousRewinds) {
    assert.equal(boss.hp, 2)
    assert.equal(boss.state, 'tell')
    assert.equal(arena.duchessChimes, 3)
    const rollers = arena.foes.filter(
      (foe) =>
        foe.kind === 'rivet-roller' &&
        foe.homeX > (stage.gate! + 3) * TILE &&
        foe.state !== 'gone',
    )
    assert.ok(rollers.length > 0)
    assert.ok(rollers.every((foe) => foe.x === foe.homeX))
    previousRewinds = arena.duchessRewinds
    observedRewind = true
  }
  if (boss.hp === 2 && boss.state === 'burst') {
    assert.equal(arena.duchessChimes, 4)
    secondSwing = true
    break
  }
}
assert.ok(firstSwing, 'the first swing follows the warnings')
assert.deepEqual([...firstChimes], [0, 1, 2, 3])
assert.ok(rollerMoved, 'a live clockwork roller moves before the rewind')
assert.ok(observedRewind, 'earned phase two rewinds its arena rollers')
assert.ok(secondSwing, 'the second phase keeps its fourth-chime swing')
console.log('Tick-Tock Duchess: four counted chimes and phase-two rewind')

// Continue the earned arena attempt into the third phase. The released
// wheel must be real moving collision decks, not a decorative animation.
let finaleSeen = false
for (let i = 0; i < 18000 && arena.mode !== 'over'; i++) {
  arena.update(pilot.pilotInput())
  if (arena.boss?.hp === 1 && arena.locked) {
    finaleSeen = true
    break
  }
}
assert.ok(finaleSeen, 'ordinary input earns the final phase')
const finaleDecks = arena.platforms.filter((deck) => deck.finaleOrbit)
assert.equal(finaleDecks.length, 4)
const free = finaleDecks[0]!
const orbit = free.finaleOrbit!
const lower = arena.platformAt(free, orbit.started)
const upper = arena.platformAt(free, orbit.started + orbit.period / 2)
assert.equal(lower.y - upper.y, 2 * orbit.radiusY)
assert.ok(orbit.period < wheel.period)
const before = finaleDecks.map((deck) => [deck.x, deck.y])
for (let i = 0; i < 12; i++) arena.update(emptyInput())
assert.notDeepEqual(
  finaleDecks.map((deck) => [deck.x, deck.y]),
  before,
)
assert.equal(arena.platforms.filter((deck) => deck.finaleOrbit).length, 4)
console.log('Tick-Tock Duchess: earned phase three releases moving wheel decks')

// Localized Clock Stops encounter; only the spawn is relocated.
{
  const wild = def.wildwater!
  assert.equal(wild.name, 'Clock Stops')
  assert.ok(WILDWATER_COURSE_CODES.includes(def.code))
  const frozen = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    {
      customLevel: {
        ...def,
        rows: def.rows.map((line, row) => {
          const clean = line.replace('@', '.')
          const col = CLOCKTOP_STOPS.tap.col
          return row === 20
            ? clean.slice(0, col) + '@' + clean.slice(col + 1)
            : clean
        }),
      },
    },
  )
  for (let i = 0; i < 70; i++) frame(frozen)
  frame(frozen, [], ['x'])
  assert.ok(frozen.clockStopped)
  const foes = frozen.foes.map((foe) => [foe.x, foe.y, foe.timer])
  const gondolas = frozen.platforms.filter((p) => p.kind === 'gondola')
  const decks = gondolas.map((p) => [p.x, p.y])
  for (let i = 0; i < 90; i++) frame(frozen)
  assert.deepEqual(
    frozen.foes.map((foe) => [foe.x, foe.y, foe.timer]),
    foes,
  )
  assert.deepEqual(
    gondolas.map((p) => [p.x, p.y]),
    decks,
  )
  const target = frozen.platforms.find(
    (p) =>
      p.kind === 'frozen' &&
      Math.abs(p.x + p.w / 2 - (wild.pearl.col + 0.5) * TILE) < 1,
  )!
  assert.ok(target)
  walkTo(frozen, wild.pearl.col - 2)
  for (let i = 0; i < 240 && frozen.wildwaterActive; i++) {
    const input = emptyInput()
    const error = target.x + target.w / 2 - frozen.hero.x - frozen.hero.vx * 4
    input.held.right = error > 3
    input.held.left = error < -3
    if (frozen.ground) input.pressed.a = true
    input.held.a = input.pressed.a || frozen.hero.vy < 0
    frozen.update(input)
  }
  assert.ok(frozen.clockStopLandings > 0)
  assert.ok(frozen.pearls.has(def.code))
  assert.equal(frozen.clockStopped, false)
  assert.equal(
    frozen.platforms.some((p) => p.kind === 'frozen'),
    false,
  )
  for (let i = 0; i < 12; i++) frame(frozen)
  assert.notDeepEqual(
    gondolas.map((p) => [p.x, p.y]),
    decks,
  )
  assert.equal(frozen.deaths, 0)
}
console.log('Clock Stops: frozen machinery, enemy platform, Pearl and restart')
