<template>
  <canvas ref="canvasRef" class="sand-mandala" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

const TWO_PI = Math.PI * 2
const MAX_STORE = 28000
const MAX_BLOOMS = 24
const BLOOM_R = 0.022
const MAX_BATCH = 6000
const CLICK_COOLDOWN_MS = 500
const BUILD_SECONDS = 80
const CHALK_SECONDS = 3.5
const COMPLETE_SECONDS = 9
const SWEEP_SECONDS = 15
const GATHER_SECONDS = 3.5
const POUR_SECONDS = 4.5
const MIX_LEVELS = 4
const SHADES = 3
const COVERAGE = 1.15

// A sand mandala seen from above on a dark low table. Chalk construction
// lines are drawn first, then brass chak-pur funnels pour coloured sand from
// the centre outward, one motif at a time: a lotus heart, a ring of petals, a
// square palace with four gates and four differently coloured courtyards, an
// offering ground, a ring of fire, a vajra ring and the five-colour outer
// bands. Every grain a funnel lets fall is stamped at each rotational copy of
// its motif, so the funnels work in perfect unison like a ring of monks. When
// the mandala is complete it rests in a slow shimmer, then a brush arm sweeps
// once around the board, unravelling every grain into an inward spiral whose
// colours mix to a single dun heap; the heap is poured away and a new mandala
// with a fresh symmetry and palette begins. A rate-limited click scatters a
// symmetric ring of blessing dots during the build (or begins the sweep once
// the mandala is finished); moving the pointer carries a warm butter-lamp glow.

const SAND = [
  [244, 239, 226],
  [242, 190, 46],
  [204, 50, 42],
  [44, 148, 86],
  [38, 92, 184],
  [234, 118, 38],
  [36, 32, 44],
  [218, 112, 152],
  [86, 188, 198],
] as const
const WHITE = 0
const YELLOW = 1
const RED = 2
const GREEN = 3
const BLUE = 4
const ORANGE = 5
const BLACK = 6
const PINK = 7
const TURQUOISE = 8
const MIX = [176, 150, 118] as const

interface Motif {
  fold: number
  phase: number
  pts: Float32Array
  ink: Uint8Array
  cum: Float32Array
  total: number
  width: number
  colors: number[]
}

interface Bloom {
  r: number
  a: number
  t: number
  color: number
  fold: number
}

type Phase = 'chalk' | 'build' | 'complete' | 'sweep' | 'gather' | 'pour'

const shadeStyles: string[] = []
const mixStyles: string[] = []
for (let c = 0; c < SAND.length; c += 1) {
  const base = SAND[c] ?? SAND[0]
  for (let s = 0; s < SHADES; s += 1) {
    const f = 0.84 + s * 0.12
    shadeStyles.push(
      `rgb(${Math.min(255, Math.round(base[0] * f))},${Math.min(255, Math.round(base[1] * f))},${Math.min(255, Math.round(base[2] * f))})`,
    )
  }
  for (let m = 0; m < MIX_LEVELS; m += 1) {
    const k = m / (MIX_LEVELS - 1)
    const mix = (i: 0 | 1 | 2): number =>
      Math.round(base[i] + (MIX[i] - base[i]) * k * 0.9)
    mixStyles.push(`rgb(${mix(0)},${mix(1)},${mix(2)})`)
  }
}

const storeX = new Float32Array(MAX_STORE)
const storeY = new Float32Array(MAX_STORE)
const storeR = new Float32Array(MAX_STORE)
const storeA = new Float32Array(MAX_STORE)
const storeEnd = new Float32Array(MAX_STORE)
const storeSwirl = new Float32Array(MAX_STORE)
const storeColor = new Uint8Array(MAX_STORE)
let storeCount = 0
let grainsSeen = 0

const batchX = new Float32Array(MAX_BATCH)
const batchY = new Float32Array(MAX_BATCH)
const batchBin = new Uint8Array(MAX_BATCH)
let batchCount = 0

const motifs: Motif[] = []
const blooms: Bloom[] = []
const offerings: Bloom[] = []
let resurfaced = false
const chalkRings: number[] = []
let chalkFold = 8
let chalkSquare = 0.34
let motifIndex = 0
let motifDist = 0
let grainCarry = 0
let copyCos: number[] = []
let copySin: number[] = []

let context: CanvasRenderingContext2D | null = null
let sandCanvas: HTMLCanvasElement | null = null
let sandContext: CanvasRenderingContext2D | null = null
let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null
let animationFrameId: number | null = null
let lastFrameTs = 0
let width = 1
let height = 1
let ratio = 1
let reducedMotion = false
let lastClickTs = 0
let pendingClick: { x: number; y: number } | null = null
let lampX = -1
let lampY = -1
let lampLife = 0
let seed = 1

let cx = 0
let cy = 0
let boardR = 1
let sandSide = 1
let grainPx = 1.4
let speed = 1
let phase: Phase = 'chalk'
let phaseT = 0
let clock = 0
let sweepStart = 0

