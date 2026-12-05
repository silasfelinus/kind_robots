import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import { create } from '../arcade/games/petalPost'
import {
  readPetalSave,
  dayStamps,
  PERFECT_ROUND,
  ALL_REQUESTS,
  NO_TUMBLES,
  GOLDEN_COURSE,
} from '../arcade/games/petalPostDepot'
import {
  GRAND_DAY,
  GRAND_HAZARDS,
  PARK_GOLDEN_POINTS,
  deliveryDay,
  deliveryStreet,
  deliveryCourse,
  HILLTOP_DAYS,
  SNOWDROP_DAYS,
  TROLLEY_SLALOM_TARGETS,
  PARK_JUMP_TICKS,
  PARK_LOOP_LENGTH,
  PARK_LOOP_RAMPS,
  PARK_LOOP_TARGETS,
  PRIMROSE_DAYS,
  primroseDay,
  primroseLandmarks,
  primroseStreet,
  primroseGapY,
  slopeSpeed,
  streetGradeAt,
  valleyGazette,
} from '../arcade/games/petalPostPrimrose'
import type { InputFrame } from '../arcade/types'

type House = {
  side: 'left' | 'right'
  y: number
  subscriber: boolean
  delivered: boolean
  bloom: number
  gifts: number
  request: 'mailbox' | 'porch' | null
  color: string
}
type Hazard = {
  kind: string
  x: number
  y: number
  gone: boolean
}
type Probe = {
  score: number
  level: number
  lives: number
  over: boolean
  bx: number
  by: number
  speed: number
  carry: number
  routeEnd: number
  bonusEnd: number
  inBonus: boolean
  jump: number
  courseCrashed: boolean
  ramps: Array<{ x: number; y: number; used: boolean }>
  targets: Array<{ x: number; y: number; airborne: boolean; hit: boolean }>
  landmarks: ReturnType<typeof primroseLandmarks>
  bundles: Array<{ x: number; y: number; gone: boolean }>
  packets: Array<{
    x: number
    y: number
    vx: number
    airborne: boolean
    side: 'left' | 'right'
  }>
  houses: House[]
  hazards: Hazard[]
  weather: string
  gazette: null | {
    headline: string
    subscribers: number
    delivered: number
    cancellations: number
    requestsMet: number
    signups: number
    course: null | { hits: number; total: number; golden: boolean }
    homes: Array<{ bloom: number; subscriber: boolean }>
  }
  requestsMet: number
  tips: number
  dayEnd: number
  startDay(day: number): void
  update(input: InputFrame): void
  demoInput(): InputFrame
  endDay(): void
  crashBot(why: string, h: Hazard): void
  deliver(
    house: House,
    points: number,
    label: string,
    packet: { x: number; y: number; vy: number; t: number },
    location: 'mailbox' | 'porch',
  ): void
}

const empty = {
  up: false,
  down: false,
  left: false,
  right: false,
  a: false,
  b: false,
  start: false,
}
const idle = (): InputFrame => ({
  held: { ...empty },
  pressed: { ...empty },
})
const press = (button: keyof typeof empty): InputFrame => ({
  held: { ...empty, [button]: true },
  pressed: { ...empty, [button]: true },
})
const make = (seed: number, demo = false): Probe =>
  create({
    rng: mulberry32(seed),
    sound: { play: () => {} },
    demo,
    hiScore: 0,
  }) as unknown as Probe

