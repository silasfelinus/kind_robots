// Who fills the empty places. A bot has the same body, the same buttons and the
// same rules as anybody; all it gets is this step's Input. It only knows what it
// could have seen or heard: somebody has to be in front of it and in the open
// for a moment before it knows they are there, it forgets them a while after they
// are gone, and its hand shakes. How much of each is what difficulty is.
import type { Vec3 } from './arena'
import { CUBE } from './match'
import type { Fighter, Input, Match } from './match'
import { JET, LEAP, TONGUE } from './moves'
import { COMBOS, WEAPONS, mutationOf, partsOfCombo, ranksOf } from './mutations'
import type { WeaponId } from './mutations'
import { between, dice, roll, weighted } from './random'
import type { Dice } from './random'

export type Brain = {
  dice: Dice
  /** Who they are on to, since when they have had them in sight, when they last did, and where that was. */
  prey: number
  seenSince: number
  seenLast: number
  seenAt: Vec3
  goal: Vec3 | null
  goalUntil: number
  /** How far off their hand is just now, sideways and up, and when that changes. */
  offYaw: number
  offPitch: number
  offUntil: number
  strafe: number
  strafeUntil: number
  pickAt: number
  stuck: number
  was: Vec3
  weaponAt: number
  /** Until when they mean to stay in the air, or under the floor, and how long they mean to crouch. */
  flyUntil: number
  digUntil: number
  crouch: number
}
/** Seconds to notice, radians a second they can turn, how far their aim wanders, how long they remember, and how much of the time they hold the trigger. */
const SKILL = {
  easy: {
    notice: 0.62,
    turn: 3.4,
    shake: 0.13,
    lead: 0.2,
    remembers: 1.6,
    trigger: 0.5,
    dodge: 0.25,
    pace: 0.8,
  },
  normal: {
    notice: 0.49,
    turn: 5,
    shake: 0.087,
    lead: 0.5,
    remembers: 3,
    trigger: 0.63,
    dodge: 0.55,
    pace: 0.94,
  },
  hard: {
    notice: 0.2,
    turn: 9.5,
    shake: 0.034,
    lead: 0.92,
    remembers: 4.5,
    trigger: 0.9,
    dodge: 0.85,
    pace: 1,
  },
} as const
/** How far off each weapon is at its best. */
const RANGE: Readonly<Record<WeaponId, number>> = {
  gel: 11,
  scatter: 4.5,
  glob: 9,
  rail: 17,
  boomer: 9,
  needle: 8,
  bowl: 9,
  cart: 13,
}

export const newBrain = (seed: number, id: number): Brain => ({
  dice: dice(seed * 31 + id * 7919 + 17),
  prey: -1,
  seenSince: -1,
  seenLast: -9999,
  seenAt: [0, 0, 0],
  goal: null,
  goalUntil: 0,
  offYaw: 0,
  offPitch: 0,
  offUntil: 0,
  strafe: 1,
  strafeUntil: 0,
  pickAt: 0,
  stuck: 0,
  was: [0, 0, 0],
  weaponAt: 0,
  flyUntil: 0,
  digUntil: 0,
  crouch: 0,
})
const wrapped = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const toward = (from: number, to: number, most: number) => {
  const d = wrapped(to - from)
  return from + (Math.abs(d) <= most ? d : Math.sign(d) * most)
}

/** Likes what goes with what it has, and a surprise now and then. */
export function choose(
  taken: readonly string[],
  offer: readonly string[],
  d: Dice,
): number {
  const ranks = ranksOf(taken)
  const best = weighted(
    d,
    offer.map((id, i) => ({ id, i })),
    ({ id }) => {
      let worth = 1 + (ranks.get(id) ?? 0)
      for (const combo of COMBOS) {
        const needs = partsOfCombo(combo)
        if (needs.includes(id) && needs.some((n) => n !== id && ranks.has(n)))
          worth += 3
      }
      if (mutationOf(id).after) worth += 1
      return worth
    },
  )
  return best?.i ?? 0
}

