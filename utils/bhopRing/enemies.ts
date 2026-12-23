/**
 * The enemies a player can draft, and how each one behaves. Pure simulation:
 * no drawing, no sound, no storage.
 */
import { PLAYER_RADIUS, TICK, type Body } from './movement'
import type { Helper } from './assists'
import type { Random } from './random'
import { blockByWalls, pushOut, topOf, type Wall } from './walls'

export const ENEMY_KINDS = [
  'hound',
  'sweeper',
  'spinner',
  'lobber',
  'stomper',
  'minelayer',
  'shy',
  'magnet',
  'mason',
  'gate',
  'mole',
  'slug',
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
    color: '#64748b',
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
  mason: {
    kind: 'mason',
    name: 'Wall Builder',
    threat: 2,
    does: 'Raises walls right in front of you. Walls stop you dead.',
    tip: 'Turn early, or fly over from a jump pad. Walls block enemies too.',
    glyph: '🧱',
    color: '#b5543c',
    pack: 1,
    radius: 1.5,
    height: 4,
  },
  gate: {
    kind: 'gate',
    name: 'Gatekeeper',
    threat: 2,
    does: 'Puts a turning wall around the middle, with four gaps.',
    tip: 'Pick a gap from far away and aim where it will be.',
    glyph: '🏰',
    color: '#33415c',
    pack: 1,
    radius: 0,
    height: 3.6,
  },
  mole: {
    kind: 'mole',
    name: 'Mole',
    threat: 3,
    does: 'Tunnels under you, then bursts out of the floor.',
    tip: 'When the mound shakes, change direction.',
    glyph: '🕳️',
    color: '#8d6e63',
    pack: 1,
    radius: 2.2,
    height: 4,
  },
  slug: {
    kind: 'slug',
    name: 'Glue Slug',
    threat: 1,
    does: 'Leaves glue. Land in it and you lose half your speed.',
    tip: 'Time your hops to land between the puddles.',
    glyph: '🐌',
    color: '#14b8a6',
    pack: 2,
    radius: 1.5,
    height: 2.4,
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
  /** The Mole: digging, about to burst, or out of the floor. */
  dig: 'under' | 'warn' | 'up'
}

export type Hazard = {
  id: number
  kind: 'orb' | 'ring' | 'mine' | 'goo'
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
  walls: Wall[]
  helpers: Helper[]
  /** Seconds that enemies stay frozen. */
  freeze: number
  /** Seconds that nothing can hit the player. */
  safe: number
  nextId: number
}

export const BEAM_LENGTH = 26
export const MAGNET_REACH = 24
/** Spinners past this many make the beams faster instead of adding one. */
const MAX_BEAMS = 2
const MAX_MINES = 28
const MINE_ARM_SECONDS = 0.8
export const MINE_LIFE = 26
const MAX_WALLS = 14
const WALL_LIFE = 8
/** However many Wall Builders there are, walls come at least this far apart. */
const WALL_GAP_SECONDS = 1.3
const MAX_GOO = 40
/** One ring wall per Gatekeeper; more than this many turn faster instead. */
export const GATE_RADII = [34, 52, 70] as const
const GATE_PIECES = 12
export const MOLE_WARN_SECONDS = 0.75
const MOLE_UP_SECONDS = 0.6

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
  shy: [0.6, 0.9],
  magnet: [0.15, 0.5],
  mason: [0.25, 0.5],
  gate: [0, 0],
  mole: [0.4, 0.7],
  slug: [0.3, 0.75],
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
    walls: [],
    helpers: [],
    freeze: 0,
    safe: 0,
    nextId: 1,
  }
  const drafted = roster.filter((kind) => kind === 'spinner').length
  const spinners = Math.min(MAX_BEAMS, drafted)
  let spinnerIndex = 0
  const gates = roster.filter((kind) => kind === 'gate').length
  let gateIndex = 0
  for (const kind of roster) {
    if (kind === 'spinner' && spinnerIndex >= spinners) continue
    if (kind === 'gate') {
      if (gateIndex < GATE_RADII.length)
        addGate(world, gateIndex++, gates, random)
      continue
    }
    for (let n = 0; n < ENEMIES[kind].pack; n++) {
      const [near, far] = SPAWN_BANDS[kind]
      const track = arena * (near + (far - near) * random())
      const direction = random() < 0.5 ? -1 : 1
      const bearing =
        kind === 'shy'
          ? playerBearing + direction * (0.4 + random() * 0.5)
          : kind === 'sweeper'
            ? random() * Math.PI * 2
            : playerBearing + (random() - 0.5) * 1.6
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
        dig: 'under',
      })
    }
  }
  return world
}

