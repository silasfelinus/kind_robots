// Real fire, worked out before the curtain. A small fluid simulation burns
// fuel, lifts the heat, curls it and lets it cool into smoke; the frames go
// into one sheet of heat and smoke that any renderer can play back. Nothing is
// filmed or fetched. Pure and deterministic, so both front ends share it.

export type FireKind = 'flame' | 'blast'

export type FireSheet = {
  /** Heat in red, smoke in green, two bytes a texel, bottom row first. */
  data: Uint8Array
  width: number
  height: number
  columns: number
  rows: number
  frames: number
  /** Whether the last frame runs into the first. */
  loops: boolean
}

type Recipe = {
  w: number
  h: number
  columns: number
  rows: number
  /** Steps before the first frame, and frames blended to close the loop. */
  warm: number
  blend: number
  steps: number
}

const RECIPES: Record<FireKind, Recipe> = {
  flame: { w: 72, h: 120, columns: 8, rows: 5, warm: 60, blend: 10, steps: 2 },
  blast: { w: 112, h: 112, columns: 8, rows: 6, warm: 0, blend: 0, steps: 3 },
}

function randomFrom(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

class Fluid {
  readonly w: number
  readonly h: number
  u: Float32Array
  v: Float32Array
  heat: Float32Array
  smoke: Float32Array
  /** Gas made here this step: pushes everything outward. */
  readonly swell: Float32Array
  private spare: Float32Array
  private spareV: Float32Array
  private readonly p: Float32Array
  private readonly d: Float32Array
  private readonly curl: Float32Array

  constructor(w: number, h: number) {
    const cell = () => new Float32Array(w * h)
    this.w = w
    this.h = h
    this.u = cell()
    this.v = cell()
    this.heat = cell()
    this.smoke = cell()
    this.swell = cell()
    this.spare = cell()
    this.spareV = cell()
    this.p = cell()
    this.d = cell()
    this.curl = cell()
  }

  /** Carries a field along the flow, looking back where each cell came from. */
  private carry(field: Float32Array, out: Float32Array, keep: number) {
    const { w, h, u, v } = this
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        const fx = Math.min(w - 1.001, Math.max(0, x - u[i]!))
        const fy = Math.min(h - 1.001, Math.max(0, y - v[i]!))
        const ix = fx | 0
        const iy = fy | 0
        const tx = fx - ix
        const ty = fy - iy
        const j = iy * w + ix
        const low = field[j]! + (field[j + 1]! - field[j]!) * tx
        const high = field[j + w]! + (field[j + w + 1]! - field[j + w]!) * tx
        out[i] = (low + (high - low) * ty) * keep
      }
  }

  step(lift: number, swirl: number, keepSmoke: number, cool: number) {
    const { w, h, curl, p, d, swell } = this
    this.carry(this.heat, this.spare, 1)
    ;[this.heat, this.spare] = [this.spare, this.heat]
    this.carry(this.smoke, this.spare, keepSmoke)
    ;[this.smoke, this.spare] = [this.spare, this.smoke]
    // The flow carries itself last, both parts by the old flow.
    this.carry(this.u, this.spare, 0.998)
    this.carry(this.v, this.spareV, 0.998)
    ;[this.u, this.spare] = [this.spare, this.u]
    ;[this.v, this.spareV] = [this.spareV, this.v]
    const { heat, smoke, u, v } = this
    for (let i = 0; i < heat.length; i++) {
      const t = heat[i]!
      const next = Math.max(0, t - cool * (0.12 + t * t * t))
      // What has burned turns to smoke as it cools.
      smoke[i]! += (t - next) * 0.55
      heat[i] = next
      v[i]! += lift * next - lift * 0.05 * smoke[i]!
    }
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x
        curl[i] = (v[i + 1]! - v[i - 1]! - u[i + w]! + u[i - w]!) * 0.5
      }
    for (let y = 2; y < h - 2; y++)
      for (let x = 2; x < w - 2; x++) {
        const i = y * w + x
        const gx = Math.abs(curl[i + 1]!) - Math.abs(curl[i - 1]!)
        const gy = Math.abs(curl[i + w]!) - Math.abs(curl[i - w]!)
        const long = Math.sqrt(gx * gx + gy * gy) + 1e-4
        u[i]! += swirl * (gy / long) * curl[i]!
        v[i]! -= swirl * (gx / long) * curl[i]!
      }
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x
        d[i] = (u[i + 1]! - u[i - 1]! + v[i + w]! - v[i - w]!) * 0.5 - swell[i]!
      }
    for (let round = 0; round < 22; round++)
      for (let y = 1; y < h - 1; y++)
        for (let x = 1 + ((y + round) & 1); x < w - 1; x++) {
          const i = y * w + x
          p[i]! +=
            1.6 *
            ((p[i - 1]! + p[i + 1]! + p[i - w]! + p[i + w]! - d[i]!) * 0.25 -
              p[i]!)
        }
    for (let y = 1; y < h - 1; y++)
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x
        u[i]! -= (p[i + 1]! - p[i - 1]!) * 0.5
        v[i]! -= (p[i + w]! - p[i - w]!) * 0.5
      }
    swell.fill(0)
  }
}

