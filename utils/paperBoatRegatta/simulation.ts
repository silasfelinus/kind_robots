export type SailId = 'kite' | 'square' | 'ribbon'
export type HullId = 'dart' | 'canoe' | 'barge'
export type CargoId = 'none' | 'cork' | 'acorn' | 'pebble'
export type LaneId = 'fast' | 'slow' | 'eddy'
export type CurrentKind = 'fast' | 'slow' | 'eddy'

export interface SailPart {
  id: SailId
  name: string
  speed: number
  steadiness: number
}

export interface HullPart {
  id: HullId
  name: string
  speed: number
  steadiness: number
  load: number
}

export interface CargoPart {
  id: CargoId
  name: string
  steadiness: number
  weight: number
}

export interface BoatBuild {
  sail: SailId
  hull: HullId
  cargo: CargoId
}

export interface RaceEntry {
  id: string
  name: string
  build: BoatBuild
  lane: LaneId
}

export interface BoatStats {
  speed: number
  steadiness: number
  overload: number
  bigSail: boolean
}

export interface StreamSegment {
  from: number
  to: number
  current: CurrentKind
}

export interface StreamLane {
  id: LaneId
  name: string
  segments: StreamSegment[]
}

export interface StreamCourse {
  id: string
  name: string
  length: number
  lanes: StreamLane[]
}

export type TickEvent = 'push' | 'wobble' | 'drift' | 'breeze' | 'spin' | 'grip'

export interface TickRecord {
  tick: number
  boatId: string
  current: CurrentKind
  velocity: number
  position: number
  event: TickEvent
  finished: boolean
}

export interface Placement {
  place: number
  boatId: string
  name: string
  finishTick: number
  overshoot: number
}

export interface RaceResult {
  courseId: string
  ticks: number
  log: TickRecord[]
  placements: Placement[]
  ribbon: boolean
}

export const FAST_PUSH = 2
export const WOBBLE_BELOW = 2
export const EDDY_GRIP = 4
export const EDDY_SLINGSHOT = 1
export const BIG_SAIL_SPEED = 3
export const BREEZE_LIFT = 1
export const MAX_TICKS = 200

export const SAILS: readonly SailPart[] = [
  { id: 'kite', name: 'Kite sail', speed: 3, steadiness: -2 },
  { id: 'square', name: 'Square sail', speed: 2, steadiness: 0 },
  { id: 'ribbon', name: 'Ribbon sail', speed: 1, steadiness: 2 },
]

export const HULLS: readonly HullPart[] = [
  { id: 'dart', name: 'Dart hull', speed: 2, steadiness: 0, load: 0 },
  { id: 'canoe', name: 'Canoe hull', speed: 1, steadiness: 1, load: 1 },
  { id: 'barge', name: 'Barge hull', speed: 0, steadiness: 2, load: 2 },
]

export const CARGO: readonly CargoPart[] = [
  { id: 'none', name: 'Empty hold', steadiness: 0, weight: 0 },
  { id: 'cork', name: 'Cork float', steadiness: 1, weight: 0 },
  { id: 'acorn', name: 'Acorn crate', steadiness: 2, weight: 1 },
  { id: 'pebble', name: 'Pebble ballast', steadiness: 3, weight: 2 },
]

export const WILLOW_RUN: StreamCourse = {
  id: 'willow-run',
  name: 'Willow Run',
  length: 120,
  lanes: [
    {
      id: 'fast',
      name: 'Fast Run',
      segments: [
        { from: 0, to: 20, current: 'slow' },
        { from: 20, to: 70, current: 'fast' },
        { from: 70, to: 90, current: 'eddy' },
        { from: 90, to: 120, current: 'fast' },
      ],
    },
    {
      id: 'slow',
      name: 'Slow Reach',
      segments: [
        { from: 0, to: 40, current: 'slow' },
        { from: 40, to: 55, current: 'eddy' },
        { from: 55, to: 120, current: 'slow' },
      ],
    },
    {
      id: 'eddy',
      name: 'Eddy Bend',
      segments: [
        { from: 0, to: 30, current: 'eddy' },
        { from: 30, to: 60, current: 'fast' },
        { from: 60, to: 90, current: 'eddy' },
        { from: 90, to: 120, current: 'fast' },
      ],
    },
  ],
}

export const RIVALS: readonly RaceEntry[] = [
  {
    id: 'rival-gull',
    name: 'Bolt Gull',
    build: { sail: 'kite', hull: 'canoe', cargo: 'none' },
    lane: 'fast',
  },
  {
    id: 'rival-tock',
    name: 'Tug Tock',
    build: { sail: 'square', hull: 'barge', cargo: 'acorn' },
    lane: 'eddy',
  },
]

export const PLAYER_ID = 'player'

const sailMap = new Map(SAILS.map((part) => [part.id, part]))
const hullMap = new Map(HULLS.map((part) => [part.id, part]))
const cargoMap = new Map(CARGO.map((part) => [part.id, part]))

export function isValidBuild(build: unknown): build is BoatBuild {
  if (!build || typeof build !== 'object') return false
  const candidate = build as Record<string, unknown>
  return (
    sailMap.has(candidate.sail as SailId) &&
    hullMap.has(candidate.hull as HullId) &&
    cargoMap.has(candidate.cargo as CargoId)
  )
}

