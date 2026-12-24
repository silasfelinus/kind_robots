// Medical machinery, for a drum kit with opinions.
import { book } from './recipe'
import type { Recipe } from './recipe'
import type { Mode } from './bench'

const m = book('machine', 'mechanical'),
  z = book('spark', 'mechanical'),
  c = book('ware', 'mechanical')
const STEEL: readonly Mode[] = [
    [1, 1, 0.9],
    [2.76, 0.6, 0.6],
    [5.4, 0.35, 0.3],
    [8.9, 0.2, 0.15],
  ],
  PLATE: readonly Mode[] = [
    [1, 1, 0.5],
    [1.52, 0.7, 0.4],
    [2.38, 0.5, 0.35],
    [3.1, 0.35, 0.2],
    [4.6, 0.25, 0.12],
  ],
  WOOD: readonly Mode[] = [
    [1, 1, 0.12],
    [2.57, 0.4, 0.06],
    [4.9, 0.2, 0.03],
  ],
  GLASS: readonly Mode[] = [
    [1, 1, 0.9],
    [2.32, 0.5, 0.5],
    [4.25, 0.3, 0.25],
    [6.6, 0.18, 0.12],
  ]
export const WARE = { STEEL, PLATE, WOOD, GLASS }

m.add('tick', 'hat short relay', 12, -6, ({ dice, bench }) =>
  bench(0.06)
    .ring(
      dice.between(1900, 3300),
      [
        [1, 1, 0.03],
        [2.4, 0.5, 0.015],
      ],
      0.6,
    )
    .air({ long: 0.008, f: 4800, q: 0.8, much: 0.4, pluck: true }),
)
m.add('clunk', 'kick lever heavy', 10, 0, ({ dice, bench }) =>
  bench(0.4)
    .tone({
      long: 0.2,
      f: [
        [0, 190],
        [0.2, 96],
        [1, 70],
      ],
      much: 0.8,
      pluck: true,
    })
    .ring(dice.between(280, 420), PLATE, 0.22)
    .air({ long: 0.03, f: 2400, q: 1, much: 0.4, pluck: true }),
)
m.add(
  'clank',
  'metal accent tuned',
  12,
  -3,
  ({ f, bench }) =>
    bench(0.7)
      .ring(f, PLATE, 0.5)
      .air({ long: 0.012, f: 3600, q: 0.7, much: 0.4, pluck: true }),
  [0, 4, 7, 12, 3, 5, 9, 10, 2, 11, 14, 16],
)
m.add('piston', 'pneumatic offbeat hiss', 10, -3, ({ dice, bench }) =>
  bench(0.45)
    .air({
      long: 0.05,
      f: [
        [0, 700],
        [1, 2600],
      ],
      q: 1.5,
      much: 0.5,
      in: 0.01,
    })
    .air({
      at: 0.05,
      long: dice.between(0.16, 0.34),
      f: [
        [0, 5200],
        [1, 2200],
      ],
      q: 0.9,
      much: 0.4,
      pluck: true,
    })
    .tone({
      at: 0.03,
      long: 0.08,
      f: [
        [0, 150],
        [1, 70],
      ],
      much: 0.5,
      pluck: true,
    }),
)
m.add(
  'grind',
  'motor sixteenth pulse',
  16,
  0,
  ({ f, take, bench }) => {
    const b = bench(0.2)
    return b
      .tone({
        long: 0.18,
        f: [
          [0, f],
          [0.5, f * 1.12],
          [1, f],
        ],
        much: 0.6,
        wave: 'saw',
        in: 0.012,
        out: 0.03,
      })
      .tone({
        long: 0.18,
        f: f * 1.503,
        much: 0.3,
        wave: 'pulse',
        width: 0.3,
        in: 0.012,
        out: 0.03,
      })
      .air({
        long: 0.18,
        f: 1800 + take * 90,
        q: 2,
        much: 0.3,
        in: 0.02,
        out: 0.05,
        trem: [0.8, 58],
      })
      .sieve(
        'low',
        [
          [0, 700],
          [0.4, 2600],
          [1, 900],
        ],
        1.6,
      )
      .drive(1.6)
  },
  (t) => (-24 + t * 1.6) | 0,
)
m.add('whirr', 'motor spin rise', 6, -2, ({ dice, bench }) => {
  const f = dice.between(70, 100)
  return bench(1.8)
    .tone({
      long: 1.7,
      f: [
        [0, f * 0.5],
        [0.7, f * 3.4],
        [1, f * 3.6],
      ],
      much: 0.5,
      wave: 'saw',
      in: 0.1,
      out: 0.2,
    })
    .tone({
      long: 1.7,
      f: [
        [0, f * 0.76],
        [0.7, f * 5.1],
        [1, f * 5.4],
      ],
      much: 0.25,
      wave: 'pulse',
      width: 0.4,
      in: 0.1,
      out: 0.2,
    })
    .air({
      long: 1.7,
      f: [
        [0, 500],
        [1, 3800],
      ],
      q: 1.2,
      much: 0.25,
      in: 0.4,
      out: 0.2,
    })
    .sieve(
      'low',
      [
        [0, 500],
        [1, 3600],
      ],
      1.2,
    )
})
m.add('wind-down', 'motor spin fall stop', 5, -2, ({ dice, bench }) => {
  const f = dice.between(260, 330)
  return bench(1.7)
    .tone({
      long: 1.6,
      f: [
        [0, f],
        [0.6, f * 0.4],
        [1, f * 0.1],
      ],
      much: 0.5,
      wave: 'saw',
      in: 0.01,
      out: 0.2,
      trem: [0.3, 9],
    })
    .air({
      long: 1.2,
      f: [
        [0, 3000],
        [1, 300],
      ],
      q: 1.2,
      much: 0.2,
      out: 0.5,
    })
    .sieve(
      'low',
      [
        [0, 3000],
        [1, 300],
      ],
      1.4,
    )
    .tone({
      at: 1.5,
      long: 0.1,
      f: [
        [0, 160],
        [1, 60],
      ],
      much: 0.7,
      pluck: true,
    })
})
m.add(
  'hum',
  'drone room pad',
  6,
  -10,
  ({ f, bench }) =>
    bench(3)
      .tone({ long: 3, f, much: 0.4, wave: 'tri', in: 0.6, out: 0.8 })
      .tone({
        long: 3,
        f: f * 2,
        much: 0.12,
        wave: 'pulse',
        width: 0.4,
        in: 0.6,
        out: 0.8,
        trem: [0.3, 0.8],
      })
      .sieve('low', 700),
  [-24, -17, -19, -22, -15, -12],
)
m.add(
  'beep',
  'monitor tuned clean',
  12,
  -9,
  ({ f, bench }) =>
    bench(0.24)
      .tone({ long: 0.12, f: f * 2, much: 0.6, in: 0.004, out: 0.03 })
      .tone({ long: 0.12, f: f * 4, much: 0.1, in: 0.004, out: 0.05 })
      .room(0.8, 0.25),
  (t) => t,
)
m.add('bellows', 'pump wheeze offbeat', 8, -5, ({ dice, bench }) =>
  bench(0.6)
    .air({
      long: 0.26,
      f: [
        [0, 500],
        [1, dice.between(1400, 2000)],
      ],
      q: 2.6,
      much: 0.4,
      in: 0.08,
      out: 0.08,
    })
    .air({
      at: 0.28,
      long: 0.28,
      f: [
        [0, 1500],
        [1, 420],
      ],
      q: 2.2,
      much: 0.4,
      in: 0.03,
      out: 0.15,
    })
    .ring(dice.between(800, 1200), [[1, 1, 0.04]], 0.2, 0.27),
)
m.add('ratchet', 'click run crank', 12, -3, ({ dice, take, bench }) => {
  const n = 3 + (take % 5),
    gap = dice.between(0.035, 0.06),
    b = bench(n * gap + 0.1)
  for (let i = 0; i < n; i++)
    b.ring(
      dice.between(850, 1000) * (1 + i * 0.05),
      [
        [1, 1, 0.045],
        [2.3, 0.6, 0.025],
        [4.7, 0.5, 0.012],
      ],
      0.5,
      i * gap,
    ).air({ at: i * gap, long: 0.008, f: 3800, q: 0.8, much: 0.4, pluck: true })
  return b
})
m.add(
  'cog',
  'click tuned single ratchet',
  12,
  -3,
  ({ f, bench }) =>
    bench(0.12)
      .ring(
        f * 2,
        [
          [1, 1, 0.07],
          [2.3, 0.6, 0.03],
          [4.7, 0.5, 0.012],
        ],
        0.6,
      )
      .air({ long: 0.007, f: 3800, q: 0.8, much: 0.4, pluck: true }),
  (t) => t,
)
m.add('servo', 'dial turn slide', 8, -7, ({ dice, take, bench }) => {
  const f = dice.between(300, 460),
    up = take % 2 ? 1.6 : 0.65
  return bench(0.24)
    .tone({
      long: 0.2,
      f: [
        [0, f],
        [1, f * up],
      ],
      much: 0.4,
      wave: 'pulse',
      width: 0.3,
      in: 0.01,
      out: 0.02,
    })
    .sieve('band', 1500, 1)
    .ring(1700, [[1, 1, 0.03]], 0.3, 0.2)
})
m.add('door-slide', 'shutter roll', 4, -3, ({ dice, bench }) => {
  const b = bench(1.5)
  for (let i = 0; i < 24; i++)
    b.ring(
      dice.between(500, 640) + i * 12,
      [
        [1, 1, 0.05],
        [2.4, 0.5, 0.03],
      ],
      0.3,
      i * 0.045,
    ).air({
      at: i * 0.045,
      long: 0.03,
      f: 1800 + i * 50,
      q: 1.4,
      much: 0.3,
      pluck: true,
    })
  return b.tone({
    at: 1.1,
    long: 0.2,
    f: [
      [0, 170],
      [1, 60],
    ],
    much: 0.9,
    pluck: true,
  })
})
m.add('hiccup', 'machine rude stumble', 6, -1, ({ dice, bench }) => {
  const f = dice.between(110, 160)
  return bench(0.36)
    .tone({
      long: 0.12,
      f: [
        [0, f],
        [1, f * 2.8],
      ],
      much: 0.6,
      wave: 'pulse',
      width: 0.35,
      in: 0.006,
      out: 0.01,
    })
    .tone({
      at: 0.18,
      long: 0.08,
      f: [
        [0, f * 1.4],
        [1, f * 0.6],
      ],
      much: 0.5,
      wave: 'saw',
      pluck: true,
    })
    .sieve('low', 2200, 1.6)
    .ring(1500, PLATE, 0.16, 0.12)
})
m.add('snore-motor', 'machine asleep', 4, -3, ({ dice, bench }) => {
  const f = dice.between(52, 66)
  return bench(1.7)
    .tone({
      long: 0.8,
      f: [
        [0, f],
        [1, f * 1.4],
      ],
      much: 0.6,
      wave: 'saw',
      in: 0.2,
      out: 0.1,
      trem: [0.7, 24],
    })
    .sieve('low', 700, 2)
    .tone({
      at: 0.95,
      long: 0.6,
      f: [
        [0, 900],
        [1, 420],
      ],
      much: 0.14,
      in: 0.1,
      out: 0.3,
      vib: [0.4, 6],
    })
})

