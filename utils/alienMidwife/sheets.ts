// The training materials: laminated, illustrated, and entirely correct. Every picture
// is drawn here with a nib, out of the same few drawings, so that what a player has
// understood once stays understood. No required step is missing from them (sheets.test).
import { WORDS, dots } from './glyphs'
import type { Word } from './glyphs'
import type { Mold } from './mold'
import type { Tool } from './tools'

const INK = '#2b1838',
  RED = '#e2355a',
  PEACH = '#ffb08e',
  TEAL = '#2ab5a6',
  GOLD = '#ffc93c',
  LIME = '#8be03c',
  PAPER = '#fff4d8',
  BLUE = '#3a7fd0',
  PLUM = '#9a5bc8'
type P = readonly [number, number]

/** Draws in a square from -1 to 1 somewhere on a sheet. */
export class Pen {
  private readonly m: Mold
  private readonly x: number
  private readonly y: number
  readonly k: number
  private readonly a: number
  readonly nib: number
  private readonly way: number
  constructor(
    m: Mold,
    x: number,
    y: number,
    k: number,
    a = 0,
    nib = 0.075,
    way = 1,
  ) {
    this.way = way
    this.m = m
    this.x = x
    this.y = y
    this.k = k
    this.a = a
    this.nib = nib
  }
  private to = ([x, y]: P): P => {
    const c = Math.cos(this.a),
      s = Math.sin(this.a)
    return [
      this.x + (x * c - y * s) * this.k * this.way,
      this.y + (x * s + y * c) * this.k,
    ]
  }
  /** The same pen, somewhere else in this square. */
  at(x: number, y: number, k = 1, a = 0): Pen {
    const [px, py] = this.to([x, y])
    return new Pen(
      this.m,
      px,
      py,
      this.k * k,
      this.a + a,
      this.nib / Math.pow(k, 0.55),
      this.way,
    )
  }
  /** The same, seen in a mirror. */
  back(x: number, y: number, k = 1, a = 0): Pen {
    const [px, py] = this.to([x, y])
    return new Pen(
      this.m,
      px,
      py,
      this.k * k,
      this.a + a,
      this.nib / Math.pow(k, 0.55),
      -this.way,
    )
  }
  line(points: readonly P[], color = INK, wide = 1): this {
    this.m
      .over(0.00002)
      .line(points.map(this.to), this.nib * this.k * wide, color)
    return this
  }
  fill(points: readonly P[], color: string): this {
    this.m.over(0.00002).fill(points.map(this.to), color)
    return this
  }
  blob(
    x: number,
    y: number,
    rx: number,
    ry: number,
    color: string,
    edge = true,
  ): this {
    const pts = Array.from({ length: 18 }, (_, i): P => [
      x + Math.cos((i / 18) * Math.PI * 2) * rx,
      y + Math.sin((i / 18) * Math.PI * 2) * ry,
    ])
    this.fill(pts, color)
    return edge ? this.line([...pts, pts[0]!]) : this
  }
  dot(x: number, y: number, r: number, color = INK): this {
    this.m.over(0.00002).disc(this.to([x, y]), r * this.k, color, 0, 10)
    return this
  }
  word(word: Word, color = INK, wide = 1.7): this {
    for (const s of WORDS[word]) this.line(s, color, wide)
    return this
  }
  number(n: number, color = INK, r = 0.17): this {
    for (const [x, y] of dots(n)) this.dot(x, y, r, color)
    return this
  }
  arrow(from: P, to: P, color = RED, wide = 1.2): this {
    const a = Math.atan2(to[1] - from[1], to[0] - from[0]),
      h = 0.22
    this.line([from, to], color, wide)
    return this.line(
      [
        [to[0] - Math.cos(a - 0.6) * h, to[1] - Math.sin(a - 0.6) * h],
        to,
        [to[0] - Math.cos(a + 0.6) * h, to[1] - Math.sin(a + 0.6) * h],
      ],
      color,
      wide,
    )
  }
  /** Lines that burst out of something. */
  burst(x: number, y: number, r: number, n = 8, color = RED): this {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.2
      this.line(
        [
          [x + Math.cos(a) * r, y + Math.sin(a) * r],
          [x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r * 1.4],
        ],
        color,
      )
    }
    return this
  }
}

// ---- The drawings.
const eye = (p: Pen, x: number, y: number, r: number) =>
  p.blob(x, y, r, r, '#ffffff').dot(x, y, r * 0.45)