assert.equal(PRIMROSE_DAYS.length, 6, 'Monday through Saturday are authored')
assert.deepEqual(
  PRIMROSE_DAYS.map((d) => d.weekday),
  ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
)
assert.equal(primroseDay(7), null, 'weekday-only legacy lookup remains stable')
assert.equal(deliveryDay(7)?.weekday, 'SUN')
assert.equal(deliveryDay(14)?.weekday, 'SUN')
for (const [index, day] of PRIMROSE_DAYS.entries()) {
  assert.ok(day.encounters.length >= 3)
  for (const encounter of day.encounters) {
    assert.ok(encounter.gap >= 0 && encounter.gap < 12)
  }
  const game = make(11)
  game.startDay(index + 1)
  assert.equal(game.level, index + 1)
  assert.equal(game.weather, day.weather)
  const street = primroseStreet(index + 1)
  assert.deepEqual(
    game.houses.map((h) => h.side),
    street.map((s) => s.side),
  )
  assert.deepEqual(
    game.houses.map((h) => h.y),
    street.map((s) => -s.start),
  )
  assert.equal(game.routeEnd, -street[street.length - 1]!.end)
  assert.ok(
    street.every((s) => s.grade === 0),
    'Primrose is flat',
  )
  for (const encounter of day.encounters) {
    assert.ok(
      game.hazards.some(
        (h) => h.kind === encounter.kind && h.y === primroseGapY(encounter.gap),
      ),
      `day ${index + 1} places its authored ${encounter.kind}`,
    )
  }
  const again = make(11)
  again.startDay(index + 1)
  assert.deepEqual(
    game.hazards,
    again.hazards,
    `day ${index + 1} is seeded and deterministic`,
  )
}
assert.ok(!PRIMROSE_DAYS[1]!.encounters.some((e) => e.kind === 'puppy'))
assert.ok(PRIMROSE_DAYS[2]!.encounters.some((e) => e.kind === 'puppy'))
assert.ok(PRIMROSE_DAYS[3]!.encounters.some((e) => e.kind === 'kite'))
assert.ok(PRIMROSE_DAYS[4]!.encounters.some((e) => e.kind === 'puddle'))

{
  const game = make(12)
  game.startDay(3)
  const house = game.houses.find((h) => h.request !== null)
  assert.ok(house, 'the request signs are available on Wednesday')
  house.subscriber = true
  house.delivered = false
  house.bloom = 1
  const request = house.request!
  game.deliver(
    house,
    100,
    'DOORSTEP',
    { x: 64, y: house.y, vy: -1, t: 0 },
    request,
  )
  assert.equal(house.bloom, 3, 'meeting a request adds two bloom stages')
  assert.equal(game.requestsMet, 1)
  assert.equal(game.tips, 75, 'a full bloom pays a flower tip')
  assert.equal(game.score, 325, '100 delivery + 150 request + 75 tip')
}

{
  const game = make(13)
  game.startDay(5)
  for (const house of game.houses) {
    house.subscriber = true
    house.delivered = true
    house.bloom = 2
  }
  game.houses[0]!.delivered = false
  game.houses[0]!.bloom = 1
  game.endDay()
  assert.equal(game.gazette?.cancellations, 1)
  assert.equal(game.gazette?.subscribers, game.houses.length - 1)
  assert.equal(game.gazette?.homes[0]?.bloom, 0)
  assert.equal(game.dayEnd, 170, 'the Gazette holds on screen')
  const copy = game.gazette!
  game.update(press('a'))
  assert.equal(game.level, 6, 'A advances to the next authored weekday')
  assert.equal(game.gazette, null)
  assert.equal(copy.homes[0]!.bloom, 0, 'the newspaper is a snapshot')
}

{
  const game = make(14)
  game.startDay(5)
  const puddle = game.hazards.find((h) => h.kind === 'puddle')!
  game.by = puddle.y + 1
  game.bx = puddle.x
  const lives = game.lives
  game.update(idle())
  assert.equal(game.lives, lives, 'a puddle slides but does not injure')
  assert.equal(puddle.gone, true)
  assert.ok(game.bx > puddle.x)
}

{
  const game = make(15)
  game.startDay(3)
  const puppy = game.hazards.find((h) => h.kind === 'puppy')!
  game.by = puppy.y + 25
  game.bx = 130
  const x = puppy.x
  game.update(idle())
  assert.ok(puppy.x > x, 'puppy chases toward the nearby player')
}