function random(): number {
  seed = (seed + 0x6d2b79f5) | 0
  let t = seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function pick<T>(items: readonly T[]): T {
  const item = items[Math.floor(random() * items.length)]
  return item ?? (items[0] as T)
}

function unit(): number {
  return Math.min(width, height) / 700
}

// ---------------------------------------------------------------- paths --

class PathBuilder {
  pts: number[] = []
  ink: number[] = []

  move(x: number, y: number): void {
    this.pts.push(x, y)
    this.ink.push(0)
  }

  line(x: number, y: number): void {
    if (this.ink.length === 0) {
      this.move(x, y)
      return
    }
    this.pts.push(x, y)
    this.ink.push(1)
  }

  polar(r: number, a: number, inked = true): void {
    const x = r * Math.cos(a)
    const y = r * Math.sin(a)
    if (inked) this.line(x, y)
    else this.move(x, y)
  }

  arc(r: number, a0: number, a1: number, inked = true): void {
    const steps = Math.max(2, Math.ceil((Math.abs(a1 - a0) * r) / 0.01))
    for (let i = 0; i <= steps; i += 1) {
      this.polar(r, a0 + ((a1 - a0) * i) / steps, inked || i > 0)
    }
  }

  finish(fold: number, phase: number, w: number, colors: number[]): void {
    const n = this.ink.length
    if (n < 2) return
    const pts = new Float32Array(this.pts)
    const ink = new Uint8Array(this.ink)
    const cum = new Float32Array(n)
    for (let i = 1; i < n; i += 1) {
      const dx = (pts[i * 2] ?? 0) - (pts[i * 2 - 2] ?? 0)
      const dy = (pts[i * 2 + 1] ?? 0) - (pts[i * 2 - 1] ?? 0)
      cum[i] = (cum[i - 1] ?? 0) + Math.hypot(dx, dy)
    }
    motifs.push({
      fold,
      phase,
      pts,
      ink,
      cum,
      total: cum[n - 1] ?? 0,
      width: w,
      colors,
    })
  }
}

function fillAnnulus(
  r1: number,
  r2: number,
  fold: number,
  sp: number,
  colors: number[],
  phase = 0,
): void {
  const p = new PathBuilder()
  const half = Math.PI / fold
  let flip = false
  for (let r = r1 + sp * 0.5; r <= r2 - sp * 0.3; r += sp) {
    if (flip) p.arc(r, half, -half)
    else p.arc(r, -half, half)
    flip = !flip
  }
  p.finish(fold, phase, sp * 1.45, colors)
}

function ringLine(
  r: number,
  fold: number,
  w: number,
  colors: number[],
  phase = 0,
): void {
  const p = new PathBuilder()
  const half = Math.PI / fold
  p.arc(r, -half, half, false)
  p.finish(fold, phase, w, colors)
}

function petalWidth(l: number, hw: number): number {
  return hw * Math.sin(Math.PI * Math.pow(Math.min(1, Math.max(0, l)), 0.72))
}

function petal(
  r0: number,
  r1: number,
  hw: number,
  fold: number,
  sp: number,
  fill: number[],
  edge: number[],
  phase = 0,
): void {
  const fillPath = new PathBuilder()
  const loops = Math.max(1, Math.ceil(hw / sp))
  for (let k = loops; k >= 1; k -= 1) {
    const s = k / loops
    const x0 = r0 + (1 - s) * (r1 - r0) * 0.22
    const x1 = r1 - (1 - s) * (r1 - r0) * 0.3
    const steps = 18
    for (let i = 0; i <= steps; i += 1) {
      const l = i / steps
      const x = x0 + (x1 - x0) * l
      const y = petalWidth(l, hw * s)
      if (i === 0 && k === loops) fillPath.move(x, y)
      else fillPath.line(x, y)
    }
    for (let i = steps; i >= 0; i -= 1) {
      const l = i / steps
      fillPath.line(x0 + (x1 - x0) * l, -petalWidth(l, hw * s))
    }
  }
  fillPath.finish(fold, phase, sp * 1.5, fill)

  const edgePath = new PathBuilder()
  const steps = 26
  for (let i = 0; i <= steps; i += 1) {
    const l = i / steps
    const x = r0 + (r1 - r0) * l
    if (i === 0) edgePath.move(x, petalWidth(l, hw))
    else edgePath.line(x, petalWidth(l, hw))
  }
  for (let i = steps; i >= 0; i -= 1) {
    const l = i / steps
    edgePath.line(r0 + (r1 - r0) * l, -petalWidth(l, hw))
  }
  edgePath.finish(fold, phase, sp * 0.7, edge)
}

function dotRing(
  r: number,
  perWedge: number,
  dotR: number,
  fold: number,
  sp: number,
  colors: number[],
  phase = 0,
): void {
  const p = new PathBuilder()
  const wedge = TWO_PI / fold
  for (let d = 0; d < perWedge; d += 1) {
    const a = -wedge / 2 + (wedge * (d + 0.5)) / perWedge
    const x = r * Math.cos(a)
    const y = r * Math.sin(a)
    p.move(x, y)
    const turns = Math.max(1, dotR / (sp * 0.6))
    const steps = Math.ceil(turns * 10)
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps
      const ang = t * turns * TWO_PI
      p.line(x + Math.cos(ang) * dotR * t, y + Math.sin(ang) * dotR * t)
    }
  }
  p.finish(fold, phase, sp * 1.1, colors)
}

function spiralDisk(rMax: number, sp: number, colors: number[]): void {
  const p = new PathBuilder()
  const turns = Math.max(1, rMax / sp)
  const steps = Math.ceil(turns * 28)
  p.move(0, 0)
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps
    p.polar(rMax * t, t * turns * TWO_PI)
  }
  p.finish(1, 0, sp * 1.5, colors)
}

