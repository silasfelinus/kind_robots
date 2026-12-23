/**
 * The enemies a player can draft, and how each one behaves. Pure simulation:
 * no drawing, no sound, no storage.
 */
import { PLAYER_RADIUS, TICK, type Body } from './movement'
import type { Random } from './random'

export const ENEMY_KINDS = [
  'hound',
  'sweeper',
  'spinner',
  'lobber',
  'stomper',
  'minelayer',
  'shy',
  'magnet',
] as const
export type EnemyKind = (typeof ENEMY_KINDS)[number]

export type EnemySpec = {
  kind: EnemyKind
  name: string
  threat: 1 | 2 | 3
  /** What it does. */
  does: string
  /** How to beat it. */
  tip: string
  glyph: string
  color: string
  /** How many arrive with each pick. */
  pack: number
  radius: number
  height: number
}

export const ENEMIES: Record<EnemyKind, EnemySpec> = {
  hound: {
    kind: 'hound',
    name: 'Dust Hound',
    threat: 2,
    does: 'Chases you, faster than you can run.',
    tip: 'Keep hopping and cut across it. It turns badly.',
    glyph: '🐺',
    color: '#ff6b4a',
    pack: 2,
    radius: 1.1,
    height: 1.7,
  },
  sweeper: {
    kind: 'sweeper',
    name: 'Sweeper',
    threat: 1,
    does: 'Rolls around the ring on a fixed track.',
    tip: 'Too tall to hop. Watch its lap and slip behind.',
    glyph: '🛞',
    color: '#ffc24b',
    pack: 2,
    radius: 2.6,
    height: 5,
  },
  spinner: {
    kind: 'spinner',
    name: 'Spinner',
    threat: 2,
    does: 'Sweeps a long low beam around the middle.',
    tip: 'Be in the air when the beam reaches you.',
    glyph: '🌀',
    color: '#5ce1e6',
    pack: 1,
    radius: 0.5,
    height: 0.7,
  },
  lobber: {
    kind: 'lobber',
    name: 'Lobber',
    threat: 1,
    does: 'Stands still and throws orbs where you are heading.',
    tip: 'Change direction after every throw.',
    glyph: '🏺',
    color: '#c084fc',
    pack: 2,
    radius: 1.5,
    height: 4,
  },
  stomper: {
    kind: 'stomper',
    name: 'Stomper',
    threat: 2,
    does: 'Slams the ground and sends out a ring.',
    tip: 'Hop the ring as it reaches your feet.',
    glyph: '🦶',
    color: '#8bd450',
    pack: 1,
    radius: 2.2,
    height: 5,
  },
  minelayer: {
    kind: 'minelayer',
    name: 'Mine Layer',
    threat: 1,
    does: 'Wanders around dropping mines.',
    tip: 'Mines are low. Hop over them or go around.',
    glyph: '💣',
    color: '#f97fb5',
    pack: 1,
    radius: 1.3,
    height: 2.5,
  },
  shy: {
    kind: 'shy',
    name: 'Shy One',
    threat: 3,
    does: 'Rushes you, but only when you look away.',
    tip: 'Glance back at it. Your stare freezes it.',
    glyph: '👻',
    color: '#e8e6ff',
    pack: 1,
    radius: 1.2,
    height: 4,
  },
  magnet: {
    kind: 'magnet',
    name: 'Magnet',
    threat: 3,
    does: 'Drags you toward it. Touching it hurts.',
    tip: 'Bring lots of speed and curve wide of it.',
    glyph: '🧲',
    color: '#ff3d71',
    pack: 1,
    radius: 1.8,
    height: 4,
  },
}

export const isEnemyKind = (value: unknown): value is EnemyKind =>
  typeof value === 'string' &&
  (ENEMY_KINDS as readonly string[]).includes(value)

export type Enemy = {
  id: number
  kind: EnemyKind
  x: number
  z: number
  vx: number
  vz: number
  /** Facing or beam angle in radians. */
  angle: number
  spin: number
  /** Distance from the middle, for enemies that keep to a track. */
  track: number
  timer: number
  /** The Shy One is being watched. */
  frozen: boolean
}

export type Hazard = {
  id: number
  kind: 'orb' | 'ring' | 'mine'
  x: number
  z: number
  vx: number
  vz: number
  radius: number
  height: number
  life: number
}

export type EnemyWorld = {
  arena: number
  round: number
  enemies: Enemy[]
  hazards: Hazard[]
  nextId: number
}

export const BEAM_LENGTH = 26
export const MAGNET_REACH = 24
/** Spinners past this many make the beams faster instead of adding one. */
const MAX_BEAMS = 2
const MAX_MINES = 28
const MINE_ARM_SECONDS = 0.8
export const MINE_LIFE = 26

