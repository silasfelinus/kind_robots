// Midwivish, the language on every wall. Its rules hold everywhere, so that it can be learned:
//   a ring is a being; an open ring is an open one
//   a word and its opposite are each other's mirror image, top to bottom
//   a verb has a hand's hook on it, and points the way it goes
//   dots count: one dot is one, up to eight, and a note is written as its number
//   what stands under a wavy line happens again; what stands over a flat one has already happened
// Strokes are in a square from -1 to 1, and are drawn with a round nib.
export type Stroke = readonly (readonly [number, number])[]
const arc = (
  x: number,
  y: number,
  r: number,
  from: number,
  to: number,
  n = 12,
): Stroke =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180
    return [x + Math.cos(a) * r, y + Math.sin(a) * r] as const
  })
const ring = (x = 0, y = 0, r = 0.55) => arc(x, y, r, 0, 360, 18)
const flip = (strokes: readonly Stroke[]): Stroke[] =>
  strokes.map((s) => s.map(([x, y]) => [x, -y] as const))
/** The hook that makes a mark something one does. */
const HOOK: Stroke = [
  [0.62, 0.95],
  [0.86, 0.78],
  [0.72, 0.58],
]

const OPEN: Stroke[] = [
  arc(0, -0.05, 0.55, 125, 415),
  [
    [-0.32, 0.42],
    [-0.62, 0.9],
  ],
  [
    [0.32, 0.42],
    [0.62, 0.9],
  ],
]
const BEFORE: Stroke[] = [
  [
    [-0.8, 0.55],
    [0.8, 0.55],
  ],
  [
    [0, 0.3],
    [0, -0.7],
  ],
  [
    [-0.3, -0.35],
    [0, -0.7],
    [0.3, -0.35],
  ],
]
const INSERT: Stroke[] = [
  arc(0, -0.35, 0.5, 200, 340),
  [
    [0, 0.95],
    [0, -0.3],
  ],
  [
    [-0.28, 0.02],
    [0, -0.3],
    [0.28, 0.02],
  ],
  HOOK,
]
const RIGHT: Stroke[] = [
  arc(0, 0.25, 0.6, 200, 340),
  [
    [-0.35, 0.55],
    [-0.35, 0.8],
  ],
  [
    [0.35, 0.55],
    [0.35, 0.8],
  ],
]
const GROW: Stroke[] = [
  arc(0, -0.65, 0.22, 0, 360),
  arc(0, 0.2, 0.62, 0, 360, 18),
]
/** A lid that has come down, with its lashes. */
const SLEEP: Stroke[] = [
  arc(0, 0.35, 0.75, 205, 335),
  [
    [-0.42, -0.28],
    [-0.6, -0.72],
  ],
  [
    [0, -0.4],
    [0, -0.9],
  ],
  [
    [0.42, -0.28],
    [0.6, -0.72],
  ],
]

