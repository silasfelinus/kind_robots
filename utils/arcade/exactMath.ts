/**
 * Sine, cosine and hypotenuse that give the same bits in every JavaScript
 * engine. The language leaves Math.sin, Math.cos and Math.hypot to each
 * browser, and a last-digit difference in a moving platform is enough to make
 * a recorded run end differently elsewhere. A game whose runs are replayed on
 * the server uses these for anything that moves; drawing can keep Math.
 *
 * Built from +, -, * and Math.sqrt alone, with the fdlibm kernels.
 */
const HALF_PI_HIGH = 1.57079632673412561417
const HALF_PI_LOW = 6.0771005065061922e-11
const TWO_OVER_PI = 6.36619772367581382433e-1

function sineKernel(x: number): number {
  const z = x * x
  return (
    x +
    x *
      z *
      (-1.66666666666666324348e-1 +
        z *
          (8.33333333332248946124e-3 +
            z *
              (-1.98412698298579493134e-4 +
                z *
                  (2.7557313707070067679e-6 +
                    z *
                      (-2.50507602534068634195e-8 +
                        z * 1.58969099521155010221e-10)))))
  )
}

function cosineKernel(x: number): number {
  const z = x * x
  return (
    1 -
    0.5 * z +
    z *
      z *
      (4.16666666666666019037e-2 +
        z *
          (-1.38888888888741095749e-3 +
            z *
              (2.48015872894767294178e-5 +
                z *
                  (-2.75573143513906633035e-7 +
                    z *
                      (2.0875723212981748279e-9 -
                        z * 1.13596475577881948265e-11)))))
  )
}

function turn(x: number, quarter: number): number {
  const turns = Math.round(x * TWO_OVER_PI)
  const rest = x - turns * HALF_PI_HIGH - turns * HALF_PI_LOW
  const side = (((turns + quarter) % 4) + 4) % 4
  if (side === 0) return sineKernel(rest)
  if (side === 1) return cosineKernel(rest)
  return side === 2 ? -sineKernel(rest) : -cosineKernel(rest)
}

export function exactSin(x: number): number {
  return turn(x, 0)
}

export function exactCos(x: number): number {
  return turn(x, 1)
}

export function exactHypot(x: number, y: number): number {
  return Math.sqrt(x * x + y * y)
}