function zigzag(
  r1: number,
  r2: number,
  teeth: number,
  fold: number,
  sp: number,
  colors: number[],
  phase = 0,
): void {
  const p = new PathBuilder()
  const wedge = TWO_PI / fold
  const steps = teeth * 2
  for (let i = 0; i <= steps; i += 1) {
    const a = -wedge / 2 + (wedge * i) / steps
    p.polar(i % 2 === 0 ? r1 : r2, a, i > 0)
  }
  p.finish(fold, phase, sp * 1.3, colors)
}

// Quarter-plan pieces of the square palace, stamped four times.
function squareWall(
  s1: number,
  s2: number,
  sp: number,
  colors: number[],
): void {
  const p = new PathBuilder()
  let flip = false
  for (let s = s1 + sp * 0.5; s <= s2 - sp * 0.3; s += sp) {
    if (flip) {
      p.line(s, s)
      p.line(s, -s)
    } else {
      p.line(s, -s)
      p.line(s, s)
    }
    flip = !flip
  }
  p.finish(4, 0, sp * 1.45, colors)
}

function courtyard(c: number, s: number, sp: number, colors: number[]): void {
  const p = new PathBuilder()
  let flip = false
  let a = -Math.PI / 4
  while (a <= Math.PI / 4) {
    const outer = s / Math.cos(a)
    if (flip) {
      p.polar(outer, a)
      p.polar(c, a)
    } else {
      p.polar(c, a)
      p.polar(outer, a)
    }
    flip = !flip
    a += sp / outer
  }
  p.finish(4, 0, sp * 1.5, colors)
}

function offeringGround(
  s: number,
  rOut: number,
  sp: number,
  colors: number[],
): void {
  const p = new PathBuilder()
  const limit = Math.acos(Math.min(1, s / rOut))
  let flip = false
  for (let a = -limit; a <= limit; a += sp / rOut) {
    const inner = s / Math.cos(a)
    if (flip) {
      p.polar(rOut, a)
      p.polar(inner, a)
    } else {
      p.polar(inner, a)
      p.polar(rOut, a)
    }
    flip = !flip
  }
  p.finish(4, 0, sp * 1.5, colors)
}

function gateBlock(
  x0: number,
  x1: number,
  hw: number,
  sp: number,
  colors: number[],
): void {
  const p = new PathBuilder()
  let flip = false
  for (let x = x0 + sp * 0.5; x <= x1 - sp * 0.3; x += sp) {
    if (flip) {
      p.line(x, hw)
      p.line(x, -hw)
    } else {
      p.line(x, -hw)
      p.line(x, hw)
    }
    flip = !flip
  }
  p.finish(4, 0, sp * 1.45, colors)
}

function planMandala(): void {
  motifs.length = 0
  blooms.length = 0
  offerings.length = 0
  resurfaced = false
  chalkRings.length = 0
  const sp = 0.0125
  const fold = pick([8, 12, 16])
  chalkFold = fold
  const q = Math.floor(random() * 4)
  const quarter = [BLUE, RED, YELLOW, GREEN].map(
    (_, i, all) => all[(i + q) % 4] ?? BLUE,
  )
  const heart = pick([RED, BLUE, YELLOW])
  const lotus = pick([PINK, WHITE, ORANGE])
  const petalFill = pick([[GREEN], [TURQUOISE], [ORANGE, YELLOW], [RED, PINK]])
  const petalBack = pick([YELLOW, BLUE, WHITE])
  const flame = pick([
    [RED, ORANGE, YELLOW],
    [RED, YELLOW, WHITE],
  ])
  const wallColors = [pick([WHITE, YELLOW]), pick([BLUE, RED]), BLACK]

  // Heart and lotus.
  spiralDisk(0.045, sp, [heart])
  spiralDisk(0.016, sp, [WHITE])
  petal(0.05, 0.16, 0.042, 8, sp, [lotus], [WHITE], Math.PI / 8)
  ringLine(0.17, fold, sp * 0.9, [WHITE])
  // Petal band, back layer offset by half a wedge, then front layer.
  const petalHw = Math.min(0.075, ((0.24 * Math.PI) / fold) * 0.9)
  petal(
    0.18,
    0.27,
    petalHw * 0.8,
    fold,
    sp,
    [petalBack],
    [BLACK],
    Math.PI / fold,
  )
  petal(0.18, 0.3, petalHw, fold, sp, petalFill, [WHITE])
  dotRing(0.315, 2, 0.008, fold, sp, [YELLOW])
  // Palace.
  const court = 0.33
  const wall0 = 0.345
  const wall1 = 0.43
  chalkSquare = wall1
  courtyard(court, wall0, sp, quarter)
  const stripe = (wall1 - wall0) / 3
  for (let i = 0; i < 3; i += 1) {
    squareWall(wall0 + stripe * i, wall0 + stripe * (i + 1), sp, [
      wallColors[i] ?? WHITE,
    ])
  }
  offeringGround(wall1, 0.645, sp, [pick([PINK, TURQUOISE, WHITE])])
  gateBlock(wall0, wall1 + 0.075, 0.085, sp, quarter)
  gateBlock(wall0 + 0.02, wall1 + 0.055, 0.035, sp, [BLACK])
  // Fire ring.
  fillAnnulus(0.655, 0.745, fold, sp, [flame[0] ?? RED])
  zigzag(0.665, 0.735, 3, fold, sp, [flame[1] ?? ORANGE])
  zigzag(0.68, 0.72, 3, fold, sp, [flame[2] ?? YELLOW], Math.PI / fold / 3)
  // Vajra ring.
  fillAnnulus(0.755, 0.825, fold, sp, [BLUE])
  dotRing(0.79, 3, 0.012, fold, sp, [WHITE])
  // Five-colour outer bands.
  const bands = [WHITE, YELLOW, RED, GREEN, BLUE]
  const offset = Math.floor(random() * bands.length)
  for (let i = 0; i < 4; i += 1) {
    const r1 = 0.835 + i * 0.0415
    fillAnnulus(r1, r1 + 0.0415, fold, sp, [
      bands[(i + offset) % bands.length] ?? WHITE,
    ])
  }
  chalkRings.push(0.17, 0.3, court, 0.645, 0.745, 0.825, 1)

  let total = 0
  for (const m of motifs) total += m.total
  speed = total / BUILD_SECONDS
  motifIndex = 0
  motifDist = 0
  grainCarry = 0
  prepareCopies()
}

