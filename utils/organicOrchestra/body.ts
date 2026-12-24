// The body, as an orchestra: hearts for a drum, bubbles for a tune, skin for a slide.
import { book } from './recipe'
import type { Recipe } from './recipe'
import { hz } from './theory'

const heart = book('heart', 'organic'),
  bubble = book('bubble', 'organic'),
  stretch = book('stretch', 'organic'),
  drip = book('drip', 'organic'),
  breath = book('breath', 'organic'),
  gut = book('gut', 'organic'),
  wet = book('wet', 'organic')

// Bass drum. A valve shuts, and everything round it moves.
heart.add('lub', 'drum low beat', 10, 0, ({ dice, bench }) => {
  const f = dice.between(46, 58),
    b = bench(0.42)
  return b
    .tone({
      long: 0.38,
      f: [
        [0, f * dice.between(2.4, 4.4)],
        [dice.between(0.04, 0.1), f * 1.5],
        [0.3, f],
        [1, f * 0.86],
      ],
      much: 0.9,
      pluck: true,
      in: 0.003,
    })
    .tone({
      long: 0.12,
      f: [
        [0, f * 5],
        [1, f * 2],
      ],
      much: dice.between(0.15, 0.45),
      wave: 'tri',
      pluck: true,
    })
    .air({
      long: 0.09,
      f: [
        [0, 520],
        [1, 180],
      ],
      q: 1.2,
      much: 0.32,
      pluck: true,
    })
    .drive(1.8)
})
heart.add('dub', 'drum low beat', 10, -2, ({ dice, bench }) => {
  const f = dice.between(64, 78),
    b = bench(0.3)
  return b
    .tone({
      long: 0.24,
      f: [
        [0, f * 2.6],
        [0.08, f * 1.3],
        [1, f * 0.9],
      ],
      much: 0.8,
      pluck: true,
      in: 0.003,
    })
    .air({
      long: 0.06,
      f: [
        [0, 800],
        [1, 260],
      ],
      q: 1.5,
      much: 0.28,
      pluck: true,
    })
    .drive(1.5)
})
heart.add(
  'squeeze',
  'tom drum contraction wet',
  12,
  0,
  ({ dice, f, bench }) => {
    const b = bench(0.5)
    b.tone({
      long: 0.4,
      f: [
        [0, f * 1.6],
        [0.07, f],
        [1, f],
      ],
      much: 0.8,
      pluck: true,
      wave: 'sine',
    })
      .tone({
        long: 0.25,
        f: [
          [0, f * 3],
          [0.2, f * 2.02],
          [1, f * 1.9],
        ],
        much: 0.18,
        wave: 'tri',
        pluck: true,
      })
      .air({
        long: 0.12,
        f: [
          [0, 1300],
          [1, 300],
        ],
        q: 3,
        much: 0.3,
        pluck: true,
      })
    return b.bubble(dice.between(300, 480), 0.05, 0.15, 0.06).drive(1.4)
  },
  (t) => [-24, -20, -17, -12, -15, -19, -22, -10, -14, -17, -12, -24][t]!,
)