/** Enemies speed up a little each round, then level off. */
export const paceFor = (round: number) =>
  Math.min(1.5, 1 + Math.max(0, round - 2) * 0.035)

const SPAWN_BANDS: Record<EnemyKind, readonly [number, number]> = {
  hound: [0.2, 0.45],
  sweeper: [0.25, 0.75],
  spinner: [0, 0],
  lobber: [0.25, 0.6],
  stomper: [0.3, 0.6],
  minelayer: [0.3, 0.6],
  shy: [0.85, 1],
  magnet: [0.18, 0.4],
}

export function createEnemies(
  roster: readonly EnemyKind[],
  round: number,
  arena: number,
  random: Random,
  playerBearing = 0,
): EnemyWorld {
  const world: EnemyWorld = {
    arena,
    round,
    enemies: [],
    hazards: [],
    nextId: 1,
  }
  const drafted = roster.filter((kind) => kind === 'spinner').length
  const spinners = Math.min(MAX_BEAMS, drafted)
  let spinnerIndex = 0
  for (const kind of roster) {
    if (kind === 'spinner' && spinnerIndex >= spinners) continue
    for (let n = 0; n < ENEMIES[kind].pack; n++) {
      const [near, far] = SPAWN_BANDS[kind]
      const track = arena * (near + (far - near) * random())
      const direction = random() < 0.5 ? -1 : 1
      const bearing =
        kind === 'shy'
          ? playerBearing + direction * (0.4 + random() * 0.5)
          : random() * Math.PI * 2
      const spinner = kind === 'spinner'
      world.enemies.push({
        id: world.nextId++,
        kind,
        x: spinner ? 0 : Math.sin(bearing) * track,
        z: spinner ? 0 : Math.cos(bearing) * track,
        vx: 0,
        vz: 0,
        angle: spinner
          ? (Math.PI * spinnerIndex++) / Math.max(1, spinners)
          : bearing,
        spin: spinner ? 1 + (drafted - spinners) * 0.12 : direction,
        track,
        timer: 1 + random() * 2,
        frozen: false,
      })
    }
  }
  return world
}

function steer(
  enemy: Enemy,
  dx: number,
  dz: number,
  speed: number,
  turn: number,
) {
  const distance = Math.hypot(dx, dz) || 1
  const pull = Math.min(1, turn * TICK)
  enemy.vx += ((dx / distance) * speed - enemy.vx) * pull
  enemy.vz += ((dz / distance) * speed - enemy.vz) * pull
  enemy.angle = Math.atan2(enemy.vx, enemy.vz)
}

function addHazard(world: EnemyWorld, hazard: Omit<Hazard, 'id'>) {
  world.hazards.push({ id: world.nextId++, ...hazard })
}

