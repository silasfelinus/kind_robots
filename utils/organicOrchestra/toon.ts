// Cartoon law: everything falls with a whistle, and lands on somebody's best china.
import { WARE } from './machine'
import { book } from './recipe'
import type { Recipe } from './recipe'
import type { Bench, Mode } from './bench'
import type { Dice } from './dice'

const t = book('toon', 'cartoon'),
  x = book('smash', 'cartoon'),
  i_ = book('band', 'instrument')
const { PLATE, GLASS, WOOD, STEEL } = WARE

t.add('whistle-down', 'fall slide', 8, -3, ({ dice, take, bench }) => {
  const long = 0.45 + (take % 4) * 0.28,
    f = dice.between(1500, 1900)
  return bench(long + 0.02)
    .tone({
      long,
      f: [
        [0, f],
        [0.1, f * 1.06],
        [1, f * 0.22],
      ],
      much: 0.6,
      in: 0.03,
      out: 0.03,
      vib: [0.35, 8.5, 0.05],
    })
    .tone({
      long,
      f: [
        [0, f * 2],
        [1, f * 0.44],
      ],
      much: 0.08,
      in: 0.03,
      out: 0.03,
    })
    .air({
      long,
      f: [
        [0, f],
        [1, f * 0.22],
      ],
      q: 9,
      much: 0.09,
      in: 0.03,
      out: 0.05,
    })
})
t.add('whistle-up', 'rise slide', 8, -4, ({ dice, take, bench }) => {
  const long = 0.3 + (take % 4) * 0.2,
    f = dice.between(420, 560)
  return bench(long + 0.02)
    .tone({
      long,
      f: [
        [0, f],
        [1, f * 4.2],
      ],
      much: 0.6,
      in: 0.03,
      out: 0.02,
      vib: [0.35, 9, 0.05],
    })
    .air({
      long,
      f: [
        [0, f],
        [1, f * 4],
      ],
      q: 9,
      much: 0.09,
      in: 0.03,
      out: 0.03,
    })
})
t.add('thud', 'land huge', 8, 3, ({ dice, bench }) => {
  const b = bench(1.2)
  b.tone({
    long: 0.6,
    f: [
      [0, 180],
      [0.08, 62],
      [1, 34],
    ],
    much: 1,
    pluck: true,
    in: 0.002,
  }).air({
    long: 0.16,
    f: [
      [0, 1800],
      [1, 160],
    ],
    q: 0.7,
    much: 0.9,
    pluck: true,
  })
  b.scatter(
    8,
    0.1,
    0.8,
    (at) => b.ring(dice.between(400, 1500), WOOD, 0.14 * (1 - at), at),
    1.7,
  )
  return b.drive(2.2).room(1.6, 0.25, 0.6)
})
t.add(
  'bonk',
  'mallet hollow tuned',
  16,
  1,
  ({ f, dice, bench }) =>
    bench(0.45)
      .ring(
        f * 2,
        [
          [1, 1, 0.22],
          [2.7, 0.35, 0.06],
          [4.4, 0.15, 0.03],
        ],
        0.8,
        0,
        [
          [0, 1.4],
          [0.05, 1],
          [1, 1],
        ],
      )
      .tone({
        long: 0.07,
        f: [
          [0, 260],
          [1, 85],
        ],
        much: 0.5,
        pluck: true,
      })
      .air({ long: 0.05, f: 700, q: 0.8, much: 0.35, pluck: true })
      .tone({
        at: 0.03,
        long: 0.09,
        f: [
          [0, 1500 * dice.between(0.9, 1.1)],
          [1, 2600],
        ],
        much: 0.09,
        wave: 'pulse',
        width: 0.2,
        in: 0.01,
      }),
  (t) => [0, 2, 4, 5, 7, 9, 11, 12][t % 8]!,
)
t.add('poff', 'pillow soft hit', 8, -1, ({ dice, bench }) =>
  bench(0.3)
    .air({
      long: 0.18,
      f: [
        [0, 900],
        [1, 240],
      ],
      q: 0.8,
      much: 0.8,
      pluck: true,
      in: 0.004,
    })
    .tone({
      long: 0.12,
      f: [
        [0, 150],
        [1, 60],
      ],
      much: 0.6,
      pluck: true,
    })
    .air({
      at: 0.05,
      long: 0.2,
      f: dice.between(3000, 4000),
      q: 1,
      much: 0.07,
    }),
)
t.add('stars', 'dizzy birds twinkle', 8, -5, ({ dice, bench }) => {
  const b = bench(1.5)
  for (let i = 0; i < 9; i++) {
    const at = i * 0.15,
      f = [2093, 2637, 3136, 2637][i % 4]! * dice.between(0.995, 1.005)
    if (i % 3 === 2)
      b.tone({
        at,
        long: 0.1,
        f: [
          [0, f * 1.4],
          [0.5, f * 0.95],
          [1, f * 1.5],
        ],
        much: 0.22,
        in: 0.01,
        out: 0.03,
      })
    else
      b.ring(
        f,
        [
          [1, 1, 0.5],
          [2.76, 0.3, 0.2],
        ],
        0.2,
        at,
      )
  }
  return b
})
t.add(
  'boing',
  'spring jump tuned',
  12,
  -1,
  ({ f, dice, bench }) =>
    bench(0.8)
      .tone({
        long: 0.75,
        f: [
          [0, f * 0.7],
          [0.1, f],
          [1, f * 1.6],
        ],
        much: 0.6,
        wave: 'tri',
        pluck: true,
        vib: [dice.between(3, 5), dice.between(14, 20)],
      })
      .tone({
        long: 0.5,
        f: [
          [0, f * 2.05],
          [1, f * 3.3],
        ],
        much: 0.25,
        pluck: true,
        vib: [4, 17],
      })
      .ring(f * dice.between(4, 8), STEEL, dice.between(0.02, 0.12)),
  [-12, -10, -8, -7, -5, -3],
)
t.add('skid', 'run stop squeal', 8, -4, ({ dice, bench }) => {
  const long = dice.between(0.3, 0.6),
    f = dice.between(900, 1300)
  return bench(long)
    .tone({
      long,
      f: [
        [0, f],
        [0.7, f * 1.3],
        [1, f * 0.9],
      ],
      much: 0.35,
      wave: 'saw',
      in: 0.02,
      out: 0.08,
      shake: 5,
      trem: [0.5, 60],
    })
    .air({ long, f: f * 2, q: 4, much: 0.2, in: 0.02, out: 0.1 })
    .sieve('band', 2000, 1)
})
t.add('scamper', 'run feet patter', 12, -5, ({ dice, take, bench }) => {
  const n = 6 + (take % 5),
    gap = dice.between(0.045, 0.07),
    b = bench(n * gap + 0.08)
  for (let i = 0; i < n; i++)
    b.ring(
      dice.between(620, 760) * (i % 2 ? 1.19 : 1),
      [
        [1, 1, 0.045],
        [2.6, 0.3, 0.02],
      ],
      0.5,
      i * gap,
    ).air({ at: i * gap, long: 0.01, f: 2400, q: 1.4, much: 0.25, pluck: true })
  return b
})
t.add(
  'tiptoe',
  'pizzicato sneak tuned',
  12,
  -4,
  ({ f, bench }) =>
    bench(0.4)
      .ring(
        f,
        [
          [1, 1, 0.3],
          [2, 0.5, 0.2],
          [3, 0.25, 0.12],
          [4.02, 0.15, 0.08],
        ],
        0.6,
      )
      .air({ long: 0.008, f: 1800, q: 1, much: 0.25, pluck: true }),
  (t) => -12 + t * 2,
)
t.add('gasp', 'pause surprise air', 4, -5, ({ dice, bench }) =>
  bench(0.4)
    .air({
      long: 0.3,
      f: [
        [0, 700],
        [1, dice.between(1900, 2500)],
      ],
      q: 2,
      much: 0.5,
      in: 0.16,
      out: 0.03,
    })
    .tone({
      at: 0.04,
      long: 0.24,
      f: [
        [0, 300],
        [1, 620],
      ],
      much: 0.1,
      wave: 'saw',
      in: 0.1,
      out: 0.02,
    }),
)
t.add(
  'horn-bulb',
  'honk squeeze',
  10,
  -1,
  ({ f, bench }) =>
    bench(0.4)
      .tone({
        long: 0.2,
        f: [
          [0, f * 0.9],
          [0.15, f],
          [1, f * 0.97],
        ],
        much: 0.5,
        wave: 'saw',
        in: 0.008,
        out: 0.03,
      })
      .tone({
        at: 0.22,
        long: 0.1,
        f: [
          [0, f * 1.5],
          [1, f * 1.2],
        ],
        much: 0.2,
        wave: 'saw',
        in: 0.01,
        out: 0.04,
      })
      .mouth(
        [
          [0, 'a'],
          [0.6, 'o'],
          [1, 'u'],
        ],
        1,
        5,
        0.25,
      ),
  [0, -5, 4, 7, -3],
)
t.add('cuckoo', 'clock absurd', 3, -4, ({ dice, bench }) => {
  const b = bench(1.2),
    k = dice.between(0.96, 1.04)
  for (const at of [0, 0.55])
    for (const [d, f] of [
      [0, 784],
      [0.2, 622],
    ] as const)
      b.tone({
        at: at + d,
        long: 0.18,
        f: f * k,
        much: 0.5,
        in: 0.02,
        out: 0.06,
      }).air({
        at: at + d,
        long: 0.18,
        f: f * k,
        q: 6,
        much: 0.1,
        in: 0.02,
        out: 0.06,
      })
  return b
})
t.add('register', 'till bell absurd', 3, -3, ({ bench }) =>
  bench(1.3)
    .ring(520, PLATE, 0.4)
    .ring(900, PLATE, 0.3, 0.07)
    .ring(
      2350,
      [
        [1, 1, 1],
        [2.7, 0.3, 0.5],
      ],
      0.5,
      0.2,
    )
    .ring(3136, [[1, 1, 0.9]], 0.3, 0.2)
    .tone({
      at: 0.16,
      long: 0.1,
      f: [
        [0, 200],
        [1, 90],
      ],
      much: 0.6,
      pluck: true,
    }),
)
t.add('goose', 'animal absurd honk', 5, -1, ({ dice, bench }) => {
  const f = dice.between(380, 460)
  return bench(0.5)
    .tone({
      long: 0.34,
      f: [
        [0, f * 0.8],
        [0.2, f * 1.15],
        [1, f * 0.75],
      ],
      much: 0.6,
      wave: 'saw',
      in: 0.02,
      out: 0.06,
      shake: 4,
      trem: [0.25, 60],
    })
    .mouth(
      [
        [0, 'a'],
        [0.4, 'e'],
        [1, 'a'],
      ],
      0.9,
      6,
      0.15,
    )
    .drive(1.5)
})
t.add('bicycle', 'bell absurd', 3, -5, ({ dice, bench }) => {
  const b = bench(0.9),
    f = dice.between(1900, 2300)
  for (let i = 0; i < 9; i++)
    b.ring(
      f,
      [
        [1, 1, 0.25],
        [2.7, 0.4, 0.12],
      ],
      0.35,
      i * 0.045 + (i > 4 ? 0.12 : 0),
    )
  return b
})
t.add('gulp-comic', 'swallow afraid', 4, -2, ({ dice, bench }) => {
  const f = dice.between(180, 230)
  return bench(0.36)
    .tone({
      long: 0.12,
      f: [
        [0, f * 2.4],
        [1, f],
      ],
      much: 0.7,
      wave: 'tri',
      in: 0.01,
      out: 0.02,
    })
    .tone({
      at: 0.14,
      long: 0.14,
      f: [
        [0, f],
        [1, f * 4],
      ],
      much: 0.7,
      in: 0.01,
      out: 0.01,
    })
})
t.add('vanish', 'poof gone', 5, -4, ({ dice, bench }) =>
  bench(0.7)
    .air({
      long: 0.5,
      f: [
        [0, 3000],
        [1, 700],
      ],
      q: 0.8,
      much: 0.6,
      pluck: true,
    })
    .ring(dice.between(1500, 1800), GLASS, 0.12, 0.03)
    .tone({
      long: 0.12,
      f: [
        [0, 300],
        [1, 1300],
      ],
      much: 0.5,
      pluck: true,
    }),
)

