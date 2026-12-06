// /utils/scripts/verifyCabinetHedgehogCrossingLanes.test.ts
//
// Hedgehog Crossing depth pass, slice 1 (conductor kr-arcade/t-102): lanes as data. The lane-kind
// table, the Park Lane board and the per-level remix table (with parity remixes past level 11);
// the snapping log (eyes open before it yawns, the head half bites, the tail half is a safe ride);
// the delivery bot (a blinker before every lane change, a merge that covers both rows); the heron
// (the shadow sweeps toward the hedgehog's column, holds, then stabs); the newcomers' intro
// banners; and a pilot probe from level 6 up showing runs still end and the attract demo scores 0.
//
//   npx tsx utils/scripts/verifyCabinetHedgehogCrossingLanes.test.ts

import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import hedgehogCrossing, {
  LANE_BEHAVIOURS,
  ROPE_X,
  ropeOffset,
  skatingRow,
  orchardApple,
} from '../arcade/games/hedgehogCrossing'
import {
  BOT_BLINK,
  BOT_MERGE,
  LANE_KINDS,
  PARK_LANE,
  REMIXES,
  SNAP_EYES,
  SNAP_PERIOD,
  SNAP_YAWN,
  boardLanes,
  journeyBoardLanes,
  trainPhase,
  lockDry,
  sprinklerPhase,
  bridgeOpen,
  harvestColumn,
  botRows,
  newArrivals,
  newBot,
  snapPhase,
  snapperTouch,
} from '../arcade/hedgehogCrossing/lanes'
import type { Bot, LaneKind } from '../arcade/hedgehogCrossing/lanes'
import {
  HERON_FROM,
  HERON_HOLD,
  HERON_STAB,
  HERON_SWEEP,
  OLD_PLATEAU,
  TILE,
  W,
  escalation,
  heronEvery,
  heronStrikes,
  newHeron,
  stepHeron,
} from '../arcade/hedgehogCrossing/rules'
import type { Heron } from '../arcade/hedgehogCrossing/rules'
import {
  crossingMusic,
  specialFor,
  sweepFruit,
  type SpecialCrossing,
} from '../arcade/hedgehogCrossing/legOne'
import { RAMPS } from '../arcade/snes'
import { emptyInput, type InputFrame } from '../arcade/types'

type Thing = { x: number; len: number; dive: number; bot?: Bot }
type Lane = {
  row: number
  kind: LaneKind
  ramp: string
  pair?: number
  things: Thing[]
  vx: number
}
type Hoglet = {
  x: number
  row: number
  hop: unknown
  wait: number
  queue: unknown[]
  home: number
}

function hoglet(x: number, row: number): Hoglet {
  return { x, row, hop: null, wait: 0, queue: [], home: 150 }
}
type Banner = { text: string; sub?: string; ticks: number }
type Game = {
  score: number
  special: SpecialCrossing | null
  home: boolean[]
  pickUp(): void
  arriveAtHedge(): void
  level: number
  lives: number
  over: boolean
  tick: number
  hx: number
  row: number
  hop: unknown
  hopWait: number
  best: number
  dead: number
  time: number
  lanes: Lane[]
  snakes: unknown[]
  waiting: number[]
  parade: Hoglet[]
  lost: unknown
  fox: unknown
  foxTimer: number
  ladybug: unknown
  ladybugTimer: number
  heron: Heron | null
  heronTimer: number
  banner: Banner | null
  bannerQueue: Banner[]
  update(input: InputFrame): void
  demoInput(): InputFrame
  startLevel(level: number): void
  stepLanes(): void
  safeRide(row: number, x: number, dt: number): boolean
  roadClear(row: number, x: number, from: number, to: number): boolean
}

function play(seed = 3, level = 1, demo = false): Game {
  const game = hedgehogCrossing.create({
    rng: mulberry32(seed),
    sound: { play: () => {} },
    demo,
    hiScore: 0,
  }) as unknown as Game
  if (level > 1) game.startLevel(level)
  return game
}

/** A still world on this level's board: no traffic, one long dozing ride under each creek row. */
function calm(game: Game): Game {
  for (const lane of game.lanes) {
    lane.vx = 0
    lane.things =
      lane.row >= 1 && lane.row <= 5 ? [{ x: -100, len: 20, dive: -1 }] : []
  }
  game.snakes = []
  game.waiting = []
  game.parade = []
  game.lost = null
  game.fox = null
  game.foxTimer = 0
  game.ladybug = null
  game.ladybugTimer = 1_000_000
  game.heron = null
  game.heronTimer = 1_000_000
  game.time = 60 * 30
  return game
}

