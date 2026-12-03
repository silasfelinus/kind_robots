// /utils/scripts/verifyCabinetCocoaCounterTour.test.ts
//
// Cocoa Counter depth pass, slices 2–3 (conductor kr-arcade/t-123 and t-124).
// The pilot drives every shift and both new regulars with input frames, then
// checks the handoff to Endless. The attract demo still scores nothing.
//
//   npx tsx utils/scripts/verifyCabinetCocoaCounterTour.test.ts

import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import {
  dailySpecial,
  HANDOFF_POINTS,
  COCOA_BONUSES,
  cocoaMedalMask,
} from '../arcade/cocoaCounter/modes'
import { ARCADE_GAMES } from '../arcade/games'
import cocoaCounter, { cocoaGuide } from '../arcade/games/cocoaCounter'
import {
  CatchTheCoconuts,
  MIXUP,
  MarshmallowMixup,
  StackTheMugs,
  TeaLeafReading,
  ToastTheMarshmallows,
} from '../arcade/cocoaCounter/bonus'
import {
  RUSH_HOUR,
  followCup,
  mugPace,
  mugLift,
  readCocoaSave,
  shiftRules,
  shuffleSwaps,
  sinksAt,
  sinksBefore,
  tourRules,
} from '../arcade/cocoaCounter/rules'
import {
  BOSSES,
  COZY,
  ENDLESS_LADDER,
  FAST_POUR_TICKS,
  PATRONS,
  UPGRADES,
  VENUES,
  MAIN_VENUES,
  rainbowUnlocked,
} from '../arcade/cocoaCounter/tables'
import type { PatronId, Topping } from '../arcade/cocoaCounter/tables'
import { emptyInput, type InputFrame } from '../arcade/types'

type Boss = {
  kind: string
  part: string
  hp: number
  stage: number
  cool: number
  tell: number
  onRow: number
  toRow: number
}
type Robot = {
  row: number
  x: number
  state: string
  timer: number
  phase: number
  color: string
  thirsty: boolean
  patron: PatronId
  order: Topping
  stealsTips: boolean
  refills: number
  surfTo: number | null
  boss: Boss | null
}
type Mug = {
  row: number
  x: number
  full: boolean
  topping: Topping
  back: boolean
  from: number
  owner?: 0 | 1
}
type Game = {
  score: number
  level: number
  lives: number
  over: boolean
  tick: number
  row: number
  x: number
  mode: string
  stage: string
  shift: number
  venueIndex: number
  menu: { items: string[]; cursor: number } | null
  pouring: { base: number } | null
  robots: Robot[]
  mugs: Mug[]
  tips: { row: number; x: number }[]
  gulls: { row: number; state: string; target: number; carrying: boolean }[]
  snowballs: { row: number; x: number }[]
  toSpawn: number
  spawnTimer: number
  mops: number
  cozy: number
  singing: number
  fund: number
  golden: Set<string>
  upgrades: Set<string>
  shiftClean: boolean
  shopCursor: number
  stageTicks: number
  rules: ReturnType<typeof shiftRules>
  save: unknown
  music: unknown
  doubleShift: boolean
  completed: boolean
  trueEnding: boolean
  rainbowPending: boolean
  drinkFor(topping: Topping, row?: number): string
  nextStep(): void
  updateShop(input: InputFrame): void
  nextToServe(row: number): Robot | null
  finishBonus(): void
  finishTour(trueEnding: boolean): void
  bonus: { done: boolean } | null
  banner: { text: string; sub?: string; note?: string } | null
  seats: number
  partner: { row: number; x: number; pouring: unknown }
  handoffs: number
  happy: [number, number]
  collectedTips: [number, number]
  shiftTips: number
  shiftFailed: boolean
  medals: Record<string, number>
  mastered: readonly string[]
  bonusUnlocked: Set<string>
  bonusPlayed: Set<string>
  resultTitle: string
  extraCursor: number
  setPlayers(count: number): void
  updateTips(): void
  update(input: InputFrame, players?: InputFrame[]): void
  render(g: CanvasRenderingContext2D): void
  demoInput(): InputFrame
  beginTour(from: unknown): void
  startShift(shift: number): void
  roundClear(): void
  spawn(): void
  makeRobot(row: number, x: number, patron: PatronId, color: string): Robot
  spawnBoss(
    kind: 'golem' | 'crab' | 'mothership' | 'clock' | 'picnic' | 'rainbow',
  ): void
  updateRobots(): void
  updateMugs(): void
  serve(robot: Robot, mug: Mug): void
  handBack(robot: Robot, mug: Mug): void
  bossCatch(robot: Robot, mug: Mug): void
}

const TAP_X = 284
const quiet = { play: () => {} }
const fakeCtx = () =>
  new Proxy(
    {},
    {
      get: (_t, k) =>
        k === 'createRadialGradient' || k === 'createLinearGradient'
          ? () => ({ addColorStop: () => {} })
          : k === 'measureText'
            ? () => ({ width: 8 })
            : () => {},
      set: () => true,
    },
  ) as unknown as CanvasRenderingContext2D

function open(
  opts: {
    seed?: number
    resume?: unknown
    selectScreen?: boolean
    players?: number
  } = {},
): Game {
  return cocoaCounter.create({
    rng: mulberry32(opts.seed ?? 3),
    sound: quiet,
    demo: false,
    hiScore: 0,
    resume: opts.resume,
    selectScreen: opts.selectScreen,
    players: opts.players,
  }) as unknown as Game
}

