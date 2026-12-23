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
  'ram',
  'boulder',
  'ray',
  'storm',
  'fence',
  'swarm',
] as const
export type EnemyKind = (typeof ENEMY_KINDS)[number]

export type EnemySpec = {
  kind: EnemyKind
  name: string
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
    does: 'Chases you, faster than you can run.',
    tip: 'Keep hopping and cut across it. It turns badly.',
    glyph: '🐺',
    color: '#ff6b4a',
    pack: 3,
    radius: 1.1,
    height: 1.7,
  },
  sweeper: {
    kind: 'sweeper',
    name: 'Sweeper',
    does: 'Rolls back and forth across your way.',
    tip: 'Too tall to hop. See which way it rolls and slip behind.',
    glyph: '🛞',
    color: '#ffc24b',
    pack: 5,
    radius: 2.6,
    height: 5,
  },
  spinner: {
    kind: 'spinner',
    name: 'Spinner',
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
    does: 'Stands still and throws orbs where you are heading.',
    tip: 'Change direction after every throw.',
    glyph: '🏺',
    color: '#c084fc',
    pack: 3,
    radius: 1.5,
    height: 4,
  },
  stomper: {
    kind: 'stomper',
    name: 'Stomper',
    does: 'Slams the ground and sends out a ring.',
    tip: 'Hop the ring as it reaches your feet.',
    glyph: '🦶',
    color: '#64748b',
    pack: 2,
    radius: 2.2,
    height: 5,
  },
  minelayer: {
    kind: 'minelayer',
    name: 'Mine Layer',
    does: 'Crosses your path, dropping mines.',
    tip: 'Mines are low. Hop over them or go around.',
    glyph: '💣',
    color: '#f97fb5',
    pack: 2,
    radius: 1.3,
    height: 2.5,
  },
  shy: {
    kind: 'shy',
    name: 'Shy One',
    does: 'Rushes you, but only when you look away.',
    tip: 'Glance back at it. Your stare freezes it.',
    glyph: '👻',
    color: '#6d5cff',
    pack: 3,
    radius: 1.2,
    height: 4,
  },
  magnet: {
    kind: 'magnet',
    name: 'Magnet',
    does: 'Drags you toward it. Touching it hurts.',
    tip: 'Bring lots of speed and curve wide of it.',
    glyph: '🧲',
    color: '#ff3d71',
    pack: 4,
    radius: 1.8,
    height: 4,
  },
  mason: {
    kind: 'mason',
    name: 'Wall Builder',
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
    does: 'Puts a turning wall around the middle, with three gaps.',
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
    does: 'Tunnels under you, then bursts out of the floor.',
    tip: 'When the mound shakes, change direction.',
    glyph: '🕳️',
    color: '#8d6e63',
    pack: 4,
    radius: 2.2,
    height: 4,
  },
  slug: {
    kind: 'slug',
    name: 'Glue Slug',
    does: 'Crosses your path, leaving glue. Land in it and you lose most of your speed.',
    tip: 'Time your hops to land between the puddles.',
    glyph: '🐌',
    color: '#14b8a6',
    pack: 2,
    radius: 1.5,
    height: 2.4,
  },
  ram: {
    kind: 'ram',
    name: 'Ram',
    does: 'Lines you up, then charges in a straight line.',
    tip: 'When it stops and shakes, turn hard.',
    glyph: '🐏',
    color: '#c0392b',
    pack: 2,
    radius: 1.8,
    height: 3.4,
  },
  boulder: {
    kind: 'boulder',
    name: 'Boulder',
    does: 'Rolls out from the middle, straight at you.',
    tip: 'It never turns. Step aside.',
    glyph: '🪨',
    color: '#8d99ae',
    pack: 3,
    radius: 2.6,
    height: 5.2,
  },
  ray: {
    kind: 'ray',
    name: 'Sky Ray',
    does: 'Swoops at you just above the floor, and follows you up high.',
    tip: 'Drop to the ground and it cannot reach you.',
    glyph: '🪁',
    color: '#0ea5e9',
    pack: 3,
    radius: 2,
    height: 1.6,
  },
  storm: {
    kind: 'storm',
    name: 'Storm Cloud',
    does: 'Marks a spot ahead of you, then strikes it with lightning.',
    tip: 'Leave the column of light before it strikes.',
    glyph: '⛈️',
    color: '#4b5563',
    pack: 1,
    radius: 4.5,
    height: 60,
  },
  fence: {
    kind: 'fence',
    name: 'Laser Fence',
    does: 'A tall laser that blinks on and off.',
    tip: 'Watch the rhythm, or go around the posts.',
    glyph: '🚧',
    color: '#ff2d95',
    pack: 11,
    radius: 0.4,
    height: 7,
  },
  swarm: {
    kind: 'swarm',
    name: 'Swarm',
    does: 'A cloud of little biters that spreads out.',
    tip: 'They turn slowly. Speed past in a curve.',
    glyph: '🐝',
    color: '#f59e0b',
    pack: 7,
    radius: 0.6,
    height: 1.5,
  },
}