function prepareCopies(): void {
  const m = motifs[motifIndex]
  copyCos = []
  copySin = []
  if (!m) return
  for (let k = 0; k < m.fold; k += 1) {
    const a = m.phase + (k * TWO_PI) / m.fold
    copyCos.push(Math.cos(a))
    copySin.push(Math.sin(a))
  }
}

// ---------------------------------------------------------------- sand ---

function stampGrain(x: number, y: number, color: number): void {
  const px = x * boardR
  const py = y * boardR
  if (batchCount >= MAX_BATCH) flushBatch()
  batchX[batchCount] = px
  batchY[batchCount] = py
  batchBin[batchCount] = color * SHADES + Math.floor(random() * SHADES)
  batchCount += 1

  grainsSeen += 1
  let slot = -1
  if (storeCount < MAX_STORE) {
    slot = storeCount
    storeCount += 1
  } else {
    const j = Math.floor(random() * grainsSeen)
    if (j < MAX_STORE) slot = j
  }
  if (slot >= 0) {
    storeX[slot] = px
    storeY[slot] = py
    storeColor[slot] = color
  }
}

function flushBatch(): void {
  if (!sandContext || batchCount === 0) {
    batchCount = 0
    return
  }
  const half = sandSide / 2
  const g = grainPx
  for (let bin = 0; bin < SAND.length * SHADES; bin += 1) {
    let any = false
    for (let i = 0; i < batchCount; i += 1) {
      if (batchBin[i] !== bin) continue
      if (!any) {
        sandContext.beginPath()
        any = true
      }
      sandContext.rect(
        (batchX[i] ?? 0) + half - g / 2,
        (batchY[i] ?? 0) + half - g / 2,
        g,
        g,
      )
    }
    if (any) {
      sandContext.fillStyle = shadeStyles[bin] ?? '#fff'
      sandContext.fill()
    }
  }
  batchCount = 0
}

function pourAlong(m: Motif, from: number, to: number): void {
  const nPerUnit = (COVERAGE * m.width * boardR * boardR) / (grainPx * grainPx)
  let seg = 1
  const n = m.ink.length
  while (seg < n && (m.cum[seg] ?? 0) <= from) seg += 1
  while (seg < n) {
    const s0 = m.cum[seg - 1] ?? 0
    const s1 = m.cum[seg] ?? 0
    if (s0 >= to) break
    const a = Math.max(from, s0)
    const b = Math.min(to, s1)
    if ((m.ink[seg] ?? 0) === 1 && b > a && s1 > s0) {
      const x0 = m.pts[seg * 2 - 2] ?? 0
      const y0 = m.pts[seg * 2 - 1] ?? 0
      const x1 = m.pts[seg * 2] ?? 0
      const y1 = m.pts[seg * 2 + 1] ?? 0
      const len = s1 - s0
      const tx = (x1 - x0) / len
      const ty = (y1 - y0) / len
      grainCarry += (b - a) * nPerUnit
      while (grainCarry >= 1) {
        grainCarry -= 1
        const along = a + random() * (b - a) - s0
        const off = (random() - 0.5) * m.width
        const lx = x0 + tx * along - ty * off
        const ly = y0 + ty * along + tx * off
        for (let k = 0; k < m.fold; k += 1) {
          const c = copyCos[k] ?? 1
          const s = copySin[k] ?? 0
          stampGrain(
            lx * c - ly * s,
            lx * s + ly * c,
            m.colors[k % m.colors.length] ?? WHITE,
          )
        }
      }
    }
    if (s1 >= to) break
    seg += 1
  }
}

function advanceBuild(dt: number): boolean {
  let budget = speed * dt
  while (budget > 0) {
    const m = motifs[motifIndex]
    if (!m) return true
    const left = m.total - motifDist
    const take = Math.min(left, budget)
    pourAlong(m, motifDist, motifDist + take)
    motifDist += take
    budget -= take
    if (motifDist >= m.total - 1e-6) {
      motifIndex += 1
      motifDist = 0
      prepareCopies()
    }
  }
  return motifIndex >= motifs.length
}

