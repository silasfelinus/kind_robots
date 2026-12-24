/**
 * One run: start at the edge, collect the keys, reach the middle, draft an enemy, repeat. After
 * every second round you draft an assist too. Every pick stays for the rest of
 * the run, and one hit ends it.
 */
import {
  ASSIST_KINDS,
  glide,
  isAssistKind,
  placeHelpers,
  stepHelpers,
  type AssistEvent,
  type AssistKind,
} from './assists'
import {
  ENEMY_KINDS,
  createEnemies,
  findHit,
  isEnemyKind,
  stepEnemies,
  type EnemyEvent,
  type EnemyKind,
  type EnemyWorld,
} from './enemies'
import { KEY_HEIGHT, KEY_REACH, nextStop, placeKeys } from './keys'
import {
  MOVE,
  PLAYER_RADIUS,
  TICK,
  containBody,
  newBody,
  speedOf,
  stepMovement,
  type Body,
  type MoveInput,
} from './movement'
import { seededRandom, type Random } from './random'
import { blockByWalls } from './walls'

export const GOAL_RADIUS = 12
/** Fast runners are checked this often along the way, so nothing is skipped. */
const SWEEP_METRES = 0.7
/** Speed has no limit, but the work done in one tick has to. */
const MOST_SWEEPS = 400
/** Nothing can hit you while you leave the edge. */
export const START_SECONDS = 1
/** Time to get clear after a shield pops. */
const POP_SECONDS = 1.5
export const EASY_STRAFE_SHARE = 0.75
export const MAX_ROUND = 999
export const ASSIST_EVERY = 2

/** The ring grows this often, by this many metres. */
const GROW_EVERY = 2
const GROW_METRES = 80
const FIRST_ARENA = 400
/** Any bigger and the far side is out of sight. */
export const LARGEST_ARENA = 960
export const arenaRadius = (round: number) =>
  Math.min(
    LARGEST_ARENA,
    FIRST_ARENA + Math.floor((round - 1) / GROW_EVERY) * GROW_METRES,
  )
export const parSeconds = (round: number) =>
  Math.round(arenaRadius(round) * 1.5) / 10

export type RoundResult = {
  round: number
  seconds: number
  topSpeed: number
  bestChain: number
  points: { base: number; danger: number; speed: number }
  total: number
}

export type RunSave = {
  version: 2
  seed: number
  round: number
  score: number
  roster: EnemyKind[]
  assists: AssistKind[]
  /** Which pick is still open after a cleared round, if any. */
  drafting: false | 'enemy' | 'assist'
}

type Spot = { x: number; z: number }

export type RunPhase = 'ready' | 'running' | 'draft' | 'assist' | 'over'
export type RunEvent =
  | EnemyEvent
  | AssistEvent
  | 'key'
  | 'open'
  | 'pop'
  | 'bump'
  | 'hop'
  | 'clear'
  | 'over'

const mix = (seed: number, round: number, salt: number) =>
  (Math.imul(seed ^ salt, 0x9e3779b1) + Math.imul(round, 0x85ebca6b)) >>> 0

/** Every enemy is about as dangerous, so each one is worth the same. */
const POINTS_PER_ENEMY = 80

/** Takes three different entries out of a pool. */
function dealThree<Kind>(random: Random, pool: Kind[]): Kind[] {
  const hand: Kind[] = []
  while (hand.length < 3)
    hand.push(...pool.splice(Math.floor(random() * pool.length), 1))
  return hand
}

/** How likely an enemy is to be offered: a quarter after one pick, and so on. */
const offerWeight = (kind: EnemyKind, roster: readonly EnemyKind[]) =>
  1 / (1 + 3 * roster.filter((entry) => entry === kind).length)

/** Three different enemies, mostly ones that are not in the run yet. */
export function draftFor(
  seed: number,
  round: number,
  roster: readonly EnemyKind[] = [],
): EnemyKind[] {
  const random = seededRandom(mix(seed, round, 0x51ed))
  const pool = [...ENEMY_KINDS]
  const hand: EnemyKind[] = []
  while (hand.length < 3) {
    const total = pool.reduce((sum, kind) => sum + offerWeight(kind, roster), 0)
    let left = random() * total
    const at = pool.findIndex((kind) => (left -= offerWeight(kind, roster)) < 0)
    hand.push(...pool.splice(Math.max(0, at), 1))
  }
  return hand
}

export const assistsFor = (seed: number, round: number): AssistKind[] =>
  dealThree(seededRandom(mix(seed, round, 0x3a7b)), [...ASSIST_KINDS])

