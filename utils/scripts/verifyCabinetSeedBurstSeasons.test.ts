// Seed Burst depth pass, slice 2 (conductor kr-arcade/t-137, depth-pass CABINETS.md section 24):
// Spring and Summer. Twelve authored plots with their season's tile set, title card and music;
// regrowing hedges, watering cans, irrigation channels, glass panes and springy mushrooms; the
// Bonus Beds (Butterfly Release, Sprinkler Dash); Old Bramblebeard and Hothouse Hector; the Potting
// Shed; save and resume at each season start. Ends with a pilot probe.
//
//   npx tsx utils/scripts/verifyCabinetSeedBurstSeasons.test.ts
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { mulberry32 } from '../arcade/curve'
import seedBurst from '../arcade/games/seedBurst'
import { Bramblebeard, Hector } from '../arcade/seedBurst/bosses'
import { HarvestScarecrow, FrostTopiary } from '../arcade/seedBurst/lateBosses'
import { GrumbleBlight } from '../arcade/seedBurst/midnightBoss'
import type { BossHost, Tile } from '../arcade/seedBurst/bosses'
import { SEASON_LOOKS } from '../arcade/seedBurst/looks'
import { AUTUMN_PLOTS, WINTER_PLOTS } from '../arcade/seedBurst/latePlots'
import { planPlot, type PlotPlan } from '../arcade/seedBurst/plots'
import * as MUSIC from '../arcade/seedBurst/music'
import {
  PLOTS,
  MAIN_PLOTS,
  MIDNIGHT_START,
  midnightUnlocked,
  allGolden,
  tourStep,
  PLOT_COLS,
  SEASONS,
  STEPS_PER_SEASON,
  campaignStep,
  parseMask,
} from '../arcade/seedBurst/plots'
import {
  ALL_MEDALS,
  FULL_BLOOM,
  NO_BONKS,
  SWIFT_GATE,
  plotMedals,
} from '../arcade/seedBurst/medals'
import { readSeedSave } from '../arcade/seedBurst/save'
import { nextVariety, shedBlock, shedPrice } from '../arcade/seedBurst/shed'
import { parseLoop } from '../arcade/sound'
import type { InputFrame } from '../arcade/types'

const quiet = { play: () => {} }
const FUSE = 150
const empty = (): InputFrame => ({
  held: {
    up: false,
    down: false,
    left: false,
    right: false,
    a: false,
    b: false,
    start: false,
  },
  pressed: {
    up: false,
    down: false,
    left: false,
    right: false,
    a: false,
    b: false,
    start: false,
  },
})
const tap = (button: keyof InputFrame['held']) => {
  const frame = empty()
  frame.held[button] = true
  frame.pressed[button] = true
  return frame
}
const hold = (button: keyof InputFrame['held']) => {
  const frame = empty()
  frame.held[button] = true
  return frame
}
const COLS = PLOT_COLS
const key = (x: number, y: number) => y * COLS + x

// --- the campaign as data ---------------------------------------------------------------

assert.deepEqual(
  SEASONS.map((s) => s.id),
  ['spring', 'summer', 'autumn', 'winter'],
)
assert.equal(MAIN_PLOTS.length, 24, 'twenty-four regular plots')
assert.equal(PLOTS.length, 28, 'four secret plots')
for (const s of SEASONS) {
  assert.equal(s.plots.length, 6, `${s.id}: six plots`)
  assert.ok(s.bonus.bonus && s.boss.boss, `${s.id}: a Bonus Bed and a boss`)
  assert.ok(SEASON_LOOKS[s.id], `${s.id}: its own tile set`)
}
const SPRING_GRUMPS = ['gnat', 'drifter', 'sniffer', 'slug', 'mole']
const SUMMER_GRUMPS = [
  'gnat',
  'drifter',
  'sniffer',
  'hopper',
  'bully',
  'thief',
  'puffball',
]
for (const p of SEASONS[0]!.plots)
  for (const k of Object.keys(p.grumps))
    assert.ok(SPRING_GRUMPS.includes(k), `${p.id}: ${k} is a spring grump`)
for (const p of SEASONS[1]!.plots)
  for (const k of Object.keys(p.grumps))
    assert.ok(SUMMER_GRUMPS.includes(k), `${p.id}: ${k} is a summer grump`)
// Spring's plots grow back and hold watering cans; Summer's have channels, glass and mushrooms.
const springMasks = SEASONS[0]!.plots.map((p) => parseMask(p.mask))
const summerMasks = SEASONS[1]!.plots.map((p) => parseMask(p.mask))
assert.ok(SEASONS[0]!.plots.filter((p) => p.regrow).length >= 4)
assert.ok(springMasks.filter((m) => m.cans.length).length >= 4)
assert.ok(summerMasks.some((m) => m.channels.size))
assert.ok(summerMasks.some((m) => m.glass.length))
assert.ok(summerMasks.some((m) => m.mushrooms.length))
assert.ok(!SEASONS[1]!.plots.some((p) => p.regrow), 'summer hedges stay cut')
assert.equal(parseMask(SEASONS[1]!.boss.mask).valves.length, 4, 'four valves')
// Steps: plots 1-3, the Bonus Bed, plots 4-6, the boss; then the next season, then a lap.
const kinds = Array.from(
  { length: STEPS_PER_SEASON },
  (_, i) => campaignStep(i).kind,
)
assert.deepEqual(kinds, [
  'plot',
  'plot',
  'plot',
  'bonus',
  'plot',
  'plot',
  'plot',
  'boss',
])
assert.equal(campaignStep(8).season.id, 'summer')
assert.equal(campaignStep(8).plan.plot.id, SEASONS[1]!.plots[0]!.id)
assert.equal(campaignStep(4).plan.plot.id, SEASONS[0]!.plots[3]!.id)
assert.equal(campaignStep(16).season.id, 'autumn')
assert.equal(campaignStep(24).season.id, 'winter')
const lap = campaignStep(32)
assert.equal(lap.season.id, 'spring')
assert.equal(lap.lap, 1)
assert.ok(lap.plan.speed > campaignStep(0).plan.speed, 'a lap is quicker')
// Music: a loop per season, the bosses, the Bonus Beds and the shed, all valid.
for (const loop of Object.values(MUSIC)) assert.ok(parseLoop(loop).length > 0)

// --- the cabinet ------------------------------------------------------------------------------

