import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  CLOCK_SPIRE_HANDS,
  TILE,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { HERO_TALL, PlumberRun } from '../arcade/games/savePlumberPreview'
import type { ArcadeButton } from '../arcade/types'
import { feetRow, frame, pilotUntil } from './savePlumberCanopiesRoute'

const def = CAMPAIGN.find((stage) => stage.code === '7-4')!
assert.equal(def.name, 'Market Clock Spire')
assert.ok(def.trapezeGear)
assert.equal(parseStage(def).spawns.filter((s) => s.kind === 'gear').length, 1)
assert.ok(
  parseStage(def).spawns.some((s) => s.kind === 'checkpoint' && s.col === 266),
)

// Start in the existing sealed clock chamber to isolate the moving reward.
// The full map-to-map replay remains a separate acceptance requirement.
const run = new PlumberRun(
  { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
  {
    customLevel: {
      ...def,
      rows: def.rows.map((line, row) => {
        const clean = line.replace('@', '.')
        return row === 7 ? clean.slice(0, 185) + '@' + clean.slice(186) : clean
      }),
    },
  },
)
const deck = run.platforms.find((platform) => platform.trapeze)!
assert.ok(deck)
const gear = run.gear!
const initialX = gear.x
for (let i = 0; i < 60; i++) {
  frame(run)
  assert.equal(gear.x, deck.x + deck.w / 2)
  assert.equal(gear.y, deck.y - 10)
}
assert.ok(Math.abs(gear.x - initialX) > TILE)
assert.equal(gear.taken, false)

for (let i = 0; i < 300 && !gear.taken; i++) {
  const error = gear.x - run.hero.x
  frame(run, error > 3 ? ['right'] : error < -3 ? ['left'] : [])
}
assert.ok(gear.taken, 'ordinary movement catches the moving Gear')
assert.ok(run.gears.has(def.code))
assert.equal(run.deaths, 0)
console.log('Market Clock Spire: moving pendulum Gear and clock checkpoint')

const clock = CLOCK_SPIRE_HANDS
const wild = def.wildwater!
assert.equal(wild.name, 'Hands Move')
assert.deepEqual(wild.tap, clock.tap)
assert.deepEqual(wild.pearl, clock.pearl)
assert.equal(wild.clockHands?.hands.length, 2)
const stage = parseStage(def)
assert.ok(stage.solid[clock.tap.row * stage.cols + clock.tap.col])
assert.ok(clock.tap.row - clock.pearl.row > 8)

function atClock() {
  const run = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    {
      customLevel: {
        ...def,
        rows: def.rows.map((line, row) => {
          const clean = line.replace('@', '.')
          const col = clock.tap.col
          return row === clock.tap.row - 1
            ? clean.slice(0, col) + '@' + clean.slice(col + 1)
            : clean
        }),
      },
    },
  )
  for (let i = 0; i < 8; i++) frame(run)
  assert.equal(feetRow(run), clock.tap.row)
  assert.equal(run.platforms.filter((p) => p.clockHand).length, 0)
  return run
}

{
  const run = atClock()
  frame(run, ['a'], ['a'])
  let peak = run.hero.y
  for (let i = 0; i < 60; i++) {
    frame(run, ['a'])
    peak = Math.min(peak, run.hero.y)
  }
  assert.ok(peak + HERO_TALL / 2 > clock.pearl.row * TILE + 8)
  assert.ok(!run.pearls.has(def.code), 'ordinary jumping cannot reach Pearl')
}
{
  const run = atClock()
  frame(run, [], ['x'])
  assert.ok(run.wildwaterActive, 'turn the clock face tap')
  const hands = run.platforms.filter((p) => p.clockHand)
  assert.equal(hands.length, 2)
  const [minute, hour] = hands
  const initialHour = hour!.x
  const start = run.tick
  const riding = () => (run as unknown as { riding: unknown }).riding === minute
  for (let i = 0; i < 150 && !riding(); i++) {
    const error = minute!.x + minute!.w / 2 - run.hero.x - run.hero.vx * 5
    const held: ArcadeButton[] = ['a']
    if (error > 3) held.push('right')
    if (error < -3) held.push('left')
    frame(run, held, i === 0 ? ['a'] : [])
  }
  assert.ok(riding(), 'board the rotating minute hand by jumping')
  const boarded = minute!.y
  for (let i = 0; i < 360 && run.wildwaterActive; i++) frame(run)
  assert.ok(minute!.y < boarded - TILE * 3, 'the hand carried her upward')
  assert.notEqual(hour!.x, initialHour, 'the hour hand also turns')
  assert.ok(run.pearls.has(def.code), 'ride the clock hand to the Pearl')
  assert.equal(run.wildwaterActive, false)
  assert.equal(run.platforms.filter((p) => p.clockHand).length, 0)
  for (let i = 0; i < 180 && !run.ground; i++) frame(run)
  assert.equal(run.mode, 'play')
  assert.equal(run.deaths, 0)
  console.log(
    `Hands Move: ride the minute hand to the Pearl in ${((run.tick - start) / 60).toFixed(2)}s, no deaths`,
  )
}
{
  const run = atClock()
  frame(run, [], ['x'])
  assert.ok(run.platforms.some((p) => p.clockHand))
  run.hero.y = (run.stage.rows + 4) * TILE
  frame(run)
  assert.equal(run.mode, 'dying')
  assert.equal(run.wildwaterActive, false)
  assert.ok(!run.platforms.some((p) => p.clockHand), 'hands stop on death')
}

// Start just before the actual castle gate, then use controller frames through
// the three-phase encounter. No synthetic damage or boss state writes.
{
  const run = new PlumberRun(
    { rng: () => 0.5, sound: { play() {} }, demo: false, hiScore: 0 },
    {
      customLevel: {
        ...def,
        rows: def.rows.map((line, row) => {
          const clean = line.replace('@', '.')
          const col = stage.gate! - 2
          return row === 20
            ? clean.slice(0, col) + '@' + clean.slice(col + 1)
            : clean
        }),
      },
    },
  )
  for (let i = 0; i < 120 && !run.locked; i++) frame(run, ['right'])
  assert.ok(run.locked, 'enter the clock spire arena')
  const boss = run.boss!
  const start = run.tick
  pilotUntil(run, () => boss.hp === 2, 3000)
  assert.equal(boss.hp, 2, 'first canopy dive defeated')
  pilotUntil(run, () => run.dragonRainX !== null, 1000)
  assert.notEqual(run.dragonRainX, null, 'second phase marks a rain lane')
  pilotUntil(run, () => boss.state === 'burst', 200)
  assert.ok(boss.y < boss.floor - TILE * 5, 'dragon rises above the arena')
  pilotUntil(run, () => boss.hp === 1, 3000)
  assert.equal(boss.hp, 1, 'rain phase defeated')
  assert.equal(run.dragonRainX, null)
  pilotUntil(run, () => boss.state === 'burst', 1000)
  assert.equal(Math.abs(boss.vx), 5.4, 'faster bell cage dive')
  pilotUntil(run, () => boss.hp === 0, 3000)
  assert.equal(boss.hp, 0, 'all three phases defeated')
  pilotUntil(run, () => run.mode === 'clear', 400)
  assert.equal(run.mode, 'clear')
  assert.equal(run.deaths, 0)
  console.log(
    `Umbrella Dragon: three-phase arena clear in ${((run.tick - start) / 60).toFixed(2)}s, no deaths`,
  )
}
