// /utils/scripts/verifyCabinetGloomInvadersWeather.test.ts
//
// Gloom Invaders depth pass, slice 1 "Weather and the garden" (conductor kr-arcade/t-132): the
// 11 x 5 grid and the other formations as data (with their paths), the five drop types, the
// drizzler, splitter puff, diver gust, hailer and thunderhead, the Sun Lance, the heartbeat loop,
// The Garden Grows Back (watering, all five helpers, wilting), Classic Sky behind the mode select,
// and a pilot probe showing runs still end and the attract demo scores nothing.
//
//   npx tsx utils/scripts/verifyCabinetGloomInvadersWeather.test.ts

import assert from 'node:assert/strict'
import { mulberry32 } from '../arcade/curve'
import gloomInvaders, {
  DIVE_TELL,
  calendarPressure,
  LANCE_CHARGE,
  SWOOP_TICKS,
  swoopPoint,
  type GloomInvadersGame,
} from '../arcade/games/gloomInvaders'
import {
  BERRY_AT,
  BLOOM_AT,
  HELPER_TICKS,
  PLOTS,
  PLOT_HELPERS,
  newGarden,
  plotCenter,
  plotIndex,
  waterPlot,
  wiltPlot,
} from '../arcade/gloomInvaders/garden'
import type { HelperKind } from '../arcade/gloomInvaders/garden'
import {
  CELL_H,
  CLASSIC_FRONT,
  CLOUD_KINDS,
  CLOUD_W,
  DRIZZLE_SEEK,
  DROP_Y,
  HEARTBEAT_LOOPS,
  SLEET_AMP,
  SLEET_PERIOD,
  SPLIT_PAIR_BONUS,
  STRIKE_TELL,
  W,
  WEATHER_FRONTS,
  bounceHail,
  formationSlots,
  heartbeatTier,
  marchStep,
  newDrop,
  newFormation,
  rainKind,
  slotHome,
  stepDrop,
  weatherFront,
  zigzag,
} from '../arcade/gloomInvaders/weather'
import type { FormationSpec } from '../arcade/gloomInvaders/weather'
import {
  SPRING_SUMMER_FRONTS,
  AUTUMN_WINTER_FRONTS,
  CALENDAR_FRONTS,
  calendarFront,
} from '../arcade/gloomInvaders/calendar'
import { readGloomCalendarSave } from '../arcade/gloomInvaders/calendarSave'
import { parseLoop } from '../arcade/sound'
import { emptyInput } from '../arcade/types'

type Cloud = GloomInvadersGame['clouds'][number]
type Game = GloomInvadersGame & {
  dead: number
  startWave(wave: number): void
  cheer(cloud: Cloud): void
  damage(cloud: Cloud): void
  layout(): void
}