z.add(
  'zap-low',
  'chirp electric setting-1',
  10,
  -4,
  ({ dice, f, bench }) => {
    const b = bench(0.24)
    for (let i = 0; i < 3; i++)
      b.tone({
        at: i * 0.05,
        long: 0.05,
        f: [
          [0, f * 4 * dice.between(0.9, 1.1)],
          [1, f * 1.5],
        ],
        much: 0.4,
        wave: 'tri',
        pluck: true,
        in: 0.001,
      })
    return b.air({ long: 0.1, f: 5200, q: 1, much: 0.1, pluck: true })
  },
  [0, 2, 4, 5, 7, 9],
)
z.add(
  'zap-mid',
  'chirp electric setting-2',
  10,
  -2,
  ({ f, dice, bench }) => {
    const b = bench(0.36)
    b.tone({
      long: 0.3,
      f: [
        [0, f],
        [0.5, f * 2],
        [1, f * 1.5],
      ],
      much: 0.5,
      wave: 'pulse',
      width: 0.25,
      in: 0.004,
      out: 0.08,
      vib: [3.5, 31],
      trem: [0.6, 31],
    })
    return b
      .scatter(9, 0, 0.25, (at) =>
        b.air({
          at,
          long: 0.012,
          f: dice.between(3000, 7000),
          q: 1,
          much: 0.4,
          pluck: true,
        }),
      )
      .sieve('high', 260)
  },
  [0, 2, 4, 5, 7, 9],
)
z.add(
  'zap-high',
  'chirp electric setting-3 violent',
  10,
  0,
  ({ f, dice, bench }) => {
    const b = bench(0.6)
    b.tone({
      long: 0.5,
      f: [
        [0, f * 0.5],
        [0.2, f * 4],
        [0.5, f],
        [1, f * 3],
      ],
      much: 0.5,
      wave: 'saw',
      in: 0.003,
      out: 0.1,
      vib: [7, 43],
      trem: [0.7, 50],
    }).tone({
      long: 0.12,
      f: [
        [0, 300],
        [1, 60],
      ],
      much: 0.7,
      pluck: true,
    })
    return b
      .scatter(28, 0, 0.45, (at) =>
        b.air({
          at,
          long: 0.014,
          f: dice.between(2200, 8000),
          q: 0.8,
          much: 0.6,
          pluck: true,
        }),
      )
      .drive(1.6)
  },
  [0, 2, 4, 5, 7, 9],
)
z.add('crackle', 'texture static', 8, -10, ({ dice, bench }) => {
  const b = bench(0.5)
  return b.scatter(16, 0, 0.45, (at) =>
    b.air({
      at,
      long: dice.between(0.003, 0.02),
      f: dice.between(1800, 7500),
      q: 1,
      much: dice.between(0.1, 0.6),
      pluck: true,
    }),
  )
})
z.add(
  'buzz-pad',
  'drone oscillation',
  6,
  -6,
  ({ f, bench }) =>
    bench(1.2)
      .tone({
        long: 1.2,
        f,
        much: 0.4,
        wave: 'pulse',
        width: [
          [0, 0.1],
          [0.5, 0.5],
          [1, 0.15],
        ],
        in: 0.1,
        out: 0.4,
        trem: [0.5, 12],
      })
      .sieve(
        'low',
        [
          [0, 500],
          [0.5, 2600],
          [1, 700],
        ],
        2,
      ),
  [-12, -5, 0, -8, -7, -3],
)