export const WORDS = {
  open: OPEN,
  shut: flip(OPEN),
  before: BEFORE,
  after: flip(BEFORE),
  insert: INSERT,
  extract: flip(INSERT),
  right: RIGHT,
  wrong: flip(RIGHT),
  grow: GROW,
  shrink: flip(GROW),
  sleep: SLEEP,
  wake: flip(SLEEP),
  being: [ring()],
  /** A ring with three stalks. */
  mother: [
    ring(0, -0.25, 0.55),
    [
      [-0.35, 0.18],
      [-0.55, 0.75],
    ],
    [
      [0, 0.3],
      [0, 0.9],
    ],
    [
      [0.35, 0.18],
      [0.55, 0.75],
    ],
  ],
  /** A ring on a tall neck, with a pouch. */
  partner: [
    ring(0, 0.6, 0.3),
    [
      [0, 0.3],
      [0, -0.35],
    ],
    arc(0, -0.6, 0.35, 180, 360),
    [
      [-0.35, -0.6],
      [0.35, -0.6],
    ],
  ],
  baby: [
    ring(0, -0.15, 0.36),
    [
      [-0.14, 0.2],
      [-0.24, 0.5],
    ],
    [
      [0.14, 0.2],
      [0.24, 0.5],
    ],
  ],
  egg: [
    Array.from({ length: 21 }, (_, i) => {
      const a = (i / 20) * Math.PI * 2
      return [
        Math.sin(a) * 0.5,
        Math.cos(a) * (Math.cos(a) > 0 ? 0.8 : 0.6),
      ] as const
    }),
  ],
  you: [
    ring(0, 0.45, 0.28),
    [
      [-0.7, -0.1],
      [0, 0.05],
      [0.7, -0.1],
    ],
    [
      [-0.7, -0.1],
      [-0.8, -0.4],
    ],
    [
      [-0.7, -0.1],
      [-0.6, -0.45],
    ],
    [
      [-0.7, -0.1],
      [-0.95, -0.3],
    ],
    [
      [0.7, -0.1],
      [0.8, -0.4],
    ],
    [
      [0.7, -0.1],
      [0.6, -0.45],
    ],
    [
      [0.7, -0.1],
      [0.95, -0.3],
    ],
  ],
  again: [
    [
      [-0.8, 0.2],
      [-0.4, 0.5],
      [0, 0.2],
      [0.4, -0.1],
      [0.8, 0.2],
    ],
    [
      [-0.8, -0.3],
      [-0.4, 0],
      [0, -0.3],
      [0.4, -0.6],
      [0.8, -0.3],
    ],
  ],
  wait: [
    ring(0, 0, 0.7),
    [
      [0, 0.1],
      [0, -0.1],
    ],
    [
      [-0.35, 0.1],
      [-0.35, -0.1],
    ],
    [
      [0.35, 0.1],
      [0.35, -0.1],
    ],
  ],
  turn: [
    arc(0, 0, 0.6, 60, 340),
    [
      [0.25, -0.42],
      [0.56, -0.2],
      [0.62, -0.6],
    ],
    HOOK,
  ],
  stimulate: [
    [
      [-0.2, 0.85],
      [-0.45, 0.05],
      [0.05, 0.15],
      [-0.25, -0.8],
    ],
    HOOK,
  ],
  tickle: [
    [
      [-0.75, -0.6],
      [-0.5, 0.35],
      [-0.25, -0.6],
      [0, 0.35],
      [0.25, -0.6],
      [0.5, 0.35],
    ],
    HOOK,
  ],
  punch: [
    ring(-0.1, 0, 0.38),
    [
      [-0.95, 0.35],
      [-0.6, 0.2],
    ],
    [
      [-1, 0],
      [-0.62, 0],
    ],
    [
      [-0.95, -0.35],
      [-0.6, -0.2],
    ],
    [
      [0.45, 0.35],
      [0.45, -0.35],
    ],
    HOOK,
  ],
  pull: [
    [
      [-0.75, 0],
      [0.45, 0],
    ],
    [
      [-0.42, 0.32],
      [-0.78, 0],
      [-0.42, -0.32],
    ],
    [
      [0.45, 0.4],
      [0.45, -0.4],
    ],
    HOOK,
  ],
  sing: [
    arc(-0.35, -0.45, 0.24, 0, 360),
    [
      [-0.11, -0.45],
      [-0.11, 0.75],
      [0.35, 0.45],
    ],
    arc(0.35, -0.1, 0.35, -50, 50, 6),
    arc(0.35, -0.1, 0.6, -45, 45, 6),
  ],
  remix: [
    [
      [-0.6, 0.8],
      [-0.4, -0.6],
      [0.4, -0.6],
      [0.6, 0.8],
    ],
    [
      [-0.25, -0.35],
      [0.25, 0.15],
    ],
    [
      [0.25, -0.35],
      [-0.25, 0.15],
    ],
    HOOK,
  ],
  power: [
    ring(0, 0, 0.8),
    [
      [0.1, 0.5],
      [-0.2, 0],
      [0.2, 0],
      [-0.1, -0.5],
    ],
  ],
  food: [
    arc(0, 0, 0.7, 180, 360),
    [
      [-0.8, 0],
      [0.8, 0],
    ],
    [
      [-0.3, 0.3],
      [-0.2, 0.6],
    ],
    [
      [0.1, 0.3],
      [0.2, 0.6],
    ],
  ],
  leave: [
    [
      [-0.7, -0.8],
      [-0.7, 0.8],
      [0.1, 0.8],
      [0.1, -0.8],
    ],
    [
      [-0.25, 0],
      [0.85, 0],
    ],
    [
      [0.5, 0.35],
      [0.85, 0],
      [0.5, -0.35],
    ],
  ],
  thanks: [
    arc(-0.3, 0.2, 0.33, 0, 200),
    arc(0.3, 0.2, 0.33, -20, 180),
    [
      [-0.62, 0.12],
      [0, -0.75],
      [0.62, 0.12],
    ],
  ],
} as const satisfies Record<string, readonly Stroke[]>
export type Word = keyof typeof WORDS
/** Pairs that mean each other's opposite. */
export const OPPOSITES: readonly (readonly [Word, Word])[] = [
  ['open', 'shut'],
  ['before', 'after'],
  ['insert', 'extract'],
  ['right', 'wrong'],
  ['grow', 'shrink'],
  ['sleep', 'wake'],
]

/** A number up to eight, as dots in a clump of its own. */
export function dots(n: number): (readonly [number, number])[] {
  const rows: Record<number, number[]> = {
      1: [1],
      2: [2],
      3: [1, 2],
      4: [2, 2],
      5: [2, 1, 2],
      6: [3, 3],
      7: [3, 1, 3],
      8: [3, 2, 3],
    },
    list = rows[n] ?? [1]
  return list.flatMap((count, r) =>
    Array.from(
      { length: count },
      (_, i) =>
        [
          (i - (count - 1) / 2) * 0.42,
          ((list.length - 1) / 2 - r) * 0.42,
        ] as const,
    ),
  )
}