type Dir = { dx: number; dy: number }
type Gardener = {
  tx: number
  ty: number
  nx: number
  ny: number
  p: number
  facing: Dir
  safe: number
  down: number
  pods: number
  range: number
  pouch: string[]
  seed: number
  bouncing: boolean
  gloves: boolean
  wellies: boolean
  trellis: number
  bee: boolean
}
type Grump = {
  kind: string
  tx: number
  ty: number
  p: number
  speed: number
  dead: boolean
}
type Inner = {
  over: boolean
  score: number
  level: number
  lives: number
  save: unknown
  music: unknown
  grid: number[]
  gardeners: Gardener[]
  grumps: Grump[]
  pods: { x: number; y: number; variety: string; fuse: number }[]
  blooms: { x: number; y: number }[]
  powers: Map<number, string>
  hidden: Map<number, string>
  stumps: Map<number, { t: number }>
  soaked: Set<number>
  cracked: Map<number, unknown>
  channels: Map<number, Dir>
  channelsOn: boolean
  mushrooms: Set<number>
  dashSeeds: { k: number; t: number; gold: boolean }[]
  bonusCaught: number
  boss: {
    hitsLeft: number
    phase: number
    done: boolean
    weak(): Tile[]
  } | null
  shed: { cursor: number; note: string; ticks: number } | null
  offer: unknown
  card: number
  clear: number
  timer: number
  spares: number
  seeds: number
  hint: boolean
  stepIndex: number
  step: { season: { id: string }; kind: string; inSeason: number }
  buildStep(i: number): void
  newGrump(kind: string, x: number, y: number): Grump
  update(input: InputFrame, players?: InputFrame[]): void
  render(g: CanvasRenderingContext2D): void
}
function game(
  seed = 3,
  options: { resume?: unknown; demo?: boolean } = {},
): Inner {
  return seedBurst.create({
    rng: mulberry32(seed),
    sound: quiet,
    demo: options.demo ?? false,
    hiScore: 0,
    resume: options.resume,
  }) as unknown as Inner
}
/** Campaign step `step`, card skipped, no grumps, the gardener safe for a while. */
function at(step: number, seed = 3): Inner {
  const g = game(seed)
  g.buildStep(step)
  g.card = 0
  g.grumps = []
  g.gardeners[0]!.safe = 9999
  return g
}
function run(g: Inner, ticks: number, frame: () => InputFrame = empty) {
  for (let i = 0; i < ticks && !g.over; i++) g.update(frame())
}
function place(gd: Gardener, x: number, y: number) {
  gd.tx = gd.nx = x
  gd.ty = gd.ny = y
  gd.p = 0
}

// The season title card: shown at a season start, skippable after a moment, never mid-season.
{
  const g = game()
  assert.ok(g.card > 0, 'the spring card')
  g.update(tap('a'))
  assert.ok(g.card > 0, 'too soon to skip')
  run(g, 45)
  g.update(tap('a'))
  assert.equal(g.card, 0, 'skipped')
  g.buildStep(1)
  assert.equal(g.card, 0, 'no card mid-season')
  g.buildStep(8)
  assert.ok(g.card > 0, 'the summer card')
  assert.equal(g.step.season.id, 'summer')
}

// Regrowing hedges (Spring): a cut hedge leaves a stump that sprouts back; a second bloom digs it out.
{
  const g = at(1)
  const gd = g.gardeners[0]!
  gd.range = 1
  place(gd, 1, 2)
  // (1,3) is a hedge on The Lettuce Rows.
  g.grid[key(1, 3)] = 2
  g.hidden.delete(key(1, 3))
  g.update(tap('a'))
  run(g, FUSE)
  assert.equal(g.grid[key(1, 3)], 0, 'cut')
  assert.ok(g.stumps.has(key(1, 3)), 'a stump is left')
  place(gd, 13, 11)
  run(g, 60 * 20 + 5)
  assert.equal(g.grid[key(1, 3)], 2, 'it sprouted back after twenty seconds')
  // Cut it again and bloom the stump a second time: gone for good.
  place(gd, 1, 2)
  g.update(tap('a'))
  run(g, FUSE)
  assert.ok(g.stumps.has(key(1, 3)))
  place(gd, 1, 4)
  g.update(tap('a'))
  run(g, FUSE)
  assert.ok(!g.stumps.has(key(1, 3)), 'dug out')
  place(gd, 13, 11)
  run(g, 60 * 21)
  assert.equal(g.grid[key(1, 3)], 0, 'and it stays cut')
}

// Watering cans (Spring): a bloom tips one and soaks its row; the next burst along it reaches double.
{
  const g = at(1)
  const gd = g.gardeners[0]!
  // The Lettuce Rows has a can at (3,5). Clear the row around it.
  for (let x = 1; x < 14; x++)
    if (g.grid[key(x, 5)] === 2) g.grid[key(x, 5)] = 0
  assert.equal(g.grid[key(3, 5)], 3, 'a can')
  place(gd, 1, 5)
  g.update(tap('a'))
  run(g, FUSE)
  assert.equal(g.grid[key(3, 5)], 0, 'tipped')
  assert.ok(g.soaked.has(5), 'row 5 soaked')
  place(gd, 5, 5)
  g.update(tap('a'))
  run(g, FUSE - 1)
  const reach =
    Math.max(...g.blooms.filter((b) => b.y === 5).map((b) => b.x)) - 5
  assert.equal(reach, gd.range * 2, 'double reach along the soaked row')
  assert.ok(!g.soaked.has(5), 'and the soak is spent')
}

// Glass panes (Summer): the first bloom cracks one, a second burst shatters it.
{
  const g = at(10)
  const gd = g.gardeners[0]!
  // Thieves' Corner has glass at (6,3).
  for (const [x, y] of [
    [5, 3],
    [5, 2],
    [5, 1],
  ])
    if (g.grid[key(x!, y!)] === 2) g.grid[key(x!, y!)] = 0
  assert.equal(g.grid[key(6, 3)], 4, 'a pane')
  place(gd, 5, 3)
  g.update(tap('a'))
  run(g, FUSE)
  assert.equal(g.grid[key(6, 3)], 4, 'still standing')
  assert.ok(g.cracked.has(key(6, 3)), 'cracked')
  place(gd, 5, 3)
  g.update(tap('a'))
  run(g, FUSE)
  assert.equal(g.grid[key(6, 3)], 0, 'shattered')
}

