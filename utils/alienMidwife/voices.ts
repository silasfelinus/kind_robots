// Who is in the ward, by ear: a patient with two throats, a father made of kazoo, a matron on a
// bad line, twelve babies of six kinds, and eight instruments. Recipes, like everything in the
// Organic Orchestra (../organic-orchestra); nothing here is a recording.
import { book } from '../organicOrchestra/recipe'
import type { Making, Recipe } from '../organicOrchestra/recipe'
import type { Bench, Vowel } from '../organicOrchestra/bench'
import type { Dice } from '../organicOrchestra/dice'
import { hz } from '../organicOrchestra/theory'

type Said = {
  /** Notes, in halves from her lowest C. */ notes: readonly number[]
  each: number
  mouth: readonly Vowel[]
  gap?: number
  breath?: number
  wet?: number
  in?: number
  slide?: number
  /** Sung, not said. */ sung?: boolean
}

// ---- Moobleth: two throats a fifth apart, and something bubbling behind them
const mum = book('mother', 'voice')
function moo(
  { dice, bench }: Pick<Making, 'dice' | 'bench'>,
  s: Said,
  base = -26,
  size = 1.35,
): Bench {
  const step = s.each + (s.gap ?? 0),
    long = step * s.notes.length + 0.25,
    b = bench(long)
  s.notes.forEach((n, i) => {
    const f = hz(base + n),
      at = i * step,
      l = s.each + (s.gap ? 0 : 0.03),
      to = f * 2 ** ((s.slide ?? 0) / 12)
    b.tone({
      at,
      long: l,
      f: [
        [0, f * 0.94],
        [0.15, f],
        [1, to],
      ],
      much: 0.5,
      wave: 'saw',
      in: s.in ?? 0.03,
      out: 0.05,
      vib: [0.35, dice.between(4.5, 6), 0.3],
      shake: 0.7,
    })
    b.tone({
      at,
      long: l,
      f: [
        [0, f * 1.49],
        [1, to * 1.5],
      ],
      much: 0.22,
      wave: 'saw',
      in: 0.05,
      out: 0.06,
      vib: [0.4, 5.1, 0.2],
      shake: 0.9,
    }).tone({
      at,
      long: l,
      f: f / 2,
      much: 0.4,
      wave: 'tri',
      in: 0.04,
      out: 0.08,
    })
    b.air({
      at,
      long: l,
      f: 1500,
      q: 0.8,
      much: s.breath ?? 0.05,
      in: 0.04,
      out: 0.06,
    })
  })
  const m = s.mouth,
    k = Math.max(1, m.length - 1)
  b.mouth(
    m.map((v, i) => [(i / k) * 0.85, v] as const),
    size,
    6,
    0.1,
  )
  if (s.wet)
    b.scatter(Math.round(6 * s.wet), 0, long - 0.15, (at) =>
      b.bubble(dice.between(160, 520), at, 0.12 * s.wet!, 0.06),
    )
  return b
}
const up = (d: Dice, n: number, from = 0, reach = 5) => {
  let k = from
  return Array.from({ length: n }, () => (k += d.between(-1.5, reach)))
}
mum.add('mum-hello', 'greet call', 4, 1, (m) =>
  moo(m, {
    notes: [
      [0, 4, 7, 12],
      [7, 4, 7, 12],
      [0, 7, 5, 12],
      [4, 7, 12, 7],
    ][m.take]!,
    each: 0.24,
    mouth: ['u', 'a', 'o', 'a'],
    wet: 0.6,
  }),
)
mum.add(
  'mum-hum',
  'melody response tuned',
  13,
  0,
  (m) =>
    m
      .bench(0.72)
      .tone({
        long: 0.62,
        f: [
          [0, m.f * 0.95],
          [0.1, m.f],
          [1, m.f],
        ],
        much: 0.5,
        wave: 'saw',
        in: 0.05,
        out: 0.16,
        vib: [0.2, 5.2, 0.4],
      })
      .tone({
        long: 0.62,
        f: m.f / 2,
        much: 0.25,
        wave: 'saw',
        in: 0.05,
        out: 0.18,
      })
      .tone({ long: 0.62, f: m.f, much: 0.5, in: 0.04, out: 0.2 })
      .mouth(
        [
          [0, 'm'],
          [0.25, 'o'],
          [1, 'u'],
        ],
        1.1,
        4,
        0.3,
      ),
  (t) => t,
)
mum.add('mum-laugh', 'joy reply', 8, 0, (m) => {
  const n = 4 + (m.take % 4),
    top = m.dice.between(6, 12)
  return moo(m, {
    notes: Array.from(
      { length: n },
      (_, i) => top - i * 1.8 + m.dice.between(-1, 1),
    ),
    each: 0.1,
    gap: 0.05,
    mouth: ['a', 'e', 'a', 'o'],
    breath: 0.16,
    wet: 0.5,
  })
})
mum.add('mum-giggle', 'joy short', 8, -2, (m) =>
  moo(m, {
    notes: [9 + m.dice.between(-2, 4), 6 + m.dice.between(-2, 3), 8].slice(
      0,
      2 + (m.take % 2),
    ),
    each: 0.08,
    gap: 0.04,
    mouth: ['e', 'a'],
    breath: 0.14,
  }),
)
mum.add('mum-ooh', 'surprise rise', 8, -1, (m) =>
  moo(m, {
    notes: [m.dice.between(2, 7)],
    each: m.dice.between(0.3, 0.55),
    slide: m.dice.between(3, 9),
    mouth: ['u', 'o', 'u'],
    wet: 0.4,
  }),
)
mum.add('mum-ahh', 'relief fall', 6, -1, (m) =>
  moo(m, {
    notes: [m.dice.between(9, 13)],
    each: m.dice.between(0.7, 1.1),
    slide: -m.dice.between(7, 12),
    mouth: ['a', 'o', 'u'],
    breath: 0.2,
    wet: 0.6,
  }),
)
mum.add('mum-groan', 'effort strain contraction', 8, 0, (m) =>
  moo(m, {
    notes: [m.dice.between(-1, 3), m.dice.between(3, 6)],
    each: m.dice.between(0.4, 0.6),
    slide: 2,
    mouth: ['u', 'e', 'a', 'o'],
    breath: 0.12,
    wet: 1.2,
  }),
)
mum.add('mum-chat', 'speech reply phrase', 14, -2, (m) =>
  moo(m, {
    notes: up(m.dice, 2 + (m.take % 4), 1, 4).map((n) => n % 12),
    each: m.dice.between(0.11, 0.18),
    gap: 0.015,
    mouth: Array.from({ length: 4 }, () =>
      m.dice.pick(['a', 'e', 'o', 'u', 'i'] as const),
    ),
    wet: 0.3,
  }),
)
mum.add('mum-ask', 'speech question', 8, -2, (m) =>
  moo(m, {
    notes: [2, 4, 3 + (m.take % 3), 11 + m.dice.between(-1, 2)],
    each: 0.14,
    mouth: ['o', 'a', 'e', 'i'],
    slide: 1,
  }),
)
mum.add('mum-ahem', 'hint polite', 4, -2, (m) =>
  moo(m, {
    notes: [1, 6 + m.take],
    each: 0.17,
    gap: 0.06,
    mouth: ['u', 'm', 'm'],
    breath: 0.1,
    in: 0.01,
  }),
)
mum.add('mum-hmph', 'disapproval glare fall', 5, 1, (m) =>
  moo(m, {
    notes: [5, -3],
    each: 0.2,
    gap: 0.03,
    slide: -3,
    mouth: ['m', 'e', 'u'],
    breath: 0.18,
    in: 0.008,
  }),
)
mum.add('mum-tut', 'disapproval click', 4, -5, ({ dice, bench }) => {
  const b = bench(0.62)
  for (const at of [0, 0.2, 0.4])
    b.air({
      at,
      long: 0.03,
      f: dice.between(1900, 2600),
      q: 5,
      much: 0.6,
      pluck: true,
    }).tone({
      at,
      long: 0.02,
      f: [
        [0, 900],
        [1, 2000],
      ],
      much: 0.3,
      pluck: true,
    })
  return b
})
mum.add('mum-coo', 'soft tender', 8, -4, (m) =>
  moo(
    m,
    {
      notes: [7 + (m.take % 3), 4, ...(m.take % 2 ? [7] : [])],
      each: 0.28,
      mouth: ['u', 'o', 'u'],
      breath: 0.08,
    },
    -26,
    1.25,
  ),
)
mum.add('mum-gasp', 'surprise breath', 4, -2, (m) =>
  m
    .bench(0.6)
    .air({
      long: 0.45,
      f: [
        [0, 500],
        [1, 1700],
      ],
      q: 1.6,
      much: 0.6,
      in: 0.3,
      out: 0.02,
    })
    .add(
      moo(m, {
        notes: [6],
        each: 0.35,
        slide: 7,
        mouth: ['a', 'i'],
        breath: 0.2,
      }),
      0.05,
      0.5,
    ),
)
mum.add('mum-song', 'triumph chord long', 4, 1, (m) => {
  const b = m.bench(2.2)
  for (const [n, at] of [
    [0, 0],
    [4, 0.12],
    [7, 0.24],
    [12, 0.36],
  ] as const)
    b.add(
      moo(m, { notes: [n], each: 1.6, mouth: ['o', 'a', 'a', 'o'], wet: 0.2 }),
      at,
      0.5,
    )
  return b
})
mum.add('mum-kiss', 'smack', 4, -2, ({ dice, bench }) =>
  bench(0.5)
    .air({
      long: 0.26,
      f: [
        [0, 500],
        [1, 1600],
      ],
      q: 7,
      much: 0.5,
      in: 0.12,
      out: 0.01,
    })
    .tone({
      at: 0.26,
      long: 0.09,
      f: [
        [0, 380],
        [1, dice.between(1100, 1500)],
      ],
      much: 0.8,
      pluck: true,
      in: 0.001,
    })
    .air({ at: 0.26, long: 0.02, f: 1800, q: 0.8, much: 0.6, pluck: true }),
)
/** The finale of the finale. */
mum.add('mum-burp', 'burp enormous', 2, 5, ({ dice, bench }) => {
  const long = 3.4,
    f = dice.between(66, 72),
    b = bench(long)
  b.tone({
    long,
    f: [
      [0, f * 0.8],
      [0.12, f * 1.3],
      [0.4, f],
      [0.62, f * 1.5],
      [0.8, f * 1.15],
      [1, f * 0.55],
    ],
    much: 0.8,
    wave: 'pulse',
    width: [
      [0, 0.15],
      [0.5, 0.35],
      [1, 0.2],
    ],
    in: 0.06,
    out: 0.35,
    shake: 9,
    trem: [0.3, 21],
  })
    .tone({
      long,
      f: [
        [0, f * 0.4],
        [0.4, f * 0.5],
        [1, f * 0.28],
      ],
      much: 0.7,
      wave: 'tri',
      in: 0.08,
      out: 0.4,
      shake: 5,
    })
    .air({
      long,
      f: [
        [0, 600],
        [0.5, 1300],
        [1, 400],
      ],
      q: 1,
      much: 0.35,
      in: 0.1,
      out: 0.5,
      trem: [0.6, 27],
    })
  b.mouth(
    [
      [0, 'u'],
      [0.12, 'o'],
      [0.4, 'a'],
      [0.65, 'e'],
      [0.85, 'o'],
      [1, 'u'],
    ],
    1.5,
    4,
    0.25,
  )
  b.scatter(26, 0.2, 3.1, (at) =>
    b.bubble(dice.between(120, 700), at, 0.3, dice.between(0.05, 0.12)),
  )
  return b.drive(1.6).room(1.8, 0.25, 0.5)
})
mum.add('mum-bloat', 'pressure rise uneasy', 3, 1, ({ dice, bench }) => {
  const f = dice.between(52, 60),
    long = 2.4
  return bench(long)
    .tone({
      long,
      f: [
        [0, f],
        [0.3, f * 1.4],
        [0.45, f * 1.2],
        [0.8, f * 2.4],
        [1, f * 3],
      ],
      much: 0.7,
      wave: 'tri',
      in: 0.2,
      out: 0.06,
      trem: [0.7, 11],
      shake: 3,
    })
    .tone({
      long,
      f: [
        [0, 190],
        [1, 760],
      ],
      much: 0.18,
      in: 0.6,
      out: 0.05,
      vib: [0.8, 9],
    })
    .room(1.2, 0.2)
})