// Breakages. None of it is in the room.
const plate = (b: Bench, d: Dice, at: number, much: number, long = 1) => {
  b.ring(
    d.between(1100, 2600),
    PLATE.map(([r, l, n]): Mode => [
      r * d.between(0.96, 1.05),
      l,
      n * 0.45 * long,
    ]),
    0.4 * much,
    at,
  ).air({
    at,
    long: 0.05,
    f: d.between(3500, 6500),
    q: 0.7,
    much: 0.6 * much,
    pluck: true,
  })
  for (let k = 0; k < 7; k++)
    b.ring(
      d.between(2200, 6000),
      [
        [1, 1, 0.08],
        [1.7, 0.5, 0.05],
      ],
      0.16 * much,
      at + 0.02 + d.next() ** 1.6 * 0.3,
    )
}
x.add('plate', 'crockery one', 12, 0, ({ dice, bench }) => {
  const b = bench(0.75)
  plate(b, dice, 0, 1)
  return b
})
x.add('crockery', 'crockery many escalate', 8, 3, ({ dice, take, bench }) => {
  const n = 4 + (take % 4),
    b = bench(1.9)
  let at = 0
  for (let k = 0; k < n; k++) {
    plate(b, dice, at, 0.5 + (0.5 * k) / n, 1.2)
    at += 0.3 * 0.78 ** k
  }
  b.tone({
    at: at,
    long: 0.3,
    f: [
      [0, 200],
      [1, 50],
    ],
    much: 0.9,
    pluck: true,
  })
  for (let k = 0; k < 6; k++) plate(b, dice, at + dice.next() * 0.25, 0.9, 1.5)
  return b.drive(1.2)
})
x.add('glass', 'window pane', 8, 0, ({ dice, bench }) => {
  const b = bench(1.2)
  b.air({ long: 0.07, f: 5200, q: 0.6, much: 0.9, pluck: true })
  return b.scatter(
    30,
    0.005,
    1,
    (at) => b.ring(dice.between(2400, 8000), GLASS, 0.24 * (1.1 - at), at),
    2.4,
  )
})
x.add('last-tinkle', 'afterthought tiny', 8, -7, ({ dice, bench }) => {
  const b = bench(0.8)
  let at = 0
  for (let k = 0; k < 4; k++) {
    b.ring(dice.between(3000, 5200), GLASS, 0.4 * 0.7 ** k, at)
    at += dice.between(0.07, 0.2)
  }
  return b
})
x.add('lid-spin', 'pan wobble settle', 5, 0, ({ dice, bench }) => {
  const b = bench(2.6),
    f = dice.between(420, 560)
  let at = 0,
    gap = 0.26
  b.ring(f, PLATE, 0.6).air({
    long: 0.02,
    f: 3000,
    q: 0.7,
    much: 0.6,
    pluck: true,
  })
  while (at < 2.3) {
    const k = at / 2.3
    b.ring(
      f * (1 + 0.02 * dice.next()),
      [
        [1, 1, 0.3],
        [1.52, 0.7, 0.2],
        [2.4, 0.5, 0.12],
        [3.9, 0.4, 0.06],
      ],
      0.34 * (1 - k * 0.55),
      at,
    )
    at += gap
    gap = Math.max(0.022, gap * 0.9)
  }
  return b
})
x.add('pans', 'metal pile kitchen', 8, 1, ({ dice, bench }) => {
  const b = bench(1.5)
  return b.scatter(
    11,
    0,
    1,
    (at) =>
      b
        .ring(
          dice.between(260, 1300),
          PLATE.map(([r, l, n]): Mode => [r, l, n * 1.3]),
          0.42 * (1.15 - at),
          at,
        )
        .air({ at, long: 0.012, f: 3400, q: 0.8, much: 0.3, pluck: true }),
    1.5,
  )
})
x.add('bowling', 'strike pins absurd', 4, 1, ({ dice, bench }) => {
  const b = bench(2)
  b.air({
    long: 0.9,
    f: [
      [0, 160],
      [1, 300],
    ],
    q: 1.4,
    much: 0.6,
    in: 0.3,
    out: 0.05,
    trem: [0.4, 9],
  })
  return b.scatter(
    16,
    0.88,
    1.6,
    (at) =>
      b.ring(
        dice.between(620, 1050),
        [
          [1, 1, 0.14],
          [2.6, 0.5, 0.06],
          [4.3, 0.25, 0.03],
        ],
        0.6 * (1.9 - at),
        at,
      ),
    2.2,
  )
})
x.add('piano', 'piano drop absurd', 4, 3, ({ dice, bench }) => {
  const b = bench(2.9)
  for (let k = 0; k < 16; k++) {
    const f = 55 * 2 ** (dice.below(44) / 12)
    b.ring(
      f,
      [
        [1, 1, 2.4],
        [2.005, 0.6, 1.6],
        [3.02, 0.4, 1],
        [4.04, 0.25, 0.7],
      ],
      0.16,
      dice.next() * 0.05,
    )
  }
  b.tone({
    long: 0.5,
    f: [
      [0, 160],
      [0.1, 60],
      [1, 36],
    ],
    much: 1,
    pluck: true,
  }).air({
    long: 0.2,
    f: [
      [0, 2600],
      [1, 300],
    ],
    q: 0.7,
    much: 0.9,
    pluck: true,
  })
  return b
    .scatter(
      9,
      0.05,
      1,
      (at) => b.ring(dice.between(300, 900), WOOD, 0.4 * (1 - at), at),
      1.6,
    )
    .drive(1.5)
    .room(1.6, 0.25)
})
x.add('timber', 'wood shelf collapse', 8, 1, ({ dice, bench }) => {
  const b = bench(1.2)
  let at = 0
  while (at < 0.35) {
    b.tone({
      at,
      long: 0.02,
      f: 700 * dice.between(0.7, 1.4),
      much: 0.4,
      wave: 'saw',
      pluck: true,
    })
    at += dice.between(0.012, 0.05)
  }
  b.sieve('band', 900, 1)
  b.tone({
    at: 0.36,
    long: 0.25,
    f: [
      [0, 190],
      [1, 60],
    ],
    much: 0.9,
    pluck: true,
  })
  return b.scatter(
    12,
    0.36,
    1,
    (a) => b.ring(dice.between(280, 1200), WOOD, 0.6 * (1.3 - a), a),
    1.7,
  )
})
x.add('spill', 'marbles roll bounce', 6, -2, ({ dice, bench }) => {
  const b = bench(1.7)
  for (let k = 0; k < 9; k++) {
    let at = dice.next() * 0.3,
      gap = dice.between(0.14, 0.3)
    const f = dice.between(1800, 3400)
    while (at < 1.6 && gap > 0.012) {
      b.ring(
        f,
        [
          [1, 1, 0.04],
          [2.4, 0.4, 0.02],
        ],
        0.25 * Math.min(1, gap * 6),
        at,
      )
      at += gap
      gap *= 0.72
    }
  }
  return b
})
x.add('toolbox', 'metal tools fall', 6, 1, ({ dice, bench }) => {
  const b = bench(1.3)
  return b
    .scatter(
      14,
      0,
      0.9,
      (at) =>
        b.ring(
          dice.between(700, 2600),
          STEEL.map(([r, l, n]): Mode => [r, l, n * 0.4]),
          0.4 * (1.1 - at),
          at,
        ),
      1.4,
    )
    .tone({
      long: 0.2,
      f: [
        [0, 160],
        [1, 60],
      ],
      much: 0.6,
      pluck: true,
    })
})
x.add('far-crash', 'corridor distant whole', 8, 1, ({ dice, bench }) => {
  const b = bench(2.2)
  b.tone({
    long: 0.3,
    f: [
      [0, 150],
      [1, 45],
    ],
    much: 0.9,
    pluck: true,
  })
  for (let k = 0; k < 7; k++) plate(b, dice, dice.next() ** 1.5 * 0.7, 0.7, 1.2)
  return b
    .scatter(6, 0, 0.6, (at) => b.ring(dice.between(300, 900), PLATE, 0.3, at))
    .sieve('low', 1700, 0.8)
    .room(3.6, 0.7, 0.6)
})

