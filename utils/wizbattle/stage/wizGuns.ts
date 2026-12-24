// What stacks up on a gun and breaks out of a body. A mutation only names what it
// bolts on and in which colour (`looks` in mutations.ts); how each of those is
// built stands here, once. Pieces are given the next free place in the order
// they were taken, so that what somebody has already grown stays where it was,
// and after a few the gun begins to grow plumbing of its own to hold it all.
import type { Vec3 } from '../rules/arena'
import { MUTATIONS, mutationOf } from '../rules/mutations'
import type { BodyLook, GunLook } from '../rules/mutations'
import { rgb } from './wizArena'
import type { Rgb } from './wizArena'
import type { Limb, Sculptor } from './wizBodies'

const INKY = rgb('#2c2140'),
  WHITE = rgb('#fbf6e8'),
  STEEL = rgb('#8d88a6'),
  GOLD = rgb('#ffcf3a')
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
]
/** So much glow means an eye: the white of one that blinks now and then, each in its own time, and the black of it (wizShaders.ts). */
const LID = (seed: number) => 2 + ((seed * 0.37) % 0.9),
  PUPIL = (seed: number) => 3 + ((seed * 0.37) % 0.9)
export function eye(
  s: Sculptor,
  at: Vec3,
  r: number,
  look: Vec3,
  limb: Limb,
  seed: number,
) {
  s.ball(at, r, WHITE, limb, LID(seed), 8)
  s.ball(
    [
      at[0] + look[0] * r * 0.72,
      at[1] + look[1] * r * 0.72,
      at[2] + look[2] * r * 0.72,
    ],
    [r * 0.5, r * 0.5, r * 0.5],
    INKY,
    limb,
    PUPIL(seed),
    6,
  )
}

/** A place on a gun: a point on its skin, which way is out, and how big whatever sits there may be. */
type Spot = { at: Vec3; out: [number, number]; k: number; n: number }
const GUN: Readonly<
  Record<
    GunLook,
    (s: Sculptor, spot: Spot, tone: Rgb, skin: Rgb, limb: Limb) => void
  >