// Irrigation channels (Summer): an idle gardener, a pod and a grump are carried along.
{
  const g = at(9)
  const gd = g.gardeners[0]!
  // Bully Lane: row 5 flows right from x=1 to x=6.
  assert.deepEqual(g.channels.get(key(2, 5)), { dx: 1, dy: 0 })
  place(gd, 2, 5)
  run(g, 22)
  assert.ok(gd.tx > 2, 'the gardener drifted downstream')
  const pg = at(9)
  const pgd = pg.gardeners[0]!
  // Plant while stepping up off the channel, so nothing stands in the pod's way.
  pg.grid[key(3, 4)] = 0
  pg.grid[key(3, 3)] = 0
  place(pgd, 3, 5)
  const plantAndGo = tap('a')
  plantAndGo.held.up = true
  pg.update(plantAndGo)
  run(pg, 40, () => hold('up'))
  assert.equal(pgd.ty, 3, 'the gardener walked off')
  assert.ok(pg.pods[0]!.x > 3, 'the pod floated along')
  const gr = pg.newGrump('gnat', 3, 7)
  pg.grumps = [gr]
  const x0 = gr.tx
  run(pg, 80)
  assert.ok(gr.tx < x0 || pg.grumps[0] !== gr, 'row 7 carries the gnat left')
}

// Springy mushrooms (Summer): step on one and bounce two tiles on, over a hedge, untouchable.
{
  const g = at(8)
  const gd = g.gardeners[0]!
  // Hopscotch Hedges: a mushroom at (7,3); put a hedge at (7,2) to bounce over.
  assert.ok(g.mushrooms.has(key(7, 3)))
  g.grid[key(7, 2)] = 2
  g.grid[key(7, 1)] = 0
  g.grid[key(7, 4)] = 0
  place(gd, 7, 4)
  gd.facing = { dx: 0, dy: -1 }
  let bounced = false
  for (let i = 0; i < 60 && gd.ty !== 1; i++) {
    g.update(hold('up'))
    bounced ||= gd.bouncing
  }
  assert.ok(bounced, 'it bounced')
  assert.deepEqual([gd.tx, gd.ty], [7, 1], 'two tiles on, over the hedge')
  assert.equal(g.grid[key(7, 2)], 2, 'the hedge is untouched')
}

// Butterfly Release: no bonks, caterpillars wander, chains double, thirty seconds, then on.
{
  const g = game()
  g.buildStep(3)
  g.card = 0
  const gd = g.gardeners[0]!
  gd.safe = 0
  assert.equal(g.step.kind, 'bonus')
  run(g, 2)
  assert.ok(
    g.grumps.length >= 5 && g.grumps.every((c) => c.kind === 'caterpillar'),
  )
  const cat = g.grumps[0]!
  place(gd, cat.tx, cat.ty)
  run(g, 30)
  assert.equal(gd.down, 0, 'caterpillars are harmless')
  // Line up three still caterpillars in one burst: 50, 100, 200.
  g.grumps = [
    g.newGrump('caterpillar', 3, 1),
    g.newGrump('caterpillar', 4, 1),
    g.newGrump('caterpillar', 1, 3),
  ]
  for (const c of g.grumps) c.speed = 0
  place(gd, 1, 1)
  gd.range = 3
  const before = g.score
  g.update(tap('a'))
  run(g, FUSE)
  assert.equal(gd.down, 0, 'blooms do not bonk in a Bonus Bed')
  assert.ok(g.score - before >= 50 + 100 + 200, 'every chain doubles')
  assert.ok(g.bonusCaught >= 3)
  run(g, 60 * 30)
  assert.ok(
    g.clear > 0 || g.stepIndex === 4,
    'the bed ends after thirty seconds',
  )
  run(g, 200)
  assert.equal(g.stepIndex, 4, 'and the season goes on')
}

// Sprinkler Dash: seeds land on the conveyors, ride them, fall off the end unless caught.
{
  const g = at(11)
  const gd = g.gardeners[0]!
  place(gd, 1, 11)
  let spawned = 0
  let fell = false
  for (let i = 0; i < 400; i++) {
    const n = g.dashSeeds.length
    g.update(empty())
    if (g.dashSeeds.length > n) spawned++
    if (g.dashSeeds.length < n) fell = true
  }
  assert.ok(spawned >= 10, 'seeds keep coming')
  assert.ok(fell, 'uncaught seeds fall off the end')
  assert.equal(g.bonusCaught, 0)
  // Stand at a lane's end (pushing against the pillar, so the water can't carry you off) and
  // catch what comes along.
  place(gd, 12, 3)
  for (let i = 0; i < 600 && !g.bonusCaught; i++) g.update(hold('up'))
  assert.ok(g.bonusCaught > 0, 'caught a seed')
}

// --- the bosses, driven through a test host -------------------------------------------------

function testHost(
  open: (x: number, y: number) => boolean,
  gardeners: Tile[],
): BossHost & {
  hedges: Set<string>
  bonks: string[]
  channels: boolean
  said: string[]
} {
  const hedges = new Set<string>()
  const host = {
    hedges,
    bonks: [] as string[],
    channels: false,
    said: [] as string[],
    rng: mulberry32(5),
    ground: (x: number, y: number) =>
      x > 0 && y > 0 && x < 14 && y < 12 && open(x, y),
    free: (x: number, y: number) =>
      host.ground(x, y) &&
      !hedges.has(`${x},${y}`) &&
      !gardeners.some((g) => g.x === x && g.y === y),
    hedge: (x: number, y: number) => hedges.has(`${x},${y}`),
    podAt: () => false,
    gardeners: () => gardeners,
    plantHedge: (x: number, y: number) => void hedges.add(`${x},${y}`),
    clearHedge: (x: number, y: number) => void hedges.delete(`${x},${y}`),
    bonkAt: (x: number, y: number, why: string) => {
      if (gardeners.some((g) => g.x === x && g.y === y)) host.bonks.push(why)
    },
    setChannels: (on: boolean) => {
      host.channels = on
    },
    sound: () => {},
    say: (text: string) => void host.said.push(text),
  }
  return host
}
const tick = (
  boss: { update(h: BossHost): void },
  host: BossHost,
  n: number,
) => {
  for (let i = 0; i < n; i++) boss.update(host)
}
/** Blooms every weak tile once with a fresh chain, as a burst would. */
const bloomWeak = (boss: Bramblebeard | Hector, host: BossHost) => {
  for (const t of boss.weak()) boss.bloom(t.x, t.y, {}, host)
}