// ---- Dennis: a kazoo in a waistcoat
const dad = book('dennis', 'voice')
function kazoo(
  { dice, bench }: Pick<Making, 'dice' | 'bench'>,
  s: Said,
  base = 1,
): Bench {
  const step = s.each + (s.gap ?? 0),
    b = bench(step * s.notes.length + 0.12)
  s.notes.forEach((n, i) => {
    const f = hz(base + n),
      at = i * step,
      l = s.each
    b.tone({
      at,
      long: l,
      f: [
        [0, f * 0.92],
        [0.2, f],
        [1, f * 2 ** ((s.slide ?? 0) / 12)],
      ],
      much: 0.5,
      wave: 'pulse',
      width: 0.28,
      in: s.in ?? 0.012,
      out: 0.03,
      vib: [s.sung ? 0.2 : 0.5, dice.between(6.5, 9), 0.25],
      shake: s.sung ? 0.2 : 1.2,
    }).tone({
      at,
      long: l,
      f: f * 2,
      much: 0.16,
      wave: 'saw',
      in: 0.01,
      out: 0.03,
    })
  })
  // The paper in him.
  b.drive(2.2).mouth(
    s.mouth.map(
      (v, i) => [(i / Math.max(1, s.mouth.length - 1)) * 0.85, v] as const,
    ),
    0.72,
    3.2,
    0.35,
  )
  return b.sieve('high', 240)
}
dad.add(
  'dad-hum',
  'melody response tuned',
  13,
  -2,
  (m) =>
    kazoo(
      m,
      { notes: [m.note], each: 0.42, mouth: ['u', 'o', 'u'], sung: true },
      0,
    ),
  (t) => t,
)
dad.add('dad-chat', 'speech worry phrase', 14, -4, (m) =>
  kazoo(m, {
    notes: up(m.dice, 3 + (m.take % 4), 2, 3).map((n) => n % 14),
    each: m.dice.between(0.07, 0.12),
    gap: 0.015,
    mouth: Array.from({ length: 4 }, () =>
      m.dice.pick(['e', 'i', 'o', 'a'] as const),
    ),
  }),
)
dad.add('dad-hm', 'speech short doubt', 8, -5, (m) =>
  kazoo(m, {
    notes: m.take % 2 ? [5, 3] : [3, 6],
    each: 0.12,
    mouth: ['m', 'u', 'm'],
  }),
)
dad.add('dad-proud', 'joy fanfare', 5, -2, (m) =>
  kazoo(m, {
    notes: [
      [0, 4, 7, 12],
      [7, 7, 12],
      [0, 7, 4, 7, 12],
      [5, 9, 12],
      [0, 5, 9, 12],
    ][m.take]!,
    each: 0.13,
    gap: 0.02,
    mouth: ['o', 'a', 'a'],
  }),
)
dad.add('dad-giggle', 'joy tickled', 8, -4, (m) =>
  kazoo(m, {
    notes: Array.from(
      { length: 4 + (m.take % 3) },
      (_, i) => 12 - (i % 2) * 3 + m.dice.between(-1, 2),
    ),
    each: 0.06,
    gap: 0.035,
    mouth: ['i', 'e', 'i'],
  }),
)
dad.add('dad-yelp', 'surprise stripe', 6, -2, (m) =>
  kazoo(m, {
    notes: [12 + m.dice.between(0, 5)],
    each: 0.2,
    slide: m.dice.between(3, 7),
    in: 0.004,
    mouth: ['a', 'i'],
  }),
)
dad.add('dad-faint', 'fall swoon', 5, -1, (m) => {
  const b = m.bench(1.35)
  return b
    .add(
      kazoo(m, {
        notes: [14, 11, 7, 2],
        each: 0.2,
        slide: -2,
        mouth: ['a', 'o', 'u'],
      }),
    )
    .tone({
      at: 0.95,
      long: 0.3,
      f: [
        [0, 170],
        [0.2, 80],
        [1, 55],
      ],
      much: 0.6,
      pluck: true,
    })
    .air({
      at: 0.95,
      long: 0.12,
      f: [
        [0, 1200],
        [1, 300],
      ],
      q: 0.8,
      much: 0.4,
      pluck: true,
    })
})
dad.add('dad-calm', 'soft sigh', 6, -6, (m) =>
  kazoo(m, {
    notes: [7, 4],
    each: 0.26,
    slide: -1,
    in: 0.05,
    mouth: ['o', 'u'],
  }),
)
/** Rubber, being asked for a little more. */
dad.add(
  'dad-inflate',
  'balloon squeak rise tuned',
  13,
  -1,
  ({ f, dice, bench }) =>
    bench(0.6)
      .air({
        long: 0.3,
        f: [
          [0, 700],
          [1, 1700],
        ],
        q: 1.4,
        much: 0.25,
        in: 0.05,
        out: 0.1,
      })
      .tone({
        at: 0.16,
        long: 0.34,
        f: [
          [0, f * 1.6],
          [0.3, f * 2.02],
          [0.7, f * 2],
          [1, f * 2.25],
        ],
        much: 0.5,
        wave: 'pulse',
        width: 0.2,
        in: 0.02,
        out: 0.05,
        shake: 2,
        trem: [0.4, dice.between(40, 70)],
      })
      .sieve(
        'band',
        [
          [0, 1200],
          [1, 2600],
        ],
        0.8,
      ),
  (t) => t,
)
dad.add(
  'dad-rib',
  'xylophone tuned melody',
  16,
  -3,
  ({ f, bench }) =>
    bench(0.7)
      .ring(
        f,
        [
          [1, 1, 0.55],
          [3.94, 0.35, 0.14],
          [9.2, 0.12, 0.05],
        ],
        0.6,
      )
      .air({ long: 0.01, f: 2600, q: 1, much: 0.3, pluck: true }),
  (t) => t - 1,
)