const hatch = (p: Pen, x: number, y: number, r: number, open: number) => {
  p.blob(x, y, r, r, open ? '#7a1f4a' : TEAL)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2,
      c = Math.cos(a),
      s = Math.sin(a)
    if (open)
      p.line(
        [
          [x + c * r, y + s * r],
          [x + c * r * 1.35, y + s * r * 1.35],
        ],
        TEAL,
        2.2,
      )
    else
      p.line([
        [x + c * r, y + s * r],
        [x + Math.cos(a + 1.1) * r * 0.25, y + Math.sin(a + 1.1) * r * 0.25],
      ])
  }
}
type Works = {
  open?: boolean
  lobe?: boolean
  drum?: boolean | 'out'
  lamp?: boolean | 'lit'
  goo?: boolean
  egg?: boolean
  bloom?: boolean | 'open'
  glow?: boolean
  joy?: boolean
  full?: boolean
}
const mum = (p: Pen, w: Works) => {
  if (w.glow) p.burst(0, -0.2, 0.92, 12, GOLD)
  p.blob(0, -0.28, w.full ? 0.92 : 0.78, w.full ? 0.72 : 0.62, PEACH).blob(
    0,
    0.52,
    0.36,
    0.24,
    PEACH,
  )
  for (const x of [-0.24, 0, 0.24]) {
    p.line([
      [x, 0.72],
      [x * 1.3, 0.86],
    ])
    eye(p, x * 1.35, 0.93, 0.085)
  }
  p.line(
    w.joy
      ? [
          [-0.18, 0.5],
          [-0.08, 0.41],
          [0.08, 0.41],
          [0.18, 0.5],
        ]
      : [
          [-0.14, 0.45],
          [0.14, 0.45],
        ],
  )
  if (w.full)
    p.blob(0.02, 0.44, 0.09, 0.08, '#7a1f4a')
      .line(
        [
          [-0.8, -0.62],
          [-0.88, -0.28],
          [-0.78, 0.04],
        ],
        RED,
      )
      .line(
        [
          [0.8, -0.62],
          [0.88, -0.28],
          [0.78, 0.04],
        ],
        RED,
      )
  hatch(p, 0, -0.3, 0.27, w.open ? 1 : 0)
  if (w.goo) p.blob(0, -0.38, 0.19, 0.13, LIME, false)
  if (w.egg) p.blob(0, -0.3, 0.12, 0.17, '#fff0b8')
  if (w.lobe !== undefined)
    p.line([
      [0.5, 0.12],
      [0.52, -0.05],
    ]).blob(0.52, -0.14, 0.09, 0.11, w.lobe ? RED : PEACH)
  if (w.drum !== undefined) {
    if (w.drum === 'out')
      p.line(
        [
          [-0.48, 0.02],
          [-0.72, 0.16],
        ],
        RED,
        1.6,
      ).line(
        [
          [-0.64, 0.27],
          [-0.8, 0.05],
        ],
        GOLD,
        2.4,
      )
    p.blob(-0.48, 0.02, 0.12, 0.12, w.drum ? GOLD : PEACH).blob(
      -0.48,
      0.02,
      0.05,
      0.05,
      RED,
      false,
    )
  }
  if (w.lamp !== undefined) {
    p.blob(0.44, -0.62, 0.09, 0.09, w.lamp === 'lit' ? GOLD : TEAL)
    if (w.lamp === 'lit') p.burst(0.44, -0.62, 0.13, 8, GOLD)
  }
  if (w.bloom !== undefined) {
    p.line(
      [
        [-0.42, 0.34],
        [-0.62, 0.52],
      ],
      INK,
      2.4,
    )
    for (const a of w.bloom === 'open'
      ? [-0.9, -0.3, 0.3, 0.9]
      : [-0.16, 0, 0.16])
      p.line(
        [
          [-0.62, 0.52],
          [-0.62 - Math.sin(a + 0.4) * 0.3, 0.52 + Math.cos(a + 0.4) * 0.3],
        ],
        PLUM,
        2.4,
      )
  }
}
const dad = (p: Pen, pouch: 'shut' | 'open' | 'full', ribs = false) => {
  for (const x of [-0.42, -0.14, 0.14, 0.42])
    p.line([
      [x * 0.4, -0.52],
      [x, -0.62],
      [x * 1.1, -0.95],
    ])
  p.line(
    [
      [0, 0.3],
      [0.04, 0.62],
    ],
    INK,
    2.2,
  )
    .fill(
      [
        [-0.24, 0.32],
        [0.24, 0.32],
        [0.2, -0.55],
        [-0.2, -0.55],
      ],
      GOLD,
    )
    .line([
      [-0.24, 0.32],
      [0.24, 0.32],
      [0.2, -0.55],
      [-0.2, -0.55],
      [-0.24, 0.32],
    ])
  eye(p, -0.14, 0.82, 0.14)
  eye(p, 0.22, 0.82, 0.14)
  p.line(
    [
      [-0.18, 0.56],
      [0.04, 0.64],
      [0.26, 0.56],
    ],
    RED,
    1.4,
  )
  if (ribs)
    for (let i = 0; i < 4; i++)
      p.line(
        [
          [-0.17, 0.2 - i * 0.1],
          [0.17, 0.2 - i * 0.1],
        ],
        TEAL,
        1.4,
      )
  p.blob(0, -0.32, 0.25, 0.23, pouch === 'open' ? '#7a3a1a' : '#ff9e3d')
  if (pouch === 'shut')
    for (let i = 0; i < 4; i++)
      p.line(
        [
          [i % 2 ? 0.27 : -0.27, -0.18 - i * 0.09],
          [i % 2 ? -0.12 : 0.12, -0.18 - i * 0.09],
        ],
        RED,
        1.5,
      )
  if (pouch === 'full') p.blob(0, -0.32, 0.13, 0.17, '#fff0b8')
}
const egg = (p: Pen, x: number, y: number, k: number, bands = false) => {
  const pts = Array.from({ length: 20 }, (_, i): P => {
    const a = (i / 20) * Math.PI * 2
    return [
      x + Math.sin(a) * 0.42 * k,
      y + Math.cos(a) * (Math.cos(a) > 0 ? 0.62 : 0.5) * k,
    ]
  })
  p.fill(pts, '#fff0b8').line([...pts, pts[0]!])
  if (bands)
    for (const h of [-0.18, 0.12])
      p.line(
        [
          [x - 0.38 * k, y + h * k],
          [x, y + (h - 0.06) * k],
          [x + 0.38 * k, y + h * k],
        ],
        PLUM,
      )
}
const baby = (p: Pen, x: number, y: number, k: number, wave = false) => {
  p.line([
    [x - 0.12 * k, y + 0.28 * k],
    [x - 0.2 * k, y + 0.5 * k],
  ])
    .line([
      [x + 0.12 * k, y + 0.28 * k],
      [x + 0.2 * k, y + 0.5 * k],
    ])
    .blob(x, y, 0.34 * k, 0.32 * k, '#ff9ad0')
  eye(p, x, y + 0.06 * k, 0.14 * k)
  p.line([
    [x - 0.12 * k, y - 0.14 * k],
    [x, y - 0.19 * k],
    [x + 0.12 * k, y - 0.14 * k],
  ])
  if (wave)
    p.line([
      [x + 0.3 * k, y],
      [x + 0.55 * k, y + 0.3 * k],
    ])
}
const jar = (p: Pen, x: number, y: number, k: number, babies = 0) => {
  p.fill(
    [
      [x - 0.42 * k, y + 0.45 * k],
      [x + 0.42 * k, y + 0.45 * k],
      [x + 0.36 * k, y - 0.5 * k],
      [x - 0.36 * k, y - 0.5 * k],
    ],
    '#c8ecf2',
  ).line(
    [
      [x - 0.42 * k, y + 0.45 * k],
      [x - 0.36 * k, y - 0.5 * k],
      [x + 0.36 * k, y - 0.5 * k],
      [x + 0.42 * k, y + 0.45 * k],
    ],
    INK,
    1.3,
  )
  for (let i = 0; i < babies; i++)
    baby(
      p,
      x + (i % 2 ? 0.16 : -0.16) * k,
      y + (-0.3 + Math.floor(i / 2) * 0.3) * k,
      0.42 * k,
    )
}
const lid = (p: Pen, x: number, y: number, k: number) =>
  p
    .line(
      [
        [x - 0.46 * k, y],
        [x + 0.46 * k, y],
      ],
      RED,
      2.2,
    )
    .line(
      [
        [x, y],
        [x, y + 0.12 * k],
      ],
      RED,
      2.2,
    )
