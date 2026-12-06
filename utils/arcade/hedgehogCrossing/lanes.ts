// /utils/arcade/hedgehogCrossing/lanes.ts
//
// Hedgehog Crossing depth pass, slice 1 (conductor kr-arcade/t-102): lanes and boards as data.
// Every lane kind is a row in LANE_KINDS (which half of the board it lives on, whether it is
// ridden or dodged, how it introduces itself); PARK_LANE is today's board; REMIXES is the
// per-level table that swaps lanes in as the levels climb, with parity remixes that keep turning
// the board past the old level-11 plateau. The game gives each kind its own spawn, step, touch and
// draw (LANE_BEHAVIOURS in games/hedgehogCrossing.ts); the rules that are plain arithmetic -- the
// snapping log's yawn and the delivery bot's blinker -- live here so a test can drive them.

import type { RampName } from '../snes'
import { OLD_PLATEAU, TILE, W } from './rules'

/** Lanes wrap round this far past the board's edges. */
export const SPAN = W + 140

export type LaneKind =
  | 'car'
  | 'tractor'
  | 'racer'
  | 'bus'
  | 'log'
  | 'turtles'
  | 'snapper'
  | 'bot'
  | 'shopper'
  | 'barrel'
  | 'crate'
  | 'train'
  | 'lock'
  | 'barge'
  | 'swan'
  | 'combine'
  | 'sheep'
  | 'ducks'
  | 'sprinkler'
  | 'floe'
  | 'ice'
  | 'skater'
  | 'plough'
  | 'rapids'
  | 'rope'
  | 'waterfall'
  | 'branch'

/** What a body standing in a lane meets: traffic hits, platforms are ridden, jaws bite. */
export type Touch = 'hit' | 'ride' | 'bite'

export type LaneKindInfo = {
  half: 'road' | 'creek'
  /** What its things do to a body on them, before any special rule (a yawn, a dive). */
  touch: 'hit' | 'ride'
  name: string
  /** What a bonk by it says. */
  bonk: string
  /** The banner on the level it first appears. */
  intro?: { text: string; sub: string }
}