/** Capital letters in single strokes, for the few words that have to be read by a person: the title, and the way out. */
const LETTERS: Record<string, readonly Stroke[]> = {
  A: [
    [
      [0, 0],
      [0.5, 1],
      [1, 0],
    ],
    [
      [0.2, 0.38],
      [0.8, 0.38],
    ],
  ],
  D: [
    [
      [0, 0],
      [0, 1],
      [0.55, 0.95],
      [0.95, 0.5],
      [0.55, 0.05],
      [0, 0],
    ],
  ],
  E: [
    [
      [0.9, 1],
      [0, 1],
      [0, 0],
      [0.9, 0],
    ],
    [
      [0, 0.52],
      [0.7, 0.52],
    ],
  ],
  F: [
    [
      [0.9, 1],
      [0, 1],
      [0, 0],
    ],
    [
      [0, 0.52],
      [0.7, 0.52],
    ],
  ],
  G: [
    [
      [0.92, 0.82],
      [0.5, 1],
      [0.05, 0.6],
      [0.1, 0.2],
      [0.5, 0],
      [0.92, 0.2],
      [0.92, 0.48],
      [0.55, 0.48],
    ],
  ],
  I: [
    [
      [0.5, 0],
      [0.5, 1],
    ],
  ],
  L: [
    [
      [0, 1],
      [0, 0],
      [0.8, 0],
    ],
  ],
  M: [
    [
      [0, 0],
      [0.05, 1],
      [0.5, 0.35],
      [0.95, 1],
      [1, 0],
    ],
  ],
  N: [
    [
      [0, 0],
      [0, 1],
      [0.9, 0],
      [0.9, 1],
    ],
  ],
  R: [
    [
      [0, 0],
      [0, 1],
      [0.7, 0.95],
      [0.8, 0.7],
      [0.65, 0.5],
      [0, 0.48],
    ],
    [
      [0.45, 0.48],
      [0.95, 0],
    ],
  ],
  S: [
    [
      [0.9, 0.85],
      [0.5, 1],
      [0.08, 0.8],
      [0.25, 0.55],
      [0.75, 0.45],
      [0.92, 0.2],
      [0.5, 0],
      [0.05, 0.15],
    ],
  ],
  T: [
    [
      [0, 1],
      [1, 1],
    ],
    [
      [0.5, 1],
      [0.5, 0],
    ],
  ],
  W: [
    [
      [0, 1],
      [0.22, 0],
      [0.5, 0.65],
      [0.78, 0],
      [1, 1],
    ],
  ],
  X: [
    [
      [0, 1],
      [0.95, 0],
    ],
    [
      [0.95, 1],
      [0, 0],
    ],
  ],
  Y: [
    [
      [0, 1],
      [0.5, 0.5],
      [1, 1],
    ],
    [
      [0.5, 0.5],
      [0.5, 0],
    ],
  ],
  O: [arc(0.5, 0.5, 0.5, 0, 360, 16)],
  U: [
    [
      [0, 1],
      [0, 0.3],
      [0.25, 0.03],
      [0.7, 0.03],
      [0.95, 0.3],
      [0.95, 1],
    ],
  ],
  P: [
    [
      [0, 0],
      [0, 1],
      [0.7, 0.95],
      [0.85, 0.72],
      [0.7, 0.48],
      [0, 0.45],
    ],
  ],
  C: [
    [
      [0.92, 0.82],
      [0.5, 1],
      [0.05, 0.6],
      [0.1, 0.2],
      [0.5, 0],
      [0.92, 0.18],
    ],
  ],
  H: [
    [
      [0, 0],
      [0, 1],
    ],
    [
      [0.9, 0],
      [0.9, 1],
    ],
    [
      [0, 0.5],
      [0.9, 0.5],
    ],
  ],
  K: [
    [
      [0, 0],
      [0, 1],
    ],
    [
      [0.85, 1],
      [0, 0.45],
      [0.9, 0],
    ],
  ],
  V: [
    [
      [0, 1],
      [0.5, 0],
      [1, 1],
    ],
  ],
  B: [
    [
      [0, 0],
      [0, 1],
      [0.65, 0.95],
      [0.72, 0.7],
      [0.6, 0.53],
      [0, 0.52],
    ],
    [
      [0.6, 0.53],
      [0.9, 0.3],
      [0.7, 0.03],
      [0, 0],
    ],
  ],
}
/** A line of capitals, a unit high, from its left end; and how long it came out. */
export function letters(
  text: string,
  gap = 0.34,
): { strokes: Stroke[]; width: number } {
  const strokes: Stroke[] = []
  let x = 0
  for (const c of text) {
    if (c === ' ') {
      x += 0.7
      continue
    }
    const made = LETTERS[c] ?? [],
      wide = c === 'I' ? 0.3 : 1
    for (const s of made)
      strokes.push(
        s.map(([a, b]) => [x + (c === 'I' ? a - 0.35 : a), b] as const),
      )
    x += wide + gap
  }
  return { strokes, width: x - gap }
}

/** A word as an SVG path in a square from -1 to 1, for whatever is made of a page and not of paint. */
export const inkPath = (word: Word): string =>
  (WORDS[word] as readonly Stroke[])
    .map(
      (s) =>
        'M' +
        s.map(([x, y]) => `${+x.toFixed(2)} ${+(-y).toFixed(2)}`).join('L'),
    )
    .join('')