function motifTip(m: Motif, d: number): { x: number; y: number } {
  let seg = 1
  const n = m.ink.length
  while (seg < n - 1 && (m.cum[seg] ?? 0) < d) seg += 1
  const s0 = m.cum[seg - 1] ?? 0
  const s1 = m.cum[seg] ?? 0
  const t = s1 > s0 ? Math.min(1, Math.max(0, (d - s0) / (s1 - s0))) : 0
  const x0 = m.pts[seg * 2 - 2] ?? 0
  const y0 = m.pts[seg * 2 - 1] ?? 0
  return {
    x: x0 + ((m.pts[seg * 2] ?? 0) - x0) * t,
    y: y0 + ((m.pts[seg * 2 + 1] ?? 0) - y0) * t,
  }
}

function stepBlooms(dt: number): void {
  for (let i = blooms.length - 1; i >= 0; i -= 1) {
    const b = blooms[i]
    if (!b) continue
    const prev = Math.min(1, b.t / 1.1)
    b.t += dt
    const now = Math.min(1, b.t / 1.1)
    const dotR = BLOOM_R * Math.sqrt(now)
    const area = Math.PI * dotR * dotR - Math.PI * (BLOOM_R * BLOOM_R) * prev
    const count = Math.max(
      0,
      Math.round((COVERAGE * area * boardR * boardR) / (grainPx * grainPx)),
    )
    for (let g = 0; g < count; g += 1) {
      const rr = dotR * Math.sqrt(random())
      const aa = random() * TWO_PI
      const lx = b.r * Math.cos(b.a) + rr * Math.cos(aa)
      const ly = b.r * Math.sin(b.a) + rr * Math.sin(aa)
      for (let k = 0; k < b.fold; k += 1) {
        const rot = (k * TWO_PI) / b.fold
        const c = Math.cos(rot)
        const s = Math.sin(rot)
        stampGrain(lx * c - ly * s, lx * s + ly * c, b.color)
      }
    }
    if (b.t >= 1.1) blooms.splice(i, 1)
  }
}

function prepareSweep(): void {
  sweepStart = random() * TWO_PI
  for (let i = 0; i < storeCount; i += 1) {
    const x = storeX[i] ?? 0
    const y = storeY[i] ?? 0
    storeR[i] = Math.hypot(x, y)
    let a = Math.atan2(y, x) - sweepStart
    a = ((a % TWO_PI) + TWO_PI) % TWO_PI
    storeA[i] = a
    storeEnd[i] = boardR * 0.11 * Math.sqrt(random())
    storeSwirl[i] = 0.5 + random() * 0.9
  }
}

// ---------------------------------------------------------------- draw ---

function drawTable(): void {
  if (!context) return
  const bg = context.createRadialGradient(
    cx,
    cy,
    boardR * 0.4,
    cx,
    cy,
    Math.max(width, height) * 0.8,
  )
  bg.addColorStop(0, '#3a2a22')
  bg.addColorStop(1, '#140e10')
  context.fillStyle = bg
  context.fillRect(0, 0, width, height)

  context.save()
  context.shadowColor = 'rgba(0,0,0,0.55)'
  context.shadowBlur = 30 * unit()
  const board = context.createRadialGradient(
    cx - boardR * 0.3,
    cy - boardR * 0.35,
    boardR * 0.1,
    cx,
    cy,
    boardR * 1.1,
  )
  board.addColorStop(0, '#4a5266')
  board.addColorStop(1, '#2b3040')
  context.fillStyle = board
  context.beginPath()
  context.arc(cx, cy, boardR * 1.06, 0, TWO_PI)
  context.fill()
  context.restore()
  context.strokeStyle = 'rgba(200,170,110,0.35)'
  context.lineWidth = 2 * unit()
  context.beginPath()
  context.arc(cx, cy, boardR * 1.06, 0, TWO_PI)
  context.stroke()
}

function drawChalk(progress: number): void {
  if (!context || progress <= 0) return
  const p = Math.min(1, progress)
  context.save()
  context.strokeStyle = 'rgba(236,232,220,0.2)'
  context.lineWidth = Math.max(0.6, unit())
  context.beginPath()
  for (const r of chalkRings) {
    context.moveTo(cx + r * boardR, cy)
    context.arc(cx, cy, r * boardR, 0, TWO_PI * p)
  }
  for (let k = 0; k < chalkFold; k += 1) {
    const a = (k * TWO_PI) / chalkFold
    context.moveTo(cx, cy)
    context.lineTo(cx + Math.cos(a) * boardR * p, cy + Math.sin(a) * boardR * p)
  }
  const s = chalkSquare * boardR * p
  context.rect(cx - s, cy - s, s * 2, s * 2)
  context.stroke()
  context.restore()
}

function drawSand(clipFrom: number | null): void {
  if (!context || !sandCanvas) return
  const x = cx - sandSide / 2
  const y = cy - sandSide / 2
  if (clipFrom === null) {
    context.drawImage(sandCanvas, x, y, sandSide, sandSide)
    return
  }
  if (clipFrom >= TWO_PI) return
  context.save()
  context.beginPath()
  context.moveTo(cx, cy)
  context.arc(cx, cy, sandSide, sweepStart + clipFrom, sweepStart + TWO_PI)
  context.closePath()
  context.clip()
  context.drawImage(sandCanvas, x, y, sandSide, sandSide)
  context.restore()
}

