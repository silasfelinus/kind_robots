// What a contestant has turned into. A body is grown again from its list of
// mutations each time one is added: every one of them shows, and more of it with
// every rank, so that anybody can read an opponent before the first shot. One
// mesh each, whatever is on it. Numbers only; wizBattle.ts makes meshes of them.
import type { Vec3 } from '../rules/arena'
import { buildOf, ranksOf } from '../rules/mutations'
import type { WeaponId } from '../rules/mutations'
import { rgb } from './wizArena'
import { adorn, dress, eye } from './wizGuns'
import type { Rgb } from './wizArena'

export type Flesh = {
  positions: number[]
  normals: number[]
  colors: number[]
  limbs: number[]
  indices: number[]
}
/** Which joint a part hangs from (wizShaders.ts). */
export type Limb = readonly [number, number, number, number]
const TRUNK: Limb = [0, 0, 0, 0],
  LEFT_LEG: Limb = [-0.17, 0.78, 0, 1],
  RIGHT_LEG: Limb = [0.17, 0.78, 0, 2],
  GUN: Limb = [0.38, 1.26, 0, 3],
  ARM: Limb = [-0.38, 1.26, 0, 4],
  HEAD: Limb = [0, 1.36, 0.02, 5],
  LOOSE: Limb = [0, 0, 0, 6]

/** Skins that nobody could mistake for one another across a maze. */
export const COATS = [
  { name: 'Acid', skin: '#9fe01c', trunks: '#ff3fa0' },
  { name: 'Bruise', skin: '#a05cf0', trunks: '#ffd23f' },
  { name: 'Rust', skin: '#f07a2c', trunks: '#2bb7c9' },
  { name: 'Tide', skin: '#2fc4d6', trunks: '#ff6a2b' },
  { name: 'Gum', skin: '#ff5fa8', trunks: '#7be02c' },
  { name: 'Mustard', skin: '#f2c22e', trunks: '#7a4be0' },
  { name: 'Ham', skin: '#f59a92', trunks: '#d93a4a' },
  { name: 'Bone', skin: '#e6dcc2', trunks: '#4a7be8' },
] as const
export const coatOf = (n: number) =>
  COATS[((n % COATS.length) + COATS.length) % COATS.length]!
const INKY = rgb('#2c2140'),
  WHITE = rgb('#fbf6e8'),
  PINK = rgb('#ff4fa3'),
  EMBER = rgb('#ff8a1f'),
  LIME = rgb('#c4ff2e'),
  CYAN = rgb('#48ecf2'),
  GOLD = rgb('#ffcf3a'),
  RED = rgb('#e8283c'),
  STEEL = rgb('#8d88a6'),
  ICE = rgb('#a9ecff'),
  VIOLET = rgb('#c06cff')
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
]

export class Sculptor {
  readonly flesh: Flesh = {
    positions: [],
    normals: [],
    colors: [],
    limbs: [],
    indices: [],
  }
  /** Everything after this is put here, this big. */
  private at: Vec3 = [0, 0, 0]
  private size = 1
  private put(p: Vec3, n: Vec3, color: Rgb, glow: number, limb: Limb) {
    const { positions, normals, colors, limbs } = this.flesh
    positions.push(
      p[0] * this.size + this.at[0],
      p[1] * this.size + this.at[1],
      p[2] * this.size + this.at[2],
    )
    normals.push(...n)
    colors.push(...color, glow)
    limbs.push(...limb)
  }
  from(at: Vec3, size: number, make: () => void) {
    const was = [this.at, this.size] as const
    this.at = at
    this.size = size
    make()
    ;[this.at, this.size] = was
  }
  ball(
    at: Vec3,
    radii: Vec3 | number,
    color: Rgb,
    limb: Limb = TRUNK,
    glow = 0,
    fine = 8,
  ) {
    const [a, b, c] = typeof radii === 'number' ? [radii, radii, radii] : radii,
      base = this.flesh.positions.length / 3,
      rows = Math.max(4, Math.round(fine * 0.75))
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= fine; i++) {
        const v = (j / rows) * Math.PI,
          u = (i / fine) * Math.PI * 2,
          x = Math.sin(v) * Math.sin(u),
          y = Math.cos(v),
          z = Math.sin(v) * Math.cos(u),
          nx = x / a,
          ny = y / b,
          nz = z / c,
          l = Math.hypot(nx, ny, nz) || 1
        this.put(
          [at[0] + x * a, at[1] + y * b, at[2] + z * c],
          [nx / l, ny / l, nz / l],
          color,
          glow,
          limb,
        )
      }
    this.weave(base, rows, fine)
  }
  /** A box with every edge and corner rounded off. */
  block(
    at: Vec3,
    radii: Vec3,
    color: Rgb,
    limb: Limb = TRUNK,
    glow = 0,
    fine = 16,
    top: Rgb = color,
  ) {
    const base = this.flesh.positions.length / 3,
      rows = Math.round(fine * 0.75),
      square = (v: number) => Math.sign(v) * Math.abs(v) ** 0.32
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= fine; i++) {
        const v = (j / rows) * Math.PI,
          u = (i / fine) * Math.PI * 2,
          x = Math.sin(v) * Math.sin(u),
          y = Math.cos(v),
          z = Math.sin(v) * Math.cos(u),
          fat = square(Math.sin(v)),
          nx = Math.sign(x) * Math.abs(x) ** 1.6,
          ny = Math.sign(y) * Math.abs(y) ** 1.6,
          nz = Math.sign(z) * Math.abs(z) ** 1.6,
          l = Math.hypot(nx, ny, nz) || 1
        this.put(
          [
            at[0] + fat * square(Math.sin(u)) * radii[0],
            at[1] + square(y) * radii[1],
            at[2] + fat * square(Math.cos(u)) * radii[2],
          ],
          [nx / l, ny / l, nz / l],
          mix(color, top, (y + 1) / 2),
          glow,
          limb,
        )
      }
    this.weave(base, rows, fine)
  }
  /** A tapering tube with round ends hidden in whatever it joins; a radius of nought makes a spike. */
  tube(
    from: Vec3,
    to: Vec3,
    r0: number,
    r1: number,
    color: Rgb,
    limb: Limb = TRUNK,
    glow = 0,
    tip: Rgb = color,
    fine = 7,
  ) {
    const w: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]],
      long = Math.hypot(...w) || 1,
      d: Vec3 = [w[0] / long, w[1] / long, w[2] / long],
      h: Vec3 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
    const cross = (a: Vec3, b: Vec3): Vec3 => [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
      ],
      u0 = cross(h, d),
      ul = Math.hypot(...u0),
      u: Vec3 = [u0[0] / ul, u0[1] / ul, u0[2] / ul],
      v = cross(d, u),
      base = this.flesh.positions.length / 3,
      lean = (r0 - r1) / long
    const rings: [number, number][] = [
      [0, 0],
      [0, r0],
      [0.5, (r0 + r1) / 2],
      [1, r1],
      [1, 0],
    ]
    for (const [k, r] of rings)
      for (let i = 0; i <= fine; i++) {
        const t = (i / fine) * Math.PI * 2,
          c = Math.cos(t),
          s = Math.sin(t),
          o: Vec3 = [
            u[0] * c + v[0] * s,
            u[1] * c + v[1] * s,
            u[2] * c + v[2] * s,
          ],
          n: Vec3 =
            r === 0 && k === 0
              ? [-d[0], -d[1], -d[2]]
              : [o[0] + d[0] * lean, o[1] + d[1] * lean, o[2] + d[2] * lean],
          l = Math.hypot(...n) || 1
        this.put(
          [
            from[0] + w[0] * k + o[0] * r,
            from[1] + w[1] * k + o[1] * r,
            from[2] + w[2] * k + o[2] * r,
          ],
          [n[0] / l, n[1] / l, n[2] / l],
          mix(color, tip, k),
          glow,
          limb,
        )
      }
    this.weave(base, rings.length - 1, fine, true)
  }
  private weave(base: number, rows: number, fine: number, turned = false) {
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < fine; i++) {
        const a = base + j * (fine + 1) + i,
          b = a + 1,
          c = a + fine + 1,
          d = c + 1
        if (turned) this.flesh.indices.push(a, c, b, b, c, d)
        else this.flesh.indices.push(a, b, c, b, d, c)
      }
  }
}

