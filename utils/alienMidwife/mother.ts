// Moobleth, who has done this before: a great soft dumpling of a person on a chair
// that was built round her. Three eyes that need not agree, four arms, and on her
// front the works: a shutter, a dangling lobe, a drum, a lamp and, on one shoulder, a bloom.
import { Mold } from './mold'
import type { Lump } from './mold'
import { BLOOM, DRUM, HATCH, HATCH_R, LANTERN, LOBE_ROOT } from './places'
import type { Vec3 } from './math'

export const M = {
  body: 0,
  head: 1,
  stalk: 2,
  eye: 5,
  lid: 8,
  lipTop: 11,
  lipLow: 12,
  mouth: 13,
  tongue: 14,
  arm: 15,
  hand: 19,
  petal: 23,
  lobeCord: 29,
  lobe: 30,
  drum: 31,
  gland: 32,
  glandKnob: 33,
  lantern: 34,
  bloom: 35,
  bloomCup: 41,
  lock: 42,
  goo: 43,
} as const
const PEACH = '#ff9d7a',
  CORAL = '#ff7468',
  CREAM = '#ffd9b0',
  PLUM = '#a4508f',
  LILAC = '#c98be0',
  TEAL = '#3fd0c0',
  DARK = '#5a1f4a'

/** Where her stalks, arms and mouth begin. */
export const STALKS: readonly Vec3[] = [
  [-0.22, 2.05, 1.4],
  [0, 2.1, 1.44],
  [0.22, 2.05, 1.4],
]
export const SHOULDERS: readonly Vec3[] = [
  [-0.44, 1.52, 1.4],
  [0.44, 1.52, 1.4],
  [-0.54, 1.2, 1.34],
  [0.54, 1.2, 1.34],
]
export const MOUTH: Vec3 = [0, 1.835, 1.105]