// The tune. Each is a bubble that knows which note it is.
bubble.add(
  'bloop',
  'melody pluck soft',
  24,
  0,
  ({ f, take, bench }) => {
    const b = bench(0.5),
      slow = take % 3
    return b
      .tone({
        long: 0.44,
        f: [
          [0, f * 0.62],
          [0.05 + slow * 0.03, f],
          [1, f],
        ],
        much: 0.7,
        pluck: true,
        in: 0.006,
      })
      .tone({
        long: 0.16,
        f: [
          [0, f * 1.2],
          [0.2, f * 2],
          [1, f * 2.02],
        ],
        much: 0.22,
        pluck: true,
      })
      .tone({
        at: 0.012,
        long: 0.05,
        f: [
          [0, f * 3],
          [1, f * 5.2],
        ],
        much: 0.1,
        pluck: true,
      })
      .air({ long: 0.03, f: f * 3, q: 3, much: 0.1, pluck: true })
  },
  (t) => (-12 + t * 1.5) | 0,
)
bubble.add(
  'blup',
  'melody stab short',
  12,
  0,
  ({ f, bench }) =>
    bench(0.2)
      .tone({
        long: 0.16,
        f: [
          [0, f * 0.7],
          [0.12, f],
          [0.86, f],
          [1, f * 1.5],
        ],
        much: 0.7,
        pluck: true,
        in: 0.003,
      })
      .tone({
        long: 0.07,
        f: [
          [0, f * 2],
          [1, f * 3.4],
        ],
        much: 0.2,
        pluck: true,
      }),
  (t) => -7 + t * 2,
)
bubble.add(
  'gloop',
  'melody low wet',
  16,
  0,
  ({ f, dice, bench }) => {
    const b = bench(0.55)
    b.tone({
      long: 0.42,
      f: [
        [0, f * 1.5],
        [0.12, f * 0.97],
        [0.2, f],
        [1, f],
      ],
      much: 0.6,
      wave: 'saw',
      pluck: true,
      in: 0.012,
    }).tone({ long: 0.42, f, much: 0.6, pluck: true })
    b.sieve(
      'low',
      [
        [0, 280],
        [0.12, 1500],
        [0.4, 420],
        [1, 220],
      ],
      3.2,
    )
    return b
      .bubble(f * 4 * dice.between(0.9, 1.1), 0.12, 0.13, 0.05)
      .bubble(f * 5.1, 0.19, 0.08, 0.04)
  },
  (t) => (-19 + t * 1.5) | 0,
)
bubble.add('burble', 'run texture', 14, -2, ({ dice, take, bench }) => {
  const long = dice.between(0.35, 0.9),
    b = bench(long + 0.1),
    n = 5 + (take % 6)
  for (let i = 0; i < n; i++)
    b.bubble(
      dice.between(240, 420) * 2 ** ((i / n) * dice.between(-0.6, 1.3)),
      (long * (i + dice.next() * 0.6)) / n,
      dice.between(0.3, 0.6),
      dice.between(0.05, 0.11),
      dice.between(0.3, 1.1),
    )
  return b
})
bubble.add('fizz', 'high texture shaker', 10, -8, ({ dice, bench }) => {
  const b = bench(0.35)
  return b.scatter(
    26,
    0,
    0.3,
    (at) =>
      b.bubble(
        dice.between(1700, 5200),
        at,
        dice.between(0.08, 0.3),
        0.018,
        0.7,
      ),
    1.4,
  )
})
bubble.add('deep-bubble', 'low huge', 8, 0, ({ dice, bench }) => {
  const f = dice.between(58, 105),
    b = bench(0.9)
  return b
    .tone({
      long: 0.7,
      f: [
        [0, f],
        [0.4, f * 1.35],
        [1, f * 2.6],
      ],
      much: 0.8,
      in: 0.05,
      out: 0.08,
      trem: [0.25, 13],
    })
    .tone({
      at: 0.62,
      long: 0.1,
      f: [
        [0, f * 4],
        [1, f * 11],
      ],
      much: 0.4,
      pluck: true,
    })
    .air({
      at: 0.6,
      long: 0.18,
      f: [
        [0, 900],
        [1, 300],
      ],
      q: 2,
      much: 0.16,
      pluck: true,
    })
})

