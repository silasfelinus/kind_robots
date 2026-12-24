// What gets carried about: the egg, the vessel, the machine and its missing heart, whatever
// the last midwife left in there, the babies, and the gloves, which have too many fingers.
import { KIND, Mold } from './mold'
import type { Lump } from './mold'
import { WORDS, dots } from './glyphs'
import { EGG_SONG, Pen } from './sheets'
import type { Vec3 } from './math'

export const G = {
  eggLow: 0,
  eggTop: 1,
  eggIn: 2,
  eggSong: 3,
  jar: 6,
  jarLid: 7,
  tally: 8,
  machine: 9,
  blade: 10,
  socket: 11,
  gauge: 12,
  jug: 13,
  slurry: 14,
  cap: 15,
  lever: 16,
  fuse: 18,
  badge: 19,
  keys: 20,
  small: 21,
  sandwich: 22,
  snack: 23,
  trolley: 24,
  legs: 25,
  cert: 27,
  clutch: 28,
  count: 40,
} as const
export const JUNK = ['badge', 'keys', 'small', 'sandwich'] as const
export type Junk = (typeof JUNK)[number]
const CREAM = '#fff0cf',
  BRASS = '#d9a441',
  RED = '#e2455a',
  PLUM = '#7a3f8f',
  NIGHT = '#2a2140',
  STEEL = '#b9c3d0'
/** An egg's outline, a unit high: wider below the middle. */
const shell = (
  from: number,
  until: number,
  n = 9,
): (readonly [number, number])[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = from + ((until - from) * i) / n,
      a = t * Math.PI
    return [
      t <= 0 || t >= 1
        ? 0.0001
        : Math.sin(a) * (0.118 - 0.012 * (1 - Math.cos(a))),
      -Math.cos(a) * (t > 0.5 ? 0.165 : 0.135),
    ] as const
  })
/** Along the crack: up and down like teeth. */
function toothed(m: Mold, part: number, low: boolean) {
  const from = m.mesh.positions.length
  m.on(part).lathe([0, 0, 0], low ? shell(0, 0.56) : shell(0.56, 1), {
    color: '#f4e4b0',
    shine: 0.9,
    sides: 24,
    flesh: 0.25,
  })
  const edge = -Math.cos(0.56 * Math.PI) * 0.165,
    p = m.mesh.positions
  for (let i = from; i < p.length; i += 3)
    if (Math.abs(p[i + 1]! - edge) < 1e-4) {
      const a = Math.atan2(p[i + 2]!, p[i]!)
      p[i + 1] =
        p[i + 1]! + (Math.round((a / (Math.PI * 2)) * 24) % 2 ? 0.014 : -0.014)
    }
}

