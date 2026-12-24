/**
 * The help a player can draft after every second round. Like enemies, each
 * pick stays for the rest of the run. Everything that helps is green.
 */
import { setOffBlast, type EnemyWorld } from './enemies'
import { TICK, speedOf, type Body } from './movement'
import type { Random } from './random'

export const ASSIST_KINDS = [
  'pads',
  'orbs',
  'strips',
  'flakes',
  'doors',
  'shields',
  'wings',
  'rings',
  'decoys',
  'bells',
] as const
export type AssistKind = (typeof ASSIST_KINDS)[number]

export type AssistSpec = {
  kind: AssistKind
  name: string
  does: string
  tip: string
  glyph: string
  /** How many arrive with each pick, on the first ring. Bigger rings add more. */
  pack: number
}

export const ASSIST_COLOR = '#00b84a'

const ORBS_PER_PICK = 80
/** Past this many the sky is full. */
export const MAX_ORBS = 240
/** The ring size that packs are counted for. */
const PACK_ARENA = 400
const ORB_SPACE = 13
const ORB_LOWEST = 3
const ORB_HIGHEST = 18
/** One orb in this many is low enough for a plain hop. */
const LOW_ORB_EVERY = 5
/** How far above or below an orb still counts. */
export const ORB_REACH = 5

export const ASSISTS: Record<AssistKind, AssistSpec> = {
  pads: {
    kind: 'pads',
    name: 'Jump Pads',
    does: 'Land on one to fly high into the air.',
    tip: 'High enough to clear any wall.',
    glyph: '🟢',
    pack: 16,
  },
  orbs: {
    kind: 'orbs',
    name: 'Jump Orbs',
    does: 'Orbs all over the sky. Bounce between them without landing.',
    tip: 'Hop into a low one, hold hop and steer to the next.',
    glyph: '🔮',
    pack: ORBS_PER_PICK,
  },
  strips: {
    kind: 'strips',
    name: 'Speed Strips',
    does: 'Shoves you up and toward the middle.',
    tip: 'Cross one early and keep the speed.',
    glyph: '⏩',
    pack: 12,
  },
  flakes: {
    kind: 'flakes',
    name: 'Freeze Flakes',
    does: 'Grab one to freeze every enemy for three seconds.',
    tip: 'They still hurt to touch while frozen.',
    glyph: '❄️',
    pack: 6,
  },
  doors: {
    kind: 'doors',
    name: 'Warp Doors',
    does: 'Go in the far door, come out near the middle.',
    tip: 'You keep all your speed.',
    glyph: '🚪',
    pack: 4,
  },
  shields: {
    kind: 'shields',
    name: 'Bubble Shields',
    does: 'Grab one and the next hit pops it instead of you.',
    tip: 'You can carry two at once.',
    glyph: '🫧',
    pack: 4,
  },
  wings: {
    kind: 'wings',
    name: 'Glide Wings',
    does: 'Fall slowly for eight seconds while you hold hop.',
    tip: 'Best right before a jump pad or an orb.',
    glyph: '🪽',
    pack: 8,
  },
  rings: {
    kind: 'rings',
    name: 'Speed Rings',
    does: 'Hoops in the air. Fly through one to go much faster.',
    tip: 'They push you whichever way you are already going.',
    glyph: '⭕',
    pack: 28,
  },
  decoys: {
    kind: 'decoys',
    name: 'Decoys',
    does: 'Touch one and enemies chase it instead of you.',
    tip: 'It lasts five seconds, so get far away from it.',
    glyph: '🎯',
    pack: 7,
  },
  bells: {
    kind: 'bells',
    name: 'Shock Bells',
    does: 'Ring one to throw enemies back and clear everything nearby.',
    tip: 'Lead a crowd to it, then ring it.',
    glyph: '🔔',
    pack: 7,
  },
}

export const isAssistKind = (value: unknown): value is AssistKind =>
  typeof value === 'string' &&
  (ASSIST_KINDS as readonly string[]).includes(value)

export type Helper = {
  id: number
  kind: AssistKind
  x: number
  z: number
  /** Facing the middle. */
  angle: number
  /** Height of the middle of an orb or a ring. */
  y: number
  /** Seconds until it works again. */
  timer: number
  /** Where a door leads. A door without one is an exit. */
  exit?: { x: number; z: number }
}

export type AssistEvent =
  | 'bounce'
  | 'orb'
  | 'boost'
  | 'freeze'
  | 'warp'
  | 'shield'
  | 'glide'
  | 'decoy'
  | 'blast'

export const FREEZE_SECONDS = 3
export const MAX_SHIELDS = 2
const GLIDE_SECONDS = 8
const DECOY_SECONDS = 5
const PAD_SPEED = 26
const RING_SPEED = 16
/** A ring also lifts a little, so it never ends a flight. */
const RING_LIFT = 8
const RING_HEIGHTS = [3, 12] as const
/** Pickups can be grabbed from this high. */
const GRAB_HEIGHT = 6
const ORB_LIFT = 21
const STRIP_SPEED = 16
const STRIP_LIFT = 13
const REACH: Record<AssistKind, number> = {
  pads: 3.6,
  orbs: 5.5,
  strips: 4.4,
  flakes: 3.4,
  doors: 3.4,
  shields: 3.6,
  wings: 3.6,
  rings: 4.5,
  decoys: 3.6,
  bells: 3.6,
}
const REST: Record<AssistKind, number> = {
  pads: 0.4,
  orbs: 2,
  strips: 1,
  flakes: 12,
  doors: 2,
  shields: Infinity,
  wings: 10,
  rings: 1,
  decoys: Infinity,
  bells: 12,
}