// Old Bramblebeard.
{
  const arena = parseMask(SEASONS[0]!.boss.mask)
  const open = (x: number, y: number) => !arena.stone[key(x, y)]
  const gardener = { x: 1, y: 11 }
  const host = testHost(open, [gardener])
  const bb = new Bramblebeard(7, 6)
  assert.equal(bb.body().length, 3, 'three tiles wide')
  assert.deepEqual(bb.weak(), [], 'no weak spot while strolling')
  // Phase 1: it strolls, dropping brambles, and roots every few steps with its roots glowing.
  let rooted = false
  for (let i = 0; i < 600 && !rooted; i++) {
    bb.update(host)
    rooted = bb.weak().length === 4
  }
  assert.ok(rooted, 'it roots, four roots glowing')
  assert.ok(host.hedges.size > 0, 'it drops brambles behind it')
  const same = {}
  for (const t of bb.weak()) bb.bloom(t.x, t.y, same, host)
  assert.equal(bb.hitsLeft, bb.maxHits - 1, 'one burst, one hit')
  for (let n = 0; n < 2; n++) {
    for (let i = 0; i < 900 && !bb.weak().length; i++) bb.update(host)
    bloomWeak(bb, host)
  }
  assert.equal(bb.phase, 2, 'on to phase 2')
  // Phase 2: it walks to the centre, roots, rustles a row (the tell), then sprouts across it.
  tick(bb, host, 400)
  let rustled = false
  for (let i = 0; i < 400 && !rustled; i++) {
    bb.update(host)
    rustled = bb.danger().length > 0
  }
  assert.ok(rustled, 'a row rustles first')
  const row = bb.danger()[0]!.y
  assert.equal(row, gardener.y, 'the gardener’s row')
  tick(bb, host, 80)
  assert.ok(host.bonks.includes('CAUGHT IN A BRAMBLE LINE'), 'the line sprouts')
  for (let n = 0; n < 3 && bb.phase === 2; n++) {
    for (let i = 0; i < 400 && !bb.weak().length; i++) bb.update(host)
    bloomWeak(bb, host)
  }
  assert.equal(bb.phase, 3, 'on to phase 3: it uproots')
  // Phase 3: it stomps (the tell), then charges; its back is the weak spot.
  host.hedges.clear()
  let stomped = false
  for (let i = 0; i < 200 && !stomped; i++) {
    bb.update(host)
    stomped = bb.danger().length > 0 && !bb.weak().length
  }
  assert.ok(stomped, 'a stomp before the charge')
  for (let n = 0; n < 2; n++) {
    for (let i = 0; i < 600 && !bb.weak().length; i++) bb.update(host)
    bloomWeak(bb, host)
  }
  assert.equal(bb.hitsLeft, 0)
  assert.ok(!bb.done, 'celebrating first')
  assert.deepEqual(bb.body(), [], 'a rose bush, not a wall')
  tick(bb, host, 200)
  assert.ok(bb.done, 'then done')
}

// Hothouse Hector.
{
  const arena = parseMask(SEASONS[1]!.boss.mask)
  const open = (x: number, y: number) => !arena.stone[key(x, y)]
  const valves = arena.valves.map((k) => ({
    x: k % COLS,
    y: Math.floor(k / COLS),
  }))
  const gardener = { x: 9, y: 7 }
  const host = testHost(open, [gardener])
  const hc = new Hector(7, 1, valves)
  assert.equal(hc.weak().length, 4, 'phase 1: four valves to vent')
  // The gauge swings to the gardener's column (the tell) before the steam comes down it.
  let told = false
  for (let i = 0; i < 300 && !told; i++) {
    hc.update(host)
    told = hc.danger().some((t) => t.x === 9)
  }
  assert.ok(told, 'the gauge picks the gardener’s column')
  assert.equal(host.bonks.length, 0, 'no steam yet')
  tick(hc, host, 70)
  assert.ok(host.bonks.includes('SCALDED BY STEAM'), 'then the steam')
  bloomWeak(hc, host)
  assert.equal(hc.phase, 2, 'all four valves vented')
  assert.ok(host.channels, 'he switches the channels on')
  // Phase 2: docked at the foot of the channels; a pod ridden in blooms his tile.
  tick(hc, host, 120)
  assert.deepEqual(hc.body(), [{ x: 7, y: 9 }], 'docked')
  for (let n = 0; n < 3; n++) {
    for (let i = 0; i < 100 && !hc.weak().length; i++) hc.update(host)
    hc.bloom(7, 9, {}, host)
  }
  assert.equal(hc.phase, 3)
  assert.ok(!host.channels, 'channels off again')
  // Phase 3: a shadow marks the landing (the tell), the landing shakes, the hatch opens.
  let shadow = false
  for (let i = 0; i < 200 && !shadow; i++) {
    hc.update(host)
    shadow = hc.danger().length > 0
  }
  assert.ok(shadow, 'the landing is marked')
  for (let n = 0; n < 3; n++) {
    for (let i = 0; i < 300 && !hc.weak().length; i++) hc.update(host)
    hc.bloom(hc.weak()[0]!.x, hc.weak()[0]!.y, {}, host)
  }
  assert.equal(hc.hitsLeft, 0)
  tick(hc, host, 200)
  assert.ok(hc.done, 'a friendly sprinkler')
}

// A boss plot in the cabinet: beating the boss clears it, then the Potting Shed opens.
{
  const g = at(7)
  assert.equal(g.step.kind, 'boss')
  assert.ok(g.boss)
  assert.equal(g.music, MUSIC.BOSS_MUSIC)
  const seedsBefore = g.seeds
  ;(g.boss as unknown as { done: boolean }).done = true
  const scoreBefore = g.score
  g.update(empty())
  assert.ok(g.clear > 0, 'the plot clears')
  assert.ok(g.score - scoreBefore >= 5000, 'with the boss bonus')
  assert.ok(g.seeds > seedsBefore)
  run(g, 160)
  assert.ok(g.shed, 'the Potting Shed opens')
  assert.equal(g.music, MUSIC.SHED_MUSIC)
}

