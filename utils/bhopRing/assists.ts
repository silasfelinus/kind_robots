/**
 * The help a player can draft after every second round. Like enemies, each
 * pick stays for the rest of the run. Everything that helps is green.
 */
import type { EnemyWorld } from './enemies'
import { MOVE, TICK, speedOf, type Body } from './movement'
import type { Random } from './random'

export const ASSIST_KINDS = [
  'pads',
  'orbs',
  'strips',
  'flakes',
  'doors',
] as const
export type AssistKind = (typeof ASSIST_KINDS)[number]

export type AssistSpec = {
  kind: AssistKind
  name: string
  does: string
  tip: string
  glyph: string
  /** How many arrive with each pick. */
  pack: number
}

export const ASSIST_COLOR = '#00b84a'

/** Where each chain of orbs starts, as a share of the ring's radius. */
const ORB_CHAINS = [0.95, 0.62, 0.3] as const
const ORBS_PER_CHAIN = 8
const ORB_GAP = 16
/** The first orbs climb, so a plain hop reaches the lowest one. */
const ORB_CLIMB = [3, 8] as const
export const ORB_HEIGHT = 12
/** How far above or below an orb still counts. */
export const ORB_REACH = 4.5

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
    does: 'High chains to bounce along without landing.',
    tip: 'Hop into the low one, hold hop and steer to the next.',
    glyph: '🔮',
    pack: ORB_CHAINS.length * ORBS_PER_CHAIN,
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
  /** Height of an orb's centre. */
  y: number
  /** Seconds until it works again. */
  timer: number
  /** Where a door leads. A door without one is an exit. */
  exit?: { x: number; z: number }
}

export type AssistEvent = 'bounce' | 'orb' | 'boost' | 'freeze' | 'warp'

export const FREEZE_SECONDS = 3
const PAD_SPEED = 26
const STRIP_SPEED = 16
const STRIP_LIFT = 13
const REACH: Record<AssistKind, number> = {
  pads: 3.6,
  orbs: 5,
  strips: 4.4,
  flakes: 3.4,
  doors: 3.4,
}
const REST: Record<AssistKind, number> = {
  pads: 0.4,
  orbs: 2,
  strips: 1,
  flakes: 12,
  doors: 2,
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
  const addOrbs = () => {
    const length = (ORBS_PER_CHAIN - 1) * ORB_GAP
    ORB_CHAINS.forEach((share, chain) => {
      const start = Math.max(world.arena * share, length + 36)
      const spread = chain ? 20 + start * 0.25 : 14
      const middle = (random() - 0.5) * spread
      const phase = random() * Math.PI * 2
      for (let n = 0; n < ORBS_PER_CHAIN; n++) {
        const out = start - n * ORB_GAP
        const across = middle + Math.sin(phase + n * 0.7) * 7
        add(
          'orbs',
          {
            x: Math.sin(bearing) * out + Math.cos(bearing) * across,
            z: Math.cos(bearing) * out - Math.sin(bearing) * across,
          },
          undefined,
          ORB_CLIMB[n] ?? ORB_HEIGHT,
        )
      }
    })
  }
  for (const kind of assists) {
    if (kind === 'orbs') {
      addOrbs()
      continue
    }
    for (let n = 0; n < ASSISTS[kind].pack; n++) {
      if (kind === 'doors') {
        const exit = spot(0.3, 0.42)
        add(kind, spot(0.65, 0.85), exit)
        add(kind, exit)
      } else add(kind, spot(0.15, 0.9))
    }
  }
}

/** Enough to arc over the next orb: every bounce peaks at the same height. */
function orbLift(orb: number, y: number) {
  const next = Math.min(ORB_HEIGHT, orb + 5)
  return Math.sqrt(2 * MOVE.gravity * Math.max(2, next + 3.5 - y))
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
        player.vy = Math.max(player.vy, orbLift(helper.y, player.y))
        events.push('orb')
        break
      case 'strips': {
        if (player.y > 1.6) continue
        player.vx += Math.sin(helper.angle) * STRIP_SPEED
        player.vz += Math.cos(helper.angle) * STRIP_SPEED
        const over = MOVE.maxSpeed / speedOf(player)
        if (over < 1) {
          player.vx *= over
          player.vz *= over
        }
        player.vy = Math.max(player.vy, STRIP_LIFT)
        player.grounded = false
        events.push('boost')
        break
      }
      case 'flakes':
        if (player.y > 6) continue
        world.freeze = FREEZE_SECONDS
        events.push('freeze')
        break
      case 'doors':
        if (!helper.exit || player.y > 6) continue
        player.x = helper.exit.x
        player.z = helper.exit.z
        world.safe = 0.7
        events.push('warp')
        break
    }
    helper.timer = REST[helper.kind]
  }
  return events
}