c.add('clink', 'metal small tray', 14, -5, ({ dice, bench }) =>
  bench(0.5)
    .ring(dice.between(1500, 2700), STEEL, 0.4)
    .air({ long: 0.006, f: 6000, q: 0.7, much: 0.3, pluck: true }),
)
c.add('clatter', 'metal drop many', 10, -1, ({ dice, bench }) => {
  const b = bench(1.1)
  let at = 0,
    gap = 0.17
  for (let i = 0; i < 9 && at < 0.9; i++) {
    b.ring(dice.between(900, 2200), PLATE, 0.45 * 0.86 ** i, at).air({
      at,
      long: 0.01,
      f: 4200,
      q: 0.8,
      much: 0.4 * 0.86 ** i,
      pluck: true,
    })
    at += gap
    gap *= dice.between(0.62, 0.9)
  }
  return b
})
c.add(
  'jar-tonk',
  'glass tuned hollow',
  12,
  -3,
  ({ f, bench }) =>
    bench(0.7).ring(
      f * 2,
      [
        [1, 1, 0.65],
        [2, 0.2, 0.4],
        [4.25, 0.3, 0.2],
        [6.6, 0.18, 0.1],
      ],
      0.5,
    ),
  (t) => t,
)
c.add(
  'ding',
  'bell tuned bright',
  14,
  -5,
  ({ f, bench }) =>
    bench(1.5).ring(
      f * 2,
      [
        [1, 1, 1.4],
        [2, 0.25, 0.9],
        [2.76, 0.4, 0.6],
        [5.4, 0.22, 0.25],
        [8.9, 0.1, 0.1],
      ],
      0.45,
    ),
  (t) => t,
)
c.add('lid', 'close thunk', 8, -1, ({ dice, bench }) =>
  bench(0.4)
    .ring(dice.between(480, 640), GLASS, 0.3)
    .tone({
      long: 0.1,
      f: [
        [0, 260],
        [1, 120],
      ],
      much: 0.7,
      pluck: true,
    })
    .air({ long: 0.02, f: 1800, q: 1, much: 0.4, pluck: true })
    .air({
      at: 0.03,
      long: 0.16,
      f: [
        [0, 900],
        [1, 2600],
      ],
      q: 4,
      much: 0.12,
    }),
)
c.add('tile', 'ceramic knock short', 10, -4, ({ dice, bench }) =>
  bench(0.16)
    .ring(
      dice.between(1150, 1500),
      [
        [1, 1, 0.07],
        [2.1, 0.6, 0.05],
        [3.9, 0.3, 0.02],
      ],
      0.6,
    )
    .tone({
      long: 0.05,
      f: [
        [0, 300],
        [1, 180],
      ],
      much: 0.4,
      pluck: true,
    }),
)
c.add(
  'hollow',
  'knock wood empty tuned',
  12,
  0,
  ({ f, bench }) =>
    bench(0.5)
      .ring(
        f,
        [
          [1, 1, 0.38],
          [2.02, 0.35, 0.2],
          [2.9, 0.2, 0.08],
        ],
        0.6,
        0,
        [
          [0, 1.15],
          [0.1, 1],
          [1, 0.98],
        ],
      )
      .air({ long: 0.012, f: 1500, q: 1, much: 0.4, pluck: true }),
  (t) => -12 + t * 2,
)
c.add('paper', 'flap page', 6, -6, ({ dice, bench }) => {
  const b = bench(0.5)
  b.air({
    long: 0.35,
    f: [
      [0, 1500],
      [0.6, 4600],
      [1, 2400],
    ],
    q: 0.8,
    much: 0.4,
    in: 0.08,
    out: 0.1,
    trem: [0.6, 23],
  })
  return b.scatter(8, 0, 0.35, (at) =>
    b.air({
      at,
      long: 0.02,
      f: dice.between(2000, 5000),
      q: 1,
      much: 0.3,
      pluck: true,
    }),
  )
})
export const MACHINE: readonly Recipe[] = [...m.list, ...z.list, ...c.list]