// The few real instruments that got in.
i_.add(
  'timpani',
  'drum roll low tuned',
  8,
  1,
  ({ f, bench }) =>
    bench(1.1)
      .ring(
        f,
        [
          [1, 1, 1],
          [1.5, 0.5, 0.6],
          [1.99, 0.35, 0.4],
          [2.44, 0.2, 0.25],
        ],
        0.7,
        0,
        [
          [0, 1.05],
          [0.06, 1],
          [1, 1],
        ],
      )
      .air({ long: 0.03, f: 500, q: 0.8, much: 0.5, pluck: true }),
  [-24, -17, -19, -22, -15, -12, -14, -20],
)
i_.add('rimshot', 'drum joke', 4, 0, ({ dice, bench }) =>
  bench(0.3)
    .ring(dice.between(480, 560), WOOD, 0.8)
    .ring(190, [[1, 1, 0.12]], 0.5)
    .air({ long: 0.12, f: 3000, q: 0.7, much: 0.6, pluck: true }),
)
i_.add('swell', 'cymbal rise build', 4, -2, ({ dice, bench }) => {
  const b = bench(2.2)
  return b
    .air({
      long: 2.15,
      f: [
        [0, 3000],
        [1, 6500],
      ],
      q: 0.7,
      much: 0.7,
      shape: [
        [0, 0.02],
        [0.6, 0.25],
        [0.97, 1],
        [1, 0.4],
      ],
      in: 0.2,
      out: 0.04,
    })
    .air({
      long: 2.15,
      f: dice.between(8000, 10000),
      q: 1.5,
      much: 0.3,
      shape: [
        [0, 0],
        [1, 1],
      ],
      out: 0.04,
    })
})
i_.add('crash', 'cymbal accent', 4, 0, ({ dice, bench }) => {
  const b = bench(2)
  for (let k = 0; k < 18; k++)
    b.ring(dice.between(1800, 9000), [[1, 1, dice.between(0.6, 1.9)]], 0.06)
  return b.air({
    long: 1.8,
    f: [
      [0, 7500],
      [1, 4200],
    ],
    q: 0.6,
    much: 0.7,
    pluck: true,
  })
})
i_.add('gong', 'metal arrival huge', 3, 1, ({ dice, bench }) => {
  const b = bench(3.6),
    f = dice.between(92, 108)
  for (const [r, l, n] of [
    [1, 1, 3.4],
    [1.48, 0.7, 2.6],
    [1.93, 0.6, 2.3],
    [2.53, 0.5, 2],
    [3.14, 0.4, 1.4],
    [4.2, 0.3, 1],
  ] as const)
    b.tone({
      long: n,
      f: [
        [0, f * r * 0.985],
        [0.2, f * r],
        [1, f * r],
      ],
      much: l * 0.3,
      pluck: true,
      in: 0.05,
    })
  return b.air({
    long: 1.2,
    f: [
      [0, 700],
      [0.3, 2800],
      [1, 900],
    ],
    q: 0.8,
    much: 0.14,
    in: 0.2,
  })
})
i_.add(
  'wah',
  'trombone disappointment tuned',
  8,
  -1,
  ({ f, bench }) =>
    bench(0.6)
      .tone({
        long: 0.5,
        f: [
          [0, f * 0.97],
          [0.2, f],
          [1, f * 0.96],
        ],
        much: 0.5,
        wave: 'saw',
        in: 0.03,
        out: 0.12,
        vib: [0.4, 6, 0.3],
      })
      .sieve(
        'low',
        [
          [0, 350],
          [0.3, 1900],
          [1, 420],
        ],
        2.6,
      ),
  [-5, -6, -7, -8, -12, -3, 0, -10],
)
i_.add(
  'stab',
  'brass triumph tuned',
  14,
  -1,
  ({ f, bench }) => {
    const b = bench(0.55)
    for (const d of [0.996, 1, 1.005])
      b.tone({
        long: 0.45,
        f: [
          [0, f * d * 0.96],
          [0.08, f * d],
          [1, f * d],
        ],
        much: 0.3,
        wave: 'saw',
        in: 0.015,
        out: 0.15,
      })
    return b.sieve(
      'low',
      [
        [0, 500],
        [0.1, 3400],
        [0.5, 1700],
        [1, 700],
      ],
      1.2,
    )
  },
  (t) => -12 + t * 2,
)
i_.add(
  'tuba',
  'bass brass oompah tuned',
  14,
  0,
  ({ f, bench }) =>
    bench(0.45)
      .tone({
        long: 0.32,
        f: [
          [0, f * 1.04],
          [0.1, f],
          [1, f],
        ],
        much: 0.5,
        wave: 'saw',
        in: 0.014,
        out: 0.1,
      })
      .tone({ long: 0.32, f, much: 0.5, in: 0.012, out: 0.1 })
      .sieve(
        'low',
        [
          [0, 260],
          [0.12, 1000],
          [0.6, 480],
          [1, 260],
        ],
        1.4,
      ),
  (t) => (-29 + t * 1.5) | 0,
)
i_.add(
  'chime',
  'glockenspiel music-box tuned',
  14,
  -7,
  ({ f, bench }) =>
    bench(1.2).ring(
      f * 4,
      [
        [1, 1, 1.1],
        [2.76, 0.3, 0.35],
        [5.4, 0.12, 0.12],
      ],
      0.5,
    ),
  (t) => -5 + t,
)
i_.add('drumroll', 'suspense roll build', 4, -3, ({ dice, bench }) => {
  const b = bench(2)
  for (let at = 0; at < 1.9; at += 0.041)
    b.air({
      at,
      long: 0.05,
      f: dice.between(1500, 2100),
      q: 0.7,
      much: 0.2 + (0.4 * at) / 2,
      pluck: true,
    }).ring(210, [[1, 1, 0.05]], 0.14 + (0.2 * at) / 2, at)
  return b
})
export const TOON: readonly Recipe[] = [...t.list, ...x.list, ...i_.list]