function stand(game: Game, x: number, row: number) {
  game.hx = x
  game.row = row
  game.best = row
  game.hop = null
  game.hopWait = 0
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

function idle(game: Game, ticks: number) {
  for (let i = 0; i < ticks; i++) game.update(frame())
}

function laneAt(game: Game, row: number): Lane {
  return game.lanes.find((lane) => lane.row === row)!
}

/** A yawn offset that puts a snapping log `into` ticks into its yawn on the game's next tick. */
function yawnOffset(game: Game, into: number): number {
  const p = SNAP_PERIOD - SNAP_YAWN + into
  return (((p - (game.tick + 1)) % SNAP_PERIOD) + SNAP_PERIOD) % SNAP_PERIOD
}

const ROAD = [7, 8, 9, 10, 11]
const CREEK = [1, 2, 3, 4, 5]

// --- lanes as data: the kind table, Park Lane, the remixes ------------------------------------
{
  assert.deepEqual(
    PARK_LANE.map((l) => l.row),
    [11, 10, 9, 8, 7, 5, 4, 3, 2, 1],
    'Park Lane: five road lanes, the median, five creek lanes',
  )
  assert.deepEqual(boardLanes(1), PARK_LANE, 'level 1 is Park Lane as it was')
  for (let level = 1; level <= 40; level++) {
    const board = boardLanes(level)
    assert.equal(board.length, 10)
    for (const spec of board) {
      const info = LANE_KINDS[spec.kind]
      assert.ok(info, `${spec.kind} is in the kind table`)
      const half = ROAD.includes(spec.row)
        ? 'road'
        : CREEK.includes(spec.row)
          ? 'creek'
          : 'median'
      assert.equal(info.half, half, `level ${level}: ${spec.kind} on its half`)
      assert.ok(spec.ramp in RAMPS, 'lanes carry a ramp')
      assert.equal('color' in spec, false, 'and no colour')
      assert.ok(spec.count >= 1 && spec.len >= 1 && spec.speed > 0)
    }
    assert.ok(
      board.some((s) => s.kind === 'log' || s.kind === 'crate'),
      `level ${level}: a safe platform for the lost hoglet`,
    )
    assert.ok(
      board.some((s) => s.kind === 'turtles'),
      `level ${level}: turtles still dive`,
    )
  }
  const kindAt = (level: number, row: number) =>
    boardLanes(level).find((s) => s.row === row)!.kind
  assert.equal(kindAt(2, 3), 'log')
  assert.equal(kindAt(3, 3), 'snapper', 'snapping logs on row 3 from level 3')
  assert.equal(kindAt(3, 10), 'tractor')
  assert.equal(kindAt(4, 10), 'bot', 'delivery bots from level 4')
  assert.equal(boardLanes(4).find((s) => s.row === 10)!.pair, 9, 'rows 9-10')
  assert.ok(
    !boardLanes(4).some((s) => s.kind === 'tractor'),
    'the tractor lane gives way',
  )
  assert.equal(kindAt(7, 1), 'crate')
  assert.equal(kindAt(8, 1), 'snapper', 'row 1 snaps from level 8')
  assert.equal(
    kindAt(OLD_PLATEAU, 8),
    'racer',
    'the parity remix is still inactive',
  )
  assert.equal(
    kindAt(OLD_PLATEAU - 1, 8),
    'shopper',
    'the last Market Day board',
  )
  const even = boardLanes(OLD_PLATEAU + 1)
  const odd = boardLanes(OLD_PLATEAU + 2)
  assert.notDeepEqual(even, odd, 'the board turns every level past 11')
  assert.notDeepEqual(even, boardLanes(OLD_PLATEAU), 'and differs from 11')
  assert.notDeepEqual(odd, boardLanes(OLD_PLATEAU), 'both ways')
  assert.deepEqual(boardLanes(20), even, 'even levels share a remix')
  assert.deepEqual(boardLanes(21), odd, 'odd levels share the other')
  assert.ok(REMIXES.some((r) => r.parity === 0))
  assert.ok(REMIXES.some((r) => r.parity === 1))
  assert.equal(kindAt(13, 2), 'snapper')
  assert.equal(kindAt(13, 11), 'racer')
  assert.equal(kindAt(12, 5), 'log')
  assert.equal(kindAt(12, 8), 'bus')

  assert.deepEqual(newArrivals(3), ['snapper'])
  assert.deepEqual(newArrivals(4), ['bot'])
  assert.deepEqual(newArrivals(6), ['shopper', 'barrel', 'crate'])
  for (const level of [2, 5, 7, 8, 12, 13, 30])
    assert.deepEqual(newArrivals(level), [], `nothing new on level ${level}`)

  // The game builds its lanes from the board, through each kind's spawn.
  for (const level of [1, 3, 4, 8, 12, 13]) {
    const game = play(5, level)
    assert.deepEqual(
      game.lanes.map((l) => [l.row, l.kind]),
      journeyBoardLanes(level).map((s) => [s.row, s.kind]),
      `level ${level} board`,
    )
    const snappers = game.lanes.filter((l) => l.kind === 'snapper')
    for (const lane of snappers) {
      assert.ok(
        lane.things.every((t) => t.len >= 3),
        'a head and a tail',
      )
      assert.ok(
        lane.things.every((t) => t.dive >= 0),
        'each wakes in turn',
      )
    }
    const bots = game.lanes.find((l) => l.kind === 'bot')
    if (bots) {
      const cars = laneAt(game, 9)
      assert.ok(bots.things.every((t) => t.bot?.at === 10))
      assert.equal(Math.sign(bots.vx), Math.sign(cars.vx), 'same way')
      if (cars.kind !== 'barrel')
        assert.ok(Math.abs(bots.vx) > Math.abs(cars.vx), 'in a hurry')
    }
  }
}

// --- the snapping log: eyes open, then a yawn; ride the tail -------------------------------------
{
  let eyesRun = 0
  let yawns = 0
  const counts = { doze: 0, eyes: 0, yawn: 0 }
  let prev = snapPhase(17, 0)
  for (let t = 1; t <= SNAP_PERIOD * 4; t++) {
    const phase = snapPhase(17, t)
    counts[phase]++
    if (phase === 'eyes') eyesRun++
    if (phase === 'yawn' && prev !== 'yawn') {
      assert.equal(prev, 'eyes', 'it never yawns without opening its eyes')
      assert.equal(eyesRun, SNAP_EYES, 'a full second of open eyes first')
      yawns++
    }
    if (phase !== 'eyes') eyesRun = 0
    prev = phase
  }
  assert.equal(yawns, 4)
  assert.equal(counts.eyes, SNAP_EYES * 4)
  assert.equal(counts.yawn, SNAP_YAWN * 4)
  assert.equal(snapPhase(-1, 12345), 'doze', 'an offset of -1 never wakes')

  // A four-tile snapper at x 100 swimming right: head 140..180, tail 100..140.
  assert.equal(snapperTouch(100, 4, 1, 170, 'yawn'), 'bite', 'the jaws')
  assert.equal(snapperTouch(100, 4, 1, 120, 'yawn'), 'ride', 'the tail is safe')
  assert.equal(snapperTouch(100, 4, 1, 170, 'eyes'), 'ride', 'only the yawn')
  assert.equal(snapperTouch(100, 4, 1, 170, 'doze'), 'ride')
  assert.equal(snapperTouch(100, 4, 1, 60, 'yawn'), null, 'off the log')
  // Swimming left, the head is the left half.
  assert.equal(snapperTouch(100, 4, -1, 110, 'yawn'), 'bite')
  assert.equal(snapperTouch(100, 4, -1, 170, 'yawn'), 'ride')
  // A cautious margin widens the jaws.
  assert.equal(snapperTouch(100, 4, 1, 138, 'yawn'), 'ride')
  assert.equal(snapperTouch(100, 4, 1, 138, 'yawn', 3), 'bite')

  // In the game: riding the head into a yawn is a bonk, never a splash.
  const head = calm(play(3, 3))
  const lane = laneAt(head, 3)
  assert.equal(lane.kind, 'snapper')
  lane.things = [{ x: 100, len: 4, dive: yawnOffset(head, 2) }]
  stand(head, 170, 3)
  idle(head, 1)
  assert.equal(head.lives, 3, 'SNAP')
  assert.ok(head.dead > 0)
  assert.equal(head.banner?.text, 'SNAP! RIDE THE TAIL')

  const tail = calm(play(3, 3))
  laneAt(tail, 3).things = [{ x: 100, len: 4, dive: yawnOffset(tail, 2) }]
  stand(tail, 115, 3)
  idle(tail, SNAP_YAWN)
  assert.equal(tail.lives, 4, 'riding the tail through the whole yawn')

  // A hoglet on the head is bumped back to the median; the leader on the tail is fine.
  const pup = calm(play(3, 3))
  laneAt(pup, 3).things = [{ x: 100, len: 4, dive: yawnOffset(pup, 2) }]
  stand(pup, 115, 3)
  pup.parade = [hoglet(170, 3)]
  idle(pup, 1)
  assert.equal(pup.parade.length, 0)
  assert.equal(pup.waiting.length, 1)
  assert.equal(pup.lives, 4)

  // The pilot reads the eyes: it will not land on a head that is about to yawn.
  const look = calm(play(3, 3))
  laneAt(look, 3).things = [
    { x: 100, len: 4, dive: yawnOffset(look, -SNAP_EYES + 30) },
  ]
  assert.equal(look.safeRide(3, 170, 8), false, 'head: eyes are open')
  assert.equal(look.safeRide(3, 115, 8), true, 'tail: fine')
}

// --- the delivery bot: a blinker before every lane change ---------------------------------------
{
  // Rows covered.
  const bot = newBot(10, 50)
  assert.deepEqual(botRows(bot), [10])
  bot.to = 9
  bot.blink = 30
  assert.deepEqual(botRows(bot), [10], 'blinking is a tell, not a move')
  bot.blink = 0
  bot.merge = 10
  assert.deepEqual(botRows(bot), [10, 9], 'a merge straddles both rows')

  for (const seed of [1, 2, 3, 4]) {
    const game = play(seed, 4)
    const lane = laneAt(game, 10)
    const cars = laneAt(game, 9)
    assert.equal(lane.kind, 'bot')
    const runs = new Map<Thing, number>()
    const merging = new Map<Thing, number>()
    let into9 = 0
    let back = 0
    let overlaps = 0
    for (let t = 0; t < 60 * 60 * 3; t++) {
      const before = lane.things.map((th) => ({ ...th.bot! }))
      game.tick++
      game.stepLanes()
      lane.things.forEach((th, i) => {
        const b = th.bot!
        const was = before[i]!
        if (b.blink > 0) runs.set(th, (runs.get(th) ?? 0) + 1)
        if (was.merge === 0 && b.merge > 0) {
          assert.ok(
            (runs.get(th) ?? 0) >= BOT_BLINK,
            `seed ${seed}: blinked ${runs.get(th)} ticks before merging`,
          )
          assert.notEqual(b.to, b.at, 'a merge changes rows')
          if (b.to === 9) into9++
          else back++
          runs.set(th, 0)
          merging.set(th, 0)
        }
        if (b.merge > 0) {
          merging.set(th, (merging.get(th) ?? 0) + 1)
          assert.equal(botRows(b).length, 2, 'both rows while it merges')
        }
        if (was.merge > 0 && b.merge === 0) {
          assert.equal(merging.get(th), BOT_MERGE, 'a merge takes its time')
          assert.equal(b.at, was.to, 'and lands in the new row')
        }
        assert.ok(b.at === 9 || b.at === 10, 'it stays on rows 9-10')
        if (b.at === 9 && b.merge === 0) {
          const hit = cars.things.some(
            (c) => th.x < c.x + c.len * TILE && c.x < th.x + th.len * TILE,
          )
          if (hit) overlaps++
        }
      })
    }
    assert.ok(into9 >= 4, `seed ${seed}: bots weave into the car lane`)
    assert.ok(back >= 4, `seed ${seed}: and back out before the car ahead`)
    assert.ok(overlaps < 60, `seed ${seed}: bots slot into gaps (${overlaps})`)
  }

  // A bot in its own row is no danger to the row above -- until it merges.
  const game = calm(play(2, 4))
  const lane = laneAt(game, 10)
  const cruising = newBot(10, 999)
  lane.things = [{ x: 140, len: 1, dive: -1, bot: cruising }]
  stand(game, 150, 9)
  idle(game, 1)
  assert.equal(game.lives, 4, 'blinking or not, it is still in row 10')
  cruising.to = 9
  cruising.blink = 0
  cruising.merge = 10
  idle(game, 1)
  assert.equal(game.lives, 3, 'the merge covers row 9 too')
  assert.equal(game.banner?.text, LANE_KINDS.bot.bonk)

  // The pilot treats a blinker about to finish as a merge.
  const wary = calm(play(2, 4))
  const blinking = newBot(10, 999)
  blinking.to = 9
  blinking.blink = 6
  laneAt(wary, 10).things = [{ x: 140, len: 1, dive: -1, bot: blinking }]
  assert.equal(wary.roadClear(9, 150, 0, 24), false, 'reads the blinker')
  blinking.blink = 0
  blinking.to = 10
  assert.equal(wary.roadClear(9, 150, 0, 24), true, 'no blinker, no worry')
}

// --- the heron: the shadow sweeps toward the hedgehog's column, holds, then stabs ------------------
{
  assert.equal(heronEvery(HERON_FROM - 1), 0, 'no heron before level 6')
  assert.equal(heronEvery(HERON_FROM), 720, 'every 12 s at first')
  for (let level = HERON_FROM; level < 30; level++) {
    assert.ok(heronEvery(level + 1) <= heronEvery(level))
    assert.ok(heronEvery(level) >= 300, 'never more than every 5 s')
  }
  assert.equal(heronEvery(30), 300)
  assert.equal(escalation(HERON_FROM).heronEvery, 720)

  const heron = newHeron(true)
  const xs: number[] = []
  let life = 0
  let strikes = 0
  while (stepHeron(heron, 150)) {
    life++
    if (heron.phase === 'sweep') {
      xs.push(heron.x)
      assert.equal(
        heronStrikes(heron, heron.x),
        false,
        'no beak while it sweeps',
      )
    }
    if (heron.phase === 'hold') {
      assert.equal(heron.x, 150, 'settled on the column')
      assert.equal(heronStrikes(heron, 150), false, 'the hold is the tell')
    }
    if (heron.phase === 'stab') {
      assert.equal(heronStrikes(heron, 150), true)
      assert.equal(
        heronStrikes(heron, 150 + TILE),
        false,
        'next column is safe',
      )
      strikes++
    }
  }
  assert.equal(life + 1, HERON_SWEEP + HERON_HOLD + HERON_STAB)
  assert.equal(strikes, HERON_STAB, 'the beak stays down')
  for (let i = 1; i < xs.length; i++)
    assert.ok(xs[i]! >= xs[i - 1]!, 'the shadow closes on the column')

  // Following a moving hedgehog while it sweeps, then holding still.
  const chase = newHeron(false)
  let target = 200
  for (let t = 0; t < HERON_SWEEP; t++) stepHeron(chase, (target -= 1))
  assert.equal(chase.phase, 'hold')
  assert.equal(chase.x, target, 'locked on where the hedgehog was')
  for (let t = 0; t < 10; t++) stepHeron(chase, 40)
  assert.equal(chase.x, target, 'the hold does not follow')

  // In the game: on a still log in the column when the beak comes down is a bonk.
  const stay = calm(play(4, HERON_FROM))
  stand(stay, 150, 3)
  stay.heronTimer = 1
  idle(stay, 1 + HERON_SWEEP + HERON_HOLD)
  assert.ok(stay.heron, 'the heron came')
  assert.equal(stay.lives, 3, 'PECK')
  assert.equal(stay.banner?.text, 'PECK! LEAVE THE SHADOW')

  // Hopping out of the column during the hold is enough; a hoglet left in it is bumped.
  const leave = calm(play(4, HERON_FROM))
  stand(leave, 150, 3)
  leave.parade = [hoglet(150, 4)]
  leave.heronTimer = 1
  idle(leave, 1 + HERON_SWEEP + 4)
  assert.equal(leave.heron?.phase, 'hold')
  leave.update(frame({ right: true }, { right: true }))
  idle(leave, HERON_HOLD + HERON_STAB)
  assert.equal(leave.lives, 4, 'out of the shadow in time')
  assert.equal(Math.round(leave.hx), 170)
  assert.equal(leave.parade.length, 0, 'the hoglet in the column was bumped')
  assert.equal(leave.waiting.length, 1, 'back on the median, no harm done')

  // The heron only fishes the creek: the road below its column is safe.
  const road = calm(play(4, HERON_FROM))
  stand(road, 150, 8)
  road.heronTimer = 1
  idle(road, 1 + HERON_SWEEP + HERON_HOLD + HERON_STAB)
  assert.equal(road.lives, 4)
  // No heron on level 5.
  const early = calm(play(4, HERON_FROM - 1))
  early.heronTimer = 1
  idle(early, 2000)
  assert.equal(early.heron, null)
}

// --- newcomers introduce themselves -----------------------------------------------------------------
{
  const intro = (level: number) => play(1, level).bannerQueue.map((b) => b.text)
  assert.deepEqual(intro(2), ['GRASS SNAKE'])
  assert.deepEqual(intro(3), ['SNAPPING LOG'])
  assert.deepEqual(intro(4), ['DELIVERY BOT'])
  assert.deepEqual(intro(5), [])
  assert.deepEqual(intro(6), [
    'MARKET CROWD',
    'ROLLING BARRELS',
    'CANAL CRATES',
    'HERON!',
  ])
  assert.deepEqual(intro(12), [])
  const game = play(1, 3)
  assert.equal(game.banner?.text, 'PARK LANE 3/5', 'the level banner first')
  idle(game, 91)
  assert.equal(game.banner?.text, 'SNAPPING LOG', 'then the newcomer')
  assert.ok(game.banner?.sub && game.banner.sub.length <= 44, 'fits the board')
}

// Special crossings: delivery is required, not just an ornamental bonus.
{
  const game = calm(play(3, 3))
  assert.equal(game.special?.kind, 'ladybugs')
  stand(game, W / 2, 0)
  game.arriveAtHedge()
  assert.equal(
    game.home.some(Boolean),
    false,
    'empty-handed arrival does not clear a home',
  )
  stand(game, 150, 6)
  game.pickUp()
  assert.equal(game.special?.carried, 150)
  stand(game, W / 2, 0)
  game.arriveAtHedge()
  assert.equal(game.special?.delivered, 1)
  assert.equal(game.special?.carried, null)
  assert.ok(game.home[2])
}
{
  const s = specialFor(8)!
  s.waiting.pop()
  s.delivered = 1
  s.sweep = 1
  assert.ok(sweepFruit(s))
  assert.equal(s.waiting.length, 5)
  assert.equal(s.delivered, 0)
  const game = calm(play(3, 8))
  for (const x of [50, 90, 150, 210, 250]) {
    stand(game, x, 6)
    game.pickUp()
  }
  assert.equal(game.special?.delivered, 5)
  stand(game, W / 2, 0)
  game.arriveAtHedge()
  assert.ok(game.home[2])
  assert.notEqual(crossingMusic(1, false), crossingMusic(1, true))
  assert.notEqual(crossingMusic(1, false), crossingMusic(6, false))
  assert.equal(crossingMusic(6, true), crossingMusic(6, true))
}

// --- the pilot from level 6 up: runs still end, the attract demo scores nothing --------------------
{
  const run = (seed: number, level: number, ticks: number) => {
    const game = play(seed, level)
    for (let t = 0; t < ticks && !game.over; t++) game.update(game.demoInput())
    return [game.score, game.level, game.lives, game.hx, game.row]
  }
  assert.deepEqual(run(9, 8, 4000), run(9, 8, 4000), 'same seed, same game')

  let scored = 0
  for (const [seed, level] of [
    [1, 6],
    [2, 6],
    [3, 8],
    [4, 9],
    [5, 12],
    [6, 13],
  ] as const) {
    const game = play(seed, level)
    for (let t = 0; t < 60 * 60 * 20 && !game.over; t++)
      game.update(game.demoInput())
    assert.ok(game.over, `seed ${seed}, level ${level}: the run ends`)
    assert.ok(game.score < 2_000_000)
    if (game.score > 0) scored++
  }
  assert.ok(scored >= 3, `the pilot still gets across late boards (${scored})`)

  for (const level of [HERON_FROM, 13]) {
    const attract = play(7, level, true)
    for (let t = 0; t < 60 * 60 * 4; t++) attract.update(emptyInput())
    assert.equal(attract.score, 0, `level ${level}: the attract demo scores 0`)
  }
}

console.log('verifyCabinetHedgehogCrossingLanes: ok')

// Authored country boards, phase contracts, and the two distinct scrolling set pieces.
{
  const rail = play(4, 11),
    farm = play(4, 16)
  assert.ok(rail.lanes.some((l) => l.kind === 'train'))
  assert.ok(rail.lanes.some((l) => l.kind === 'lock'))
  assert.ok(farm.lanes.some((l) => l.kind === 'sheep'))
  assert.ok(farm.lanes.some((l) => l.kind === 'combine'))
  for (const x of [20, 140, 260]) {
    const start = (((300 - 10 * 43) % 420) + 420) % 420
    rail.tick = start
    assert.equal(trainPhase(10, start), 300)
    assert.equal(rail.roadClear(10, x, 0, 0), false)
    rail.tick = start + 60
    assert.equal(rail.roadClear(10, x, 0, 0), true)
  }
  assert.notEqual(lockDry(4, 0), lockDry(4, 180))
  assert.notEqual(sprinklerPhase(9, 0), sprinklerPhase(9, 60))
  assert.notEqual(bridgeOpen(0), bridgeOpen(150))
  assert.notEqual(harvestColumn(0), harvestColumn(120))
  assert.equal(specialFor(13)?.kind, 'signals')
  assert.equal(specialFor(18)?.kind, 'roundup')
  assert.notEqual(crossingMusic(11, false), crossingMusic(16, false))
  assert.notEqual(crossingMusic(16, false), crossingMusic(16, true))
  for (const level of [15, 20]) {
    const game = play(4, level) as Game & {
      big: {
        kind: string
        pilot(): InputFrame
        done: boolean
        row: number
        followers: { origin?: number }[]
      } | null
      golden: number[]
    }
    const big = game.big!
    assert.equal(big.kind, level === 15 ? 'bridge' : 'harvest')
    let ticks = 0
    for (; ticks < 12000 && !game.over && game.level === level; ticks++)
      game.update(big.pilot())
    console.log('Country Big Crossing input-only', {
      level,
      ticks,
      row: big.row,
      done: big.done,
      lives: game.lives,
      followers: big.followers.length,
      golden: game.golden.includes(level / 5),
    })
    assert.equal(game.golden.includes(level / 5), big.followers.length === 3)
    assert.ok(big.done, 'full scrolling country crossing')
  }
}

{
  const winter = play(4, 21),
    gorge = play(4, 26)
  assert.ok(winter.lanes.some((l) => l.kind === 'floe'))
  assert.ok(winter.lanes.some((l) => l.kind === 'plough'))
  assert.ok(gorge.lanes.some((l) => l.kind === 'waterfall'))
  assert.ok(gorge.lanes.some((l) => l.kind === 'rope'))
  assert.equal(specialFor(23)?.kind, 'lantern')
  assert.equal(specialFor(28)?.kind, 'rescue')
  assert.notEqual(crossingMusic(21, false), crossingMusic(21, true))
  assert.notEqual(crossingMusic(21, false), crossingMusic(26, false))
  for (const level of [25, 30]) {
    const game = play(4, level) as Game & {
      big: {
        kind: string
        pilot(): InputFrame
        done: boolean
        row: number
        followers: { origin?: number }[]
      } | null
      golden: number[]
    }
    const big = game.big!
    assert.equal(big.kind, level === 25 ? 'thaw' : 'flood')
    let ticks = 0
    for (; ticks < 12000 && !game.over && game.level === level; ticks++)
      game.update(big.pilot())
    console.log('Storm Big Crossing input-only', {
      level,
      ticks,
      row: big.row,
      done: big.done,
      lives: game.lives,
      followers: big.followers.length,
      golden: game.golden.includes(level / 5),
    })
    assert.equal(game.golden.includes(level / 5), big.followers.length === 3)
    assert.ok(big.done, 'full scrolling storm crossing')
  }
}

{
  type Finale = Game & {
    golden: number[]
    ending: string | null
    endingTick: number
    spring: boolean
    levelClear: number
    routeLevel: number
    save: unknown
  }
  const normal = play(4, 31) as Finale
  normal.levelClear = 1
  normal.update(emptyInput())
  assert.equal(normal.ending, 'normal')
  normal.endingTick = 120
  const accept = emptyInput()
  accept.pressed.a = true
  normal.update(accept)
  assert.ok(normal.spring)
  assert.equal(normal.level, 1)
  assert.equal(normal.routeLevel, 26)
  const secret = play(4, 31) as Finale
  secret.golden = [1, 2, 3, 4, 5, 6]
  secret.levelClear = 1
  secret.update(emptyInput())
  assert.equal(secret.level, 32)
  for (let level = 32; level <= 36; level++) {
    assert.equal(secret.level, level)
    secret.levelClear = 1
    secret.update(emptyInput())
  }
  assert.equal(secret.ending, 'true')
  assert.equal((secret.save as { cleared: string }).cleared, 'true')
}

// Shared physical and projected fixtures, not merely cosmetic effects.
{
  const gorge = play(4, 26),
    winter = play(4, 21)
  type FixtureLane = Parameters<typeof LANE_BEHAVIOURS.rope.step>[0]
  const rope = gorge.lanes.find(
    (l) => l.kind === 'rope',
  )! as unknown as FixtureLane
  const world = {
    rng: mulberry32(4),
    laneAt: () => undefined,
    occupants: () => [],
  }
  const first = rope.things[0]!.x
  const predicted = LANE_BEHAVIOURS.rope.project(rope, rope.things[0]!, 20).x
  for (let i = 0; i < 20; i++) LANE_BEHAVIOURS.rope.step(rope, world)
  assert.notEqual(rope.things[0]!.x, first)
  assert.equal(rope.things[0]!.x, predicted)
  assert.equal(predicted, ROPE_X + ropeOffset(20))
  const skate = winter.lanes.find(
    (l) => l.kind === 'skater',
  )! as unknown as FixtureLane
  const skater = skate.things[0]!
  let checked = false
  for (let tick = 0; tick < 240; tick++) {
    const row = Math.round(skatingRow(skate.row, tick))
    if (row === skate.row || row < 7 || row > 11) continue
    assert.equal(
      LANE_BEHAVIOURS.skater.touch(skate, skater, skater.x + 10, row, tick, 0),
      'hit',
    )
    checked = true
    break
  }
  assert.ok(checked)
  const plough = winter.lanes.find(
    (l) => l.kind === 'plough',
  )! as unknown as FixtureLane
  plough.things = [{ x: 100, len: 2, dive: -1, age: 69 }]
  LANE_BEHAVIOURS.plough.step(plough, world)
  const bank = plough.things[0]!.banks![0]!
  assert.ok(bank.ttl > 0)
  const forecast = LANE_BEHAVIOURS.plough.project(plough, plough.things[0]!, 20)
  assert.equal(forecast.banks?.[0]?.x, bank.x)
  assert.equal(forecast.banks?.[0]?.ttl, bank.ttl - 20)
  assert.equal(
    LANE_BEHAVIOURS.plough.touch(plough, forecast, bank.x, plough.row, 20, 0),
    'hit',
  )
  assert.ok(!orchardApple(100).active)
  assert.ok(orchardApple(120).active)
  assert.ok(!orchardApple(150).active)
  console.log(
    'Hedgehog Crossing: physical rope sway, cross-lane skaters, persistent banks, orchard apple clock',
  )
}

// Start from authentic region/finale checkpoints, then use only public game
// inputs. A six-acorn save is a fixture, not a claim of a full-parade run.
{
  type JourneyProbe = Game & {
    journeyPilot(): InputFrame
    ending: string | null
    golden: number[]
  }
  for (const level of [13, 18, 23, 28]) {
    const outcomes: unknown[] = []
    let won = false
    for (const seed of [4, 9, 17]) {
      const game = play(seed, level) as JourneyProbe
      let ticks = 0
      for (; ticks < 10000 && !game.over && game.level === level; ticks++)
        game.update(game.journeyPilot())
      outcomes.push({
        seed,
        ticks,
        lives: game.lives,
        level: game.level,
        home: game.home.filter(Boolean).length,
        objective: game.special?.delivered,
      })
      if (game.level > level) {
        won = true
        break
      }
    }
    console.log(
      'Hedgehog special crossing legal-input acceptance',
      level,
      JSON.stringify(outcomes),
    )
    assert.ok(won, 'complete special crossing ' + level + ' with genuine input')
  }
  for (const secret of [false, true]) {
    let won = false
    const outcomes: unknown[] = []
    for (const seed of [4, 9, 17]) {
      const game = hedgehogCrossing.create({
        rng: mulberry32(seed),
        sound: { play: () => {} },
        demo: false,
        hiScore: 0,
        resume: {
          v: 1,
          level: 31,
          score: 0,
          lives: 4,
          acorns: 0,
          pantry: { spare: 0, time: 0, dash: 0, lantern: 0, sniffer: 0 },
          continued: false,
          golden: secret ? [1, 2, 3, 4, 5, 6] : [],
        },
      }) as unknown as JourneyProbe
      assert.equal(game.level, 31)
      let ticks = 0
      for (; ticks < 45000 && !game.over && !game.ending; ticks++)
        game.update(game.journeyPilot())
      outcomes.push({
        seed,
        ticks,
        lives: game.lives,
        level: game.level,
        ending: game.ending,
        homes: game.home.filter(Boolean).length,
      })
      if (game.ending === (secret ? 'true' : 'normal')) {
        won = true
        break
      }
    }
    console.log(
      'Hedgehog finale legal-input acceptance',
      secret ? 'true' : 'normal',
      JSON.stringify(outcomes),
    )
    assert.ok(
      won,
      'complete continuous ' +
        (secret ? 'Orchard plus Meadow' : 'Orchard') +
        ' finale',
    )
  }
}

// Earn each secret-route key using only legal input after entering its
// Big Crossing. Do not seed the followers or the golden-acorn inventory.
{
  type ParadeProbe = Game & {
    golden: number[]
    big: {
      row: number
      done: boolean
      followers: { origin?: number }[]
      pilot(fullParade: boolean): InputFrame
    } | null
  }
  const earned: number[] = []
  for (const level of [5, 10, 15, 20, 25, 30]) {
    const outcomes: unknown[] = []
    for (const seed of [4, 9, 17, 23, 31, 42, 73, 101]) {
      const game = play(seed, level) as ParadeProbe
      const big = game.big!
      let ticks = 0
      for (; ticks < 12000 && !game.over && game.level === level; ticks++)
        game.update(big.pilot(true))
      const golden = game.golden.includes(level / 5)
      outcomes.push({
        seed,
        ticks,
        row: big.row,
        lives: game.lives,
        followers: big.followers.map((h) => h.origin),
        golden,
      })
      if (golden) {
        assert.equal(big.done, true)
        assert.deepEqual(
          big.followers.map((h) => h.origin).sort((a, b) => (a ?? 0) - (b ?? 0)),
          [12, 24, 35],
        )
        earned.push(level / 5)
        break
      }
    }
    console.log('Hedgehog full-parade legal-input', level, JSON.stringify(outcomes))
    assert.ok(earned.includes(level / 5), 'earn golden acorn at crossing ' + level)
  }
  assert.deepEqual(earned, [1, 2, 3, 4, 5, 6])
}