export function things(): Mold {
  const m = new Mold()
  toothed(m, G.eggLow, true)
  toothed(m, G.eggTop, false)
  for (const [part, spots] of [
    [
      G.eggLow,
      [
        [0.4, -0.05, 0.022],
        [2.2, -0.08, 0.016],
        [3.9, -0.03, 0.026],
        [5.2, -0.09, 0.02],
      ],
    ],
    [
      G.eggTop,
      [
        [1.1, 0.07, 0.02],
        [2.9, 0.11, 0.014],
        [4.6, 0.06, 0.018],
      ],
    ],
  ] as const)
    for (const [a, y, r] of spots) {
      const w =
        0.118 * Math.sqrt(Math.max(0, 1 - (y / (y > 0 ? 0.165 : 0.135)) ** 2)) -
        0.004
      m.on(part).ball([Math.sin(a) * w, y, Math.cos(a) * w], [r, r, r], {
        color: '#c98be0',
        shine: 0.9,
        sides: 8,
        ink: false,
        flesh: 0.4,
      })
    }
  m.on(G.eggIn).ball([0, 0.012, 0], [0.098, 0.115, 0.098], {
    color: '#ffb0d0',
    glow: 0.45,
    flesh: 1,
    shine: 1,
    sides: 14,
    ink: false,
  })
  // The egg's three notes, written round it once it is ripe, as they are on the sheets.
  EGG_SONG.forEach((n, i) => {
    m.on(G.eggSong + i)
    const y = -0.055 + i * 0.062,
      w = 0.119 * Math.sqrt(Math.max(0, 1 - (y / (y > 0 ? 0.165 : 0.135)) ** 2))
    for (let side = 0; side < 3; side++) {
      const yaw = (side * Math.PI * 2) / 3 + Math.PI,
        c = Math.cos(yaw),
        s = Math.sin(yaw)
      for (const [x, k] of dots(n)) {
        const a = x * 0.24,
          h = y + k * 0.024
        m.ball(
          [
            (s * Math.cos(a) + c * Math.sin(a)) * w,
            h,
            (c * Math.cos(a) - s * Math.sin(a)) * w,
          ],
          0.0062,
          { color: PLUM, sides: 6, ink: false, glow: 0.05 },
        )
      }
    }
    m.lathe(
      [0, y - 0.03, 0],
      [
        [w + 0.0015, -0.002],
        [w + 0.003, 0],
        [w + 0.0015, 0.002],
      ],
      { color: PLUM, sides: 24, ink: false },
    )
  })

  // The Offspring Containment Vessel, and an optimistic warning about its contents.
  m.on(G.jar)
    .lathe(
      [0, 0, 0],
      [
        [0.001, 0.004],
        [0.165, 0.004],
        [0.165, 0.004],
        [0.175, 0.0],
        [0.18, 0.03],
        [0.165, 0.045],
      ],
      { color: BRASS, shine: 1, sides: 22 },
    )
    .lathe(
      [0, 0.33, 0],
      [
        [0.178, 0],
        [0.192, 0.006],
        [0.192, 0.022],
        [0.178, 0.028],
        [0.17, 0.016],
        [0.17, 0.004],
      ],
      { color: BRASS, shine: 1, sides: 22 },
    )
  for (const s of [-1, 1])
    m.pipe(
      [
        [s * 0.178, 0.3, 0],
        [s * 0.24, 0.27, 0],
        [s * 0.235, 0.17, 0],
        [s * 0.172, 0.13, 0],
      ],
      0.012,
      { color: RED, shine: 0.9, sides: 7 },
    )
  m.box([0, 0.105, -0.176], [0.17, 0.1, 0.008], {
    color: CREAM,
    round: 0.006,
    ink: false,
  })
  m.onSheet([-0.042, 0.105, -0.181], [1, 0, 0], [0, 1, 0])
  new Pen(m, 0, 0, 0.032).word('baby', NIGHT, 2)
  new Pen(m, 0.084, 0, 0.032).word('wait', RED, 2)
  m.on(G.jarLid).lathe(
    [0, 0, 0],
    [
      [0.001, 0.0],
      [0.185, 0.0],
      [0.198, 0.006],
      [0.198, 0.024],
      [0.15, 0.042],
      [0.05, 0.052],
      [0.022, 0.052],
      [0.016, 0.07],
      [0.034, 0.09],
      [0.001, 0.105],
    ],
    { color: RED, shine: 0.9, sides: 22 },
  )
  m.on(G.tally).lathe(
    [0, 0, 0],
    [
      [0.046, 0],
      [0.05, 0.004],
      [0.046, 0.01],
      [0.001, 0.01],
    ],
    { color: '#1c2a28', axis: [0, 0, -1], sides: 16 },
  )

  // The Remixer: chrome, a dial, and four little rubber feet. It has never been anything but a kitchen appliance.
  m.on(G.machine).lathe(
    [0, 0, 0],
    [
      [0.001, 0],
      [0.19, 0],
      [0.2, 0.02],
      [0.185, 0.1],
      [0.135, 0.19],
      [0.125, 0.215],
      [0.125, 0.215],
      [0.1, 0.22],
      [0.001, 0.22],
    ],
    { color: STEEL, shine: 1, sides: 4 * 6, lobes: [4, 0.045] },
  )
  m.box([0, 0.075, -0.188], [0.21, 0.085, 0.02], {
    color: NIGHT,
    round: 0.012,
    shine: 0.9,
  })
  for (let i = 0; i < 5; i++)
    m.box([-0.076 + i * 0.038, 0.062, -0.201], [0.026, 0.022, 0.012], {
      color: ['#ff5f6d', '#ffd45c', '#9adf5a', '#4a9ff0', '#e070d8'][i]!,
      round: 0.005,
      shine: 1,
      ink: false,
    })
  for (const [x, z] of [
    [-0.13, -0.13],
    [0.13, -0.13],
    [-0.13, 0.13],
    [0.13, 0.13],
  ] as const)
    m.ball([x, 0.002, z], 0.022, { color: NIGHT, sides: 7, ink: false })
  m.lathe(
    [0, 0.155, 0],
    [
      [0.158, 0],
      [0.166, 0.006],
      [0.158, 0.012],
    ],
    { color: RED, sides: 24, lobes: [4, 0.045], ink: false },
  )
  m.on(G.blade)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    m.pipe(
      [
        [0, 0.02, 0],
        [Math.cos(a) * 0.04, 0.026 + (i % 2) * 0.012, Math.sin(a) * 0.04],
        [
          Math.cos(a + 0.35) * 0.082,
          0.02 + (i % 2) * 0.034,
          Math.sin(a + 0.35) * 0.082,
        ],
      ],
      [0.011, 0.01, 0.004],
      { color: '#ffb0d8', shine: 1, sides: 6, flesh: 0.4 },
    )
  }
  m.ball([0, 0.022, 0], 0.02, { color: '#ff7fa0', shine: 1, sides: 8 })
  // Where its heart goes: a hole the shape of one.
  m.on(G.socket).lathe(
    [0, 0, 0],
    [
      [0.075, 0],
      [0.088, 0.006],
      [0.088, 0.026],
      [0.07, 0.03],
      [0.064, 0.012],
      [0.001, 0.006],
    ],
    {
      color: PLUM,
      axis: [0, 0, -1],
      sides: 18,
      flesh: 0.7,
      shine: 0.9,
      lobes: [2, 0.12],
    },
  )
  m.on(G.gauge).lathe(
    [0, 0, 0],
    [
      [0.001, 0],
      [0.034, 0],
      [0.036, 0.008],
      [0.028, 0.02],
      [0.001, 0.024],
    ],
    { color: '#ffffff', axis: [0, 0, -1], sides: 14, shine: 1 },
  )
  m.on(G.jug)
    .lathe(
      [0, 0, 0],
      [
        [0.098, 0],
        [0.112, 0.004],
        [0.112, 0.028],
        [0.098, 0.034],
      ],
      { color: RED, shine: 0.9, sides: 22 },
    )
    .pipe(
      [
        [0.128, 0.31, 0],
        [0.215, 0.29, 0],
        [0.205, 0.13, 0],
        [0.112, 0.075, 0],
      ],
      0.015,
      { color: RED, shine: 1, sides: 8 },
    )
    .lathe(
      [0, 0.345, 0],
      [
        [0.14, 0],
        [0.145, 0.004],
        [0.14, 0.008],
      ],
      { color: '#e8f8fa', sides: 22, ink: false, shine: 1 },
    )
  m.on(G.slurry).lathe(
    [0, 0, 0],
    [
      [0.001, 0],
      [0.095, 0],
      [0.128, 1],
      [0.128, 1],
      [0.05, 1.05],
      [0.001, 1.06],
    ],
    { color: '#ff7fc0', glow: 0.25, shine: 1, flesh: 1, sides: 18, ink: false },
  )
  m.on(G.cap).lathe(
    [0, 0, 0],
    [
      [0.001, 0],
      [0.142, 0],
      [0.15, 0.008],
      [0.142, 0.03],
      [0.04, 0.036],
      [0.036, 0.06],
      [0.001, 0.064],
    ],
    { color: NIGHT, shine: 0.9, sides: 20 },
  )
  for (let i = 0; i < 2; i++)
    m.on(G.lever + i)
      .pipe(
        [
          [0, 0, 0],
          [0, 0.005, -0.1],
          [0, 0.0, -0.165],
        ],
        [0.014, 0.012, 0.012],
        { color: STEEL, shine: 1, sides: 8 },
      )
      .ball([0, 0, -0.185], 0.036, { color: RED, shine: 1, sides: 12 })
  // The fuse is an organ. It is not clear whose.
  m.on(G.fuse).soft(
    (
      [
        { at: [-0.022, 0.012, 0], r: 0.046, color: '#e2355a', k: 0.03 },
        { at: [0.026, 0.006, 0], r: 0.05, color: '#ff5f7c', k: 0.03 },
        { at: [0, -0.044, 0], r: 0.03, color: '#c8264a', k: 0.03 },
        {
          at: [-0.018, 0.05, 0],
          to: [-0.034, 0.088, 0.006],
          r: 0.014,
          end: 0.016,
          color: '#ffb0a0',
          k: 0.015,
        },
        {
          at: [0.022, 0.048, 0],
          to: [0.03, 0.092, -0.006],
          r: 0.016,
          end: 0.018,
          color: '#8ab0ff',
          k: 0.015,
        },
      ] satisfies Lump[]
    ).map((l) => ({ flesh: 1, shine: 1, give: 0, ...l })),
    0.0135,
  )
  // Left behind by others.
  m.on(G.badge)
    .box([0, 0, 0], [0.095, 0.065, 0.008], {
      color: '#ffffff',
      round: 0.008,
      shine: 0.8,
    })
    .box([0, 0.042, 0], [0.03, 0.018, 0.012], { color: STEEL, round: 0.004 })
  m.onSheet([0, 0, -0.0045], [1, 0, 0], [0, 1, 0])
    .fill(
      [
        [-0.044, 0.012],
        [0.044, 0.012],
        [0.044, 0.029],
        [-0.044, 0.029],
      ],
      '#f08a3c',
    )
    .over(0.0003)
  new Pen(m, -0.022, -0.01, 0.017).word('you', NIGHT, 2)
  new Pen(m, 0.022, -0.01, 0.015).word('before', RED, 2)
  m.on(G.keys).lathe(
    [0, 0.02, 0],
    [
      [0.026, -0.003],
      [0.03, 0],
      [0.026, 0.003],
    ],
    { color: BRASS, axis: [0, 0, 1], sides: 14, shine: 1 },
  )
  for (let i = 0; i < 4; i++) {
    const a = -2.3 + i * 0.5
    m.pipe(
      [
        [Math.cos(a) * 0.028, 0.02 + Math.sin(a) * 0.028, 0],
        [Math.cos(a) * 0.075, 0.02 + Math.sin(a) * 0.075, 0.004 * i],
      ],
      0.006,
      {
        color: ['#d9a441', '#b9c3d0', '#ff9a3c', '#8adf6a'][i]!,
        shine: 1,
        sides: 6,
      },
    )
  }
  m.on(G.small).soft(
    [
      {
        at: [0, -0.03, 0],
        to: [0, 0.01, 0],
        r: 0.012,
        color: '#7a3f8f',
        k: 0.01,
      },
      {
        at: [-0.009, 0.02, 0.01],
        to: [-0.016, 0.034, 0.055],
        r: 0.009,
        color: CREAM,
        k: 0.008,
      },
      {
        at: [0.009, 0.02, 0.01],
        to: [0.016, 0.034, 0.055],
        r: 0.009,
        color: CREAM,
        k: 0.008,
      },
    ].map((l) => ({ flesh: 0, shine: 0.8, give: 0, ...l }) as Lump),
    0.009,
  )
  const loaf = (part: number, bright: boolean) => {
    m.on(part)
      .box([0, 0.018, 0], [0.12, 0.022, 0.1], {
        color: '#d8a050',
        round: 0.01,
        shine: 0.2,
      })
      .box([0, -0.018, 0], [0.12, 0.022, 0.1], {
        color: '#d8a050',
        round: 0.01,
        shine: 0.2,
      })
      .box([0, 0, 0], [0.132, 0.01, 0.112], {
        color: bright ? '#8dff4a' : '#6fae3a',
        round: 0.004,
        glow: bright ? 0.5 : 0,
        ink: false,
      })
    m.ball([0.045, 0.034, -0.02], 0.012, { color: '#ffffff', sides: 8 })
      .ball([0.047, 0.036, -0.031], 0.005, {
        color: '#1c0f26',
        sides: 6,
        ink: false,
      })
      .ball([0.015, 0.034, -0.03], 0.014, { color: '#ffffff', sides: 8 })
      .ball([0.017, 0.036, -0.043], 0.006, {
        color: '#1c0f26',
        sides: 6,
        ink: false,
      })
  }
  loaf(G.sandwich, false)
  loaf(G.snack, true)
  // Its trolley.
  m.on(G.trolley).lathe(
    [0, 0, 0],
    [
      [0.2, -0.03],
      [0.215, -0.02],
      [0.215, 0],
      [0.19, 0.0],
      [0.19, -0.012],
      [0.001, -0.012],
    ],
    { color: STEEL, shine: 1, sides: 22 },
  )
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4
    m.pipe(
      [
        [Math.cos(a) * 0.16, -0.02, Math.sin(a) * 0.16],
        [Math.cos(a) * 0.1, -0.3, Math.sin(a) * 0.1],
        [Math.cos(a) * 0.19, -0.56, Math.sin(a) * 0.19],
      ],
      0.013,
      { color: BRASS, shine: 1, sides: 7 },
    ).ball([Math.cos(a) * 0.19, -0.572, Math.sin(a) * 0.19], 0.026, {
      color: NIGHT,
      sides: 8,
    })
  }
  // Legs, for something that was not an egg.
  for (let i = 0; i < 2; i++) {
    m.on(G.legs + i)
    for (const s of [-1, 1])
      m.pipe(
        [
          [s * 0.035, -0.02, 0],
          [s * 0.05, -0.07, -0.01],
          [s * 0.04, -0.12, 0.0],
          [s * 0.045, -0.125, -0.035],
        ],
        [0.01, 0.009, 0.01, 0.013],
        { color: '#ff9ad0', sides: 6, flesh: 0.6 },
      )
  }
  // Proof.
  m.on(G.cert).box([0, 0, 0.004], [0.36, 0.27, 0.008], {
    color: BRASS,
    round: 0.004,
    shine: 1,
  })
  m.onSheet([0, 0, -0.001], [1, 0, 0], [0, 1, 0])
    .fill(
      [
        [-0.165, -0.12],
        [0.165, -0.12],
        [0.165, 0.12],
        [-0.165, 0.12],
      ],
      CREAM,
    )
    .over(0.0005)
    .line(
      [
        [-0.155, -0.11],
        [0.155, -0.11],
        [0.155, 0.11],
        [-0.155, 0.11],
      ],
      0.004,
      '#c8264a',
      0,
      true,
    )
  ;(['you', 'right', 'mother', 'baby', 'thanks'] as const).forEach((w, i) =>
    new Pen(m, -0.11 + i * 0.055, 0.055, 0.021).word(w, NIGHT, 2),
  )
  for (const y of [0.01, -0.02])
    m.line(
      [
        [-0.12, y],
        [-0.06, y + 0.004],
        [0, y - 0.003],
        [0.07, y + 0.004],
        [0.12, y],
      ],
      0.004,
      '#8a7a9a',
    )
  m.disc([0.1, -0.072], 0.028, '#e2355a', 0, 14).over(0.0003)
  new Pen(m, 0.1, -0.072, 0.016).word('being', '#ffffff', 2)
  m.line(
    [
      [-0.13, -0.075],
      [-0.1, -0.055],
      [-0.09, -0.09],
      [-0.06, -0.06],
      [-0.05, -0.085],
      [-0.01, -0.07],
    ],
    0.004,
    NIGHT,
  )
  // The clutch: eleven smaller eggs in a hurry.
  for (let i = 0; i < 11; i++)
    m.on(G.clutch + i)
      .lathe(
        [0, 0, 0],
        [
          [0.0001, -0.075],
          [0.035, -0.066],
          [0.058, -0.032],
          [0.06, 0.0],
          [0.05, 0.04],
          [0.03, 0.072],
          [0.0001, 0.086],
        ],
        {
          color: ['#f4e4b0', '#c8f0d8', '#ffd0dc', '#d8d0ff'][i % 4]!,
          shine: 1,
          sides: 10,
          flesh: 0.3,
        },
      )
      .ball([0.02, 0.03, -0.046], 0.011, {
        color: '#c98be0',
        sides: 6,
        ink: false,
      })
  void WORDS
  return m
}