// The Potting Shed: prices rise each season; buy a spare, a variety and a hint; then on to Summer.
{
  assert.ok(shedPrice('spare', 2) > shedPrice('spare', 1), 'prices rise')
  assert.equal(nextVariety(['sunflower', 'clover']), 'dandelion')
  assert.equal(
    shedBlock(
      'spare',
      { seeds: 0, spares: 2, pouch: ['sunflower'], hint: false },
      1,
    ),
    'NOT ENOUGH SEEDS',
  )
  const g = at(7)
  ;(g.boss as unknown as { done: boolean }).done = true
  run(g, 155)
  assert.ok(g.shed)
  g.seeds = 100
  const spares = g.spares
  g.update(tap('a'))
  assert.equal(g.spares, spares + 1, 'a spare')
  g.update(tap('down'))
  g.update(tap('a'))
  assert.ok(g.gardeners[0]!.pouch.includes('clover'), 'a starting variety')
  g.update(tap('down'))
  g.update(tap('a'))
  assert.ok(g.hint, 'a golden hint')
  g.update(tap('a'))
  assert.equal(g.shed!.note, 'HINT BOUGHT')
  assert.ok(g.seeds < 100)
  g.update(tap('down'))
  g.update(tap('a'))
  assert.equal(g.shed, null, 'back to the garden')
  assert.equal(g.stepIndex, 8)
  assert.equal(g.step.season.id, 'summer')
  assert.ok(g.card > 0, 'the summer card')
  assert.ok(g.hint, 'the hint lasts the season')
  // The run saved at the start of Summer.
  const saved = readSeedSave(g.save)!
  assert.equal(saved.season, 1)
  assert.ok(saved.pouch.includes('clover'))
  assert.equal(saved.spares, spares + 1)
  assert.ok(saved.hint)
}

// Save and resume: an offered season continues (A), or a new garden starts (B).
{
  assert.equal(readSeedSave({ v: 2 }), null)
  assert.equal(readSeedSave('nope'), null)
  const clean = readSeedSave({
    v: 1,
    season: 1,
    score: 1234,
    spares: 3,
    seeds: 20,
    pouch: ['clover', 'bogus'],
    golden: ['potting-path', 'not-a-plot'],
    medals: { 'potting-path': 7, 'not-a-plot': 1, 'lettuce-rows': 99 },
    hint: true,
  })!
  assert.deepEqual(clean.pouch, ['sunflower', 'clover'])
  assert.deepEqual(clean.golden, ['potting-path'])
  assert.deepEqual(clean.medals, { 'potting-path': ALL_MEDALS })
  const g = game(3, { resume: clean })
  assert.ok(g.offer, 'a continue is offered')
  assert.equal(g.music, null)
  g.update(tap('a'))
  assert.equal(g.offer, null)
  assert.equal(g.step.season.id, 'summer', 'back at Summer')
  assert.equal(g.score, 1234)
  assert.equal(g.spares, 3)
  assert.ok(g.gardeners[0]!.pouch.includes('clover'))
  const fresh = game(3, { resume: clean })
  fresh.update(tap('b'))
  assert.equal(fresh.step.season.id, 'spring', 'a new garden')
  assert.deepEqual(readSeedSave(fresh.save)!.medals, clean.medals)
  assert.deepEqual(
    readSeedSave(fresh.save)!.golden,
    ['potting-path'],
    'golden seeds are kept',
  )
  // A game over keeps the season for a continue, never the score.
  const lost = game(3)
  lost.card = 0
  for (const gd of lost.gardeners) gd.down = -1
  lost.spares = 0
  lost.update(empty())
  assert.ok(lost.over)
  assert.equal(readSeedSave(lost.save)!.continued, true)
}

// Music follows the step.
{
  const g = at(0)
  assert.equal(g.music, MUSIC.SPRING_MUSIC)
  g.buildStep(3)
  assert.equal(g.music, MUSIC.BONUS_MUSIC)
  g.buildStep(9)
  assert.equal(g.music, MUSIC.SUMMER_MUSIC)
}

// --- pilot probe -------------------------------------------------------------------------------

// The attract pilot fights each boss to the end of the plot or of the run, and never scores.
for (const step of [7, 15]) {
  let beaten = false
  for (const seed of [1, 2]) {
    const g = game(seed, { demo: true })
    g.buildStep(step)
    g.card = 0
    let t = 0
    for (; t < 60 * 60 * 6 && !g.over && g.stepIndex === step; t++)
      g.update(empty())
    assert.ok(
      g.over || g.stepIndex !== step,
      `boss ${step} seed ${seed}: the fight ends`,
    )
    assert.equal(g.score, 0, 'the attract demo never scores')
    if (!g.over) beaten = true
  }
  assert.ok(beaten, `the pilot can beat the boss at step ${step}`)
}
// Every step of both seasons runs and draws for a while under the pilot without a hitch.
{
  const stub = new Proxy(
    {},
    {
      get: (_, prop) =>
        prop === 'createRadialGradient' || prop === 'createLinearGradient'
          ? () => ({ addColorStop: () => {} })
          : prop === 'measureText'
            ? () => ({ width: 1 })
            : () => {},
      set: () => true,
    },
  ) as unknown as CanvasRenderingContext2D
  for (let step = 0; step < STEPS_PER_SEASON * 2; step++) {
    const g = game(step + 1, { demo: true })
    g.buildStep(step)
    for (let t = 0; t < 600 && !g.over; t++) {
      g.update(empty())
      if (t % 50 === 0) g.render(stub)
    }
    assert.equal(g.score, 0)
  }
}
// An idle player in Summer is still rained on in the end: runs end.
{
  const g = game(9)
  g.buildStep(8)
  let t = 0
  for (; t < 60 * 60 * 12 && !g.over; t++) g.update(empty())
  assert.ok(g.over, 'an idle run ends')
}
console.log('seed burst seasons ok')

// Equipment is authored as dedicated hidden pickups. Exercise real controls,
// and keep the two existing season campaigns and their boss probes intact.
{
  const g = at(14, 19) as Inner & {
    pickUp(gd: Gardener): void
    catchGardener(gd: Gardener, why: string): void
    canWalk(gd: Gardener, x: number, y: number): boolean
  }
  const gd = g.gardeners[0]!
  for (const item of ['gloves', 'wellies', 'trellis', 'bee'])
    assert.ok(
      [...g.hidden.values()].includes(item),
      'hidden equipment: ' + item,
    )
  const pickup = (item: string) => {
    g.powers.set(key(gd.tx, gd.ty), item)
    g.pickUp(gd)
  }
  place(gd, 1, 1)
  g.grid[key(2, 1)] = 2
  g.grid[key(3, 1)] = 0
  gd.facing = { dx: 1, dy: 0 }
  pickup('gloves')
  g.update(tap('a'))
  assert.ok(
    g.pods.some((p) => p.x === 3 && p.y === 1),
    'gloves lob over hedge',
  )
  pickup('trellis')
  assert.equal(gd.trellis, 1200)
  assert.ok(g.canWalk(gd, 2, 1))
  assert.ok(!g.canWalk(gd, 0, 1), 'stone still blocks trellis boots')
  gd.trellis = 1
  g.update(empty())
  assert.equal(gd.trellis, 0)
  assert.ok(!g.canWalk(gd, 2, 1))
  pickup('bee')
  const spares = g.spares
  gd.safe = 0
  g.catchGardener(gd, 'TEST BUMP')
  assert.equal(gd.bee, false)
  assert.equal(g.spares, spares)
  assert.equal(gd.down, 0)
  gd.safe = 0
  g.catchGardener(gd, 'TEST BUMP')
  assert.equal(g.spares, spares - 1)
}
{
  const g = at(0) as Inner & { pickUp(gd: Gardener): void }
  const gd = g.gardeners[0]!
  place(gd, 1, 1)
  g.powers.set(key(1, 1), 'wellies')
  g.pickUp(gd)
  gd.safe = 0
  g.update(tap('a'))
  run(g, FUSE + 4)
  assert.equal(gd.down, 0, 'wellies protect from own blooms')
  g.buildStep(1)
  assert.equal(gd.wellies, false, 'wellies last one plot')
}
console.log(
  'Seed Burst: lob gloves, timed trellis, one-hit bee and own-bloom wellies',
)