/** Is the point inside the player's view cone? */
export function isWatched(player: Body, yaw: number, x: number, z: number) {
  const dx = x - player.x
  const dz = z - player.z
  const distance = Math.hypot(dx, dz) || 1
  const facing = (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / distance
  return facing > 0.62
}

/** Shortest distance from a point to the spinner's two-armed beam. */
export function beamDistance(enemy: Enemy, x: number, z: number) {
  const dirX = Math.sin(enemy.angle)
  const dirZ = Math.cos(enemy.angle)
  const along = Math.max(
    -BEAM_LENGTH,
    Math.min(BEAM_LENGTH, x * dirX + z * dirZ),
  )
  return Math.hypot(x - dirX * along, z - dirZ * along)
}

export type EnemyEvent = 'throw' | 'slam'

export function stepEnemies(
  world: EnemyWorld,
  player: Body,
  yaw: number,
  random: Random,
): EnemyEvent[] {
  const events: EnemyEvent[] = []
  const pace = paceFor(world.round)

  for (const enemy of world.enemies) {
    const dx = player.x - enemy.x
    const dz = player.z - enemy.z
    const distance = Math.hypot(dx, dz) || 1
    enemy.timer -= TICK

    switch (enemy.kind) {
      case 'hound':
        steer(enemy, dx, dz, 10.5 * pace, 1.6)
        break
      case 'sweeper': {
        enemy.angle += ((enemy.spin * 11 * pace) / enemy.track) * TICK
        enemy.x = Math.sin(enemy.angle) * enemy.track
        enemy.z = Math.cos(enemy.angle) * enemy.track
        break
      }
      case 'spinner':
        enemy.angle += enemy.spin * 0.75 * pace * TICK
        break
      case 'lobber': {
        enemy.angle = Math.atan2(dx, dz)
        if (enemy.timer > 0 || distance > 60) break
        enemy.timer = 2.6 / pace
        const speed = 17 * pace
        const lead = Math.min(1.6, distance / speed)
        const aimX = dx + player.vx * lead * 0.8
        const aimZ = dz + player.vz * lead * 0.8
        const aim = Math.hypot(aimX, aimZ) || 1
        addHazard(world, {
          kind: 'orb',
          x: enemy.x,
          z: enemy.z,
          vx: (aimX / aim) * speed,
          vz: (aimZ / aim) * speed,
          radius: 0.75,
          height: 2.6,
          life: 4,
        })
        events.push('throw')
        break
      }
      case 'stomper':
        steer(enemy, dx, dz, 3.2 * pace, 1.2)
        if (enemy.timer > 0) break
        enemy.timer = 3.4 / pace
        addHazard(world, {
          kind: 'ring',
          x: enemy.x,
          z: enemy.z,
          vx: 0,
          vz: 0,
          radius: 1,
          height: 0.55,
          life: 2.6,
        })
        events.push('slam')
        break
      case 'minelayer': {
        const roam = Math.sin(enemy.angle) * enemy.track
        const roamZ = Math.cos(enemy.angle) * enemy.track
        enemy.angle += enemy.spin * 0.16 * pace * TICK
        enemy.x += (roam - enemy.x) * TICK
        enemy.z += (roamZ - enemy.z) * TICK
        if (enemy.timer > 0) break
        enemy.timer = 1.5 / pace
        const mines = world.hazards.filter((entry) => entry.kind === 'mine')
        if (mines.length >= MAX_MINES) break
        enemy.track = world.arena * (0.18 + random() * 0.55)
        addHazard(world, {
          kind: 'mine',
          x: enemy.x + (random() - 0.5) * 14,
          z: enemy.z + (random() - 0.5) * 14,
          vx: 0,
          vz: 0,
          radius: 0.95,
          height: 0.6,
          life: MINE_LIFE,
        })
        break
      }
      case 'shy':
        enemy.frozen = isWatched(player, yaw, enemy.x, enemy.z)
        if (enemy.frozen) {
          enemy.vx = 0
          enemy.vz = 0
        } else steer(enemy, dx, dz, 16 * pace, 4)
        break
      case 'magnet':
        enemy.angle += TICK
        if (distance < MAGNET_REACH) {
          const pull = 30 * (1 - distance / MAGNET_REACH) * TICK
          player.vx -= (dx / distance) * pull
          player.vz -= (dz / distance) * pull
        }
        break
    }
    enemy.x += enemy.vx * TICK
    enemy.z += enemy.vz * TICK
  }

  for (const hazard of world.hazards) {
    hazard.life -= TICK
    if (hazard.kind === 'ring') hazard.radius += 17 * TICK
    hazard.x += hazard.vx * TICK
    hazard.z += hazard.vz * TICK
  }
  world.hazards = world.hazards.filter((hazard) => hazard.life > 0)
  return events
}

export type Hit = { kind: EnemyKind; x: number; z: number }

/** The first thing touching the player, or null. Used-up hazards are removed. */
export function findHit(world: EnemyWorld, player: Body): Hit | null {
  for (const enemy of world.enemies) {
    const spec = ENEMIES[enemy.kind]
    if (player.y >= spec.height) continue
    if (enemy.kind === 'spinner') {
      if (beamDistance(enemy, player.x, player.z) < spec.radius + PLAYER_RADIUS)
        return { kind: 'spinner', x: 0, z: 0 }
      continue
    }
    const distance = Math.hypot(player.x - enemy.x, player.z - enemy.z)
    if (distance < spec.radius + PLAYER_RADIUS)
      return { kind: enemy.kind, x: enemy.x, z: enemy.z }
  }
  for (const hazard of world.hazards) {
    if (player.y >= hazard.height) continue
    const distance = Math.hypot(player.x - hazard.x, player.z - hazard.z)
    if (hazard.kind === 'ring') {
      if (Math.abs(distance - hazard.radius) < 0.35 + PLAYER_RADIUS)
        return { kind: 'stomper', x: hazard.x, z: hazard.z }
      continue
    }
    if (hazard.kind === 'mine' && hazard.life > MINE_LIFE - MINE_ARM_SECONDS)
      continue
    if (distance < hazard.radius + PLAYER_RADIUS) {
      world.hazards = world.hazards.filter((entry) => entry !== hazard)
      return {
        kind: hazard.kind === 'orb' ? 'lobber' : 'minelayer',
        x: hazard.x,
        z: hazard.z,
      }
    }
  }
  return null
}