export function scoreRound(
  round: number,
  roster: readonly EnemyKind[],
  seconds: number,
  easyStrafe: boolean,
) {
  const share = easyStrafe ? EASY_STRAFE_SHARE : 1
  const points = {
    base: Math.round(150 * round * share),
    danger: Math.round(POINTS_PER_ENEMY * roster.length * share),
    speed: Math.round(Math.max(0, parSeconds(round) - seconds) * 25 * share),
  }
  return {
    points,
    total: points.base + points.danger + points.speed,
  }
}

export class BhopRun {
  readonly seed: number
  round = 1
  score = 0
  roster: EnemyKind[] = []
  assists: AssistKind[] = []
  phase: RunPhase = 'ready'
  body: Body = newBody(0, 0)
  startYaw = 0
  world: EnemyWorld
  seconds = 0
  chain = 0
  bestChain = 0
  topSpeed = 0
  easyStrafeUsed = false
  lastHit: EnemyKind | null = null
  result: RoundResult | null = null
  private random: Random = () => 0
  private grounded = 0

  constructor(seed: number, save?: RunSave) {
    this.seed = seed >>> 0
    if (save) {
      this.round = save.round
      this.score = save.score
      this.roster = [...save.roster]
      this.assists = [...save.assists]
    }
    this.world = createEnemies([], 1, arenaRadius(1), this.random)
    this.enterRound()
    if (save?.drafting)
      this.phase = save.drafting === 'enemy' ? 'draft' : 'assist'
  }

  get arena() {
    return arenaRadius(this.round)
  }

  /** Did the ring just get bigger? */
  get grew() {
    return this.round > 1 && this.arena > arenaRadius(this.round - 1)
  }

  get keysLeft() {
    return this.world.keys.filter((key) => !key.taken).length
  }

  /** Where to go now: the nearest key left, or the middle once it is open. */
  get stop() {
    return nextStop(this.world.keys, this.body)
  }

  get offers() {
    return draftFor(this.seed, this.round, this.roster)
  }

  get assistOffers() {
    return assistsFor(this.seed, this.round)
  }

  /** Every round opens at a run, so holding hop from the start works. */
  private enterRound() {
    this.random = seededRandom(mix(this.seed, this.round, 0xa7e1))
    const bearing = this.random() * Math.PI * 2
    this.body = newBody(
      Math.sin(bearing) * this.arena,
      Math.cos(bearing) * this.arena,
    )
    this.body.vx = -Math.sin(bearing) * MOVE.groundSpeed
    this.body.vz = -Math.cos(bearing) * MOVE.groundSpeed
    this.startYaw = bearing
    this.world = createEnemies(
      this.roster,
      this.round,
      this.arena,
      this.random,
      placeKeys(this.arena, bearing, this.random),
      this.body,
    )
    placeHelpers(this.world, this.assists, this.random)
    this.seconds = 0
    this.chain = 0
    this.bestChain = 0
    this.topSpeed = 0
    this.grounded = 0
    this.easyStrafeUsed = false
    this.result = null
    this.phase = 'ready'
  }

  begin() {
    if (this.phase === 'ready') this.phase = 'running'
  }

  step(input: MoveInput): RunEvent[] {
    if (this.phase !== 'running') return []
    const events: RunEvent[] = []
    if (input.assist) this.easyStrafeUsed = true
    this.seconds += TICK

    const from = { x: this.body.x, z: this.body.z }
    if (stepMovement(this.body, input)) {
      this.chain = this.grounded > 0.12 ? 1 : this.chain + 1
      this.bestChain = Math.max(this.bestChain, this.chain)
      events.push('hop')
    }
    this.grounded = this.body.grounded ? this.grounded + TICK : 0
    if (this.grounded > 0.12) this.chain = 0

    const { passed, bumped } = this.sweep(from)
    glide(this.world, this.body, input.jump)
    events.push(...stepHelpers(this.world, this.body, input.jump))
    events.push(...stepEnemies(this.world, this.body, input.yaw, this.random))
    const { walls } = this.world
    if (blockByWalls(walls, this.body, PLAYER_RADIUS, this.body.y) || bumped) {
      this.chain = 0
      events.push('bump')
    }
    containBody(this.body, this.arena + 4)
    this.topSpeed = Math.max(this.topSpeed, speedOf(this.body))

    const spots = [...passed, this.body]
    const near = (at: Spot, reach: number) =>
      spots.some((spot) => Math.hypot(spot.x - at.x, spot.z - at.z) < reach)
    for (const key of this.world.keys) {
      if (key.taken || this.body.y > KEY_HEIGHT || !near(key, KEY_REACH))
        continue
      key.taken = true
      events.push(this.keysLeft ? 'key' : 'open')
    }

    if (this.keysLeft === 0 && near({ x: 0, z: 0 }, GOAL_RADIUS)) {
      this.clear()
      events.push('clear')
      return events
    }

    const hit =
      this.seconds > START_SECONDS && this.world.safe === 0
        ? this.findHitAlong(passed)
        : null
    if (hit && this.world.shields > 0) {
      this.world.shields--
      this.world.safe = POP_SECONDS
      events.push('pop')
    } else if (hit) {
      this.lastHit = hit.kind
      this.phase = 'over'
      events.push('over')
    }
    return events
  }

