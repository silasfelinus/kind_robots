// The instruments. Each hangs by a grip that points up and works at the end that points
// along +z when it is held. No two have the same outline, and none of them says what it is for.
import { Mold } from './mold'
import type { Lump } from './mold'
import type { Vec3 } from './math'

/** What they are called, by whoever has to ask for one. */
export const NAMES = {
  speculator: 'Speculator',
  stimulator: 'Stimulator',
  tickle: 'Tickle Stick',
  encourager: 'Percussive Encourager',
  grabulator: 'Grabulator',
  extractoplasm: 'Extractoplasm',
  resonator: 'Resonator',
  lullaby: 'Lullaby',
} as const
export const TOOLS = [
  'speculator',
  'stimulator',
  'tickle',
  'encourager',
  'grabulator',
  'extractoplasm',
  'resonator',
  'lullaby',
] as const
export type Tool = (typeof TOOLS)[number]
/** Moving parts, all in one mesh. */
export const T = {
  speculator: 0,
  lobe: 1,
  crank: 4,
  stimulator: 5,
  urchin: 6,
  dial: 7,
  tickle: 8,
  plume: 9,
  plumeEye: 10,
  encourager: 11,
  bellows: 12,
  fist: 13,
  grabulator: 14,
  spine: 15,
  claw: 16,
  extractoplasm: 19,
  bulb: 20,
  sac: 21,
  resonator: 22,
  key: 23,
  lullaby: 31,
  neck: 32,
  pillow: 33,
  cap: 34,
  /** From the Extractoplasm to the vessel, and what goes along it. */
  hose: 35,
  lump: 36,
  count: 38,
} as const
const HORN = '#f0dcae',
  BRASS = '#d9a441',
  RED = '#e2455a',
  TEAL = '#2aa79f',
  PLUM = '#7a3f8f',
  LILAC = '#b98cff',
  CREAM = '#fff0cf',
  INKY = '#2b2140',
  MINT = '#9fe6cf',
  ORANGE = '#ff9a3c'
const hard = (l: Lump): Lump => ({ flesh: 0, shine: 0.7, give: 0, ...l }),
  soft = (l: Lump): Lump => ({ flesh: 0.7, shine: 0.7, give: 0, ...l })

/** Where the eight bulbs of the Resonator sit, lowest first: round the outside of its shell. */
export const KEYS: readonly Vec3[] = Array.from({ length: 8 }, (_, i): Vec3 => {
  const a = -0.55 + i * 0.44,
    r = 0.128 - i * 0.004
  return [-Math.cos(a) * r, 0.045 + Math.sin(a) * r, -0.028]
})
/** The far end of each, in its own metres: what touches. */
export const TIP: Record<Tool, Vec3> = {
  speculator: [0, 0.03, 0.3],
  stimulator: [0, 0.075, 0.3],
  tickle: [0, 0.02, 0.33],
  encourager: [0, 0.03, 0.29],
  grabulator: [0, 0.03, 0.42],
  extractoplasm: [0, 0.03, 0.3],
  resonator: [0, 0.05, 0.12],
  lullaby: [0, 0.03, 0.34],
}