/** Lays the help out on the player's side of the ring. */
export function placeHelpers(
  world: EnemyWorld,
  assists: readonly AssistKind[],
  random: Random,
  bearing: number,
) {
  const spot = (near: number, far: number) => {
    const out = world.arena * (near + (far - near) * random())
    const across = (random() - 0.5) * (30 + out * 0.4)
    return {
      x: Math.sin(bearing) * out + Math.cos(bearing) * across,
      z: Math.cos(bearing) * out - Math.sin(bearing) * across,
    }
  }
  const add = (
    kind: AssistKind,
    at: { x: number; z: number },
    exit?: Helper['exit'],
    y = 0,
  ) =>
    world.helpers.push({
      id: world.nextId++,
      kind,
      ...at,
      angle: Math.atan2(-at.x, -at.z),
      y,
      timer: 0,
      exit,
    })
  /** Bigger rings get more help, so it is never further apart. */
  const packOf = (kind: AssistKind) =>
    Math.round((ASSISTS[kind].pack * world.arena) / PACK_ARENA)
  /** Scatters orbs through the sky, never two in the same place. */
  const addOrbs = () => {
    const orbs = () => world.helpers.filter((entry) => entry.kind === 'orbs')
    for (let n = 0; n < packOf('orbs') && orbs().length < MAX_ORBS; n++) {
      const free = (at: { x: number; z: number }) =>
        orbs().every(
          (orb) => Math.hypot(orb.x - at.x, orb.z - at.z) > ORB_SPACE,
        )
      let at = spot(0.1, 0.96)
      for (let tries = 0; tries < 8 && !free(at); tries++) at = spot(0.1, 0.96)
      const low = n % LOW_ORB_EVERY === 0
      const y = low
        ? ORB_LOWEST + random()
        : ORB_LOWEST + (ORB_HIGHEST - ORB_LOWEST) * random()
      add('orbs', at, undefined, y)
    }
  }
  for (const kind of assists) {
    if (kind === 'orbs') {
      addOrbs()
      continue
    }
    for (let n = 0; n < packOf(kind); n++) {
      if (kind === 'doors') {
        const exit = spot(0.3, 0.42)
        add(kind, spot(0.65, 0.85), exit)
        add(kind, exit)
      } else if (kind === 'rings') {
        const [low, high] = RING_HEIGHTS
        add(kind, spot(0.12, 0.92), undefined, low + (high - low) * random())
      } else add(kind, spot(0.15, 0.9))
    }
  }
}

export function stepHelpers(
  world: EnemyWorld,
  player: Body,
  jump: boolean,
): AssistEvent[] {
  const events: AssistEvent[] = []
  for (const helper of world.helpers) {
    helper.timer = Math.max(0, helper.timer - TICK)
    if (helper.timer > 0) continue
    const distance = Math.hypot(player.x - helper.x, player.z - helper.z)
    if (distance > REACH[helper.kind]) continue
    switch (helper.kind) {
      case 'pads':
        if (player.y > 0.35) continue
        player.vy = PAD_SPEED
        player.grounded = false
        events.push('bounce')
        break
      case 'orbs':
        if (player.grounded || !jump) continue
        if (Math.abs(player.y + 0.9 - helper.y) > ORB_REACH) continue
        player.vy = Math.max(player.vy, ORB_LIFT)
        events.push('orb')
        break
      case 'strips': {
        if (player.y > 1.6) continue
        player.vx += Math.sin(helper.angle) * STRIP_SPEED
        player.vz += Math.cos(helper.angle) * STRIP_SPEED
        player.vy = Math.max(player.vy, STRIP_LIFT)
        player.grounded = false
        events.push('boost')
        break
      }
      case 'flakes':
        if (player.y > GRAB_HEIGHT) continue
        world.freeze = FREEZE_SECONDS
        events.push('freeze')
        break
      case 'doors':
        if (!helper.exit || player.y > GRAB_HEIGHT) continue
        player.x = helper.exit.x
        player.z = helper.exit.z
        world.safe = 0.7
        events.push('warp')
        break
      case 'shields':
        if (player.y > GRAB_HEIGHT || world.shields >= MAX_SHIELDS) continue
        world.shields++
        events.push('shield')
        break
      case 'wings':
        if (player.y > GRAB_HEIGHT) continue
        world.glide = GLIDE_SECONDS
        events.push('glide')
        break
      case 'rings': {
        const speed = speedOf(player)
        if (Math.abs(player.y + 0.9 - helper.y) > 4 || speed < 1) continue
        const faster = (speed + RING_SPEED) / speed
        player.vx *= faster
        player.vz *= faster
        player.vy = Math.max(player.vy, RING_LIFT)
        player.grounded = false
        events.push('boost')
        break
      }
      case 'decoys':
        if (player.y > GRAB_HEIGHT) continue
        world.decoy = { x: helper.x, z: helper.z, life: DECOY_SECONDS }
        events.push('decoy')
        break
      case 'bells':
        if (player.y > GRAB_HEIGHT) continue
        setOffBlast(world, helper.x, helper.z)
        events.push('blast')
        break
    }
    helper.timer = REST[helper.kind]
  }
  return events
}

const GLIDE_FALL = 2.5

/** Holding hop with wings on makes a fall slow. */
export function glide(world: EnemyWorld, player: Body, jump: boolean) {
  world.glide = Math.max(0, world.glide - TICK)
  if (world.glide > 0 && jump && !player.grounded)
    player.vy = Math.max(player.vy, -GLIDE_FALL)
}
