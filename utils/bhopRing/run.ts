/**
 * One run: start at the edge, reach the middle, draft an enemy, repeat. Every
 * enemy you draft stays for the rest of the run.
 */
import {
  ENEMIES,
  ENEMY_KINDS,
  createEnemies,
  findHit,
  isEnemyKind,
  stepEnemies,
  type EnemyEvent,
  type EnemyKind,
  type EnemyWorld,
} from './enemies'
import {
  TICK,
  containBody,
  newBody,
  speedOf,
  stepMovement,
  type Body,
  type MoveInput,
} from './movement'
import { seededRandom, type Random } from './random'

export const MAX_HEARTS = 3
export const GOAL_RADIUS = 5
export const SAFE_SECONDS = 1.4
export const HEAL_EVERY = 4
export const EASY_STRAFE_SHARE = 0.75
export const MAX_ROUND = 999

export const arenaRadius = (round: number) => Math.min(150, 80 + round * 5)
export const parSeconds = (round: number) =>
  Math.round((arenaRadius(round) / 8) * 10) / 10

export type RoundResult = {
  round: number
  seconds: number
  topSpeed: number
  bestChain: number
  hits: number
  heartsLeft: number
  points: { base: number; danger: number; speed: number; clean: number }
  total: number
  healed: boolean
}

export type RunSave = {
  version: 1
  seed: number
  round: number
  hearts: number
  score: number
  roster: EnemyKind[]
  /** True when the round is won and the draft is still open. */
  drafting: boolean
}

export type RunPhase = 'ready' | 'running' | 'draft' | 'over'
export type RunEvent = EnemyEvent | 'hop' | 'hit' | 'clear' | 'over'

const mix = (seed: number, round: number, salt: number) =>
  (Math.imul(seed ^ salt, 0x9e3779b1) + Math.imul(round, 0x85ebca6b)) >>> 0

export const threatOf = (roster: readonly EnemyKind[]) =>
  roster.reduce((sum, kind) => sum + ENEMIES[kind].threat, 0)

/** Three different enemies. The nastiest ones wait until round three. */
export function draftFor(seed: number, round: number): EnemyKind[] {
  const random = seededRandom(mix(seed, round, 0x51ed))
  const pool = ENEMY_KINDS.filter(
    (kind) => round >= 3 || ENEMIES[kind].threat < 3,
  )
  const hand: EnemyKind[] = []
  while (hand.length < 3)
    hand.push(...pool.splice(Math.floor(random() * pool.length), 1))
  return hand
}

export function scoreRound(
  round: number,
  roster: readonly EnemyKind[],
  seconds: number,
  hits: number,
  easyStrafe: boolean,
) {
  const share = easyStrafe ? EASY_STRAFE_SHARE : 1
  const points = {
    base: Math.round(100 * round * share),
    danger: Math.round(40 * threatOf(roster) * share),
    speed: Math.round(Math.max(0, parSeconds(round) - seconds) * 25 * share),
    clean: hits === 0 ? Math.round(50 * round * share) : 0,
  }
  return {
    points,
    total: points.base + points.danger + points.speed + points.clean,
  }
}

export class BhopRun {
  readonly seed: number
  round = 1
  hearts = MAX_HEARTS
  score = 0
  roster: EnemyKind[] = []
  phase: RunPhase = 'ready'
  body: Body = newBody(0, 0)
  startYaw = 0
  world: EnemyWorld
  seconds = 0
  chain = 0
  bestChain = 0
  topSpeed = 0
  hits = 0
  safe = 0
  easyStrafeUsed = false
  lastHit: EnemyKind | null = null
  result: RoundResult | null = null
  private random: Random = () => 0
  private grounded = 0

  constructor(seed: number, save?: RunSave) {
    this.seed = seed >>> 0
    if (save) {
      this.round = save.round
      this.hearts = save.hearts
      this.score = save.score
      this.roster = [...save.roster]
    }
    this.world = createEnemies([], 1, arenaRadius(1), this.random)
    this.enterRound()
    if (save?.drafting) this.phase = 'draft'
  }

  get arena() {
    return arenaRadius(this.round)
  }

  get offers() {
    return draftFor(this.seed, this.round)
  }