function drawFunnels(): void {
  if (!context || phase !== 'build') return
  const m = motifs[motifIndex]
  if (!m) return
  const tip = motifTip(m, motifDist)
  const len = boardR * 0.2
  const u = unit()
  context.save()
  context.lineCap = 'round'
  for (let k = 0; k < m.fold; k += 1) {
    const c = copyCos[k] ?? 1
    const s = copySin[k] ?? 0
    const tx = cx + (tip.x * c - tip.y * s) * boardR
    const ty = cy + (tip.x * s + tip.y * c) * boardR
    let out = Math.atan2(ty - cy, tx - cx)
    if (Math.hypot(tx - cx, ty - cy) < boardR * 0.02)
      out = (k * TWO_PI) / m.fold
    const a = out + 0.42
    const ex = tx + Math.cos(a) * len
    const ey = ty + Math.sin(a) * len
    // Shadow, then the brass cone, widening toward the hopper end.
    context.strokeStyle = 'rgba(0,0,0,0.28)'
    context.lineWidth = 4 * u
    context.beginPath()
    context.moveTo(tx + 5 * u, ty + 6 * u)
    context.lineTo(ex + 9 * u, ey + 12 * u)
    context.stroke()
    const grad = context.createLinearGradient(tx, ty, ex, ey)
    grad.addColorStop(0, '#f3d27a')
    grad.addColorStop(0.6, '#b88a34')
    grad.addColorStop(1, '#7a5520')
    context.fillStyle = grad
    const nx = -Math.sin(a)
    const ny = Math.cos(a)
    const w0 = 0.8 * u
    const w1 = 4.2 * u
    context.beginPath()
    context.moveTo(tx + nx * w0, ty + ny * w0)
    context.lineTo(ex + nx * w1, ey + ny * w1)
    context.lineTo(ex - nx * w1, ey - ny * w1)
    context.lineTo(tx - nx * w0, ty - ny * w0)
    context.closePath()
    context.fill()
    context.strokeStyle = 'rgba(255,236,170,0.6)'
    context.lineWidth = 0.8 * u
    for (let r = 1; r <= 4; r += 1) {
      const f = r / 5
      const rx = tx + (ex - tx) * f
      const ry = ty + (ey - ty) * f
      const rw = w0 + (w1 - w0) * f
      context.beginPath()
      context.moveTo(rx + nx * rw, ry + ny * rw)
      context.lineTo(rx - nx * rw, ry - ny * rw)
      context.stroke()
    }
    const colorIndex = m.colors[k % m.colors.length] ?? WHITE
    context.fillStyle = shadeStyles[colorIndex * SHADES + 2] ?? '#fff'
    for (let g = 0; g < 3; g += 1) {
      const j = (clock * 9 + g * 0.33) % 1
      context.fillRect(
        tx - Math.cos(a) * j * 3 * u - u,
        ty - Math.sin(a) * j * 3 * u - u,
        1.6 * u,
        1.6 * u,
      )
    }
  }
  context.restore()
}

function drawShimmer(): void {
  if (!context || phase !== 'complete') return
  const t = phaseT / COMPLETE_SECONDS
  const a = Math.sin(Math.PI * Math.min(1, t)) * 0.22
  const ang = sweepStart + t * TWO_PI * 0.6
  const gx = cx + Math.cos(ang) * boardR * 0.45
  const gy = cy + Math.sin(ang) * boardR * 0.45
  const glow = context.createRadialGradient(gx, gy, 0, gx, gy, boardR * 0.9)
  glow.addColorStop(0, `rgba(255,236,190,${a})`)
  glow.addColorStop(1, 'rgba(255,236,190,0)')
  context.save()
  context.globalCompositeOperation = 'lighter'
  context.fillStyle = glow
  context.beginPath()
  context.arc(cx, cy, boardR, 0, TWO_PI)
  context.fill()
  context.restore()
}

function grainState(i: number, e: number): { r: number; a: number } {
  const r0 = storeR[i] ?? 0
  const rEnd = storeEnd[i] ?? 0
  const r = rEnd + (r0 - rEnd) * Math.exp(-e / (1.2 + r0 / boardR))
  const a = (storeA[i] ?? 0) + (storeSwirl[i] ?? 1) * (1 - Math.exp(-e / 1.6))
  return { r, a }
}