const mixer = (p: Pen, x: number, y: number, k: number, on = false) => {
  p.fill(
    [
      [x - 0.5 * k, y - 0.4 * k],
      [x + 0.5 * k, y - 0.4 * k],
      [x + 0.62 * k, y - 0.95 * k],
      [x - 0.62 * k, y - 0.95 * k],
    ],
    TEAL,
  ).line([
    [x - 0.5 * k, y - 0.4 * k],
    [x + 0.5 * k, y - 0.4 * k],
    [x + 0.62 * k, y - 0.95 * k],
    [x - 0.62 * k, y - 0.95 * k],
    [x - 0.5 * k, y - 0.4 * k],
  ])
  p.fill(
    [
      [x - 0.46 * k, y + 0.75 * k],
      [x + 0.46 * k, y + 0.75 * k],
      [x + 0.32 * k, y - 0.4 * k],
      [x - 0.32 * k, y - 0.4 * k],
    ],
    on ? '#ff9ad0' : '#c8ecf2',
  ).line(
    [
      [x - 0.46 * k, y + 0.75 * k],
      [x - 0.32 * k, y - 0.4 * k],
      [x + 0.32 * k, y - 0.4 * k],
      [x + 0.46 * k, y + 0.75 * k],
    ],
    INK,
    1.3,
  )
  if (on) {
    const swirl: P[] = []
    for (let i = 0; i < 22; i++) {
      const a = i * 0.55,
        r = (0.3 * k * i) / 22
      swirl.push([x + Math.cos(a) * r, y + 0.2 * k + Math.sin(a) * r])
    }
    p.line(swirl, PLUM, 1.3)
  } else
    p.line(
      [
        [x - 0.18 * k, y - 0.3 * k],
        [x + 0.18 * k, y - 0.18 * k],
      ],
      INK,
      1.3,
    )
}
const heart = (p: Pen, x: number, y: number, k: number) =>
  p
    .blob(x - 0.12 * k, y + 0.06 * k, 0.2 * k, 0.2 * k, RED, false)
    .blob(x + 0.14 * k, y + 0.02 * k, 0.22 * k, 0.24 * k, RED, false)
    .line(
      [
        [x - 0.1 * k, y + 0.2 * k],
        [x - 0.2 * k, y + 0.45 * k],
      ],
      INK,
      1.5,
    )
    .line(
      [
        [x + 0.12 * k, y + 0.2 * k],
        [x + 0.2 * k, y + 0.45 * k],
      ],
      INK,
      1.5,
    )