// Late-season ordinary plots and physical fixtures are tested independently
// until the complete seasonal boss and bonus steps activate them.
{
  const late = [...AUTUMN_PLOTS, ...WINTER_PLOTS]
  assert.equal(new Set(late.map((p) => p.id)).size, 12)
  for (const plot of late) {
    assert.equal(plot.mask.length, 13)
    assert.ok(plot.mask.every((r) => r.length === 15))
    const m = parseMask(plot.mask)
    assert.ok(m.heap >= 0)
    assert.ok(
      plot.terrain === 'autumn'
        ? m.apples.length && m.leaves.length
        : m.ice.length || m.snow.length || m.ponds.length,
    )
    const g = at(0) as Inner & { buildPlot(plan: PlotPlan): void }
    g.buildPlot(planPlot(plot))
    assert.equal(
      g.music,
      plot.terrain === 'autumn' ? MUSIC.AUTUMN_MUSIC : MUSIC.WINTER_MUSIC,
    )
    assert.ok(g.grumps.length > 0)
    run(g, 90)
  }
}
{
  const g = at(0) as Inner & {
    buildPlot(plan: PlotPlan): void
    leafDrifts: Set<number>
    wind: Dir
    windTicks: number
    updateGarden(): void
    addBloom(
      x: number,
      y: number,
      chain: { count: number },
      grow: boolean,
    ): void
    hitSolid(x: number, y: number, chain: { count: number }): boolean
    apples: { x: number; y: number }[]
    icePaths: Set<number>
    ponds: Map<number, number>
    arrive(gd: Gardener): void
  }
  g.buildPlot(planPlot(AUTUMN_PLOTS[0]!))
  const leaf = [...g.leafDrifts][0]!
  g.addBloom(leaf % COLS, Math.floor(leaf / COLS), { count: 0 }, true)
  assert.ok(!g.leafDrifts.has(leaf))
  g.hitSolid(7, 3, { count: 0 })
  assert.equal(g.apples.length, 2)
  const wind = { ...g.wind }
  g.windTicks = 419
  g.updateGarden()
  assert.notDeepEqual(g.wind, wind)
  g.buildPlot(planPlot(WINTER_PLOTS[0]!))
  assert.equal(g.apples.length, 0)
  assert.equal(g.hitSolid(3, 5, { count: 0 }), false)
  assert.equal(g.hitSolid(3, 5, { count: 0 }), true)
  const gd = g.gardeners[0]!
  const pond = [...g.ponds.keys()][0]!
  const x = pond % COLS,
    y = Math.floor(pond / COLS)
  place(gd, x, y)
  gd.safe = 0
  const spares = g.spares
  g.arrive(gd)
  assert.equal(g.ponds.get(pond), 1)
  g.arrive(gd)
  assert.equal(g.ponds.get(pond), 2)
  assert.equal(g.spares, spares - 1)
}
console.log(
  'Seed Burst: twelve late plots, autumn gusts and apples, leaf cover, winter snow and pond crossings',
)

// The six late-season enemies are authored into the roster and have live mechanics.
{
  const all = [...AUTUMN_PLOTS, ...WINTER_PLOTS].flatMap(
    (p) => planPlot(p).roster,
  )
  for (const kind of [
    'weevil',
    'lobber',
    'lurker',
    'frost-moth',
    'snowball',
    'mimic',
  ])
    assert.ok(all.includes(kind as (typeof all)[number]), kind)
  const g = at(0) as Inner & {
    updateGrumps(): void
    updatePods(): void
    leafDrifts: Set<number>
    burst(pod: Inner['pods'][number]): void
  }
  const gd = g.gardeners[0]!
  place(gd, 1, 1)
  g.update(tap('a'))
  const moth = g.newGrump('frost-moth', 1, 1)
  g.grumps = [moth]
  g.updateGrumps()
  const pod = g.pods[0]! as Inner['pods'][number] & { frozen?: boolean }
  assert.ok(pod.frozen)
  const fuse = pod.fuse
  g.updatePods()
  assert.equal(pod.fuse, fuse)
  g.burst(pod)
  assert.equal(pod.frozen, false)
  g.updatePods()
  assert.equal(g.pods.length, 0)
  g.grumps = []
  g.update(tap('a'))
  const weevil = g.newGrump('weevil', 1, 1) as Grump & {
    swallowed?: { fuse: number }
  }
  g.grumps = [weevil]
  g.updateGrumps()
  assert.equal(g.pods.length, 0)
  assert.equal(weevil.swallowed?.fuse, 120)
  weevil.swallowed!.fuse = 1
  g.updateGrumps()
  assert.ok(g.blooms.length)
  const lobber = g.newGrump('lobber', 3, 1) as Grump & {
    cooldown: number
    aim?: Tile
    timer: number
  }
  lobber.cooldown = 0
  g.grumps = [lobber]
  g.updateGrumps()
  assert.deepEqual(lobber.aim, { x: 1, y: 1 })
  assert.equal(lobber.timer, 60)
  const lurker = g.newGrump('lurker', 3, 1) as Grump & { phase: string }
  g.leafDrifts.add(key(3, 1))
  g.grumps = [lurker]
  g.updateGrumps()
  assert.equal(lurker.phase, 'tell')
}