function frame(
  held: Partial<InputFrame['held']> = {},
  pressed: Partial<InputFrame['pressed']> = {},
): InputFrame {
  const f = emptyInput()
  Object.assign(f.held, held)
  Object.assign(f.pressed, pressed)
  return f
}

/** A robot's state, read fresh (the game changes it between ticks). */
const state = (r: Robot): string => r.state

const idle = (game: Game, ticks: number) => {
  for (let i = 0; i < ticks; i++) game.update(frame())
}

/** A tour shift with an empty floor and nobody walking in. */
function shiftAt(venue: number, shift: number, seed = 3): Game {
  const game = open({ seed })
  game.beginTour(null)
  game.venueIndex = venue
  game.startShift(shift)
  game.robots = []
  game.mugs = []
  game.gulls = []
  game.snowballs = []
  game.toSpawn = 1
  game.spawnTimer = 1_000_000
  game.banner = null
  return game
}

function pour(game: Game, topping: Topping, row = game.row) {
  game.row = row
  game.x = TAP_X
  game.update(frame({ a: true }, { a: true }))
  for (let t = 0; t < 40 && game.pouring; t++) {
    const b = topping === 'swirl' && t === 2
    game.update(frame({ a: topping !== 'plain', b }, { b }))
  }
}

// --- the tables -----------------------------------------------------------------
{
  assert.deepEqual(
    VENUES.map((v) => v.id),
    ['snowdrop', 'seaside', 'moonbase', 'clocktower', 'campfire', 'rainbow'],
  )
  for (const v of VENUES) {
    assert.equal(v.shifts.length, 4, `${v.id}: four shifts`)
    assert.ok(BOSSES[v.boss], `${v.id}: a rush-hour regular`)
    assert.ok(v.menu.plain && v.menu.marshmallow, `${v.id}: tap and hold`)
    for (const s of v.shifts)
      for (const t of s.orders) assert.ok(v.menu[t], `${v.id}: orders ${t}`)
  }
  const seaside = VENUES[1]!
  assert.deepEqual(seaside.menu, { plain: 'berry', marshmallow: 'mango' })
  assert.ok(seaside.counters.every((c) => c.feature === 'boardwalk' && c.gap))
  for (const id of ['toddler', 'trio', 'surfer', 'seagull', 'vip'] as const)
    assert.ok(
      ENDLESS_LADDER.some((u) => u.kind === 'patron' && u.patron === id),
      `${id} joins the Endless Shift ladder`,
    )
  assert.equal(PATRONS.trio.group, 3)
  assert.ok(PATRONS.toddler.small && PATRONS.toddler.refills === 1)
  assert.ok(PATRONS.toddler.push < 1 && PATRONS.toddler.walk > 1)
  assert.ok(PATRONS.surfer.surfs && PATRONS.seagull.flies && PATRONS.vip.vip)
  assert.equal(UPGRADES.length, 5)
  assert.deepEqual(
    tourRules(0, 1).patrons,
    ['thirsty', 'toddler'],
    'shift 1 introduces the venue',
  )
  assert.ok(tourRules(1, 3).patrons.includes('trio'), 'shift 3 remixes')
  assert.equal(tourRules(1, 1).venue.id, 'seaside')
  assert.equal(tourRules(0, RUSH_HOUR).robots, 0)
  assert.ok(tourRules(0, 3).toppings.includes('swirl'))
  assert.ok(
    !tourRules(1, 3).toppings.includes('swirl'),
    'no swirl at the Shack',
  )
  assert.equal(shiftRules(5).venue.id, 'seaside', 'Endless visits the Shack')
  for (const page of cocoaGuide())
    for (const line of page.lines)
      assert.ok(line.length <= 52, `guide line fits: ${line}`)
}

// --- boardwalk counters -----------------------------------------------------------
{
  const [row0, row1, , row3] = VENUES[1]!.counters
  const polished = VENUES[0]!.counters[0]!
  assert.equal(mugPace(polished, 250), 1, 'a polished counter never slows')
  assert.ok(mugPace(row0!, 100) < 1, 'a boardwalk does')
  assert.ok(
    !sinksBefore(row0!, TAP_X - 8, 20),
    'row 1 gap is close: mugs clear it',
  )
  assert.ok(sinksBefore(row1!, TAP_X - 8, 40), 'row 2 gap is far: mugs sink')
  assert.ok(!sinksBefore(row1!, TAP_X - 8, 200), 'unless the robot crossed it')
  assert.ok(sinksBefore(row3!, TAP_X - 8, 30))
  assert.ok(!sinksAt(polished, 100, 0.3))

  // A mug down a far-gap counter sinks into the sand (a spill the mop-bot handles).
  const game = shiftAt(1, 1)
  const mops = game.mops
  pour(game, 'plain', 1)
  for (let t = 0; t < 200 && game.mugs.length; t++) game.update(frame())
  assert.equal(game.mugs.length, 0)
  assert.equal(game.mops, mops - 1, 'it sank: one mop used')
  assert.equal(game.shiftClean, false, 'and the golden mug is off this shift')
  // Down a near-gap counter the mug clears the gap and serves a robot past it.
  const near = shiftAt(1, 1)
  const r = near.makeRobot(0, 80, 'thirsty', '#38bdf8')
  r.order = 'plain'
  near.robots.push(r)
  pour(near, 'plain', 0)
  for (let t = 0; t < 200 && r.state === 'walk'; t++) near.update(frame())
  assert.equal(r.state, 'pushed', 'served across the gap')
  assert.equal(near.mops, mops)
}

