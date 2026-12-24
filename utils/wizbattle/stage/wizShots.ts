// How a shot looks, and what shots leave lying about. Nothing here knows a
// mutation by name: a shot shows what it is made of (`parts`), so that any mix
// of them looks like a mix of them, and whoever is about to be hit by one can
// tell what it will do. A few squares each, fewer when there are many.
import type { Vec3 } from '../rules/arena'
import { DT } from '../rules/match'
import type { Load, Puddle, Shot } from '../rules/match'
import type { Parts } from '../rules/parts'
import type { Rgb } from './wizArena'
import type { WizFx } from './wizFx'

export const LIME: Rgb = [0.72, 1, 0.16],
  PINK: Rgb = [1, 0.3, 0.66],
  EMBER: Rgb = [1, 0.5, 0.12],
  CYAN: Rgb = [0.35, 0.95, 1],
  GOLD: Rgb = [1, 0.82, 0.25],
  WHITE: Rgb = [1, 1, 1],
  RED: Rgb = [1, 0.22, 0.25],
  VIOLET: Rgb = [0.72, 0.42, 1],
  ICE: Rgb = [0.66, 0.93, 1],
  DARK: Rgb = [0.07, 0.03, 0.11]
export const BALLS: readonly Rgb[] = [
  [1, 0.31, 0.62],
  [1, 0.82, 0.22],
  [0.3, 0.9, 0.95],
  [0.62, 0.4, 1],
  [1, 0.48, 0.2],
  [0.68, 0.95, 0.2],
]
/** Every payload has a colour of its own, wherever it turns up. */
export const LOADS: Readonly<Record<keyof Load, Rgb>> = {
  fire: EMBER,
  chill: ICE,
  acid: [0.8, 1, 0.1],
  slime: [0.28, 0.82, 0.3],
  gas: [0.66, 0.78, 0.18],
}
const tonesOf = (parts: Parts): Rgb[] => {
  const tones: Rgb[] = []
  for (const id of ['fire', 'acid', 'chill', 'slime'] as const)
    if (parts[id]) tones.push(LOADS[id])
  if (parts.pull) tones.push(VIOLET)
  return tones
}