/** Seen through: the vessel's wall and the machine's jug. */
export function glass(): Mold {
  const m = new Mold(),
    clear = {
      color: '#dff8ff',
      shine: 1,
      sides: 26,
      kind: KIND.glass,
      ink: false,
    } as const
  m.on(0).lathe(
    [0, 0, 0],
    [
      [0.165, 0.04],
      [0.172, 0.1],
      [0.172, 0.33],
    ],
    clear,
  )
  m.on(1).lathe(
    [0, 0, 0],
    [
      [0.102, 0.03],
      [0.14, 0.345],
      [0.15, 0.352],
    ],
    clear,
  )
  return m
}

/** Seven kinds of part to a baby, and six babies to a mesh. */
export const B = {
  each: 7,
  body: 0,
  eyes: 1,
  lid: 2,
  feetA: 3,
  feetB: 4,
  arms: 5,
  wrap: 6,
  per: 6,
} as const
const SKINS = [
  '#ff8ac0',
  '#ffa86a',
  '#8ad8f0',
  '#b8e06a',
  '#c8a0ff',
  '#ffd45c',
  '#ff9a9a',
]
export function babies(kind: number): Mold {
  const m = new Mold()
  for (let i = 0; i < B.per; i++) {
    const p = i * B.each,
      skin = SKINS[(i + kind * 3) % SKINS.length]!,
      tall = (i + kind) % 3,
      eyes = ((i * 2 + kind) % 3) + 1,
      soft = (l: Lump): Lump => ({ flesh: 0.8, shine: 0.7, give: 0, ...l })
    m.on(p + B.body).soft(
      (
        [
          {
            at: [0, 0.05, 0],
            r:
              tall === 1
                ? [0.044, 0.062, 0.042]
                : tall === 2
                  ? [0.06, 0.044, 0.052]
                  : [0.05, 0.05, 0.048],
            color: skin,
            k: 0.02,
          },
          {
            at: [0, 0.036, -0.026],
            r: [0.034, 0.024, 0.022],
            color: '#fff0dc',
            k: 0.02,
          },
          {
            at: [-0.022, 0.092, 0.004],
            to: [-0.034, 0.122, 0.01],
            r: 0.01,
            end: 0.013,
            color: skin,
            k: 0.012,
          },
          {
            at: [0.022, 0.092, 0.004],
            to: [0.034, 0.122, 0.01],
            r: 0.01,
            end: 0.013,
            color: skin,
            k: 0.012,
          },
          {
            at: [0, 0.046, 0.046],
            to: [0.01, 0.058, 0.078],
            r: 0.014,
            end: 0.007,
            color: skin,
            k: 0.015,
          },
        ] satisfies Lump[]
      ).map(soft),
      0.0158,
    )
    // A smile with one tooth in it.
    m.ball([0, 0.037, tall === 2 ? -0.054 : -0.046], [0.02, 0.01, 0.006], {
      color: '#5a1430',
      sides: 10,
      ink: false,
    }).box([0.006, 0.042, tall === 2 ? -0.06 : -0.052], [0.008, 0.007, 0.004], {
      color: '#ffffff',
      round: 0.001,
      ink: false,
    })
    const at: Vec3[] =
        eyes === 1
          ? [[0, 0.07, -0.036]]
          : eyes === 2
            ? [
                [-0.022, 0.074, -0.034],
                [0.022, 0.074, -0.034],
              ]
            : [
                [-0.028, 0.07, -0.03],
                [0.028, 0.07, -0.03],
                [0, 0.092, -0.028],
              ],
      r = eyes === 1 ? 0.027 : eyes === 2 ? 0.019 : 0.016
    for (const a of at) {
      m.on(p + B.eyes)
        .ball(a, r, { color: '#ffffff', shine: 1, sides: 10 })
        .ball([a[0], a[1], a[2] - r * 0.62], [r * 0.55, r * 0.55, r * 0.44], {
          color: '#1c0f26',
          shine: 1,
          sides: 8,
          ink: false,
        })
        .ball([a[0] + r * 0.2, a[1] + r * 0.25, a[2] - r * 0.98], r * 0.16, {
          color: '#ffffff',
          glow: 1,
          sides: 5,
          ink: false,
        })
      m.on(p + B.lid)
        .ball(a, r * 1.1, { color: skin, flesh: 0.5, sides: 10, ink: false })
        .pipe(
          [-0.8, 0, 0.8].map((x): Vec3 => [
            a[0] + Math.sin(x) * r * 0.95,
            a[1] - r * (0.42 - 0.22 * Math.abs(x)),
            a[2] - Math.cos(x) * r * 1.06,
          ]),
          r * 0.1,
          { color: '#3a1430', sides: 4, ink: false, caps: false },
        )
    }
    for (const [part, side] of [
      [B.feetA, 1],
      [B.feetB, -1],
    ] as const) {
      m.on(p + part)
      for (const [x, z] of [
        [side * 0.03, -0.02],
        [-side * 0.03, 0.022],
      ] as const)
        m.ball([x, 0.008, z], [0.015, 0.013, 0.019], {
          color: skin,
          flesh: 0.6,
          sides: 7,
        })
    }
    m.on(p + B.arms)
    for (const s of [-1, 1])
      m.pipe(
        [
          [s * 0.04, 0.052, -0.012],
          [s * 0.066, 0.056, -0.022],
          [s * 0.076, 0.072, -0.028],
        ],
        [0.009, 0.009, 0.012],
        { color: skin, flesh: 0.6, sides: 5 },
      )
    // What it wears while it is becoming something: wound round it from the feet up, and tucked in at the front.
    const wide = tall === 2 ? 1.16 : 1,
      silk = ['#fff3d6', '#e8f7e4', '#f3e6ff'][i % 3]!,
      turns: Vec3[] = []
    for (let k = 0; k <= 30; k++) {
      const t = k / 30,
        a = t * Math.PI * 2 * 3.5 + 0.6,
        r =
          (0.028 + 0.036 * Math.sin((Math.min(1, t * 1.5) * Math.PI) / 2)) *
          wide *
          (1 - 0.1 * t * t),
        y = -0.006 + t * 0.06
      turns.push([Math.cos(a) * r, y, Math.sin(a) * r * 0.98])
    }
    m.on(p + B.wrap)
      .pipe(turns, 0.0135, { color: silk, sides: 4, flesh: 0.3, shine: 0.35 })
      .ball([0, 0.026, 0], [0.056 * wide, 0.036, 0.056 * wide], {
        color: skin,
        sides: 7,
        flesh: 0.3,
        ink: false,
      })
      .ball([0.012, 0.02, -0.068 * wide], [0.012, 0.009, 0.007], {
        color: '#ff86a8',
        sides: 7,
        shine: 0.8,
        ink: false,
      })
  }
  return m
}