// --- the new patrons ----------------------------------------------------------------
{
  // Toddler-bot: pushed half as far, and always back for seconds.
  const game = shiftAt(0, 1)
  const tot = game.makeRobot(0, 150, 'toddler', '#38bdf8')
  tot.order = 'plain'
  game.robots.push(tot)
  pour(game, 'plain', 0)
  for (let t = 0; t < 200 && tot.state === 'walk'; t++) game.update(frame())
  assert.equal(tot.state, 'pushed')
  const x0 = tot.x
  for (let t = 0; t < 200 && state(tot) === 'pushed'; t++) game.update(frame())
  assert.ok(
    x0 - tot.x <= game.rules.push * 0.5 + 3,
    'a toddler is pushed back half as far',
  )
  for (let t = 0; t < 200 && state(tot) === 'drink'; t++) game.update(frame())
  assert.equal(tot.state, 'walk', 'and comes back for a second mug')
  assert.equal(tot.refills, 0)

  // The trio walks in together on one counter.
  const trio = shiftAt(0, 2)
  trio.rules = { ...trio.rules, patrons: ['trio'] }
  trio.toSpawn = 3
  trio.spawnTimer = 1
  trio.update(frame())
  assert.equal(trio.robots.length, 3, 'three friends at once')
  assert.equal(new Set(trio.robots.map((r) => r.row)).size, 1, 'one counter')
  assert.equal(trio.toSpawn, 0)

  // Surfer-bot: rides in fast, then shuffles.
  const surf = shiftAt(1, 1)
  const s = surf.makeRobot(2, 20, 'surfer', '#38bdf8')
  s.surfTo = 120
  surf.robots.push(s)
  idle(surf, 30)
  assert.ok(s.x > 80, 'the wave carries it in')
  idle(surf, 40)
  assert.equal(s.surfTo, null, 'the wave breaks')
  const sx = s.x
  idle(surf, 60)
  assert.ok(s.x - sx < 40, 'then it only shuffles')

  // Seagull-bot: its shadow glides in, then it swoops on a mug under it.
  const gull = shiftAt(1, 2)
  gull.rules = { ...gull.rules, patrons: ['seagull'] }
  gull.toSpawn = 2
  gull.spawnTimer = 1
  gull.update(frame())
  assert.equal(gull.gulls.length, 1)
  const bird = gull.gulls[0]!
  assert.equal(bird.state, 'glide', 'first the shadow crosses the counter')
  gull.mugs.push({
    row: bird.row,
    x: bird.target + 2,
    full: true,
    topping: 'plain',
    back: false,
    from: bird.target + 2,
  })
  // Keep the mug parked under the swoop.
  for (let t = 0; t < 100 && !bird.carrying; t++) {
    gull.mugs.forEach((m) => {
      m.x = bird.target + 2
      m.from = m.x
    })
    gull.update(frame())
  }
  assert.ok(bird.carrying, 'it snatches a mug poured into the swoop')
  assert.equal(gull.shiftClean, false)

  // VIP: a gold bubble, always a topped drink; a perfect serve is a quarter meter, twice the points.
  const vip = shiftAt(0, 3)
  const v = vip.makeRobot(0, 160, 'vip', '#facc15')
  assert.notEqual(v.order, 'plain', 'a VIP always wants it topped')
  v.order = 'marshmallow'
  vip.robots.push(v)
  vip.cozy = 0
  pour(vip, 'marshmallow', 0)
  for (let t = 0; t < 200 && v.state === 'walk'; t++) vip.update(frame())
  assert.equal(v.state, 'pushed')
  assert.equal(vip.cozy, COZY.max / 4, 'a quarter of the Cozy meter')
  assert.equal(vip.score, 80 * 2, 'double points')
}