// Slides. Wet skin sticks, and lets go, and sticks.
stretch.add(
  'suck',
  'slide up suction',
  14,
  0,
  ({ dice, f, take, bench }) => {
    const long = 0.28 + (take % 4) * 0.14,
      b = bench(long + 0.12),
      to = f * 2 ** dice.between(0.6, 1.3)
    b.air({
      long,
      f: [
        [0, f * 2],
        [0.8, to * 2.4],
        [1, to * 3],
      ],
      q: [
        [0, 5],
        [1, 9],
      ],
      much: 0.5,
      in: 0.03,
      trem: [0.55, dice.between(22, 38)],
    }).tone({
      long,
      f: [
        [0, f],
        [0.85, to],
        [1, to * 1.2],
      ],
      much: 0.28,
      wave: 'tri',
      in: 0.03,
      trem: [0.6, dice.between(22, 38)],
    })
    return b.bubble(to * 1.6, long, 0.5, 0.07, 1.2)
  },
  [-12, -7, -5, 0, -10, -3],
)
stretch.add(
  'ooze',
  'slide down suction',
  10,
  -1,
  ({ dice, f, bench }) => {
    const long = dice.between(0.4, 0.8),
      b = bench(long + 0.05)
    b.air({
      long,
      f: [
        [0, f * 6],
        [1, f * 1.6],
      ],
      q: 7,
      much: 0.45,
      in: 0.02,
      trem: [0.4, 17],
    })
      .tone({
        long,
        f: [
          [0, f * 2],
          [1, f * 0.8],
        ],
        much: 0.3,
        wave: 'saw',
        in: 0.04,
        trem: [0.3, 15],
      })
      .sieve(
        'low',
        [
          [0, 2400],
          [1, 500],
        ],
        2,
      )
    return b.scatter(5, 0.1, long, (at) =>
      b.bubble(dice.between(250, 700), at, 0.2, 0.06),
    )
  },
  [-12, -8, -5, -3],
)
stretch.add(
  'creak',
  'slide elastic friction',
  14,
  -3,
  ({ dice, f, take, bench }) => {
    const long = dice.between(0.25, 0.7),
      b = bench(long + 0.02),
      up = take % 2 ? 1.7 : 0.62
    let at = 0,
      k = 0
    while (at < long - 0.02) {
      k = at / long
      const g = f * up ** k * dice.between(0.96, 1.04)
      b.tone({
        at,
        long: 0.022,
        f: g * 4,
        much: 0.5 * Math.sin(Math.PI * Math.min(1, k + 0.08)),
        wave: 'saw',
        pluck: true,
        in: 0.001,
      })
      at += Math.max(0.0035, 1 / g)
    }
    return b.sieve(
      'band',
      [
        [0, 900],
        [1, 900 * up * 1.4],
      ],
      1.6,
    )
  },
  [-14, -10, -7, -5, -3, 0],
)
stretch.add(
  'twang',
  'elastic boing',
  10,
  -1,
  ({ f, dice, bench }) =>
    bench(0.75)
      .tone({
        long: 0.7,
        f: [
          [0, f * 1.6],
          [0.08, f],
          [1, f * 0.98],
        ],
        much: 0.6,
        wave: 'tri',
        pluck: true,
        vib: [dice.between(2.5, 5), dice.between(12, 19)],
      })
      .tone({ long: 0.4, f: f * 2.01, much: 0.2, pluck: true, vib: [5, 16] }),
  [-12, -9, -7, -5, 0],
)
stretch.add('let-go', 'pop suction release', 12, 0, ({ dice, bench }) => {
  const f = dice.between(240, 520)
  return bench(0.3)
    .air({
      long: 0.09,
      f: [
        [0, f * 2],
        [1, f * 5],
      ],
      q: 5,
      much: 0.3,
      in: 0.02,
    })
    .tone({
      at: 0.08,
      long: 0.09,
      f: [
        [0, f],
        [0.35, f * 2.4],
        [1, f * 3.6],
      ],
      much: 0.9,
      pluck: true,
      in: 0.001,
    })
    .air({ at: 0.08, long: 0.02, f: 2600, q: 0.8, much: 0.35, pluck: true })
    .air({
      at: 0.1,
      long: 0.12,
      f: [
        [0, 1200],
        [1, 400],
      ],
      q: 4,
      much: 0.15,
      pluck: true,
    })
})