/** A ring of wall pieces with every third one missing. */
function addGate(
  world: EnemyWorld,
  index: number,
  drafted: number,
  random: Random,
) {
  const track = GATE_RADII[index]!
  const extra = Math.max(0, drafted - GATE_RADII.length)
  const gate: Enemy = {
    id: world.nextId++,
    kind: 'gate',
    x: 0,
    z: 0,
    vx: 0,
    vz: 0,
    angle: random() * Math.PI * 2,
    spin: (index % 2 ? -1 : 1) * (1 + extra * 0.2),
    track,
    timer: 0,
    frozen: false,
    dig: 'under',
  }
  world.enemies.push(gate)
  for (let n = 0; n < GATE_PIECES; n++)
    if (n % 3)
      world.walls.push({
        id: world.nextId++,
        owner: gate.id,
        x: 0,
        z: 0,
        angle: (n / GATE_PIECES) * Math.PI * 2,
        half: track * Math.tan(Math.PI / GATE_PIECES) + 0.4,
        thick: 0.6,
        height: ENEMIES.gate.height,
        rise: 1,
        life: Infinity,
      })
  turnGate(world, gate, 0)
}

function turnGate(world: EnemyWorld, gate: Enemy, turn: number) {
  gate.angle += turn
  for (const wall of world.walls) {
    if (wall.owner !== gate.id) continue
    wall.angle += turn
    wall.x = Math.sin(wall.angle) * gate.track
    wall.z = Math.cos(wall.angle) * gate.track
  }
}