// --- the Snow Golem Regular -----------------------------------------------------------
{
  const game = shiftAt(0, RUSH_HOUR)
  game.robots = []
  game.spawnBoss('golem')
  const golem = game.robots[0]!
  assert.equal(golem.boss!.hp, BOSSES.golem.hp[0])
  golem.row = 0
  golem.x = 120
  // His arm winds up first (the tell), then a snowball knocks a sliding mug off.
  golem.boss!.cool = 1
  game.update(frame())
  assert.ok(golem.boss!.tell > 0, 'the arm winds up')
  for (let t = 0; t < 60 && game.snowballs.length === 0; t++) {
    golem.x = 120
    game.update(frame())
  }
  assert.equal(game.snowballs.length, 1, 'a snowball is lobbed')
  game.mugs.push({
    row: 0,
    x: game.snowballs[0]!.x + 30,
    full: true,
    topping: 'plain',
    back: false,
    from: game.snowballs[0]!.x + 30,
  })
  for (let t = 0; t < 30 && game.mugs.length; t++) {
    golem.x = 120
    game.update(frame())
  }
  assert.equal(game.mugs.length, 0, 'the snowball knocks the mug off')
  assert.equal(game.shiftClean, false)
  // Serve him: each right mug is one step back; phase 2 splits head and body.
  const serveGolem = () => {
    for (const part of game.robots.filter(
      (r) => r.boss && r.state !== 'melt',
    )) {
      if (part.state !== 'walk') continue
      part.boss!.cool = 999
      game.mugs.push({
        row: part.row,
        x: part.x + 10,
        full: true,
        topping: part.order,
        back: false,
        from: part.x + 10,
      })
      game.update(frame())
    }
    idle(game, 8)
  }
  for (let i = 0; i < 40 && game.robots.length < 2; i++) serveGolem()
  assert.equal(game.robots.length, 2, 'phase 2: the head hops off')
  assert.deepEqual(game.robots.map((r) => r.boss!.part).sort(), [
    'body',
    'head',
  ])
  assert.notEqual(game.robots[0]!.row, game.robots[1]!.row, 'two counters')
  const before = game.score
  for (let i = 0; i < 80 && game.robots.length; i++) serveGolem()
  idle(game, 130)
  assert.equal(game.robots.length, 0, 'phase 3: he melts, smiling')
  assert.ok(game.score - before >= BOSSES.golem.bonus, 'the regular bonus')
}

// --- Captain Crab ---------------------------------------------------------------------
{
  const game = shiftAt(1, RUSH_HOUR)
  game.robots = []
  game.spawnBoss('crab')
  const crab = game.robots[0]!
  crab.row = 1
  crab.x = 120
  crab.boss!.cool = 9999
  const send = (topping: Topping) => {
    game.mugs.push({
      row: crab.row,
      x: crab.x + 12,
      full: true,
      topping,
      back: false,
      from: crab.x + 12,
    })
    game.update(frame())
    idle(game, 12)
  }
  send('marshmallow')
  assert.ok(
    game.mugs.some((m) => m.back),
    'a mango is clawed back full',
  )
  game.mugs = []
  send('plain')
  send('plain')
  assert.equal(crab.boss!.onRow, 2)
  // Click-clack: he sidesteps, and the count on this row starts again.
  crab.boss!.cool = 1
  crab.boss!.toRow = 1
  for (let t = 0; t < 80 && crab.boss!.onRow > 0; t++) {
    crab.x = 120
    game.update(frame())
  }
  assert.notEqual(crab.row, 1, 'he moved to another counter')
  assert.equal(crab.boss!.onRow, 0, 'three must come on one row')
  crab.boss!.cool = 9999
  crab.boss!.tell = 0
  for (let stage = 0; stage < BOSSES.crab.hp.length; stage++)
    for (let i = 0; i < BOSSES.crab.hp[stage]!; i++) {
      crab.x = 120
      crab.state = 'walk'
      send('plain')
    }
  assert.equal(crab.state, 'leave', 'three times three: he dances home')
  const before = game.score
  idle(game, 200)
  assert.equal(game.robots.length, 0)
  assert.ok(game.score - before >= BOSSES.crab.bonus)
}

// --- bonus rounds ------------------------------------------------------------------------
{
  const swaps = shuffleSwaps(mulberry32(4), 6, 20)
  assert.ok(swaps.every(([a, b]) => a !== b && a < 6 && b < 6))
  assert.equal(followCup(2, [[2, 5]]), 5)
  assert.equal(followCup(2, [[1, 5]]), 2)

  const win = new MarshmallowMixup(mulberry32(8), 1)
  for (let t = 0; t < 5000 && !win.done; t++) win.update(win.pilot())
  assert.ok(win.done)
  assert.equal(win.result!.points, MIXUP.winPoints, 'the pilot follows the cup')
  assert.ok(win.result!.coins > 0)
  const miss = new MarshmallowMixup(mulberry32(8), 1)
  for (let t = 0; t < 5000 && !miss.done; t++) {
    const f = emptyInput()
    if (miss.phase === 'pick') {
      miss.cursor = (miss.answer + 1) % MIXUP.cups
      f.pressed.a = true
    }
    miss.update(f)
  }
  assert.equal(miss.result!.points, MIXUP.missPoints, 'a wrong cup: so close')

  const nuts = new CatchTheCoconuts(mulberry32(8), 1)
  for (let t = 0; t < 5000 && !nuts.done; t++) nuts.update(nuts.pilot())
  assert.ok(nuts.done && nuts.caught + nuts.golden > 5, 'coconuts are caught')
  assert.ok(nuts.result!.points > 0)
  const lazy = new CatchTheCoconuts(mulberry32(8), 1)
  for (let t = 0; t < 5000 && !lazy.done; t++) lazy.update(emptyInput())
  assert.ok(lazy.caught + lazy.golden < nuts.caught + nuts.golden)
  const g = fakeCtx()
  win.render(g, 1)
  nuts.render(g, 1)
}