function burn(kind: FireKind, frames: number, recipe: Recipe) {
  const { w, h, steps, warm } = recipe
  const fluid = new Fluid(w, h)
  const random = randomFrom(kind === 'flame' ? 7 : 21)
  const wicks = Array.from({ length: 5 }, (_, i) => ({
    x: w * (0.3 + i * 0.1),
    rate: 0.11 + random() * 0.12,
    phase: random() * 7,
  }))
  const lobes = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2 + random() * 0.6
    const r = 3 + random() * 9
    return {
      x: w * 0.5 + Math.cos(a) * r,
      y: h * 0.27 + Math.sin(a) * r * 0.7,
      size: 3 + random() * 6,
      push: 0.3 + random() * 1.2,
      late: Math.floor(random() * 7),
    }
  })
  const heatFrames: Float32Array[] = []
  const smokeFrames: Float32Array[] = []
  const total = warm + frames * steps
  return {
    total,
    heatFrames,
    smokeFrames,
    advance(t: number) {
      if (kind === 'flame') {
        for (const wick of wicks) {
          const sway = Math.sin(t * wick.rate + wick.phase)
          const x = wick.x + sway * 4
          const strong = 0.72 + 0.4 * Math.sin(t * wick.rate * 1.7 + wick.phase)
          for (let y = 2; y < 8; y++)
            for (let k = -6; k <= 6; k++) {
              const i = y * w + Math.round(x + k)
              const near = Math.exp(-(k * k) / 12)
              fluid.heat[i] = Math.max(
                fluid.heat[i]!,
                near * strong * (0.8 + random() * 0.4),
              )
              fluid.u[i]! += (random() - 0.5) * 0.5
              fluid.swell[i]! += near * 0.05
            }
        }
        fluid.step(0.115, 0.32, 0.975, 0.02)
      } else {
        for (const lobe of lobes) {
          const since = t - lobe.late
          if (since < 0 || since >= 9) continue
          for (let y = 2; y < h - 2; y++)
            for (let x = 2; x < w - 2; x++) {
              const dx = (x - lobe.x) / lobe.size
              const dy = (y - lobe.y) / lobe.size
              const near = Math.exp(-(dx * dx + dy * dy) * 2)
              if (near < 0.04) continue
              const i = y * w + x
              const grain = 0.6 + random() * 0.8
              fluid.heat[i] = Math.max(fluid.heat[i]!, near * 1.4 * grain)
              fluid.smoke[i] = Math.max(fluid.smoke[i]!, near * 0.6)
              fluid.swell[i]! +=
                near * lobe.push * 0.5 * (1 - since / 9) * grain
            }
        }
        fluid.step(0.027, 0.6, 0.9955, 0.0165)
      }
      if (t >= warm && (t - warm) % steps === steps - 1) {
        heatFrames.push(fluid.heat.slice())
        smokeFrames.push(fluid.smoke.slice())
      }
    },
  }
}

/** Yields how far along it is, so a page can breathe; the sheet is the result. */
export function* fireSheet(kind: FireKind): Generator<number, FireSheet> {
  const recipe = RECIPES[kind]
  const { w, h, columns, rows, blend } = recipe
  const frames = columns * rows
  const fire = burn(kind, frames + blend, recipe)
  for (let t = 0; t < fire.total; t++) {
    fire.advance(t)
    if (t % 6 === 5) yield t / fire.total
  }
  const width = w * columns
  const height = h * rows
  const data = new Uint8Array(width * height * 2)
  const byte = (value: number) => Math.min(255, Math.max(0, value * 255))
  for (let f = 0; f < frames; f++) {
    // The tail fades into the head, so the loop has no seam.
    const over = f < blend ? 1 - (f + 1) / (blend + 1) : 0
    const heat = fire.heatFrames[f]!
    const smoke = fire.smokeFrames[f]!
    const heat2 = over ? fire.heatFrames[frames + f]! : heat
    const smoke2 = over ? fire.smokeFrames[frames + f]! : smoke
    const left = (f % columns) * w
    const base = Math.floor(f / columns) * h
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        const edge = Math.min(1, Math.min(x, w - 1 - x, h - 1 - y) / 7)
        const o = ((base + y) * width + left + x) * 2
        data[o] = byte((heat[i]! + (heat2[i]! - heat[i]!) * over) * edge * 0.8)
        data[o + 1] = byte(
          (1 - Math.exp(-(smoke[i]! + (smoke2[i]! - smoke[i]!) * over) * 1.5)) *
            edge,
        )
      }
  }
  return {
    data,
    width,
    height,
    columns,
    rows,
    frames,
    loops: kind === 'flame',
  }
}