export function tools(): Mold {
  const m = new Mold()
  // ---- The Speculator: a tulip made of horn, on a pistol made of somebody's knee.
  m.on(T.speculator).soft(
    (
      [
        {
          at: [0, -0.09, -0.02],
          to: [0, 0.0, 0.0],
          r: 0.022,
          end: 0.026,
          color: PLUM,
          k: 0.02,
        },
        { at: [0, 0.03, 0.02], r: [0.045, 0.05, 0.055], color: BRASS, k: 0.03 },
        { at: [0, -0.105, -0.028], r: 0.032, color: BRASS, k: 0.02 },
        {
          at: [0, 0.03, 0.055],
          to: [0, 0.03, 0.1],
          r: 0.03,
          end: 0.024,
          color: BRASS,
          k: 0.02,
        },
        { at: [0, 0.075, -0.005], r: 0.018, color: RED, k: 0.015 },
      ] satisfies Lump[]
    ).map(hard),
    0.0135,
  )
  for (let i = 0; i < 3; i++)
    m.on(T.lobe + i).soft(
      (
        [
          {
            at: [0, 0.012, 0.0],
            to: [0, 0.034, 0.1],
            r: 0.016,
            end: 0.026,
            color: HORN,
            k: 0.02,
          },
          {
            at: [0, 0.036, 0.14],
            r: [0.042, 0.013, 0.075],
            color: HORN,
            k: 0.03,
          },
          {
            at: [0, 0.052, 0.21],
            r: [0.024, 0.012, 0.03],
            color: '#e08a5a',
            k: 0.03,
          },
          {
            at: [0, 0.016, 0.13],
            r: [0.024, 0.012, 0.055],
            color: BRASS,
            k: 0.01,
            cut: true,
          },
        ] satisfies Lump[]
      ).map(hard),
      0.0135,
    )
  m.on(T.crank)
    .lathe(
      [0, 0, 0],
      [
        [0.036, -0.006],
        [0.04, -0.006],
        [0.04, -0.006],
        [0.04, 0.006],
        [0.04, 0.006],
        [0.001, 0.008],
      ],
      { color: RED, axis: [1, 0, 0], sides: 14, lobes: [7, 0.14], shine: 0.9 },
    )
    .pipe(
      [
        [0.008, 0, 0],
        [0.016, 0.035, 0],
        [0.036, 0.04, 0],
      ],
      [0.006, 0.006, 0.011],
      { color: BRASS, sides: 6 },
    )

  // ---- The Stimulator: a gourd, a neck, and a thing from the sea that would rather not.
  m.on(T.stimulator)
    .soft(
      (
        [
          { at: [0, -0.095, -0.02], r: 0.036, color: TEAL, k: 0.02 },
          { at: [0, -0.04, -0.01], r: 0.03, color: TEAL, k: 0.02 },
          {
            at: [0, 0.012, 0.005],
            r: [0.04, 0.036, 0.04],
            color: MINT,
            k: 0.02,
          },
        ] satisfies Lump[]
      ).map(hard),
      0.0135,
    )
    .pipe(
      [
        [0, 0.02, 0.02],
        [0, 0.085, 0.075],
        [0, 0.045, 0.15],
        [0, 0.1, 0.21],
        [0, 0.082, 0.255],
      ],
      [0.018, 0.015, 0.014, 0.013, 0.017],
      { color: BRASS, sides: 8, shine: 0.9 },
    )
  m.on(T.urchin).ball([0, 0, 0], 0.034, {
    color: PLUM,
    shine: 0.9,
    sides: 12,
    flesh: 0.5,
  })
  for (let i = 0; i < 26; i++) {
    const y = 1 - (i + 0.5) / 13,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996,
      d: Vec3 = [Math.cos(a) * r, y, Math.sin(a) * r]
    if (d[2] < -0.75) continue
    m.lathe(
      [d[0] * 0.028, d[1] * 0.028, d[2] * 0.028],
      [
        [0.0075, 0],
        [0.004, 0.028],
        [0.0065, 0.036],
        [0.001, 0.043],
      ],
      {
        color: i % 3 ? LILAC : '#ffe06a',
        axis: d,
        sides: 5,
        glow: 0.2,
        ink: false,
      },
    )
  }
  m.on(T.dial)
    .lathe(
      [0, 0, 0],
      [
        [0.028, 0],
        [0.028, 0.008],
        [0.028, 0.008],
        [0.02, 0.016],
        [0.001, 0.018],
      ],
      { color: CREAM, axis: [-1, 0, 0], sides: 14, shine: 0.8 },
    )
    .box([-0.018, 0.013, 0], [0.006, 0.016, 0.006], {
      color: RED,
      round: 0.002,
    })

  // ---- The Tickle Stick: an anemone with a point of view, on a twist of horn.
  const twist: Vec3[] = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16,
      a = t * 11
    twist.push([
      Math.cos(a) * 0.01 * (1 - t * 0.4),
      -0.115 + t * 0.115 + 0.02 * t * t,
      -0.05 + t * 0.19 + Math.sin(a) * 0.01,
    ])
  }
  m.on(T.tickle)
    .pipe(
      twist,
      [
        0.02, 0.019, 0.018, 0.018, 0.017, 0.017, 0.016, 0.016, 0.015, 0.015,
        0.014, 0.014, 0.013, 0.013, 0.012, 0.012, 0.012,
      ],
      { color: HORN, sides: 7, shine: 0.8 },
    )
    .lathe(
      [0, 0.018, 0.13],
      [
        [0.012, 0],
        [0.024, 0.006],
        [0.028, 0.02],
        [0.02, 0.03],
      ],
      { color: ORANGE, axis: [0, 0.1, 1], sides: 10 },
    )
  m.on(T.plume)
  for (let i = 0; i < 26; i++) {
    const layer = i % 2,
      a = i * 2.39996,
      wide = 0.03 + (0.055 * ((i * 7) % 26)) / 26,
      long = 0.13 + (0.05 * ((i * 11) % 13)) / 13,
      c = Math.cos(a),
      s = Math.sin(a),
      pts: Vec3[] = []
    for (let k = 0; k <= 5; k++) {
      const t = k / 5
      pts.push([
        c * wide * Math.pow(t, 0.7) * 1.25,
        s * wide * Math.pow(t, 0.7) * 1.25,
        long * t * (1 - 0.25 * t * wide * 10),
      ])
    }
    m.pipe(pts, [0.005, 0.007, 0.009, 0.01, 0.012, 0.009], {
      color: layer ? '#ff86c8' : i % 4 ? '#ffd45c' : '#8af0e0',
      sides: 4,
      shine: 0.6,
      give: 0.6,
      flesh: 0.2,
      ink: i % 3 === 0,
    })
  }
  m.on(T.plumeEye)
    .ball([0, 0, 0], 0.025, { color: '#fff6e6', shine: 1, sides: 12 })
    .ball([0, 0, 0], 0.0258, {
      color: '#2a6ad8',
      axis: [0, 0, -1],
      from: 0,
      until: 0.24,
      sides: 10,
      ink: false,
    })
    .ball([0, 0, 0], 0.0264, {
      color: '#140a1e',
      axis: [0, 0, -1],
      from: 0,
      until: 0.13,
      sides: 8,
      ink: false,
    })

  // ---- The Percussive Encourager: a snail, a squeezebox, and an opinion.
  const shell: Vec3[] = [],
    thick: number[] = []
  for (let i = 0; i <= 30; i++) {
    const t = i / 30,
      a = t * Math.PI * 3.6
    const r = 0.052 * (1 - t * 0.86)
    shell.push([
      (t - 0.3) * 0.012,
      -0.055 + Math.cos(a) * r,
      -0.025 + Math.sin(a) * r,
    ])
    thick.push(0.03 * (1 - t * 0.72))
  }
  m.on(T.encourager)
    .pipe(shell, thick, { color: '#e8763a', sides: 9, shine: 0.9 })
    .pipe(
      [
        [0, 0.0, 0.0],
        [0, 0.028, 0.02],
        [0, 0.03, 0.055],
      ],
      [0.024, 0.026, 0.034],
      { color: '#8a4a2a', sides: 10, shine: 0.8 },
    )
  const folds: (readonly [number, number])[] = []
  for (let i = 0; i <= 10; i++) folds.push([i % 2 ? 0.04 : 0.024, i * 0.1])
  m.on(T.bellows).lathe([0, 0, 0], folds, {
    color: MINT,
    axis: [0, 0, 1],
    sides: 12,
    shine: 0.4,
  })
  m.on(T.fist).soft(
    (
      [
        { at: [0, 0, 0.02], r: [0.062, 0.058, 0.045], color: RED, k: 0.02 },
        ...[-1.5, -0.5, 0.5, 1.5].map((x): Lump => ({
          at: [x * 0.03, 0.008, 0.052],
          r: [0.021, 0.032, 0.024],
          color: '#ff6f7c',
          k: 0.012,
        })),
        {
          at: [0.055, -0.03, 0.03],
          to: [0.012, -0.036, 0.068],
          r: 0.018,
          color: '#ff6f7c',
          k: 0.015,
        },
        {
          at: [0, 0, -0.018],
          r: [0.036, 0.036, 0.018],
          color: CREAM,
          k: 0.012,
        },
      ] satisfies Lump[]
    ).map(hard),
    0.0145,
  )

  // ---- The Grabulator: the back end of something with too many knuckles.
  m.on(T.grabulator).soft(
    (
      [
        {
          at: [0, -0.1, -0.03],
          to: [0, 0.0, 0.0],
          r: 0.021,
          end: 0.026,
          color: INKY,
          k: 0.02,
        },
        {
          at: [0, 0.03, 0.015],
          r: [0.034, 0.038, 0.045],
          color: '#5a8fd8',
          k: 0.02,
        },
        {
          at: [0, -0.02, 0.035],
          to: [0, -0.065, 0.03],
          r: 0.012,
          end: 0.015,
          color: ORANGE,
          k: 0.012,
        },
        { at: [0, -0.115, -0.034], r: 0.028, color: '#5a8fd8', k: 0.015 },
      ] satisfies Lump[]
    ).map(hard),
    0.0135,
  )
  m.on(T.spine).hose([0.02, 0.02], {
    color: '#5a8fd8',
    bands: [INKY, 11],
    shine: 0.8,
    sides: 8,
    rows: 44,
  })
  for (let i = 0; i < 3; i++)
    m.on(T.claw + i)
      .pipe(
        [
          [0, 0, 0],
          [0, 0.042, 0.022],
          [0, 0.056, 0.062],
          [0, 0.03, 0.102],
          [0, 0.006, 0.112],
        ],
        [0.014, 0.015, 0.013, 0.01, 0.006],
        { color: i ? ORANGE : '#ffd45c', sides: 7, shine: 0.9 },
      )
      .ball([0, 0.03, 0.095], 0.013, { color: '#ff86a8', sides: 8, flesh: 0.6 })

  // ---- The Extractoplasm: two trunks that disagree, and the bag they share.
  m.on(T.extractoplasm)
    .pipe(
      [
        [0, 0.02, 0.0],
        [-0.03, 0.06, 0.06],
        [0.028, 0.045, 0.13],
        [-0.018, 0.035, 0.2],
        [0, 0.03, 0.27],
      ],
      [0.02, 0.02, 0.018, 0.016, 0.026],
      { color: '#2aa79f', sides: 9, shine: 0.8, flesh: 0.5 },
    )
    .pipe(
      [
        [0, 0.02, 0.0],
        [0.045, 0.045, 0.045],
        [0.06, 0.1, 0.06],
        [0.035, 0.145, 0.045],
        [0.0, 0.15, 0.02],
      ],
      [0.018, 0.017, 0.015, 0.014, 0.022],
      { color: '#ff9a3c', sides: 9, shine: 0.8, flesh: 0.5 },
    )
    .lathe(
      [0, 0.03, 0.262],
      [
        [0.026, 0],
        [0.036, 0.018],
        [0.036, 0.018],
        [0.026, 0.014],
        [0.001, 0.002],
      ],
      { color: '#ffd45c', axis: [0, 0, 1], sides: 12 },
    )
  m.on(T.bulb).soft(
    (
      [
        {
          at: [0, -0.1, 0],
          r: [0.05, 0.022, 0.05],
          color: '#8a5ad8',
          k: 0.012,
        },
        {
          at: [0, -0.066, 0],
          r: [0.054, 0.022, 0.054],
          color: '#b98cff',
          k: 0.012,
        },
        {
          at: [0, -0.032, 0],
          r: [0.046, 0.02, 0.046],
          color: '#8a5ad8',
          k: 0.012,
        },
        { at: [0, 0.0, 0], r: 0.03, color: '#2aa79f', k: 0.02 },
      ] satisfies Lump[]
    ).map(soft),
    0.0145,
  )
  m.on(T.sac).ball([0, 0, 0], [0.036, 0.04, 0.036], {
    color: '#8dff4a',
    glow: 0.35,
    shine: 1,
    sides: 12,
  })

  // ---- The Resonator: worn round the neck, by the look of it, by something without one.
  const coil: Vec3[] = [],
    w: number[] = []
  for (let i = 0; i <= 40; i++) {
    const t = i / 40,
      a = -0.9 + t * Math.PI * 2.9,
      r = 0.018 + 0.08 * (1 - t)
    coil.push([-Math.cos(a) * r, 0.045 + Math.sin(a) * r, 0.01 - t * 0.012])
    w.push(0.036 * (1 - t * 0.7))
  }
  m.on(T.resonator)
    .pipe(coil, w, { color: '#2f7fb8', sides: 10, shine: 1 })
    .pipe(
      [
        [-0.045, -0.055, 0.012],
        [0.01, -0.09, 0.03],
        [0.07, -0.075, 0.07],
        [0.085, -0.02, 0.12],
      ],
      [0.036, 0.034, 0.038, 0.05],
      { color: '#2f7fb8', sides: 12, shine: 1, caps: false },
    )
    .lathe(
      [0.088, 0.0, 0.135],
      [
        [0.05, -0.01],
        [0.082, 0.02],
        [0.088, 0.026],
        [0.08, 0.024],
        [0.044, 0.0],
        [0.001, -0.02],
      ],
      { color: '#ffd45c', axis: [0.12, 0.62, 0.78], sides: 18, shine: 1 },
    )
  // Two tubes that go to ears nobody here has.
  m.pipe(
    [
      [0.0, 0.045, 0.0],
      [0.02, 0.1, 0.05],
      [0.1, 0.17, 0.04],
      [0.13, 0.13, -0.02],
    ],
    0.0065,
    { color: INKY, sides: 6 },
  )
    .pipe(
      [
        [0.0, 0.045, 0.0],
        [0.0, 0.11, 0.06],
        [0.05, 0.2, 0.05],
        [0.07, 0.19, -0.02],
      ],
      0.0065,
      { color: INKY, sides: 6 },
    )
    .ball([0.13, 0.125, -0.028], 0.014, { color: CREAM, sides: 8 })
    .ball([0.07, 0.185, -0.028], 0.014, { color: CREAM, sides: 8 })
  KEYS.forEach((at, i) => {
    const size = 0.0235 - i * 0.0009
    m.on(T.key + i)
      .ball([0, 0, 0], [size, size, size * 0.9], {
        color: [
          '#ff5f6d',
          '#ff9a3c',
          '#ffd45c',
          '#9adf5a',
          '#3fd0b8',
          '#4a9ff0',
          '#8a6af0',
          '#e070d8',
        ][i]!,
        shine: 1,
        sides: 12,
        flesh: 0.2,
      })
      .lathe(
        [0, 0, 0.012],
        [
          [0.008, 0],
          [0.012, 0.01],
          [0.01, 0.03],
        ],
        { color: BRASS, axis: [0, 0, 1], sides: 8, ink: false },
      )
    // Each has as many warts as its number.
    for (let k = 0; k <= i; k++) {
      const ring =
          i < 5
            ? i + 1
            : k < 1 + (i > 6 ? 1 : 0)
              ? 1 + (i > 6 ? 1 : 0)
              : i + 1 - (1 + (i > 6 ? 1 : 0)),
        inner = i >= 5 && k < 1 + (i > 6 ? 1 : 0),
        r =
          i === 0
            ? 0
            : inner
              ? i > 6
                ? 0.0042
                : 0
              : i < 2
                ? 0.006
                : i < 5
                  ? 0.0095
                  : 0.0135,
        a = (k / ring) * Math.PI * 2 + (inner ? 0.4 : 0)
      m.ball(
        [
          Math.cos(a) * r,
          Math.sin(a) * r,
          -Math.sqrt(Math.max(0, size * size - r * r)) * 0.9,
        ],
        0.0033,
        { color: '#2b1030', sides: 5, ink: false },
      )
    }
  })

  // ---- The Lullaby: a pillow that has been asleep for years, on a stick that has not.
  const QUILT = ['#9f7cf5', '#ffd27a', '#55c0ee', '#ff86bb']
  m.on(T.lullaby)
    .pipe(
      [
        [0, -0.115, -0.055],
        [0, -0.06, -0.035],
        [0, -0.005, -0.005],
        [0, 0.03, 0.045],
        [0, 0.03, 0.085],
      ],
      [0.019, 0.024, 0.021, 0.022, 0.017],
      { color: '#5a4aa8', sides: 7, shine: 0.7 },
    )
    .ball([0, -0.128, -0.062], 0.026, {
      color: '#ffe06a',
      sides: 10,
      shine: 0.9,
    })
  for (const t of [0.25, 0.5, 0.75])
    m.lathe(
      [0, -0.115 + t * 0.12, -0.055 + t * 0.055],
      [
        [0.0245, -0.004],
        [0.028, 0],
        [0.0245, 0.004],
      ],
      { color: '#ffe06a', axis: [0, 0.9, 0.42], sides: 10, ink: false },
    )
  // A metre long as far as it knows; stretched to fit.
  m.on(T.neck).lathe(
    [0, 0, 0],
    [
      [0.016, 0],
      [0.019, 0.1],
      [0.014, 0.2],
      [0.019, 0.35],
      [0.014, 0.5],
      [0.019, 0.65],
      [0.014, 0.8],
      [0.018, 0.92],
      [0.016, 1],
    ],
    { color: '#8a74d8', axis: [0, 0, 1], sides: 9, shine: 0.6 },
  )
  // The pillow: patches, stitched together by somebody with too many hands, and buttoned.
  m.on(T.pillow)
  const patches: Lump[] = []
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 6; i++) {
      const a = ((i + (row % 2 ? 0.5 : 0)) / 6) * Math.PI * 2 + Math.PI / 6,
        r = row === 1 ? 0.05 : 0.043
      patches.push({
        at: [Math.sin(a) * r, (row - 1) * 0.056, Math.cos(a) * r],
        r: [0.036, 0.035, 0.036],
        color: QUILT[(i + row * 2) % 4]!,
        k: 0.012,
        flesh: 0.5,
        shine: 0.2,
        give: 0,
      })
    }
  m.soft(
    [
      ...patches,
      {
        at: [0, -0.06, 0],
        to: [0, 0.06, 0],
        r: 0.046,
        color: QUILT[0]!,
        k: 0.012,
        flesh: 0.5,
        shine: 0.2,
        give: 0,
      },
    ],
    0.0165,
  )
  for (const y of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      m.ball([Math.sin(a) * 0.073, y * 0.028, Math.cos(a) * 0.073], 0.007, {
        color: '#ffe06a',
        sides: 6,
        shine: 1,
        ink: false,
      })
    }
  // Its face, on the side that whoever holds it sees.
  m.ball([0, 0.022, -0.056], [0.047, 0.05, 0.034], {
    color: '#ffe3ea',
    sides: 11,
    flesh: 0.6,
    shine: 0.3,
  })
  for (const x of [-1, 1])
    m.pipe(
      [
        [x * 0.032, 0.04, -0.086],
        [x * 0.026, 0.031, -0.091],
        [x * 0.017, 0.029, -0.0935],
        [x * 0.009, 0.036, -0.0935],
      ],
      0.0028,
      { color: INKY, sides: 5, ink: false },
    ).ball([x * 0.03, 0.014, -0.087], [0.009, 0.006, 0.004], {
      color: '#ff8fb0',
      sides: 7,
      ink: false,
    })
  m.ball([0, 0.0, -0.0885], [0.0085, 0.0095, 0.004], {
    color: '#8a2a55',
    sides: 8,
    ink: false,
  }).ball([0, 0.021, -0.0925], [0.007, 0.006, 0.006], {
    color: '#ffb0c4',
    sides: 7,
    ink: false,
  })
  m.on(T.cap)
    .lathe(
      [0, 0, 0],
      [
        [0.056, -0.004],
        [0.066, 0.004],
        [0.064, 0.02],
        [0.054, 0.026],
      ],
      { color: '#fffaf0', sides: 16, flesh: 0.5, lobes: [9, 0.06] },
    )
    .pipe(
      [
        [0, 0.014, 0],
        [0.004, 0.05, 0.002],
        [0.03, 0.082, 0.0],
        [0.075, 0.08, -0.006],
        [0.105, 0.045, -0.012],
      ],
      [0.052, 0.044, 0.03, 0.018, 0.01],
      { color: '#4a6ad8', sides: 8, flesh: 0.5, shine: 0.3 },
    )
    .ball([0.112, 0.026, -0.014], 0.02, {
      color: '#fffaf0',
      sides: 9,
      flesh: 0.6,
    })
  for (const [x, y, z] of [
    [-0.022, 0.058, -0.036],
    [0.03, 0.052, -0.036],
    [0.052, 0.098, -0.02],
  ] as const)
    m.ball([x, y, z], [0.007, 0.007, 0.005], {
      color: '#ffe06a',
      sides: 5,
      glow: 0.4,
      ink: false,
    })

  // ---- What the Extractoplasm is joined to the vessel by, once there is something to put in it.
  m.on(T.hose).hose([0.024, 0.024], {
    color: '#3fb8ae',
    bands: ['#1f8f88', 15],
    shine: 0.8,
    sides: 7,
    rows: 30,
    ink: false,
  })
  for (let i = 0; i < 2; i++)
    m.on(T.lump + i).ball([0, 0, 0], [0.058, 0.058, 0.058], {
      color: '#5fd0c4',
      sides: 12,
      shine: 0.9,
      flesh: 0.8,
    })
  return m
}