// --- the select screen, the save and the Cafe Fund ------------------------------------------
{
  assert.equal(readCocoaSave(null), null)
  assert.equal(readCocoaSave({ v: 2 }), null)
  const junk = readCocoaSave({
    v: 1,
    golden: ['seaside', 'moon', 'seaside', 7],
    tour: { venue: 9, score: 1, lives: 2, fund: 0, upgrades: [] },
  })!
  assert.deepEqual(junk.golden, ['seaside'], 'unknown venues dropped')
  assert.equal(junk.tour, null, 'a tour past the built venues is ignored')

  const headless = open()
  assert.equal(headless.stage, 'play', 'tests and demos start playing at once')
  assert.equal(headless.mode, 'endless')

  const fresh = open({ selectScreen: true })
  assert.equal(fresh.stage, 'menu')
  assert.deepEqual(fresh.menu!.items, [
    'tour',
    'endless',
    'daily',
    'bonusBar',
    'medals',
  ])
  fresh.update(frame({ a: true }, { a: true }))
  assert.equal(fresh.mode, 'tour')
  assert.equal(fresh.stage, 'title', "the Snowdrop Cafe's title card")
  assert.deepEqual(
    (fresh.save as { tour: { venue: number } }).tour.venue,
    0,
    'the tour saves at each venue',
  )
  idle(fresh, 220)
  assert.equal(fresh.stage, 'play')
  assert.equal(fresh.shift, 1)
  assert.equal(fresh.music !== null, true, 'each venue has its music')

  const kept = {
    v: 1,
    golden: ['snowdrop'],
    tour: { venue: 1, score: 54321, lives: 2, fund: 9, upgrades: ['mop'] },
  }
  const back = open({ selectScreen: true, resume: kept })
  assert.deepEqual(back.menu!.items, [
    'continue',
    'tour',
    'endless',
    'daily',
    'bonusBar',
    'medals',
  ])
  back.update(frame({ a: true }, { a: true }))
  assert.equal(back.venueIndex, 1, 'continues at the Seaside Smoothie Shack')
  assert.equal(back.score, 54321)
  assert.equal(back.lives, 2)
  assert.equal(back.fund, 9)
  assert.ok(back.golden.has('snowdrop'), 'golden mugs are kept')
  idle(back, 220)
  assert.equal(back.mops, 3, 'the third mop came along')

  // Endless from the menu keeps the saved tour to continue later.
  const endless = open({ selectScreen: true, resume: kept })
  endless.update(frame({ down: true }, { down: true }))
  endless.update(frame({ down: true }, { down: true }))
  endless.update(frame({ a: true }, { a: true }))
  assert.equal(endless.mode, 'endless')
  assert.deepEqual(
    (endless.save as { tour: unknown }).tour,
    kept.tour,
    'the tour save survives a game of Endless',
  )

  // A clean shift wins the venue's golden mug, and it is saved.
  const gold = shiftAt(0, 1)
  gold.shiftClean = true
  gold.roundClear()
  assert.ok(gold.golden.has('snowdrop'))
  assert.deepEqual((gold.save as { golden: string[] }).golden, ['snowdrop'])
  const spilt = shiftAt(0, 2)
  spilt.shiftClean = false
  spilt.roundClear()
  assert.ok(!spilt.golden.has('snowdrop'))

  // The Cafe Fund shop: buy what you can afford, once.
  const shop = shiftAt(0, 1)
  shop.stage = 'shop'
  shop.stageTicks = 9999
  shop.fund = 7
  shop.shopCursor = UPGRADES.findIndex((u) => u.id === 'pour')
  shop.update(frame({ a: true }, { a: true }))
  assert.ok(shop.upgrades.has('pour'))
  assert.equal(shop.fund, 1)
  shop.shopCursor = UPGRADES.findIndex((u) => u.id === 'cozy')
  shop.update(frame({ a: true }, { a: true }))
  assert.ok(!shop.upgrades.has('cozy'), 'not enough in the fund')
  shop.shopCursor = UPGRADES.length
  shop.update(frame({ a: true }, { a: true }))
  assert.equal(shop.stage, 'title', 'on to the next cafe')
  assert.equal(shop.venueIndex, 1)
  idle(shop, 220)
  shop.x = TAP_X
  shop.update(frame({ a: true }, { a: true }))
  assert.equal(shop.pouring?.base, FAST_POUR_TICKS, 'the faster pour')

  // Game over on the tour clears the resume point but keeps golden mugs.
  const over = shiftAt(0, 1)
  over.golden.add('snowdrop')
  over.lives = 1
  const r = over.makeRobot(2, 260, 'thirsty', '#38bdf8')
  over.robots.push(r)
  for (let t = 0; t < 600 && !over.over; t++) over.update(frame())
  assert.ok(over.over)
  assert.deepEqual(over.save, { v: 1, golden: ['snowdrop'], tour: null })
}