// ---- Matron Skronk, over the intercom
const boss = book('skronk', 'voice')
boss.add(
  'skronk',
  'speech speaker nonsense',
  10,
  -3,
  ({ dice, take, bench }) => {
    const n = 5 + (take % 6),
      b = bench(n * 0.16 + 0.5)
    let at = 0.05
    for (let i = 0; i < n; i++) {
      const long = dice.between(0.07, 0.17),
        f = dice.between(170, 290) * (i === n - 1 ? 1.4 : 1)
      b.tone({
        at,
        long,
        f: [
          [0, f],
          [1, f * dice.between(0.8, 1.35)],
        ],
        much: 0.6,
        wave: 'saw',
        in: 0.008,
        out: 0.02,
        shake: 2,
      }).air({
        at,
        long: long * 0.4,
        f: dice.between(2500, 4200),
        q: 1,
        much: dice.chance(0.4) ? 0.3 : 0.05,
      })
      at += long * (dice.chance(0.2) ? 1.9 : 1.05)
    }
    b.mouth(
      Array.from(
        { length: n },
        (_, i) =>
          [i / n, dice.pick(['a', 'e', 'i', 'o', 'u'] as const)] as const,
      ),
      0.95,
      6,
      0.1,
    )
      .sieve('band', 1300, 0.6)
      .drive(3.4)
    return b
      .air({ long: at + 0.1, f: 2600, q: 0.6, much: 0.025, in: 0.01 })
      .scatter(6, 0, at, (t) =>
        b.air({ at: t, long: 0.006, f: 4000, q: 0.7, much: 0.3, pluck: true }),
      )
  },
)