// Hats and shakers: whatever is leaking.
drip.add(
  'drip',
  'hat high pitched syncopated',
  20,
  -4,
  ({ f, dice, bench }) =>
    bench(0.3)
      .air({ long: 0.006, f: 5200, q: 0.7, much: 0.25, pluck: true })
      .tone({
        at: 0.006,
        long: 0.12,
        f: [
          [0, f * 3.4],
          [0.06, f * 4],
          [1, f * 4],
        ],
        much: 0.6,
        pluck: true,
        in: 0.001,
      })
      .tone({
        at: 0.035,
        long: 0.07,
        f: [
          [0, f * 5],
          [1, f * 7],
        ],
        much: 0.2,
        pluck: true,
      })
      .room(0.8, 0.35),
  (t) => [0, 4, 7, 9, 12, 2, 5, 7, 11, 14][t % 10]!,
)
drip.add(
  'drop-far',
  'cave echo distant',
  10,
  -5,
  ({ f, bench }) =>
    bench(1.3)
      .tone({
        long: 0.13,
        f: [
          [0, f * 3.4],
          [0.08, f * 4],
          [1, f * 4],
        ],
        much: 0.7,
        pluck: true,
        in: 0.002,
      })
      .room(3.4, 0.8, 0.35),
  [0, 7, 4, 12, 9],
)
drip.add('trickle', 'texture stream', 6, -8, ({ dice, bench }) => {
  const b = bench(1.1)
  return b.scatter(34, 0, 1, (at) =>
    b.bubble(
      dice.between(700, 2600),
      at,
      dice.between(0.08, 0.35),
      dice.between(0.02, 0.05),
      0.5,
    ),
  )
})
drip.add('tick-wet', 'hat short closed', 12, -6, ({ dice, bench }) =>
  bench(0.07)
    .air({
      long: 0.035,
      f: dice.between(4200, 7600),
      q: 1.6,
      much: 0.5,
      pluck: true,
    })
    .bubble(dice.between(1800, 3400), 0.002, 0.35, 0.025, 0.9),
)

// Atmosphere.
breath.add('inhale', 'air phrase', 6, -8, ({ dice, bench }) => {
  const long = dice.between(1.2, 1.9)
  return bench(long)
    .air({
      long,
      f: [
        [0, 420],
        [0.7, 900],
        [1, 1300],
      ],
      q: 1.8,
      much: 0.4,
      in: long * 0.6,
      out: 0.15,
    })
    .air({
      long,
      f: [
        [0, 1700],
        [1, 2600],
      ],
      q: 4,
      much: 0.12,
      in: long * 0.7,
      out: 0.1,
    })
    .tone({
      long,
      f: dice.between(60, 80),
      much: 0.05,
      wave: 'saw',
      in: 0.5,
      out: 0.3,
      shake: 3,
    })
})
breath.add('exhale', 'air phrase', 6, -8, ({ dice, bench }) => {
  const long = dice.between(1.5, 2.4)
  return bench(long)
    .air({
      long,
      f: [
        [0, 1100],
        [1, 330],
      ],
      q: 1.6,
      much: 0.4,
      in: 0.12,
      out: long * 0.7,
    })
    .tone({
      long,
      f: [
        [0, 95],
        [1, 62],
      ],
      much: 0.1,
      wave: 'saw',
      in: 0.1,
      out: long * 0.6,
      shake: 4,
    })
    .sieve('low', [
      [0, 2600],
      [1, 700],
    ])
})
breath.add(
  'airs',
  'pad chord warm',
  14,
  -6,
  ({ f, dice, bench }) => {
    const long = 3.6,
      b = bench(long)
    for (const [k, m] of [
      [1, 0.5],
      [2, 0.3],
      [3, 0.14],
      [4.01, 0.08],
    ] as const)
      b.air({
        long,
        f: f * k,
        q: 42,
        much: m * 0.42,
        in: 0.9,
        out: 1.2,
        trem: [0.3, dice.between(0.3, 0.9)],
      })
    return b
      .tone({ long, f, much: 0.16, in: 0.9, out: 1.3, vib: [0.12, 4.2] })
      .tone({ long, f: f * 1.003, much: 0.1, wave: 'tri', in: 1.1, out: 1.2 })
  },
  (t) => -12 + t * 2,
)
breath.add(
  'ooh',
  'pad choir voice',
  14,
  -5,
  ({ f, dice, bench }) => {
    const long = 2.6,
      b = bench(long)
    for (const d of [-0.12, 0, 0.13])
      b.tone({
        long,
        f: f * 2 ** (d / 12),
        much: 0.3,
        wave: 'saw',
        in: 0.35,
        out: 0.8,
        vib: [0.22, dice.between(4.5, 5.8), 0.15],
        shake: 0.4,
      })
    return b
      .air({ long, f: 1400, q: 1, much: 0.03, in: 0.4, out: 0.8 })
      .mouth(
        [
          [0, 'm'],
          [0.2, 'u'],
          [0.6, 'o'],
          [1, 'u'],
        ],
        0.9,
        6,
      )
      .sieve('low', 2600)
  },
  (t) => -12 + t * 2,
)