/** Two gloves of seven: a palm, five fingers too many or too few, and a thumb. */
export const H = { each: 10, palm: 0, finger: 1, cuff: 8, sleeve: 9 } as const
export const FINGERS: readonly { at: Vec3; lean: number }[] = [
  ...Array.from({ length: 6 }, (_, i) => ({
    at: [
      (i - 2.5) * 0.0165,
      0.004 - Math.abs(i - 2.5) * 0.002,
      0.075 - Math.abs(i - 2.5) * 0.006,
    ] as Vec3,
    lean: (i - 2.5) * 0.13,
  })),
  { at: [-0.044, -0.006, 0.018], lean: -0.95 },
]
export function gloves(): Mold {
  const m = new Mold(),
    rubber = '#ffd02e'
  for (let h = 0; h < 2; h++) {
    const p = h * H.each,
      flipX = h ? -1 : 1
    m.on(p + H.palm).soft(
      [
        { at: [0, 0, 0.032], r: [0.048, 0.02, 0.05], color: rubber, k: 0.02 },
        {
          at: [0, 0.001, -0.02],
          r: [0.033, 0.024, 0.04],
          color: rubber,
          k: 0.03,
        },
        {
          at: [-0.032 * flipX, -0.004, 0.012],
          r: 0.021,
          color: rubber,
          k: 0.02,
        },
      ].map((l) => ({ flesh: 0, shine: 0.75, give: 0, ...l }) as Lump),
      0.0145,
    )
    FINGERS.forEach((_, i) =>
      m.on(p + H.finger + i).pipe(
        [
          [0, 0, 0],
          [0, 0.0015, 0.022],
          [0, 0, 0.044],
          [0, -0.004, i === 6 ? 0.052 : 0.06],
        ],
        [0.0098, 0.0105, 0.0098, 0.009],
        { color: i % 2 ? '#ffc21a' : rubber, shine: 0.75, sides: 7 },
      ),
    )
    m.on(p + H.cuff)
      .lathe(
        [0, 0, -0.045],
        [
          [0.04, -0.055],
          [0.046, -0.05],
          [0.043, -0.04],
          [0.036, 0.0],
          [0.034, 0.03],
        ],
        { color: '#f0a81a', axis: [0, 0, 1], sides: 14, shine: 0.7 },
      )
      .lathe(
        [0, 0, -0.095],
        [
          [0.046, -0.004],
          [0.05, 0],
          [0.046, 0.004],
        ],
        { color: '#e2355a', axis: [0, 0, 1], sides: 14, ink: false },
      )
    // An arm of no particular length, for whoever has only a mouse.
    m.on(p + H.sleeve).hose([0.04, 0.034, 0.036, 0.05], {
      color: '#dff4ec',
      bands: ['#8fcdbd', 9],
      shine: 0.3,
      sides: 11,
      rows: 26,
    })
  }
  return m
}
/** Drops, for whatever is splashing. */
export function drops(n: number): Mold {
  const m = new Mold()
  for (let i = 0; i < n; i++)
    m.on(i).ball([0, 0, 0], 1, {
      color: '#ffffff',
      shine: 1,
      flesh: 0.4,
      sides: 6,
      ink: false,
    })
  return m
}