{
  for (let index = 16; index < 32; index++) {
    const g = at(index)
    assert.equal(g.step.season.id, index < 24 ? 'autumn' : 'winter')
    assert.equal(g.step.kind, campaignStep(index).kind)
    if (g.step.kind === 'boss') assert.ok(g.boss)
    run(g, 90)
  }
  const a = at(19) as Inner & {
    hitSolid(x: number, y: number, c: { count: number }): boolean
    updateGarden(): void
  }
  a.grumps = [a.newGrump('gnat', 5, 3)]
  a.hitSolid(2, 3, { count: 0 })
  for (let i = 0; i < 32; i++) a.updateGarden()
  assert.equal(a.bonusCaught, 1, 'apples bowl a target')
  const w = at(27) as Inner & {
    addBloom(x: number, y: number, c: { count: number }, grow: boolean): void
  }
  w.addBloom(7, 2, { count: 0 }, true)
  w.addBloom(7, 2, { count: 0 }, true)
  assert.equal(w.bonusCaught, 1, 'angel tile counts once')
  w.addBloom(1, 1, { count: 0 }, true)
  assert.equal(w.bonusCaught, 1, 'off-pattern blooms do not count')
}
{
  const host: BossHost = {
    rng: () => 0.5,
    ground: () => true,
    free: () => true,
    hedge: () => false,
    podAt: () => false,
    gardeners: () => [{ x: 1, y: 1 }],
    plantHedge: () => {},
    clearHedge: () => {},
    bonkAt: () => {},
    setChannels: () => {},
    sound: () => {},
    say: () => {},
  }
  const scarecrow = new HarvestScarecrow()
  for (let i = 0; i < 3; i++) scarecrow.impact(7, 6, 'pumpkin', true, {}, host)
  assert.equal(scarecrow.phase, 2)
  for (let i = 0; i < 3; i++) scarecrow.podBloom(7, 6, 'dandelion', {}, host)
  assert.equal(scarecrow.phase, 3)
  for (let i = 0; i < 2; i++) {
    const q = scarecrow.weak()[0]!
    scarecrow.bloom(q.x, q.y, {}, host)
  }
  for (let i = 0; i < 100; i++) scarecrow.update(host)
  assert.ok(scarecrow.done)
  const topiary = new FrostTopiary()
  for (let i = 0; i < 3; i++) topiary.bloom(7, 6, {}, host)
  assert.equal(topiary.phase, 2)
  const q = topiary.weak()[0]!
  topiary.bloom(q.x, q.y, {}, host)
  for (let i = 0; i < 181; i++) topiary.update(host)
  assert.equal(topiary.weak().length, 3, 'cygnets rejoin after missed window')
  for (let i = 0; i < 3; i++) {
    const chain = {}
    for (const q of topiary.weak()) topiary.bloom(q.x, q.y, chain, host)
  }
  assert.equal(topiary.phase, 3)
  const frozenHits = topiary.hitsLeft
  topiary.bloom(7, 6, {}, host)
  topiary.podBloom(7, 6, 'sunflower', {}, host, false)
  assert.equal(
    topiary.hitsLeft,
    frozenHits,
    'ordinary blooms cannot damage the frozen heart',
  )
  for (let i = 0; i < 2; i++)
    topiary.podBloom(7, 6, 'sunflower', {}, host, true)
  for (let i = 0; i < 100; i++) topiary.update(host)
  assert.ok(topiary.done)
}
console.log(
  'Seed Burst: four seasons, Apple Bowling, Snow Angels and both three-phase bosses',
)

// Plot medals are independent, accumulate across runs and use the strict par.
{
  const plot = PLOTS[0]!
  assert.equal(plotMedals(plot, 100, 0, plot.time * 30 + 1), ALL_MEDALS)
  assert.equal(plotMedals(plot, 100, 1, 0), FULL_BLOOM)
  assert.equal(plotMedals(plot, 99, 0, plot.time * 30), NO_BONKS)
  assert.equal(plotMedals(plot, 0, 2, plot.time * 30 + 1), SWIFT_GATE)
  assert.equal(plotMedals(SEASONS[0]!.boss, 100, 0, 9999), 0)
}

{
  const golden = new Set(MAIN_PLOTS.map((plot) => plot.id))
  assert.ok(midnightUnlocked(golden))
  assert.ok(!allGolden(golden))
  for (let i = 0; i < 4; i++) {
    const step = tourStep(MIDNIGHT_START + i)
    assert.equal(step.kind, 'plot')
    assert.ok(step.plan.plot.dark)
    assert.ok(parseMask(step.plan.plot.mask).lamps.length)
    golden.add(step.plan.plot.id)
  }
  assert.ok(allGolden(golden))
  assert.equal(tourStep(MIDNIGHT_START + 4).plan.plot.boss, 'blight')
  const g = at(31) as Inner & { nextStep(): void; ending: string | null }
  g.nextStep()
  assert.equal(g.ending, 'normal')
  const secret = at(32)
  assert.equal(secret.step.season.id, 'midnight')
  assert.equal(secret.step.kind, 'plot')
  const final = at(36)
  assert.ok(final.boss)
  let lit = false
  const host: BossHost = {
    rng: () => 0.5,
    ground: () => true,
    free: () => true,
    hedge: () => false,
    podAt: () => false,
    gardeners: () => [],
    plantHedge: () => {},
    clearHedge: () => {},
    bonkAt: () => {},
    setChannels: () => {},
    sound: () => {},
    say: () => {},
    lit: () => lit,
    extinguish: () => {
      lit = false
    },
  }
  const boss = new GrumbleBlight()
  for (let i = 0; i < 3; i++) boss.bloom(7, 6, {}, host)
  assert.equal(boss.phase, 2)
  boss.bloom(7, 6, {}, host)
  assert.equal(boss.hitsLeft, 4)
  lit = true
  for (let i = 0; i < 3; i++) boss.bloom(7, 6, {}, host)
  assert.equal(boss.phase, 3)
  assert.ok(!boss.plant(6, 6, host))
  assert.ok(boss.plant(7, 6, host))
  for (let i = 0; i < 100; i++) boss.update(host)
  assert.ok(boss.done)
}