// Bass, by way of lunch.
gut.add(
  'grumble',
  'bass note',
  14,
  0,
  ({ f, dice, bench }) =>
    bench(0.62)
      .tone({
        long: 0.55,
        f: [
          [0, f * 1.12],
          [0.12, f],
          [1, f * 0.99],
        ],
        much: 0.7,
        wave: 'saw',
        in: 0.012,
        out: 0.18,
        trem: [0.35, dice.between(17, 27)],
      })
      .tone({ long: 0.55, f, much: 0.75, in: 0.01, out: 0.2 })
      .sieve(
        'low',
        [
          [0, 260],
          [0.12, 900],
          [0.5, 360],
          [1, 200],
        ],
        2.6,
      )
      .drive(1.6),
  (t) => (-29 + t * 1.7) | 0,
)
gut.add(
  'growl-long',
  'bass drone',
  7,
  -3,
  ({ f, dice, bench }) =>
    bench(2.6)
      .tone({
        long: 2.5,
        f,
        much: 0.6,
        wave: 'saw',
        in: 0.3,
        out: 0.8,
        trem: [0.5, dice.between(6, 11)],
        shake: 0.6,
      })
      .tone({ long: 2.5, f, much: 0.6, in: 0.3, out: 0.8 })
      .sieve(
        'low',
        [
          [0, 160],
          [0.4, 460],
          [0.7, 240],
          [1, 160],
        ],
        3,
      )
      .drive(1.3),
  [-29, -27, -24, -22, -20, -19, -17],
)
gut.add('gurgle', 'rumble phrase digest', 12, -2, ({ dice, bench }) => {
  const long = dice.between(0.7, 1.7),
    b = bench(long + 0.15)
  let f = dice.between(70, 130),
    at = 0
  while (at < long) {
    f = Math.min(260, Math.max(55, f * 2 ** dice.between(-0.5, 0.55)))
    const n = dice.between(0.05, 0.16)
    b.tone({
      at,
      long: n * 1.4,
      f: [
        [0, f],
        [1, f * dice.between(1.2, 2.1)],
      ],
      much: dice.between(0.3, 0.8),
      wave: dice.chance(0.4) ? 'tri' : 'sine',
      in: 0.012,
      out: 0.03,
    })
    if (dice.chance(0.5))
      b.bubble(f * dice.between(3, 6), at + n * 0.5, 0.2, 0.05)
    at += n
  }
  return b.sieve('low', 1500, 1)
})
gut.add('tummy', 'question rumble rise', 8, -2, ({ dice, bench }) => {
  const f = dice.between(75, 120),
    long = dice.between(0.6, 1.1)
  return bench(long)
    .tone({
      long,
      f: [
        [0, f],
        [0.3, f * 0.8],
        [0.7, f * 1.5],
        [1, f * dice.between(2, 3.2)],
      ],
      much: 0.7,
      wave: 'tri',
      in: 0.04,
      out: 0.1,
      trem: [0.7, dice.between(13, 24)],
    })
    .tone({
      long,
      f: [
        [0, f * 2],
        [1, f * 4],
      ],
      much: 0.15,
      trem: [0.8, 19],
    })
})