> = {
  ball: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) =>
    s.ball([x + a * 0.02, y + b * 0.02, z], 0.062 * k, tone, limb, 0.35, 8),
  barrel: (s, { at: [x, y, z], out: [a, b], k, n }, tone, skin, limb) => {
    const long = 0.3 + 0.05 * (n % 3),
      dark = mix(skin, INKY, 0.5),
      px = x + a * 0.03,
      py = y + b * 0.03
    s.tube(
      [px * 0.7, py * 0.7, z - 0.04],
      [px * 1.1, py * 1.1, z + long],
      0.045 * k,
      0.036 * k,
      dark,
      limb,
    )
    s.tube(
      [px * 1.1, py * 1.1, z + long - 0.03],
      [px * 1.12, py * 1.12, z + long + 0.03],
      0.04 * k,
      0.056 * k,
      STEEL,
      limb,
    )
    s.ball(
      [px * 1.12, py * 1.12, z + long + 0.025],
      [0.04 * k, 0.04 * k, 0.02],
      tone,
      limb,
      0.95,
      6,
    )
  },
  coil: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) => {
    const tip: Vec3 = [x + a * 0.17 * k, y + b * 0.17 * k, z + 0.06]
    s.tube([x, y, z], tip, 0.018, 0.014, STEEL, limb, 0, STEEL, 5)
    for (let i = 1; i < 4; i++)
      s.ball(
        [x + a * 0.045 * i * k, y + b * 0.045 * i * k, z + 0.016 * i],
        [
          0.03 + (a * a < 0.5 ? 0.025 : 0),
          0.03 + (b * b < 0.5 ? 0.025 : 0),
          0.05,
        ],
        tone,
        limb,
        0.85,
        6,
      )
    s.ball(tip, 0.034 * k, WHITE, limb, 0.9, 6)
  },
  eye: (s, { at: [x, y, z], out: [a, b], k, n }, tone, skin, limb) => {
    const e: Vec3 = [x + a * 0.075, y + b * 0.075, z + 0.03]
    s.tube(
      [x * 0.8, y * 0.8, z],
      e,
      0.03,
      0.04 * k,
      mix(skin, tone, 0.35),
      limb,
    )
    eye(s, e, 0.062 * k, [a * 0.35, b * 0.35, 0.87], limb, n + 1)
  },
  antenna: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) => {
    const t: Vec3 = [x + a * 0.2, y + b * 0.2, z - 0.09]
    s.tube([x, y, z], t, 0.013, 0.007, STEEL, limb, 0, STEEL, 5)
    s.ball(t, 0.036 * k, tone, limb, 1, 6)
  },
  chamber: (s, { at: [x, y, z], out: [a, b], k }, tone, skin, limb) => {
    const px = x + a * 0.04,
      py = y + b * 0.04,
      r = 0.055 * k
    s.tube(
      [px, py, z - 0.13],
      [px, py, z + 0.1],
      r,
      r,
      tone,
      limb,
      0.75,
      mix(tone, WHITE, 0.4),
      8,
    )
    for (const dz of [-0.14, 0.1])
      s.ball(
        [px, py, z + dz],
        [r * 1.25, r * 1.25, 0.024],
        mix(skin, STEEL, 0.75),
        limb,
        0,
        8,
      )
  },
  bulb: (s, { at: [x, y, z], out: [a, b], k }, tone, skin, limb) => {
    s.ball(
      [x + a * 0.035, y + b * 0.035, z],
      [0.09 * k, 0.09 * k, 0.11 * k],
      mix(skin, tone, 0.3),
      limb,
      0.05,
      9,
    )
    s.ball(
      [x + a * 0.1 * k, y + b * 0.1 * k, z + 0.03],
      0.042 * k,
      tone,
      limb,
      0.9,
      7,
    )
  },
  crystal: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) => {
    for (const [d, e, l] of [
      [0, 0, 0.15],
      [0.05, 0.05, 0.1],
      [-0.05, 0.04, 0.11],
    ] as const)
      s.tube(
        [x - b * d, y + a * d, z + e],
        [
          x + a * l * k - b * d * 2,
          y + b * l * k + a * d * 2,
          z + e * 2 + 0.03,
        ],
        0.034 * k,
        0.003,
        tone,
        limb,
        0.7,
        WHITE,
        5,
      )
  },
  fringe: (s, { at: [x, y, z], k, n }, tone, _, limb) => {
    const tones = [tone, GOLD, rgb('#48ecf2'), rgb('#c4ff2e')]
    for (let i = 0; i < 7; i++) {
      const t = i * 0.9 + n,
        r = Math.hypot(x, y),
        c = tones[i % 4]!
      s.tube(
        [Math.cos(t) * r, Math.sin(t) * r, z],
        [Math.cos(t) * r * 1.75, Math.sin(t) * r * 1.75, z - 0.09],
        0.032 * k,
        0,
        c,
        limb,
        0.4,
        c,
        5,
      )
    }
  },
  dropper: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) => {
    const px = x + a * 0.03,
      py = y + b * 0.03
    s.tube(
      [px, py, z - 0.06],
      [px, py, z + 0.12],
      0.04 * k,
      0.04 * k,
      tone,
      limb,
      0.6,
    )
    s.ball([px, py, z - 0.08], 0.044 * k, mix(tone, INKY, 0.3), limb, 0, 7)
    s.tube(
      [px, py, z + 0.12],
      [px, py, z + 0.24],
      0.02,
      0.003,
      WHITE,
      limb,
      0.2,
      tone,
      5,
    )
  },
  drain: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) => {
    s.ball(
      [x + a * 0.02, y + b * 0.02, z],
      [0.03 + Math.abs(b) * 0.05, 0.03 + Math.abs(a) * 0.05, 0.08 * k],
      STEEL,
      limb,
      0,
      9,
    )
    s.ball(
      [x + a * 0.04, y + b * 0.04, z],
      [0.02 + Math.abs(b) * 0.035, 0.02 + Math.abs(a) * 0.035, 0.055 * k],
      tone,
      limb,
      1,
      8,
    )
  },
  claw: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) => {
    const m: Vec3 = [x + a * 0.13 * k, y + b * 0.13 * k, z + 0.1]
    s.tube([x, y, z - 0.02], m, 0.042 * k, 0.034 * k, tone, limb)
    s.ball(m, 0.036 * k, tone, limb, 0, 6)
    s.tube(
      m,
      [x + a * 0.05, y + b * 0.05, z + 0.27 * k],
      0.034 * k,
      0.003,
      tone,
      limb,
      0,
      WHITE,
      6,
    )
  },
  propeller: (s, { at: [x, y, z], out: [a, b], k, n }, tone, _, limb) => {
    const hub: Vec3 = [x + a * 0.09, y + b * 0.09, z]
    s.tube([x, y, z], hub, 0.018, 0.018, STEEL, limb, 0, STEEL, 5)
    for (let i = 0; i < 3; i++) {
      const t = i * 2.094 + n,
        u = Math.cos(t) * 0.075 * k,
        w = Math.sin(t) * 0.075 * k
      s.ball(
        [hub[0] - b * u, hub[1] + a * u, z + w],
        [
          0.014 + Math.abs(b * Math.cos(t)) * 0.05,
          0.014 + Math.abs(a * Math.cos(t)) * 0.05,
          0.02 + Math.abs(Math.sin(t)) * 0.05,
        ],
        tone,
        limb,
        0.3,
        6,
      )
    }
    s.ball(hub, 0.028, GOLD, limb, 0.4, 6)
  },
  vent: (s, { at: [x, y, z], out: [a, b], k }, tone, skin, limb) => {
    for (let i = 0; i < 2; i++) {
      const dz = z - i * 0.085,
        p: Vec3 = [x + a * 0.09 * k, y + b * 0.09 * k, dz - 0.03]
      s.tube([x, y, dz], p, 0.032 * k, 0.042 * k, mix(skin, INKY, 0.65), limb)
      s.tube(
        p,
        [p[0] + a * 0.07, p[1] + b * 0.07, dz - 0.1],
        0.034 * k,
        0,
        tone,
        limb,
        1,
        GOLD,
        5,
      )
    }
  },
  horn: (s, { at: [x, y, z], out: [a, b], k }, tone, skin, limb) => {
    const px = x + a * 0.05,
      py = y + b * 0.05
    s.tube(
      [px, py, z - 0.12],
      [px, py, z + 0.08],
      0.018,
      0.03,
      mix(tone, INKY, 0.3),
      limb,
    )
    s.tube(
      [px, py, z + 0.08],
      [px + a * 0.02, py + b * 0.02, z + 0.24],
      0.03,
      0.095 * k,
      tone,
      limb,
      0.1,
    )
    s.ball(
      [px + a * 0.02, py + b * 0.02, z + 0.235],
      [0.08 * k, 0.08 * k, 0.012],
      INKY,
      limb,
      0,
      8,
    )
  },
  teeth: (s, { at: [x, y, z], out: [a, b], k, n }, tone, skin, limb) => {
    s.ball(
      [x + a * 0.03, y + b * 0.03, z + 0.05],
      [0.075 * k, 0.075 * k, 0.09 * k],
      mix(skin, rgb('#e8283c'), 0.5),
      limb,
      0,
      8,
    )
    for (let i = 0; i < 5; i++) {
      const t = i * 1.257 + n,
        u = Math.cos(t) * 0.05 * k,
        w = Math.sin(t) * 0.05 * k
      s.tube(
        [x + a * 0.03 + u, y + b * 0.03 + w, z + 0.11],
        [x + a * 0.03 + u * 0.5, y + b * 0.03 + w * 0.5, z + 0.2],
        0.02,
        0.002,
        tone,
        limb,
        0.1,
        WHITE,
        5,
      )
    }
  },
  spring: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) => {
    let p: Vec3 = [x, y, z]
    for (let i = 1; i < 7; i++) {
      const side = i % 2 ? 0.045 : -0.045,
        q: Vec3 = [
          x + a * 0.03 * i - b * side,
          y + b * 0.03 * i + a * side,
          z + 0.022 * i,
        ]
      s.tube(p, q, 0.015 * k, 0.015 * k, tone, limb, 0.1, tone, 5)
      p = q
    }
    s.ball(p, 0.042 * k, tone, limb, 0.35, 7)
  },
  dish: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) => {
    const c: Vec3 = [x + a * 0.13, y + b * 0.13, z + 0.02]
    s.tube([x, y, z - 0.03], c, 0.016, 0.016, STEEL, limb, 0, STEEL, 5)
    s.tube(
      [c[0], c[1], z],
      [c[0], c[1], z + 0.06],
      0.02,
      0.1 * k,
      STEEL,
      limb,
      0,
      WHITE,
      9,
    )
    s.ball([c[0], c[1], z + 0.1], 0.026 * k, tone, limb, 1, 6)
  },
  hive: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) => {
    for (const [d, e, r] of [
      [0.04, 0, 0.075],
      [0.09, 0.05, 0.055],
      [0.08, -0.06, 0.05],
    ] as const) {
      s.ball(
        [x + a * d, y + b * d, z + e],
        r * k,
        mix(tone, INKY, 0.18),
        limb,
        0.05,
        8,
      )
      s.ball(
        [x + a * (d + r * 0.75 * k), y + b * (d + r * 0.75 * k), z + e + 0.02],
        r * 0.4 * k,
        INKY,
        limb,
        0,
        6,
      )
    }
  },
  boot: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) => {
    const f: Vec3 = [x + a * 0.13, y + b * 0.13, z + 0.12]
    s.tube([x, y, z + 0.02], f, 0.045 * k, 0.05 * k, tone, limb)
    s.ball(
      [f[0], f[1], f[2] + 0.06],
      [0.055 * k, 0.05 * k, 0.1 * k],
      tone,
      limb,
      0,
      8,
    )
    s.ball(
      [f[0] + a * 0.045, f[1] + b * 0.045, f[2] + 0.055],
      [0.05 * k, 0.03 * k, 0.11 * k],
      INKY,
      limb,
      0,
      7,
    )
  },
  gum: (s, { at: [x, y, z], out: [a, b], k }, tone, _, limb) => {
    s.ball(
      [x + a * 0.02, y + b * 0.02, z],
      [0.085 * k, 0.07 * k, 0.12 * k],
      tone,
      limb,
      0.25,
      9,
    )
    for (const [d, l] of [
      [-0.05, 0.13],
      [0.02, 0.2],
      [0.07, 0.1],
    ] as const) {
      s.tube(
        [x + a * 0.02, y - 0.02, z + d],
        [x + a * 0.03, y - l, z + d],
        0.026 * k,
        0.009,
        tone,
        limb,
        0.25,
        tone,
        5,
      )
      s.ball([x + a * 0.03, y - l, z + d], 0.02 * k, tone, limb, 0.3, 5)
    }
  },
  orbit: (s, { at: [x, y, z], k, n }, tone, _, limb) => {
    const r = Math.hypot(x, y) + 0.09
    for (let i = 0; i < 6; i++) {
      const t = i * 1.047 + n,
        u = t + 1.047
      s.tube(
        [Math.cos(t) * r, Math.sin(t) * r, z],
        [Math.cos(u) * r, Math.sin(u) * r, z],
        0.01,
        0.01,
        STEEL,
        limb,
        0,
        STEEL,
        5,
      )
      if (i % 2)
        s.ball(
          [Math.cos(t) * r, Math.sin(t) * r, z],
          0.036 * k,
          tone,
          limb,
          0.7,
          6,
        )
    }
  },
}
/** The most pieces on one gun: past it there would be no gun left to see. */
export const MOST_ON_A_GUN = 24
/** Everything that somebody has grown, on the gun they hold; `most` of it on a spare one. */
export function dress(
  s: Sculptor,
  taken: readonly string[],
  fat: number,
  skin: Rgb,
  limb: Limb,
  most = MOST_ON_A_GUN,
): number {
  let n = 0
  for (const id of taken)
    for (const [look, tone] of mutationOf(id).looks?.gun ?? []) {
      if (n >= most) return n
      // Round and round it, back to front, a little further out every time round.
      const turn = 0.9 + n * 2.4,
        ring = Math.floor(n / 8),
        r = (0.115 + 0.03 * ring) * fat,
        z = -0.12 + ((n * 5) % 8) * 0.052 + ring * 0.02,
        out: [number, number] = [Math.cos(turn), Math.sin(turn)]
      GUN[look](
        s,
        {
          at: [out[0] * r, out[1] * r, z],
          out,
          k: Math.min(1.35, 0.95 + 0.12 * ring) * Math.sqrt(fat),
          n,
        },
        rgb(tone),
        skin,
        limb,
      )
      n++
    }
  // It has to be held together somehow: hoses first, then a box of lights that nobody asked for, then a chimney.
  if (n >= 4)
    for (let i = 0; i < Math.min(4, n >> 2); i++) {
      let p: Vec3 | null = null
      for (let j = 0; j <= 5; j++) {
        const t = i * 1.7 + j * 0.55,
          r = (0.13 + 0.07 * Math.sin((j / 5) * Math.PI)) * fat,
          q: Vec3 = [Math.cos(t) * r, Math.sin(t) * r, -0.17 + j * 0.09]
        if (p)
          s.tube(
            p,
            q,
            0.017,
            0.017,
            i % 2 ? rgb('#ff4fa3') : INKY,
            limb,
            0,
            i % 2 ? rgb('#ff4fa3') : INKY,
            5,
          )
        p = q
      }
    }
  if (n >= 7) {
    s.block([0, 0.19 * fat, -0.03], [0.075, 0.05, 0.12], STEEL, limb, 0, 8)
    for (let i = 0; i < 4; i++)
      s.ball(
        [-0.045 + i * 0.03, 0.225 * fat, -0.13],
        0.014,
        [rgb('#e8283c'), GOLD, rgb('#c4ff2e'), rgb('#48ecf2')][i]!,
        limb,
        1,
        5,
      )
  }
  if (n >= 11)
    for (const x of [-0.05, 0.05]) {
      s.tube(
        [x, 0.2 * fat, -0.06],
        [x * 1.4, 0.4 * fat, -0.12],
        0.03,
        0.038,
        INKY,
        limb,
      )
      s.ball(
        [x * 1.4, 0.4 * fat, -0.12],
        [0.036, 0.014, 0.036],
        rgb('#ff8a1f'),
        limb,
        1,
        6,
      )
    }
  return n
}