{
  const homes = [
    { subscriber: true, delivered: true, bloom: 3 },
    { subscriber: false, delivered: false, bloom: 0 },
  ]
  const paper = valleyGazette(2, homes, 2, 0, 1, 75)
  assert.equal(paper.weekday, 'TUE')
  assert.equal(paper.headline, 'NEW NEIGHBOURS JOIN!')
  assert.equal(paper.requestsMet, 2)
  homes[0]!.bloom = 0
  assert.equal(paper.homes[0]!.bloom, 3, 'reports copy persistent state')
}

for (const seed of [3, 7]) {
  const game = make(seed, true)
  for (let tick = 0; tick < 60 * 60 * 3 && !game.over; tick++)
    game.update(idle())
  assert.equal(game.score, 0, 'attract pilots never score')
  assert.ok(game.level >= 1)
}

// Drive the actual cabinet through its A/B input path, not private delivery hooks.
for (const side of ['left', 'right'] as const) {
  const game = make(30)
  game.hazards = []
  const house = game.houses.find((h) => h.side === side)!
  const other = game.houses.find((h) => h.side !== side)!
  house.subscriber = true
  house.request = 'mailbox'
  house.delivered = false
  house.bloom = 1
  other.subscriber = true
  other.delivered = false
  game.bx = 128
  game.speed = 1.3
  const mailbox = side === 'left' ? 74 : 182
  const direction = side === 'left' ? -1 : 1
  const travel =
    (mailbox - game.bx - direction * 6) /
    (direction * (1.2 + game.speed * 0.65))
  game.by = house.y + 22 + 4 + game.speed * (travel + 1)
  const carry = game.carry
  game.update(press(side === 'left' ? 'a' : 'b'))
  assert.equal(game.carry, carry - 1)
  assert.equal(game.packets[0]?.side, side)
  assert.equal(Math.sign(game.packets[0]!.vx), direction)
  for (let i = 0; i < 40; i++) game.update(idle())
  assert.equal(house.delivered, true, `${side} mailbox is reachable`)
  assert.equal(house.bloom, 3)
  assert.equal(
    other.delivered,
    false,
    'a parcel cannot deliver across the road',
  )
  assert.equal(game.requestsMet, 1)
  assert.equal(game.score, 475, 'mailbox, request and full-bloom tip')
  assert.equal(game.packets.length, 0)
}

{
  const game = make(31)
  game.hazards = []
  game.speed = 0.7
  game.update(press('a'))
  const slow = Math.abs(game.packets[0]!.vx)
  game.speed = 2.2
  game.update(press('b'))
  const fast = Math.abs(game.packets[1]!.vx)
  assert.ok(fast > slow, 'faster riding increases horizontal toss distance')
}

{
  const game = make(32)
  game.hazards = []
  const house = game.houses.find((h) => h.side === 'left')!
  house.subscriber = true
  house.delivered = false
  house.request = 'porch'
  house.bloom = 1
  game.bx = 121
  game.speed = 0.7
  game.by = house.y + 4 + 0.7 * 41
  const slow = press('down')
  game.update({
    held: { ...slow.held, a: true },
    pressed: { ...slow.pressed, a: true },
  })
  for (let i = 0; i < 40; i++) game.update(slow)
  assert.equal(house.delivered, true, 'a slow toss reaches the left porch')
  assert.equal(game.requestsMet, 1)
  assert.equal(game.score, 325)
}

{
  const game = make(33)
  for (const house of game.houses) {
    house.subscriber = true
    house.delivered = true
    house.bloom = 3
  }
  game.houses[0]!.delivered = false
  game.endDay()
  assert.equal(game.houses[0]!.bloom, 2)
  assert.equal(game.gazette?.cancellations, 0)
  assert.equal(game.score, 0, 'no cancellations is not a perfect round')
}