function drawParticles(): void {
  if (!context) return
  if (phase !== 'sweep' && phase !== 'gather' && phase !== 'pour') return
  const swept =
    phase === 'sweep' ? (phaseT / SWEEP_SECONDS) * TWO_PI : TWO_PI + 1
  const sinceSweep =
    phase === 'sweep'
      ? phaseT
      : phase === 'gather'
        ? SWEEP_SECONDS + phaseT
        : SWEEP_SECONDS + GATHER_SECONDS + phaseT
  const pour = phase === 'pour' ? phaseT / POUR_SECONDS : 0
  const g = grainPx * 1.5
  const rate = TWO_PI / SWEEP_SECONDS
  const bins = SAND.length * MIX_LEVELS
  const paths: (Path2D | null)[] = new Array<Path2D | null>(bins).fill(null)
  for (let i = 0; i < storeCount; i += 1) {
    const a0 = storeA[i] ?? 0
    if (a0 > swept) continue
    const e = sinceSweep - a0 / rate
    const st = grainState(i, e)
    let r = st.r
    if (pour > 0) {
      if ((i * 0.6180339) % 1 < pour * 0.6) continue
      r *= 1 - pour * 0.85
    }
    const ang = sweepStart + st.a
    const x = cx + Math.cos(ang) * r
    const y = cy + Math.sin(ang) * r
    const mix = Math.min(MIX_LEVELS - 1, Math.floor(e / 1.3))
    const bin = (storeColor[i] ?? 0) * MIX_LEVELS + mix
    let path = paths[bin]
    if (!path) {
      path = new Path2D()
      paths[bin] = path
    }
    path.rect(x - g / 2, y - g / 2, g, g)
  }
  for (let b = 0; b < bins; b += 1) {
    const path = paths[b]
    if (!path) continue
    context.fillStyle = mixStyles[b] ?? '#b09070'
    context.fill(path)
  }

  // The gathered heap: a soft mound of mixed sand at the centre.
  const heap =
    phase === 'sweep'
      ? Math.min(1, phaseT / SWEEP_SECONDS)
      : phase === 'gather'
        ? 1
        : 1 - pour
  if (heap > 0) {
    const hr = boardR * 0.13 * Math.sqrt(heap)
    const mound = context.createRadialGradient(
      cx - hr * 0.3,
      cy - hr * 0.3,
      hr * 0.1,
      cx,
      cy,
      hr,
    )
    mound.addColorStop(0, `rgba(214,190,150,${0.85 * heap})`)
    mound.addColorStop(0.7, `rgba(160,132,98,${0.6 * heap})`)
    mound.addColorStop(1, 'rgba(120,96,70,0)')
    context.fillStyle = mound
    context.beginPath()
    context.arc(cx, cy, hr, 0, TWO_PI)
    context.fill()
  }

  if (phase === 'sweep') {
    const ang = sweepStart + swept
    const u = unit()
    const ex = cx + Math.cos(ang) * boardR * 1.08
    const ey = cy + Math.sin(ang) * boardR * 1.08
    context.save()
    context.lineCap = 'round'
    context.strokeStyle = 'rgba(0,0,0,0.3)'
    context.lineWidth = 9 * u
    context.beginPath()
    context.moveTo(cx + 6 * u, cy + 8 * u)
    context.lineTo(ex + 6 * u, ey + 8 * u)
    context.stroke()
    context.strokeStyle = '#5a3a1e'
    context.lineWidth = 7 * u
    context.beginPath()
    context.moveTo(
      cx + Math.cos(ang) * boardR * 0.04,
      cy + Math.sin(ang) * boardR * 0.04,
    )
    context.lineTo(ex, ey)
    context.stroke()
    context.strokeStyle = 'rgba(236,206,150,0.55)'
    context.lineWidth = 1.2 * u
    context.stroke()
    const hx = ex + Math.cos(ang) * boardR * 0.12
    const hy = ey + Math.sin(ang) * boardR * 0.12
    context.strokeStyle = '#8a5a2a'
    context.lineWidth = 5 * u
    context.beginPath()
    context.moveTo(ex, ey)
    context.lineTo(hx, hy)
    context.stroke()
    context.restore()
  }
}

function drawLamp(): void {
  if (!context || lampLife <= 0 || lampX < 0) return
  const r = boardR * 0.55
  const glow = context.createRadialGradient(lampX, lampY, 0, lampX, lampY, r)
  glow.addColorStop(0, `rgba(255,196,110,${0.2 * lampLife})`)
  glow.addColorStop(1, 'rgba(255,196,110,0)')
  context.save()
  context.globalCompositeOperation = 'lighter'
  context.fillStyle = glow
  context.fillRect(lampX - r, lampY - r, r * 2, r * 2)
  context.restore()
}

function drawFrame(): void {
  if (!context) return
  flushBatch()
  drawTable()
  drawChalk(phase === 'chalk' ? phaseT / CHALK_SECONDS : 1)
  if (phase === 'sweep') drawSand((phaseT / SWEEP_SECONDS) * TWO_PI)
  else if (phase !== 'gather' && phase !== 'pour') drawSand(null)
  drawShimmer()
  drawParticles()
  drawFunnels()
  drawLamp()
}

// ---------------------------------------------------------------- cycle --

function clearSand(): void {
  if (!sandCanvas || !sandContext) return
  sandContext.setTransform(1, 0, 0, 1, 0, 0)
  sandContext.clearRect(0, 0, sandCanvas.width, sandCanvas.height)
  sandContext.setTransform(ratio, 0, 0, ratio, 0, 0)
  storeCount = 0
  grainsSeen = 0
  batchCount = 0
}

function layoutBoard(): void {
  cx = width / 2
  cy = height / 2
  boardR = Math.max(40, Math.min(width, height) * 0.44)
  grainPx = Math.max(1.1, 1.6 * unit())
  sandSide = Math.ceil(boardR * 2.04)
  if (!sandCanvas) sandCanvas = document.createElement('canvas')
  sandCanvas.width = Math.round(sandSide * ratio)
  sandCanvas.height = Math.round(sandSide * ratio)
  sandContext = sandCanvas.getContext('2d')
  sandContext?.setTransform(ratio, 0, 0, ratio, 0, 0)
}

function beginCycle(): void {
  layoutBoard()
  clearSand()
  planMandala()
  phase = 'chalk'
  phaseT = 0
  pendingClick = null
}

function setPhase(next: Phase): void {
  phase = next
  phaseT = 0
  if (next === 'sweep') prepareSweep()
}