/** What breaks out of a body that has no shape of its own in wizBodies.ts, in the order it was taken. */
const BODY: Readonly<
  Record<
    BodyLook,
    (
      s: Sculptor,
      n: number,
      rank: number,
      tone: Rgb,
      skin: Rgb,
      limbs: { trunk: Limb; loose: Limb; arm: Limb; head: Limb },
    ) => void
  >
> = {
  spikes: (s, n, rank, tone, _, { trunk }) => {
    for (let i = 0; i < 4 + rank * 2; i++) {
      const t = 2.1 + i * 0.36,
        y = 1.34 - (i % 4) * 0.13 - n * 0.02
      s.tube(
        [Math.sin(t) * 0.27, y, Math.cos(t) * 0.2],
        [Math.sin(t) * 0.44, y + 0.05, Math.cos(t) * 0.36],
        0.042,
        0.002,
        tone,
        trunk,
        0.1,
        WHITE,
        5,
      )
    }
  },
  eyes: (s, n, rank, tone, skin, { head, trunk }) => {
    for (let i = 0; i < rank * 2; i++) {
      const side = i % 2 ? 1 : -1,
        y = 1.72 + 0.07 * (i >> 1)
      s.tube(
        [side * (0.08 + 0.05 * (i >> 1)), 1.6, 0.02],
        [side * (0.15 + 0.07 * (i >> 1)), y + 0.12, 0.04],
        0.03,
        0.034,
        mix(skin, tone, 0.3),
        head,
      )
      eye(
        s,
        [side * (0.15 + 0.07 * (i >> 1)), y + 0.14, 0.06],
        0.062,
        [side * 0.2, 0.1, 0.95],
        head,
        n * 3 + i,
      )
    }
    eye(s, [0.12, 1.13, 0.235], 0.05, [0.2, 0, 0.95], trunk, n + 7)
  },
  warts: (s, n, rank, tone, _, { trunk, arm }) => {
    for (let i = 0; i < 3 + rank * 3; i++) {
      const t = n + i * 2.4,
        y = 0.92 + ((i * 0.137) % 0.42)
      s.ball(
        [Math.sin(t) * 0.3, y, Math.cos(t) * 0.24],
        0.04 + (i % 3) * 0.014,
        tone,
        i % 4 === 3 ? arm : trunk,
        0.4,
        6,
      )
    }
  },
  fins: (s, n, rank, tone, _, { loose }) => {
    for (const side of [-1, 1])
      for (let i = 0; i < 1 + rank; i++)
        s.tube(
          [side * 0.16, 1.28 - i * 0.13 - n * 0.01, -0.17],
          [side * (0.5 + 0.06 * rank), 1.48 - i * 0.2, -0.36],
          0.075,
          0.004,
          tone,
          loose,
          0.25,
          WHITE,
          5,
        )
  },
  hive: (s, n, rank, tone, _, { loose }) => {
    for (let i = 0; i < 2 + rank; i++) {
      const x = -0.26 + (i % 2) * 0.1,
        y = 1.44 + i * 0.075
      s.ball(
        [x, y, -0.08],
        0.12 - i * 0.012,
        mix(tone, INKY, 0.12),
        loose,
        0.05,
        8,
      )
      s.ball([x, y, 0.03 - i * 0.012], 0.034, INKY, loose, 0, 6)
    }
  },
  chimney: (s, n, rank, tone, skin, { loose }) => {
    for (let i = 0; i < rank; i++) {
      s.tube(
        [0.1 - i * 0.1, 1.3, -0.2],
        [0.12 - i * 0.12, 1.66, -0.3],
        0.05,
        0.065,
        mix(skin, INKY, 0.5),
        loose,
      )
      s.ball(
        [0.12 - i * 0.12, 1.66, -0.3],
        [0.058, 0.02, 0.058],
        tone,
        loose,
        1,
        7,
      )
    }
  },
  mouth: (s, _, rank, tone, __, { loose }) => {
    s.ball(
      [0, 1, 0.245],
      [0.15 + 0.03 * rank, 0.07 + 0.015 * rank, 0.05],
      INKY,
      loose,
      0,
      10,
    )
    for (let i = 0; i < 6; i++) {
      const x = -0.12 + i * 0.048
      s.tube(
        [x, i % 2 ? 1.06 : 0.94, 0.27],
        [x, i % 2 ? 0.99 : 1.01, 0.3],
        0.02,
        0.003,
        WHITE,
        loose,
        0.1,
        WHITE,
        5,
      )
    }
    for (let i = 0; i < rank * 2; i++)
      s.ball(
        [-0.08 + i * 0.05, 0.9 - (i % 2) * 0.04, 0.29],
        0.03,
        tone,
        loose,
        0.6,
        5,
      )
  },
  ringed: (s, n, rank, tone, _, { loose }) => {
    for (let i = 0; i < rank; i++)
      for (let j = 0; j < 10; j++) {
        const t = j * 0.6283,
          u = t + 0.6283,
          r = 0.44 + 0.05 * i,
          y = 1.02 + (n % 3) * 0.12 + i * 0.09,
          tilt = 0.09 * (n % 2 ? 1 : -1)
        s.tube(
          [Math.sin(t) * r, y + Math.sin(t) * tilt, Math.cos(t) * r],
          [Math.sin(u) * r, y + Math.sin(u) * tilt, Math.cos(u) * r],
          0.016,
          0.016,
          tone,
          loose,
          0.7,
          tone,
          5,
        )
      }
  },
  jelly: (s, n, rank, tone, _, { loose }) => {
    for (let i = 0; i < 6 + rank * 2; i++) {
      const t = (i * 6.283) / (6 + rank * 2) + n,
        l = 0.18 + 0.05 * rank + (i % 2) * 0.06
      s.tube(
        [Math.sin(t) * 0.26, 0.86, Math.cos(t) * 0.22],
        [Math.sin(t) * 0.35, 0.86 - l, Math.cos(t) * 0.3],
        0.07,
        0.03,
        tone,
        loose,
        0.45,
        mix(tone, WHITE, 0.4),
        6,
      )
      s.ball(
        [Math.sin(t) * 0.35, 0.86 - l, Math.cos(t) * 0.3],
        0.04,
        tone,
        loose,
        0.5,
        5,
      )
    }
  },
  drips: (s, n, rank, tone, _, { arm, trunk }) => {
    for (let i = 0; i < 2 + rank * 2; i++) {
      const onArm = i % 2 === 0,
        x = onArm ? -0.4 - i * 0.03 : 0.1 + 0.05 * i,
        y = onArm ? 0.98 : 0.82,
        z = onArm ? 0.05 + i * 0.05 : 0.2,
        l = 0.13 + 0.03 * ((i + n) % 3)
      s.tube(
        [x, y + 0.05, z],
        [x, y - l, z],
        0.036,
        0.012,
        tone,
        onArm ? arm : trunk,
        0.5,
        tone,
        5,
      )
      s.ball([x, y - l, z], 0.028, tone, onArm ? arm : trunk, 0.6, 5)
    }
  },
}
export function adorn(
  s: Sculptor,
  ranks: ReadonlyMap<string, number>,
  skin: Rgb,
  limbs: { trunk: Limb; loose: Limb; arm: Limb; head: Limb },
) {
  let n = 0
  for (const m of MUTATIONS) {
    const rank = Math.min(3, ranks.get(m.id) ?? 0)
    if (rank)
      for (const [look, tone] of m.looks?.body ?? [])
        BODY[look](s, n++, rank, rgb(tone), skin, limbs)
  }
}