export const LANE_KINDS: Record<LaneKind, LaneKindInfo> = {
  floe: {
    half: 'creek',
    touch: 'ride',
    name: 'ICE FLOE',
    bonk: 'THE ICE BROKE',
    intro: { text: 'ICE FLOE', sub: 'CRACKS AFTER A HOP' },
  },
  ice: {
    half: 'creek',
    touch: 'ride',
    name: 'SLIPPERY ICE',
    bonk: 'SLID OFF THE ICE',
    intro: { text: 'SLIPPERY ICE', sub: 'LAND AND SLIDE ONE TILE' },
  },
  skater: {
    half: 'road',
    touch: 'hit',
    name: 'SKATING BOT',
    bonk: 'MIND THE SKATER',
    intro: { text: 'SKATING BOT', sub: 'WATCH THE WEAVING TRAIL' },
  },
  plough: {
    half: 'road',
    touch: 'hit',
    name: 'SNOWPLOUGH',
    bonk: 'SNOWBANK BONK',
    intro: { text: 'SNOWPLOUGH', sub: 'AMBER LIGHT AND SNOWBANK' },
  },
  rapids: {
    half: 'creek',
    touch: 'ride',
    name: 'RAPIDS RAFT',
    bonk: 'SWEPT DOWNSTREAM',
    intro: { text: 'RAPIDS RAFT', sub: 'STRONG CURRENT' },
  },
  rope: {
    half: 'creek',
    touch: 'ride',
    name: 'ROPE BRIDGE',
    bonk: 'HOP BACK ON THE BRIDGE',
    intro: { text: 'ROPE BRIDGE', sub: 'THE BRIDGE SWAYS' },
  },
  waterfall: {
    half: 'creek',
    touch: 'ride',
    name: 'WATERFALL',
    bonk: 'WASHED BACK',
    intro: { text: 'WATERFALL', sub: 'RIDE A RAFT ACROSS THE FALLS' },
  },
  branch: {
    half: 'road',
    touch: 'hit',
    name: 'FALLING BRANCH',
    bonk: 'LEAVE THE SHADOW',
    intro: { text: 'FALLING BRANCH', sub: 'SHADOW BEFORE THE CRASH' },
  },
  train: {
    half: 'road',
    touch: 'hit',
    name: 'TRAIN',
    bonk: 'WAIT FOR THE TRAIN',
    intro: { text: 'TRAIN', sub: 'FLASHING LIGHTS - TRAIN IN TWO SECONDS' },
  },
  lock: {
    half: 'creek',
    touch: 'ride',
    name: 'CANAL LOCK',
    bonk: 'WAIT FOR THE LOCK',
    intro: { text: 'CANAL LOCK', sub: 'WATCH THE WATER LEVEL' },
  },
  barge: {
    half: 'creek',
    touch: 'ride',
    name: 'BARGE',
    bonk: 'WAIT FOR THE BARGE',
    intro: { text: 'BARGE', sub: 'RIDE THE BARGE' },
  },
  swan: {
    half: 'creek',
    touch: 'ride',
    name: 'SWAN',
    bonk: 'HISS! LEAVE THE SWAN',
    intro: { text: 'SWAN', sub: 'HISS BEFORE THE CHARGE' },
  },
  combine: {
    half: 'road',
    touch: 'hit',
    name: 'HARVESTER',
    bonk: 'KEEP CLEAR OF THE HARVESTER',
    intro: { text: 'HARVESTER', sub: 'DUST CLOUD WARNS OF ITS APPROACH' },
  },
  sheep: {
    half: 'creek',
    touch: 'ride',
    name: 'SHEEP',
    bonk: 'HOP ONTO THE FLOCK',
    intro: { text: 'SHEEP', sub: 'RIDE THEIR WOOLLY BACKS' },
  },
  ducks: {
    half: 'creek',
    touch: 'ride',
    name: 'DUCK FAMILY',
    bonk: 'FOLLOW THE DUCKLINGS',
    intro: { text: 'DUCK FAMILY', sub: 'RIDE THE DUCKLINGS' },
  },
  sprinkler: {
    half: 'road',
    touch: 'hit',
    name: 'SPRINKLERS',
    bonk: 'WAIT FOR THE SPRAY',
    intro: { text: 'SPRINKLERS', sub: 'BLUE SHADOW BEFORE THE SPRAY' },
  },
  car: {
    half: 'road',
    touch: 'hit',
    name: 'ROBOT CAR',
    bonk: 'BEEP BEEP! TRY AGAIN',
  },
  tractor: {
    half: 'road',
    touch: 'hit',
    name: 'TRACTOR',
    bonk: 'BEEP BEEP! TRY AGAIN',
  },
  racer: {
    half: 'road',
    touch: 'hit',
    name: 'RACER',
    bonk: 'ZOOM! TRY AGAIN',
  },
  bus: {
    half: 'road',
    touch: 'hit',
    name: 'ROBOT BUS',
    bonk: 'BEEP BEEP! TRY AGAIN',
  },
  log: { half: 'creek', touch: 'ride', name: 'LOG', bonk: 'SPLASH!' },
  turtles: {
    half: 'creek',
    touch: 'ride',
    name: 'TURTLES',
    bonk: 'SPLASH!',
  },
  snapper: {
    half: 'creek',
    touch: 'ride',
    name: 'SNAPPING LOG',
    bonk: 'SNAP! RIDE THE TAIL',
    intro: {
      text: 'SNAPPING LOG',
      sub: 'EYES OPEN, THEN A YAWN: RIDE THE TAIL',
    },
  },
  bot: {
    half: 'road',
    touch: 'hit',
    name: 'DELIVERY BOT',
    bonk: 'PARCEL BUMP! TRY AGAIN',
    intro: { text: 'DELIVERY BOT', sub: 'IT BLINKS BEFORE IT CHANGES LANE' },
  },
  shopper: {
    half: 'road',
    touch: 'hit',
    name: 'ROBOT SHOPPER',
    bonk: 'MARKET CROWD! TRY AGAIN',
    intro: { text: 'MARKET CROWD', sub: 'FOLLOW THE GAPS BETWEEN SHOPPERS' },
  },
  barrel: {
    half: 'road',
    touch: 'hit',
    name: 'ROLLING BARREL',
    bonk: 'BARREL BONK! TRY AGAIN',
    intro: {
      text: 'ROLLING BARRELS',
      sub: 'THEY TUMBLE QUICKLY DOWN THE RAMP',
    },
  },
  crate: {
    half: 'creek',
    touch: 'ride',
    name: 'CANAL CRATE',
    bonk: 'SPLASH! WAIT FOR THE CRATE',
    intro: { text: 'CANAL CRATES', sub: 'HOP ABOARD THE FLOATING BOXES' },
  },
}