const drops = (p: Pen, list: readonly P[]) => {
  for (const [x, y] of list) p.blob(x, y, 0.06, 0.08, LIME)
}
const bolts = (p: Pen, x: number, y: number, n: number) => {
  for (let i = 0; i < n; i++)
    p.line(
      [
        [x + i * 0.2, y + 0.18],
        [x + i * 0.2 - 0.08, y],
        [x + i * 0.2 + 0.05, y + 0.02],
        [x + i * 0.2 - 0.04, y - 0.18],
      ],
      RED,
      1.3,
    )
}
/** A hand as somebody drew it who had only been told of them. */
const glove = (p: Pen, how: 'fist' | 'tickle' | 'pull' | 'poke') => {
  if (how === 'fist')
    return void p
      .blob(0, 0, 0.34, 0.3, GOLD)
      .line([
        [-0.14, 0.2],
        [-0.14, -0.05],
      ])
      .line([
        [0.02, 0.24],
        [0.02, -0.05],
      ])
      .line([
        [0.17, 0.2],
        [0.17, -0.02],
      ])
  p.blob(0, -0.12, 0.26, 0.24, GOLD)
  const bend = how === 'pull' ? 0.16 : 0
  for (let i = 0; i < 6; i++) {
    const a = (i - 2.5) * 0.34,
      l = how === 'poke' && i !== 2 ? 0.14 : 0.44
    p.line(
      [
        [Math.sin(a) * 0.22, -0.02 + Math.cos(a) * 0.12],
        [Math.sin(a) * (0.22 + l * 0.7), 0.02 + Math.cos(a) * l],
        ...(bend
          ? [[Math.sin(a) * 0.24, 0.02 + Math.cos(a) * l - bend] as const]
          : []),
      ],
      how === 'tickle' && i % 2 ? RED : GOLD,
      2.6,
    )
  }
}
/** Each instrument by its outline, working end to the right. */
export const drawTool = (p: Pen, tool: Tool, how = 0) => {
  if (tool === 'speculator') {
    p.line(
      [
        [-0.75, -0.75],
        [-0.45, -0.1],
      ],
      PLUM,
      4,
    ).blob(-0.4, 0, 0.2, 0.2, GOLD)
    const o = how ? 0.42 : 0.14
    p.line(
      [
        [-0.25, 0.08],
        [0.2, o + 0.1],
        [0.8, o + 0.22],
      ],
      '#c8a860',
      3.4,
    )
      .line(
        [
          [-0.25, -0.08],
          [0.2, -o - 0.1],
          [0.8, -o - 0.22],
        ],
        '#c8a860',
        3.4,
      )
      .line(
        [
          [-0.2, 0],
          [0.8, 0],
        ],
        '#c8a860',
        2.4,
      )
      .blob(-0.4, 0, 0.09, 0.09, RED, false)
  }
  if (tool === 'stimulator') {
    p.line(
      [
        [-0.75, -0.7],
        [-0.6, -0.1],
        [-0.3, 0.3],
        [0, -0.05],
        [0.35, 0.2],
      ],
      TEAL,
      2.6,
    )
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      p.line(
        [
          [0.5 + Math.cos(a) * 0.14, 0.24 + Math.sin(a) * 0.14],
          [0.5 + Math.cos(a) * 0.36, 0.24 + Math.sin(a) * 0.36],
        ],
        PLUM,
      )
    }
    p.blob(0.5, 0.24, 0.16, 0.16, PLUM)
  }
  if (tool === 'tickle') {
    p.line(
      [
        [-0.85, -0.6],
        [-0.5, -0.5],
        [-0.35, -0.15],
        [0, 0],
      ],
      '#c8a860',
      2.4,
    )
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.26 + 0.2
      p.line(
        [
          [0, 0],
          [Math.cos(a) * 0.85, Math.sin(a) * 0.85],
        ],
        ['#ff86c8', GOLD, TEAL][i % 3],
        2.2,
      )
    }
    eye(p, 0.12, 0.3, 0.13)
  }
  if (tool === 'encourager') {
    p.blob(-0.6, -0.35, 0.3, 0.3, '#ff9a3c')
      .line([
        [-0.6, -0.35],
        [-0.5, -0.3],
        [-0.55, -0.2],
        [-0.7, -0.25],
        [-0.72, -0.42],
        [-0.5, -0.5],
      ])
      .line(
        [
          [-0.45, -0.1],
          [-0.3, 0.2],
          [-0.2, -0.05],
          [-0.05, 0.25],
          [0.05, 0],
          [0.2, 0.28],
        ],
        TEAL,
        1.8,
      )
      .blob(0.5, 0.2, 0.32, 0.28, RED)
  }
  if (tool === 'grabulator') {
    p.line(
      [
        [-0.8, -0.75],
        [-0.6, -0.1],
      ],
      BLUE,
      3.4,
    )
      .line(
        [
          [-0.6, -0.1],
          [-0.3, 0.2],
          [0, 0],
          [0.25, 0.15],
        ],
        BLUE,
        2.6,
      )
      .line(
        [
          [0.25, 0.15],
          [0.45, 0.55],
          [0.85, 0.45],
        ],
        '#ff9a3c',
        2,
      )
      .line(
        [
          [0.25, 0.15],
          [0.5, -0.2],
          [0.85, -0.05],
        ],
        '#ff9a3c',
        2,
      )
  }
  if (tool === 'extractoplasm') {
    p.blob(-0.45, -0.45, 0.28, 0.36, PLUM)
      .line(
        [
          [-0.45, -0.1],
          [-0.2, 0.25],
          [0.2, 0],
          [0.7, 0.15],
        ],
        TEAL,
        3,
      )
      .line(
        [
          [0.72, 0.34],
          [0.72, -0.04],
        ],
        GOLD,
        2,
      )
      .line(
        [
          [-0.45, -0.1],
          [-0.7, 0.3],
          [-0.5, 0.6],
          [-0.3, 0.55],
        ],
        '#ff9a3c',
        2.4,
      )
  }
  if (tool === 'resonator') {
    const s: P[] = []
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * 9,
        r = 0.62 * (1 - i / 30)
      s.push([-Math.cos(a) * r - 0.1, Math.sin(a) * r])
    }
    p.line(s, BLUE, 3.4)
    for (let i = 0; i < 8; i++) {
      const a = -0.5 + i * 0.42
      p.dot(
        -Math.cos(a) * 0.86 - 0.1,
        Math.sin(a) * 0.86,
        0.1,
        [RED, '#ff9a3c', GOLD, LIME, TEAL, BLUE, PLUM, '#ff86c8'][i],
      )
    }
    p.line(
      [
        [0.45, -0.1],
        [0.65, -0.35],
        [0.95, -0.1],
      ],
      GOLD,
      2.6,
    )
  }
  if (tool === 'lullaby') {
    p.line(
      [
        [-0.85, -0.65],
        [-0.6, -0.35],
        [0.2, 0.0],
      ],
      '#6a5ac0',
      3.4,
    )
      .blob(0.45, 0.02, 0.36, 0.42, '#c9b2ff')
      .line(
        [
          [0.12, 0.16],
          [0.78, 0.16],
        ],
        INK,
      )
      .line(
        [
          [0.12, -0.14],
          [0.78, -0.14],
        ],
        INK,
      )
    for (const x of [0.32, 0.58])
      p.line(
        [
          [x - 0.08, 0.05],
          [x, -0.01],
          [x + 0.08, 0.05],
        ],
        INK,
        1.3,
      )
    p.fill(
      [
        [0.12, 0.4],
        [0.78, 0.4],
        [0.5, 0.82],
        [0.0, 0.72],
      ],
      BLUE,
    )
      .line([
        [0.12, 0.4],
        [0.78, 0.4],
        [0.5, 0.82],
        [0.0, 0.72],
        [0.12, 0.4],
      ])
      .blob(-0.04, 0.66, 0.09, 0.09, '#ffffff')
  }
}
/** One that has been put to bed, and one that has only just been. */
const bundle = (p: Pen, x: number, y: number, k: number, stars = false) => {
  p.blob(x, y, 0.32 * k, 0.4 * k, '#fff3d6')
  for (const h of [-0.26, -0.12, 0.02])
    p.line(
      [
        [x - 0.29 * k, y + (h - 0.06) * k],
        [x, y + (h + 0.03) * k],
        [x + 0.29 * k, y + (h - 0.02) * k],
      ],
      PLUM,
    )
  p.blob(x, y + 0.24 * k, 0.26 * k, 0.21 * k, '#ff9ad0').line(
    [
      [x - 0.15 * k, y + 0.29 * k],
      [x, y + 0.2 * k],
      [x + 0.15 * k, y + 0.29 * k],
    ],
    INK,
    1.4,
  )
  if (stars)
    for (const [a, b] of [
      [-0.38, 0.62],
      [0, 0.78],
      [0.38, 0.62],
    ] as const)
      p.at(x + a * k, y + b * k, 0.13 * k).burst(0, 0, 0.35, 5, GOLD)
}
/** Notes as they are written: a dot clump each, higher on the page when they are higher. */
const tune = (
  p: Pen,
  notes: readonly number[],
  x0 = -0.8,
  x1 = 0.8,
  y0 = -0.6,
  y1 = 0.5,
) =>
  notes.forEach((n, i) => {
    const x = x0 + ((x1 - x0) * i) / Math.max(1, notes.length - 1),
      y = y0 + ((y1 - y0) * (n - 1)) / 7
    p.at(x, y, notes.length > 5 ? 0.17 : 0.24).number(
      n,
      [
        RED,
        '#d8741a',
        '#b8860b',
        '#4a9a1a',
        '#138a7a',
        '#2a6ac0',
        '#6a45c8',
        '#b83a9a',
      ][n - 1],
      0.2,
    )
  })