export function think(match: Match, me: Fighter, brain: Brain): Input {
  const { state, arena } = match,
    { tick } = state,
    skill = SKILL[me.skill],
    d = brain.dice,
    HZ = 60
  const input: Input = {
    move: [0, 0],
    yaw: me.yaw,
    pitch: me.pitch,
    aim: me.aim,
    muzzle: [0, 1.35, 0],
    fire: false,
    jump: false,
    dash: false,
    deploy: false,
    tongue: false,
    weapon: null,
    pick: null,
    nudge: [0, 0],
  }
  if (!me.alive) {
    brain.prey = -1
    brain.goal = null
    if (me.offer.length) {
      if (brain.pickAt < me.fellAt)
        brain.pickAt = tick + Math.round(between(d, 0.7, 1.7) * HZ)
      if (tick >= brain.pickAt) input.pick = choose(me.taken, me.offer, d)
    }
    return input
  }
  const eyes: Vec3 = [me.at[0], me.at[1] + 1.6 * me.size, me.at[2]],
    build = match.build(me)
  // Look for somebody: six times a second is as often as anybody really does.
  // With goo in their eyes they see nobody new, lose whoever they had, and shoot at where that was.
  const blind = tick < me.blindUntil
  if (!blind && (tick + me.id * 3) % 10 === 0) {
    let best: Fighter | null = null,
      least = 34
    for (const o of state.fighters) {
      if (!o.alive || o === me || tick < o.safeUntil) continue
      const dx = o.at[0] - me.at[0],
        dz = o.at[2] - me.at[2],
        far = Math.hypot(dx, dz)
      // Of somebody under the floor there is a heap that moves, and only from close by.
      if (o.under) {
        if (
          far < 9 &&
          far < least &&
          skill.dodge > 0.4 &&
          arena.sees(eyes, [o.at[0], o.at[1] + 0.4, o.at[2]])
        ) {
          best = o
          least = far
        }
        continue
      }
      // In front of them, or close enough to hear, or the one who just hit them.
      const before = Math.cos(Math.atan2(dx, dz) - me.yaw) > 0.25,
        knows =
          before || far < 5 || (me.hurtBy === o.id && tick - me.hurtAt < 50)
      if (
        knows &&
        far < least + (o.id === brain.prey ? 5 : 0) &&
        arena.sees(eyes, [o.at[0], o.at[1] + 1.1 * o.size, o.at[2]])
      ) {
        best = o
        least = far - (o.id === brain.prey ? 5 : 0)
      }
    }
    if (best) {
      if (brain.prey !== best.id || tick - brain.seenLast > HZ)
        brain.seenSince = tick
      brain.prey = best.id
      brain.seenLast = tick
      brain.seenAt = [...best.at]
    } else if (tick - brain.seenLast > skill.remembers * HZ) brain.prey = -1
  }
  const prey = brain.prey >= 0 ? match.fighter(brain.prey) : undefined,
    inSight =
      !!prey?.alive &&
      (tick - brain.seenLast <= 10 || (blind && tick - brain.seenLast < 90))
  if (tick >= brain.offUntil) {
    // The longer they have somebody in sight, the steadier they get.
    const calm = Math.max(0.55, 1 - (tick - brain.seenSince) / (HZ * 5)),
      wander = blind ? 0.5 : skill.shake * calm
    brain.offYaw = between(d, -wander, wander)
    brain.offPitch = between(d, -wander, wander) * 0.6
    brain.offUntil = tick + Math.round(between(d, 0.15, 0.4) * HZ)
  }

  const weapon = WEAPONS[me.weapon]
  let aside = 0
  let wantYaw = me.yaw,
    wantPitch = 0,
    to: Vec3 | null = null
  if (prey?.alive && inSight) {
    const seen = blind ? brain.seenAt : prey.at,
      dx = seen[0] - me.at[0],
      dz = seen[2] - me.at[2],
      far = Math.hypot(dx, dz),
      soon = (far / (weapon.speed * build.speed)) * skill.lead
    const x = dx + prey.velocity[0] * soon,
      z = dz + prey.velocity[2] * soon,
      drop = (weapon.gravity * soon * soon) / 2
    const y =
      prey.at[1] +
      (prey.under ? 0.1 : (weapon.blast ? 0.6 : 1.05) * prey.size) -
      me.at[1] -
      1.35 * me.size +
      (me.weapon === 'bowl' ? 0 : drop)
    wantYaw = Math.atan2(x, z) + brain.offYaw
    wantPitch = Math.atan2(y, Math.hypot(x, z)) + brain.offPitch
    const best = build.flop ? Math.min(5, RANGE[me.weapon]) : RANGE[me.weapon],
      along = far > best + 2 ? 1 : far < best - 2.5 ? -0.8 : 0
    // Whoever is behind a cart is asked round to the other side of it: get in close, and go round the way it is not coming.
    const round =
      prey.cartYaw !== null && skill.dodge > 0.4
        ? wrapped(Math.atan2(-dx, -dz) - prey.cartYaw)
        : null
    if (tick >= brain.strafeUntil) {
      brain.strafe = roll(d) < 0.5 ? -1 : 1
      brain.strafeUntil = tick + Math.round(between(d, 0.35, 1.1) * HZ)
    }
    const fx = dx / (far || 1),
      fz = dz / (far || 1)
    input.move = [
      (fx * along + fz * brain.strafe * 0.85) * skill.pace,
      (fz * along - fx * brain.strafe * 0.85) * skill.pace,
    ]
    if (round !== null && far < 14) {
      const side =
          Math.abs(round) > 2.4 ? 0 : -Math.sign(round || brain.strafe),
        near = far > 4 ? 0.75 : far < 2.2 ? -0.4 : 0
      input.move = [
        (fx * near + fz * side) * skill.pace,
        (fz * near - fx * side) * skill.pace,
      ]
      if (roll(d) < skill.dodge * 0.02) input.dash = true
    }
    // With a cart of one's own there is no dancing about: face them, and keep coming.
    if (me.cartYaw !== null)
      input.move = [fx * along * skill.pace, fz * along * skill.pace]
    const points = me.cartYaw ?? me.yaw
    const ready = tick - brain.seenSince >= skill.notice * HZ,
      on =
        Math.abs(wrapped(wantYaw - points)) <
        (me.cartYaw !== null ? 0.3 : 0.14) + 0.5 / Math.max(2, far)
    input.fire =
      ready &&
      on &&
      (me.cartYaw !== null ||
        (Math.floor(tick / 18) * 7 + me.id * 3) % 10 < skill.trigger * 10)
    if (ready && far < 15) input.deploy = roll(d) < 0.02
    if (tick - me.hurtAt < 6 && roll(d) < skill.dodge * 0.12) input.dash = true
    if (roll(d) < skill.dodge * (build.flop && far < 6 ? 0.09 : 0.012))
      input.jump = true
    // Another weapon, if this is the wrong distance for the one in hand.
    // Somebody has got round the cart: leave it, and take whatever turns.
    const caught =
      me.cartYaw !== null &&
      far < 10 &&
      Math.abs(wrapped(wantYaw - me.cartYaw)) > 0.8
    if (build.weapons.length > 1 && (tick >= brain.weaponAt || caught)) {
      brain.weaponAt = tick + (me.weapon === 'cart' && !caught ? 1 : 2) * HZ
      const cart = build.weapons.includes('cart'),
        light = build.weapons.filter((w) => w !== 'cart')
      // The cart for whoever is far enough off to be in front of it for a while; for company, anything that turns.
      if (cart && !caught && far > (me.weapon === 'cart' ? 3 : 8.5))
        input.weapon = 'cart'
      else
        input.weapon = light.reduce(
          (a, b) =>
            Math.abs(RANGE[b] - far) < Math.abs(RANGE[a] - far) - 1 ? b : a,
          me.weapon === 'cart' ? light[0]! : me.weapon,
        )
    }
    if (far > best + 2) to = prey.at
  } else {
    // After the one they lost, to a jar when they are hurting, and otherwise wherever it might be happening.
    if (prey?.alive && brain.prey >= 0) to = brain.seenAt
    else {
      if (
        !brain.goal ||
        tick >= brain.goalUntil ||
        Math.hypot(...[0, 2].map((i) => arena.apart(me.at, brain.goal!)[i]!)) <
          2.5
      ) {
        const jar =
          me.health < build.health * 0.55
            ? arena.jars.find((_, i) => tick >= state.jars[i]!)
            : undefined
        // When few are left the lights are on them, for everybody to see: that is where to go looking.
        const lit = match.lit
          ? state.fighters.filter((o) => o.alive && o !== me)
          : []
        brain.goal =
          jar ??
          (lit.length
            ? [...lit[Math.floor(roll(d) * lit.length)]!.at]
            : somewhere(match, d))
        brain.goalUntil = tick + (lit.length ? 3 : 9) * HZ
      }
      to = brain.goal
    }
    // Nobody walks a cart round a maze for nothing.
    if (
      me.weapon === 'cart' &&
      tick >= brain.weaponAt &&
      tick - brain.seenLast > 2.5 * HZ
    ) {
      brain.weaponAt = tick
      input.weapon = build.weapons.find((w) => w !== 'cart') ?? null
    }
    // With nobody about: something on the way for whoever comes after them. A trap goes on the nearer wall as often as not.
    const next = roll(d) < 0.006 ? match.plants(me) : null
    if (next && tick >= next.at && (next.kind !== 'turret' || roll(d) < 0.3)) {
      input.deploy = true
      if (next.kind === 'trap' && roll(d) < 0.6) aside = roll(d) < 0.5 ? -1 : 1
    }
  }
  if (to) {
    const next = arena.toward(me.at, to)
    if (next) {
      const x = next[0] - me.at[0],
        z = next[2] - me.at[2],
        l = Math.hypot(x, z) || 1
      if (!inSight) {
        input.move = [(x / l) * skill.pace, (z / l) * skill.pace]
        wantYaw = Math.atan2(x, z)
      } else
        input.move = [
          (input.move[0] + x / l) / 1.6,
          (input.move[1] + z / l) / 1.6,
        ]
      if (next[1] > me.at[1] + 0.5 && l < 1.9) input.jump = tick % 24 < 3
    } else if (!inSight) brain.goal = null
  }
  // A cube that has got close is something to get away from, and to shoot at from where it cannot reach. The better they are, the sooner they see it.
  for (const c of state.cubes) {
    if (c.owner === me.id) continue
    const x = me.at[0] - c.at[0],
      z = me.at[2] - c.at[2],
      far = Math.hypot(x, z) || 1,
      safe = CUBE.blast + 0.6
    if (
      far > safe + 6 ||
      (me.id * 7 + c.id * 13) % 20 >= 20 * (0.35 + 0.6 * skill.dodge) ||
      !arena.sees(eyes, [c.at[0], c.at[1] + 0.6, c.at[2]])
    )
      continue
    if (far < safe) {
      input.move = [
        (input.move[0] * 0.4 + x / far) / 1.2,
        (input.move[1] * 0.4 + z / far) / 1.2,
      ]
      if (far < 2 && roll(d) < 0.05) input.dash = true
    } else if (!inSight) {
      wantYaw = Math.atan2(-x, -z) + brain.offYaw
      wantPitch = Math.atan2(c.at[1] + 0.5 - eyes[1], far)
      input.fire = Math.abs(wrapped(wantYaw - me.yaw)) < 0.12
      input.move = [0, 0]
    }
    break
  }
  getAbout(match, me, brain, input, inSight ? prey! : null, skill.dodge)
  // Somebody who has stood still against a wall for a while tries something else.
  if (tick % 30 === 0) {
    const moved = Math.hypot(me.at[0] - brain.was[0], me.at[2] - brain.was[2])
    brain.stuck =
      moved < 0.5 && Math.hypot(...input.move) > 0.3 ? brain.stuck + 1 : 0
    brain.was = [...me.at]
    if (brain.stuck >= 2) {
      brain.goal = null
      brain.strafe *= -1
      if (!inSight) brain.prey = -1
    }
  }
  if (brain.stuck >= 2) {
    input.jump = tick % 30 < 3
    input.move = [
      input.move[0] + between(d, -0.8, 0.8),
      input.move[1] + between(d, -0.8, 0.8),
    ]
  }
  input.yaw = toward(me.yaw, wantYaw, skill.turn / HZ)
  input.pitch = toward(
    me.pitch,
    Math.max(-1.3, Math.min(1.3, wantPitch)),
    skill.turn / HZ,
  )
  const flat = Math.cos(input.pitch)
  input.aim = [
    Math.sin(input.yaw) * flat,
    Math.sin(input.pitch),
    Math.cos(input.yaw) * flat,
  ]
  if (aside)
    input.aim = [Math.cos(input.yaw) * aside, 0, -Math.sin(input.yaw) * aside]
  const arm = 0.4 + 0.6 * me.size
  input.muzzle = [
    (Math.sin(input.yaw) * 0.45 + Math.cos(input.yaw) * 0.25) * arm,
    1.35 * me.size,
    (Math.cos(input.yaw) * 0.45 - Math.sin(input.yaw) * 0.25) * arm,
  ]
  return input
}
/** What legs cannot do: over the top of somebody, on their head, up from under them, or by the tongue. The better they are, the more of it. */
function getAbout(
  match: Match,
  me: Fighter,
  brain: Brain,
  input: Input,
  prey: Fighter | null,
  daring: number,
) {
  const build = match.build(me),
    { tick } = match.state,
    d = brain.dice,
    x = prey ? prey.at[0] - me.at[0] : 0,
    z = prey ? prey.at[2] - me.at[2] : 0,
    far = Math.hypot(x, z) || 1,
    low = me.health < build.health * 0.45 && tick - me.hurtAt < 40
  const after = (share: number) => {
    input.move = [(x / far) * share, (z / far) * share]
  }
  if (build.burrow) {
    if (
      !me.under &&
      tick >= me.diveAt &&
      me.grounded &&
      tick >= brain.digUntil &&
      roll(d) < daring * (low ? 0.05 : prey && far > 4 && far < 13 ? 0.008 : 0)
    )
      brain.digUntil = tick + 40 + Math.round(between(d, 60, 170))
    if (tick < brain.digUntil) {
      input.dash = true
      if (me.under && prey) {
        if (low) {
          after(-1)
        } else after(1)
        if (!low && far < 0.9) brain.digUntil = tick
      }
      if (me.under) {
        input.fire = false
        return
      }
    }
  }
  if (
    prey &&
    build.tongue &&
    tick >= me.tongueAt &&
    far > 4 &&
    far < TONGUE.reach - 1 &&
    input.fire &&
    roll(d) < 0.05 * daring
  )
    input.tongue = true
  // Into the air over whoever it is, and what comes out does the rest.
  if (build.jet) {
    if (
      tick >= brain.flyUntil &&
      me.grounded &&
      me.fuel > 40 &&
      prey &&
      far < 13 &&
      roll(d) < 0.012 * daring
    )
      brain.flyUntil = tick + Math.round(between(d, 45, 110))
    if (tick < brain.flyUntil) {
      input.jump =
        me.grounded && build.leap
          ? me.charge < LEAP.tap
          : me.grounded
            ? !me.held.jump || me.jumpFor < JET.after
            : true
      if (prey && me.at[1] > prey.at[1] + 1.2) after(far > 0.8 ? 1 : 0.2)
      return
    }
  }
  if (build.leap) {
    if (
      !brain.crouch &&
      me.grounded &&
      !me.charge &&
      prey &&
      far > 3 &&
      far < 14 &&
      roll(d) < 0.02 * daring
    )
      brain.crouch = Math.round(between(d, 16, LEAP.full + 4))
    if (brain.crouch) {
      input.jump = me.grounded && me.charge < brain.crouch
      if (!input.jump || !me.grounded) {
        brain.crouch = 0
        if (prey) after(1)
      }
    } else if (me.leap >= 0 && prey && !me.grounded) {
      after(1)
      input.jump = false
    }
  }
}
/** Any square with a floor, the middle of the maze rather than its corners. */
function somewhere({ arena }: Match, d: Dice): Vec3 {
  for (let i = 0; i < 30; i++) {
    const c = Math.floor(((roll(d) + roll(d)) / 2) * arena.columns),
      r = Math.floor(((roll(d) + roll(d)) / 2) * arena.rows)
    if (arena.height(c, r) < 1.5 && !arena.isDrain(c, r))
      return arena.middle(c, r)
  }
  return arena.spawns[0]!
}