function handleClick(x: number, y: number): void {
  const dx = x - cx
  const dy = y - cy
  const r = Math.hypot(dx, dy) / boardR
  if (phase === 'complete') {
    setPhase('sweep')
    return
  }
  if ((phase !== 'build' && phase !== 'chalk') || r > 1.02) return
  if (offerings.length >= MAX_BLOOMS) return
  const bloom: Bloom = {
    r: Math.min(0.98, r),
    a: Math.atan2(dy, dx),
    t: 0,
    color: pick([WHITE, YELLOW, TURQUOISE, PINK]),
    fold: chalkFold,
  }
  offerings.push(bloom)
  blooms.push({ ...bloom })
}

function step(dt: number): void {
  clock += dt
  phaseT += dt
  lampLife = Math.max(0, lampLife - dt * 0.5)
  stepBlooms(dt)
  if (phase === 'chalk') {
    if (phaseT >= CHALK_SECONDS) setPhase('build')
  } else if (phase === 'build') {
    if (advanceBuild(dt)) {
      // Blessings scattered ahead of the build front were buried by later
      // motifs; sprinkle every one again on top of the finished mandala.
      if (!resurfaced) {
        resurfaced = true
        for (const o of offerings) blooms.push({ ...o, t: 0 })
      }
      if (blooms.length === 0) setPhase('complete')
    }
  } else if (phase === 'complete') {
    if (phaseT >= COMPLETE_SECONDS) setPhase('sweep')
  } else if (phase === 'sweep') {
    if (phaseT >= SWEEP_SECONDS) setPhase('gather')
  } else if (phase === 'gather') {
    if (phaseT >= GATHER_SECONDS) setPhase('pour')
  } else if (phase === 'pour') {
    if (phaseT >= POUR_SECONDS) beginCycle()
  }
}

function renderFrame(timestamp: number): void {
  if (!context) return
  const dt = lastFrameTs ? Math.min(0.05, (timestamp - lastFrameTs) / 1000) : 0
  lastFrameTs = timestamp
  if (pendingClick) {
    handleClick(pendingClick.x, pendingClick.y)
    pendingClick = null
  }
  step(dt)
  drawFrame()
  animationFrameId = window.requestAnimationFrame(renderFrame)
}

function drawStill(): void {
  seed = 108
  beginCycle()
  while (!advanceBuild(1)) {
    /* pour the whole mandala at once */
  }
  phase = 'complete'
  phaseT = COMPLETE_SECONDS * 0.3
  lampLife = 0
  drawFrame()
}

// ---------------------------------------------------------------- input --

function canvasPoint(event: PointerEvent): { x: number; y: number } | null {
  const canvas = canvasRef.value
  if (!canvas) return null
  const rect = canvas.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null
  return { x, y }
}

function handlePointerMove(event: PointerEvent): void {
  if (reducedMotion) return
  const point = canvasPoint(event)
  if (!point) return
  lampX = point.x
  lampY = point.y
  lampLife = 1
}

function handlePointerDown(event: PointerEvent): void {
  if (reducedMotion) return
  const point = canvasPoint(event)
  if (!point) return
  const now = performance.now()
  if (now - lastClickTs < CLICK_COOLDOWN_MS) return
  lastClickTs = now
  pendingClick = point
}

function resizeCanvas(): boolean {
  const canvas = canvasRef.value
  if (!canvas || !context) return false
  const rect = canvas.getBoundingClientRect()
  const oldW = width
  const oldH = height
  width = Math.max(1, rect.width)
  height = Math.max(1, rect.height)
  ratio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  const changed = Math.abs(Math.min(oldW, oldH) - Math.min(width, height)) > 40
  cx = width / 2
  cy = height / 2
  return changed
}

function handleMotionChange(event: MediaQueryListEvent): void {
  reducedMotion = event.matches
  if (reducedMotion) {
    if (animationFrameId !== null) window.cancelAnimationFrame(animationFrameId)
    animationFrameId = null
    drawStill()
  } else if (animationFrameId === null) {
    lastFrameTs = 0
    seed = Math.floor(Math.random() * 1e9)
    beginCycle()
    animationFrameId = window.requestAnimationFrame(renderFrame)
  }
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas) return
  context = canvas.getContext('2d')
  if (!context) return

  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion = motionQuery.matches
  motionQuery.addEventListener('change', handleMotionChange)

  resizeObserver = new ResizeObserver(() => {
    const changed = resizeCanvas()
    if (reducedMotion) drawStill()
    else if (changed) beginCycle()
  })
  resizeObserver.observe(canvas)
  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  window.addEventListener('pointerdown', handlePointerDown, { passive: true })
  resizeCanvas()
  if (reducedMotion) {
    drawStill()
  } else {
    seed = Math.floor(Math.random() * 1e9)
    beginCycle()
    animationFrameId = window.requestAnimationFrame(renderFrame)
  }
})

onBeforeUnmount(() => {
  if (animationFrameId !== null) window.cancelAnimationFrame(animationFrameId)
  animationFrameId = null
  resizeObserver?.disconnect()
  motionQuery?.removeEventListener('change', handleMotionChange)
  window.removeEventListener('pointermove', handlePointerMove)
  window.removeEventListener('pointerdown', handlePointerDown)
  context = null
  sandContext = null
  sandCanvas = null
  motifs.length = 0
  blooms.length = 0
  storeCount = 0
  batchCount = 0
})
</script>

<style scoped>
.sand-mandala {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