export type LaneSpec = {
  row: number
  kind: LaneKind
  /** Tiles long. */
  len: number
  count: number
  speed: number
  dir: 1 | -1
  /** The palette ramp its things are painted in (see utils/arcade/snes.ts RAMPS). */
  ramp: RampName
  /** A second row this lane's things can move into (the delivery bot's weave). */
  pair?: number
}

/** Park Lane: today's board, from the bottom of the road to the top of the creek. */
export const PARK_LANE: readonly LaneSpec[] = [
  { row: 11, kind: 'car', len: 1, count: 3, speed: 0.6, dir: -1, ramp: 'pink' },
  {
    row: 10,
    kind: 'tractor',
    len: 1,
    count: 3,
    speed: 0.45,
    dir: 1,
    ramp: 'gold',
  },
  { row: 9, kind: 'car', len: 1, count: 3, speed: 0.85, dir: -1, ramp: 'sky' },
  { row: 8, kind: 'racer', len: 1, count: 1, speed: 2, dir: 1, ramp: 'ember' },
  { row: 7, kind: 'bus', len: 2, count: 2, speed: 0.7, dir: -1, ramp: 'teal' },
  {
    row: 5,
    kind: 'turtles',
    len: 3,
    count: 4,
    speed: 0.6,
    dir: -1,
    ramp: 'leaf',
  },
  { row: 4, kind: 'log', len: 3, count: 3, speed: 0.5, dir: 1, ramp: 'earth' },
  { row: 3, kind: 'log', len: 5, count: 2, speed: 1.15, dir: 1, ramp: 'earth' },
  {
    row: 2,
    kind: 'turtles',
    len: 2,
    count: 4,
    speed: 0.7,
    dir: -1,
    ramp: 'leaf',
  },
  { row: 1, kind: 'log', len: 4, count: 3, speed: 0.8, dir: 1, ramp: 'earth' },
]

/** Leg 1 follows two five-crossing routes before the country roads open. */
export const LEG_ONE_REGIONS = [
  { name: 'PARK LANE', first: 1, last: 5 },
  { name: 'MARKET DAY', first: 6, last: 10 },
] as const

export function legOneCrossing(level: number) {
  const region = LEG_ONE_REGIONS.find(
    (entry) => level >= entry.first && level <= entry.last,
  )
  if (!region) return null
  const crossing = level - region.first + 1
  return {
    region: region.name,
    crossing,
    special: crossing === 3,
    big: crossing === 5,
  }
}

/** Market Day swaps traffic for shoppers and barrels, and the creek for a crate canal. */
export const MARKET_DAY: readonly LaneSpec[] = [
  {
    row: 11,
    kind: 'shopper',
    len: 1,
    count: 4,
    speed: 0.55,
    dir: -1,
    ramp: 'teal',
  },
  {
    row: 10,
    kind: 'bot',
    len: 1,
    count: 2,
    speed: 0.82,
    dir: 1,
    ramp: 'gold',
    pair: 9,
  },
  {
    row: 9,
    kind: 'barrel',
    len: 1,
    count: 3,
    speed: 1.15,
    dir: -1,
    ramp: 'ember',
  },
  {
    row: 8,
    kind: 'shopper',
    len: 1,
    count: 3,
    speed: 0.7,
    dir: 1,
    ramp: 'sky',
  },
  {
    row: 7,
    kind: 'bus',
    len: 2,
    count: 2,
    speed: 0.7,
    dir: -1,
    ramp: 'pink',
  },
  {
    row: 5,
    kind: 'crate',
    len: 3,
    count: 3,
    speed: 0.6,
    dir: -1,
    ramp: 'earth',
  },
  {
    row: 4,
    kind: 'crate',
    len: 2,
    count: 4,
    speed: 0.7,
    dir: 1,
    ramp: 'rust',
  },
  { row: 3, kind: 'log', len: 5, count: 2, speed: 1.05, dir: 1, ramp: 'earth' },
  {
    row: 2,
    kind: 'turtles',
    len: 2,
    count: 4,
    speed: 0.7,
    dir: -1,
    ramp: 'leaf',
  },
  {
    row: 1,
    kind: 'crate',
    len: 4,
    count: 3,
    speed: 0.8,
    dir: 1,
    ramp: 'rust',
  },
]