/** Raises a wall across the player's path. */
function raiseWall(world: EnemyWorld, mason: Enemy, player: Body) {
  const speed = Math.hypot(player.vx, player.vz)
  if (speed < 3) return false
  const ahead = Math.max(14, speed * 1.3)
  const x = player.x + (player.vx / speed) * ahead
  const z = player.z + (player.vz / speed) * ahead
  const built = world.walls.filter((wall) => wall.life !== Infinity)
  if (built.length >= MAX_WALLS || Math.hypot(x, z) < 16) return false
  if (built.some((wall) => wall.life > WALL_LIFE - WALL_GAP_SECONDS))
    return false
  world.walls.push({
    id: world.nextId++,
    owner: mason.id,
    x,
    z,
    angle: Math.atan2(player.vx, player.vz),
    half: 8,
    thick: 0.6,
    height: 3.2,
    rise: 0,
    life: WALL_LIFE,
  })
  return true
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

/** Enemies that walls hold back. */
const WALKERS: ReadonlySet<EnemyKind> = new Set(['hound', 'shy', 'stomper'])

/** Landing in glue costs half the player's speed, down to a jog. */
function landInGoo(world: EnemyWorld, player: Body) {
  if (!player.grounded) return false
  const speed = Math.hypot(player.vx, player.vz)
  if (speed <= 5) return false
  const stuck = world.hazards.some(
    (entry) =>
      entry.kind === 'goo' &&
      Math.hypot(player.x - entry.x, player.z - entry.z) < entry.radius,
  )
  if (!stuck) return false
  const keep = Math.max(5, speed * 0.5) / speed
  player.vx *= keep
  player.vz *= keep
  return true
}

/** Returns true when it bursts out. */
function stepMole(mole: Enemy, player: Body, pace: number) {
  if (mole.dig === 'under') {
    const dx = player.x + player.vx * MOLE_WARN_SECONDS - mole.x
    const dz = player.z + player.vz * MOLE_WARN_SECONDS - mole.z
    steer(mole, dx, dz, 26 * pace, 5)
    if (mole.timer > 0 || Math.hypot(dx, dz) > 3) return false
    mole.dig = 'warn'
    mole.timer = MOLE_WARN_SECONDS
    mole.vx = mole.vz = 0
    return false
  }
  if (mole.timer > 0) return false
  const burst = mole.dig === 'warn'
  mole.dig = burst ? 'up' : 'under'
  mole.timer = burst ? MOLE_UP_SECONDS : 2.4 / pace
  return burst
}

export type EnemyEvent = 'throw' | 'slam' | 'build' | 'burst' | 'splat'

export function stepEnemies(
  world: EnemyWorld,
  player: Body,
  yaw: number,
  random: Random,
): EnemyEvent[] {
  const events: EnemyEvent[] = []
  if (landInGoo(world, player)) events.push('splat')
  world.safe = Math.max(0, world.safe - TICK)
  if (world.freeze > 0) {
    world.freeze = Math.max(0, world.freeze - TICK)
    return events
  }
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
        enemy.angle += ((enemy.spin * 15 * pace) / enemy.track) * TICK
        enemy.x = Math.sin(enemy.angle) * enemy.track
        enemy.z = Math.cos(enemy.angle) * enemy.track
        break
      }
      case 'spinner':
        enemy.angle += enemy.spin * 0.75 * pace * TICK
        break
      case 'lobber': {
        enemy.angle = Math.atan2(dx, dz)
        if (enemy.timer > 0 || distance > 80) break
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
        } else steer(enemy, dx, dz, 20 * pace, 4)
        break
      case 'magnet':
        enemy.angle += TICK
        if (distance < MAGNET_REACH) {
          const pull = 30 * (1 - distance / MAGNET_REACH) * TICK
          player.vx -= (dx / distance) * pull
          player.vz -= (dz / distance) * pull
        }
        break
      case 'mason':
        enemy.angle = Math.atan2(dx, dz)
        if (enemy.timer > 0) break
        enemy.timer = 3 / pace
        if (raiseWall(world, enemy, player)) events.push('build')
        break
      case 'gate':
        turnGate(world, enemy, enemy.spin * 0.22 * pace * TICK)
        break
      case 'mole':
        if (stepMole(enemy, player, pace)) events.push('burst')
        break
      case 'slug': {
        enemy.angle += enemy.spin * 0.12 * TICK
        const aimX = Math.sin(enemy.angle) * enemy.track - enemy.x
        const aimZ = Math.cos(enemy.angle) * enemy.track - enemy.z
        enemy.x += aimX * TICK
        enemy.z += aimZ * TICK
        if (enemy.timer > 0) break
        enemy.timer = 1.1 / pace
        const puddles = world.hazards.filter((entry) => entry.kind === 'goo')
        if (puddles.length >= MAX_GOO) break
        addHazard(world, {
          kind: 'goo',
          x: enemy.x + (random() - 0.5) * 26,
          z: enemy.z + (random() - 0.5) * 26,
          vx: 0,
          vz: 0,
          radius: 3 + random() * 2.5,
          height: 0,
          life: 16,
        })
        break
      }
    }
    enemy.x += enemy.vx * TICK
    enemy.z += enemy.vz * TICK
    if (WALKERS.has(enemy.kind))
      blockByWalls(world.walls, enemy, ENEMIES[enemy.kind].radius)
  }
  for (const wall of world.walls) {
    wall.rise = Math.min(1, wall.rise + TICK * 2)
    wall.life -= TICK
  }
  world.walls = world.walls.filter((wall) => wall.life > 0)

  for (const hazard of world.hazards) {
    hazard.life -= TICK
    if (hazard.kind === 'ring') hazard.radius += 17 * TICK
    hazard.x += hazard.vx * TICK
    hazard.z += hazard.vz * TICK
    if (
      hazard.kind === 'orb' &&
      world.walls.some(
        (wall) => topOf(wall) > 1 && pushOut(wall, hazard, hazard.radius),
      )
    )
      hazard.life = 0
  }
  world.hazards = world.hazards.filter((hazard) => hazard.life > 0)
  return events
}

export type Hit = { kind: EnemyKind; x: number; z: number }

/** The first thing touching the player, or null. Used-up hazards are removed. */
export function findHit(world: EnemyWorld, player: Body): Hit | null {
  for (const enemy of world.enemies) {
    const spec = ENEMIES[enemy.kind]
    if (player.y >= spec.height || enemy.kind === 'gate') continue
    if (enemy.kind === 'mole' && enemy.dig !== 'up') continue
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
    if (hazard.kind === 'goo' || player.y >= hazard.height) continue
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
