// Dennis, the other parent: a tall, narrow, thoroughly prepared person of no species his
// wife would recognise. Six legs that cannot settle, a chest that is a row of eight ribs in tune, a
// pouch with a lock on it, and pockets. He is built facing -z and stood in his corner afterwards.
import { Mold } from './mold'
import type { Lump } from './mold'
import type { Vec3 } from './math'
import { eyeball } from './mother'

export const D = {
  body: 0,
  neck: 1,
  head: 2,
  eye: 3,
  lid: 5,
  whisker: 7,
  mouth: 9,
  arm: 10,
  hand: 12,
  keyArm: 14,
  key: 15,
  rib: 16,
  pouch: 24,
  finger: 25,
  honker: 33,
  leg: 34,
  yolk: 40,
} as const
const MUSTARD = '#e8b73a',
  GOLD = '#f7d878',
  TEAL = '#1f8f96',
  AQUA = '#66d6d0',
  BRICK = '#c8553a',
  NIGHT = '#28445e'

/** In his own metres, before he is stood in his corner. */
export const POUCH: Vec3 = [0, 0.98, -0.24]
export const RIBS: readonly Vec3[] = Array.from({ length: 8 }, (_, i): Vec3 => [
  0,
  1.215 + i * 0.056,
  -0.155 + 0.003 * i,
])
export const D_SHOULDER: readonly Vec3[] = [
  [-0.2, 1.6, 0],
  [0.2, 1.6, 0],
]
export const KEY_ROOT: Vec3 = [0.17, 1.3, 0.02]
export const NECK: Vec3 = [0, 1.7, 0.02]
export const HIPS: readonly Vec3[] = [
  [-0.13, 0.66, -0.06],
  [-0.16, 0.66, 0.04],
  [-0.12, 0.66, 0.14],
  [0.13, 0.66, -0.06],
  [0.16, 0.66, 0.04],
  [0.12, 0.66, 0.14],
]
export const FEET: readonly Vec3[] = [
  [-0.36, 0.03, -0.2],
  [-0.46, 0.03, 0.06],
  [-0.32, 0.03, 0.3],
  [0.36, 0.03, -0.2],
  [0.46, 0.03, 0.06],
  [0.32, 0.03, 0.3],
]