export type Remix = {
  /** The first level it applies to. */
  from: number
  /** Only on levels of this parity (level % 2), for the remixes past the old plateau. */
  parity?: 0 | 1
  row: number
  lane: Partial<LaneSpec> & { kind: LaneKind }
}

/** How the board changes as the levels climb. Later rows in the table win. */
export const REMIXES: readonly Remix[] = [
  // Level 3: the long fast logs grow eyes.
  { from: 3, row: 3, lane: { kind: 'snapper', len: 4, count: 2, speed: 0.95 } },
  // Level 4: the tractors give way to delivery bots weaving into the car lane above.
  {
    from: 4,
    row: 10,
    lane: {
      kind: 'bot',
      len: 1,
      count: 2,
      speed: 0.98,
      dir: -1,
      ramp: 'teal',
      pair: 9,
    },
  },
  // Level 8: the last logs before the hedge snap too.
  { from: 8, row: 1, lane: { kind: 'snapper', len: 4, count: 3, speed: 0.75 } },
  // Past the old plateau the board turns every level: even levels float short logs where the
  // first turtles were and send a second bus down the fast lane...
  {
    from: OLD_PLATEAU + 1,
    parity: 0,
    row: 5,
    lane: { kind: 'log', len: 2, count: 4, speed: 0.75, ramp: 'earth' },
  },
  {
    from: OLD_PLATEAU + 1,
    parity: 0,
    row: 8,
    lane: { kind: 'bus', len: 2, count: 2, speed: 1.1, ramp: 'ember' },
  },
  // ...odd levels put snapping logs among the turtles and race the bottom lane.
  {
    from: OLD_PLATEAU + 1,
    parity: 1,
    row: 2,
    lane: { kind: 'snapper', len: 3, count: 3, speed: 0.7, ramp: 'leaf' },
  },
  {
    from: OLD_PLATEAU + 1,
    parity: 1,
    row: 11,
    lane: { kind: 'racer', len: 1, count: 2, speed: 1.6 },
  },
]

/** The lanes of a level's board: Park Lane with every remix that applies by then. */
export function boardLanes(level: number): LaneSpec[] {
  const lvl = Math.max(1, Math.floor(level))
  const layout = lvl >= 6 && lvl <= 10 ? MARKET_DAY : PARK_LANE
  return layout.map((base) => {
    let spec: LaneSpec = { ...base }
    for (const remix of REMIXES) {
      if (remix.row !== base.row || lvl < remix.from) continue
      if (remix.parity !== undefined && lvl % 2 !== remix.parity) continue
      spec = { ...spec, ...remix.lane }
    }
    return spec
  })
}

/** Lane kinds on this level's board that no earlier level had. */
export function newArrivals(level: number): LaneKind[] {
  const seen = new Set<LaneKind>()
  for (let l = 1; l < Math.floor(level); l++) {
    for (const spec of boardLanes(l)) seen.add(spec.kind)
  }
  const fresh: LaneKind[] = []
  for (const spec of boardLanes(level)) {
    if (!seen.has(spec.kind) && !fresh.includes(spec.kind))
      fresh.push(spec.kind)
  }
  return fresh
}

// --- the snapping log ---------------------------------------------------------------------