// Verify stable landmark growth and the authored course on every weekday.
for (let day = 1; day <= 6; day++) {
  const game = make(41)
  game.startDay(day)
  assert.deepEqual(game.landmarks, primroseLandmarks(day))
  assert.equal(game.bonusEnd, game.routeEnd - PARK_LOOP_LENGTH)
  assert.equal(game.ramps.length, PARK_LOOP_RAMPS.length)
  assert.equal(game.targets.length, PARK_LOOP_TARGETS.length)
  assert.equal(game.targets.filter((t) => t.airborne).length, 2)
  assert.ok(game.landmarks.some((l) => l.kind === 'park'))
  assert.ok(
    game.bundles.some((b) => b.y === primroseGapY(2) && b.x === 94),
    'the seed shop always stocks a route refill',
  )
}
assert.ok(primroseLandmarks(6).length > primroseLandmarks(1).length)

{
  const game = make(42)
  game.hazards = []
  game.carry = 0
  game.by = game.routeEnd + 0.5
  game.update(idle())
  assert.equal(game.inBonus, true)
  assert.equal(game.carry, 10, 'Park Loop has its own target supply')
  const ramp = game.ramps[0]!
  game.by = ramp.y + 0.5
  game.bx = ramp.x
  game.speed = 0.7
  game.update(press('down'))
  assert.equal(game.jump, 0, 'creeping over a ramp does not launch')
  assert.equal(ramp.used, false)
  game.by = ramp.y + 0.5
  game.speed = 1.8
  game.update(idle())
  assert.equal(game.jump, PARK_JUMP_TICKS)
  assert.equal(ramp.used, true)
  const target = game.targets.find((t) => t.airborne)!
  // Advance normally until the aerial toss will meet the elevated ring.
  let threw = false
  for (let tick = 0; tick < 40 && !target.hit; tick++) {
    const nextSpeed = game.speed + (1.3 - game.speed) * 0.03
    const vx = (1.2 + nextSpeed * 0.65) * 1.35
    const travel = (game.bx - 6 - target.x) / vx
    const error = game.by - 4 - nextSpeed * (travel + 1) - target.y
    if (!threw && game.jump > 1 && Math.abs(error) < 2.5) {
      game.update(press('a'))
      assert.equal(game.packets[0]?.airborne, true)
      threw = true
    } else {
      game.update(idle())
    }
  }
  assert.equal(threw, true, 'ramp launch affords a real aerial aim window')
  assert.equal(target.hit, true, 'an airborne parcel can hit an elevated ring')
  assert.equal(game.score, 500)
  for (let tick = 0; tick < PARK_JUMP_TICKS; tick++) game.update(idle())
  assert.equal(game.jump, 0, 'airborne state expires')
}

{
  const game = make(43)
  game.hazards = []
  const target = game.targets.find((t) => t.airborne)!
  game.inBonus = true
  game.bx = 128
  game.speed = 1.3
  const travel = (game.bx - 6 - target.x) / (1.2 + game.speed * 0.65)
  game.by = target.y + 4 + game.speed * (travel + 1)
  game.update(press('a'))
  for (let i = 0; i < 40; i++) game.update(idle())
  assert.equal(game.jump, 0)
  assert.equal(target.hit, false, 'ground parcels cannot claim AIR rings')
}

for (const crashed of [false, true]) {
  const game = make(44)
  game.hazards = []
  game.inBonus = true
  for (const target of game.targets) target.hit = true
  // Isolate the course reward from the perfect-delivery reward.
  for (const house of game.houses) {
    house.subscriber = true
    house.delivered = false
    house.bloom = 3
  }
  if (crashed) {
    const lives = game.lives
    game.crashBot('BONUS CRASH', {
      kind: 'bin',
      x: 128,
      y: game.by,
      gone: false,
    })
    assert.equal(game.lives, lives, 'bonus crashes do not consume lives')
  } else {
    game.by = game.bonusEnd - 1
    game.endDay()
  }
  assert.equal(game.gazette?.course?.hits, PARK_LOOP_TARGETS.length)
  assert.equal(game.gazette?.course?.golden, !crashed)
  assert.equal(game.score, crashed ? 0 : PARK_GOLDEN_POINTS)
  game.endDay()
  assert.equal(game.score, crashed ? 0 : PARK_GOLDEN_POINTS, 'stamp pays once')
}

