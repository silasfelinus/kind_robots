// The ward: enamel, membrane and good cheer. One mesh for all of it, with the few things in
// it that move hung from parts of their own; and the glass, which is drawn last.
import { KIND, Mold } from './mold'
import type { Lump } from './mold'
import { WORDS, letters } from './glyphs'
import type { Word } from './glyphs'
import { drawCard, Pen } from './sheets'
import { TOOLS } from './tools'
import {
  CHART,
  CREVICE,
  DOOR,
  INTERCOM,
  MONITOR,
  RACK,
  REMIXER,
  ROOM,
  TILES,
  TRAY,
  WINDOW,
  inward,
  ring,
} from './places'
import { add, scale, sub, turn, about } from './math'
import type { Vec3 } from './math'

/** Moving parts of the room. */
export const W = {
  room: 0,
  lamp: 1,
  monitor: 2,
  skronk: 3,
  skronkEye: 4,
  skronkJaw: 5,
  skronkHand: 6,
  shutter: 7,
  tile: 8,
  door: 13,
  watcher: 14,
  watcherEyes: 17,
  horn: 20,
  cupboard: 21,
  screen: 23,
  screenInk: 24,
  sticker: 25,
  clock: 26,
  count: 27,
} as const
const MINT = '#a9dccb',
  CREAM = '#f6ecd2',
  TEAL = '#2f9d97',
  ORANGE = '#f08a3c',
  PLUM = '#5b3a6e',
  STEEL = '#b9c3d0',
  BRASS = '#d9a441',
  NIGHT = '#2a2140',
  PINK = '#ff9fb0'
export const rackAt = (i: number): number => RACK.from + RACK.step * i
const CYCLE: readonly (readonly [Word, string] | null)[] = [
  ['again', '#ffe06a'],
  ['mother', '#ff9d7a'],
  ['remix', '#c98be0'],
  ['baby', '#ff9fb0'],
  ['egg', '#fff0b8'],
  ['mother', '#ff9d7a'],
]
/** Where a tool hangs, by its grip. */
export const hook = (i: number): Vec3 => ring(rackAt(i), RACK.out, RACK.y)