// Clear unlocks the mode picker; practice runs never overwrite the Tour checkpoint.
{
  const raw = {
    v: 1,
    season: 2,
    score: 2345,
    cleared: true,
    golden: [],
    trialTimes: { 'potting-path': 360, unknown: 1, 'lettuce-rows': -5 },
  }
  const game = seedBurst.create({
    rng: mulberry32(9),
    sound: quiet,
    demo: false,
    hiScore: 0,
    resume: raw,
    selectScreen: true,
  }) as unknown as Inner & {
    mode: string
    modeMenu: boolean
    trialMenu: boolean
    scoreBoard: string | null
    nextStep(): void
    plotClear(): void
    trialTicks: number
    trialResult: boolean
    plan: PlotPlan
    startPractice(mode: 'endless' | 'trial', id?: string): void
  }
  assert.ok(game.modeMenu)
  assert.deepEqual(readSeedSave(game.save)!.trialTimes, { 'potting-path': 360 })
  game.update(tap('down'))
  game.update(tap('a'))
  assert.equal(game.mode, 'endless')
  assert.equal(game.scoreBoard, 'seed-burst')
  const first = game.plan.plot.id
  game.nextStep()
  assert.notEqual(game.plan.plot.id, first)
  assert.equal(game.level, 2)
  assert.equal(readSeedSave(game.save)!.score, 2345)
  game.startPractice('trial', PLOTS[0]!.id)
  assert.equal(game.scoreBoard, null)
  game.trialTicks = 240
  game.plotClear()
  game.nextStep()
  assert.ok(game.trialResult)
  assert.equal(readSeedSave(game.save)!.trialTimes![PLOTS[0]!.id], 240)
  assert.equal(readSeedSave(game.save)!.season, 2)
  game.update(tap('a'))
  assert.ok(!game.trialResult)
  assert.equal(game.trialTicks, 0)
}

// A staged last-boss encounter, then only legal control frames: bloom the
// heart, light the lamps in the blackout, walk to the sad seed and plant it.
// The starting stage and safe timer are fixture setup, not a full Tour replay.
{
  const g = at(36) as Inner & {
    goldenFound: Set<string>
    litLamps: Set<number>
    ending: string | null
    demoInput(): InputFrame
  }
  g.goldenFound = new Set(PLOTS.map((plot) => plot.id))
  const gardener = g.gardeners[0]!
  place(gardener, 7, 4)
  gardener.range = 2
  for (let i = 0; i < 6; i++) {
    g.update(tap('a'))
    assert.ok(g.pods.length > 0, 'A plants a real pod')
    run(g, FUSE + 45)
    assert.equal(
      g.boss?.hitsLeft,
      6 - i,
      'each actual burst hits the heart once',
    )
  }
  assert.equal(g.boss?.phase, 3)
  assert.ok(g.litLamps.size > 0, 'blackout lamps were lit by actual blooms')
  for (let tick = 0; tick < 240 && g.boss?.hitsLeft; tick++)
    g.update(g.demoInput())
  assert.equal(g.boss?.hitsLeft, 0, 'pilot reaches and plants the sad seed')
  run(g, 400)
  assert.equal(g.ending, 'true', 'the final boss reaches the true ending')
  assert.equal(readSeedSave(g.save)?.cleared, true)
}
{
  const g = at(32)
  assert.equal(g.music, MUSIC.MIDNIGHT_MUSIC)
}

// The five season medal boards are available from the mode picker and the Shed.
{
  const raw = {
    v: 1,
    season: 0,
    score: 0,
    cleared: true,
    golden: MAIN_PLOTS.map((plot) => plot.id),
    medals: { [PLOTS[0]!.id]: ALL_MEDALS },
  }
  const g = seedBurst.create({
    rng: mulberry32(12),
    sound: quiet,
    demo: false,
    hiScore: 0,
    resume: raw,
    selectScreen: true,
  }) as unknown as Inner & {
    medalBoard: boolean
    medalSeason: number
    modeMenu: boolean
    medalSeasons: { id: string }[]
  }
  g.update(tap('b'))
  assert.ok(g.medalBoard)
  assert.equal(g.medalSeasons.length, 5)
  g.update(tap('left'))
  assert.equal(g.medalSeason, 4)
  assert.equal(g.medalSeasons[g.medalSeason]?.id, 'midnight')
  g.update(tap('right'))
  assert.equal(g.medalSeason, 0)
  g.update(tap('b'))
  assert.ok(!g.medalBoard && g.modeMenu)
  assert.equal(readSeedSave(g.save)?.medals[PLOTS[0]!.id], ALL_MEDALS)
}

// A genuine uninterrupted run from a fresh seed: no private mutations, stage
// loads, damage hooks or extra lives. Save a compact input trace and replay it
// in a second fresh instance. A terminal loss is reported as a loss, not a clear.
{
  type Pilot = Inner & {
    demoInput(): InputFrame
    demoShed(shed: NonNullable<Inner['shed']>): InputFrame
    ending: string | null
    goldenFound: Set<string>
  }
  const seed = 3
  const buttons = ['up', 'down', 'left', 'right', 'a', 'b', 'start'] as const
  const encode = (frame: InputFrame) =>
    buttons.reduce(
      (bits, button, i) =>
        bits |
        (frame.held[button] ? 1 << i : 0) |
        (frame.pressed[button] ? 1 << (i + 7) : 0),
      0,
    )
  const decode = (bits: number) => {
    const frame = empty()
    buttons.forEach((button, i) => {
      frame.held[button] = Boolean(bits & (1 << i))
      frame.pressed[button] = Boolean(bits & (1 << (i + 7)))
    })
    return frame
  }
  const live = game(seed) as Pilot
  const trace: { bits: number; ticks: number }[] = []
  const result = (g: Pilot) => ({
    over: g.over,
    ending: g.ending,
    level: g.level,
    score: g.score,
    lives: g.lives,
    golden: [...g.goldenFound].sort(),
  })
  let ticks = 0
  for (; ticks < 60 * 60 * 120 && !live.over; ticks++) {
    const frame = live.shed ? live.demoShed(live.shed) : live.demoInput()
    const bits = encode(frame)
    const previous = trace.at(-1)
    if (previous?.bits === bits) previous.ticks++
    else trace.push({ bits, ticks: 1 })
    live.update(frame)
  }
  const outcome = result(live)
  const report = { seed, ticks, outcome, trace }
  const destination = process.env.SEED_BURST_TOUR_REPLAY
  if (destination) {
    mkdirSync(path.dirname(destination), { recursive: true })
    writeFileSync(destination, JSON.stringify(report))
  }
  console.log(
    'Seed Burst continuous Tour input-only replay:',
    JSON.stringify({ seed, ticks, outcome }),
  )
  assert.ok(
    live.over,
    'the uninterrupted pilot run must reach a terminal state',
  )
  assert.ok(live.score > 0, 'the real non-demo pilot scores')
  const replay = game(seed) as Pilot
  for (const entry of trace)
    for (let i = 0; i < entry.ticks; i++) replay.update(decode(entry.bits))
  assert.deepEqual(
    result(replay),
    outcome,
    'recorded controls reproduce the same terminal outcome',
  )
}