  private enterRound() {
    this.random = seededRandom(mix(this.seed, this.round, 0xa7e1))
    const bearing = this.random() * Math.PI * 2
    this.body = newBody(
      Math.sin(bearing) * this.arena,
      Math.cos(bearing) * this.arena,
    )
    this.startYaw = bearing
    this.world = createEnemies(
      this.roster,
      this.round,
      this.arena,
      this.random,
      bearing,
    )
    this.seconds = 0
    this.chain = 0
    this.bestChain = 0
    this.topSpeed = 0
    this.hits = 0
    this.safe = 0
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
    this.safe = Math.max(0, this.safe - TICK)

    if (stepMovement(this.body, input)) {
      this.chain = this.grounded > 0.12 ? 1 : this.chain + 1
      this.bestChain = Math.max(this.bestChain, this.chain)
      events.push('hop')
    }
    this.grounded = this.body.grounded ? this.grounded + TICK : 0
    if (this.grounded > 0.12) this.chain = 0

    events.push(...stepEnemies(this.world, this.body, input.yaw, this.random))
    containBody(this.body, this.arena + 4)
    this.topSpeed = Math.max(this.topSpeed, speedOf(this.body))

    if (Math.hypot(this.body.x, this.body.z) < GOAL_RADIUS) {
      this.clear()
      events.push('clear')
      return events
    }

    if (this.safe === 0) {
      const hit = findHit(this.world, this.body)
      if (hit) {
        this.takeHit(hit.kind, hit.x, hit.z)
        events.push('hit')
        if (this.hearts === 0) {
          this.phase = 'over'
          events.push('over')
        }
      }
    }
    return events
  }

  private takeHit(kind: EnemyKind, x: number, z: number) {
    this.hearts -= 1
    this.hits += 1
    this.chain = 0
    this.safe = SAFE_SECONDS
    this.lastHit = kind
    const dx = this.body.x - x
    const dz = this.body.z - z
    const distance = Math.hypot(dx, dz) || 1
    this.body.vx = (dx / distance) * 9
    this.body.vz = (dz / distance) * 9
    this.body.vy = 4
    this.body.grounded = false
  }

  private clear() {
    const { points, total } = scoreRound(
      this.round,
      this.roster,
      this.seconds,
      this.hits,
      this.easyStrafeUsed,
    )
    const heartsLeft = this.hearts
    const healed = this.round % HEAL_EVERY === 0 && this.hearts < MAX_HEARTS
    if (healed) this.hearts += 1
    this.score += total
    this.result = {
      round: this.round,
      seconds: this.seconds,
      topSpeed: this.topSpeed,
      bestChain: this.bestChain,
      hits: this.hits,
      heartsLeft,
      points,
      total,
      healed,
    }
    this.phase = 'draft'
  }

  /** Drafts an offered enemy and sets up the next round. */
  pick(kind: EnemyKind): boolean {
    if (this.phase !== 'draft' || !this.offers.includes(kind)) return false
    this.roster.push(kind)
    this.round = Math.min(MAX_ROUND, this.round + 1)
    this.enterRound()
    return true
  }

  save(): RunSave | null {
    if (this.phase === 'over') return null
    return {
      version: 1,
      seed: this.seed,
      round: this.round,
      hearts: this.hearts,
      score: this.score,
      roster: [...this.roster],
      drafting: this.phase === 'draft',
    }
  }
}

const whole = (value: unknown, low: number, high: number): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= low &&
  value <= high

/** Reads a stored run, or null when it is damaged or from another version. */
export function readRunSave(value: unknown): RunSave | null {
  if (!value || typeof value !== 'object') return null
  const save = value as Partial<RunSave>
  if (
    save.version !== 1 ||
    !whole(save.seed, 0, 0xffffffff) ||
    !whole(save.round, 1, MAX_ROUND) ||
    !whole(save.hearts, 1, MAX_HEARTS) ||
    !whole(save.score, 0, 1_000_000_000) ||
    typeof save.drafting !== 'boolean' ||
    !Array.isArray(save.roster) ||
    !save.roster.every(isEnemyKind) ||
    save.roster.length !== save.round - 1
  )
    return null
  return {
    version: 1,
    seed: save.seed,
    round: save.round,
    hearts: save.hearts,
    score: save.score,
    roster: [...save.roster],
    drafting: save.drafting,
  }
}