/** Where a pushcart's barrels turn, over the middle of its axle. */
export const DRUM = { high: 0.8, ahead: 0.02 } as const
/**
 * A gun too heavy to carry, on two wheels, and more cow than anybody asked for:
 * the barrels come out of its mouth. Made to stand on the floor and point along
 * +z, with the axle over the middle; what its owner has grown is bolted all over it.
 */
export function growCart(taken: readonly string[], coat: number): Flesh {
  const s = new Sculptor(),
    { skin, trunks } = coatOf(coat),
    a = rgb(skin),
    b = rgb(trunks),
    hide = mix(WHITE, a, 0.12),
    { high } = DRUM
  s.tube([-0.37, 0.3, 0], [0.37, 0.3, 0], 0.035, 0.035, STEEL)
  // The barrel of the cow, its spots, and an udder that has seen better days.
  s.ball([0, 0.62, -0.12], [0.27, 0.23, 0.34], hide, TRUNK, 0, 12)
  for (const [x, y, z, r] of [
    [-0.21, 0.7, -0.14, 0.11],
    [0.2, 0.62, -0.26, 0.12],
    [0.1, 0.8, -0.1, 0.1],
    [-0.1, 0.78, -0.33, 0.09],
    [0.22, 0.6, 0.02, 0.08],
  ] as const)
    s.ball([x, y, z], [r, r * 0.9, r], a, TRUNK, 0, 7)
  s.ball([0, 0.4, -0.16], [0.13, 0.09, 0.13], PINK, LOOSE, 0.1, 8)
  for (const [x, z] of [
    [-0.05, -0.11],
    [0.05, -0.11],
    [-0.05, -0.21],
    [0.05, -0.21],
  ] as const)
    s.tube(
      [x, 0.36, z],
      [x * 1.3, 0.27, z],
      0.022,
      0.016,
      PINK,
      LOOSE,
      0.2,
      PINK,
      5,
    )
  // A leg to stand it on, two shafts to push, and a tail between them.
  s.tube([0, 0.42, -0.36], [0, 0.03, -0.44], 0.03, 0.045, STEEL)
  for (const x of [-0.23, 0.23]) {
    s.tube([x, 0.62, -0.28], [x * 1.05, 0.93, -0.62], 0.032, 0.028, INKY)
    s.ball([x * 1.05, 0.95, -0.64], [0.045, 0.045, 0.06], b, TRUNK, 0.15, 7)
  }
  s.tube(
    [0, 0.74, -0.43],
    [0.06, 0.5, -0.56],
    0.022,
    0.012,
    hide,
    LOOSE,
    0,
    hide,
    5,
  )
  s.ball([0.07, 0.46, -0.57], [0.035, 0.06, 0.035], INKY, LOOSE, 0, 6)
  // A shield to hide behind, dented already: from the front it is nearly all of what there is to hit.
  for (const x of [-1, 1]) {
    s.block(
      [x * 0.33, 0.68, 0.14],
      [0.17, 0.3, 0.035],
      STEEL,
      TRUNK,
      0,
      12,
      mix(STEEL, WHITE, 0.4),
    )
    for (const y of [0.48, 0.88])
      s.ball([x * 0.42, y, 0.18], 0.022, GOLD, TRUNK, 0.2, 5)
  }
  // The head, with its mouth wide open for what comes out of it.
  s.ball([0, high + 0.02, 0.15], [0.2, 0.19, 0.17], hide, TRUNK, 0, 11)
  s.ball([0, high - 0.02, 0.28], [0.165, 0.135, 0.07], PINK, TRUNK, 0, 10)
  s.ball([0, high, 0.325], [0.115, 0.1, 0.04], INKY, TRUNK, 0, 9)
  for (const x of [-1, 1]) {
    eyeball(s, [x * 0.12, high + 0.15, 0.24], 0.058, x + 2)
    s.tube(
      [x * 0.12, high + 0.17, 0.08],
      [x * 0.31, high + 0.2, 0.08],
      0.045,
      0.035,
      WHITE,
    )
    s.tube(
      [x * 0.31, high + 0.2, 0.08],
      [x * 0.37, high + 0.33, 0.12],
      0.035,
      0.003,
      WHITE,
      TRUNK,
      0,
      GOLD,
      6,
    )
    s.tube(
      [x * 0.18, high + 0.08, 0.08],
      [x * 0.33, high + 0.06, 0.02],
      0.05,
      0.015,
      a,
      LOOSE,
      0,
      PINK,
      6,
    )
  }
  s.ball([0, 0.5, 0.2], [0.065, 0.07, 0.065], GOLD, LOOSE, 0.25, 9)
  s.ball([0, 0.435, 0.2], 0.022, INKY, LOOSE, 0, 6)
  s.from([0, high - 0.06, -0.12], 1.75, () =>
    dress(
      s,
      taken.filter((id) => id !== 'pushcart'),
      1,
      a,
      TRUNK,
      18,
    ),
  )
  return s.flesh
}
/** Its wheels, round the axle they turn on; one spoke is not like the others, so that anybody can see them go. */
export function growWheels(coat: number): Flesh {
  const s = new Sculptor(),
    trunks = rgb(coatOf(coat).trunks)
  for (const x of [-0.37, 0.37]) {
    for (let i = 0; i < 12; i++) {
      const t = (i * Math.PI) / 6,
        u = t + Math.PI / 6
      s.tube(
        [x, Math.cos(t) * 0.265, Math.sin(t) * 0.265],
        [x, Math.cos(u) * 0.265, Math.sin(u) * 0.265],
        0.035,
        0.035,
        INKY,
        TRUNK,
        0,
        INKY,
        5,
      )
    }
    for (let i = 0; i < 3; i++) {
      const t = (i * Math.PI) / 3
      s.tube(
        [x, -Math.cos(t) * 0.25, -Math.sin(t) * 0.25],
        [x, Math.cos(t) * 0.25, Math.sin(t) * 0.25],
        0.018,
        0.018,
        i ? STEEL : GOLD,
        TRUNK,
        0,
        STEEL,
        5,
      )
    }
    s.ball([x * 1.08, 0, 0], [0.05, 0.08, 0.08], trunks, TRUNK, 0.2, 8)
  }
  return s.flesh
}
/** What spins in it: barrels round nothing, along +z. */
export function growDrum(taken: readonly string[]): Flesh {
  const s = new Sculptor(),
    ranks = ranksOf(taken),
    fat = 1 + 0.18 * (ranks.get('big-glob') ?? 0),
    goo = ranks.has('cinder-gland')
      ? EMBER
      : ranks.has('rubber-riot')
        ? PINK
        : ranks.has('cold-snot')
          ? ICE
          : LIME,
    many = 6 + 2 * Math.min(2, ranks.get('twitch-gland') ?? 0)
  for (let i = 0; i < many; i++) {
    const t = (i / many) * Math.PI * 2,
      x = Math.cos(t) * 0.07 * fat,
      y = Math.sin(t) * 0.07 * fat
    s.tube(
      [x, y, 0.05],
      [x, y, 0.5],
      0.027 * fat,
      0.027 * fat,
      i ? STEEL : GOLD,
      TRUNK,
      0,
      STEEL,
      6,
    )
    s.ball([x, y, 0.5], [0.018 * fat, 0.018 * fat, 0.012], goo, TRUNK, 0.9, 6)
  }
  for (const z of [0.36, 0.45])
    s.ball([0, 0, z], [0.105 * fat, 0.105 * fat, 0.02], INKY, TRUNK, 0, 10)
  return s.flesh
}
const eyeball = (s: Sculptor, at: Vec3, r: number, seed: number) =>
  eye(s, at, r, [Math.sign(at[0]) * 0.25, 0.1, 0.9], TRUNK, seed)