const quiet = { play: () => {} }
const fakeCtx = new Proxy(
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

function open(opts: { seed?: number; demo?: boolean; select?: boolean } = {}) {
  return gloomInvaders.create({
    rng: mulberry32(opts.seed ?? 5),
    sound: quiet,
    demo: opts.demo ?? false,
    hiScore: 0,
    selectScreen: opts.select,
  }) as unknown as Game
}

function frame(buttons: { held?: string[]; pressed?: string[] } = {}) {
  const input = emptyInput()
  for (const b of buttons.held ?? []) input.held[b as 'a'] = true
  for (const b of buttons.pressed ?? []) input.pressed[b as 'a'] = true
  return input
}

/** A game whose sky stays put: no drops, no dives, no strikes, no march. */
function calm(game: Game) {
  const g = game as unknown as Record<string, number>
  g.dropTimer = 1e9
  g.diveTimer = 1e9
  g.stepTimer = 1e9
  g.kiteTimer = 1e9
  game.drops = []
  game.strikes = []
}

const alive = (game: Game) => game.clouds.filter((c) => c.alive)

// --- the data: the 11 x 5 grid, five formations, five drop types, the new clouds ----------------
{
  const grid = WEATHER_FRONTS[0]!
  assert.equal(grid.formation.kind, 'grid')
  const slots = formationSlots(grid.formation)
  assert.equal(slots.length, 55, 'the Cumulus Grid is the classic 11 x 5')
  assert.equal(new Set(slots.map((s) => s.col)).size, 11)
  assert.equal(new Set(slots.map((s) => s.row)).size, 5)
  assert.equal(
    formationSlots(CLASSIC_FRONT.formation).length,
    45,
    'Classic Sky keeps the 9 x 5',
  )
  assert.deepEqual(
    [...new Set(WEATHER_FRONTS.map((f) => f.formation.kind))].sort(),
    ['diagonal', 'drift', 'grid', 'jet', 'ring'],
    'grid, drifting rows, diagonal sweep, ring and jet-stream rows',
  )
  const kinds = new Set(
    WEATHER_FRONTS.flatMap((f) =>
      formationSlots(f.formation).map((s) => s.kind),
    ),
  )
  for (const k of [
    'drizzler',
    'splitter',
    'diver',
    'hailer',
    'thunderhead',
  ] as const)
    assert.ok(kinds.has(k), `${k} flies in some front`)
  assert.equal(CLOUD_KINDS.thunderhead.hp, 3, 'a thunderhead takes three')
  assert.ok(
    WEATHER_FRONTS.some((f) => (f.rain.sleet ?? 0) > 0),
    'sleet falls somewhere',
  )
  assert.equal(rainKind({ straight: 1 }, 0.99), 'straight')
  assert.equal(rainKind({ straight: 1, sleet: 1 }, 0.25), 'straight')
  assert.equal(rainKind({ straight: 1, sleet: 1 }, 0.75), 'sleet')
  assert.equal(weatherFront(1), WEATHER_FRONTS[0])
  assert.equal(
    weatherFront(WEATHER_FRONTS.length + 2),
    WEATHER_FRONTS[1],
    'the run loops round with the curves still climbing',
  )
}

// --- formation paths -----------------------------------------------------------------------------
{
  // The grid marches 4px a step and drops a row at the wall.
  const spec = WEATHER_FRONTS[0]!.formation
  const s = newFormation(spec, 52)
  const all = formationSlots(spec)
  assert.equal(s.x, 25, 'centred: (288 - 238) / 2')
  const xs: number[] = []
  let dropped = false
  for (let i = 0; i < 5; i++) {
    dropped = marchStep(spec, s, all, 4)
    xs.push(s.x)
  }
  assert.deepEqual(xs, [29, 33, 37, 41, 41])
  assert.equal(dropped, true, 'the fifth step meets the wall')
  assert.equal(s.y, 52 + DROP_Y)
  assert.equal(s.dir, -1)
  assert.deepEqual(slotHome(spec, s, 2, 3), {
    x: 41 + 3 * 22,
    y: 60 + 2 * CELL_H,
  })
  // With the outer columns cheered the block has room to travel further.
  const middle = all.filter((c) => c.col >= 3 && c.col <= 7)
  const m = newFormation(spec, 52)
  let steps = 0
  while (!marchStep(spec, m, middle, 4)) steps++
  assert.ok(steps > 4, 'a thinned block marches further before it drops')
}
{
  // Drifting rows: each row on its own pace and heading, all dropping together on the count.
  const spec = WEATHER_FRONTS.find((f) => f.formation.kind === 'drift')!
    .formation as Extract<FormationSpec, { kind: 'drift' }>
  const s = newFormation(spec, 60)
  const all = formationSlots(spec)
  const start = [...s.rowX]
  marchStep(spec, s, all, 4)
  assert.equal(s.rowX[0], start[0]! + 4 * spec.speeds[0]!)
  assert.equal(s.rowX[1], start[1]! - 4 * spec.speeds[1]!, 'row 2 drifts left')
  assert.notEqual(s.rowX[0], s.rowX[2], 'rows drift at different speeds')
  for (let i = 1; i < spec.descendEvery; i++) marchStep(spec, s, all, 4)
  assert.equal(s.y, 60 + DROP_Y, 'the whole shower steps down on the count')
  for (let i = 0; i < 200; i++) marchStep(spec, s, all, 4)
  spec.rows.forEach((_, row) => {
    const left = slotHome(spec, s, row, 0).x
    const right = slotHome(spec, s, row, spec.cols - 1).x + CLOUD_W
    assert.ok(left >= 0 && right <= W, `row ${row} stays in the sky`)
  })
}
{
  // The squall line leans into its direction of travel.
  const spec = WEATHER_FRONTS.find((f) => f.formation.kind === 'diagonal')!
    .formation as Extract<FormationSpec, { kind: 'diagonal' }>
  const s = newFormation(spec, 52)
  const all = formationSlots(spec)
  const flat = slotHome(spec, s, 0, 0).y
  assert.equal(flat, slotHome(spec, s, 0, spec.cols - 1).y, 'level at rest')
  for (let i = 0; i < 4; i++) marchStep(spec, s, all, 4)
  assert.equal(s.tilt, 1)
  assert.equal(
    slotHome(spec, s, 0, spec.cols - 1).y - slotHome(spec, s, 0, 0).y,
    spec.slope * (spec.cols - 1),
    'moving right, the right end dips',
  )
}
{
  // The spiral low turns, ring against ring, and drops at the walls.
  const spec = WEATHER_FRONTS.find((f) => f.formation.kind === 'ring')!
    .formation as Extract<FormationSpec, { kind: 'ring' }>
  const s = newFormation(spec, 50)
  const all = formationSlots(spec)
  const outer0 = slotHome(spec, s, 0, 0)
  const inner0 = slotHome(spec, s, 1, 0)
  marchStep(spec, s, all, 4)
  assert.equal(s.angle, spec.spin)
  const outer1 = slotHome(spec, s, 0, 0)
  const inner1 = slotHome(spec, s, 1, 0)
  assert.ok(outer1.y > outer0.y, 'the outer ring turns one way')
  assert.ok(inner1.y < inner0.y, 'the inner ring turns the other')
  let drops = 0
  for (let i = 0; i < 80; i++) if (marchStep(spec, s, all, 4)) drops++
  assert.ok(drops >= 2, 'the ring steps down when it reaches a wall')
  for (const c of all) {
    const p = slotHome(spec, s, c.row, c.col)
    assert.ok(p.x >= 0 && p.x + CLOUD_W <= W, 'and never leaves the sky')
  }
}
{
  // Jet-stream rows slide at their own speeds, some backwards, and wrap round the sky.
  const spec = WEATHER_FRONTS.find((f) => f.formation.kind === 'jet')!
    .formation as Extract<FormationSpec, { kind: 'jet' }>
  const s = newFormation(spec, 52)
  const all = formationSlots(spec)
  const back = spec.speeds.findIndex((v) => v < 0)
  assert.ok(back >= 0, 'some rows reverse')
  const before = slotHome(spec, s, back, 4).x
  marchStep(spec, s, all, 4)
  assert.ok(slotHome(spec, s, back, 4).x < before, 'a reversed row slides left')
  let wrapped = false
  let last = slotHome(spec, s, 0, 0).x
  for (let i = 0; i < 120; i++) {
    marchStep(spec, s, all, 4)
    const x = slotHome(spec, s, 0, 0).x
    if (x < last - 100) wrapped = true
    last = x
    assert.ok(x >= -CLOUD_W && x < W, 'a jet cloud is always on the loop')
  }
  assert.ok(wrapped, 'off the right edge, back in on the left')
  assert.ok(s.y > 52, 'the jet stream descends on its count')
}

// --- drop kinematics: drizzle seeks, sleet zig-zags, hail bounces once ------------------------
{
  const drizzle = newDrop('drizzle', 100, 80, 2)
  stepDrop(drizzle, 200)
  assert.equal(drizzle.x, 100 + DRIZZLE_SEEK, 'the drizzle leans toward Sunny')
  assert.equal(drizzle.y, 80 + 2 * 0.8, 'and falls a little slower')
  const straight = newDrop('straight', 100, 80, 2)
  stepDrop(straight, 200)
  assert.equal(straight.x, 100, 'straight drops ignore Sunny')
  const sleet = newDrop('sleet', 100, 80, 2)
  const seen = new Set<number>()
  for (let i = 0; i < SLEET_PERIOD; i++) {
    stepDrop(sleet, 0)
    seen.add(sleet.x - 100)
  }
  assert.equal(sleet.x, 100, 'sleet zig-zags back to its line each period')
  assert.equal(Math.max(...seen), SLEET_AMP)
  assert.equal(Math.min(...seen), -SLEET_AMP)
  assert.equal(zigzag(SLEET_PERIOD / 4), SLEET_AMP)
  const hail = newDrop('hail', 100, 300, 2.5)
  bounceHail(hail)
  assert.ok(hail.bounced && hail.vy < 0 && hail.vx > 0, 'hail kicks back up')
  let top = hail.y
  for (let i = 0; i < 30; i++) {
    stepDrop(hail, 0)
    top = Math.min(top, hail.y)
  }
  assert.ok(top < 300 && hail.vy > 0, 'and falls again under gravity')
}

// --- Classic Sky behind the mode select ----------------------------------------------------------
{
  const game = open({ select: true })
  assert.ok(game.menu, 'a real cabinet opens on the mode select')
  game.update(frame({ pressed: ['down'] }))
  game.update(frame({ pressed: ['a'] }))
  assert.equal(game.menu, null)
  assert.equal(game.mode, 'classic')
  assert.equal(game.clouds.length, 45)
  assert.equal(game.music, null, 'Classic Sky keeps its blips, not the loop')
  calm(game)
  const cloud = alive(game)[0]!
  game.cheer(cloud)
  assert.ok(
    game.plots.every((p) => p.water === 0),
    'Classic Sky has no plots to water',
  )
  assert.equal(game.score, CLOUD_KINDS[cloud.kind].points)
  // Classic Sky still autofires on a held button.
  const held = open({ select: true })
  held.chooseMode('classic')
  calm(held)
  held.update(frame({ held: ['a'] }))
  assert.ok(held.beam, 'a held A shines in Classic Sky')
  const plain = open()
  assert.equal(plain.mode, 'weather', 'without a select the Weather plays')
  assert.equal(plain.clouds.length, 55)
}

// --- the Sun Lance --------------------------------------------------------------------------------
{
  const game = open()
  calm(game)
  // A tap shines a plain beam at once.
  game.update(frame({ held: ['a'], pressed: ['a'] }))
  assert.ok(game.beam && !game.beam.pierce, 'a tap is a plain beam')
  // Holding while the beam flies does not charge: still one beam at a time.
  game.update(frame({ held: ['a'] }))
  assert.equal(game.charge, 0)
  while (game.beam) game.update(frame({ held: ['a'] }))
  for (let i = 0; i < 5; i++) game.update(frame({ held: ['a'] }))
  game.update(frame())
  assert.equal(game.beam, null, 'a short hold fires nothing')

  // Line Sunny up under column 5 and charge.
  const lance = open()
  calm(lance)
  const column = alive(lance).filter((c) => c.col === 5)
  lance.px = column[0]!.x + CLOUD_W / 2
  for (let i = 0; i < LANCE_CHARGE; i++) lance.update(frame({ held: ['a'] }))
  assert.equal(lance.charge, LANCE_CHARGE, 'charged in 0.6 s')
  lance.update(frame())
  assert.ok(lance.beam?.pierce, 'release: the Sun Lance')
  for (let i = 0; i < 80 && lance.beam; i++) lance.update(frame())
  assert.ok(
    column.every((c) => !c.alive),
    'the lance pierces the whole column',
  )
  assert.equal(
    lance.score,
    column.reduce((n, c) => n + CLOUD_KINDS[c.kind].points, 0),
  )
  const neighbours = alive(lance).filter((c) => c.col === 4 || c.col === 6)
  assert.equal(neighbours.length, 10, 'and only that column')
}

// --- splitter scoring ----------------------------------------------------------------------------
{
  const game = open()
  game.startWave(3)
  calm(game)
  assert.equal(game.front.id, 'showers')
  const splitter = alive(game).find((c) => c.kind === 'splitter')!
  game.cheer(splitter)
  const halves = alive(game).filter((c) => c.kind === 'half')
  assert.equal(halves.length, 2, 'a splitter puff splits in two')
  assert.equal(halves[0]!.pair, halves[1]!.pair)
  assert.deepEqual(
    halves.map((h) => h.half),
    [-1, 1],
  )
  assert.ok(halves[0]!.x < halves[1]!.x, 'side by side in its slot')
  assert.equal(game.score, CLOUD_KINDS.splitter.points)
  game.cheer(halves[0]!)
  assert.equal(
    game.score,
    CLOUD_KINDS.splitter.points + CLOUD_KINDS.half.points,
  )
  game.cheer(halves[1]!)
  assert.equal(
    game.score,
    CLOUD_KINDS.splitter.points +
      2 * CLOUD_KINDS.half.points +
      SPLIT_PAIR_BONUS,
    'both halves earn the pair bonus',
  )
  // Halves of two different splitters are no pair.
  const a = alive(game).filter((c) => c.kind === 'splitter')
  game.cheer(a[0]!)
  game.cheer(a[1]!)
  const loose = alive(game).filter((c) => c.kind === 'half')
  const before = game.score
  game.cheer(loose.find((h) => h.half === -1 && h.pair === loose[0]!.pair)!)
  game.cheer(loose.find((h) => h.half === 1 && h.pair !== loose[0]!.pair)!)
  assert.equal(before + 2 * CLOUD_KINDS.half.points, game.score, 'no bonus')
  // A plain beam into a splitter cheers only it.
  const beam = open()
  beam.startWave(3)
  calm(beam)
  const target = alive(beam)
    .filter((c) => c.kind === 'splitter')
    .at(-1)!
  const below = alive(beam).filter(
    (c) => c.y > target.y && Math.abs(c.x - target.x) < CLOUD_W,
  )
  for (const c of below) beam.cheer(c)
  ;(beam as unknown as { umbrellas: unknown[] }).umbrellas = []
  const scored = beam.score
  beam.px = target.x + CLOUD_W / 2
  beam.update(frame({ held: ['a'], pressed: ['a'] }))
  for (let i = 0; i < 80 && beam.beam; i++) beam.update(frame())
  assert.equal(target.alive, false)
  assert.equal(beam.score - scored, CLOUD_KINDS.splitter.points)
}

// --- thunderheads and lightning --------------------------------------------------------------------
{
  const game = open()
  game.startWave(4)
  calm(game)
  const head = alive(game).find((c) => c.kind === 'thunderhead')!
  game.damage(head)
  game.damage(head)
  assert.ok(head.alive, 'two beams: still grumbling')
  assert.equal(game.score, 0)
  game.damage(head)
  assert.equal(head.alive, false, 'three beams cheer it')
  assert.equal(game.score, CLOUD_KINDS.thunderhead.points)

  // Lightning in an open column: the ground glows, then Sunny is bonked if still there.
  const strike = (x: number, px: number) => {
    const g = open()
    g.startWave(4)
    calm(g)
    const source = alive(g).find((c) => c.kind === 'thunderhead')!
    g.strikes = [{ x, tell: STRIKE_TELL, flash: 0, stopY: 0, source } as never]
    g.px = px
    const lives = g.lives
    for (let i = 0; i < STRIKE_TELL; i++) g.update(frame())
    return { g, hit: g.lives < lives }
  }
  assert.ok(strike(144, 144).hit, 'standing in the lit column')
  assert.ok(!strike(144, 170).hit, 'one step out is safe')
  const sheltered = strike(108, 108)
  assert.ok(!sheltered.hit, 'an umbrella takes the bolt')
  assert.ok(sheltered.g.strikes[0]!.stopY < 330)
}

// --- diver gusts --------------------------------------------------------------------------------
{
  const game = open()
  game.startWave(5)
  calm(game)
  ;(game as unknown as { diveTimer: number }).diveTimer = 1
  game.px = 40
  game.update(frame())
  const diving = alive(game).find((c) => c.dive)!
  assert.equal(diving.kind, 'diver')
  assert.equal(diving.dive!.phase, 'tell', 'it wiggles red-edged first')
  for (let i = 0; i < DIVE_TELL; i++) game.update(frame())
  assert.equal(diving.dive!.phase, 'swoop')
  assert.equal(diving.dive!.targetX, 40, 'it swoops at where Sunny stood')
  game.px = 250
  for (let i = 0; i < SWOOP_TICKS / 2 - 1; i++) game.update(frame())
  assert.ok(diving.y > 250, 'deep in its swoop')
  game.cheer(diving)
  assert.equal(
    game.score,
    CLOUD_KINDS.diver.points * 2,
    'beamed mid-swoop: double',
  )
  const mid = swoopPoint(
    { hx: 100, hy: 60, w: 18, h: 12 },
    { t: SWOOP_TICKS / 2, targetX: 200 },
  )
  assert.ok(
    Math.abs(mid.x - (200 - 9)) <= 6,
    'at the bottom of the swoop it wiggles over Sunny',
  )
  assert.equal(mid.y, 384 - 34 - 4 - 6, 'down at Sunny height')
  const back = swoopPoint(
    { hx: 100, hy: 60, w: 18, h: 12 },
    { t: SWOOP_TICKS, targetX: 200 },
  )
  assert.deepEqual(back, { x: 100, y: 60 }, 'and back home')
  // A swoop that reaches Sunny bonks.
  const hit = open()
  hit.startWave(5)
  calm(hit)
  const gust = alive(hit).find((c) => c.kind === 'diver')!
  gust.dive = { phase: 'swoop', t: 0, targetX: 144 }
  hit.px = 144
  const lives = hit.lives
  for (let i = 0; i < SWOOP_TICKS && hit.lives === lives; i++)
    hit.update(frame())
  assert.equal(hit.lives, lives - 1)
}

// --- drizzlers and hailers: the tell, then the drop ---------------------------------------------
{
  const game = open()
  game.startWave(2)
  calm(game)
  const drizzler = alive(game).find((c) => c.kind === 'drizzler')!
  drizzler.tell = 3
  drizzler.tellKind = 'drizzle'
  for (let i = 0; i < 3; i++) game.update(frame())
  assert.equal(game.drops.length, 1)
  assert.equal(game.drops[0]!.kind, 'drizzle')
  // A drizzler cheered mid-tell never drops.
  const other = alive(game).filter((c) => c.kind === 'drizzler')[1]!
  other.tell = 5
  other.tellKind = 'drizzle'
  game.cheer(other)
  for (let i = 0; i < 6; i++) game.update(frame())
  assert.equal(game.drops.filter((d) => d.kind === 'drizzle').length, 1)

  // Hail lands on open ground, bounces once, then melts on its second landing.
  const hail = open()
  hail.startWave(6)
  calm(hail)
  hail.px = 30
  const drop = newDrop('hail', 144, 340, 3)
  hail.drops = [drop]
  for (const p of hail.plots) p.water = 3
  const plot = hail.plots[plotIndex(144)]!
  for (let i = 0; i < 12; i++) hail.update(frame())
  assert.ok(drop.bounced, 'the hail bounced')
  assert.equal(plot.water, 2, 'and its landing wilted the plot a little')
  let t = 0
  while (hail.drops.length && t++ < 200) hail.update(frame())
  assert.equal(hail.drops.length, 0, 'the second landing ends it')
  assert.ok(drop.x < 144, 'kicked away from the middle of the sky')
  assert.equal(
    hail.plots.reduce((n, p) => n + p.water, 0),
    3 * PLOTS - 2,
    'two landings, two wiltings',
  )
}

// --- The Garden Grows Back: plot watering, blooms, wilting -----------------------------------------
{
  assert.equal(PLOTS, 11)
  assert.equal(plotIndex(0), 0)
  assert.equal(plotIndex(W - 1), PLOTS - 1)
  assert.equal(plotIndex(plotCenter(4)), 4)
  for (const season of [0, 1, 2, 3] as const) {
    assert.equal(PLOT_HELPERS[season].length, PLOTS)
  }
  const all = new Set<HelperKind>(
    ([0, 1, 2, 3] as const).flatMap((s) => [...PLOT_HELPERS[s]]),
  )
  assert.equal(all.size, 5, 'all five helpers grow somewhere')
  assert.notDeepEqual(
    PLOT_HELPERS[0],
    PLOT_HELPERS[1],
    'what blooms changes with the season',
  )

  const plots = newGarden()
  const x = plotCenter(5)
  for (let i = 1; i < BLOOM_AT; i++) {
    assert.equal(waterPlot(plots, x, 0).bloomed, null)
  }
  assert.equal(plots[5]!.water, BLOOM_AT - 1)
  const fifth = waterPlot(plots, x, 0)
  assert.equal(fifth.bloomed, PLOT_HELPERS[0][5], 'five waterings bloom')
  assert.equal(plots[4]!.water, 0, 'only the plot beneath is watered')
  assert.equal(
    waterPlot(plots, x, 0).bloomed,
    null,
    'a bloomed plot does not re-bloom',
  )
  const wilt = wiltPlot(plots, x)
  assert.equal(plots[5]!.water, BLOOM_AT)
  assert.equal(wilt.wilted, null, 'banked water keeps it blooming')
  assert.equal(wiltPlot(plots, x).wilted, PLOT_HELPERS[0][5], 'then it wilts')
  assert.equal(plots[5]!.helper, null)
  // The strawberry pays an extra Sunny at ten waterings, once.
  const berries = newGarden()
  const bx = plotCenter(0)
  assert.equal(PLOT_HELPERS[0][0], 'strawberry')
  let paid = 0
  for (let i = 0; i < BERRY_AT + 4; i++)
    if (waterPlot(berries, bx, 0).berry) paid++
  assert.equal(paid, 1)

  // In the game: where you cheer is the plot you water.
  const game = open()
  calm(game)
  const cloud = alive(game).find((c) => c.col === 7)!
  game.cheer(cloud)
  assert.equal(game.plots[plotIndex(cloud.x + CLOUD_W / 2)]!.water, 1)
  assert.equal(
    game.plots.reduce((n, p) => n + p.water, 0),
    1,
    'one cloud, one watering',
  )
  // A drop that reaches the garden wilts the plot it lands on.
  const p = game.plots[plotIndex(144)]!
  p.water = 2
  game.px = 30
  game.drops = [newDrop('straight', 144, 360, 3)]
  for (let i = 0; i < 4; i++) game.update(frame())
  assert.equal(p.water, 1)
  // An extra Sunny from the strawberry.
  const berry = open()
  calm(berry)
  const lives = berry.lives
  berry.plots[0]!.water = BERRY_AT - 1
  berry.plots[0]!.helper = 'strawberry'
  const edge = alive(berry).find((c) => c.col === 0)!
  edge.x = 0
  berry.cheer(edge)
  assert.equal(berry.lives, lives + 1, 'strawberries: an extra Sunny')
}

// --- the five helpers at work --------------------------------------------------------------------
{
  const bloom = (game: Game, i: number, helper: HelperKind, timer = 1) => {
    const plot = game.plots[i]!
    plot.water = BLOOM_AT
    plot.helper = helper
    plot.timer = timer
    plot.vine = helper === 'beanVine' ? new Array(20).fill(true) : []
  }
  // Sunflower: a sunbeam straight up from its plot every three seconds.
  const sun = open()
  calm(sun)
  bloom(sun, 5, 'sunflower')
  sun.update(frame())
  assert.equal(sun.helperBeams.length, 1)
  assert.equal(sun.plots[5]!.timer, HELPER_TICKS.sunflower)
  let t = 0
  while (sun.helperBeams.length && t++ < 120) sun.update(frame())
  assert.equal(
    alive(sun).length,
    54,
    'the sunflower cheered the cloud above it',
  )

  // Beehive: a bee takes one drop near its hive, then rests four seconds.
  const hive = open()
  calm(hive)
  bloom(hive, 3, 'beehive', 0)
  hive.px = 250
  hive.drops = [
    newDrop('straight', plotCenter(3) + 10, 290, 0.01),
    newDrop('straight', plotCenter(3) - 10, 280, 0.01),
  ]
  hive.update(frame())
  assert.equal(hive.drops.length, 1, 'one drop intercepted')
  hive.update(frame())
  assert.equal(hive.drops.length, 1, 'then the bee rests')
  assert.equal(hive.plots[3]!.timer, HELPER_TICKS.beehive - 1)

  // Bean vine: a living umbrella that catches drops and regrows.
  const vine = open()
  calm(vine)
  bloom(vine, 6, 'beanVine', HELPER_TICKS.vineRegrow)
  vine.px = 30
  const vx = plotCenter(6)
  vine.drops = [newDrop('straight', vx, 320, 2)]
  for (let i = 0; i < 8; i++) vine.update(frame())
  assert.equal(vine.drops.length, 0, 'the vine canopy caught the drop')
  const lost = vine.plots[6]!.vine.filter((on) => !on).length
  assert.equal(lost, 1, 'one leaf gone')
  assert.equal(vine.plots[6]!.water, BLOOM_AT, 'and the plot below stayed dry')
  for (let i = 0; i < HELPER_TICKS.vineRegrow; i++) vine.update(frame())
  assert.ok(vine.plots[6]!.vine.every(Boolean), 'the leaf grew back')

  // Pumpkin: a one-time launch that cheers a whole column.
  const pump = open()
  calm(pump)
  const i = 5
  bloom(pump, i, 'pumpkin', 1)
  const cx = plotCenter(i)
  const column = alive(pump).filter((c) => Math.abs(c.x + c.w / 2 - cx) <= 19)
  assert.ok(column.length >= 5)
  pump.update(frame())
  assert.ok(pump.helperBeams[0]?.pierce, 'the pumpkin launches')
  assert.equal(pump.plots[i]!.helper, null, 'one-time: the plot is bare again')
  t = 0
  while (pump.helperBeams.length && t++ < 120) pump.update(frame())
  assert.ok(
    column.every((c) => !c.alive),
    'and the whole column above is cheered',
  )
}

// --- the heartbeat --------------------------------------------------------------------------------
{
  for (const loop of HEARTBEAT_LOOPS) {
    const parsed = parseLoop(loop)
    assert.equal(parsed.length, 32, 'every voice of the heartbeat is 32 steps')
  }
  for (let i = 1; i < HEARTBEAT_LOOPS.length; i++)
    assert.ok(HEARTBEAT_LOOPS[i]!.bpm > HEARTBEAT_LOOPS[i - 1]!.bpm)
  assert.equal(heartbeatTier(20), 0)
  assert.equal(heartbeatTier(1), HEARTBEAT_LOOPS.length - 1)
  const game = open()
  for (let i = 0; i < 40; i++) game.update(frame())
  const slow = game.music!
  assert.ok(slow, 'the Weather plays the heartbeat')
  assert.equal(game.music, slow, 'the same loop object while the tempo holds')
  for (const c of alive(game).slice(0, 52)) game.cheer(c)
  for (let i = 0; i < 40; i++) game.update(frame())
  assert.ok(game.music!.bpm > slow.bpm, 'the tempo rises as the march quickens')
  const menu = open({ select: true })
  assert.equal(menu.music, null, 'no heartbeat on the select')
}

// --- determinism, the pilot probe and the attract demo ------------------------------------------
{
  const scripted = (t: number) => {
    const input = emptyInput()
    input.held.right = t % 240 < 60
    input.held.left = t % 400 > 300
    input.held.a = t % 120 < 70
    input.pressed.a = t % 9 === 0
    return input
  }
  const run = (seed: number) => {
    const g = open({ seed })
    let t = 0
    for (; t < 60 * 60 * 20 && !g.over; t++) {
      g.update(scripted(t))
      if (t % 120 === 0) g.render(fakeCtx)
    }
    return { score: g.score, level: g.level, t, over: g.over }
  }
  const a = run(3)
  assert.deepEqual(run(3), a, 'the seeded sim is deterministic')
  assert.ok(a.over, 'a scripted run ends')
  assert.ok(a.score > 0 && a.score < 2_000_000)

  const idle = open({ seed: 4 })
  let t = 0
  for (; t < 60 * 60 * 10 && !idle.over; t++) idle.update(emptyInput())
  assert.ok(idle.over, 'an idle Sunny is soaked in the end')

  for (const seed of [7, 8, 9]) {
    const demo = open({ seed, demo: true })
    let ticks = 0
    let lances = 0
    let lastBeam = false
    for (; ticks < 60 * 60 * 30 && !demo.over; ticks++) {
      demo.update(emptyInput())
      const lance = !!demo.beam?.pierce
      if (lance && !lastBeam) lances++
      lastBeam = lance
      if (ticks % 200 === 0) demo.render(fakeCtx)
    }
    assert.equal(demo.score, 0, 'the attract demo never scores')
    assert.ok(demo.over, `the attract pilot's run ends (seed ${seed})`)
    assert.ok(lances > 0, 'the pilot shows off the Sun Lance')
  }

  // Every front renders, every cloud and drop kind on screen at once.
  for (let wave = 1; wave <= WEATHER_FRONTS.length; wave++) {
    const g = open()
    g.startWave(wave)
    g.drops = [
      newDrop('straight', 40, 200, 2),
      newDrop('drizzle', 80, 200, 2),
      newDrop('hail', 120, 200, 2),
      newDrop('sleet', 160, 200, 2),
    ]
    for (let i = 0; i < 200; i++) g.update(g.demoInput())
    g.render(fakeCtx)
  }
}

// The authored year begins with six months, three separate playable fronts apiece.
{
  assert.equal(SPRING_SUMMER_FRONTS.length, 18)
  assert.equal(new Set(SPRING_SUMMER_FRONTS.map((f) => f.id)).size, 18)
  assert.deepEqual(
    [...new Set(SPRING_SUMMER_FRONTS.map((f) => f.month))],
    ['MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST'],
  )
  for (const [i, front] of SPRING_SUMMER_FRONTS.entries()) {
    assert.equal(front.season, i < 9 ? 0 : 1)
    assert.equal(front.frontNumber, (i % 3) + 1)
    assert.equal(front.special, i % 3 === 1)
    assert.ok(formationSlots(front.formation).length >= 28)
    assert.equal(calendarFront(i + 1), front)
  }
  assert.equal(calendarFront(19), AUTUMN_WINTER_FRONTS[0])
  assert.equal(calendarFront(37).month, 'RAINBOW DAY')

  const game = gloomInvaders.create({
    rng: mulberry32(23),
    sound: quiet,
    demo: false,
    hiScore: 0,
    selectScreen: true,
  }) as unknown as Game & { save: unknown; mode: string }
  game.update(frame({ pressed: ['down'] }))
  game.update(frame({ pressed: ['down'] }))
  game.update(frame({ pressed: ['a'] }))
  assert.equal(game.mode, 'calendar')
  assert.equal(game.front.id, 'march-front-1')
  assert.deepEqual(game.save, {
    v: 1,
    run: { wave: 1, score: 0, lives: 3 },
  })
  game.score = 4200
  game.lives = 2
  game.startWave(10)
  assert.equal(game.front.id, 'june-front-1')
  assert.equal(
    game.plots.every((plot) => plot.water === 0),
    true,
  )
  assert.deepEqual(game.save, {
    v: 1,
    run: { wave: 10, score: 4200, lives: 2 },
  })
  const resumed = gloomInvaders.create({
    rng: mulberry32(23),
    sound: quiet,
    demo: false,
    hiScore: 0,
    resume: game.save,
  }) as unknown as Game & { save: unknown; mode: string }
  assert.equal(resumed.mode, 'calendar')
  assert.equal(resumed.level, 10)
  assert.equal(resumed.score, 4200)
  assert.equal(resumed.lives, 2)
  assert.equal(resumed.front.id, 'june-front-1')
  assert.equal(
    readGloomCalendarSave({ v: 1, run: { wave: 11, score: 2, lives: 3 } }),
    null,
  )
  assert.equal(
    readGloomCalendarSave({ v: 1, run: { wave: 10, score: -1, lives: 3 } }),
    null,
  )
  assert.equal(
    readGloomCalendarSave({ v: 1, run: { wave: 1, score: 1, lives: 0 } }),
    null,
  )
  const spectator = gloomInvaders.create({
    rng: mulberry32(23),
    sound: quiet,
    demo: true,
    hiScore: 0,
  }) as unknown as Game & { save: unknown }
  assert.equal(spectator.save, null, 'attract mode cannot write a save')

  const challenge = gloomInvaders.create({
    rng: mulberry32(24),
    sound: quiet,
    demo: false,
    hiScore: 0,
  }) as unknown as Game & {
    water(x: number): void
    clearWave(): void
    umbrellaCell(x: number, y: number): unknown
  }
  challenge.chooseMode('calendar')
  challenge.startWave(2)
  for (let i = 0; i < 5; i++) challenge.water(plotCenter(i))
  const before = challenge.score
  challenge.clearWave()
  assert.equal(
    challenge.score - before,
    700,
    'March First Shoots grants 500 for five uniquely watered plots',
  )
  challenge.startWave(10)
  const shieldX = Array.from({ length: W }, (_, i) => i).find((x) =>
    challenge.umbrellaCell(x, 304),
  )
  assert.notEqual(shieldX, undefined, 'umbrellas are intact in June front 1')
  challenge.startWave(11)
  assert.equal(
    challenge.umbrellaCell(shieldX!, 304),
    null,
    'June Brownout removes ordinary umbrella protection',
  )
}

{
  const game = open()
  game.chooseMode('calendar')
  game.startWave(8)
  const state = game as unknown as {
    kites: { x: number; dir: 1 | -1; prizeOffset: number }[]
    kiteTimer: number
    advanceBeam(beam: {
      x: number
      y: number
      half: number
      pierce: boolean
      helper: boolean
    }): boolean
  }
  assert.equal(state.kiteTimer, 6)
  calm(game)
  state.kiteTimer = 1
  game.update(frame())
  assert.equal(state.kites.length, 3, 'May festival launches three kites')
  assert.equal(new Set(state.kites.map((kite) => kite.x)).size, 3)
  const [first, second, third] = state.kites
  const before = game.score
  const hit = (x: number) =>
    state.advanceBeam({ x, y: 40, half: 0, pierce: false, helper: false })
  assert.equal(hit(first!.x), false, 'a plain beam hits one kite')
  assert.deepEqual(state.kites, [second, third])
  assert.ok(game.score > before, 'each kite awards its own prize')
  const afterFirst = game.score
  assert.equal(hit(second!.x), false)
  assert.ok(game.score > afterFirst)
  assert.deepEqual(state.kites, [third])
  const x = third!.x
  game.update(frame())
  assert.notEqual(third!.x, x, 'remaining kite keeps flying')
  assert.equal(hit(third!.x), false)
  assert.equal(state.kites.length, 0)
  game.render(fakeCtx)
  game.startWave(9)
  calm(game)
  state.kiteTimer = 1
  game.update(frame())
  assert.equal(state.kites.length, 1, 'ordinary May front has one kite')
  game.startWave(10)
  assert.equal(state.kites.length, 0, 'next front clears old kites')
  game.chooseMode('classic')
  calm(game)
  state.kiteTimer = 1
  game.update(frame())
  assert.equal(state.kites.length, 1, 'Classic Sky keeps its single kite')
}

// Season bosses interpose at the calendar boundaries without changing front IDs.
{
  type BossGame = Game & {
    boss: {
      kind: string
      phase: number
      ticks: number
      nodes: number[]
      heart: number
    } | null
    waveClear: number
    clearWave(): void
    advanceBeam(beam: {
      x: number
      y: number
      half: number
      pierce: boolean
      helper: boolean
    }): boolean
  }
  for (const wave of [9, 18]) {
    const game = open() as unknown as BossGame
    game.chooseMode('calendar')
    game.startWave(wave)
    game.clearWave()
    for (let i = 0; i < 130; i++) game.update(frame())
    assert.equal(game.level, wave, 'season boss preserves calendar index')
    assert.equal(game.boss?.kind, wave === 9 ? 'mother' : 'rex')
    assert.equal(game.boss?.phase, 1)
    game.render(fakeCtx)
    const hit = (x: number, y: number) =>
      game.advanceBeam({ x, y, half: 0, pierce: false, helper: false })
    for (const x of [64, 144, 224])
      for (let i = 0; i < 3; i++) assert.equal(hit(x, 110), false)
    assert.equal(game.boss?.phase, 2)
    assert.ok(
      alive(game).every((c) => c.kind === (wave === 9 ? 'splitter' : 'diver')),
    )
    for (const cloud of alive(game)) game.cheer(cloud)
    for (const cloud of alive(game)) game.cheer(cloud)
    game.update(frame())
    assert.equal(game.boss?.phase, 3)
    game.render(fakeCtx)
    if (wave === 9) {
      game.boss!.ticks = 719
      game.update(frame())
    } else {
      for (const x of [64, 144, 224])
        for (let i = 0; i < 2; i++) assert.equal(hit(x, 110), false)
      for (let i = 0; i < 6; i++) assert.equal(hit(144, 86), false)
    }
    assert.equal(game.boss, null)
    game.render(fakeCtx)
    game.update(frame({ pressed: ['start'] }))
    assert.equal(game.level, wave + 1)
  }
}

console.log('gloom invaders weather and garden + spring/summer calendar: ok')

// The remaining special fronts and the May Wind Sock use live cabinet mechanics.
{
  const game = open()
  game.chooseMode('calendar')
  game.startWave(7)
  calm(game)
  const wind = alive(game).find((cloud) => cloud.kind === 'windSock')!
  assert.ok(wind)
  wind.x = 20
  wind.tell = 2
  game.drops = [newDrop('straight', 100, 200, 0.01)]
  game.update(frame())
  assert.equal(game.drops[0]!.x, 100, 'the streamer warns before the wind')
  game.update(frame())
  assert.ok(game.drops[0]!.x > 100, 'a gust moves a falling drop sideways')
  game.render(fakeCtx)
  const summerMusic = game.music
  game.startWave(14)
  calm(game)
  assert.notEqual(game.music, summerMusic, 'summer has its own music loop')
  const picnic = game as unknown as {
    picnicHearts: number
    landed(x: number): void
    clearWave(): void
  }
  picnic.landed(10)
  assert.equal(picnic.picnicHearts, 3)
  picnic.landed(W / 2)
  assert.equal(picnic.picnicHearts, 2)
  const score = game.score
  picnic.clearWave()
  assert.equal(game.score - score, 1400 + 500, 'dry picnic earns a bonus')
  game.render(fakeCtx)
  game.startWave(17)
  calm(game)
  assert.equal(picnic.picnicHearts, 3, 'front reset')
  for (let i = 0; i < 150; i++) {
    game.update(frame())
    game.render(fakeCtx)
  }
  game.chooseMode('classic')
  calm(game)
  assert.ok(alive(game).every((cloud) => cloud.kind !== 'windSock'))
}

// The Seed Shed: shop freezes play, purchases are capped, and season checkpoints retain upgrades.
{
  const game = open() as Game & { save: unknown }
  game.chooseMode('calendar')
  game.startWave(9)
  calm(game)
  const state = game as unknown as {
    seedProgress: {
      seeds: number
      plots: number
      cover: number
      lance: number
      hint: boolean
    }
    seedShed: { cursor: number; next: number; message: string } | null
    lanceCharge: number
  }
  const cloud = alive(game)[0]!
  game.cheer(cloud)
  assert.equal(state.seedProgress.seeds, 1)
  state.seedProgress.seeds = 400
  state.seedShed = { cursor: 0, next: 10, message: 'TEST' }
  const buy = () => game.update(frame({ pressed: ['a'] }))
  buy()
  assert.equal(state.seedProgress.plots, 1)
  assert.equal(state.seedProgress.seeds, 345)
  for (let i = 0; i < 3; i++) buy()
  assert.equal(state.seedProgress.plots, 3)
  assert.equal(state.seedProgress.seeds, 235, 'the cap prevents overspending')
  game.update(frame({ pressed: ['down'] }))
  buy()
  assert.equal(state.seedProgress.cover, 1)
  game.update(frame({ pressed: ['down'] }))
  buy()
  assert.equal(state.lanceCharge, LANCE_CHARGE - 6)
  game.update(frame({ pressed: ['down'] }))
  const lives = game.lives
  buy()
  assert.equal(game.lives, lives, 'insufficient seeds cannot purchase a life')
  game.update(frame({ pressed: ['down'] }))
  buy()
  assert.equal(state.seedProgress.hint, true)
  game.render(fakeCtx)
  game.update(frame({ pressed: ['start'] }))
  assert.equal(game.level, 10)
  assert.equal(state.seedShed, null)
  assert.equal(game.plots.filter((p) => p.helper).length, 3)
  const resumed = gloomInvaders.create({
    rng: mulberry32(81),
    sound: quiet,
    demo: false,
    hiScore: 0,
    resume: game.save,
  }) as unknown as Game
  assert.equal(resumed.level, 10)
  assert.equal(resumed.plots.filter((p) => p.helper).length, 3)
  assert.equal(
    (resumed as unknown as typeof state).lanceCharge,
    LANCE_CHARGE - 6,
  )
  game.chooseMode('classic')
  assert.equal(state.lanceCharge, LANCE_CHARGE)
  assert.equal(state.seedProgress.seeds, 0)
  assert.equal(
    readGloomCalendarSave({
      v: 1,
      run: {
        wave: 10,
        score: 0,
        lives: 3,
        shed: { seeds: -1, plots: 0, cover: 0, lance: 0, hint: false },
      },
    }),
    null,
  )
}

// Exercise every authored front with seeded gameplay and headless rendering.
for (let wave = 1; wave <= 18; wave++) {
  const game = open({ seed: wave + 100 })
  game.chooseMode('calendar')
  game.startWave(wave)
  for (let tick = 0; tick < 600 && !game.over; tick++) {
    game.update(game.demoInput())
    if (tick % 60 === 0) game.render(fakeCtx)
  }
  assert.ok(Number.isFinite(game.score), 'front score remains finite')
  game.render(fakeCtx)
}

// Rainbow Hour rewards a beam through the visible arc, not merely the fourth cheer.
{
  const game = open()
  game.chooseMode('calendar')
  game.startWave(5)
  calm(game)
  const state = game as unknown as {
    rainbowArc: { x: number; y: number; ticks: number } | null
    prismShots: number
    advanceBeam(beam: {
      x: number
      y: number
      half: number
      pierce: boolean
      helper: boolean
    }): boolean
  }
  for (const cloud of alive(game).slice(0, 4)) game.cheer(cloud)
  const arc = state.rainbowArc!
  assert.ok(arc)
  assert.equal(state.prismShots, 0)
  game.render(fakeCtx)
  state.advanceBeam({
    x: arc.x,
    y: arc.y - 28 + 4,
    half: 0,
    pierce: false,
    helper: false,
  })
  assert.equal(state.rainbowArc, null)
  assert.equal(state.prismShots, 1)
  game.startWave(6)
  assert.equal(state.rainbowArc, null)
}

// The authored campaign advances pressure per month, while ranked modes retain
// their arcade curve and the classic last-cloud hurry.
{
  assert.deepEqual(
    [1, 3, 4, 9, 19, 36].map(calendarPressure),
    [1, 1, 2, 3, 7, 12],
  )
  type PacingProbe = Game & {
    pressureLevel: number
    stepTimer: number
    march(): void
  }
  const calendar = open() as unknown as PacingProbe
  calendar.chooseMode('calendar')
  calendar.startWave(9)
  assert.equal(calendar.pressureLevel, 3)
  calendar.clouds.slice(1).forEach((c) => {
    c.alive = false
  })
  calendar.stepTimer = 1
  calendar.march()
  assert.equal(calendar.stepTimer, 3)
  calendar.chooseMode('endless')
  calendar.startWave(9)
  assert.equal(calendar.pressureLevel, 9)
  calendar.clouds.slice(1).forEach((c) => {
    c.alive = false
  })
  calendar.stepTimer = 1
  calendar.march()
  assert.equal(calendar.stepTimer, 1)
}

// Calendar pilot starts at the first front and never uses staged wave transitions.
// Record its actual progression and elapsed simulated time; a loss is legitimate.
{
  const run = (seed: number) => {
    const game = open({ seed })
    game.chooseMode('calendar')
    let ticks = 0
    const losses: Array<{ level: number; reason: string; tick: number }> = []
    let lives = game.lives
    while (!game.over && game.level <= 18 && ticks < 60 * 60 * 40) {
      game.update(game.demoInput())
      ticks++
      if (game.lives < lives)
        losses.push({
          level: game.level,
          reason:
            (game as unknown as { banner: { text: string } | null }).banner
              ?.text ?? 'hit',
          tick: ticks,
        })
      lives = game.lives
    }
    assert.ok(
      game.over || game.level === 19,
      'the continuous pilot must end or finish the half-year',
    )
    return {
      level: game.level,
      over: game.over,
      score: game.score,
      ticks,
      losses,
    }
  }
  const result = run(17)
  assert.deepEqual(run(17), result, 'calendar pilot replay is deterministic')
  assert.ok(result.score > 0)
  console.log('Gloom calendar continuous pilot:', JSON.stringify(result))
}

// All 36 calendar fronts are authored, with the new seasons and their own weather.
{
  assert.equal(CALENDAR_FRONTS.length, 36)
  assert.equal(new Set(CALENDAR_FRONTS.map((f) => f.id)).size, 36)
  assert.deepEqual(
    [...new Set(AUTUMN_WINTER_FRONTS.map((f) => f.month))],
    ['SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER', 'JANUARY', 'FEBRUARY'],
  )
  for (const [i, front] of AUTUMN_WINTER_FRONTS.entries()) {
    const game = open({ seed: 100 + i })
    game.chooseMode('calendar')
    game.startWave(19 + i)
    assert.equal(calendarFront(19 + i), front)
    assert.equal(front.season, i < 9 ? 2 : 3)
    for (let tick = 0; tick < 600 && !game.over; tick++)
      game.update(game.demoInput())
    game.render(fakeCtx)
  }
  const slow = newDrop('snow', 100, 100, 2)
  stepDrop(slow, 0)
  assert.ok(slow.y > 100 && slow.y < 102)
  assert.equal(
    readGloomCalendarSave({ v: 1, run: { wave: 28, score: 100, lives: 2 } })
      ?.run.wave,
    28,
  )
}

// The autumn and final encounters use the same beam collision as the first bosses.
{
  type FinalGame = Game & {
    boss: { kind: string; phase: number; ticks: number; heart: number } | null
    charms: number
    leap: number
    ending: { festival: boolean } | null
    startBoss(): void
    bossTargets(): Array<{ x: number; y: number; index: number }>
    advanceBeam(beam: {
      x: number
      y: number
      half: number
      pierce: boolean
      helper: boolean
    }): boolean
    clearWave(): void
    captured: Map<unknown, Cloud>
    seedShed: unknown
  }
  const game = open() as unknown as FinalGame
  game.chooseMode('calendar')
  const strike = () => {
    const target = game.bossTargets()[0]!
    assert.ok(target)
    game.advanceBeam({
      x: target.x,
      y: target.y + 2,
      half: 0,
      pierce: false,
      helper: false,
    })
  }
  game.startWave(27)
  game.startBoss()
  assert.equal(game.boss?.kind, 'twister')
  for (let i = 0; i < 12; i++) strike()
  assert.equal(game.boss?.phase, 2)
  assert.equal(game.captured.size, 4)
  for (const cloud of alive(game)) game.cheer(cloud)
  game.update(frame())
  assert.equal(game.captured.size, 0)
  assert.equal(game.boss?.phase, 3)
  for (let i = 0; i < 5; i++) strike()
  assert.ok(game.seedShed)
  game.update(frame({ pressed: ['start'] }))
  assert.equal(game.level, 28)
  assert.equal(game.save?.run.wave, 28)

  for (let i = 0; i < 12; i++) {
    game.startWave(i * 3 + 2)
    game.clearWave()
  }
  assert.equal(game.charms, 4095)
  game.startWave(36)
  game.startBoss()
  assert.equal(game.boss?.kind, 'gloom')
  assert.equal(alive(game).length, 33)
  for (const cloud of alive(game)) game.cheer(cloud)
  for (const cloud of alive(game)) game.cheer(cloud)
  game.update(frame())
  assert.equal(game.boss?.phase, 2)
  for (let i = 0; i < 10; i++) strike()
  assert.equal(game.boss?.phase, 3)
  assert.ok(game.plots.every((p) => p.helper))
  for (let i = 0; i < 10 && game.boss; i++) strike()
  assert.equal(game.level, 37)
  assert.equal(game.save?.run.charms, 4095)
  assert.equal(game.save?.run.wave, 37)
  for (const wave of [37, 38, 39]) {
    game.startWave(wave)
    game.clearWave()
    for (let i = 0; i < 130; i++) game.update(frame())
  }
  assert.equal(game.ending?.festival, true)
  game.render(fakeCtx)
  assert.equal(game.save?.run.leap, 1)
  assert.equal(game.save?.run.wave, 1)
  game.update(frame({ pressed: ['a'] }))
  assert.equal(game.over, true)
  const next = gloomInvaders.create({
    rng: mulberry32(8),
    sound: quiet,
    demo: false,
    hiScore: 0,
    resume: game.save,
  }) as unknown as FinalGame
  assert.equal(next.level, 1)
  assert.equal(next.leap, 1)
  assert.equal(next.charms, 0)
}

// Autumn and winter rules: test the live collision and control paths.
{
  type WeatherGame = Game & {
    snow: number[]
    scarecrow: number
    captured: Map<unknown, Cloud>
    moonX(): number
    dropAlive(d: ReturnType<typeof newDrop>): boolean
    landed(x: number): void
    shine(lance: boolean): void
    movePlayer(input: ReturnType<typeof emptyInput>): void
    advanceBeam(beam: {
      x: number
      y: number
      half: number
      pierce: boolean
      helper: boolean
    }): boolean
    finishBoss(): void
    startBoss(): void
    ending: { festival: boolean } | null
    charms: number
    clearWave(): void
    umbrellas: Array<{ cells: boolean[] }>
  }
  const game = open() as unknown as WeatherGame
  game.chooseMode('calendar')
  game.startWave(19)
  calm(game)
  const fog = alive(game).find((c) => c.kind === 'fogVeil')!
  game.advanceBeam({
    x: fog.x - 8,
    y: fog.y + 10,
    half: 0,
    pierce: false,
    helper: false,
  })
  assert.ok(
    fog.flash > 0 && fog.alive,
    'a near miss reveals fog without cheering it',
  )

  game.startWave(20)
  calm(game)
  const cloud = alive(game)[0]!
  cloud.x = game.moonX() - 80
  game.cheer(cloud)
  assert.ok(cloud.alive, 'Harvest Moon blocks cheering outside its light')
  cloud.x = game.moonX() - cloud.w / 2
  game.cheer(cloud)
  assert.equal(cloud.alive, false)

  game.startWave(22)
  calm(game)
  const tractor = alive(game).find((c) => c.kind === 'tractor')!
  tractor.tell = 1
  tractor.tellKind = 'straight'
  game.update(frame())
  assert.equal(game.captured.size, 1)
  game.cheer(tractor)
  assert.equal(game.captured.size, 0)

  game.startWave(23)
  calm(game)
  assert.equal(game.scarecrow, 3)
  game.shine(false)
  assert.equal(game.helperBeams.length, 1)
  for (let i = 0; i < 3; i++) game.landed(W / 2)
  assert.equal(game.scarecrow, 0)

  game.startWave(28)
  game.px = plotCenter(5)
  assert.equal(game.dropAlive(newDrop('snow', game.px, 367, 1)), false)
  assert.equal(game.snow[5], 1)
  const before = game.px
  game.movePlayer(frame({ held: ['right'] }))
  assert.ok(game.px - before < 2)
  game.shine(false)
  assert.equal(game.snow[5], 0)

  game.startWave(29)
  game.px = plotCenter(4)
  game.shine(false)
  assert.equal(game.beam?.half, 2, 'lanterns widen a sunbeam in their lane')
  game.startWave(32)
  assert.ok(game.snow.every((n) => n === 2))
  const thawed: number[] = game.snow
  thawed.fill(0)
  const score = game.score
  game.clearWave()
  assert.equal(game.score - score, 3200 + 1000)

  game.startWave(35)
  game.umbrellas[0]!.cells.fill(false)
  game.clearWave()
  assert.equal(game.charms & (1 << 11), 0, 'missing cover forfeits the charm')
  game.startWave(36)
  game.startBoss()
  game.finishBoss()
  assert.equal(
    game.ending?.festival,
    false,
    'ordinary completion has its own ending',
  )
  game.render(fakeCtx)
  assert.equal(
    readGloomCalendarSave({
      v: 1,
      run: { wave: 37, score: 0, lives: 3, charms: 4094 },
    }),
    null,
  )
}

// Real resumed pilots start at a season checkpoint and advance without staged transitions.
for (const wave of [19, 28]) {
  const game = gloomInvaders.create({
    rng: mulberry32(181 + wave),
    sound: quiet,
    demo: false,
    hiScore: 0,
    resume: { v: 1, run: { wave, score: 0, lives: 3 } },
  }) as unknown as Game
  let ticks = 0
  while (!game.over && game.level < wave + 9 && ticks < 60 * 60 * 40) {
    game.update(game.demoInput())
    ticks++
  }
  assert.ok(game.over || game.level >= wave + 9)
  console.log(
    'Gloom late-season pilot:',
    JSON.stringify({
      start: wave,
      level: game.level,
      over: game.over,
      ticks,
      score: game.score,
    }),
  )
}

// An invasion loses Dry Feet just like a direct drop, and medals earned in a
// forecast survive reopening the cabinet without overwriting calendar progress.
{
  type MedalGame = Game & {
    invaded(): void
    clearWave(): void
    medals: number[]
    frontHit: boolean
    seedShed: { cursor: number; next: number; message: string } | null
    seedProgress: { seeds: number; plots: number }
  }
  const game = open() as unknown as MedalGame
  game.chooseMode('calendar')
  game.startWave(10)
  const checkpoint = game.save!.run.wave
  game.chooseMode('endless')
  game.invaded()
  assert.equal(game.frontHit, true)
  game.clearWave()
  assert.equal(game.medals[0]! & 1, 0, 'invasions forfeit Dry Feet')
  assert.equal(game.save!.run.wave, checkpoint)
  game.startWave(2)
  game.clearWave()
  assert.ok(game.medals[1]! & 1)
  const reopened = gloomInvaders.create({
    rng: mulberry32(93),
    sound: quiet,
    demo: false,
    hiScore: 0,
    resume: game.save,
  }) as unknown as MedalGame
  assert.equal(reopened.level, checkpoint)
  assert.deepEqual(reopened.medals, game.medals)
  const fresh = open() as unknown as MedalGame
  fresh.chooseMode('endless')
  fresh.clearWave()
  assert.equal(fresh.save?.run.wave, 1)
  assert.ok(fresh.save?.run.medals?.[0])
  const demo = open({ demo: true }) as unknown as MedalGame
  demo.chooseMode('endless')
  demo.clearWave()
  assert.equal(demo.save, null)

  game.chooseMode('calendar')
  game.seedProgress.seeds = 55
  game.seedShed = { cursor: 0, next: 19, message: 'TEST' }
  const buy = game.demoInput()
  assert.equal(buy.pressed.a, true, 'pilot spends earned seeds on upgrades')
  game.update(buy)
  assert.equal(game.seedProgress.plots, 1)
  assert.equal(game.seedProgress.seeds, 0)
  assert.equal(game.demoInput().pressed.start, true)
}

// Forecast seeds are independent of the cabinet's initial RNG; rank only solo forecasts.
{
  type ForecastGame = Game & {
    secondX: number
    secondBeam: unknown
    clearWave(): void
    medals: number[]
    frontHit: boolean
    wateredThisFront: Set<number>
    frontTicks: number
  }
  const one = open({ seed: 10 }) as unknown as ForecastGame
  const two = open({ seed: 20 }) as unknown as ForecastGame
  one.chooseMode('daily', '2026-12-07')
  two.chooseMode('daily', '2026-12-07')
  assert.equal(one.scoreBoard, 'gloom-invaders-daily-2026-12-07')
  assert.equal(two.scoreBoard, one.scoreBoard)
  for (let i = 0; i < 180; i++) {
    one.update(frame())
    two.update(frame())
  }
  assert.deepEqual(one.clouds, two.clouds)
  assert.deepEqual(one.drops, two.drops)
  one.chooseMode('endless')
  assert.equal(one.scoreBoard, 'gloom-invaders')
  one.startWave(37)
  one.frontHit = false
  one.wateredThisFront = new Set(Array.from({ length: 11 }, (_, i) => i))
  one.frontTicks = 100
  one.clearWave()
  assert.equal(one.medals[0], 7)
  one.setPlayers(2)
  one.chooseMode('coop')
  assert.equal(one.scoreBoard, null)
  const before = one.secondX
  one.update(frame(), [frame(), frame({ pressed: ['a'], held: ['right'] })])
  assert.ok(one.secondX > before && one.secondBeam)
  assert.ok(one.px < W / 2)
  one.render(fakeCtx)
}