/** A snapping log's day: it dozes, its eyes open (the tell), then it yawns. */
export const SNAP_PERIOD = 330
export const SNAP_EYES = 60
export const SNAP_YAWN = 70

export type SnapPhase = 'doze' | 'eyes' | 'yawn'

/** Where a snapping log is in its cycle at `tick` (`offset` < 0 never wakes). */
export function snapPhase(offset: number, tick: number): SnapPhase {
  if (offset < 0) return 'doze'
  const p = (tick + offset) % SNAP_PERIOD
  if (p < SNAP_PERIOD - SNAP_EYES - SNAP_YAWN) return 'doze'
  return p < SNAP_PERIOD - SNAP_YAWN ? 'eyes' : 'yawn'
}

/**
 * A body at x on a snapping log spanning [x0, x0 + len tiles), swimming in `dir`. The leading
 * (head) half bites while it yawns; the tail half is always a safe ride. `pad` shrinks the
 * ridable part and widens the jaws, for a cautious pilot.
 */
export function snapperTouch(
  x0: number,
  len: number,
  dir: 1 | -1,
  x: number,
  phase: SnapPhase,
  pad = 0,
): Touch | null {
  const w = len * TILE
  if (!(x > x0 + 2 + pad && x < x0 + w - 2 - pad)) return null
  const mid = x0 + w / 2
  const onHead = dir > 0 ? x > mid - pad : x < mid + pad
  return onHead && phase === 'yawn' ? 'bite' : 'ride'
}

// --- the delivery bot ------------------------------------------------------------------------

/** Ticks the blinker flashes before every lane change. */
export const BOT_BLINK = 60
/** Ticks a merge takes, straddling both rows. */
export const BOT_MERGE = 24
/** Ticks a bot cruises in its own lane before it fancies the faster one, plus up to this many. */
export const BOT_WAIT = 90
export const BOT_WAIT_SPREAD = 150

export type Bot = {
  /** The row it is in (the row it left, while it merges). */
  at: number
  /** The row it is heading for (its own row when it is not changing lanes). */
  to: number
  blink: number
  merge: number
  wait: number
}

export function newBot(row: number, wait: number): Bot {
  return { at: row, to: row, blink: 0, merge: 0, wait }
}

/** The rows a bot covers: one while it cruises or blinks, both while it merges. */
export function botRows(b: Bot): number[] {
  return b.merge > 0 && b.to !== b.at ? [b.at, b.to] : [b.at]
}

type Span = { x: number; len: number }

/** Room between a body's front and the nearest thing ahead of it in `dir`, round the wrap. */
export function gapAhead(
  body: Span,
  dir: 1 | -1,
  others: readonly Span[],
): number {
  const c = body.x + (body.len * TILE) / 2
  let best = Infinity
  for (const o of others) {
    if (o === body) continue
    const oc = o.x + (o.len * TILE) / 2
    const d = ((((oc - c) * dir) % SPAN) + SPAN) % SPAN
    best = Math.min(best, d - ((body.len + o.len) * TILE) / 2)
  }
  return best
}

/**
 * One tick of a delivery bot's road sense. It cruises in its own row, fancies the next row
 * (blinker on for BOT_BLINK ticks), merges across both rows for BOT_MERGE ticks only if there is
 * room, and blinks back to its own row before it catches the slower traffic ahead. It never
 * changes lane without the blinker first; with no room it keeps blinking.
 */
export function stepBot(
  b: Bot,
  body: Span,
  vx: number,
  pairVx: number,
  home: number,
  pair: number,
  occupants: (row: number) => readonly Span[],
  rng: () => number,
): void {
  const dir: 1 | -1 = vx >= 0 ? 1 : -1
  const closing = Math.max(0, Math.abs(vx) - Math.abs(pairVx))
  const need = closing * (BOT_BLINK + BOT_MERGE) + 10
  if (b.merge > 0) {
    if (--b.merge === 0) b.at = b.to
    return
  }
  if (b.blink > 0) {
    if (--b.blink > 0) return
    const others = occupants(b.to)
    const room =
      gapAhead(body, dir, others) > (b.to === pair ? need + 16 : 6) &&
      gapAhead(body, dir > 0 ? -1 : 1, others) > 6
    if (room) b.merge = BOT_MERGE
    else b.blink = 1
    return
  }
  if (b.at === pair) {
    if (gapAhead(body, dir, occupants(pair)) < need + 4) {
      b.to = home
      b.blink = BOT_BLINK
    }
    return
  }
  if (--b.wait <= 0) {
    b.wait = BOT_WAIT + Math.floor(rng() * BOT_WAIT_SPREAD)
    b.to = pair
    b.blink = BOT_BLINK
  }
}