// --- pilot probe ---------------------------------------------------------------------------
{
  const meta = ARCADE_GAMES.find((m) => m.slug === 'cocoa-counter')!
  const demo = cocoaCounter.create({
    rng: mulberry32(7),
    sound: quiet,
    demo: true,
    hiScore: 0,
    selectScreen: true,
  }) as unknown as Game
  for (let t = 0; t < 60 * 60 * 3 && !demo.over; t++) demo.update(emptyInput())
  assert.equal(demo.score, 0, 'the attract demo never scores')
  assert.equal(demo.save, undefined, 'the demo keeps no save')

  const g = fakeCtx()
  const tour = (seed: number) => {
    const game = open({ seed, selectScreen: true })
    const stages = new Set<string>()
    const shifts = new Set<string>()
    const phases = new Set<string>()
    let ticks = 0
    const losses: Array<{
      venue: number
      shift: number
      lives: number
      why?: string
      bosses: string[]
    }> = []
    for (; ticks < 60 * 60 * 60 && !game.over; ticks++) {
      const lives = game.lives
      game.update(game.demoInput())
      if (game.lives < lives)
        losses.push({
          venue: game.venueIndex,
          shift: game.shift,
          lives: game.lives,
          why: game.banner?.sub,
          bosses: game.robots
            .filter((r) => r.boss)
            .map((r) => r.boss!.kind + ':' + r.boss!.stage + ':' + r.boss!.hp),
        })
      stages.add(`${game.mode}:${game.stage}:${game.venueIndex}`)
      if (game.mode === 'tour' && game.stage === 'play') {
        shifts.add(`${game.venueIndex}:${game.shift}`)
        for (const robot of game.robots)
          if (robot.boss) phases.add(`${robot.boss.kind}:${robot.boss.stage}`)
      }
      if (ticks % 400 === 0) game.render(g)
    }
    return { game, stages, shifts, phases, ticks, losses }
  }
  const one = tour(11)
  const again = tour(11)
  assert.equal(one.game.score, again.game.score, 'one seed, one score')
  assert.equal(one.ticks, again.ticks)
  assert.ok(one.game.over, 'the tour pilot run ends')
  assert.ok(one.game.score <= meta.maxPlausibleScore)
  for (const s of [
    'tour:title:0',
    'tour:bonus:0',
    'tour:shop:0',
    'tour:title:1',
    'tour:bonus:1',
    'tour:shop:1',
    'tour:title:2',
    'tour:bonus:2',
    'tour:shop:2',
    'tour:title:3',
    'tour:bonus:3',
    'tour:shop:3',
    'tour:title:4',
    'tour:bonus:4',
  ])
    assert.ok(one.stages.has(s), `the pilot reaches ${s}`)
  for (const [index, boss] of [
    [2, 'mothership'],
    [3, 'clock'],
    [4, 'picnic'],
  ] as const) {
    for (let shift = 1; shift <= RUSH_HOUR; shift++)
      assert.ok(
        one.shifts.has(`${index}:${shift}`),
        `venue ${index}: shift ${shift}`,
      )
    for (let stage = 0; stage < BOSSES[boss].hp.length; stage++)
      assert.ok(
        one.phases.has(`${boss}:${stage}`),
        `${boss}: phase ${stage + 1}`,
      )
  }
  assert.deepEqual(
    [...one.game.golden].filter((id) => id !== 'rainbow'),
    MAIN_VENUES.map(({ id }) => id),
  )
  assert.ok(
    rainbowUnlocked(one.game.golden),
    'all five golden mugs unlock the secret',
  )
  assert.ok(one.stages.has('tour:title:5'), 'the pilot reaches the diner')
  console.log(
    'Cocoa full-tour replay:',
    JSON.stringify({
      ticks: one.ticks,
      score: one.game.score,
      venue: one.game.venueIndex,
      shift: one.game.shift,
      stage: one.game.stage,
      phases: [...one.phases],
      losses: one.losses,
    }),
  )
  assert.ok(
    one.stages.has('tour:tourEnd:5'),
    'the pilot clears the rainbow rush',
  )
  const save = readCocoaSave(one.game.save)!
  assert.equal(save.completed, true)
  assert.equal(save.trueEnding, true)
  assert.equal(save.tour, null)
  console.log(
    `tour pilot: score ${one.game.score}, ${one.ticks} ticks, golden ${[...one.game.golden]}`,
  )
  for (const seed of [2, 5]) {
    const r = tour(seed)
    assert.ok(r.game.over && r.game.score <= meta.maxPlausibleScore)
  }
}