export function ward(): Mold {
  const m = new Mold(),
    { left, right, back, front, high } = ROOM,
    wide = right - left,
    deep = front - back,
    cx = (left + right) / 2,
    cz = (front + back) / 2
  m.on(W.room)
  // Floor, walls with a dado and a rail, and a ceiling that has seen things.
  m.onSheet([cx, 0, cz], [1, 0, 0], [0, 0, 1])
  floor(m, cx, cz, wide, deep)
  const wall = (at: Vec3, along: Vec3, length: number) => {
    const plane = (y0: number, y1: number, color: string) =>
      m.onSheet([at[0], (y0 + y1) / 2, at[2]], along, [0, 1, 0]).fill(
        [
          [-length / 2, -(y1 - y0) / 2],
          [length / 2, -(y1 - y0) / 2],
          [length / 2, (y1 - y0) / 2],
          [-length / 2, (y1 - y0) / 2],
        ],
        color,
      )
    plane(1.02, high, CREAM)
    plane(0, 1.02, MINT)
    m.onSheet([at[0], 0, at[2]], along, [0, 1, 0]).over(0.001)
    for (let x = -length / 2 + 0.17; x < length / 2; x += 0.34)
      m.line(
        [
          [x, 0.1],
          [x, 0.98],
        ],
        0.008,
        '#7fbfae',
      )
    for (const y of [0.4, 0.7])
      m.line(
        [
          [-length / 2, y],
          [length / 2, y],
        ],
        0.008,
        '#7fbfae',
      )
    m.over(0.001)
      .fill(
        [
          [-length / 2, 1.0],
          [length / 2, 1.0],
          [length / 2, 1.07],
          [-length / 2, 1.07],
        ],
        ORANGE,
      )
      .fill(
        [
          [-length / 2, 0],
          [length / 2, 0],
          [length / 2, 0.09],
          [-length / 2, 0.09],
        ],
        PLUM,
      )
      .fill(
        [
          [-length / 2, high - 0.1],
          [length / 2, high - 0.1],
          [length / 2, high],
          [-length / 2, high],
        ],
        TEAL,
      )
  }
  wall([cx, 0, front], [1, 0, 0], wide)
  wall([cx, 0, back], [-1, 0, 0], wide)
  wall([right, 0, cz], [0, 0, -1], deep)
  wall([left, 0, cz], [0, 0, 1], deep)
  m.onSheet([cx, high, cz], [1, 0, 0], [0, 0, -1]).fill(
    [
      [-wide / 2, -deep / 2],
      [wide / 2, -deep / 2],
      [wide / 2, deep / 2],
      [-wide / 2, deep / 2],
    ],
    '#d8cfe0',
  )
  // Ducts, which breathe.
  m.pipe(
    [
      [left, high - 0.16, 0.4],
      [-1.4, high - 0.13, 0.5],
      [-0.6, high - 0.2, 1.9],
      [0.2, high - 0.14, 2.2],
      [right, high - 0.2, 2.1],
    ],
    0.085,
    { color: PINK, flesh: 1, shine: 0.7, sides: 9 },
  )
  for (let i = 0; i < 9; i++)
    m.lathe(
      [
        right - 0.35 - i * 0.24,
        high - 0.188 + 0.04 * Math.min(1, i / 6),
        2.108 + i * 0.012,
      ],
      [
        [0.089, -0.01],
        [0.1, 0],
        [0.089, 0.01],
      ],
      { color: '#e0708a', axis: [1, 0, 0], sides: 9, ink: false, flesh: 1 },
    )
  m.pipe(
    [
      [right - 0.12, 0, 1.9],
      [right - 0.12, high, 1.9],
    ],
    0.05,
    { color: TEAL, shine: 0.8, sides: 9 },
  ).pipe(
    [
      [right - 0.26, 0, 1.95],
      [right - 0.26, 1.7, 1.95],
      [right - 0.1, 1.9, 1.95],
      [right, 1.9, 1.95],
    ],
    0.035,
    { color: ORANGE, shine: 0.8, sides: 8, straight: true },
  )

  // The chair, built round her.
  m.lathe(
    [0, 0, 1.42],
    [
      [0.52, 0],
      [0.54, 0.05],
      [0.42, 0.09],
      [0.17, 0.13],
      [0.15, 0.36],
      [0.3, 0.46],
      [0.7, 0.5],
      [0.76, 0.55],
      [0.74, 0.6],
      [0.001, 0.6],
    ],
    { color: TEAL, shine: 0.9, sides: 26 },
  )
  m.lathe(
    [0, 0, 1.42],
    [
      [0.765, 0.535],
      [0.785, 0.55],
      [0.765, 0.565],
    ],
    { color: BRASS, shine: 1, sides: 26, ink: false },
  )
  m.soft(
    (
      [
        {
          at: [0, 1.05, 1.98],
          r: [0.62, 0.62, 0.12],
          color: '#e2556a',
          k: 0.05,
        },
        { at: [0, 1.72, 1.92], r: [0.3, 0.2, 0.1], color: '#e2556a', k: 0.1 },
        {
          at: [-0.62, 0.92, 1.6],
          to: [-0.66, 0.92, 1.18],
          r: 0.07,
          color: '#e2556a',
          k: 0.06,
        },
        {
          at: [0.62, 0.92, 1.6],
          to: [0.66, 0.92, 1.18],
          r: 0.07,
          color: '#e2556a',
          k: 0.06,
        },
      ] satisfies Lump[]
    ).map((l) => ({ flesh: 0, shine: 0.6, give: 0, ...l })),
    0.055,
  )
  m.pipe(
    [
      [-0.64, 0.88, 1.35],
      [-0.64, 0.58, 1.4],
    ],
    0.03,
    { color: BRASS, shine: 1, sides: 8 },
  ).pipe(
    [
      [0.64, 0.88, 1.35],
      [0.64, 0.58, 1.4],
    ],
    0.03,
    { color: BRASS, shine: 1, sides: 8 },
  )

  // The examination tray, on a stalk.
  m.lathe(
    [TRAY[0], 0, TRAY[2]],
    [
      [0.17, 0],
      [0.18, 0.03],
      [0.04, 0.06],
      [0.03, 0.7],
      [0.06, 0.78],
      [0.19, TRAY[1] - 0.03],
      [0.205, TRAY[1]],
      [0.205, TRAY[1]],
      [0.185, TRAY[1] + 0.004],
      [0.17, TRAY[1] - 0.018],
      [0.001, TRAY[1] - 0.022],
    ],
    { color: STEEL, shine: 1, sides: 22 },
  )
  m.onSheet([TRAY[0], TRAY[1] - 0.021, TRAY[2]], [1, 0, 0], [0, 0, 1])
  new Pen(m, 0, 0, 0.1).word('egg', '#8894a8', 1.6)

  // The rack, along the player's right hand: a cabinet with a gap under it, a back in enamel, a hook and a card each.
  const span = (i: number) => rackAt(i),
    n = TOOLS.length
  for (let i = 0; i < n; i++) {
    const a = span(i),
      q = about([0, 1, 0], (a * Math.PI) / 180),
      at = (x: number, y: number, z: number): Vec3 => turn(q, [x, y, z]),
      yaw = (a * Math.PI) / 180,
      out = RACK.out
    m.box(at(0, 0.5, out + 0.27), [0.315, 0.6, 0.26], {
      color: i % 2 ? '#f3c14e' : TEAL,
      round: 0.02,
      shine: 0.9,
      yaw,
    }).box(at(0, 0.815, out + 0.25), [0.33, 0.035, 0.32], {
      color: CREAM,
      round: 0.012,
      shine: 0.9,
      yaw,
    })
    m.box(at(0, 0.5, out + 0.135), [0.25, 0.46, 0.02], {
      color: i % 2 ? '#ffd982' : '#54beb4',
      round: 0.012,
      shine: 0.9,
      yaw,
    }).ball(at(0.09, 0.52, out + 0.115), 0.016, {
      color: BRASS,
      shine: 1,
      sides: 8,
    })
    m.box(at(0, 1.27, out + 0.2), [0.32, 0.9, 0.03], {
      color: '#e9f3ee',
      round: 0.012,
      shine: 0.8,
      yaw,
    }).box(at(0, 1.73, out + 0.19), [0.335, 0.05, 0.06], {
      color: ORANGE,
      round: 0.015,
      shine: 0.9,
      yaw,
    })
    m.pipe(
      [
        at(0, RACK.y + 0.015, out + 0.185),
        at(0, RACK.y - 0.03, out + 0.1),
        at(0, RACK.y - 0.035, out + 0.04),
        at(0, RACK.y + 0.005, out + 0.015),
      ],
      0.008,
      { color: BRASS, shine: 1, sides: 6 },
    )
    const face = at(0, 0.985, out + 0.17),
      right_: Vec3 = turn(q, [1, 0, 0])
    m.box(at(0, 0.985, out + 0.18), [0.275, 0.155, 0.008], {
      color: '#ffffff',
      round: 0.004,
      yaw,
      ink: false,
    })
    m.onSheet(face, right_, [0, 1, 0], 0.132).over(0.006)
    drawCard(m, TOOLS[i]!)
    // Legs, and the dark between them.
    m.box(at(0, 0.1, out + 0.33), [0.32, 0.2, 0.02], {
      color: '#120a1c',
      round: 0.002,
      shine: 0,
      ink: false,
      yaw,
    })
    if (i % 2 === 0)
      m.lathe(
        at(0, 0, out + 0.17),
        [
          [0.03, 0],
          [0.018, 0.05],
          [0.022, 0.2],
        ],
        { color: BRASS, shine: 1, sides: 8 },
      )
  }

  // The processing station: a counter, and on it what is unmistakably a blender.
  for (let i = 0; i < 6; i++) {
    const a = REMIXER.degrees + 42 - i * 16.8,
      q = about([0, 1, 0], (a * Math.PI) / 180),
      at = (x: number, y: number, z: number): Vec3 => turn(q, [x, y, z]),
      yaw = (a * Math.PI) / 180
    m.box(at(0, 0.43, 1.36), [0.445, 0.78, 0.4], {
      color: i % 2 ? MINT : '#c8e8dc',
      round: 0.02,
      shine: 0.8,
      yaw,
    })
      .box(at(0, 0.835, 1.3), [0.475, 0.045, 0.56], {
        color: CREAM,
        round: 0.006,
        shine: 1,
        yaw,
      })
      .box(at(0, 0.44, 1.155), [0.3, 0.58, 0.015], {
        color: i % 2 ? '#bfe9db' : '#dff4ec',
        round: 0.01,
        shine: 0.9,
        yaw,
      })
      .ball(at(0.11, 0.62, 1.142), 0.016, { color: ORANGE, shine: 1, sides: 8 })
    m.box(at(0, 1.6, 1.5), [0.444, 1.1, 0.02], {
      color: '#eef7f2',
      round: 0.004,
      shine: 0.8,
      yaw,
    })
    m.onSheet(at(0, 0, 1.489), turn(q, [1, 0, 0]), [0, 1, 0]).over(0.001)
    for (const y of [1.21, 1.63, 1.93])
      m.line(
        [
          [-0.222, y],
          [0.222, y],
        ],
        0.006,
        '#9fd4c8',
      )
    m.fill(
      [
        [-0.222, 2.06],
        [0.222, 2.06],
        [0.222, 2.15],
        [-0.222, 2.15],
      ],
      ORANGE,
    )
    // The great cycle, as it is explained to staff.
    const turn_ = CYCLE[i]
    if (!turn_) continue
    m.over(0.001).disc([0, 1.42], 0.118, turn_[1], 0, 22)
    const pen = new Pen(m, 0, 1.42, 0.082)
    pen.word(turn_[0], NIGHT, 1.7)
    if (i < 5) pen.at(2.12, 0).arrow([-0.45, 0], [0.45, 0], '#e2355a', 1.8)
  }
  // Wires, some of which are nerves.
  const face = REMIXER.at
  m.pipe(
    [
      add(face, [0.02, 0.05, -0.16]),
      add(face, [-0.12, 0.01, -0.28]),
      add(face, [-0.36, 0.02, -0.16]),
      add(face, [-0.42, 0.35, -0.1]),
    ],
    0.014,
    { color: '#c8406a', flesh: 1, sides: 7 },
  )

  // The supply cupboards on the back wall, each with something in it.
  for (const s of [0, 1]) {
    const x = 1.25 - s * 0.62
    m.box([x, 1.62, back + 0.17], [0.6, 0.72, 0.3], {
      color: '#dfeee8',
      round: 0.02,
      shine: 0.8,
    }).box([x, 1.62, back + 0.318], [0.5, 0.62, 0.01], {
      color: '#3a2a4a',
      round: 0.004,
      ink: false,
    })
  }
  for (const [x, y, c, r] of [
    [1.1, 1.4, '#8dff4a', 0.05],
    [1.24, 1.4, '#ff7fa0', 0.06],
    [1.4, 1.4, '#ffd45c', 0.045],
    [1.12, 1.68, '#66d6d0', 0.055],
    [1.34, 1.68, '#c98be0', 0.06],
    [0.5, 1.4, '#ff9a3c', 0.06],
    [0.68, 1.4, '#7fd0ff', 0.05],
    [0.78, 1.68, '#8dff4a', 0.045],
    [0.56, 1.68, '#ff7fa0', 0.055],
  ] as const)
    m.lathe(
      [x, y, back + 0.24],
      [
        [r, 0],
        [r, 0.11],
        [r * 0.7, 0.13],
        [r * 0.7, 0.16],
      ],
      { color: c, shine: 1, sides: 9, glow: 0.12, ink: false },
    )
  // A gurney under them, and a mop that has been here longer than anybody.
  m.box([1.0, 0.58, back + 0.32], [1.3, 0.08, 0.5], {
    color: '#ffb0c0',
    round: 0.035,
    shine: 0.4,
  })
  for (const x of [0.45, 1.55])
    m.pipe(
      [
        [x, 0.05, back + 0.16],
        [x, 0.54, back + 0.16],
      ],
      0.018,
      { color: STEEL, sides: 6 },
    ).pipe(
      [
        [x, 0.05, back + 0.5],
        [x, 0.54, back + 0.5],
      ],
      0.018,
      { color: STEEL, sides: 6 },
    )
  m.pipe(
    [
      [-1.55, 0.12, back + 0.12],
      [-1.42, 1.5, back + 0.08],
    ],
    0.014,
    { color: BRASS, sides: 6 },
  )
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    m.pipe(
      [
        [-1.55, 0.16, back + 0.14],
        [-1.55 + Math.cos(a) * 0.08, 0.08, back + 0.16 + Math.sin(a) * 0.06],
        [-1.55 + Math.cos(a) * 0.15, 0.02, back + 0.18 + Math.sin(a) * 0.11],
      ],
      0.014,
      { color: '#d8e87a', sides: 5, ink: false },
    )
  }

  // The way out, and what is written over it.
  m.box([DOOR[0], 1.05, back + 0.02], [0.98, 2.14, 0.06], {
    color: ORANGE,
    round: 0.02,
    shine: 0.7,
  })
  m.onSheet([DOOR[0], 2.28, back + 0.055], [-1, 0, 0], [0, 1, 0])
    .fill(
      [
        [-0.34, -0.1],
        [0.34, -0.1],
        [0.34, 0.1],
        [-0.34, 0.1],
      ],
      '#2f9d5a',
    )
    .over(0.001)
  new Pen(m, -0.22, 0, 0.075).word('leave', '#ffffff', 1.8)
  const exit = letters('EXIT')
  for (const s of exit.strokes)
    m.line(
      s.map(([x, y]) => [-0.08 + x * 0.075, -0.037 + y * 0.075] as const),
      0.014,
      '#ffffff',
    )

  // Good cheer, in frames.
  const poster = (
    at: Vec3,
    along: Vec3,
    w: number,
    h: number,
    ground: string,
    words: readonly Word[],
    ink: string,
    size = 0.09,
  ) => {
    m.onSheet(at, along, [0, 1, 0])
      .over(0.004)
      .fill(
        [
          [-w / 2 - 0.02, -h / 2 - 0.02],
          [w / 2 + 0.02, -h / 2 - 0.02],
          [w / 2 + 0.02, h / 2 + 0.02],
          [-w / 2 - 0.02, h / 2 + 0.02],
        ],
        NIGHT,
      )
      .over(0.001)
      .fill(
        [
          [-w / 2, -h / 2],
          [w / 2, -h / 2],
          [w / 2, h / 2],
          [-w / 2, h / 2],
        ],
        ground,
      )
      .over(0.001)
    words.forEach((word, i) =>
      new Pen(
        m,
        (i - (words.length - 1) / 2) * size * 2.5,
        h * 0.28,
        size,
      ).word(word, ink, 1.8),
    )
    return new Pen(m, 0, -h * 0.14, Math.min(w, h) * 0.34)
  }
  const smile = poster(
    [right - 0.002, 1.75, 1.35],
    [0, 0, -1],
    0.62,
    0.8,
    '#ffd45c',
    ['baby', 'right'],
    NIGHT,
  )
  smile
    .blob(0, 0, 0.8, 0.75, PINK)
    .blob(0, 0.15, 0.3, 0.3, '#ffffff')
    .dot(0, 0.15, 0.14)
    .line(
      [
        [-0.4, -0.3],
        [0, -0.5],
        [0.4, -0.3],
      ],
      NIGHT,
      1.6,
    )
  const wash = poster(
    [left + 0.002, 1.8, 1.55],
    [0, 0, 1],
    0.56,
    0.72,
    '#8fd8e8',
    ['you', 'after'],
    NIGHT,
  )
  wash.blob(0, -0.2, 0.35, 0.3, '#ffd45c')
  for (let i = 0; i < 7; i++)
    wash.line(
      [
        [(i - 3) * 0.1, 0],
        [(i - 3) * 0.2, 0.55],
      ],
      '#e8b020',
      1.8,
    )
  const month = poster(
    [left + 0.002, 1.72, -0.55],
    [0, 0, 1],
    0.46,
    0.62,
    '#f6b0c8',
    ['partner', 'thanks'],
    NIGHT,
    0.075,
  )
  month
    .fill(
      [
        [-0.6, -0.7],
        [0.6, -0.7],
        [0.6, 0.6],
        [-0.6, 0.6],
      ],
      '#cfc4d8',
    )
    .line([
      [-0.6, -0.7],
      [0.6, -0.7],
      [0.6, 0.6],
      [-0.6, 0.6],
      [-0.6, -0.7],
    ])
    .dot(0, -0.05, 0.05)
  // Over the instruments, the name of the place.
  const name = letters('ALIEN MIDWIFE'),
    k = 0.165,
    y0 = 2.31,
    z0 = 0.15
  m.box([right - 0.05, y0 + 0.02, z0], [0.05, 0.42, 2.62], {
    color: PLUM,
    round: 0.02,
    shine: 0.5,
  })
  m.onSheet([right - 0.078, y0, z0], [0, 0, -1], [0, 1, 0])
  for (const s of name.strokes)
    m.line(
      s.map(([x, y]) => [(x - name.width / 2) * k, (y - 0.38) * k] as const),
      0.034,
      '#ffe06a',
      0.5,
    )

  // The window, behind which somebody is always on a break.
  m.onSheet([WINDOW[0], WINDOW[1], front - 0.004], [1, 0, 0], [0, 1, 0])
    .fill(
      [
        [-0.56, -0.36],
        [0.56, -0.36],
        [0.56, 0.36],
        [-0.56, 0.36],
      ],
      '#3b3560',
    )
    .over(0.001)
    .fill(
      [
        [-0.56, -0.36],
        [0.56, -0.36],
        [0.56, -0.12],
        [-0.56, -0.05],
      ],
      '#54497e',
    )
  for (const [x, y, w, h] of [
    [0, 0.4, 1.28, 0.09],
    [0, -0.4, 1.28, 0.09],
    [-0.6, 0, 0.09, 0.86],
    [0.6, 0, 0.09, 0.86],
  ] as const)
    m.box([WINDOW[0] + x, WINDOW[1] + y, front - 0.07], [w, h, 0.14], {
      color: TEAL,
      round: 0.02,
      shine: 0.9,
    })
  // The easel the chart hangs on.
  const c = CHART,
    cq = about([0, 1, 0], c.yaw),
    on = (x: number, y: number, z: number): Vec3 =>
      add(c.at, turn(cq, [x, y, z]))
  m.box(on(0, 0, 0.03), [0.7, 0.88, 0.03], {
    color: '#8a5a3a',
    round: 0.012,
    shine: 0.6,
    yaw: c.yaw,
  }).box(on(0, 0.44, 0.0), [0.6, 0.05, 0.06], {
    color: STEEL,
    round: 0.015,
    shine: 1,
    yaw: c.yaw,
  })
  m.pipe(
    [on(-0.25, -0.42, 0.05), [on(-0.34, 0, 0.1)[0], 0, on(-0.34, 0, 0.1)[2]]],
    0.018,
    { color: '#8a5a3a', sides: 6 },
  ).pipe(
    [on(0.25, -0.42, 0.05), [on(0.34, 0, 0.1)[0], 0, on(0.34, 0, 0.1)[2]]],
    0.018,
    { color: '#8a5a3a', sides: 6 },
  )

  // ---- What moves.
  // A lamp on a stalk, with teeth, and the light it is proud of.
  m.on(W.lamp)
    .lathe(
      [0, 0, 0],
      [
        [0.3, -0.02],
        [0.34, 0.0],
        [0.3, 0.1],
        [0.12, 0.2],
        [0.05, 0.28],
      ],
      { color: TEAL, shine: 0.9, sides: 20 },
    )
    .lathe(
      [0, -0.016, 0],
      [
        [0.001, 0],
        [0.29, 0],
        [0.3, 0.01],
      ],
      { color: '#fff3c0', glow: 1, sides: 20, ink: false },
    )
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    m.lathe(
      [Math.cos(a) * 0.31, -0.02, Math.sin(a) * 0.31],
      [
        [0.028, 0],
        [0.001, 0.07],
      ],
      {
        color: CREAM,
        axis: [Math.cos(a) * -0.2, -1, Math.sin(a) * -0.2],
        sides: 5,
      },
    )
  }
  // The monitor: an eye socket with a screen in it.
  m.on(W.monitor).soft(
    (
      [
        { at: [0, 0, 0.1], r: [0.4, 0.3, 0.12], color: '#8a6ab8', k: 0.05 },
        { at: [-0.34, 0.12, 0.06], r: 0.08, color: '#a884d8', k: 0.06 },
        { at: [0.36, -0.1, 0.06], r: 0.09, color: '#a884d8', k: 0.06 },
        {
          at: [0.0, 0.28, 0.08],
          to: [0.05, 0.6, 0.12],
          r: 0.055,
          end: 0.04,
          color: '#8a6ab8',
          k: 0.08,
        },
        {
          at: [0, 0, -0.06],
          r: [0.335, 0.235, 0.1],
          color: '#5a3a86',
          k: 0.02,
          cut: true,
        },
      ] satisfies Lump[]
    ).map((l) => ({ flesh: 0.9, shine: 0.8, give: 0, ...l })),
    0.034,
  )
  m.on(W.screen).lathe(
    [0, 0, 0],
    [
      [1.0, 0],
      [0.98, 0.02],
      [0.001, 0.04],
    ],
    {
      color: '#2f6a5a',
      axis: [0, 0, -1],
      sides: 24,
      glow: 0.35,
      ink: false,
      shine: 0.2,
    },
  )
  // Matron Skronk, who is very busy.
  m.on(W.skronk)
    .soft(
      (
        [
          {
            at: [0, 0, 0],
            r: [0.105, 0.125, 0.035],
            color: '#b8d84a',
            k: 0.03,
          },
          {
            at: [0, -0.16, 0.0],
            r: [0.15, 0.06, 0.035],
            color: '#ffffff',
            k: 0.03,
          },
          {
            at: [-0.1, 0.09, 0],
            to: [-0.17, 0.15, 0],
            r: 0.022,
            end: 0.012,
            color: '#8aa82a',
            k: 0.03,
          },
          {
            at: [0.1, 0.09, 0],
            to: [0.17, 0.15, 0],
            r: 0.022,
            end: 0.012,
            color: '#8aa82a',
            k: 0.03,
          },
          {
            at: [0, 0.135, 0],
            r: [0.085, 0.035, 0.03],
            color: '#ffffff',
            k: 0.02,
          },
          {
            at: [0, 0.0, -0.03],
            to: [0.0, -0.045, -0.055],
            r: 0.022,
            end: 0.028,
            color: '#d8ef7a',
            k: 0.02,
          },
        ] satisfies Lump[]
      ).map((l) => ({ flesh: 0.3, shine: 0.4, give: 0, glow: 0.25, ...l })),
      0.018,
    )
    .box([0, 0.145, -0.032], [0.035, 0.011, 0.006], {
      color: '#e2355a',
      round: 0.002,
      ink: false,
    })
    .box([0, 0.145, -0.032], [0.011, 0.035, 0.006], {
      color: '#e2355a',
      round: 0.002,
      ink: false,
    })
  for (const s of [-1, 1])
    m.on(W.skronkEye)
      .ball([s * 0.042, 0, 0], [0.034, 0.04, 0.02], {
        color: '#ffffff',
        glow: 0.5,
        sides: 12,
      })
      .ball([s * 0.042 + 0.004, -0.004, -0.017], [0.014, 0.017, 0.006], {
        color: '#1c0f26',
        sides: 8,
        ink: false,
      })
  m.on(W.skronkJaw)
    .ball([0, 0, 0], [0.048, 0.03, 0.012], { color: '#4a1030', sides: 12 })
    .box([0, 0.02, -0.01], [0.06, 0.012, 0.006], {
      color: '#fffbe0',
      round: 0.002,
      ink: false,
    })
  m.on(W.skronkHand).soft(
    [
      { at: [0, 0, 0], r: [0.032, 0.036, 0.02], color: '#b8d84a', k: 0.02 },
      ...[-1, 0, 1].map((x): Lump => ({
        at: [x * 0.018, 0.028, 0],
        to: [x * 0.034, 0.072, 0],
        r: 0.01,
        end: 0.012,
        color: '#d8ef7a',
        k: 0.012,
      })),
    ].map(
      (l) => ({ flesh: 0.3, shine: 0.4, give: 0, glow: 0.25, ...l }) as Lump,
    ),
    0.013,
  )
  // The shutter over the instruments, down until somebody has said hello.
  m.on(W.shutter)
  for (let i = 0; i < n; i++) {
    const a = span(i),
      q = about([0, 1, 0], (a * Math.PI) / 180),
      at = (x: number, y: number, z: number): Vec3 => turn(q, [x, y, z]),
      yaw = (a * Math.PI) / 180,
      z = RACK.out + 0.0
    for (let k = 0; k < 5; k++)
      m.box(at(0, 0.94 + k * 0.158, z), [0.285, 0.15, 0.014], {
        color: k % 2 ? '#d8dfe6' : '#eef2f5',
        round: 0.005,
        shine: 0.9,
        yaw,
      })
    m.onSheet(at(0, 1.26, z - 0.009), turn(q, [1, 0, 0]), [0, 1, 0]).over(0.001)
    if (i % 2) new Pen(m, 0, 0, 0.075).word('shut', '#e2355a', 1.8)
    else new Pen(m, 0, 0, 0.075).word('wait', '#5b3a6e', 1.8)
  }
  // Five tiles that sound the same but for one.
  TILES.forEach((_, i) => {
    m.on(W.tile + i).box([0, 0, 0], [0.235, 0.235, 0.02], {
      color: i % 2 ? '#8fd8c8' : '#f3c14e',
      round: 0.02,
      shine: 1,
    })
    m.onSheet([0, 0, -0.011], [1, 0, 0], [0, 1, 0]).over(0.001)
    new Pen(m, 0, 0, 0.065).word(
      (['food', 'wait', 'power', 'sing', 'thanks'] as const)[i]!,
      '#5b3a6e',
      1.8,
    )
  })
  m.on(W.door)
    .box([0, 0, 0], [0.86, 2.0, 0.05], { color: TEAL, round: 0.03, shine: 0.8 })
    .lathe(
      [0, 0.45, 0.026],
      [
        [0.2, 0],
        [0.22, 0.012],
        [0.19, 0.02],
        [0.17, 0.008],
        [0.001, 0.006],
      ],
      { color: '#8fd8e8', axis: [0, 0, 1], sides: 18, shine: 1 },
    )
    .lathe(
      [0.32, -0.02, 0.03],
      [
        [0.03, 0],
        [0.018, 0.02],
        [0.03, 0.05],
        [0.001, 0.07],
      ],
      { color: BRASS, axis: [0, 0, 1], sides: 12, shine: 1 },
    )
  // Three of the staff.
  const staff: Lump[][] = [
    [
      { at: [0, 0, 0], r: [0.13, 0.17, 0.05], color: '#e07a5a', k: 0.04 },
      {
        at: [0, 0.16, 0],
        to: [0.03, 0.26, 0],
        r: 0.03,
        end: 0.05,
        color: '#ffb08a',
        k: 0.04,
      },
      { at: [0, -0.24, 0], r: [0.2, 0.1, 0.05], color: '#8fd8c8', k: 0.05 },
    ],
    [
      { at: [0, 0.02, 0], r: [0.17, 0.11, 0.05], color: '#7aa8e8', k: 0.04 },
      {
        at: [-0.16, 0.08, 0],
        to: [-0.24, 0.16, 0],
        r: 0.025,
        color: '#7aa8e8',
        k: 0.03,
      },
      {
        at: [0.16, 0.08, 0],
        to: [0.24, 0.16, 0],
        r: 0.025,
        color: '#7aa8e8',
        k: 0.03,
      },
      { at: [0, -0.2, 0], r: [0.17, 0.12, 0.05], color: '#8fd8c8', k: 0.05 },
    ],
    [
      { at: [0, 0, 0], r: [0.09, 0.21, 0.05], color: '#d8c84a', k: 0.04 },
      { at: [0, -0.28, 0], r: [0.18, 0.1, 0.05], color: '#ff9fb0', k: 0.05 },
      { at: [0.09, -0.05, -0.02], r: 0.035, color: '#ffffff', k: 0.01 },
    ],
  ]
  staff.forEach((lumps, i) => {
    m.on(W.watcher + i).soft(
      lumps.map((l) => ({ flesh: 0.4, shine: 0.4, give: 0, ...l })),
      0.034,
    )
    const e =
      i === 1 ? [-0.09, -0.03, 0.03, 0.09] : i === 0 ? [-0.05, 0.05] : [0]
    m.on(W.watcherEyes + i)
    for (const x of e)
      m.ball([x, 0, 0], i === 2 ? 0.055 : 0.032, {
        color: '#ffffff',
        shine: 1,
        sides: 10,
      }).ball([x, 0, i === 2 ? -0.046 : -0.026], i === 2 ? 0.022 : 0.013, {
        color: '#1c0f26',
        sides: 7,
        ink: false,
      })
  })
  // The intercom: a horn with a throat.
  m.on(W.horn).lathe(
    [0, 0, 0],
    [
      [0.05, -0.16],
      [0.045, -0.06],
      [0.07, 0.0],
      [0.16, 0.07],
      [0.175, 0.075],
      [0.165, 0.065],
      [0.06, -0.01],
      [0.001, -0.05],
    ],
    {
      color: '#e8a0c8',
      axis: [0, 0, 1],
      sides: 18,
      flesh: 0.8,
      shine: 0.8,
      lobes: [6, 0.05],
    },
  )
  for (const s of [0, 1])
    m.on(W.cupboard + s)
      .box([0.25, 0, 0], [0.5, 0.62, 0.015], {
        color: '#bfe3d8',
        round: 0.01,
        shine: 0.9,
      })
      .ball([0.45, 0, 0.018], 0.016, { color: BRASS, shine: 1, sides: 8 })
  m.on(W.screenInk).onSheet([0, 0, 0], [1, 0, 0], [0, 1, 0])
  new Pen(m, 0, 0, 0.14).word('thanks', '#ffe06a', 2)
  // A sticker, for the brave.
  m.on(W.sticker).lathe(
    [0, 0, 0],
    [
      [0.075, 0],
      [0.075, 0.004],
      [0.001, 0.006],
    ],
    {
      color: '#ffd45c',
      axis: [0, 0, -1],
      sides: 24,
      lobes: [12, 0.07],
      shine: 0.9,
    },
  )
  m.onSheet([0, 0, -0.0065], [1, 0, 0], [0, 1, 0])
  new Pen(m, 0, 0.012, 0.042).word('right', '#e2355a', 2.4)
  m.on(W.clock).lathe(
    [0, 0, 0],
    [
      [0.15, 0],
      [0.16, 0.02],
      [0.14, 0.03],
      [0.001, 0.026],
    ],
    { color: CREAM, axis: [0, 0, -1], sides: 20, shine: 0.8 },
  )
  m.onSheet([0, 0, -0.031], [1, 0, 0], [0, 1, 0])
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2
    m.disc([Math.sin(a) * 0.115, Math.cos(a) * 0.115], 0.007, NIGHT, 0, 6)
  }
  m.line(
    [
      [0, 0],
      [0.05, 0.05],
    ],
    0.012,
    NIGHT,
  )
    .line(
      [
        [0, 0],
        [-0.02, 0.1],
      ],
      0.009,
      NIGHT,
    )
    .line(
      [
        [0, 0],
        [-0.09, -0.03],
      ],
      0.006,
      '#e2355a',
    )
  void WORDS
  void scale
  void sub
  void inward
  void CREVICE
  void INTERCOM
  void MONITOR
  return m
}
function floor(m: Mold, cx: number, cz: number, wide: number, deep: number) {
  // Printed as a sheet, then told that it is a floor.
  const first = m.mesh.looks.length / 4,
    n = 6
  for (let i = 0; i < n; i++)
    for (let k = 0; k < n; k++)
      m.fill(
        [
          [-wide / 2 + (wide * i) / n, -deep / 2 + (deep * k) / n],
          [-wide / 2 + (wide * (i + 1)) / n, -deep / 2 + (deep * k) / n],
          [-wide / 2 + (wide * (i + 1)) / n, -deep / 2 + (deep * (k + 1)) / n],
          [-wide / 2 + (wide * i) / n, -deep / 2 + (deep * (k + 1)) / n],
        ],
        '#4fae9f',
      )
  for (let i = first; i < m.mesh.looks.length / 4; i++)
    m.mesh.looks[i * 4 + 3] = KIND.floor
  void cx
  void cz
}