export function allBuilds(): BoatBuild[] {
  return SAILS.flatMap((sail) =>
    HULLS.flatMap((hull) =>
      CARGO.map((cargo) => ({ sail: sail.id, hull: hull.id, cargo: cargo.id })),
    ),
  )
}

export function boatStats(build: BoatBuild): BoatStats {
  const sail = sailMap.get(build.sail)
  const hull = hullMap.get(build.hull)
  const cargo = cargoMap.get(build.cargo)
  if (!sail || !hull || !cargo) throw new Error('Unknown boat part')
  const overload = Math.max(0, cargo.weight - hull.load)
  return {
    speed: Math.max(1, sail.speed + hull.speed - overload),
    steadiness: sail.steadiness + hull.steadiness + cargo.steadiness,
    overload,
    bigSail: sail.speed >= BIG_SAIL_SPEED,
  }
}

export function currentAt(lane: StreamLane, position: number): CurrentKind {
  const segment = lane.segments.find(
    (entry) => position >= entry.from && position < entry.to,
  )
  const fallback = segment ?? lane.segments[lane.segments.length - 1]
  if (!fallback) throw new Error(`Lane ${lane.id} has no segments`)
  return fallback.current
}

export function stepVelocity(
  stats: BoatStats,
  current: CurrentKind,
  tickInCurrent: number,
): { velocity: number; event: TickEvent } {
  if (current === 'fast') {
    if (stats.steadiness < WOBBLE_BELOW && tickInCurrent % 2 === 1) {
      return { velocity: stats.speed, event: 'wobble' }
    }
    return { velocity: stats.speed + FAST_PUSH, event: 'push' }
  }
  if (current === 'slow') {
    if (stats.bigSail) {
      return { velocity: stats.speed + BREEZE_LIFT, event: 'breeze' }
    }
    return { velocity: stats.speed, event: 'drift' }
  }
  if (stats.steadiness >= EDDY_GRIP) {
    return { velocity: stats.speed + EDDY_SLINGSHOT, event: 'grip' }
  }
  return { velocity: 1, event: 'spin' }
}

export function laneFor(course: StreamCourse, id: LaneId): StreamLane {
  const lane = course.lanes.find((entry) => entry.id === id)
  if (!lane) throw new Error(`Unknown lane ${id}`)
  return lane
}

interface BoatState {
  entry: RaceEntry
  stats: BoatStats
  lane: StreamLane
  position: number
  current: CurrentKind | null
  tickInCurrent: number
  finishTick: number | null
  overshoot: number
}

export function runRace(
  player: { build: BoatBuild; lane: LaneId; name?: string },
  course: StreamCourse = WILLOW_RUN,
  rivals: readonly RaceEntry[] = RIVALS,
): RaceResult {
  if (!isValidBuild(player.build)) throw new Error('Invalid boat build')
  const entries: RaceEntry[] = [
    {
      id: PLAYER_ID,
      name: player.name ?? 'Your boat',
      build: player.build,
      lane: player.lane,
    },
    ...rivals,
  ]
  const boats: BoatState[] = entries.map((entry) => ({
    entry,
    stats: boatStats(entry.build),
    lane: laneFor(course, entry.lane),
    position: 0,
    current: null,
    tickInCurrent: 0,
    finishTick: null,
    overshoot: 0,
  }))
  const log: TickRecord[] = []
  let tick = 0
  while (tick < MAX_TICKS && boats.some((boat) => boat.finishTick === null)) {
    tick += 1
    for (const boat of boats) {
      if (boat.finishTick !== null) continue
      const current = currentAt(boat.lane, boat.position)
      boat.tickInCurrent = current === boat.current ? boat.tickInCurrent + 1 : 0
      boat.current = current
      const { velocity, event } = stepVelocity(
        boat.stats,
        current,
        boat.tickInCurrent,
      )
      boat.position += velocity
      const finished = boat.position >= course.length
      if (finished) {
        boat.finishTick = tick
        boat.overshoot = boat.position - course.length
        boat.position = course.length
      }
      log.push({
        tick,
        boatId: boat.entry.id,
        current,
        velocity,
        position: boat.position,
        event,
        finished,
      })
    }
  }
  const order = [...boats].sort(
    (a, b) =>
      (a.finishTick ?? Infinity) - (b.finishTick ?? Infinity) ||
      b.overshoot - a.overshoot ||
      b.stats.steadiness - a.stats.steadiness ||
      entries.indexOf(a.entry) - entries.indexOf(b.entry),
  )
  const placements = order.map((boat, index) => ({
    place: index + 1,
    boatId: boat.entry.id,
    name: boat.entry.name,
    finishTick: boat.finishTick ?? MAX_TICKS,
    overshoot: boat.overshoot,
  }))
  return {
    courseId: course.id,
    ticks: tick,
    log,
    placements,
    ribbon: placements[0]?.boatId === PLAYER_ID,
  }
}

export function positionsAt(
  result: RaceResult,
  tick: number,
): Record<string, number> {
  const positions: Record<string, number> = {}
  for (const record of result.log) {
    if (record.tick > tick) break
    positions[record.boatId] = record.position
  }
  return positions
}