/** The three notes of the first egg, and what the mother calls when it is time for the rest. */
export const EGG_SONG = [3, 5, 8] as const
export const CALL = [5, 8, 6, 3] as const

type Panel = (p: Pen) => void
export type SheetId =
  | 'open'
  | 'egg'
  | 'pouch'
  | 'hatch'
  | 'round-up'
  | 'amok'
  | 'remix'
  | 'return'
  | 'snack'
export type Page = { words: readonly Word[]; panels: readonly Panel[] }
const by = (
  p: Pen,
  tool: Tool,
  x: number,
  y: number,
  k: number,
  a = 0,
  how = 0,
) => drawTool(p.at(x, y, k, a), tool, how)
export const PAGES: Record<SheetId, Page> = {
  open: {
    words: ['mother', 'open'],
    panels: [
      (p) => {
        mum(p.at(-0.18, 0), { lobe: true })
        drawTool(p.back(0.74, -0.12, 0.34), 'tickle')
        p.at(0.7, 0.62, 0.26).word('tickle', RED)
      },
      (p) => {
        mum(p.at(0.1, 0), { open: true, lobe: true })
        p.at(-0.72, 0.6, 0.26).word('open', TEAL)
      },
      (p) => {
        mum(p.at(0.25, 0), { open: true })
        by(p, 'speculator', -0.5, -0.32, 0.45)
        p.at(-0.7, 0.62, 0.26).word('insert', RED)
      },
      (p) => {
        by(p, 'speculator', -0.05, -0.1, 0.8, 0, 1)
        p.at(-0.6, 0.65, 0.28).word('turn', RED)
        p.at(0.2, 0.7, 0.3).number(3)
        p.at(0.72, 0.68, 0.24).word('again')
      },
    ],
  },
  egg: {
    words: ['egg', 'extract'],
    panels: [
      (p) => {
        mum(p.at(0.25, 0), { open: true, goo: true })
        by(p, 'extractoplasm', -0.55, -0.35, 0.42)
        drops(p, [
          [-0.3, 0.1],
          [-0.5, 0.25],
          [-0.72, 0.2],
        ])
      },
      (p) => {
        mum(p.at(-0.12, 0), { open: true, lamp: 'lit', egg: true })
        drawTool(p.back(0.74, -0.62, 0.36), 'stimulator')
        bolts(p, 0.72, 0.2, 1)
      },
      (p) => {
        mum(p.at(0.2, 0), { open: true, drum: 'out' })
        glove(p.at(-0.75, 0.66, 0.34, -0.7), 'fist')
        p.arrow([-0.6, 0.48], [-0.38, 0.16])
        glove(p.at(-0.82, -0.02, 0.32, -1.5), 'pull')
      },
      (p) => {
        mum(p.at(-0.1, 0.05, 0.85), { open: true, drum: 'out' })
        drawTool(p.back(0.42, -0.46, 0.4), 'grabulator')
        egg(p, 0.76, 0.5, 0.4)
        p.arrow([0.1, 0.0], [0.55, 0.4])
      },
    ],
  },
  pouch: {
    words: ['partner', 'open'],
    panels: [
      (p) => {
        tune(p, [1, 2, 3, 4, 5, 6, 7, 8], -0.85, 0.5)
        by(p, 'resonator', -0.45, 0.58, 0.32)
        p.arrow([-0.1, -0.75], [0.9, 0.5])
      },
      (p) => {
        dad(p.at(-0.2, 0), 'shut', true)
        p.arrow([0.3, -0.3], [0.6, -0.3])
        p.at(0.76, 0.5, 0.24).word('open', TEAL)
        p.blob(0.78, -0.3, 0.17, 0.17, '#7a3a1a')
      },
      (p) => {
        dad(p.at(0.3, 0), 'open')
        egg(p, -0.6, 0.35, 0.48)
        p.arrow([-0.4, 0.05], [0.0, -0.25])
        by(p, 'extractoplasm', -0.6, -0.55, 0.34)
        drops(p, [
          [-0.2, -0.45],
          [-0.04, -0.4],
        ])
      },
      (p) => {
        dad(p.at(-0.4, 0), 'full')
        p.at(0.12, 0.65, 0.26).word('wait')
        egg(p, 0.5, -0.2, 0.95, true)
      },
    ],
  },
  hatch: {
    words: ['egg', 'grow'],
    panels: [
      (p) => {
        by(p, 'speculator', 0.05, -0.4, 0.66, Math.PI / 2, 1)
        egg(p, 0.02, 0.32, 0.72, true)
      },
      (p) => {
        egg(p, -0.55, 0, 0.7, true)
        tune(p, EGG_SONG, -0.02, 0.8, -0.8, 0.2)
        by(p, 'resonator', 0.55, 0.68, 0.28)
      },
      (p) => {
        for (const [i, w] of (['turn', 'tickle', 'punch'] as const).entries()) {
          const x = -0.66 + i * 0.66
          egg(p, x, -0.35, 0.5, true)
          p.at(x, 0.52, 0.27).word(w, RED)
          if (i < 2) p.arrow([x + 0.25, -0.35], [x + 0.42, -0.35], INK, 0.9)
        }
      },
      (p) => {
        p.burst(0, -0.1, 0.55, 12, LIME)
        baby(p, 0, 0, 1.1, true)
        p.line(
          [
            [-0.42, -0.45],
            [-0.28, -0.3],
            [-0.12, -0.5],
            [0.08, -0.32],
            [0.26, -0.5],
            [0.42, -0.36],
          ],
          INK,
          1.4,
        )
      },
    ],
  },
  'round-up': {
    words: ['baby', 'insert'],
    panels: [
      (p) => {
        p.fill(
          [
            [-0.1, 0.5],
            [0.95, 0.5],
            [0.95, -0.35],
            [-0.1, -0.35],
          ],
          TEAL,
        )
          .line([
            [-0.1, -0.35],
            [0.95, -0.35],
          ])
          .fill(
            [
              [-0.1, -0.36],
              [0.95, -0.36],
              [0.95, -0.75],
              [-0.1, -0.75],
            ],
            INK,
          )
        eye(p, 0.5, -0.55, 0.1)
        eye(p, 0.72, -0.55, 0.1)
        by(p, 'tickle', -0.5, -0.5, 0.42)
      },
      (p) => {
        jar(p, 0, -0.25, 1)
        baby(p, 0, 0.55, 0.6)
        p.arrow([0.45, 0.6], [0.35, 0.05])
      },
      (p) => {
        mum(p.at(-0.42, -0.05, 0.62), { joy: true })
        tune(p, CALL, -0.05, 0.85, -0.2, 0.75)
        by(p, 'resonator', 0.4, -0.6, 0.3)
      },
      (p) => {
        jar(p, 0.1, -0.2, 1.1, 6)
        lid(p, 0.1, 0.45, 1.1)
        p.at(-0.7, 0.62, 0.24).word('shut', RED)
      },
    ],
  },
  amok: {
    words: ['baby', 'sleep'],
    panels: [
      (p) => {
        dad(p.at(-0.5, 0, 0.92), 'open')
        by(p, 'lullaby', 0.38, -0.05, 0.5, 0.5)
        p.arrow([0.05, 0.62], [0.72, 0.62])
      },
      (p) => {
        baby(p, -0.62, 0.42, 0.62, true)
        by(p, 'lullaby', -0.18, 0.62, 0.4, -1.9)
        p.arrow([-0.12, -0.2], [0.22, -0.2])
        bundle(p, 0.55, -0.25, 1.0, true)
      },
      (p) => {
        bundle(p, -0.66, -0.5, 0.72)
        by(p, 'extractoplasm', -0.12, 0.02, 0.42, 3.75)
        p.line(
          [
            [0.12, 0.32],
            [0.38, 0.72],
            [0.62, 0.6],
            [0.6, 0.22],
          ],
          TEAL,
          3.2,
        ).dot(0.45, 0.71, 0.11, PLUM)
        jar(p, 0.58, -0.32, 0.86, 2)
      },
      (p) => {
        jar(p, 0.1, -0.2, 1.1, 6)
        lid(p, 0.1, 0.45, 1.1)
        p.at(-0.7, 0.62, 0.24).word('shut', RED)
      },
    ],
  },
  remix: {
    words: ['baby', 'remix'],
    panels: [
      (p) => {
        for (let i = 0; i < 4; i++)
          p.fill(
            [
              [-0.9 + i * 0.46, 0.5],
              [-0.5 + i * 0.46, 0.5],
              [-0.5 + i * 0.46, 0.05],
              [-0.9 + i * 0.46, 0.05],
            ],
            i === 2 ? INK : '#a8dccb',
          ).line([
            [-0.9 + i * 0.46, 0.5],
            [-0.5 + i * 0.46, 0.5],
            [-0.5 + i * 0.46, 0.05],
            [-0.9 + i * 0.46, 0.05],
            [-0.9 + i * 0.46, 0.5],
          ])
        heart(p, 0.22, 0.2, 0.55)
        by(p, 'encourager', 0, -0.5, 0.42, 0.7)
      },
      (p) => {
        mixer(p, -0.3, 0, 0.8)
        heart(p, -0.3, -0.62, 0.7)
        drawTool(p.back(0.6, -0.45, 0.4), 'stimulator')
        bolts(p, 0.3, 0.45, 3)
      },
      (p) => {
        mixer(p, 0.2, -0.05, 0.85)
        baby(p, -0.55, 0.55, 0.55, true)
        baby(p, 0.2, 0.25, 0.5, true)
        p.arrow([-0.3, 0.72], [0.05, 0.72])
      },
      (p) => {
        mixer(p, 0, 0, 0.8, true)
        for (const s of [-1, 1]) {
          p.line(
            [
              [s * 0.8, 0.3],
              [s * 0.8, -0.3],
            ],
            INK,
            1.6,
          ).dot(s * 0.8, -0.32, 0.12, RED)
          p.arrow([s * 0.8, 0.75], [s * 0.8, 0.42])
        }
      },
    ],
  },
  return: {
    words: ['mother', 'thanks'],
    panels: [
      (p) => {
        mum(p.at(0.3, -0.05, 0.9), { bloom: true })
        dad(p.at(-0.66, -0.25, 0.55), 'open')
        p.line(
          [
            [-0.55, 0.0],
            [-0.42, 0.5],
            [-0.28, 0.42],
          ],
          RED,
          1.8,
        )
      },
      (p) => {
        mum(p.at(0.25, -0.08, 0.9), { bloom: 'open' })
        p.fill(
          [
            [-0.95, 0.85],
            [-0.55, 0.95],
            [-0.5, 0.62],
            [-0.85, 0.55],
          ],
          '#ff9ad0',
        ).line([
          [-0.95, 0.85],
          [-0.55, 0.95],
          [-0.5, 0.62],
          [-0.85, 0.55],
          [-0.95, 0.85],
        ])
        drops(p, [[-0.42, 0.58]])
      },
      (p) => {
        mum(p.at(0.16, -0.08, 0.88), { full: true })
        by(p, 'lullaby', -0.7, -0.3, 0.36, 0.15)
        for (const [x, y, r] of [
          [-0.18, 0.66, 0.1],
          [-0.42, 0.74, 0.14],
          [-0.74, 0.7, 0.19],
        ] as const)
          p.blob(x, y, r, r * 0.8, LIME)
      },
      (p) => {
        mum(p.at(0, -0.12, 0.72), { glow: true, joy: true, lamp: 'lit' })
        p.at(-0.72, 0.7, 0.22).word('thanks', RED, 2)
      },
    ],
  },
  // Not a procedure. Nobody has ever noticed.
  snack: {
    words: ['food', 'right'],
    panels: [
      (p) => {
        p.fill(
          [
            [-0.7, 0.1],
            [0.7, 0.1],
            [0.55, 0.45],
            [-0.55, 0.45],
          ],
          '#e8b060',
        )
          .line([
            [-0.7, 0.1],
            [0.7, 0.1],
            [0.55, 0.45],
            [-0.55, 0.45],
            [-0.7, 0.1],
          ])
          .line(
            [
              [-0.75, 0],
              [-0.4, -0.1],
              [0, 0],
              [0.4, -0.1],
              [0.75, 0],
            ],
            LIME,
            2,
          )
          .fill(
            [
              [-0.7, -0.15],
              [0.7, -0.15],
              [0.6, -0.4],
              [-0.6, -0.4],
            ],
            '#e8b060',
          )
          .line([
            [-0.7, -0.15],
            [0.7, -0.15],
            [0.6, -0.4],
            [-0.6, -0.4],
            [-0.7, -0.15],
          ])
      },
      (p) => {
        by(p, 'extractoplasm', -0.35, 0.3, 0.55, -0.6)
        drops(p, [
          [0.15, -0.15],
          [0.2, -0.38],
          [0.12, -0.6],
        ])
      },
      (p) => {
        p.fill(
          [
            [-0.4, 0.05],
            [0.4, 0.05],
            [0.4, -0.25],
            [-0.4, -0.25],
          ],
          '#e8b060',
        ).line([
          [-0.4, 0.05],
          [0.4, 0.05],
          [0.4, -0.25],
          [-0.4, -0.25],
          [-0.4, 0.05],
        ])
        for (const s of [-1, 1])
          p.line(
            [
              [s * 0.55, 0.2],
              [s * 0.7, -0.1],
              [s * 0.55, -0.4],
            ],
            RED,
          ).line(
            [
              [s * 0.75, 0.3],
              [s * 0.92, -0.1],
              [s * 0.75, -0.5],
            ],
            RED,
          )
        p.at(0, 0.62, 0.26).word('again', RED)
      },
      (p) => mum(p.at(0, -0.02, 0.9), { joy: true }),
    ],
  },
}
/** What hangs under each instrument: its two uses, neither of them explained. */
export const CARDS: Record<Tool, readonly [Panel, Panel]> = {
  speculator: [PAGES.open.panels[2]!, PAGES.hatch.panels[0]!],
  stimulator: [PAGES.egg.panels[1]!, PAGES.remix.panels[1]!],
  tickle: [PAGES.open.panels[0]!, PAGES['round-up'].panels[0]!],
  encourager: [
    (p) => {
      mum(p.at(0.2, 0), { drum: true })
      by(p, 'encourager', -0.62, 0.22, 0.42, -0.3)
    },
    PAGES.remix.panels[0]!,
  ],
  grabulator: [
    PAGES.egg.panels[3]!,
    (p) => {
      mixer(p, 0, 0, 0.7)
      for (const s of [-1, 1])
        p.line(
          [
            [s * 0.8, 0.3],
            [s * 0.8, -0.3],
          ],
          INK,
          1.6,
        ).dot(s * 0.8, -0.32, 0.12, RED)
      by(p, 'grabulator', 0.42, 0.62, 0.34, -1.2)
    },
  ],
  extractoplasm: [PAGES.egg.panels[0]!, PAGES.amok.panels[2]!],
  resonator: [PAGES.pouch.panels[0]!, PAGES['round-up'].panels[2]!],
  lullaby: [PAGES.amok.panels[1]!, PAGES.return.panels[2]!],
}
/** A sheet, 1 wide and 1.3 high in its own units, whose middle is at 0, 0. */
export function drawPage(m: Mold, page: Page) {
  m.fill(
    [
      [-0.5, -0.65],
      [0.5, -0.65],
      [0.5, 0.65],
      [-0.5, 0.65],
    ],
    PAPER,
  ).over(0.0004)
  m.fill(
    [
      [-0.5, 0.46],
      [0.5, 0.46],
      [0.5, 0.65],
      [-0.5, 0.65],
    ],
    '#f4a63a',
  ).over(0.0004)
  page.words.forEach((w, i) =>
    new Pen(m, -0.38 + i * 0.2, 0.555, 0.068).word(w, INK, 1.8),
  )
  for (let i = 0; i < 3; i++) m.disc([0.3 + i * 0.07, 0.555], 0.016, INK)
  page.panels.forEach((draw, i) => {
    const x = i % 2 ? 0.245 : -0.245,
      y = i < 2 ? 0.2 : -0.32
    m.afresh(2)
      .fill(
        [
          [x - 0.228, y - 0.235],
          [x + 0.228, y - 0.235],
          [x + 0.228, y + 0.235],
          [x - 0.228, y + 0.235],
        ],
        ['#ffffff', '#fdebd8', '#fdebd8', '#ffffff'][i]!,
      )
      .over(0.0002)
      .line(
        [
          [x - 0.228, y - 0.235],
          [x + 0.228, y - 0.235],
          [x + 0.228, y + 0.235],
          [x - 0.228, y + 0.235],
        ],
        0.007,
        INK,
        0,
        true,
      )
    draw(new Pen(m, x, y, 0.205))
    m.over(0.0004).disc([x - 0.19, y + 0.197], 0.026, INK, 0, 12)
    for (const [a, b] of dots(i + 1))
      m.over(0.00005).disc(
        [x - 0.19 + a * 0.024, y + 0.197 + b * 0.024],
        0.0055,
        PAPER,
        0,
        6,
      )
  })
}
/** A card, 2 wide and 1.1 high. */
export function drawCard(m: Mold, tool: Tool) {
  m.fill(
    [
      [-1, -0.55],
      [1, -0.55],
      [1, 0.55],
      [-1, 0.55],
    ],
    PAPER,
  ).over(0.0004)
  CARDS[tool].forEach((draw, i) => {
    const x = i ? 0.5 : -0.5
    m.afresh(1)
    draw(new Pen(m, x, 0, 0.43))
    m.line(
      [
        [x - 0.47, -0.51],
        [x + 0.47, -0.51],
        [x + 0.47, 0.51],
        [x - 0.47, 0.51],
      ],
      0.02,
      INK,
      0,
      true,
    )
  })
}