export const COUNTRY_REGIONS = [
  { name: 'RAILWAY AND CANAL', first: 11, last: 15 },
  { name: 'FARM FIELDS', first: 16, last: 20 },
  { name: 'FROZEN POND', first: 21, last: 25 },
  { name: 'RIVER GORGE', first: 26, last: 30 },
] as const
export function journeyCrossing(level: number) {
  const leg = legOneCrossing(level)
  if (leg) return leg
  const region = COUNTRY_REGIONS.find(
    (r) => level >= r.first && level <= r.last,
  )
  if (!region) return null
  const crossing = level - region.first + 1
  return {
    region: region.name,
    crossing,
    special: crossing === 3,
    big: crossing === 5,
  }
}
const countryLane = (
  row: number,
  kind: LaneKind,
  len: number,
  count: number,
  speed: number,
  ramp: RampName,
): LaneSpec => ({ row, kind, len, count, speed, dir: row % 2 ? 1 : -1, ramp })
export const RAILWAY: readonly LaneSpec[] = [
  countryLane(11, 'car', 1, 2, 0.55, 'steel'),
  countryLane(10, 'train', 1, 1, 0, 'rust'),
  countryLane(9, 'train', 1, 1, 0, 'gold'),
  countryLane(8, 'car', 1, 2, 0.7, 'teal'),
  countryLane(7, 'train', 1, 1, 0, 'steel'),
  countryLane(5, 'barge', 6, 3, 0.3, 'earth'),
  countryLane(4, 'lock', 5, 3, 0, 'sky'),
  countryLane(3, 'swan', 4, 3, 0.5, 'cream'),
  countryLane(2, 'snapper', 5, 3, 0.35, 'leaf'),
  countryLane(1, 'barge', 6, 3, 0.4, 'rust'),
]
export const FARM: readonly LaneSpec[] = [
  countryLane(11, 'combine', 3, 2, 0.45, 'gold'),
  countryLane(10, 'tractor', 2, 2, 0.45, 'earth'),
  countryLane(9, 'sprinkler', 1, 1, 0, 'sky'),
  countryLane(8, 'combine', 3, 2, 0.38, 'ember'),
  countryLane(7, 'sprinkler', 1, 1, 0, 'sky'),
  countryLane(5, 'sheep', 4, 3, 0.45, 'cream'),
  countryLane(4, 'ducks', 5, 3, 0.4, 'gold'),
  countryLane(3, 'sheep', 5, 3, 0.5, 'cream'),
  countryLane(2, 'ducks', 5, 3, 0.45, 'gold'),
  countryLane(1, 'sheep', 4, 3, 0.5, 'cream'),
]
export function journeyBoardLanes(level: number): LaneSpec[] {
  const plan =
    level >= 11 && level <= 15
      ? RAILWAY
      : level >= 16 && level <= 20
        ? FARM
        : level >= 21 && level <= 25
          ? FROZEN
          : level >= 26 && level <= 30
            ? GORGE
            : level === 31
              ? ORCHARD
              : level >= 32 && level <= 36
                ? meadowBoard(level)
                : null
  return plan ? plan.map((s) => ({ ...s })) : boardLanes(level)
}
export function countryArrivals(level: number): LaneKind[] {
  const seen = new Set(journeyBoardLanes(level - 1).map((l) => l.kind))
  return [...new Set(journeyBoardLanes(level).map((l) => l.kind))].filter(
    (k) => !seen.has(k),
  )
}
export const trainPhase = (row: number, tick: number) =>
  (((tick + row * 43) % 420) + 420) % 420