// ---- The babies: six kinds, and each of the six can say the same things
export const BABY_KINDS = [
  'squeaker',
  'burbler',
  'honker',
  'clacker',
  'whistler',
  'accordion',
] as const
export type BabyKind = (typeof BABY_KINDS)[number]
type Cry = (
  m: Making,
  b: Bench,
  note: number,
  at: number,
  long: number,
  to?: number,
  much?: number,
) => void
/** How each makes one note. */
const CRY: Record<BabyKind, Cry> = {
  squeaker: ({ dice }, b, n, at, long, to = n, much = 1) => {
    const f = hz(n + 24),
      g = hz(to + 24)
    b.tone({
      at,
      long,
      f: [
        [0, f * 0.7],
        [0.12, f * 1.02],
        [0.8, g],
        [1, g * 0.8],
      ],
      much: 0.4 * much,
      wave: 'pulse',
      width: 0.16,
      in: 0.006,
      out: 0.025,
      shake: 1.5,
    })
      .tone({
        at,
        long,
        f: [
          [0, f * 0.7],
          [0.12, f],
          [0.8, g],
          [1, g * 0.8],
        ],
        much: 0.3 * much,
        in: 0.006,
        out: 0.03,
      })
      .air({
        at,
        long,
        f: 3600,
        q: 1.2,
        much: 0.12 * much,
        in: 0.004,
        out: 0.03,
      })
    void dice
  },
  burbler: ({ dice }, b, n, at, long, to = n, much = 1) => {
    const f = hz(n),
      g = hz(to),
      k = Math.max(2, Math.round(long / 0.052))
    b.tone({
      at,
      long,
      f: [
        [0, f],
        [1, g],
      ],
      much: 0.35 * much,
      wave: 'tri',
      in: 0.01,
      out: 0.03,
      trem: [0.85, 19],
    })
    for (let i = 0; i < k; i++)
      b.bubble(
        (f + ((g - f) * i) / k) * dice.pick([1.5, 2, 2, 2.5]),
        at + (long * i) / k,
        0.5 * much,
        0.06,
        0.45,
      )
  },
  honker: (_, b, n, at, long, to = n, much = 1) => {
    const f = hz(n),
      g = hz(to),
      s = b.side(long + 0.02)
    s.tone({
      long,
      f: [
        [0, f * 0.8],
        [0.1, f],
        [0.8, g],
        [1, g * 0.9],
      ],
      much: 0.7,
      wave: 'saw',
      in: 0.006,
      out: 0.025,
    })
      .tone({
        long,
        f: [
          [0, f * 0.8],
          [0.1, f],
          [0.8, g],
          [1, g * 0.9],
        ],
        much: 0.3,
        wave: 'pulse',
        width: 0.3,
        in: 0.006,
        out: 0.025,
      })
      .mouth(
        [
          [0, 'o'],
          [0.2, 'a'],
          [1, 'o'],
        ],
        0.75,
        5,
        0.12,
      )
      .drive(1.6)
    b.add(s, at, 0.8 * much)
  },
  clacker: ({ dice }, b, n, at, long, to = n, much = 1) => {
    const k = Math.max(2, Math.round(long / 0.058))
    for (let i = 0; i < k; i++) {
      const f = hz(n + ((to - n) * i) / k + (i % 2 ? 19 : 12))
      b.ring(
        f,
        [
          [1, 1, 0.07],
          [2.71, 0.6, 0.035],
          [5.2, 0.3, 0.016],
        ],
        0.75 * much * dice.between(0.6, 1),
        at + (long * i) / k,
      ).air({
        at: at + (long * i) / k,
        long: 0.007,
        f: 3400,
        q: 0.9,
        much: 0.3 * much,
        pluck: true,
      })
    }
  },
  whistler: (_, b, n, at, long, to = n, much = 1) => {
    const f = hz(n + 24),
      g = hz(to + 24)
    b.tone({
      at,
      long,
      f: [
        [0, f * 0.9],
        [0.12, f],
        [0.7, g],
        [1, g],
      ],
      much: 0.55 * much,
      in: 0.02,
      out: 0.04,
      vib: [0.35, 6.5, 0.3],
    }).air({
      at,
      long,
      f: [
        [0, f],
        [1, g],
      ],
      q: 14,
      much: 0.16 * much,
      in: 0.015,
      out: 0.05,
    })
  },
  accordion: ({ dice }, b, n, at, long, to = n, much = 1) => {
    const s = b.side(long + 0.05)
    for (const [k, d] of [
      [0, 0.994],
      [0, 1.007],
      [4, 1.004],
      [7, dice.between(0.97, 0.995)],
    ] as const) {
      const f = hz(n + k) * d,
        g = hz(to + k) * d
      s.tone({
        long,
        f: [
          [0, f],
          [0.75, g],
          [1, g * 0.93],
        ],
        much: 0.24,
        wave: 'pulse',
        width: 0.4,
        in: 0.03,
        out: 0.04,
        shake: 0.8,
      })
    }
    s.air({
      long,
      f: [
        [0, 900],
        [1, 1700],
      ],
      q: 1.4,
      much: 0.22,
      in: 0.03,
      out: 0.04,
    })
    if (dice.chance(0.5))
      s.tone({
        at: long * 0.6,
        long: long * 0.4,
        f: hz(n + 18.5),
        much: 0.12,
        wave: 'pulse',
        width: 0.1,
      })
    b.add(s.sieve('high', 220), at, much)
  },
}
/** Two of everybody: what is said, in notes and moments. */
const WORDS: Record<
  string,
  {
    tags: string
    takes: number
    level: number
    say: (
      m: Making,
      cry: (
        n: number,
        at: number,
        long: number,
        to?: number,
        much?: number,
      ) => void,
    ) => number
  }