// The same house objects and their bloom survive the route expanding.
{
  const game = make(101)
  const first = game.houses[0]!
  first.bloom = 3
  first.subscriber = true
  for (let day = 2; day <= 6; day++) {
    game.startDay(day)
    assert.equal(game.houses[0], first)
    assert.equal(first.bloom, 3)
    assert.equal(game.houses.length, primroseStreet(day).length)
  }
  assert.equal(game.houses.length, 16)
  assert.equal(game.houses.filter((h) => h.side === 'left').length, 8)
  assert.equal(game.houses.filter((h) => h.side === 'right').length, 8)
  const flat = primroseStreet(1)
  const graded = flat.map((s, i) => ({
    ...s,
    grade: i === 0 ? (1 as const) : s.grade,
  }))
  assert.equal(streetGradeAt(graded, -graded[0]!.start), 1)
  assert.equal(streetGradeAt(graded, 0), 0)
  assert.ok(slopeSpeed(1.3, 1, 0.7, 2.2) > 1.3)
  assert.ok(slopeSpeed(1.3, -1, 0.7, 2.2) < 1.3)
  assert.equal(slopeSpeed(2.2, 1, 0.7, 2.2), 2.2)
}

// A continuous input-only pilot must score and end; replaying the same seed
// must yield the same result and day-end history without resetting the engine.
function runWeek(seed: number) {
  const game = make(seed)
  const reports: Array<{ day: number; delivered: number; score: number }> = []
  for (let tick = 0; tick < 60 * 60 * 30 && !game.over; tick++) {
    game.update(game.demoInput())
    if (game.gazette && reports.at(-1)?.day !== game.level)
      reports.push({
        day: game.level,
        delivered: game.gazette.delivered,
        score: game.score,
      })
  }
  return { reports, level: game.level, score: game.score, over: game.over }
}
const week = runWeek(11)
assert.deepEqual(week, runWeek(11), 'continuous seeded week replay')
assert.ok(week.score > 0, 'the real pilot scores')
assert.ok(week.over, 'the real pilot run ends')
console.log('Petal Post continuous pilot:', week)
console.log(
  'Petal Post Primrose Lane, two-sided deliveries, Park Loop and stamps passed',
)

// The complete second week uses distinct authored homes and encounters.
for (let day = 8; day <= 14; day++) {
  const game = make(77)
  game.startDay(day)
  assert.equal(game.houses.length, deliveryStreet(day).length)
  assert.deepEqual(
    game.houses.map((h) => h.side),
    deliveryStreet(day).map((h) => h.side),
  )
  assert.equal(game.weather, deliveryDay(day)?.weather)
  assert.equal(game.targets.length, TROLLEY_SLALOM_TARGETS.length)
  for (const e of deliveryDay(day)!.encounters)
    assert.ok(
      game.hazards.some((h) => h.kind === e.kind),
      e.kind,
    )
}
{
  const game = make(88)
  game.startDay(7)
  game.hazards = []
  game.update(press('a'))
  const heavy = Math.abs(game.packets[0]!.vx)
  game.startDay(6)
  game.hazards = []
  game.update(press('a'))
  assert.ok(
    heavy < Math.abs(game.packets[0]!.vx),
    'Sunday parcel has a shorter arc',
  )
}
for (const day of [7, 14]) {
  const game = make(99) as Probe & {
    sunday: { phase: number; hits: number; done: boolean; kind: string } | null
  }
  game.startDay(day)
  for (const h of game.houses) {
    h.subscriber = true
    h.delivered = true
  }
  game.hazards = []
  game.inBonus = true
  game.by = game.bonusEnd - 1
  game.update(idle())
  assert.equal(game.sunday?.kind, day === 7 ? 'mower' : 'float')
  for (let tick = 0; tick < 5000 && !game.over && !game.dayEnd; tick++)
    game.update(game.demoInput())
  assert.ok(game.dayEnd, 'legal input pilot completes Sunday event ' + day)
  assert.equal(game.sunday, null)
  assert.ok(!game.over)
}
console.log(
  'Petal Post: Maple Market, heavy Sunday parcels, Lawnmower and Carnival Float',
)