export const lockDry = (row: number, tick: number) =>
  (((tick + row * 41) % 360) + 360) % 360 < 180
export const sprinklerPhase = (row: number, tick: number) =>
  (((tick + row * 33) % 240) + 240) % 240
export const swanPhase = (offset: number, tick: number) =>
  (((tick + offset) % 300) + 300) % 300
export const bridgeOpen = (tick: number) => tick % 240 >= 145
export const harvestColumn = (tick: number) =>
  140 + 115 * Math.sin(tick * 0.012)

export const FROZEN: readonly LaneSpec[] = [
  countryLane(11, 'skater', 1, 3, 0.55, 'sky'),
  countryLane(10, 'plough', 2, 2, 0.5, 'gold'),
  countryLane(9, 'skater', 1, 3, 0.7, 'pink'),
  countryLane(8, 'plough', 2, 2, 0.45, 'steel'),
  countryLane(7, 'skater', 1, 2, 0.8, 'teal'),
  countryLane(5, 'floe', 5, 3, 0.3, 'sky'),
  countryLane(4, 'ice', 14, 1, 0, 'sky'),
  countryLane(3, 'floe', 5, 3, 0.4, 'cream'),
  countryLane(2, 'ice', 14, 1, 0, 'sky'),
  countryLane(1, 'floe', 6, 3, 0.35, 'sky'),
]
export const GORGE: readonly LaneSpec[] = [
  countryLane(11, 'branch', 1, 1, 0, 'earth'),
  countryLane(10, 'car', 1, 2, 0.55, 'steel'),
  countryLane(9, 'branch', 1, 1, 0, 'earth'),
  countryLane(8, 'racer', 1, 2, 0.8, 'sky'),
  countryLane(7, 'branch', 1, 1, 0, 'earth'),
  countryLane(5, 'rapids', 5, 3, 0.8, 'earth'),
  countryLane(4, 'rope', 5, 3, 0, 'earth'),
  countryLane(3, 'waterfall', 5, 3, 0.7, 'sky'),
  countryLane(2, 'rope', 6, 3, 0, 'rust'),
  countryLane(1, 'rapids', 6, 3, 0.9, 'earth'),
]
export const branchPhase = (row: number, tick: number) =>
  (((tick + row * 53) % 300) + 300) % 300
export const branchColumn = (row: number, tick: number) =>
  45 + ((row * 37 + Math.floor((tick + row * 53) / 300) * 73) % 190)
export const thawSafe = (row: number, x: number, tick: number) =>
  Math.abs(x - (140 + 90 * Math.sin(tick * 0.012 + row))) < 57
export const floodFront = (tick: number) => 38 - Math.floor(tick / 110)

export const ORCHARD: readonly LaneSpec[] = [
  countryLane(11, 'branch', 1, 1, 0, 'earth'),
  countryLane(10, 'combine', 3, 2, 0.35, 'gold'),
  countryLane(9, 'branch', 1, 1, 0, 'earth'),
  countryLane(8, 'tractor', 2, 2, 0.5, 'rust'),
  countryLane(7, 'branch', 1, 1, 0, 'earth'),
  countryLane(5, 'barge', 6, 3, 0.45, 'earth'),
  countryLane(4, 'ducks', 5, 3, 0.45, 'gold'),
  countryLane(3, 'snapper', 5, 3, 0.55, 'leaf'),
  countryLane(2, 'log', 5, 3, 0.5, 'earth'),
  countryLane(1, 'sheep', 5, 3, 0.45, 'cream'),
]
export function meadowBoard(level: number): LaneSpec[] {
  const boards = [PARK_LANE, MARKET_DAY, RAILWAY, FARM, FROZEN, GORGE]
  return PARK_LANE.map((s, i) => {
    const lane = boards[(level - 32 + i) % boards.length]![i]!
    return { ...lane, row: s.row, speed: lane.speed * 1.2 }
  })
}
export const orchardFox = (tick: number) => 140 + 115 * Math.sin(tick * 0.018)
export const burrowOpen = (i: number, tick: number) =>
  (tick + i * 47) % 240 < 190