/** The business end of an arm: along +z from the wrist, about half a metre of it. */
export function growGun(
  s: Sculptor,
  weapon: WeaponId,
  skin: Rgb,
  taken: readonly string[],
  limb: Limb,
  most?: number,
) {
  const ranks = ranksOf(taken),
    fat = 1 + 0.3 * (ranks.get('big-glob') ?? 0),
    dark = mix(skin, INKY, 0.55),
    hot = ranks.has('cinder-gland'),
    goo = hot
      ? EMBER
      : ranks.has('rubber-riot')
        ? PINK
        : ranks.has('cold-snot')
          ? ICE
          : LIME
  const lip = (z: number, r: number, y = 0, x = 0) => {
    s.tube([x, y, z - 0.05], [x, y, z + 0.03], r, r * 1.22, dark, limb)
    s.ball([x, y, z + 0.02], [r * 0.82, r * 0.82, 0.035], goo, limb, 0.9, 7)
  }
  s.tube([0, 0, -0.22], [0, 0, 0.06], 0.095, 0.12 * fat, skin, limb)
  // Whoever pushes a cart has nothing in the hand but the end of it, and a bell.
  if (weapon === 'cart') {
    s.ball([0, 0, 0.08], [0.11, 0.1, 0.1], skin, limb)
    s.tube([-0.13, -0.03, 0.12], [0.13, -0.03, 0.12], 0.03, 0.03, INKY, limb)
    s.ball([0.1, 0.03, 0.13], [0.045, 0.035, 0.045], GOLD, limb, 0.25, 8)
    return
  }
  if (weapon === 'gel') {
    s.ball([0, 0.02, 0.12], [0.13 * fat, 0.125 * fat, 0.17], skin, limb)
    s.tube(
      [0, 0, 0.16],
      [0, 0, 0.42],
      0.085 * fat,
      0.06 * fat,
      mix(skin, dark, 0.35),
      limb,
    )
    lip(0.43, 0.066 * fat)
    s.ball([0, 0.115 * fat, 0.1], [0.055, 0.062, 0.085], goo, limb, 0.75)
  }
  if (weapon === 'scatter') {
    s.ball(
      [0, 0, 0.14],
      [0.17 * fat, 0.13 * fat, 0.19],
      mix(skin, RED, 0.5),
      limb,
    )
    for (const [x, y] of [
      [-0.08, -0.03],
      [0.08, -0.03],
      [0, 0.075],
    ] as const) {
      s.tube(
        [x * 0.6, y * 0.6, 0.18],
        [x, y, 0.4],
        0.05,
        0.055 * fat,
        dark,
        limb,
      )
      lip(0.4, 0.056 * fat, y, x)
    }
  }
  if (weapon === 'glob') {
    s.ball([0, 0, 0.1], [0.17 * fat, 0.17 * fat, 0.18], skin, limb)
    s.tube([0, 0, 0.12], [0, 0.02, 0.42], 0.13 * fat, 0.155 * fat, dark, limb)
    lip(0.42, 0.14 * fat, 0.02)
  }
  if (weapon === 'rail') {
    s.ball([0, 0, 0.1], [0.12 * fat, 0.12 * fat, 0.16], skin, limb)
    s.tube([0, 0, 0.12], [0, 0, 0.78], 0.045, 0.022, STEEL, limb)
    for (let i = 0; i < 4; i++)
      s.ball(
        [0, 0, 0.26 + i * 0.13],
        [0.085 - i * 0.012, 0.085 - i * 0.012, 0.022],
        CYAN,
        limb,
        0.95,
        8,
      )
    s.ball([0, 0, 0.8], 0.045, CYAN, limb, 1, 6)
  }
  if (weapon === 'boomer') {
    s.ball([0, 0, 0.06], [0.11, 0.1, 0.12], skin, limb)
    s.tube(
      [-0.05, 0.02, 0.12],
      [0.1, 0.06, 0.34],
      0.055 * fat,
      0.05 * fat,
      WHITE,
      limb,
    )
    s.tube(
      [0.1, 0.06, 0.34],
      [-0.06, 0.1, 0.56],
      0.05 * fat,
      0.035 * fat,
      WHITE,
      limb,
    )
    s.ball([-0.06, 0.1, 0.57], 0.06 * fat, WHITE, limb, 0, 6)
  }
  if (weapon === 'bowl') {
    s.ball(
      [0, 0, 0.12],
      [0.2 * fat, 0.19 * fat, 0.2],
      mix(skin, CYAN, 0.35),
      limb,
      0,
      10,
    )
    s.tube([0, 0, 0.16], [0, 0, 0.4], 0.17 * fat, 0.2 * fat, dark, limb)
    s.ball([0, 0, 0.42], 0.165 * fat, PINK, limb, 0.25, 11)
    for (const [x, y] of [
      [-0.05, 0.05],
      [0.05, 0.05],
      [0, -0.03],
    ] as const)
      s.ball(
        [x * fat, y * fat, 0.42 + 0.155 * fat],
        [0.026, 0.026, 0.02],
        INKY,
        limb,
        0,
        6,
      )
  }
  if (weapon === 'needle') {
    s.ball(
      [0, 0, 0.13],
      [0.14 * fat, 0.14 * fat, 0.17],
      mix(skin, PINK, 0.55),
      limb,
    )
    for (let i = 0; i < 9; i++) {
      const t = i * 2.4,
        r = i ? 0.075 : 0
      s.tube(
        [Math.cos(t) * r, Math.sin(t) * r, 0.2],
        [Math.cos(t) * r * 1.5, Math.sin(t) * r * 1.5, 0.48 - (i % 3) * 0.05],
        0.022,
        0,
        WHITE,
        limb,
        0.2,
        PINK,
        5,
      )
    }
  }
  dress(s, taken, fat, skin, limb, most)
}