> = {
  note: {
    tags: 'note part tuned',
    takes: 5,
    level: -3,
    say: (m, c) => {
      c(m.note, 0, 0.17)
      return 0.24
    },
  },
  held: {
    tags: 'note long part tuned',
    takes: 3,
    level: -4,
    say: (m, c) => {
      c(m.note, 0, 0.46)
      return 0.55
    },
  },
  chirp: {
    tags: 'speech happy',
    takes: 4,
    level: -5,
    say: (m, c) => {
      let at = 0
      for (const n of [
        [0, 5],
        [4, 0, 7],
        [2, 9],
        [7, 4, 7, 12],
      ][m.take]!) {
        c(n, at, 0.09)
        at += 0.11
      }
      return at + 0.05
    },
  },
  eek: {
    tags: 'surprise run',
    takes: 2,
    level: -2,
    say: (m, c) => {
      c(7, 0, 0.26 + m.take * 0.1, 15 + m.take * 3)
      return 0.45
    },
  },
  laugh: {
    tags: 'joy cackle',
    takes: 3,
    level: -3,
    say: (m, c) => {
      let at = 0
      for (let i = 0; i < 5 + m.take; i++) {
        c(i % 2 ? 4 - i * 0.4 : 9 - i * 0.4, at, 0.065)
        at += 0.095
      }
      return at + 0.04
    },
  },
  whee: {
    tags: 'flight rise fall',
    takes: 2,
    level: -4,
    say: (m, c) => {
      c(0, 0, 0.3, 12)
      c(12, 0.3, 0.28, m.take ? 2 : 7)
      return 0.62
    },
  },
  taunt: {
    tags: 'cheek nyah tuned',
    takes: 2,
    level: -2,
    say: (m, c) => {
      const at = [0, 0.15, 0.3, 0.45, 0.6],
        k = m.take ? [7, 4, 9, 7, 4] : [7, 7, 4, 9, 4]
      k.forEach((n, i) => c(n, at[i]!, 0.13))
      return 0.78
    },
  },
  ouch: {
    tags: 'bonked fall',
    takes: 2,
    level: -3,
    say: (m, c) => {
      c(9, 0, 0.34, m.take ? -5 : -8)
      return 0.4
    },
  },
  yawn: {
    tags: 'sleep soft',
    takes: 2,
    level: -8,
    say: (m, c) => {
      c(4, 0, 0.5, 9, 0.7)
      c(9, 0.5, 0.6, -3, 0.5)
      return 1.2
    },
  },
}
const kids = book('baby', 'voice')
for (const kind of BABY_KINDS)
  for (const [word, w] of Object.entries(WORDS))
    kids.add(
      `${kind}-${word}`,
      `${kind} ${w.tags}`,
      w.takes,
      w.level,
      (m) => {
        const b = m.bench(1.35),
          long = w.say(m, (n, at, l, to, much) =>
            CRY[kind](m, b, n, at, l, to, much),
          ),
          cut = m.bench(Math.min(1.35, long + 0.08))
        return cut.add(b)
      },
      w.tags.includes('tuned')
        ? (t) =>
            word === 'note'
              ? [-5, 0, 4, 7, 12][t]!
              : word === 'held'
                ? [-5, 2, 9][t]!
                : 0
        : undefined,
    )