// Depot controls spend only delivery tips; upgrades and stamps survive a Sunday checkpoint.
{
  const game = create({
    rng: mulberry32(88),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    selectScreen: true,
  }) as unknown as Probe & {
    wallet: number
    depotOpen: boolean
    depotCursor: number
    stampBook: boolean
    depot: {
      satchel: number
      bell: number
      cape: number
      wheels: number
      basket: number
      paint: number
    }
    save: unknown
    capacity: number
    offer: unknown
  }
  game.startDay(6)
  for (const home of game.houses) {
    home.subscriber = true
    home.delivered = true
    home.bloom = 3
  }
  game.wallet = 2000
  game.endDay()
  game.update(press('a'))
  assert.ok(game.depotOpen)
  game.update(press('a'))
  assert.equal(game.capacity, 12)
  assert.equal(game.wallet, 1775)
  game.update(press('a'))
  assert.equal(game.capacity, 15)
  game.update(press('a'))
  assert.equal(game.wallet, 1325, 'maxed satchel never charges again')
  for (let i = 0; i < 5; i++) {
    game.update(press('down'))
    game.update(press('a'))
  }
  assert.equal(
    game.wallet,
    0 + 1325 - 225 - 300 - 375 - 300,
    'cannot buy paint with insufficient tips',
  )
  game.update(press('b'))
  assert.ok(game.stampBook)
  game.update(press('b'))
  game.update(press('down'))
  game.update(press('a'))
  assert.equal(game.level, 7)
  assert.equal(game.carry, 15)
  const saved = readPetalSave(game.save)!
  assert.equal(saved.day, 7)
  assert.equal(saved.depot.bell, 1)
  assert.equal(saved.depot.cape, 1)
  assert.equal(saved.depot.wheels, 1)
  assert.equal(saved.depot.basket, 1)
  assert.equal(saved.stamps['6']! & PERFECT_ROUND, PERFECT_ROUND)
  assert.equal(saved.stamps['6']! & NO_TUMBLES, NO_TUMBLES)
  const resumed = create({
    rng: mulberry32(92),
    sound: { play: () => {} },
    demo: false,
    hiScore: 0,
    resume: saved,
    selectScreen: true,
  }) as unknown as Probe & { save: unknown; offer: unknown }
  assert.ok(resumed.offer)
  resumed.update(press('a'))
  assert.equal(resumed.level, 7)
  assert.equal(resumed.carry, 15)
  assert.deepEqual(readPetalSave(resumed.save), saved)
  assert.equal(readPetalSave({ ...saved, day: 9 }), null)
  assert.equal(
    dayStamps(0, 2, 2, 0, true),
    PERFECT_ROUND | ALL_REQUESTS | NO_TUMBLES | GOLDEN_COURSE,
  )
  assert.equal(dayStamps(1, 0, 0, 1, false), 0)
}