export function growBody(
  taken: readonly string[],
  coat: number,
  weapon: WeaponId,
): Flesh {
  const s = new Sculptor(),
    ranks = ranksOf(taken),
    has = (id: string) => ranks.get(id) ?? 0,
    colors = coatOf(coat),
    skin = rgb(colors.skin),
    trunks = rgb(colors.trunks),
    belly = mix(skin, WHITE, 0.45),
    shade = mix(skin, INKY, 0.35)
  const big = has('gigantigoo'),
    small = has('tiny-terror'),
    wide = 1 + 0.1 * big - 0.05 * small,
    skull = 1 + 0.22 * small - 0.05 * big
  // Legs, boots, and a frog's share of thigh.
  for (const [x, limb] of [
    [-0.17, LEFT_LEG],
    [0.17, RIGHT_LEG],
  ] as const) {
    const frog = has('frog-legs'),
      thigh = 0.125 + 0.035 * frog + 0.02 * big
    s.tube(
      [x * wide, 0.82, 0],
      [x * 1.12 * wide, 0.46, frog ? 0.14 : 0.04],
      thigh,
      0.09,
      frog ? mix(skin, LIME, 0.5) : skin,
      limb,
    )
    s.tube(
      [x * 1.12 * wide, 0.47, frog ? 0.14 : 0.04],
      [x * 1.1 * wide, 0.12, -0.02],
      0.09,
      0.085,
      frog ? mix(skin, LIME, 0.5) : skin,
      limb,
    )
    s.ball(
      [x * 1.1 * wide, 0.09, 0.07],
      [0.12 + 0.03 * frog, 0.095, 0.2 + 0.04 * frog],
      INKY,
      limb,
    )
    s.ball(
      [x * 1.1 * wide, 0.17, -0.02],
      [0.11, 0.045, 0.12],
      trunks,
      limb,
      0,
      7,
    )
    if (has('afterburner'))
      for (let i = 0; i < 3; i++)
        s.tube(
          [x * 1.1 * wide + (i - 1) * 0.05, 0.13, -0.1],
          [x * 1.1 * wide + (i - 1) * 0.08, 0.2 + (i % 2) * 0.09, -0.34],
          0.045,
          0,
          EMBER,
          limb,
          1,
          GOLD,
          5,
        )
  }
  // Trunk, gut, trunks and the belt every contestant is given before they have won anything.
  s.ball([0, 1.05, 0], [0.33 * wide, 0.35, 0.26 * wide], skin, TRUNK, 0, 11)
  s.ball([0, 0.97, 0.1], [0.25 * wide, 0.26, 0.2 * wide], belly, TRUNK, 0, 9)
  s.ball([0, 0.8, 0], [0.29 * wide, 0.17, 0.24 * wide], trunks, TRUNK, 0, 9)
  s.ball(
    [0, 0.9, 0.01],
    [0.315 * wide, 0.05, 0.265 * wide],
    GOLD,
    TRUNK,
    0.1,
    10,
  )
  s.ball([0, 0.9, 0.27 * wide], [0.1, 0.075, 0.035], GOLD, TRUNK, 0.35, 8)
  // The arm that is still an arm.
  s.ball([-0.36 * wide, 1.26, 0], 0.135 + 0.03 * big, skin, ARM)
  s.tube(
    [-0.38 * wide, 1.24, 0],
    [-0.52 * wide, 0.98, 0.06],
    0.1,
    0.085,
    skin,
    ARM,
  )
  s.tube(
    [-0.52 * wide, 0.98, 0.06],
    [-0.46 * wide, 0.84, 0.3],
    0.085,
    0.1,
    skin,
    ARM,
  )
  s.ball([-0.45 * wide, 0.83, 0.34], [0.12, 0.11, 0.12], shade, ARM)
  for (let i = 0; i < 3; i++)
    s.ball([-0.52 * wide + i * 0.065, 0.86, 0.44], 0.045, shade, ARM, 0, 6)
  // And the one that is not; any spare ones grow above it.
  const guns = 1 + has('spare-arm')
  for (let i = 0; i < guns; i++) {
    const y = 1.24 + i * 0.13,
      x = (0.38 + (i % 2) * 0.1) * wide * (i === 2 ? -1 : 1),
      k = i ? 0.78 : 1
    s.ball([x * 0.95, y + 0.02, 0], 0.125 * k + 0.03 * big, skin, GUN)
    s.tube(
      [x, y, 0],
      [x * 1.12, y - 0.1 * k, 0.18],
      0.1 * k,
      0.095 * k,
      skin,
      GUN,
    )
    s.from([x * 1.1, y - 0.08 * k, 0.3], k * (1 + 0.1 * big), () =>
      growGun(s, weapon, skin, taken, GUN, i ? 6 : undefined),
    )
  }
  // Head: a jaw first, then one good eye and one that has seen things.
  s.from([0, 1.36, 0.02], skull, () => {
    s.ball([0, 0.17, 0.05], [0.235, 0.215, 0.23], skin, HEAD, 0, 11)
    s.ball([0, 0.035, 0.12], [0.225, 0.115, 0.2], shade, HEAD, 0, 9)
    s.ball([0, 0.07, 0.17], [0.17, 0.06, 0.16], INKY, HEAD, 0, 8)
    for (const [x, h] of [
      [-0.12, 0.09],
      [-0.05, 0.05],
      [0.04, 0.055],
      [0.12, 0.1],
    ] as const)
      s.tube(
        [x, 0.035, 0.27],
        [x * 1.08, 0.035 + h, 0.31],
        0.026,
        0.004,
        WHITE,
        HEAD,
        0,
        WHITE,
        5,
      )
    s.ball([-0.095, 0.23, 0.21], 0.105, WHITE, HEAD, 0.25, 9)
    s.ball([-0.09, 0.225, 0.3], [0.045, 0.05, 0.025], INKY, HEAD, 0, 7)
    s.ball([0.115, 0.2, 0.235], 0.068, WHITE, HEAD, 0.25, 8)
    s.ball([0.115, 0.2, 0.292], 0.026, INKY, HEAD, 0, 6)
    s.tube(
      [-0.22, 0.31, 0.2],
      [-0.01, 0.27, 0.31],
      0.03,
      0.035,
      has('grudge') ? RED : shade,
      HEAD,
    )
    s.tube(
      [0.03, 0.25, 0.31],
      [0.21, 0.31, 0.21],
      0.032,
      0.022,
      has('grudge') ? RED : shade,
      HEAD,
    )
    for (const x of [-1, 1])
      s.tube(
        [x * 0.21, 0.2, 0.02],
        [
          x * (0.34 + 0.08 * has('bank-shot')),
          0.27 + 0.06 * has('bank-shot'),
          -0.05,
        ],
        0.06,
        0.01,
        shade,
        HEAD,
        0,
        skin,
        6,
      )
    if (has('nosy-goo'))
      s.ball(
        [0.01, 0.15, 0.31 + 0.03 * has('nosy-goo')],
        [0.05 + 0.014 * has('nosy-goo'), 0.05, 0.08 + 0.03 * has('nosy-goo')],
        mix(skin, RED, 0.4),
        HEAD,
        0,
        7,
      )
    for (let i = 0; i < has('cold-snot') * 2; i++)
      s.tube(
        [-0.05 + i * 0.045, 0.13, 0.3],
        [-0.05 + i * 0.045, -0.02 - (i % 2) * 0.07, 0.31],
        0.026,
        0.004,
        ICE,
        HEAD,
        0.6,
        WHITE,
        5,
      )
    if (has('long-tongue') || has('leech-gland')) {
      const long = 0.16 + 0.12 * (has('long-tongue') + has('leech-gland'))
      s.tube(
        [0.03, 0.06, 0.26],
        [0.07, -0.05, 0.26 + long],
        0.04,
        0.03,
        RED,
        LOOSE_HEAD,
        0.2,
        PINK,
      )
      s.ball([0.07, -0.05, 0.27 + long], 0.045, PINK, LOOSE_HEAD, 0.3, 6)
    }
    // Fire for hair, a hard hat for the unpaid, antennae for the live ones, weather for the ones who bring it.
    const fire = has('cinder-gland')
    if (fire)
      for (let i = 0; i < 4 + fire * 3; i++) {
        const t = i * 2.4,
          r = 0.05 + (i % 3) * 0.05
        s.tube(
          [Math.cos(t) * r, 0.33, Math.sin(t) * r],
          [
            Math.cos(t) * r * 1.9,
            0.5 + 0.05 * fire + (i % 2) * 0.08,
            Math.sin(t) * r * 1.9 - 0.08,
          ],
          0.05,
          0,
          EMBER,
          LOOSE_HEAD,
          1,
          GOLD,
          5,
        )
      }
    if (has('overtime')) {
      s.ball([0, 0.29, 0.03], [0.235, 0.16, 0.24], GOLD, HEAD, 0.1, 10)
      s.ball([0, 0.27, 0.12], [0.27, 0.025, 0.3], GOLD, HEAD, 0.1, 10)
    }
    for (let i = 0; i < has('static-sac') * 2; i++) {
      const x = (i % 2 ? 1 : -1) * (0.1 + 0.05 * (i >> 1))
      s.tube(
        [x, 0.33, 0],
        [x * 1.9, 0.6 - 0.06 * (i >> 1), -0.04],
        0.018,
        0.012,
        STEEL,
        LOOSE_HEAD,
        0,
        STEEL,
        5,
      )
      s.ball(
        [x * 1.9, 0.61 - 0.06 * (i >> 1), -0.04],
        0.05,
        GOLD,
        LOOSE_HEAD,
        1,
        7,
      )
    }
    // A cloud of one's own, with something burning in it.
    if (has('bad-weather')) {
      for (const [x, y, z, q] of [
        [-0.17, 0.66, 0, 0.11],
        [0, 0.72, 0, 0.15],
        [0.17, 0.66, 0, 0.12],
        [0.05, 0.64, 0.09, 0.1],
      ] as const)
        s.ball([x, y, z], q, mix(INKY, WHITE, 0.45), LOOSE_HEAD, 0.1, 8)
      for (let i = 0; i < has('bad-weather'); i++)
        s.tube(
          [-0.12 + i * 0.12, 0.58, 0.03],
          [-0.1 + i * 0.12, 0.44, 0.03],
          0.035,
          0,
          EMBER,
          LOOSE_HEAD,
          1,
          GOLD,
          5,
        )
    }
    if (has('glow-up'))
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2
        s.tube(
          [Math.sin(t) * 0.17, 0.35, 0.04 + Math.cos(t) * 0.17],
          [Math.sin(t) * 0.2, 0.47, 0.04 + Math.cos(t) * 0.2],
          0.04,
          0,
          GOLD,
          HEAD,
          0.8,
          WHITE,
          5,
        )
      }
    if (big)
      for (const x of [-1, 1])
        s.tube(
          [x * 0.12, 0.33, 0.1],
          [x * (0.2 + 0.05 * big), 0.45 + 0.08 * big, 0.16],
          0.055,
          0.005,
          WHITE,
          HEAD,
          0,
          WHITE,
          6,
        )
  })
  // Everything that breaks out of a back.
  const rubber = has('rubber-riot') + has('hot-potato')
  for (let i = 0; i < (rubber ? 2 + rubber * 2 : 0); i++) {
    const t = i * 2.1
    s.ball(
      [Math.sin(t) * 0.23, 1.12 + (i % 4) * 0.09, -0.2 - Math.cos(t) * 0.05],
      0.085 + (i % 3) * 0.022,
      i % 2 ? PINK : mix(PINK, WHITE, 0.35),
      LOOSE,
      0.25,
      8,
    )
  }
  if (has('cinder-gland'))
    s.ball(
      [0.02, 1.33, 0.2],
      [0.11, 0.07 + 0.02 * has('cinder-gland'), 0.09],
      EMBER,
      LOOSE,
      0.95,
      8,
    )
  for (let i = 0; i < has('heartburn') * 3; i++)
    s.ball(
      [-0.14 + (i % 3) * 0.14, 1.12 - Math.floor(i / 3) * 0.1, 0.27],
      [0.055, 0.02, 0.03],
      EMBER,
      TRUNK,
      1,
      6,
    )
  for (let i = 0; i < has('spore-turret'); i++) {
    const x = -0.3 + i * 0.13,
      y = 1.4 + (i % 2) * 0.07
    s.tube(
      [x, y - 0.12, -0.06],
      [x - 0.04, y + 0.1, -0.08],
      0.04,
      0.035,
      WHITE,
      LOOSE,
    )
    s.ball(
      [x - 0.04, y + 0.13, -0.08],
      [0.125, 0.07, 0.125],
      LIME,
      LOOSE,
      0.3,
      9,
    )
    s.ball([x - 0.08, y + 0.18, -0.02], 0.024, WHITE, LOOSE, 0.3, 5)
  }
  // A cube on its back that has not been let out yet, and mouths where nobody should have any.
  for (let i = 0; i < has('gelatinous-cube'); i++) {
    const y = 1.12 + i * 0.25,
      k = 0.15 - i * 0.025
    s.block(
      [0.02 * i, y, -0.36],
      [k, k * 0.85, k],
      mix(LIME, skin, 0.3),
      LOOSE,
      0.45,
      10,
      WHITE,
    )
    for (const x of [-0.4, 0.4])
      s.ball(
        [0.02 * i + x * k, y + 0.02, -0.36 - k],
        [0.035, 0.04, 0.02],
        INKY,
        LOOSE,
        0,
        6,
      )
  }
  for (let i = 0; i < has('mouth-trap'); i++) {
    const x = [0.17, -0.18, 0][i]!,
      y = [1.17, 1.05, 0.86][i]!
    s.from([x * wide, y, 0.23 * wide], 0.42, () =>
      jaws(s, mix(skin, RED, 0.5), 5),
    )
  }
  for (
    let i = 0;
    i <
    (has('mine-clutch') ? 3 + has('mine-clutch') + has('cluster-clutch') : 0);
    i++
  ) {
    const t = -1.9 + i * 0.62
    s.ball(
      [Math.sin(t) * 0.33 * wide, 0.83, Math.cos(t) * 0.28 * wide],
      0.07,
      LIME,
      TRUNK,
      i % 2 ? 0.2 : 0.7,
      7,
    )
  }
  if (has('buddy-bud')) {
    s.ball([0, 1.15, -0.3], [0.17, 0.2, 0.12], mix(skin, CYAN, 0.45), LOOSE)
    for (let i = 0; i < has('buddy-bud'); i++)
      s.ball([-0.07 + i * 0.07, 1.3, -0.3], 0.05, CYAN, LOOSE, 0.7, 7)
  }
  // Crystals that fizz, a belly with a target on it, the seams of a doll, and joints that have grown too fast for their skin.
  for (let i = 0; i < has('pop-rocks') * 3; i++) {
    const t = -1.2 + i * 0.52,
      c = i % 2 ? PINK : CYAN
    s.tube(
      [Math.sin(t) * 0.3 * wide, 1.3 - (i % 3) * 0.1, Math.cos(t) * 0.2 * wide],
      [
        Math.sin(t) * 0.45 * wide,
        1.38 - (i % 3) * 0.1,
        Math.cos(t) * 0.33 * wide,
      ],
      0.055,
      0.01,
      c,
      TRUNK,
      0.8,
      WHITE,
      5,
    )
  }
  if (has('belly-flop')) {
    const f = 0.05 * has('belly-flop')
    s.ball(
      [0, 0.98, 0.14],
      [0.3 * wide + f, 0.27 + f, 0.25 * wide + f],
      belly,
      LOOSE,
      0,
      11,
    )
    s.ball(
      [0, 0.98, 0.31 + f + 0.1 * (wide - 1)],
      [0.17, 0.17, 0.09],
      RED,
      LOOSE,
      0.2,
      10,
    )
    s.ball(
      [0, 0.98, 0.345 + f + 0.1 * (wide - 1)],
      [0.11, 0.11, 0.075],
      WHITE,
      LOOSE,
      0.2,
      9,
    )
    s.ball(
      [0, 0.98, 0.375 + f + 0.1 * (wide - 1)],
      [0.055, 0.055, 0.06],
      RED,
      LOOSE,
      0.3,
      7,
    )
  }
  if (has('nesting-doll')) {
    for (const y of [1.0, 1.2])
      s.ball(
        [0, y, 0],
        [0.345 * wide, 0.028, 0.285 * wide],
        GOLD,
        TRUNK,
        0.45,
        12,
      )
    for (let i = 0; i < 5; i++) {
      const t = -1 + i * 0.5
      s.ball(
        [Math.sin(t) * 0.33 * wide, 1.1, Math.cos(t) * 0.275 * wide],
        0.05,
        i % 2 ? WHITE : RED,
        TRUNK,
        0.4,
        6,
      )
    }
  }
  for (let i = 0; i < has('growth-spurt'); i++)
    for (const x of [-1, 1]) {
      s.ball(
        [x * 0.3 * wide, 1.2 - i * 0.14, 0.12],
        [0.05, 0.09, 0.05],
        VIOLET,
        LOOSE,
        0.85,
        7,
      )
      s.tube(
        [x * 0.2 * wide, 1.38, -0.08],
        [x * (0.27 + 0.05 * i) * wide, 1.62 + i * 0.05, -0.16],
        0.045,
        0.005,
        VIOLET,
        LOOSE,
        0.7,
        WHITE,
        5,
      )
    }
  if (has('nurse-bud')) {
    s.ball([0, 1.16, -0.415], [0.09, 0.03, 0.02], RED, LOOSE, 0.4, 6)
    s.ball([0, 1.16, -0.415], [0.03, 0.09, 0.02], RED, LOOSE, 0.4, 6)
  }
  for (let i = 0; i < has('thick-skin'); i++)
    for (const x of [-1, 1]) {
      s.ball(
        [x * (0.33 - i * 0.02) * wide, 1.37 - i * 0.17, i ? 0.13 : -0.02],
        [0.16 - i * 0.02, 0.08, 0.17 - i * 0.03],
        mix(STEEL, WHITE, i * 0.2),
        TRUNK,
        0,
        5,
      )
    }
  // Two nozzles where nobody wanted to look, spades for hands, a tongue that is worn like a rope, and what is always half a step behind.
  const jets = has('rocket-butt')
  if (jets) {
    const r = 0.085 + 0.018 * jets
    s.ball([0, 0.86, -0.27 * wide], [0.17, 0.12, 0.09], STEEL, TRUNK, 0, 8)
    for (const x of [-0.13, 0.13]) {
      s.tube(
        [x, 0.86, -0.27 * wide],
        [x * 1.2, 0.64, -0.41 * wide],
        r * 0.7,
        r * 1.35,
        mix(STEEL, INKY, 0.3),
        TRUNK,
        0,
        STEEL,
        9,
      )
      s.ball(
        [x * 1.2, 0.645, -0.41 * wide],
        [r * 1.1, 0.04, r * 1.1],
        EMBER,
        TRUNK,
        1,
        9,
      )
    }
    for (let i = 1; i < jets; i++)
      for (const x of [-1, 1])
        s.tube(
          [x * 0.26 * wide, 1 + i * 0.12, -0.2],
          [x * 0.4 * wide, 0.92 + i * 0.12, -0.38],
          0.045,
          0.075,
          STEEL,
          TRUNK,
          0,
          EMBER,
          7,
        )
  }
  const digs = has('burrow')
  if (digs) {
    for (let i = 0; i < 4; i++)
      s.tube(
        [(-0.54 + i * 0.06) * wide, 0.85, 0.42],
        [(-0.585 + i * 0.09) * wide, 0.79 - 0.03 * digs, 0.62 + 0.07 * digs],
        0.042,
        0.006,
        WHITE,
        ARM,
        0,
        mix(WHITE, STEEL, 0.6),
        6,
      )
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * Math.PI * 2
      s.tube(
        [0.01, 1.49, 0.33],
        [0.01 + Math.sin(t) * 0.085, 1.49 + Math.cos(t) * 0.075, 0.39],
        0.022,
        0.01,
        PINK,
        HEAD,
        0.15,
        PINK,
        5,
      )
    }
    s.ball([0.01, 1.49, 0.34], [0.045, 0.045, 0.04], PINK, HEAD, 0.2, 7)
  }
  const licks = has('grapple-tongue')
  if (licks) {
    const n = 9
    for (let k = 0; k <= licks; k++)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2,
          b = ((i + 1) / n) * Math.PI * 2,
          r = 0.13 + k * 0.025,
          x = (-0.37 - k * 0.055) * wide
        s.tube(
          [x, 0.86 + Math.cos(a) * r, Math.sin(a) * r],
          [x, 0.86 + Math.cos(b) * r, Math.sin(b) * r],
          0.036,
          0.036,
          i % 2 ? RED : PINK,
          LOOSE,
          0.2,
          PINK,
          5,
        )
      }
    s.tube(
      [-0.04, 1.42, 0.3],
      [-0.1, 1.24, 0.42],
      0.05,
      0.045,
      RED,
      LOOSE_HEAD,
      0.2,
      PINK,
      7,
    )
    s.tube(
      [-0.1, 1.24, 0.42],
      [-0.36 * wide, 0.98, 0.12],
      0.045,
      0.036,
      PINK,
      LOOSE,
      0.2,
      RED,
      7,
    )
  }
  for (let i = 0; i < has('blink') * 2; i++) {
    const y = 1.3 - i * 0.17,
      k = 1 + i * 0.12
    for (const x of [-1, 1])
      s.tube(
        [x * 0.27 * wide * k, y, -0.14],
        [x * 0.44 * wide * k, y + 0.1, -0.3],
        0.05,
        0.004,
        i % 2 ? CYAN : VIOLET,
        LOOSE,
        0.9,
        WHITE,
        4,
      )
  }
  adorn(s, ranks, skin, { trunk: TRUNK, loose: LOOSE, arm: ARM, head: HEAD })
  for (let i = 0; i < has('phase-jelly') * 3; i++)
    s.tube(
      [0, 1.35 - i * 0.13, -0.2],
      [0, 1.48 - i * 0.12, -0.46],
      0.06,
      0,
      CYAN,
      LOOSE,
      0.8,
      WHITE,
      5,
    )
  return s.flesh
}
const LOOSE_HEAD: Limb = [0, 1.36, 0.02, 5]