kids.add('baby-snore', 'sleep breath slow', 12, -9, ({ dice, take, bench }) => {
  const b = bench(1.5),
    f = 120 * 2 ** ((take % 6) / 5)
  b.tone({
    long: 0.55,
    f: [
      [0, f],
      [1, f * 1.5],
    ],
    much: 0.4,
    wave: 'saw',
    in: 0.2,
    out: 0.06,
    trem: [0.8, dice.between(24, 34)],
  })
    .air({
      long: 0.55,
      f: [
        [0, 900],
        [1, 1700],
      ],
      q: 2,
      much: 0.2,
      in: 0.2,
      out: 0.05,
      trem: [0.6, 28],
    })
    .sieve('low', 2400)
  return b.tone({
    at: 0.7,
    long: 0.55,
    f: [
      [0, hz(28 + (take % 5))],
      [1, hz(21 + (take % 5))],
    ],
    much: 0.22,
    in: 0.08,
    out: 0.25,
    vib: [0.4, 7],
  })
})
kids.add(
  'babies-all',
  'choir texture together tuned',
  8,
  -1,
  (m) => {
    const long = 1.6,
      b = m.bench(long + 0.1)
    BABY_KINDS.forEach((k, i) => {
      for (let j = 0; j < 2; j++)
        CRY[k](
          m,
          b,
          m.note + [0, 4, 7, 12][(i + j * 2) % 4]! - (i === 4 ? 12 : 0),
          m.dice.between(0, 0.12),
          long * m.dice.between(0.7, 0.95),
          undefined,
          0.3,
        )
    })
    return b.sieve('low', 3600)
  },
  [0, 5, -3, -5, 2, 7, -7, -10],
)