// Four complete authored weeks, unique late houses, changing grades and courses.
assert.equal(HILLTOP_DAYS.length, 7)
assert.equal(SNOWDROP_DAYS.length, 7)
for (let day = 15; day <= 28; day++) {
  const game = make(77)
  game.startDay(day)
  const street = deliveryStreet(day)
  assert.equal(game.houses.length, street.length)
  assert.deepEqual(
    game.houses.map((h) => h.side),
    street.map((h) => h.side),
  )
  assert.equal(game.targets.length, deliveryCourse(day).targets.length)
  for (const event of deliveryDay(day)!.encounters)
    assert.ok(
      game.hazards.some((h) => h.kind === event.kind),
      event.kind,
    )
  assert.equal(
    street.some((h) => h.grade !== 0),
    day <= 21,
  )
}
for (const day of [21, 28]) {
  const game = make(99) as Probe & {
    sunday: { kind: string; phase: number } | null
  }
  game.startDay(day)
  for (const h of game.houses) {
    h.subscriber = true
    h.delivered = true
  }
  game.hazards = []
  game.inBonus = true
  game.by = game.bonusEnd - 1
  game.update(idle())
  assert.equal(game.sunday?.kind, day === 21 ? 'wheel' : 'plough')
  for (let tick = 0; tick < 6000 && !game.over && !game.dayEnd; tick++)
    game.update(game.demoInput())
  assert.ok(
    game.dayEnd,
    'legal inputs complete late Sunday event ' +
      day +
      '; lives=' +
      game.lives +
      ' at ' +
      game.by,
  )
  assert.ok(!game.over)
}
console.log('Petal Post: Hilltop and Snowdrop authored weeks and Sunday entry')

// Staged finale checkpoint; the player must still deliver to every address.
for (const perfect of [false, true]) {
  const game = make(45) as Probe & {
    valley: { subscriber: boolean; bloom: number; gifts: number }[][]
    ending: string | null
    save: unknown
  }
  game.valley = Array.from({ length: 4 }, () =>
    Array.from({ length: 16 }, () => ({
      subscriber: true,
      bloom: perfect ? 3 : 2,
      gifts: 0,
    })),
  )
  game.startDay(GRAND_DAY)
  assert.equal(game.houses.length, 64)
  assert.equal(new Set(deliveryStreet(GRAND_DAY).map((s) => s.id)).size, 64)
  assert.equal(game.targets.length, 0)
  for (const kind of GRAND_HAZARDS)
    assert.ok(game.hazards.some((h) => h.kind === kind))
  assert.equal(readPetalSave(game.save)?.day, GRAND_DAY)
  assert.equal(readPetalSave(game.save)?.valley?.length, 4)
  for (const house of game.houses)
    game.deliver(
      house,
      100,
      'TEST',
      { x: 0, y: house.y, vy: 0, t: 0 },
      'mailbox',
    )
  game.by = game.routeEnd - 1
  game.update(idle())
  assert.equal(game.ending, perfect ? 'true' : 'normal')
  assert.equal(readPetalSave(game.save)?.cleared, game.ending)
  for (let i = 0; i < 720; i++) game.update(idle())
  assert.ok(game.over)
}
{
  const game = make(46)
  game.startDay(GRAND_DAY)
  game.hazards = []
  game.by = game.routeEnd - 1
  game.update(idle())
  assert.ok(game.over, 'incomplete founding parade must not count as a win')
}
console.log(
  'Petal Post: 64-house Grand Delivery, all hazards, checkpoint, both endings and missed-delivery failure',
)

// No direct delivery writes: drive every tick of the final route from its legal controls.
{
  const game = make(45) as Probe & {
    ending: string | null
    save: unknown
    valley: { subscriber: boolean; bloom: number; gifts: number }[][]
  }
  game.valley = Array.from({ length: 4 }, () =>
    Array.from({ length: 16 }, () => ({
      subscriber: true,
      bloom: 3,
      gifts: 0,
    })),
  )
  game.startDay(GRAND_DAY)
  let ticks = 0
  for (; ticks < 60 * 60 * 20 && !game.over && !game.ending; ticks++)
    game.update(game.demoInput())
  console.log('Grand Delivery pilot:', {
    ticks,
    homes: game.houses.filter((h) => h.delivered).length,
    lives: game.lives,
    score: game.score,
    ending: game.ending,
  })
  assert.ok(game.over || game.ending, 'input-only route terminates')
  assert.equal(
    game.ending,
    'true',
    'input-only Grand Delivery must earn true ending',
  )
  assert.equal(game.houses.filter((h) => h.delivered).length, 64)
}