/** All there is to see of somebody who is under the floor: a heap of it, and whatever sticks out. It goes along +z. */
export function growHeap(coat: number): Flesh {
  const s = new Sculptor(),
    { skin, trunks } = coatOf(coat),
    a = rgb(skin),
    earth = rgb('#5e3d2e'),
    light = rgb('#8a6247')
  s.ball([0, -0.05, 0], [0.62, 0.36, 0.72], earth, TRUNK, 0, 12)
  s.ball([0.05, -0.02, -0.52], [0.45, 0.24, 0.5], earth, TRUNK, 0, 9)
  for (let i = 0; i < 13; i++) {
    const t = i * 2.4,
      r = 0.3 + (i % 4) * 0.12
    s.block(
      [
        Math.sin(t) * r,
        0.24 - r * 0.28 + (i % 3) * 0.03,
        Math.cos(t) * r * 1.1,
      ],
      [0.09 + (i % 3) * 0.03, 0.06, 0.08 + (i % 2) * 0.04],
      i % 2 ? light : mix(earth, INKY, 0.25),
      i % 3 ? TRUNK : LOOSE,
      0,
      8,
    )
  }
  // Two eyes on the lookout, and a fin that gives away whose they are.
  for (const x of [-0.15, 0.15]) {
    s.tube([x, 0.18, 0.28], [x * 1.1, 0.46, 0.34], 0.05, 0.045, a, LOOSE)
    s.ball([x * 1.1, 0.52, 0.36], 0.1, WHITE, LOOSE, 0.4, 9)
    s.ball([x * 1.08, 0.52, 0.445], [0.045, 0.05, 0.025], INKY, LOOSE, 0, 6)
  }
  s.tube(
    [0, 0.2, -0.12],
    [0, 0.66, -0.36],
    0.15,
    0.01,
    a,
    TRUNK,
    0.15,
    rgb(trunks),
    5,
  )
  return s.flesh
}
/** A mushroom with a gun in it, in its owner's colours. */
export function growTurret(coat: number): Flesh {
  const s = new Sculptor(),
    { skin, trunks } = coatOf(coat),
    a = rgb(skin),
    b = rgb(trunks)
  s.tube([0, -0.05, 0], [0, 0.72, 0], 0.17, 0.12, WHITE)
  s.ball([0, 0.04, 0], [0.3, 0.09, 0.3], mix(a, INKY, 0.4))
  s.ball([0, 0.86, 0], [0.4, 0.24, 0.4], a, LOOSE, 0.12, 12)
  s.ball([0, 0.76, 0], [0.33, 0.06, 0.33], WHITE, LOOSE, 0.3, 10)
  for (let i = 0; i < 6; i++) {
    const t = i * 1.1
    s.ball(
      [Math.sin(t) * 0.27, 0.98 - (i % 2) * 0.06, Math.cos(t) * 0.27],
      0.06,
      b,
      LOOSE,
      0.35,
      6,
    )
  }
  s.ball([0, 0.56, 0.12], 0.1, WHITE, TRUNK, 0.35, 8)
  s.ball([0, 0.56, 0.21], 0.045, INKY, TRUNK, 0, 6)
  s.tube([0, 0.8, 0.2], [0, 0.82, 0.62], 0.075, 0.06, INKY, LOOSE)
  s.ball([0, 0.82, 0.62], [0.055, 0.055, 0.03], b, LOOSE, 1, 7)
  return s.flesh
}
/** A mouth that opens toward +z, about a metre wide. */
function jaws(s: Sculptor, lip: Rgb, teeth: number, limb: Limb = TRUNK) {
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2,
      b = ((i + 1) / 12) * Math.PI * 2
    s.tube(
      [Math.cos(a) * 0.46, Math.sin(a) * 0.4, 0.05],
      [Math.cos(b) * 0.46, Math.sin(b) * 0.4, 0.05],
      0.09,
      0.09,
      lip,
      limb,
      0.1,
      lip,
      6,
    )
  }
  s.ball([0, 0, 0], [0.42, 0.36, 0.05], INKY, limb, 0, 12)
  for (const side of [-1, 1])
    for (let i = 0; i < teeth; i++) {
      const a = side * (Math.PI / 2 + (i - (teeth - 1) / 2) * 0.42),
        x = Math.cos(a),
        y = Math.sin(a)
      s.tube(
        [x * 0.42, y * 0.36, 0.06],
        [x * 0.3, y * 0.24, 0.24 + (i % 2) * 0.07],
        0.06,
        0.004,
        WHITE,
        limb,
        0.15,
        WHITE,
        5,
      )
    }
}
/** A trap: a mouth on whatever it was stuck to, opening along +y. */
export function growTrap(coat: number): Flesh {
  const { skin, trunks } = coatOf(coat),
    mouth = new Sculptor(),
    { flesh } = mouth,
    a = rgb(skin)
  jaws(mouth, mix(a, RED, 0.35), 6)
  mouth.ball([0, 0, 0.06], [0.17, 0.12, 0.07], RED, LOOSE, 0.3, 9)
  mouth.ball([0, 0.02, 0.15], [0.12, 0.09, 0.06], PINK, LOOSE, 0.4, 8)
  for (const x of [-0.24, 0.24]) {
    mouth.ball([x, 0.5, 0.12], 0.1, WHITE, TRUNK, 0.3, 8)
    mouth.ball([x * 0.95, 0.5, 0.2], [0.045, 0.045, 0.03], INKY, TRUNK, 0, 6)
    mouth.tube(
      [x * 1.5, 0.58, 0.14],
      [x * 0.5, 0.52, 0.2],
      0.04,
      0.035,
      rgb(trunks),
      TRUNK,
    )
  }
  // Made facing us, and laid on its back.
  for (const list of [flesh.positions, flesh.normals])
    for (let i = 0; i < list.length; i += 3) {
      const y = list[i + 1]!
      list[i + 1] = list[i + 2]!
      list[i + 2] = -y
    }
  return flesh
}
/** A cube of jelly with somebody's lunch in it, a bit over a metre wide and knee-low to a giant. It looks where it is going. */
export function growCube(coat: number): Flesh {
  const s = new Sculptor(),
    { skin, trunks } = coatOf(coat),
    jelly = mix(rgb(skin), WHITE, 0.08)
  s.block(
    [0, 0.49, 0],
    [0.56, 0.47, 0.56],
    mix(jelly, INKY, 0.12),
    LOOSE,
    0.32,
    22,
    mix(jelly, WHITE, 0.45),
  )
  s.ball(
    [0, 0.05, 0],
    [0.72, 0.07, 0.72],
    mix(jelly, INKY, 0.3),
    TRUNK,
    0.2,
    14,
  )
  for (const x of [-0.24, 0.2]) {
    const r = x < 0 ? 0.15 : 0.11
    s.ball([x, 0.66, 0.5], r, WHITE, LOOSE, 0.3, 10)
    s.ball(
      [x * 0.95, 0.64, 0.5 + r * 0.8],
      [r * 0.45, r * 0.5, r * 0.35],
      INKY,
      LOOSE,
      0,
      7,
    )
  }
  s.tube(
    [-0.42, 0.86, 0.56],
    [-0.1, 0.77, 0.63],
    0.035,
    0.045,
    rgb(trunks),
    LOOSE,
  )
  s.tube(
    [0.07, 0.75, 0.63],
    [0.36, 0.84, 0.56],
    0.045,
    0.03,
    rgb(trunks),
    LOOSE,
  )
  s.ball([-0.02, 0.31, 0.55], [0.3, 0.1, 0.05], INKY, LOOSE, 0, 10)
  for (let i = 0; i < 5; i++)
    s.tube(
      [-0.22 + i * 0.1, 0.39, 0.58],
      [-0.22 + i * 0.1, 0.29 - (i % 2) * 0.03, 0.6],
      0.03,
      0.004,
      WHITE,
      LOOSE,
      0.1,
      WHITE,
      5,
    )
  // What did not get out of the way in time: a bone, a boot, and air.
  s.tube(
    [0.5, 0.35, -0.25],
    [0.54, 0.62, 0.08],
    0.035,
    0.035,
    WHITE,
    LOOSE,
    0.2,
  )
  for (const [y, z] of [
    [0.33, -0.28],
    [0.65, 0.11],
  ] as const)
    s.ball([0.53, y, z], 0.06, WHITE, LOOSE, 0.2, 6)
  s.ball([-0.54, 0.3, -0.05], [0.05, 0.09, 0.17], INKY, LOOSE, 0, 7)
  s.ball([-0.54, 0.45, -0.15], [0.05, 0.13, 0.08], rgb(trunks), LOOSE, 0.1, 7)
  for (let i = 0; i < 9; i++) {
    const t = i * 2.4
    s.ball(
      [Math.sin(t) * 0.42, 0.93 + (i % 3) * 0.015, Math.cos(t) * 0.4],
      0.045 + (i % 3) * 0.02,
      mix(jelly, WHITE, 0.7),
      LOOSE,
      0.6,
      6,
    )
  }
  return s.flesh
}
/** Jelly that has set: a metre wide each way and a metre thick, its top at nought, for whoever draws it to pull into shape. */
export function growSlab(coat: number, spring: boolean): Flesh {
  const s = new Sculptor(),
    { skin, trunks } = coatOf(coat),
    jelly = mix(rgb(skin), WHITE, 0.12),
    low = mix(jelly, INKY, 0.22),
    dot = spring ? PINK : rgb(trunks)
  s.ball([0, -0.5, 0], [1, 0.5, 1], low, TRUNK, 0.3, 18)
  s.ball(
    [0, -0.16, 0],
    [0.97, 0.16, 0.97],
    mix(jelly, WHITE, 0.3),
    LOOSE,
    0.45,
    18,
  )
  for (let i = 0; i < 9; i++) {
    const t = i * 0.698,
      l = 0.55 + ((i * 0.31) % 0.4)
    s.tube(
      [Math.sin(t) * 0.93, -0.2, Math.cos(t) * 0.93],
      [Math.sin(t) * 0.98, -l, Math.cos(t) * 0.98],
      0.11,
      0.05,
      jelly,
      LOOSE,
      0.4,
      jelly,
      6,
    )
  }
  for (let i = 0; i < 11; i++) {
    const t = i * 2.4,
      r = 0.2 + (i % 5) * 0.14
    s.ball(
      [Math.sin(t) * r, -0.03, Math.cos(t) * r],
      [0.06 + (i % 3) * 0.02, 0.05, 0.06 + (i % 3) * 0.02],
      i % 3 ? mix(jelly, WHITE, 0.7) : dot,
      LOOSE,
      0.6,
      6,
    )
  }
  return s.flesh
}
/** Your own arm, as you see it: the gun, and whatever has happened to it. Drawn a little smaller once there is a lot of it: there has to be something left to aim at. */
export function growOwnArm(
  taken: readonly string[],
  coat: number,
  weapon: WeaponId,
): Flesh {
  const s = new Sculptor(),
    skin = rgb(coatOf(coat).skin),
    extra = ranksOf(taken).get('spare-arm') ?? 0,
    k =
      Math.max(
        0.7,
        Math.min(1.25, 0.85 + 0.35 * (buildOf(taken).scale - 1) + 0.1),
      ) * (taken.length > 8 ? 0.84 : 1)
  s.from([0, 0, 0], k, () => {
    s.tube([0.05, -0.1, -0.6], [0, 0, -0.18], 0.13, 0.095, skin)
    growGun(s, weapon, skin, taken, TRUNK, 16)
  })
  for (let i = 0; i < extra; i++)
    s.from(
      [
        (i === 1 ? -0.62 : 0.24) - (i === 2 ? 0.02 : 0),
        i === 2 ? 0.22 : 0.05,
        0.05,
      ],
      0.62,
      () => {
        s.tube([0.1, -0.25, -0.6], [0, 0, -0.18], 0.13, 0.095, skin)
        growGun(s, weapon, skin, taken, TRUNK, 6)
      },
    )
  return s.flesh
}