export function dennis(): Mold {
  const m = new Mold(),
    skin = (l: Lump): Lump => ({ flesh: 0.55, shine: 0.45, give: 0.8, ...l })
  m.on(D.body).soft(
    (
      [
        { at: [0, 0.7, 0.04], r: [0.2, 0.13, 0.19], color: TEAL, k: 0.08 },
        { at: [0, 0.96, 0.03], r: [0.19, 0.24, 0.14], color: MUSTARD, k: 0.1 },
        { at: [0, 1.38, 0.03], r: [0.185, 0.3, 0.125], color: MUSTARD, k: 0.1 },
        {
          at: [-0.12, 1.6, 0.02],
          to: [-0.21, 1.6, 0],
          r: 0.07,
          end: 0.055,
          color: TEAL,
          k: 0.06,
        },
        {
          at: [0.12, 1.6, 0.02],
          to: [0.21, 1.6, 0],
          r: 0.07,
          end: 0.055,
          color: TEAL,
          k: 0.06,
        },
        { at: [0, 1.66, 0.02], r: 0.085, color: TEAL, k: 0.06 },
        { at: [0.15, 1.3, 0.02], r: 0.06, color: BRICK, k: 0.05 },
        // Stripes round the back of him.
        ...[0.9, 1.06, 1.22, 1.38, 1.54].map((y): Lump => ({
          at: [0, y, 0.115],
          r: [0.155, 0.026, 0.055],
          color: BRICK,
          k: 0.025,
        })),
        // The rim of his pouch.
        ...Array.from({ length: 10 }, (_, i): Lump => {
          const a = (i / 10) * Math.PI * 2
          return {
            at: [Math.sin(a) * 0.155, 0.99 + Math.cos(a) * 0.145, -0.125],
            r: 0.032,
            color: BRICK,
            k: 0.03,
          }
        }),
      ] satisfies Lump[]
    ).map(skin),
    0.03,
  )
  // What he brought: a strap, a bag for a week, a flask, a second flask, and a camera.
  m.pipe(
    [
      [-0.17, 1.62, -0.07],
      [-0.03, 1.4, -0.165],
      [0.12, 1.16, -0.15],
      [0.215, 0.98, -0.02],
      [0.17, 1.1, 0.15],
      [-0.03, 1.42, 0.17],
      [-0.16, 1.63, 0.07],
    ],
    0.013,
    { color: NIGHT, shine: 0.3, sides: 6 },
  )
  m.box([0.3, 0.9, 0.05], [0.13, 0.22, 0.27], {
    color: '#3f6fae',
    round: 0.03,
    shine: 0.3,
  })
    .box([0.3, 1.005, 0.05], [0.145, 0.05, 0.285], {
      color: '#2f5488',
      round: 0.015,
    })
    .box([0.375, 0.93, 0.05], [0.02, 0.06, 0.05], {
      color: '#ffd45c',
      round: 0.006,
      shine: 0.9,
    })
  m.lathe(
    [0.29, 1.01, 0.12],
    [
      [0.03, 0],
      [0.034, 0.08],
      [0.034, 0.08],
      [0.024, 0.085],
      [0.024, 0.115],
      [0.001, 0.12],
    ],
    { color: '#e8455a', shine: 1, sides: 12 },
  ).lathe(
    [0.31, 1.01, -0.03],
    [
      [0.026, 0],
      [0.028, 0.06],
      [0.018, 0.066],
      [0.018, 0.09],
      [0.001, 0.095],
    ],
    { color: '#8adf6a', shine: 1, sides: 12 },
  )
  m.pipe(
    [
      [0.25, 1.02, 0.03],
      [0.24, 1.09, 0.02],
      [0.29, 1.12, 0.04],
    ],
    [0.022, 0.024, 0.02],
    { color: '#ffd9e0', sides: 8 },
  )
  // Pockets, which may or may not be anatomical.
  m.soft(
    (
      [
        {
          at: [-0.175, 1.02, -0.04],
          r: [0.05, 0.065, 0.055],
          color: GOLD,
          k: 0.02,
        },
        {
          at: [-0.185, 1.075, -0.055],
          r: [0.055, 0.014, 0.06],
          color: BRICK,
          k: 0.015,
        },
        {
          at: [-0.165, 0.85, -0.05],
          r: [0.045, 0.05, 0.05],
          color: GOLD,
          k: 0.02,
        },
        {
          at: [-0.175, 0.893, -0.06],
          r: [0.05, 0.012, 0.055],
          color: BRICK,
          k: 0.015,
        },
      ] satisfies Lump[]
    ).map(skin),
    0.018,
  )

  m.on(D.neck).hose([0.062, 0.05, 0.046, 0.052], {
    color: MUSTARD,
    bands: [TEAL, 7],
    flesh: 0.4,
    shine: 0.5,
    sides: 10,
    rows: 28,
  })
  m.on(D.head).soft(
    (
      [
        { at: [0, 0.03, 0], r: [0.1, 0.085, 0.1], color: MUSTARD, k: 0.05 },
        { at: [0, -0.005, -0.1], r: [0.07, 0.05, 0.075], color: GOLD, k: 0.05 },
        {
          at: [-0.05, 0.05, -0.01],
          to: [-0.165, 0.1, -0.03],
          r: 0.045,
          end: 0.055,
          color: MUSTARD,
          k: 0.05,
        },
        {
          at: [0.05, 0.05, -0.01],
          to: [0.165, 0.1, -0.03],
          r: 0.045,
          end: 0.055,
          color: MUSTARD,
          k: 0.05,
        },
        {
          at: [-0.03, 0.1, 0.05],
          to: [-0.05, 0.17, 0.09],
          r: 0.02,
          end: 0.012,
          color: BRICK,
          k: 0.03,
        },
        {
          at: [0.03, 0.1, 0.05],
          to: [0.05, 0.17, 0.09],
          r: 0.02,
          end: 0.012,
          color: BRICK,
          k: 0.03,
        },
        {
          at: [0, 0.11, 0.04],
          to: [0, 0.2, 0.09],
          r: 0.024,
          end: 0.014,
          color: BRICK,
          k: 0.03,
        },
      ] satisfies Lump[]
    ).map(skin),
    0.022,
  )
  // A visitor's band, worn as a hat, since nobody told him.
  m.lathe(
    [0, 0.085, 0.005],
    [
      [0.078, 0],
      [0.084, 0],
      [0.084, 0],
      [0.08, 0.035],
      [0.08, 0.035],
      [0.074, 0.035],
    ],
    { color: '#ffffff', shine: 0.6, sides: 18, axis: [0, 1, 0.25] },
  )
  for (let i = 0; i < 2; i++) {
    eyeball(m.on(D.eye + i), 0.088, '#f0563c')
    m.on(D.lid + i).ball([0, 0, 0], 0.097, {
      color: TEAL,
      flesh: 0.5,
      shine: 0.5,
      sides: 16,
      from: 0.5,
      until: 1,
    })
    m.on(D.whisker + i).hose([0.022, 0.026, 0.018, 0.005], {
      color: BRICK,
      shine: 0.5,
      flesh: 0.3,
      sides: 7,
      rows: 10,
    })
    m.on(D.arm + i).hose([0.045, 0.032, 0.028, 0.026], {
      color: MUSTARD,
      bands: [TEAL, 5],
      flesh: 0.4,
      shine: 0.5,
      sides: 8,
      rows: 20,
    })
    m.on(D.hand + i).soft(
      (
        [
          {
            at: [0, 0.03, 0],
            r: [0.038, 0.045, 0.024],
            color: MUSTARD,
            k: 0.02,
          },
          ...[-1, 0, 1].map((x): Lump => ({
            at: [x * 0.022, 0.065, 0],
            to: [x * 0.045, 0.135, -0.012],
            r: 0.013,
            end: 0.017,
            color: x ? TEAL : MUSTARD,
            k: 0.015,
          })),
          {
            at: [-0.032, 0.02, 0],
            to: [-0.07, 0.05, -0.012],
            r: 0.013,
            end: 0.017,
            color: TEAL,
            k: 0.015,
          },
        ] satisfies Lump[]
      ).map(skin),
      0.0145,
    )
  }
  m.on(D.mouth).ball([0, 0, 0], [1, 1, 0.3], {
    color: '#5a1f2a',
    shine: 0.3,
    sides: 12,
    ink: false,
  })
  // The arm with the odd finger on it.
  m.on(D.keyArm).hose([0.036, 0.026, 0.024], {
    color: BRICK,
    flesh: 0.5,
    shine: 0.6,
    sides: 8,
    rows: 12,
    bands: [GOLD, 5],
  })
  const curl: Vec3[] = []
  for (let i = 0; i <= 30; i++) {
    const t = i / 30,
      a = t * Math.PI * 4.2,
      r = 0.052 * (1 - t * 0.82)
    curl.push([Math.cos(a) * r, Math.sin(a) * r, -0.05 - t * 0.03])
  }
  m.on(D.key).pipe(
    [[0, 0, 0.02], [0.02, 0, -0.02], ...curl],
    [0.022, 0.018, ...curl.map((_, i) => 0.0125 - i * 0.0001)],
    { color: GOLD, shine: 0.9, sides: 7, flesh: 0.2 },
  )
  // Eight ribs, longest at the bottom, each with its number of dots.
  RIBS.forEach((_, i) => {
    const w = 0.158 - i * 0.0085,
      arc: Vec3[] = []
    for (let k = -5; k <= 5; k++) {
      const a = (k / 5) * 1.18
      arc.push([
        Math.sin(a) * w,
        -0.016 * Math.cos(a * 1.3),
        0.115 - Math.cos(a) * 0.125,
      ])
    }
    m.on(D.rib + i).pipe(arc, 0.019, {
      color: i % 2 ? AQUA : '#b8f0e4',
      shine: 1,
      sides: 8,
      flesh: 0.1,
    })
    for (let k = 0; k <= i; k++) {
      const a = (k - i / 2) * 0.17
      m.ball(
        [
          Math.sin(a) * (w + 0.004),
          -0.014 * Math.cos(a),
          0.115 - Math.cos(a) * 0.1255 - 0.0185,
        ],
        0.0062,
        { color: '#3a1a4a', sides: 6, ink: false },
      )
    }
  })
  m.on(D.pouch).soft(
    [
      {
        at: [0, 0, 0.06],
        r: [0.15, 0.15, 0.15],
        color: '#ff9e3d',
        k: 0.05,
        glow: 0.12,
      },
      {
        at: [0, -0.05, 0.02],
        r: [0.135, 0.1, 0.13],
        color: '#ffc36a',
        k: 0.06,
        glow: 0.12,
      },
    ].map((l) => ({ flesh: 1, shine: 1, give: 0.5, ...l }) as Lump),
    0.03,
  )
  // Eight little fingers, laced over it.
  for (let i = 0; i < 8; i++)
    m.on(D.finger + i).pipe(
      [
        [0, 0, 0],
        [0, 0.05, -0.028],
        [0, 0.11, -0.042],
        [0, 0.17, -0.036],
        [0, 0.205, -0.012],
      ],
      [0.019, 0.016, 0.015, 0.014, 0.011],
      { color: i % 2 ? TEAL : BRICK, flesh: 0.4, shine: 0.7, sides: 7 },
    )
  // His nose is a horn, in the sense that it can be honked.
  m.on(D.honker).soft(
    [
      {
        at: [0, 0, -0.018],
        r: 0.036,
        color: '#ff4f5e',
        k: 0.02,
        shine: 1,
        flesh: 0.2,
      },
      { at: [0, 0.004, 0.02], r: 0.022, color: BRICK, k: 0.03 },
    ],
    0.013,
  )
  for (let i = 0; i < 6; i++)
    m.on(D.leg + i).hose([0.042, 0.03, 0.022, 0.018, 0.038], {
      color: MUSTARD,
      bands: [TEAL, 4],
      flesh: 0.3,
      shine: 0.5,
      sides: 7,
      rows: 16,
    })
  // What shows through the pouch while something is in it.
  m.on(D.yolk).ball([0, 0, 0], [0.105, 0.125, 0.09], {
    color: '#ffe9a0',
    glow: 0.5,
    shine: 1,
    sides: 12,
    ink: false,
  })
  return m
}