// The final venues use their real mechanics rather than a renamed counter.
{
  const game = shiftAt(4, 1)
  const bear = game.makeRobot(0, 100, 'bear', '#38bdf8')
  const thief = game.makeRobot(0, 100, 'raccoon', '#38bdf8')
  assert.ok(
    PATRONS.bear.push < 1 && PATRONS.bear.tipPoints > PATRONS.thirsty.tipPoints,
  )
  assert.equal(thief.stealsTips, true)
  game.mugs.push({
    row: 0,
    x: 160.1,
    full: true,
    topping: 'plain',
    back: false,
    from: TAP_X,
  })
  game.updateMugs()
  assert.ok(game.mugs[0]!.x < 151, 'log bumper boosts a passing mug')
  game.robots = [bear]
  game.render(fakeCtx())
  const picnic = shiftAt(4, RUSH_HOUR)
  picnic.spawnBoss('picnic')
  const regular = picnic.robots[0]!
  const orders = new Set<Topping>()
  for (let i = 0; i < 9; i++) {
    orders.add(regular.order)
    picnic.bossCatch(regular, {
      row: regular.row,
      x: regular.x,
      full: true,
      topping: regular.order,
      back: false,
      from: TAP_X,
    })
  }
  assert.equal(regular.state, 'leave')
  assert.deepEqual([...orders].sort(), ['marshmallow', 'plain', 'swirl'])
  const final = shiftAt(5, RUSH_HOUR)
  final.spawnBoss('rainbow')
  assert.equal(final.robots.filter((r) => r.boss).length, 4)
  assert.ok(final.rainbowPending)
  assert.equal(new Set(final.robots.map((r) => r.row)).size, 4)
  const target = final.robots[0]!
  final.mugs = [
    {
      row: target.row,
      x: 200,
      full: true,
      topping: target.order,
      back: false,
      from: TAP_X,
    },
  ]
  assert.equal(
    final.nextToServe(target.row),
    null,
    'one delivery in flight per Rainbow Rush counter',
  )
  final.mugs = []
  final.robots = final.robots.slice(1)
  final.updateRobots()
  assert.ok(final.robots.some((r) => r.boss?.kind === 'picnic'))
  assert.equal(final.rainbowPending, false)
  assert.equal(
    new Set(
      [0, 1, 2, 3].flatMap((row) =>
        (['plain', 'marshmallow', 'swirl'] as const).map((t) =>
          final.drinkFor(t, row),
        ),
      ),
    ).size,
    8,
  )
  const golden = MAIN_VENUES.map((v) => v.id)
  assert.ok(rainbowUnlocked(new Set(golden)))
  assert.equal(rainbowUnlocked(new Set(golden.slice(0, 4))), false)
  assert.equal(
    readCocoaSave({
      v: 1,
      golden: golden.slice(0, 4),
      tour: { venue: 5, score: 0, lives: 3, fund: 0, upgrades: [] },
    })!.tour,
    null,
  )
  const entry = shiftAt(4, RUSH_HOUR)
  entry.golden = new Set(golden)
  entry.stage = 'shop'
  entry.shopCursor = UPGRADES.length
  entry.lives = 1
  entry.updateShop(frame({ a: true }, { a: true }))
  assert.equal(entry.venueIndex, 5)
  assert.equal(entry.lives, 2, 'five Golden Mugs grant one helper')
  const checkpoint = readCocoaSave(entry.save)!
  assert.equal(checkpoint.tour?.lives, 2)
  const resumed = open({ selectScreen: true, resume: entry.save })
  resumed.update(frame({ a: true }, { a: true }))
  assert.equal(
    resumed.lives,
    2,
    'resuming the diner does not grant another helper',
  )
  const normal = shiftAt(4, RUSH_HOUR)
  normal.finishTour(false)
  assert.equal(readCocoaSave(normal.save)!.completed, true)
  const double = open({ selectScreen: true, resume: normal.save })
  assert.ok(double.menu?.items.includes('double'))
  double.menu!.cursor = double.menu!.items.indexOf('double')
  double.update(frame({ a: true }, { a: true }))
  idle(double, 220)
  assert.equal(double.doubleShift, true)
  assert.equal(double.rules.robots, tourRules(0, 1).robots * 2)
  assert.ok(double.rules.empty > tourRules(0, 1).empty)
}

console.log('verifyCabinetCocoaCounterTour: ok')

{
  assert.equal(mugLift(0), 0)
  assert.ok(mugLift(56) > mugLift(140))
  assert.ok(mugLift(140) > 0)
  assert.equal(mugLift(180), 0)
  const moon = shiftAt(2, 1)
  const blob = moon.makeRobot(0, 140, 'blob', '#38bdf8')
  moon.robots.push(blob)
  const mug = {
    row: 0,
    x: 140,
    full: true,
    topping: blob.order,
    back: false,
    from: TAP_X,
  }
  moon.serve(blob, mug)
  assert.equal(moon.robots.length, 2)
  moon.serve(moon.robots[1]!, { ...mug, x: 120 })
  assert.equal(moon.robots.length, 2, 'blobs divide just once')
  const clock = shiftAt(3, 1)
  const gear = clock.makeRobot(0, 100, 'gear', '#38bdf8')
  assert.equal(gear.order, 'plain')
  clock.mugs.push({
    row: 1,
    x: TAP_X - 26,
    full: false,
    topping: 'plain',
    back: false,
    from: 100,
  })
  clock.updateMugs()
  assert.equal(clock.mugs[0]?.row, 2)
  for (const [index, kind] of [
    [2, 'mothership'],
    [3, 'clock'],
  ] as const) {
    const game = shiftAt(index, RUSH_HOUR)
    game.spawnBoss(kind)
    const boss = game.robots[0]!
    game.tick = 220
    for (let i = 0; i < 20 && boss.state !== 'leave'; i++)
      game.bossCatch(boss, {
        row: boss.row,
        x: boss.x,
        full: true,
        topping: boss.order,
        back: false,
        from: TAP_X,
      })
    assert.equal(boss.state, 'leave', kind + ' has a reachable finale')
    game.render(fakeCtx())
  }
  for (const bonus of [
    new StackTheMugs(mulberry32(7)),
    new TeaLeafReading(mulberry32(7)),
    new ToastTheMarshmallows(mulberry32(7)),
  ]) {
    for (let i = 0; i < 1500 && !bonus.done; i++) bonus.update(bonus.pilot())
    assert.ok(bonus.done && bonus.result!.points > 0)
    bonus.render(fakeCtx(), 0)
  }
}