  /** Walks the last tick in short steps and stops at the first wall. */
  private sweep(from: Spot) {
    const { body, world } = this
    const [dx, dz] = [body.x - from.x, body.z - from.z]
    const steps = Math.min(
      MOST_SWEEPS,
      Math.ceil(Math.hypot(dx, dz) / SWEEP_METRES),
    )
    const passed: Spot[] = []
    for (let step = 1; step < steps; step++) {
      const spot = {
        x: from.x + (dx * step) / steps,
        z: from.z + (dz * step) / steps,
      }
      const there = { ...body, ...spot }
      if (blockByWalls(world.walls, there, PLAYER_RADIUS, body.y)) {
        Object.assign(body, there)
        return { passed, bumped: true }
      }
      passed.push(spot)
    }
    return { passed, bumped: false }
  }

  private findHitAlong(passed: readonly Spot[]) {
    for (const spot of passed) {
      const hit = findHit(this.world, { ...this.body, ...spot })
      if (hit) return hit
    }
    return findHit(this.world, this.body)
  }

  private clear() {
    const { points, total } = scoreRound(
      this.round,
      this.roster,
      this.seconds,
      this.easyStrafeUsed,
    )
    this.score += total
    this.result = {
      round: this.round,
      seconds: this.seconds,
      topSpeed: this.topSpeed,
      bestChain: this.bestChain,
      points,
      total,
    }
    this.phase = 'draft'
  }

  /** Drafts an offered enemy. Every second round an assist comes next. */
  pick(kind: EnemyKind): boolean {
    if (this.phase !== 'draft' || !this.offers.includes(kind)) return false
    this.roster.push(kind)
    if (this.round % ASSIST_EVERY === 0) this.phase = 'assist'
    else this.nextRound()
    return true
  }

  pickAssist(kind: AssistKind): boolean {
    if (this.phase !== 'assist' || !this.assistOffers.includes(kind))
      return false
    this.assists.push(kind)
    this.nextRound()
    return true
  }

  private nextRound() {
    this.round = Math.min(MAX_ROUND, this.round + 1)
    this.enterRound()
  }

  save(): RunSave | null {
    if (this.phase === 'over') return null
    return {
      version: 2,
      seed: this.seed,
      round: this.round,
      score: this.score,
      roster: [...this.roster],
      assists: [...this.assists],
      drafting:
        this.phase === 'draft' ? 'enemy' : this.phase === 'assist' && 'assist',
    }
  }
}

const whole = (value: unknown, low: number, high: number): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= low &&
  value <= high

/**
 * Reads a stored run, or null when it is damaged. Runs from before assists
 * (version 1) carry on without any.
 */
export function readRunSave(value: unknown): RunSave | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  const old = raw.version === 1
  const drafting = old ? raw.drafting === true && 'enemy' : raw.drafting
  const assists = old ? [] : raw.assists
  const { seed, round, score, roster } = raw
  if (
    (!old && raw.version !== 2) ||
    !whole(seed, 0, 0xffffffff) ||
    !whole(round, 1, MAX_ROUND) ||
    !whole(score, 0, 1_000_000_000) ||
    (drafting !== false && drafting !== 'enemy' && drafting !== 'assist') ||
    !Array.isArray(roster) ||
    !roster.every(isEnemyKind) ||
    roster.length !== (drafting === 'assist' ? round : round - 1) ||
    !Array.isArray(assists) ||
    !assists.every(isAssistKind) ||
    assists.length > Math.floor((round - 1) / ASSIST_EVERY)
  )
    return null
  return {
    version: 2,
    seed,
    round,
    score,
    roster: [...roster],
    assists: [...assists],
    drafting,
  }
}
