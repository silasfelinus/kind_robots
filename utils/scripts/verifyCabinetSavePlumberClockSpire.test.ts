import assert from 'node:assert/strict'
import {
  CAMPAIGN,
  CLOCK_SPIRE_HANDS,
  CLOCK_SPIRE_GALLERY_START,
  CLOCK_SPIRE_GALLERY_LENGTH,
  CLOCK_SPIRE_GALLERY_WIDTH,
  CLOCK_SPIRE_GALLERY_FLOORS,
  TILE,
  parseStage,
} from '../arcade/games/savePlumberLevels'
import { nodeReachable, startId } from '../arcade/games/savePlumberOverworld'
import { readPlumberFile } from '../arcade/games/savePlumberSave'
import {
  CLOCK_SPIRE_ART,
  clockSpireArt,
  clockSpireBackdropArt,
  clockSpireHandArt,
  clockSpireHandSlot,
} from '../arcade/games/savePlumberArt'
import {
  CLOCK_SPIRE_DELIVERY_CANDIDATES,
  PLUMBER_DELIVERY_ART,
  parsePlumberKeeperKeys,
} from '../arcade/games/savePlumberArtDelivery'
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

const galleryEnd = CLOCK_SPIRE_GALLERY_START + CLOCK_SPIRE_GALLERY_LENGTH
assert.equal(stage.gate, 480 + CLOCK_SPIRE_GALLERY_LENGTH)
for (const [bay, floors] of CLOCK_SPIRE_GALLERY_FLOORS.entries()) {
  for (const [tier, floor] of floors.entries()) {
    const col =
      CLOCK_SPIRE_GALLERY_START +
      bay * CLOCK_SPIRE_GALLERY_WIDTH +
      tier * 24 +
      2
    assert.equal(def.rows[floor]![col], '#', 'gallery tier has a floor')
    assert.equal(def.rows[floor - 1]![col], '.', 'gallery tier has headroom')
  }
}
const modeOf = (run: PlumberRun): string => run.mode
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
        {
          heroine,
          stage: CAMPAIGN.indexOf(def),
          node: '7-castle',
          score: 0,
          lives: 3,
          tokens: 0,
          done: ['6-castle', '7-1', '7-2', '7-3', '7-h', '7-f', '7-4'],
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
  assert.equal(run.stage.code, def.code)
  assert.equal(run.autopilot, false)
  const start = run.tick
  pilotUntil(run, () => run.hero.x >= galleryEnd * TILE, 60 * 300)
  const galleryAt = run.tick - start
  assert.ok(run.hero.x >= galleryEnd * TILE, 'crosses the full bell gallery')
  assert.ok(galleryAt >= 60 * 120, 'gallery takes real traversal time')
  pilotUntil(run, () => modeOf(run) === 'clear', 60 * 90)
  const seconds = (run.tick - start) / 60
  console.log(
    `Market Clock Spire connected heroine ${heroine}: ${seconds.toFixed(2)} s, ${run.deaths} deaths`,
  )
  assert.equal(modeOf(run), 'clear')
  assert.equal(run.boss?.hp, 0)
  assert.equal(run.clearedExit, 'normal')
  assert.equal(run.deaths, 0)
  assert.ok(seconds >= 195 && seconds <= 330, 'four-minute finale profile')
  let interlude = false
  for (let i = 0; i < 3000 && modeOf(run) !== 'map'; i++) {
    frame(run)
    if (modeOf(run) === 'victory') interlude = true
  }
  assert.equal(modeOf(run), 'map')
  assert.ok(interlude, 'world-clear interlude plays')
  assert.ok(run.done.has('7-castle'))
  assert.ok(nodeReachable(startId(8), run.progress))
  const save = readPlumberFile(run.save)
  assert.ok(save.slots[save.active]?.done?.includes('7-castle'))
}

// Pinned originals and visual slots must not alter the live hand mechanics.
{
  const expected = {
    clockSpireFace: [84062, 290352, 'clock-spire-clock-face'],
    clockSpireMinute: [84063, 290353, 'clock-spire-minute-hand'],
    clockSpireHour: [84064, 290354, 'clock-spire-hour-hand'],
    clockSpireCage: [84065, 290355, 'clock-spire-bell-cage'],
  } as const
  assert.deepEqual(
    Object.keys(CLOCK_SPIRE_DELIVERY_CANDIDATES),
    Object.keys(expected),
  )
  for (const [name, [job, image, slug]] of Object.entries(expected)) {
    const key = name as keyof typeof expected
    const keeper = CLOCK_SPIRE_DELIVERY_CANDIDATES[key]
    assert.deepEqual(keeper, {
      job,
      image,
      path: `/images/arcade/save-the-plumber/props/${slug}.webp`,
    })
    assert.equal(PLUMBER_DELIVERY_ART[key], keeper)
    assert.ok(!parsePlumberKeeperKeys(undefined).includes(key))
  }
  assert.equal(clockSpireArt('7-laundry'), null)
  assert.equal(clockSpireArt(def.code), CLOCK_SPIRE_ART)
  assert.equal(
    clockSpireBackdropArt(def.code, clock.col, false),
    CLOCK_SPIRE_ART.face,
  )
  assert.equal(clockSpireBackdropArt(def.code, clock.col + 25, false), null)
  assert.equal(
    clockSpireBackdropArt(def.code, 2000, true),
    CLOCK_SPIRE_ART.cage,
  )
  assert.equal(clockSpireBackdropArt('7-laundry', clock.col, true), null)
  for (const [index, hand] of clock.hands.entries()) {
    assert.equal(
      clockSpireHandArt(def.code, hand.radius),
      index === 0 ? CLOCK_SPIRE_ART.minute : CLOCK_SPIRE_ART.hour,
    )
    for (const [dx, dy] of [
      [48, 0],
      [0, -48],
      [-36, 48],
    ] as const) {
      const slot = clockSpireHandSlot(dx, dy, 3, hand.radius)
      assert.ok(Math.abs(slot.x + slot.w - Math.hypot(dx, dy)) < 1e-8)
      assert.equal(slot.angle, Math.atan2(dy, dx))
      assert.ok(slot.h > 0 && slot.h <= 28)
    }
  }
  console.log('Market Clock Spire reviewed art keepers: OK')
}