/** `k` is how far the picture is into this step, `own` the colour of whoever shot it, `mine` whether that is the one who looks. */
export function drawShot(
  fx: WizFx,
  s: Shot,
  k: number,
  tick: number,
  now: number,
  own: Rgb,
  mine: boolean,
  busy: boolean,
) {
  const { parts, mode } = s,
    back = mode === 'stuck' ? 0 : (1 - k) * DT,
    at: Vec3 = [
      s.at[0] - s.velocity[0] * back,
      s.at[1] - s.velocity[1] * back,
      s.at[2] - s.velocity[2] * back,
    ],
    speed = Math.hypot(...s.velocity) || 1,
    age = (tick - s.born) * DT
  const rubber = !!parts.bounceDamage || s.kind === 'bowl',
    loads = tonesOf(parts),
    hot = !!parts.fire,
    plain = rubber && s.kind !== 'rail' ? BALLS[s.id % BALLS.length]! : own
  const tone = loads[0] ?? plain,
    second = loads[1] ?? (loads.length ? plain : tone),
    size = Math.max(0.06, s.size * (s.size > 0.4 ? 0.53 : 0.62))
  if (s.kind === 'fly') {
    drawFly(fx, s, at, now, tone, mine)
    return
  }
  if (mode === 'stuck') {
    drawGum(fx, s, at, now, tick, tone, mine)
    return
  }
  if (mode === 'fly' || mode === 'back') {
    const long = Math.min(
        age * speed,
        s.kind === 'rail' ? 7 : 0.4 + speed * (hot ? 0.05 : 0.035),
      ),
      tail: Vec3 = [
        (-s.velocity[0] / speed) * long,
        (-s.velocity[1] / speed) * long,
        (-s.velocity[2] / speed) * long,
      ]
    if (long > 0.1 && !parts.bubble)
      fx.draw(
        'streak',
        [at[0] + tail[0], at[1] + tail[1], at[2] + tail[2]],
        size * (hot ? 1.25 : 0.95),
        second,
        s.kind === 'rail' ? 1.4 : 0.85,
        [-tail[0], -tail[1], -tail[2]],
      )
  }
  if (!busy || size > 0.2)
    fx.draw(
      'glow',
      at,
      Math.min(size * (hot ? 5.5 : 3.6), size + 0.8),
      tone,
      hot ? 0.8 : 0.45,
    )
  // A ball that has been round a few walls drags all of its colours after it.
  if (rubber && !busy && mode === 'fly')
    for (let i = 1; i <= Math.min(3, 1 + s.bounced); i++) {
      const k = Math.min(age, 0.028 * i)
      fx.draw(
        'ball',
        [
          at[0] - s.velocity[0] * k,
          at[1] - s.velocity[1] * k,
          at[2] - s.velocity[2] * k,
        ],
        size * (1 - 0.2 * i),
        hot ? EMBER : BALLS[(s.id + i) % BALLS.length]!,
        0.75 - 0.17 * i,
      )
    }
  if (parts.bubble) {
    // Mostly air: a skin, a shine that slides over it, and whatever is inside.
    const wide = size * (1 + 0.05 * Math.sin(now * 5 + s.id))
    fx.draw('ring', at, wide, tone, 0.9, null, false, 0, 0.55)
    fx.draw('glow', at, wide * 1.5, second, 0.35)
    fx.draw(
      'ball',
      [at[0] - wide * 0.3, at[1] + wide * 0.42, at[2]],
      wide * 0.16,
      WHITE,
      0.9,
    )
    if (loads.length)
      fx.draw(
        hot ? 'flame' : 'goo',
        at,
        wide * 0.45,
        tone,
        1,
        null,
        false,
        now * 2,
        0.1,
      )
  } else if (hot) {
    fx.draw(
      'flame',
      at,
      size * 2.3,
      tone,
      1,
      null,
      false,
      0,
      0.1,
      (s.id % 13) / 13,
    )
    if (!busy && Math.random() < 0.5)
      fx.puff(at, [0.4, 0.3, 0.42], size * 0.7, 0.35, [0, 0.6, 0])
  } else if (s.kind === 'boomer') {
    const t = now * 22
    for (const e of [-1, 0, 1])
      fx.draw(
        'goo',
        [at[0] + Math.cos(t) * e * 0.2, at[1], at[2] + Math.sin(t) * e * 0.2],
        0.13,
        tone,
      )
  } else if (s.kind === 'needle' || s.kind === 'rail')
    fx.draw('goo', at, size * 0.8, loads.length ? tone : WHITE)
  else
    fx.draw(
      rubber && !loads.length ? 'ball' : 'goo',
      at,
      size * (rubber && size < 0.25 ? 1.25 : 1),
      tone,
      1,
      null,
      false,
      now * 9 + s.id,
    )
  // Then whatever else is in it, a square or two each.
  if (parts.pull) {
    fx.draw('ball', at, size * 0.62, DARK)
    for (let i = 0; i < (busy ? 1 : 2); i++) {
      const t = (now * 2.2 + i / 2 + s.id * 0.13) % 1
      fx.draw(
        'ring',
        at,
        (1 - t) * (0.9 + 0.5 * parts.pull) + size,
        VIOLET,
        0.75 * t,
        null,
        false,
        now * 4,
        0.6,
      )
    }
  }
  if (parts.fuse && Math.sin(now * 40 + s.id) > 0)
    fx.draw(
      'star',
      [at[0], at[1] + size * 0.9, at[2]],
      0.1 + size * 0.35,
      GOLD,
      1,
      null,
      false,
      now * 12,
    )
  if (busy) return
  if (loads.length > 1)
    for (const [i, tint] of loads.entries()) {
      const t = now * 11 + (i * 6.283) / loads.length + s.id
      fx.draw(
        'goo',
        [
          at[0] + Math.sin(t) * size * 1.1,
          at[1] + Math.cos(t) * size * 0.8,
          at[2] + Math.cos(t) * size * 1.1,
        ],
        size * 0.34 + 0.02,
        tint,
      )
    }
  if (mode === 'hang') {
    const wake = 0.5 + 0.5 * Math.sin(now * 7 + s.id)
    fx.draw('ball', at, size * 0.8, WHITE)
    fx.draw(
      'ball',
      [at[0], at[1] - 0.02, at[2]],
      size * (0.3 + 0.16 * wake),
      DARK,
    )
    fx.draw('mark', at, size + 0.18, mine ? LIME : RED, 0.7)
  }
  if (parts.homing && s.kind !== 'needle')
    fx.draw(
      'ball',
      [
        at[0] + (s.velocity[0] / speed) * size * 0.8,
        at[1] + (s.velocity[1] / speed) * size * 0.8,
        at[2] + (s.velocity[2] / speed) * size * 0.8,
      ],
      size * 0.4,
      WHITE,
    )
  if (parts.knock)
    fx.draw(
      'ring',
      [
        at[0] + (s.velocity[0] / speed) * size,
        at[1] + (s.velocity[1] / speed) * size,
        at[2] + (s.velocity[2] / speed) * size,
      ],
      size * 1.35,
      RED,
      0.8,
      s.velocity,
      true,
      0,
      0.45,
    )
  if (parts.warp)
    fx.draw(
      'ring',
      at,
      size * (1.2 + 0.4 * Math.sin(now * 17 + s.id)),
      VIOLET,
      0.7,
      null,
      false,
      now * 6,
      0.5,
    )
}
/** Two wings, a body and bad intentions. */
function drawFly(
  fx: WizFx,
  s: Shot,
  at: Vec3,
  now: number,
  tone: Rgb,
  mine: boolean,
) {
  const flap = Math.sin(now * 55 + s.id),
    speed = Math.hypot(s.velocity[0], s.velocity[2]) || 1,
    x = s.velocity[2] / speed,
    z = -s.velocity[0] / speed,
    size = s.size * 0.5
  for (const side of [-1, 1])
    fx.draw(
      'goo',
      [
        at[0] + x * side * size * 1.1,
        at[1] + size * (0.7 + 0.5 * flap),
        at[2] + z * side * size * 1.1,
      ],
      size * 0.7,
      [0.85, 0.97, 1],
      0.8,
    )
  fx.draw('ball', at, size, s.parts.fire ? EMBER : tone)
  fx.draw(
    'ball',
    [at[0] - z * size * 0.8, at[1] + size * 0.15, at[2] + x * size * 0.8],
    size * 0.55,
    mine ? LIME : RED,
  )
  if (!mine) fx.draw('glow', at, size * 3, RED, 0.4)
}
/** Gum on a wall: it breathes, and has a light in it for whoever is not its owner. */
function drawGum(
  fx: WizFx,
  s: Shot,
  at: Vec3,
  now: number,
  tick: number,
  tone: Rgb,
  mine: boolean,
) {
  const size =
      Math.max(0.17, s.size * 0.55) * (1 + 0.08 * Math.sin(now * 4 + s.id)),
    l = Math.hypot(...s.velocity) || 1,
    out: Vec3 = [s.velocity[0] / l, s.velocity[1] / l, s.velocity[2] / l],
    soon = s.modeUntil - tick < 90,
    blink = Math.sin(now * (soon ? 30 : 6) + s.id) > 0.4
  fx.draw(
    'splat',
    [at[0] + out[0] * 0.02, at[1] + out[1] * 0.02, at[2] + out[2] * 0.02],
    size * 2.1,
    tone,
    1,
    out,
    true,
    s.id,
    0,
    (s.id % 17) / 17,
  )
  fx.draw(
    'goo',
    [
      at[0] + out[0] * size * 0.4,
      at[1] + out[1] * size * 0.4,
      at[2] + out[2] * size * 0.4,
    ],
    size,
    tone,
    1,
    null,
    false,
    s.id,
  )
  if (blink)
    fx.draw(
      'glow',
      [at[0] + out[0] * size, at[1] + out[1] * size, at[2] + out[2] * size],
      size * 2.6,
      mine ? LIME : RED,
      0.8,
    )
  if (mine)
    fx.draw(
      'mark',
      [at[0] + out[0] * 0.04, at[1] + out[1] * 0.04, at[2] + out[2] * 0.04],
      size * 1.7,
      LIME,
      0.8,
      out,
      true,
    )
}
/** What lies on a floor, and what hangs about over it. */
export function drawPuddle(
  fx: WizFx,
  p: Puddle,
  tick: number,
  now: number,
  plain: boolean,
) {
  const left = (p.until - tick) * DT,
    size = p.size * Math.min(1, left * 2),
    kinds = Object.keys(p.load) as (keyof Load)[],
    [x, y, z] = p.at
  if (p.tall) {
    // A cloud is what is in it, turning over: as many colours as there are things to be afraid of.
    const n = plain ? 4 : 7,
      thick = Math.min(1, left * 1.5)
    fx.draw(
      'glow',
      [x, y + p.tall * 0.5, z],
      size * 1.5,
      LOADS[kinds[0]!],
      0.35 * thick,
    )
    for (let i = 0; i < n; i++) {
      const t = i * 2.4 + now * (0.5 + 0.1 * (i % 3)),
        r = size * (0.25 + 0.55 * ((i * 0.37) % 1)),
        tint = LOADS[kinds[i % kinds.length]!]
      fx.draw(
        kinds[i % kinds.length] === 'fire' ? 'flame' : 'smoke',
        [
          x + Math.sin(t) * r,
          y + p.tall * (0.2 + 0.6 * ((i * 0.29 + 0.1 * Math.sin(now + i)) % 1)),
          z + Math.cos(t) * r,
        ],
        size * (0.42 + 0.08 * Math.sin(now * 2 + i)),
        [tint[0] * 0.8, tint[1] * 0.8, tint[2] * 0.8],
        0.75 * thick,
        null,
        false,
        i,
        0.25,
        (i * 0.21 + p.id * 0.13) % 1,
      )
    }
    return
  }
  const main = kinds.find((kind) => kind !== 'fire')
  if (main) {
    const tint = LOADS[main]
    fx.draw(
      'splat',
      [x, y + 0.025, z],
      size * 1.45,
      tint,
      1,
      [0, 1, 0],
      true,
      p.id,
      0,
      (p.id % 19) / 19,
    )
    for (let i = 0; i < 3; i++) {
      const t = (now * 0.8 + i / 3 + p.id * 0.17) % 1,
        a = i * 2.1 + p.id
      fx.draw(
        'ring',
        [x + Math.sin(a) * size * 0.5, y + 0.05, z + Math.cos(a) * size * 0.5],
        0.05 + 0.16 * t,
        WHITE,
        0.7 * (1 - t),
        [0, 1, 0],
        true,
        0,
        0.5,
      )
    }
    if (main === 'acid')
      fx.draw('glow', [x, y + 0.08, z], size * 1.4, tint, 0.5, [0, 1, 0], true)
  }
  if (!p.load.fire) return
  fx.draw('glow', [x, y + 0.05, z], size * 1.7, EMBER, 0.8, [0, 1, 0], true)
  for (let i = 0; i < (plain ? 4 : 6); i++) {
    const t = i * 2.4 + p.id,
      r = size * (0.15 + 0.13 * i),
      lick = 0.5 + 0.5 * Math.sin(now * 9 + i * 1.7 + p.id)
    fx.draw(
      'flame',
      [x + Math.sin(t) * r, y + 0.16 + lick * 0.12, z + Math.cos(t) * r],
      0.3 + lick * 0.13,
      EMBER,
      1,
      null,
      false,
      0,
      0.15,
      (i * 0.17 + p.id * 0.31) % 1,
    )
  }
}