// Final mode and co-op contracts; independent frame input with shared satchel and route.
{
  type Modes = Probe & {
    mode: string
    modeMenu: boolean
    modeCursor: number
    difficulty: string
    partnerX: number
    partnerSafe: number
    scoreBoard: string | null
    save: unknown
    courseSelect: boolean
    courseCursor: number
    courseResult: { hits: number; total: number; golden: boolean } | null
    rushLap: number
    stampWeek: number
    stampBook: boolean
    depotOpen: boolean
    startCourse(): void
    update(input: InputFrame, players?: InputFrame[]): void
  }
  const makeMode = (players = 1, resume?: unknown) =>
    create({
      rng: mulberry32(45),
      sound: { play: () => {} },
      demo: false,
      hiScore: 0,
      players,
      selectScreen: true,
      resume,
    }) as unknown as Modes
  const pair = makeMode(2)
  assert.ok(pair.modeMenu)
  pair.update(press('a'))
  assert.equal(pair.mode, 'double')
  const x = pair.bx,
    second = pair.partnerX
  pair.hazards = []
  pair.update(idle(), [idle(), press('right')])
  assert.equal(pair.bx, x)
  assert.ok(pair.partnerX > second)
  const before = pair.carry
  pair.update(press('a'), [press('a'), press('a')])
  assert.equal(pair.carry, before - 2)
  assert.deepEqual(
    pair.packets.map((p) => p.side),
    ['left', 'right'],
  )
  assert.equal(pair.scoreBoard, null)
  const gentle = makeMode()
  gentle.update(press('left'))
  gentle.update(press('a'))
  const busy = makeMode()
  busy.update(press('right'))
  busy.update(press('a'))
  assert.equal(gentle.difficulty, 'gentle')
  assert.equal(busy.difficulty, 'busy')
  assert.ok(
    busy.houses.filter((h) => h.subscriber).length >=
      gentle.houses.filter((h) => h.subscriber).length,
  )
  const rush = makeMode()
  const checkpoint = JSON.stringify(rush.save)
  rush.update(press('down'))
  rush.update(press('a'))
  assert.equal(rush.mode, 'rush')
  assert.equal(rush.scoreBoard, 'petal-post')
  rush.hazards = []
  rush.by = rush.routeEnd - 1
  rush.update(idle())
  assert.equal(rush.rushLap, 2)
  assert.ok(!rush.over)
  assert.equal(JSON.stringify(rush.save), checkpoint)
  const course = makeMode(1, {
    ...readPetalSave(rush.save)!,
    cleared: 'normal',
  })
  assert.ok(course.modeMenu)
  course.update(press('down'))
  course.update(press('down'))
  course.update(press('a'))
  assert.ok(course.courseSelect)
  const prior = JSON.stringify(course.save)
  for (let i = 0; i < 4; i++) {
    course.courseCursor = i
    course.startCourse()
    assert.ok(course.targets.length > 0)
    assert.equal(course.houses.length, 0)
    course.hazards = []
    course.by = course.bonusEnd - 1
    course.update(idle())
    assert.ok(course.courseResult)
    assert.equal(JSON.stringify(course.save), prior)
  }
  const stamp = makeMode()
  stamp.startDay(8)
  stamp.depotOpen = true
  stamp.update(press('b'))
  assert.equal(stamp.stampWeek, 1)
  stamp.update(press('right'))
  assert.equal(stamp.stampWeek, 2)
}
console.log(
  'Petal Post: Double Round independent frames, difficulty, Rush Hour, four courses and stamp navigation',
)
