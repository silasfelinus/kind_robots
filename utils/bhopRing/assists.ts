/**
 * The help a player can draft after every second round. Like enemies, each
 * pick stays for the rest of the run. Everything that helps is green.
 */
import { setOffBlast, spreadOut, type EnemyWorld } from './enemies'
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

const ORBS_PER_PICK = 300
/** Past this many the sky is full. */
export const MAX_ORBS = 480
/** The ring size that packs are counted for. */
const PACK_ARENA = 400
const ORB_SPACE = 13
const ORB_LOWEST = 9
const ORB_HIGHEST = 30
/** Low enough for a plain hop. */
const HOP_HEIGHT = 5.5
/** One orb or ring in this many is low enough for a plain hop. */
const LOW_EVERY = 3
/** How far above or below an orb still counts. */
export const ORB_REACH = 5

export const ASSISTS: Record<AssistKind, AssistSpec> = {
  pads: {
    kind: 'pads',
    name: 'Jump Pads',
    does: 'Land on one to fly high into the air.',
    tip: 'High enough to clear any wall.',
    glyph: '🟢',
    pack: 44,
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
    does: 'Cross one and go one and a half times as fast.',
    tip: 'Line up two or three. It multiplies every time.',
    glyph: '⏩',
    pack: 44,
  },
  flakes: {
    kind: 'flakes',
    name: 'Freeze Flakes',
    does: 'Grab one to freeze every enemy for three seconds.',
    tip: 'They still hurt to touch while frozen.',
    glyph: '❄️',
    pack: 14,
  },
  doors: {
    kind: 'doors',
    name: 'Warp Doors',
    does: 'Go in one and come out much closer to the middle.',
    tip: 'You keep all your speed.',
    glyph: '🚪',
    pack: 9,
  },
  shields: {
    kind: 'shields',
    name: 'Bubble Shields',
    does: 'Grab one and the next hit pops it instead of you.',
    tip: 'You can carry two at once.',
    glyph: '🫧',
    pack: 9,
  },
  wings: {
    kind: 'wings',
    name: 'Glide Wings',
    does: 'Fall slowly for eight seconds while you hold hop.',
    tip: 'Best right before a jump pad or an orb.',
    glyph: '🪽',
    pack: 18,
  },
  rings: {
    kind: 'rings',
    name: 'Speed Rings',
    does: 'Hoops in the sky. Each one makes you one and a half times as fast.',
    tip: 'They push you whichever way you are already going.',
    glyph: '⭕',
    pack: 80,
  },
  decoys: {
    kind: 'decoys',
    name: 'Decoys',
    does: 'Touch one and enemies chase it instead of you.',
    tip: 'It lasts five seconds, so get far away from it.',
    glyph: '🎯',
    pack: 15,
  },
  bells: {
    kind: 'bells',
    name: 'Shock Bells',
    does: 'Ring one to throw enemies back and clear everything nearby.',
    tip: 'Lead a crowd to it, then ring it.',
    glyph: '🔔',
    pack: 15,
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
const PAD_SPEED = 30
/** What a strip or a ring multiplies your speed by. */
export const SPEED_UP = 1.5
/** A ring also lifts a little, so it never ends a flight. */
const RING_LIFT = 15
const RING_HEIGHTS = [8, 24] as const
/** Pickups can be grabbed from this high. */
const GRAB_HEIGHT = 6
const ORB_LIFT = 29
/** A strip gives at least this much, so it also works from a stop. */
const STRIP_LEAST = 18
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

/** How far from the middle a door lets you out, as a share of the ring. */
const WARP_TO = 0.35
/** Doors stand further out than that, so going in one always helps. */
const DOORS_NEAREST = 0.45

/** Lays the help out over the whole ring. */
export function placeHelpers(
  world: EnemyWorld,
  assists: readonly AssistKind[],
  random: Random,
) {
  const spot = (share = random(), nearest = 0.08) => {
    const angle = (share + random() * 0.06) * Math.PI * 2
    const out = world.arena * spreadOut(nearest, 0.96, random)
    return { x: Math.sin(angle) * out, z: Math.cos(angle) * out }
  }
  const add = (kind: AssistKind, at: { x: number; z: number }, y = 0) =>
    world.helpers.push({
      id: world.nextId++,
      kind,
      ...at,
      angle: Math.atan2(-at.x, -at.z),
      y,
      timer: 0,
    })
  /** Bigger rings get more help, so it is never much further apart. */
  const packOf = (kind: AssistKind) =>
    Math.round(ASSISTS[kind].pack * (world.arena / PACK_ARENA) ** 1.5)
  const height = (n: number, [low, high]: readonly [number, number]) =>
    n % LOW_EVERY === 0 ? HOP_HEIGHT + random() : low + (high - low) * random()
  /** Scatters orbs through the sky, never two in the same place. */
  const addOrbs = () => {
    const orbs = world.helpers.filter((entry) => entry.kind === 'orbs')
    const free = (at: { x: number; z: number }) =>
      orbs.every((orb) => Math.hypot(orb.x - at.x, orb.z - at.z) > ORB_SPACE)
    for (let n = 0; n < packOf('orbs') && orbs.length < MAX_ORBS; n++) {
      let at = spot()
      for (let tries = 0; tries < 8 && !free(at); tries++) at = spot()
      add('orbs', at, height(n, [ORB_LOWEST, ORB_HIGHEST]))
      orbs.push(world.helpers.at(-1)!)
    }
  }
  for (const kind of assists) {
    if (kind === 'orbs') {
      addOrbs()
      continue
    }
    const pack = packOf(kind)
    const turned = random()
    for (let n = 0; n < pack; n++)
      add(
        kind,
        spot(turned + n / pack, kind === 'doors' ? DOORS_NEAREST : undefined),
        kind === 'rings' ? height(n, RING_HEIGHTS) : 0,
      )
  }
}

/** Puts the player nearer the middle and heading for it, at the same speed. */
function warp(world: EnemyWorld, player: Body) {
  const speed = speedOf(player) || 1
  const out = world.arena * WARP_TO
  player.x = (-player.vx / speed) * out
  player.z = (-player.vz / speed) * out
  world.safe = 1.2
}

function speedUp(player: Body) {
  player.vx *= SPEED_UP
  player.vz *= SPEED_UP
  player.grounded = false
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
        const speed = speedOf(player)
        if (speed < 1) {
          player.vx = Math.sin(helper.angle)
          player.vz = Math.cos(helper.angle)
        }
        const least = STRIP_LEAST / SPEED_UP / speedOf(player)
        if (least > 1) {
          player.vx *= least
          player.vz *= least
        }
        speedUp(player)
        player.vy = Math.max(player.vy, STRIP_LIFT)
        events.push('boost')
        break
      }
      case 'flakes':
        if (player.y > GRAB_HEIGHT) continue
        world.freeze = FREEZE_SECONDS
        events.push('freeze')
        break
      case 'doors':
        if (player.y > GRAB_HEIGHT) continue
        warp(world, player)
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
        if (Math.abs(player.y + 0.9 - helper.y) > 4) continue
        speedUp(player)
        player.vy = Math.max(player.vy, RING_LIFT)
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