// Everything that is simply wet.
wet.add('squelch', 'snare backbeat', 16, 0, ({ dice, bench }) => {
  const b = bench(0.34)
  b.air({
    long: 0.09,
    f: [
      [0, 420],
      [1, dice.between(1300, 2100)],
    ],
    q: 4,
    much: 0.6,
    in: 0.006,
  })
    .air({
      at: 0.07,
      long: 0.2,
      f: [
        [0, dice.between(1500, 2200)],
        [1, 260],
      ],
      q: 5,
      much: 0.6,
      pluck: true,
    })
    .air({ long: 0.05, f: 3400, q: 0.8, much: 0.22, pluck: true })
  return b.scatter(4, 0.02, 0.2, (at) =>
    b.bubble(dice.between(260, 800), at, 0.28, 0.05),
  )
})
wet.add('splat', 'hit accent', 12, 1, ({ dice, bench }) => {
  const b = bench(0.6)
  b.tone({
    long: 0.16,
    f: [
      [0, 210],
      [1, 60],
    ],
    much: 0.8,
    pluck: true,
  })
    .air({
      long: 0.07,
      f: [
        [0, 3800],
        [1, 900],
      ],
      q: 0.7,
      much: 0.8,
      pluck: true,
    })
    .air({
      at: 0.04,
      long: 0.3,
      f: [
        [0, 1400],
        [1, 380],
      ],
      q: 3,
      much: 0.4,
      pluck: true,
    })
  return b.scatter(
    9,
    0.06,
    0.5,
    (at) => b.bubble(dice.between(500, 1900), at, 0.18 * (1 - at), 0.04, 0.8),
    1.6,
  )
})
wet.add('slither', 'texture slide', 8, -5, ({ dice, bench }) => {
  const long = dice.between(0.4, 0.9)
  return bench(long)
    .air({
      long,
      f: [
        [0, 700],
        [0.5, dice.between(1500, 2600)],
        [1, 600],
      ],
      q: 3,
      much: 0.4,
      in: 0.05,
      out: 0.15,
      trem: [0.8, dice.between(18, 34)],
    })
    .air({
      long,
      f: 5000,
      q: 1,
      much: 0.06,
      in: 0.05,
      out: 0.1,
      trem: [0.9, 27],
    })
})
wet.add('slop', 'pour goo', 10, -2, ({ dice, bench }) => {
  const b = bench(0.6)
  b.air({
    long: 0.5,
    f: [
      [0, 500],
      [0.3, 900],
      [1, 350],
    ],
    q: 3,
    much: 0.3,
    in: 0.05,
    out: 0.2,
    trem: [0.6, 14],
  })
  return b.scatter(10, 0, 0.5, (at) =>
    b.bubble(dice.between(150, 620), at, 0.45, dice.between(0.06, 0.12), 0.6),
  )
})
wet.add('gulp', 'swallow', 8, 0, ({ dice, bench }) => {
  const f = dice.between(150, 240)
  return bench(0.4)
    .tone({
      long: 0.13,
      f: [
        [0, f * 1.9],
        [1, f * 0.8],
      ],
      much: 0.7,
      in: 0.01,
      out: 0.03,
    })
    .air({ at: 0.1, long: 0.05, f: 1100, q: 5, much: 0.25, pluck: true })
    .tone({
      at: 0.15,
      long: 0.16,
      f: [
        [0, f * 0.8],
        [1, f * 3],
      ],
      much: 0.7,
      in: 0.01,
      out: 0.02,
    })
    .bubble(f * 4, 0.3, 0.3, 0.05)
})
wet.add('chew', 'crunch eat', 8, -2, ({ dice, bench }) => {
  const b = bench(0.9)
  for (let i = 0; i < 4; i++) {
    const at = i * 0.21
    b.air({
      at,
      long: 0.1,
      f: [
        [0, 700],
        [1, 1500],
      ],
      q: 3,
      much: 0.5,
      in: 0.02,
    }).scatter(5, at, at + 0.07, (t) =>
      b.air({
        at: t,
        long: 0.012,
        f: dice.between(1800, 4200),
        q: 1,
        much: 0.4,
        pluck: true,
      }),
    )
    b.bubble(dice.between(200, 420), at + 0.1, 0.4, 0.06)
  }
  return b
})
wet.add('kiss', 'pop lips', 8, -2, ({ dice, bench }) =>
  bench(0.26)
    .air({
      long: 0.12,
      f: [
        [0, 900],
        [1, dice.between(2400, 3400)],
      ],
      q: 8,
      much: 0.4,
      in: 0.05,
      out: 0.005,
    })
    .tone({
      at: 0.12,
      long: 0.06,
      f: [
        [0, 700],
        [1, 1900],
      ],
      much: 0.7,
      pluck: true,
      in: 0.001,
    })
    .air({ at: 0.12, long: 0.012, f: 3000, q: 0.8, much: 0.4, pluck: true }),
)
wet.add('raspberry', 'rude lips', 10, 0, ({ dice, bench }) => {
  const long = dice.between(0.3, 0.8),
    f = dice.between(62, 105)
  return bench(long)
    .tone({
      long,
      f: [
        [0, f * 1.2],
        [0.7, f],
        [1, f * 0.7],
      ],
      much: 0.7,
      wave: 'pulse',
      width: 0.22,
      in: 0.01,
      out: 0.05,
      shake: 5,
    })
    .air({
      long,
      f: 2100,
      q: 0.8,
      much: 0.3,
      in: 0.01,
      out: 0.06,
      trem: [0.8, f],
    })
    .mouth(
      [
        [0, 'e'],
        [1, 'u'],
      ],
      0.95,
      4,
      0.2,
    )
})
wet.add('burst', 'membrane accent huge', 8, 2, ({ dice, bench }) => {
  const b = bench(1.4)
  b.air({
    long: 0.12,
    f: [
      [0, 500],
      [1, 3600],
    ],
    q: 2,
    much: 0.5,
    in: 0.1,
    out: 0.01,
  })
    .tone({
      at: 0.11,
      long: 0.4,
      f: [
        [0, 260],
        [0.15, 90],
        [1, 42],
      ],
      much: 1,
      pluck: true,
    })
    .air({
      at: 0.11,
      long: 0.5,
      f: [
        [0, 5000],
        [0.3, 1800],
        [1, 300],
      ],
      q: 0.7,
      much: 0.9,
      pluck: true,
    })
  b.scatter(
    26,
    0.16,
    1.25,
    (at) =>
      b.bubble(
        dice.between(300, 2400),
        at,
        0.4 * (1.3 - at),
        dice.between(0.03, 0.08),
        0.7,
      ),
    1.8,
  )
  return b.drive(1.3).room(1.2, 0.2)
})
wet.add(
  'skin-drum',
  'tom membrane tuned',
  12,
  0,
  ({ f, bench }) =>
    bench(0.6)
      .ring(
        f,
        [
          [1, 1, 0.5],
          [1.59, 0.45, 0.22],
          [2.14, 0.3, 0.16],
          [2.65, 0.16, 0.1],
        ],
        0.6,
        0,
        [
          [0, 1.3],
          [0.04, 1],
          [1, 1],
        ],
      )
      .air({ long: 0.03, f: 1600, q: 1, much: 0.4, pluck: true }),
  (t) => -17 + t,
)
/** Something far bigger than what it is inside of. */
gut.add('leviathan', 'huge far reveal', 5, 0, ({ dice, bench }) => {
  const f = dice.between(44, 62),
    b = bench(3.4)
  return b
    .tone({
      long: 2.4,
      f: [
        [0, f * 1.2],
        [0.3, f * 2.3],
        [0.6, f * 1.5],
        [1, f * 0.8],
      ],
      much: 0.6,
      wave: 'saw',
      in: 0.4,
      out: 0.9,
      trem: [0.3, 9],
      shake: 1,
    })
    .tone({
      long: 2.4,
      f: [
        [0, f * 2.4],
        [0.3, f * 4.6],
        [0.6, f * 3],
        [1, f * 1.6],
      ],
      much: 0.25,
      in: 0.5,
      out: 1,
      vib: [0.4, 5],
    })
    .mouth(
      [
        [0, 'u'],
        [0.35, 'o'],
        [1, 'u'],
      ],
      1.7,
      5,
      0.2,
    )
    .room(4.5, 0.75, 0.6)
})
gut.add('footfall', 'huge far step', 4, 1, ({ dice, bench }) =>
  bench(1.5)
    .tone({
      long: 0.5,
      f: [
        [0, 90],
        [0.1, 44],
        [1, dice.between(26, 32)],
      ],
      much: 1,
      pluck: true,
    })
    .air({
      long: 0.2,
      f: [
        [0, 500],
        [1, 120],
      ],
      q: 0.8,
      much: 0.6,
      pluck: true,
    })
    .drive(2)
    .room(4, 0.6, 0.7),
)
void hz
export const BODY: readonly Recipe[] = [
  ...heart.list,
  ...bubble.list,
  ...stretch.list,
  ...drip.list,
  ...breath.list,
  ...gut.list,
  ...wet.list,
]