export const isEnemyKind = (value: unknown): value is EnemyKind =>
  typeof value === 'string' &&
  (ENEMY_KINDS as readonly string[]).includes(value)

export type Enemy = {
  id: number
  kind: EnemyKind
  x: number
  /** Height of the middle of something that flies. */
  y: number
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
  /** Seconds left of being thrown back by a shockwave. */
  thrown: number
  /** Hidden or harmless, about to act, or acting. */
  dig: 'under' | 'warn' | 'up'
}

export type Hazard = {
  id: number
  kind: 'orb' | 'ring' | 'mine' | 'goo' | 'bolt'
  x: number
  z: number
  vx: number
  vz: number
  radius: number
  height: number
  life: number
}

/** Something the player set off that enemies react to. */
type Spot = { x: number; z: number; life: number }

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
  /** Hits the player can still take this round. */
  shields: number
  /** Seconds of gliding left. */
  glide: number
  /** What enemies chase instead of the player. */
  decoy: Spot | null
  /** A shockwave on its way out. */
  blast: Spot | null
  nextId: number
}

export const BEAM_LENGTH = 45
export const MAGNET_REACH = 45
/** Spinners past this many make the beams faster instead of adding one. */
const MAX_BEAMS = 2
const MAX_MINES = 40
const MINE_ARM_SECONDS = 0.8
export const MINE_LIFE = 26
const MAX_WALLS = 14
const WALL_LIFE = 8
/** However many Wall Builders there are, walls come at least this far apart. */
const WALL_GAP_SECONDS = 1.3
const MAX_GOO = 40
/** One ring wall per Gatekeeper; more than this many turn faster instead. */
export const GATE_RADII = [55, 85, 115] as const
const GATE_PIECES = 12
export const MOLE_WARN_SECONDS = 0.62
const MOLE_UP_SECONDS = 0.6
const RAY_LOWEST = 3.6
export const FENCE_HALF = 18
export const BOLT_LIFE = 1.4
export const BOLT_STRIKE = 0.25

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
  ram: [0.3, 0.65],
  boulder: [0.12, 0.4],
  ray: [0.3, 0.6],
  storm: [0.4, 0.6],
  fence: [0.2, 0.85],
  swarm: [0.35, 0.4],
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
    shields: 0,
    glide: 0,
    decoy: null,
    blast: null,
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
        y: kind === 'ray' ? RAY_LOWEST : 0,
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
        thrown: 0,
        dig: 'under',
      })
    }
  }
  return world
}