// ---- The instruments that are nobody's machine
const kit = book('tool', 'instrument')
/** Clear as a bell, and disgusting at both ends. It carries every puzzle that is a tune, so nothing else may sound like it. */
kit.add(
  'reso',
  'resonator melody clue tuned',
  14,
  2,
  ({ f, bench }) =>
    bench(0.62)
      .tone({
        long: 0.55,
        f: [
          [0, f * 0.93],
          [0.07, f],
          [1, f],
        ],
        much: 0.5,
        in: 0.014,
        out: 0.16,
        vib: [0.16, 5.6, 0.35],
      })
      .tone({
        long: 0.55,
        f: [
          [0, f * 1.86],
          [0.07, f * 2],
          [1, f * 2],
        ],
        much: 0.34,
        in: 0.02,
        out: 0.2,
      })
      .tone({ long: 0.5, f: f * 3, much: 0.22, in: 0.03, out: 0.24 })
      .tone({ long: 0.4, f: f * 4, much: 0.13, in: 0.02, out: 0.2 })
      .tone({ long: 0.3, f: f * 5, much: 0.07, in: 0.02, out: 0.2 })
      .air({
        long: 0.05,
        f: [
          [0, 900],
          [1, 2400],
        ],
        q: 3,
        much: 0.16,
        pluck: true,
      })
      .tone({
        at: 0.5,
        long: 0.07,
        f: [
          [0, f * 2],
          [1, f * 3.6],
        ],
        much: 0.16,
        pluck: true,
      }),
  (t) => t * 2 - 3,
)
kit.add(
  'reso-breath',
  'resonator listening soft tuned',
  6,
  -8,
  ({ f, bench }) =>
    bench(1.1)
      .tone({ long: 1, f, much: 0.4, in: 0.25, out: 0.4, vib: [0.2, 4.5] })
      .air({ long: 1, f: f * 2, q: 16, much: 0.3, in: 0.2, out: 0.4 }),
  (t) => t * 4 - 12,
)
kit.add(
  'tickle-run',
  'tickle shimmer rattle',
  14,
  -5,
  ({ dice, take, bench }) => {
    const b = bench(0.4),
      n = 7 + (take % 4)
    for (let i = 0; i < n; i++)
      b.ring(
        hz([24, 28, 31, 36, 33][(i + take) % 5]!) * dice.between(0.99, 1.01),
        [
          [1, 1, 0.12],
          [2.76, 0.3, 0.05],
        ],
        0.24,
        i * 0.036,
      ).air({
        at: i * 0.036,
        long: 0.02,
        f: dice.between(6000, 9500),
        q: 1,
        much: 0.22,
        pluck: true,
      })
    return b
  },
)
kit.add(
  'encourage',
  'encourager knock spring tuned',
  14,
  1,
  ({ f, bench }) =>
    bench(0.6)
      .ring(
        f,
        [
          [1, 1, 0.3],
          [2.4, 0.5, 0.1],
          [4.1, 0.2, 0.04],
        ],
        0.8,
        0,
        [
          [0, 1.3],
          [0.05, 1],
          [1, 1],
        ],
      )
      .tone({
        long: 0.08,
        f: [
          [0, 240],
          [1, 70],
        ],
        much: 0.7,
        pluck: true,
      })
      .air({ long: 0.02, f: 2000, q: 0.8, much: 0.4, pluck: true })
      .tone({
        at: 0.06,
        long: 0.45,
        f: f * 2,
        much: 0.14,
        wave: 'tri',
        pluck: true,
        vib: [3.2, 17],
      }),
  (t) => -10 + t,
)
kit.add(
  'grab',
  'grabulator castanet click',
  12,
  -3,
  ({ dice, take, bench }) => {
    const b = bench(0.2),
      n = 1 + (take % 3),
      f = dice.between(1050, 1500)
    for (let i = 0; i < n; i++)
      b.ring(
        f * (i % 2 ? 1.12 : 1),
        [
          [1, 1, 0.05],
          [2.6, 0.5, 0.025],
        ],
        0.7,
        i * 0.05,
      ).air({
        at: i * 0.05,
        long: 0.008,
        f: 4200,
        q: 0.8,
        much: 0.4,
        pluck: true,
      })
    return b
  },
)
kit.add(
  'vacuum',
  'extractoplasm slurp glissando tuned',
  12,
  1,
  ({ f, dice, bench }) => {
    const b = bench(0.62)
    b.tone({
      long: 0.55,
      f: [
        [0, f],
        [0.8, f * 2],
        [1, f * 2.2],
      ],
      much: 0.4,
      wave: 'saw',
      in: 0.03,
      out: 0.03,
      trem: [0.45, 26],
    })
      .air({
        long: 0.55,
        f: [
          [0, 480],
          [1, 2200],
        ],
        q: 4,
        much: 0.5,
        in: 0.03,
        out: 0.02,
        trem: [0.5, 26],
      })
      .sieve(
        'low',
        [
          [0, 700],
          [1, 3200],
        ],
        2,
      )
    return b.scatter(8, 0.02, 0.5, (at) =>
      b.bubble(dice.between(130, 420) * (1 + at), at, 0.4, 0.07),
    )
  },
  (t) => -17 + t,
)
kit.add(
  'puff',
  'extractoplasm blow bass glissando tuned',
  10,
  0,
  ({ f, dice, bench }) => {
    const b = bench(0.55)
    b.air({
      long: 0.45,
      f: [
        [0, 2600],
        [1, 420],
      ],
      q: 1.3,
      much: 0.6,
      in: 0.01,
      out: 0.15,
    }).tone({
      long: 0.4,
      f: [
        [0, f * 2],
        [1, f * 0.9],
      ],
      much: 0.4,
      wave: 'tri',
      in: 0.01,
      out: 0.1,
      trem: [0.6, 31],
    })
    return b.scatter(5, 0.1, 0.45, (at) =>
      b.bubble(dice.between(200, 600), at, 0.3, 0.06),
    )
  },
  (t) => -17 + t,
)
kit.add(
  'tube-pop',
  'extractoplasm swallow pop tuned',
  8,
  2,
  ({ f, bench }) =>
    bench(0.5)
      .air({
        long: 0.14,
        f: [
          [0, 600],
          [1, 3000],
        ],
        q: 5,
        much: 0.5,
        in: 0.08,
        out: 0.005,
      })
      .tone({
        at: 0.14,
        long: 0.12,
        f: [
          [0, f],
          [0.25, f * 2],
          [1, f * 2.1],
        ],
        much: 0.9,
        pluck: true,
        in: 0.001,
      })
      .tone({
        at: 0.15,
        long: 0.28,
        f: [
          [0, 220],
          [1, 80],
        ],
        much: 0.5,
        pluck: true,
      })
      .air({ at: 0.14, long: 0.02, f: 2400, q: 0.8, much: 0.5, pluck: true }),
  [0, 2, 4, 5, 7, 9, 11, 12],
)
kit.add(
  'lullaby-coo',
  'lullaby mallet asleep mumble',
  6,
  -5,
  ({ dice, bench }) => {
    const b = bench(1)
    b.tone({
      long: 0.42,
      f: [
        [0, 180],
        [1, 250],
      ],
      much: 0.4,
      wave: 'saw',
      in: 0.12,
      out: 0.06,
      trem: [0.7, 23],
    }).tone({
      at: 0.5,
      long: 0.42,
      f: [
        [0, 330],
        [1, dice.between(200, 250)],
      ],
      much: 0.4,
      wave: 'tri',
      in: 0.05,
      out: 0.2,
    })
    return b.mouth(
      [
        [0, 'm'],
        [0.5, 'u'],
        [1, 'm'],
      ],
      0.9,
      5,
      0.2,
    )
  },
)
/** More hands than it takes, and all of them damp. */
kit.add('claps', 'applause wet joy', 6, -2, ({ dice, bench }) => {
  const b = bench(2.6)
  return b.scatter(64, 0, 2.3, (at) => {
    const l = Math.min(1, at * 6) * Math.min(1, (2.6 - at) * 0.9)
    b.air({
      at,
      long: dice.between(0.03, 0.06),
      f: dice.between(800, 2100),
      q: 1.4,
      much: 0.5 * l,
      pluck: true,
    })
    if (dice.chance(0.3))
      b.bubble(dice.between(300, 900), at + 0.01, 0.25 * l, 0.04)
  })
})
kit.add('swish', 'lullaby swing miss', 8, -6, ({ dice, bench }) =>
  bench(0.34).air({
    long: 0.3,
    f: [
      [0, 500],
      [0.6, dice.between(1500, 2200)],
      [1, 700],
    ],
    q: 1.6,
    much: 0.6,
    in: 0.14,
    out: 0.12,
  }),
)
kit.add(
  'remix',
  'reprocessor gloop blend tuned',
  12,
  1,
  ({ f, dice, bench }) => {
    const b = bench(0.4)
    b.tone({
      long: 0.3,
      f: [
        [0, f * 1.4],
        [0.2, f],
        [1, f],
      ],
      much: 0.5,
      wave: 'saw',
      in: 0.008,
      out: 0.1,
      trem: [0.4, 29],
    })
      .air({
        long: 0.3,
        f: [
          [0, 600],
          [0.4, 1700],
          [1, 500],
        ],
        q: 4,
        much: 0.5,
        in: 0.01,
        out: 0.1,
      })
      .sieve(
        'low',
        [
          [0, 500],
          [0.3, 2600],
          [1, 500],
        ],
        2.6,
      )
    return b.scatter(7, 0, 0.3, (at) =>
      b.bubble(dice.between(200, 900), at, 0.45, 0.06),
    )
  },
  (t) => -24 + [0, 3, 5, 7, 10, 12][t % 6]!,
)

export const VOICES: readonly Recipe[] = [
  ...mum.list,
  ...dad.list,
  ...boss.list,
  ...kids.list,
  ...kit.list,
]