// Final modes: use the real per-seat controller, shared floor and persistent career.
{
  const game = open({ players: 2 })
  assert.equal(game.seats, 2)
  game.toSpawn = 1
  game.spawnTimer = 100000
  const a = frame({ a: true }, { a: true })
  game.update(a, [a, a])
  assert.ok(
    game.pouring && game.partner.pouring,
    'both seats independently pour',
  )
  for (let i = 0; i < 15; i++) game.update(frame(), [frame(), frame()])
  assert.deepEqual(
    game.mugs.map((m) => [m.row, m.owner]),
    [
      [0, 0],
      [2, 1],
    ],
  )
  game.mugs = [
    {
      row: 2,
      x: TAP_X - 2,
      full: false,
      topping: 'plain',
      back: false,
      from: 100,
      owner: 0,
    },
  ]
  const score = game.score
  game.update(frame(), [frame(), frame()])
  assert.equal(game.handoffs, 1)
  assert.ok(game.score >= score + HANDOFF_POINTS)
  assert.ok(game.mastered.includes('handoff'))
  assert.equal(readCocoaSave(game.save)!.handoff, true)
  game.update(frame(), [frame(), frame({ up: true }, { up: true })])
  assert.equal(game.row, 0)
  assert.equal(game.partner.row, 1)
  game.render(fakeCtx())
  game.setPlayers(1)
  assert.equal(game.seats, 1)
}
function selectMode(game: Game, item: string) {
  assert.ok(game.menu?.items.includes(item))
  game.menu!.cursor = game.menu!.items.indexOf(item)
  game.update(frame({ a: true }, { a: true }))
}
{
  const game = open({ players: 2, selectScreen: true })
  selectMode(game, 'battle')
  assert.equal(game.mode, 'battle')
  game.robots = []
  game.mugs = []
  game.toSpawn = 1
  game.spawnTimer = 100000
  for (const owner of [0, 1, 1] as const) {
    const robot = game.makeRobot(owner, 19, 'thirsty', '#38bdf8')
    game.robots.push(robot)
    game.serve(robot, {
      row: robot.row,
      x: robot.x,
      full: true,
      topping: robot.order,
      back: false,
      from: TAP_X,
      owner,
    })
    game.updateRobots()
  }
  assert.deepEqual(
    game.happy,
    [1, 2],
    'credit only happy departures, not pours',
  )
  game.tips = [
    {
      row: 2,
      x: TAP_X,
      life: 50,
      points: 100,
      coins: 2,
    } as unknown as Game['tips'][number],
  ]
  game.updateTips()
  assert.equal(game.collectedTips[1], 2, 'either seat may pick up any tip')
  game.nextStep()
  assert.equal(game.stage, 'modeEnd')
  assert.equal(game.resultTitle, 'PINK WINS!')
  game.render(fakeCtx())
}
{
  const day = dailySpecial(new Date('2026-12-02T04:00:00Z'))
  assert.deepEqual(day, dailySpecial(new Date('2026-12-02T23:00:00Z')))
  assert.notEqual(day.seed, dailySpecial(new Date('2026-12-03T00:00:00Z')).seed)
  const first = open({ selectScreen: true, seed: 2 })
  const second = open({ selectScreen: true, seed: 91 })
  selectMode(first, 'daily')
  selectMode(second, 'daily')
  for (let i = 0; i < 180; i++) {
    first.update(frame())
    second.update(frame())
  }
  assert.deepEqual(
    first.robots,
    second.robots,
    'daily mix and orders use the same day seed',
  )
  assert.equal(first.venueIndex, second.venueIndex)
  first.nextStep()
  assert.ok(first.mastered.includes('daily-clear'))
  assert.equal(readCocoaSave(first.save)!.dailyBest?.day, dailySpecial().day)
}
{
  const game = shiftAt(0, 1)
  game.shiftTips = 5
  game.roundClear()
  assert.equal(game.medals['0:1'], 7)
  assert.equal(cocoaMedalMask(false, false, 5), 4)
  const career = readCocoaSave(game.save)!
  const resumed = open({ selectScreen: true, resume: career })
  assert.equal(resumed.medals['0:1'], 7)
  assert.ok(resumed.mastered.includes('big-tipper'))
  selectMode(resumed, 'medals')
  resumed.render(fakeCtx())
  resumed.update(frame({ b: true }, { b: true }))
  selectMode(resumed, 'bonusBar')
  resumed.update(frame({ a: true }, { a: true }))
  assert.equal(resumed.stage, 'bonusMenu', 'unreached bonus remains locked')
  const unlocked = open({
    selectScreen: true,
    resume: { v: 1, golden: [], tour: null, bonusUnlocked: [...COCOA_BONUSES] },
  })
  let careerSave: unknown = unlocked.save
  for (let n = 0; n < COCOA_BONUSES.length; n++) {
    // Each replay uses the actual bonus pilot rather than injecting a score.
    const replay = open({
      selectScreen: true,
      resume: n === 0 ? unlocked.save : careerSave,
    })
    selectMode(replay, 'bonusBar')
    for (let i = 0; i < n; i++)
      replay.update(frame({ down: true }, { down: true }))
    replay.update(frame({ a: true }, { a: true }))
    assert.equal(replay.stage, 'bonus')
    for (let i = 0; i < 5000 && replay.stage === 'bonus'; i++)
      replay.update(replay.demoInput())
    assert.equal(replay.stage, 'modeEnd')
    assert.ok(replay.bonusPlayed.has(COCOA_BONUSES[n]!))
    careerSave = replay.save
    if (n === COCOA_BONUSES.length - 1)
      assert.ok(replay.mastered.includes('bonus-bar'))
  }
}