export function mother(): Mold {
  const m = new Mold(),
    body: Lump[] = [
      { at: [0, 0.98, 1.36], r: [0.63, 0.53, 0.52], color: PEACH, k: 0.1 },
      { at: [0, 0.78, 1.42], r: [0.7, 0.3, 0.52], color: CORAL, k: 0.16 },
      { at: [0, 1.42, 1.47], r: [0.43, 0.32, 0.33], color: PEACH, k: 0.16 },
      {
        at: [-0.3, 1.5, 1.44],
        to: [-0.47, 1.5, 1.42],
        r: 0.15,
        end: 0.12,
        color: PEACH,
        k: 0.12,
      },
      {
        at: [0.3, 1.5, 1.44],
        to: [0.47, 1.5, 1.42],
        r: 0.15,
        end: 0.12,
        color: PEACH,
        k: 0.12,
      },
      {
        at: [0, 1.62, 1.46],
        to: [0, 1.8, 1.46],
        r: 0.21,
        end: 0.19,
        color: CREAM,
        k: 0.12,
      },
      // A roll or two, and a bib of paler skin.
      { at: [0, 1.17, 1.02], r: [0.34, 0.16, 0.09], color: CREAM, k: 0.16 },
      { at: [0, 0.8, 0.98], r: [0.3, 0.18, 0.09], color: CREAM, k: 0.16 },
    ]
  // The hem of her, over the edge of the seat, like a snail's.
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.36,
      x = Math.sin(a) * 0.7,
      z = 1.44 - Math.cos(a) * 0.5
    body.push({
      at: [x, 0.6 - (i % 2) * 0.05, z],
      r: [0.13, 0.1, 0.1],
      color: i % 2 ? PLUM : CORAL,
      k: 0.1,
    })
  }
  // Spots, each a little proud of the rest.
  for (const [x, y, z, r] of [
    [-0.52, 1.02, 1.08, 0.07],
    [-0.58, 0.84, 1.18, 0.05],
    [0.56, 0.98, 1.1, 0.06],
    [0.53, 1.14, 1.14, 0.04],
    [-0.45, 1.26, 1.13, 0.045],
    [-0.2, 1.6, 1.2, 0.035],
    [0.24, 1.56, 1.2, 0.045],
    [0.12, 1.66, 1.24, 0.028],
  ] as const)
    body.push({ at: [x, y, z], r, color: LILAC, k: 0.03, glow: 0.05 })
  // The rim of the hatch, and the way in.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    body.push({
      at: [
        Math.sin(a) * (HATCH_R + 0.035),
        HATCH[1] + Math.cos(a) * (HATCH_R + 0.035),
        0.872 + 0.03 * Math.abs(Math.sin(a)),
      ],
      r: 0.042,
      color: PLUM,
      k: 0.035,
    })
  }
  body.push(
    {
      at: [DRUM[0], DRUM[1], DRUM[2] + 0.02],
      r: [0.115, 0.115, 0.05],
      color: PLUM,
      k: 0.03,
    },
    {
      at: [LANTERN[0], LANTERN[1], LANTERN[2] + 0.03],
      r: 0.085,
      color: PLUM,
      k: 0.04,
    },
    { at: LOBE_ROOT, r: 0.065, color: CORAL, k: 0.05 },
  )
  body.push({
    at: [BLOOM[0] + 0.03, BLOOM[1] - 0.1, BLOOM[2] + 0.1],
    to: BLOOM,
    r: 0.1,
    end: 0.075,
    color: PLUM,
    k: 0.08,
  })
  body.push({
    at: [0, HATCH[1], 0.7],
    to: [0, HATCH[1], 1.7],
    r: HATCH_R,
    end: HATCH_R * 0.95,
    color: DARK,
    k: 0.02,
    cut: true,
    flesh: 1,
    shine: 0.9,
  })
  m.on(M.body).soft(
    body.map((l) => ({ flesh: 1, shine: 0.55, give: 1, ...l })),
    0.042,
  )
  // Inside: rings all the way back, further than there is mother.
  const deep: (readonly [number, number])[] = []
  for (let i = 0; i <= 26; i++) {
    const t = i / 26
    deep.push([HATCH_R * (1.02 - t * 0.2) + (i % 2 ? 0.016 : 0), t * 1.42])
  }
  deep.push([0.001, 1.46])
  const inside = new Mold()
  inside.on(M.body).lathe([0, HATCH[1], 0.9], deep, {
    color: '#c8406a',
    sides: 22,
    axis: [0, 0, 1],
    ink: false,
    flesh: 1,
    shine: 0.9,
    give: 0.15,
    glow: 0.06,
  })
  // Seen from within, so it is turned about.
  const im = inside.mesh
  for (let i = 0; i < im.normals.length; i++) im.normals[i] = -im.normals[i]!
  for (let i = 0; i < im.indices.length; i += 3) {
    const b = im.indices[i + 1]!
    im.indices[i + 1] = im.indices[i + 2]!
    im.indices[i + 2] = b
  }
  join(m, inside)

  m.on(M.head).soft(
    (
      [
        { at: [0, 1.95, 1.42], r: [0.33, 0.17, 0.24], color: PEACH, k: 0.08 },
        { at: [0, 1.83, 1.33], r: [0.29, 0.15, 0.23], color: CREAM, k: 0.12 },
        { at: [-0.23, 1.8, 1.27], r: 0.105, color: CORAL, k: 0.09 },
        { at: [0.23, 1.8, 1.27], r: 0.105, color: CORAL, k: 0.09 },
        { at: STALKS[0]!, r: 0.075, color: PEACH, k: 0.07 },
        { at: STALKS[1]!, r: 0.075, color: PEACH, k: 0.07 },
        { at: STALKS[2]!, r: 0.075, color: PEACH, k: 0.07 },
        // Frills, where ears would be.
        {
          at: [-0.31, 1.95, 1.46],
          to: [-0.46, 2.04, 1.52],
          r: 0.045,
          end: 0.02,
          color: PLUM,
          k: 0.05,
        },
        {
          at: [-0.32, 1.9, 1.46],
          to: [-0.48, 1.9, 1.52],
          r: 0.045,
          end: 0.02,
          color: PLUM,
          k: 0.05,
        },
        {
          at: [0.31, 1.95, 1.46],
          to: [0.46, 2.04, 1.52],
          r: 0.045,
          end: 0.02,
          color: PLUM,
          k: 0.05,
        },
        {
          at: [0.32, 1.9, 1.46],
          to: [0.48, 1.9, 1.52],
          r: 0.045,
          end: 0.02,
          color: PLUM,
          k: 0.05,
        },
        { at: [-0.12, 2.05, 1.27], r: 0.03, color: LILAC, k: 0.03 },
        { at: [0.08, 2.08, 1.3], r: 0.022, color: LILAC, k: 0.03 },
      ] satisfies Lump[]
    ).map((l) => ({ flesh: 1, shine: 0.55, give: 0.6, ...l })),
    0.027,
  )

  for (let i = 0; i < 3; i++) {
    m.on(M.stalk + i).hose([0.055, 0.036, 0.034, 0.05], {
      color: PEACH,
      flesh: 0.9,
      shine: 0.5,
      sides: 9,
      rows: 8,
      bands: [CORAL, 4],
    })
    const R = i === 1 ? 0.098 : 0.082
    eyeball(m.on(M.eye + i), R, i === 1 ? '#ffb02e' : '#38c7b4')
    m.on(M.lid + i).ball([0, 0, 0], R * 1.1, {
      color: i === 1 ? CORAL : PLUM,
      flesh: 0.7,
      shine: 0.6,
      sides: 16,
      from: 0.5,
      until: 1,
    })
  }
  m.on(M.lipTop).hose([0.012, 0.026, 0.032, 0.026, 0.012], {
    color: '#d23a6a',
    shine: 1,
    flesh: 0.3,
    sides: 8,
    rows: 14,
  })
  m.on(M.lipLow).hose([0.012, 0.03, 0.04, 0.03, 0.012], {
    color: '#d23a6a',
    shine: 1,
    flesh: 0.3,
    sides: 8,
    rows: 14,
  })
  m.on(M.mouth).ball([0, 0, 0], [1, 1, 0.25], {
    color: '#3a0d2c',
    shine: 0.2,
    sides: 16,
    ink: false,
  })
  m.on(M.tongue).soft(
    [
      { at: [0, 0, 0], r: [0.075, 0.03, 0.06], color: '#ff6f9a', k: 0.02 },
      {
        at: [0, -0.008, -0.05],
        r: [0.05, 0.022, 0.05],
        color: '#ff86a8',
        k: 0.04,
      },
    ],
    0.014,
    false,
  )
  for (let i = 0; i < 4; i++) {
    m.on(M.arm + i).hose(
      i < 2 ? [0.1, 0.078, 0.064, 0.056] : [0.085, 0.066, 0.055, 0.05],
      { color: PEACH, flesh: 1, shine: 0.5, sides: 10, rows: 14, give: 0.3 },
    )
    mitten(m.on(M.hand + i), i < 2 ? 1 : 0.86)
  }

  // The shutter: six petals round the way in.
  for (let i = 0; i < 6; i++)
    m.on(M.petal + i).soft(
      [
        {
          at: [0, -0.095, 0],
          r: [0.092, 0.095, 0.02],
          color: i % 2 ? '#1fa79b' : '#3fd0b8',
          k: 0.02,
          shine: 0.9,
        },
        {
          at: [0.012, -0.03, -0.004],
          to: [-0.02, -0.17, -0.01],
          r: 0.017,
          end: 0.008,
          color: '#ffd45c',
          k: 0.03,
          shine: 0.9,
        },
      ],
      0.018,
    )
  m.on(M.lobeCord).hose([0.036, 0.022, 0.026], {
    color: CORAL,
    flesh: 1,
    shine: 0.7,
    sides: 8,
    rows: 6,
  })
  m.on(M.lobe).soft(
    [
      {
        at: [0, -0.015, 0],
        r: [0.062, 0.076, 0.058],
        color: '#ff5f7c',
        k: 0.03,
        shine: 0.9,
      },
      {
        at: [0, -0.095, -0.004],
        r: 0.022,
        color: '#ffd2a8',
        k: 0.03,
        glow: 0.2,
      },
      { at: [-0.05, 0.01, -0.01], r: 0.026, color: '#ff8fa0', k: 0.03 },
      { at: [0.052, -0.012, -0.012], r: 0.024, color: '#ff8fa0', k: 0.03 },
    ],
    0.018,
  )
  // A skin stretched over a rim: it asks for it.
  m.on(M.drum).lathe(
    [0, 0, 0],
    [
      [0.088, -0.02],
      [0.084, 0.002],
      [0.05, 0.014],
      [0.001, 0.016],
    ],
    { color: '#ffe3b8', axis: [0, 0, -1], sides: 20, shine: 0.8, flesh: 0.35 },
  )
  for (const [r, w] of [
    [0.062, 0.006],
    [0.034, 0.005],
  ] as const)
    m.lathe(
      [0, 0, -0.0165],
      [
        [r + w, 0],
        [r, 0.002],
        [r - w, 0],
      ],
      { color: '#e0506a', axis: [0, 0, -1], sides: 20, ink: false },
    )
  m.on(M.gland).hose([0.026, 0.02, 0.024], {
    color: '#c8406a',
    flesh: 1,
    shine: 0.9,
    sides: 8,
    rows: 8,
    bands: ['#ff8fa0', 5],
  })
  m.on(M.glandKnob).soft(
    [
      {
        at: [0, 0, 0],
        r: [0.062, 0.03, 0.03],
        color: '#ffd45c',
        k: 0.02,
        shine: 0.9,
      },
      { at: [-0.06, 0, 0], r: 0.032, color: '#ff9a3c', k: 0.03 },
      { at: [0.06, 0, 0], r: 0.032, color: '#ff9a3c', k: 0.03 },
    ],
    0.017,
  )
  m.on(M.lantern).soft(
    [
      { at: [0, 0, 0], r: 0.06, color: TEAL, k: 0.02, shine: 1 },
      { at: [0, 0.02, -0.035], r: 0.036, color: '#9af5e6', k: 0.03, shine: 1 },
    ],
    0.013,
  )
  // The bloom on her shoulder, shut and locked with a curl that no instrument fits.
  for (let i = 0; i < 6; i++)
    m.on(M.bloom + i).soft(
      [
        {
          at: [0, 0.075, 0],
          r: [0.045, 0.085, 0.014],
          color: i % 2 ? '#8f5be0' : '#b98cff',
          k: 0.02,
          shine: 0.7,
        },
        {
          at: [0, 0.15, 0.004],
          r: [0.018, 0.035, 0.01],
          color: '#ffd45c',
          k: 0.03,
          glow: 0.15,
        },
      ],
      0.015,
    )
  m.on(M.bloomCup).lathe(
    [0, 0, 0],
    [
      [0.03, 0],
      [0.055, 0.01],
      [0.075, 0.06],
      [0.07, 0.065],
      [0.05, 0.02],
      [0.001, 0.008],
    ],
    { color: '#6a3ab0', shine: 0.8, flesh: 0.5, sides: 16 },
  )
  const curl: Vec3[] = []
  for (let i = 0; i <= 26; i++) {
    const t = i / 26,
      a = t * Math.PI * 4.2,
      r = 0.052 * (1 - t * 0.82)
    curl.push([Math.cos(a) * r, Math.sin(a) * r, -0.004 - t * 0.012])
  }
  m.on(M.lock).pipe(curl, 0.0085, { color: '#ffd45c', shine: 1, sides: 7 })
  m.lathe(
    [0, 0, 0.004],
    [
      [0.066, 0],
      [0.066, 0.012],
      [0.05, 0.016],
      [0.001, 0.016],
    ],
    { color: '#7a4a2a', axis: [0, 0, -1], sides: 18, shine: 0.8 },
  )
  m.on(M.goo).lathe(
    [0, 0, 0],
    [
      [HATCH_R * 0.99, 0],
      [0.09, 0.009],
      [0.001, 0.012],
    ],
    {
      color: '#8dff4a',
      axis: [0, 0, -1],
      sides: 20,
      glow: 0.45,
      shine: 1,
      ink: false,
    },
  )
  return m
}
/** Looking along -z. */
export function eyeball(m: Mold, r: number, iris: string): Mold {
  m.ball([0, 0, 0], r, { color: '#fff6e6', shine: 1, sides: 18 })
  const cap = (size: number, color: string, out: number) =>
    m.ball([0, 0, 0], r * out, {
      color,
      shine: 1,
      sides: 16,
      axis: [0, 0, 1],
      from: 0,
      until: size,
      ink: false,
    })
  cap(0.25, iris, 1.012)
  cap(0.215, iris, 1.016)
  cap(0.13, '#1c0f26', 1.03)
  return m.ball([r * 0.27, r * 0.36, -r * 0.93], r * 0.115, {
    color: '#ffffff',
    glow: 0.8,
    sides: 8,
    ink: false,
  })
}
/** A hand like an oven glove, palm toward -z, fingers up. */
function mitten(m: Mold, k: number): Mold {
  const lumps: Lump[] = [
    {
      at: [0, 0.05 * k, 0],
      r: [0.066 * k, 0.072 * k, 0.036 * k],
      color: PEACH,
      k: 0.03,
    },
  ]
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.036 * k
    lumps.push({
      at: [x, 0.1 * k, 0],
      to: [x * 1.45, (0.165 - Math.abs(i - 1.5) * 0.012) * k, -0.008],
      r: 0.021 * k,
      end: 0.024 * k,
      color: i % 2 ? CORAL : PEACH,
      k: 0.02,
    })
  }
  lumps.push({
    at: [-0.055 * k, 0.04 * k, 0],
    to: [-0.105 * k, 0.075 * k, -0.01],
    r: 0.022 * k,
    end: 0.024 * k,
    color: CORAL,
    k: 0.025,
  })
  // Suckers, for reassuring pats.
  for (const [x, y] of [
    [0, 0.035],
    [-0.03, 0.065],
    [0.03, 0.065],
  ] as const)
    lumps.push({
      at: [x * k, y * k, -0.034 * k],
      r: 0.012 * k,
      color: LILAC,
      k: 0.01,
    })
  return m.soft(
    lumps.map((l) => ({ flesh: 0.9, shine: 0.6, give: 0.2, ...l })),
    0.0165,
  )
}
export function join(m: Mold, other: Mold): Mold {
  const a = m.mesh,
    b = other.mesh,
    first = a.positions.length / 3
  for (const key of [
    'positions',
    'normals',
    'colors',
    'looks',
    'parts',
  ] as const)
    for (const n of b[key]) a[key].push(n)
  for (const i of b.indices) a.indices.push(first + i)
  return m
}