/** A ring of wall pieces with every fourth one missing. */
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
    y: 0,
    z: 0,
    vx: 0,
    vz: 0,
    angle: random() * Math.PI * 2,
    spin: (index % 2 ? -1 : 1) * (1 + extra * 0.2),
    track,
    timer: 0,
    frozen: false,
    thrown: 0,
    dig: 'under',
  }
  world.enemies.push(gate)
  for (let n = 0; n < GATE_PIECES; n++)
    if (n % 4)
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
  const ahead = Math.max(20, speed * 1.3)
  const x = player.x + (player.vx / speed) * ahead
  const z = player.z + (player.vz / speed) * ahead
  const built = world.walls.filter((wall) => wall.life !== Infinity)
  if (built.length >= MAX_WALLS || Math.hypot(x, z) < 30) return false
  if (built.some((wall) => wall.life > WALL_LIFE - WALL_GAP_SECONDS))
    return false
  world.walls.push({
    id: world.nextId++,
    owner: mason.id,
    x,
    z,
    angle: Math.atan2(player.vx, player.vz),
    half: 16,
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

/** Shortest distance from a point to a beam with an arm on each side. */
export function beamDistance(
  enemy: Enemy,
  arm: number,
  px: number,
  pz: number,
) {
  const x = px - enemy.x
  const z = pz - enemy.z
  const dirX = Math.sin(enemy.angle)
  const dirZ = Math.cos(enemy.angle)
  const along = Math.max(-arm, Math.min(arm, x * dirX + z * dirZ))
  return Math.hypot(x - dirX * along, z - dirZ * along)
}

/** Enemies that walls hold back. */
const WALKERS: ReadonlySet<EnemyKind> = new Set([
  'hound',
  'shy',
  'stomper',
  'ram',
  'swarm',
])

/** Landing in glue costs half the player's speed, down to a jog. */
function landInGoo(world: EnemyWorld, player: Body) {
  if (!player.grounded) return false
  const speed = Math.hypot(player.vx, player.vz)
  if (speed <= 7) return false
  const stuck = world.hazards.some(
    (entry) =>
      entry.kind === 'goo' &&
      Math.hypot(player.x - entry.x, player.z - entry.z) < entry.radius,
  )
  if (!stuck) return false
  const keep = Math.max(7, speed * 0.5) / speed
  player.vx *= keep
  player.vz *= keep
  return true
}

const turnBetween = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from))

function pullPlayer(magnet: Enemy, player: Body) {
  const dx = player.x - magnet.x
  const dz = player.z - magnet.z
  const distance = Math.hypot(dx, dz) || 1
  if (distance >= MAGNET_REACH) return
  const pull = 65 * (1 - distance / MAGNET_REACH) * TICK
  player.vx -= (dx / distance) * pull
  player.vz -= (dz / distance) * pull
}

/** Weaves from side to side across the way to the middle. */
function crossPath(enemy: Enemy, player: Body) {
  const bearing = Math.atan2(player.x, player.z)
  enemy.angle += enemy.spin * 0.9 * TICK
  const { track } = enemy
  const across = Math.sin(enemy.angle) * 75
  const aimX = Math.sin(bearing) * track + Math.cos(bearing) * across
  const aimZ = Math.cos(bearing) * track - Math.sin(bearing) * across
  enemy.x += (aimX - enemy.x) * TICK
  enemy.z += (aimZ - enemy.z) * TICK
}

/** Walks up, stops to aim, then charges. Returns true as it sets off. */
function stepRam(ram: Enemy, player: Body, distance: number, pace: number) {
  const dx = player.x + player.vx * 0.5 - ram.x
  const dz = player.z + player.vz * 0.5 - ram.z
  if (ram.dig === 'under') {
    steer(ram, dx, dz, 9 * pace, 2)
    if (ram.timer > 0 || distance > 130) return false
    ram.dig = 'warn'
    ram.timer = 0.8
    ram.vx = ram.vz = 0
    return false
  }
  if (ram.timer > 0) return false
  if (ram.dig === 'up') {
    ram.dig = 'under'
    ram.timer = 1.6 / pace
    return false
  }
  ram.dig = 'up'
  ram.timer = 1.5
  ram.angle = Math.atan2(dx, dz)
  ram.vx = Math.sin(ram.angle) * 58
  ram.vz = Math.cos(ram.angle) * 58
  return true
}

/** Returns true when it bursts out. */
function stepMole(mole: Enemy, player: Body, pace: number) {
  if (mole.dig === 'under') {
    const dx = player.x + player.vx * MOLE_WARN_SECONDS - mole.x
    const dz = player.z + player.vz * MOLE_WARN_SECONDS - mole.z
    steer(mole, dx, dz, 46 * pace, 5)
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

export const BLAST_REACH = 75
export const BLAST_SECONDS = 0.6
const THROWN_SECONDS = 0.9
/** These turn around the middle, so a shockwave cannot move them. */
const FIXED: ReadonlySet<EnemyKind> = new Set(['spinner', 'gate', 'sweeper'])

/** Clears everything nearby and throws enemies back. */
export function setOffBlast(world: EnemyWorld, x: number, z: number) {
  const near = (at: { x: number; z: number }) =>
    Math.hypot(at.x - x, at.z - z) < BLAST_REACH
  world.blast = { x, z, life: BLAST_SECONDS }
  world.hazards = world.hazards.filter((hazard) => !near(hazard))
  world.walls = world.walls.filter(
    (wall) => wall.life === Infinity || !near(wall),
  )
  for (const enemy of world.enemies) {
    if (FIXED.has(enemy.kind) || !near(enemy)) continue
    const away = Math.atan2(enemy.x - x, enemy.z - z)
    enemy.thrown = THROWN_SECONDS
    enemy.vx = Math.sin(away) * 80
    enemy.vz = Math.cos(away) * 80
  }
}

const fade = (spot: Spot | null) =>
  spot && (spot.life -= TICK) > 0 ? spot : null

export type EnemyEvent =
  'throw' | 'slam' | 'build' | 'burst' | 'splat' | 'charge' | 'zap'

export function stepEnemies(
  world: EnemyWorld,
  player: Body,
  yaw: number,
  random: Random,
): EnemyEvent[] {
  const events: EnemyEvent[] = []
  if (landInGoo(world, player)) events.push('splat')
  world.safe = Math.max(0, world.safe - TICK)
  world.decoy = fade(world.decoy)
  world.blast = fade(world.blast)
  if (world.freeze > 0) {
    world.freeze = Math.max(0, world.freeze - TICK)
    return events
  }
  const pace = paceFor(world.round)
  const prey: Body = world.decoy
    ? { ...player, ...world.decoy, y: 0, vx: 0, vz: 0 }
    : player

  for (const enemy of world.enemies) {
    if (enemy.thrown > 0) {
      enemy.thrown -= TICK
      enemy.x += enemy.vx * TICK
      enemy.z += enemy.vz * TICK
      if (enemy.thrown <= 0) enemy.vx = enemy.vz = 0
      continue
    }
    const dx = prey.x - enemy.x
    const dz = prey.z - enemy.z
    const distance = Math.hypot(dx, dz) || 1
    enemy.timer -= TICK

    switch (enemy.kind) {
      case 'hound':
        steer(enemy, dx, dz, 19 * pace, 1.8)
        break
      case 'sweeper': {
        const aside = turnBetween(Math.atan2(player.x, player.z), enemy.angle)
        if (Math.abs(aside) > 0.35) enemy.spin = aside > 0 ? -1 : 1
        enemy.angle += ((enemy.spin * 38 * pace) / enemy.track) * TICK
        enemy.x = Math.sin(enemy.angle) * enemy.track
        enemy.z = Math.cos(enemy.angle) * enemy.track
        break
      }
      case 'spinner':
        enemy.angle += enemy.spin * 1.15 * pace * TICK
        break
      case 'lobber': {
        enemy.angle = Math.atan2(dx, dz)
        if (enemy.timer > 0 || distance > 140) break
        enemy.timer = 2.6 / pace
        const speed = 32 * pace
        const lead = Math.min(1.6, distance / speed)
        const aimX = dx + prey.vx * lead * 0.8
        const aimZ = dz + prey.vz * lead * 0.8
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
        steer(enemy, dx, dz, 5 * pace, 1.2)
        if (enemy.timer > 0) break
        enemy.timer = 6.5 / pace
        addHazard(world, {
          kind: 'ring',
          x: enemy.x,
          z: enemy.z,
          vx: 0,
          vz: 0,
          radius: 1,
          height: 0.55,
          life: 2,
        })
        events.push('slam')
        break
      case 'minelayer': {
        crossPath(enemy, player)
        if (enemy.timer > 0) break
        enemy.timer = 2.6 / pace
        const mines = world.hazards.filter((entry) => entry.kind === 'mine')
        if (mines.length >= MAX_MINES) break
        addHazard(world, {
          kind: 'mine',
          x: enemy.x + (random() - 0.5) * 30,
          z: enemy.z + (random() - 0.5) * 30,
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
        } else steer(enemy, dx, dz, 42 * pace, 3)
        break
      case 'magnet':
        enemy.angle += TICK
        pullPlayer(enemy, player)
        break
      case 'mason':
        enemy.angle = Math.atan2(dx, dz)
        if (enemy.timer > 0) break
        enemy.timer = 3 / pace
        if (raiseWall(world, enemy, player)) events.push('build')
        break
      case 'gate':
        turnGate(world, enemy, enemy.spin * 0.5 * pace * TICK)
        break
      case 'mole':
        if (stepMole(enemy, prey, pace)) events.push('burst')
        break
      case 'ram':
        if (stepRam(enemy, prey, distance, pace)) events.push('charge')
        break
      case 'boulder':
        if (enemy.timer > 0) break
        if (enemy.vx === 0 && enemy.vz === 0) {
          const bearing = Math.atan2(prey.x, prey.z) + (random() - 0.5) * 0.5
          enemy.x = Math.sin(bearing) * 45
          enemy.z = Math.cos(bearing) * 45
          enemy.vx = Math.sin(bearing) * 34 * pace
          enemy.vz = Math.cos(bearing) * 34 * pace
          enemy.angle = bearing
        } else if (Math.hypot(enemy.x, enemy.z) > world.arena) {
          enemy.vx = enemy.vz = 0
        }
        break
      case 'ray':
        steer(enemy, dx, dz, 21 * pace, 1.4)
        enemy.y += Math.max(
          -9 * TICK,
          Math.min(9 * TICK, Math.max(RAY_LOWEST, prey.y + 0.9) - enemy.y),
        )
        break
      case 'storm':
        steer(enemy, dx, dz, 30 * pace, 1.5)
        if (enemy.timer > 0) break
        enemy.timer = 2.8 / pace
        addHazard(world, {
          kind: 'bolt',
          x: prey.x + prey.vx * BOLT_LIFE * 0.75,
          z: prey.z + prey.vz * BOLT_LIFE * 0.75,
          vx: 0,
          vz: 0,
          radius: ENEMIES.storm.radius,
          height: ENEMIES.storm.height,
          life: BOLT_LIFE,
        })
        break
      case 'fence':
        if (enemy.timer > 0) break
        enemy.dig =
          enemy.dig === 'under' ? 'warn' : enemy.dig === 'warn' ? 'up' : 'under'
        enemy.timer = { under: 1.2, warn: 0.5, up: 2 }[enemy.dig]
        break
      case 'swarm': {
        const around = enemy.id * 2.4 + enemy.timer * 0.8
        const spread = Math.min(9, distance * 0.3)
        steer(
          enemy,
          dx + Math.sin(around) * spread,
          dz + Math.cos(around) * spread,
          19 * pace,
          1.2 + (enemy.id % 4) * 0.25,
        )
        break
      }
      case 'slug': {
        crossPath(enemy, player)
        if (enemy.timer > 0) break
        enemy.timer = 2.8 / pace
        const puddles = world.hazards.filter((entry) => entry.kind === 'goo')
        if (puddles.length >= MAX_GOO) break
        addHazard(world, {
          kind: 'goo',
          x: enemy.x + (random() - 0.5) * 40,
          z: enemy.z + (random() - 0.5) * 40,
          vx: 0,
          vz: 0,
          radius: 4.5 + random() * 3,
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
    const before = hazard.life
    hazard.life -= TICK
    if (
      hazard.kind === 'bolt' &&
      before > BOLT_STRIKE &&
      hazard.life <= BOLT_STRIKE
    )
      events.push('zap')
    if (hazard.kind === 'ring') hazard.radius += 28 * TICK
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
    const { kind, x, z } = enemy
    const { radius, height } = ENEMIES[kind]
    if (kind === 'gate' || kind === 'storm') continue
    if ((kind === 'mole' || kind === 'fence') && enemy.dig !== 'up') continue
    if (kind === 'ray') {
      if (Math.abs(player.y + 0.9 - enemy.y) > height / 2 + 0.9) continue
    } else if (player.y >= height) continue
    const arm =
      kind === 'spinner' ? BEAM_LENGTH : kind === 'fence' ? FENCE_HALF : 0
    const distance = arm
      ? beamDistance(enemy, arm, player.x, player.z)
      : Math.hypot(player.x - x, player.z - z)
    if (distance < radius + PLAYER_RADIUS) return { kind, x, z }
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
    if (hazard.kind === 'bolt') {
      if (hazard.life <= BOLT_STRIKE && distance < hazard.radius)
        return { kind: 'storm', x: hazard.x, z: hazard.z }
      continue
    }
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
