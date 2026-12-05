<template>
  <canvas ref="canvasRef" class="coral-spawning-moon" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A fringing reef a few nights after the spring full moon, seen from inside
// the water. Moonlight wobbles down through the surface in slow ribbons and
// the colonies wait: brain corals, staghorn thickets and wide table corals.
// Each spawning night the polyps "set" first, a pale bead swelling in every
// mouth, then one colony lets go and the cue spreads outward through the reef
// so the whole slope releases within a few seconds of its neighbours. The
// egg-and-sperm bundles are buoyant: they rise in wobbling columns, drift with
// the current, and gather at the surface into a pink slick that slowly
// spreads and thins. Small fish dart in to pick bundles out of the column and
// plankton sparkles where anything moves. The pointer is a gentle current
// that bends the rising columns; a click on a colony makes it release now
// (and nudges its neighbours), a click in open water stirs a sparkle swirl.

type CoralKind = 'brain' | 'branch' | 'table'

interface Point {
  x: number
  y: number
}

interface Colony {
  kind: CoralKind
  x: number
  baseY: number
  size: number
  body: string
  rim: string
  polyps: Point[]
  spawnAt: number
  burstUntil: number
  carry: number
}

interface Bundle {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  phase: number
  color: string
  age: number
}

interface SlickBead {
  x: number
  y: number
  r: number
  age: number
  life: number
  color: string
}

interface Fish {
  x: number
  y: number
  dir: number
  speed: number
  phase: number
  turnAt: number
  dart: number
  hue: string
}

interface Spark {
  x: number
  y: number
  age: number
  life: number
}

const TWO_PI = Math.PI * 2
const CYCLE = 54
const SETTING_LEAD = 7
const SPAWN_SPAN = 8
const CUE_SPEED = 260
const MAX_BUNDLES = 900
const MAX_SLICK = 520
const MAX_SPARKS = 260
const POINTER_MEMORY_MS = 2600
const BUNDLE_COLORS = ['#ff9fb4', '#ffb39a', '#ffd2b8', '#ff8fa8', '#ffc6cf']
const CORAL_SCHEMES: [string, string][] = [
  ['#5a5872', '#8f8aa8'],
  ['#4d6158', '#86a092'],
  ['#6a5566', '#a38aa0'],
  ['#5c5a48', '#9a9576'],
  ['#4a5670', '#7f93b4'],
]
const FISH_HUES = ['#c9d6e8', '#e8d39a', '#9fc4d8', '#d8b0c4']

let context: CanvasRenderingContext2D | null = null
let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null
let animationFrameId: number | null = null
let backgroundCanvas: HTMLCanvasElement | null = null
let reefCanvas: HTMLCanvasElement | null = null
let lastFrameTs = 0
let clock = 0
let width = 1
let height = 1
let scale = 1
let reducedMotion = false
let seedState = 1
let surfaceY = 1
let moonX = 1
let cycleIndex = -1
let pointerX = -1
let pointerY = -1
let lastPointerMoveTs = 0
let currentX = 0

const colonies: Colony[] = []
const bundles: Bundle[] = []
const slick: SlickBead[] = []
const fishes: Fish[] = []
const sparks: Spark[] = []

function random(): number {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296
  return seedState / 4294967296
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

function pick<T>(list: readonly T[], fallback: T): T {
  return list[Math.floor(random() * list.length)] ?? fallback
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w))
  canvas.height = Math.max(1, Math.round(h))
  return canvas
}

function canvasPoint(event: PointerEvent): Point | null {
  const canvas = canvasRef.value
  if (!canvas) return null
  const rect = canvas.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null
  return { x, y }
}

function pointerActive(): boolean {
  return (
    pointerX >= 0 && performance.now() - lastPointerMoveTs < POINTER_MEMORY_MS
  )
}

function surfaceAt(x: number, seconds: number): number {
  return (
    surfaceY +
    Math.sin(x * 0.012 + seconds * 0.9) * 3 * scale +
    Math.sin(x * 0.031 - seconds * 1.4) * 1.6 * scale
  )
}

function seabedAt(x: number): number {
  return (
    height * 0.86 +
    Math.sin(x * 0.006 + 1.3) * height * 0.025 +
    Math.sin(x * 0.017 + 0.4) * height * 0.012
  )
}

// ---------- reef ----------

function addColony(kind: CoralKind, x: number, size: number): void {
  const [body, rim] = pick(CORAL_SCHEMES, ['#5a5872', '#8f8aa8'])
  colonies.push({
    kind,
    x,
    baseY: seabedAt(x) + 4 * scale,
    size,
    body,
    rim,
    polyps: [],
    spawnAt: 0,
    burstUntil: -1,
    carry: 0,
  })
}

function layoutReef(): void {
  colonies.length = 0
  const count = clamp(Math.round(width / (150 * scale)), 4, 11)
  const kinds: CoralKind[] = ['brain', 'branch', 'table']
  for (let i = 0; i < count; i += 1) {
    const x = (width * (i + 0.5 + (random() - 0.5) * 0.5)) / count
    const kind = kinds[(i + Math.floor(random() * 2)) % 3] ?? 'brain'
    const size = (kind === 'table' ? 70 : 50) * scale * (0.8 + random() * 0.5)
    addColony(kind, x, size)
  }
}

function drawBrain(ctx: CanvasRenderingContext2D, colony: Colony): void {
  const { x, baseY, size } = colony
  const h = size * 0.72
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x - size, baseY)
  ctx.bezierCurveTo(
    x - size,
    baseY - h * 1.2,
    x + size,
    baseY - h * 1.2,
    x + size,
    baseY,
  )
  ctx.closePath()
  const fill = ctx.createLinearGradient(x, baseY - h, x, baseY)
  fill.addColorStop(0, colony.rim)
  fill.addColorStop(1, colony.body)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.clip()
  // Meandering valleys of a brain coral.
  ctx.strokeStyle = 'rgba(20, 24, 44, 0.35)'
  ctx.lineWidth = 1.6 * scale
  for (let row = 0; row < 6; row += 1) {
    const y = baseY - h * (0.08 + row * 0.16)
    const phase = random() * TWO_PI
    ctx.beginPath()
    for (let px = x - size; px <= x + size; px += 3) {
      const py = y + Math.sin(px * 0.11 + phase) * 4 * scale
      if (px === x - size) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.stroke()
  }
  ctx.restore()
  const polypCount = Math.round(size / (5 * scale))
  for (let i = 0; i < polypCount; i += 1) {
    const t = (i + 0.5) / polypCount
    const px = x - size * 0.9 + size * 1.8 * t
    const top = baseY - h * 0.9 * Math.sin(Math.PI * t)
    colony.polyps.push({ x: px, y: top + random() * h * 0.25 })
  }
}

function drawBranch(
  ctx: CanvasRenderingContext2D,
  colony: Colony,
  x: number,
  y: number,
  angle: number,
  length: number,
  thickness: number,
  depth: number,
): void {
  const ex = x + Math.cos(angle) * length
  const ey = y + Math.sin(angle) * length
  ctx.strokeStyle = depth > 2 ? colony.body : colony.rim
  ctx.lineWidth = thickness
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(ex, ey)
  ctx.stroke()
  if (depth <= 0) {
    colony.polyps.push({ x: ex, y: ey })
    return
  }
  const forks = depth > 2 ? 2 : random() < 0.5 ? 2 : 1
  for (let i = 0; i < forks; i += 1) {
    const spread = (i === 0 ? -1 : 1) * (0.25 + random() * 0.35)
    drawBranch(
      ctx,
      colony,
      ex,
      ey,
      angle + (forks === 1 ? (random() - 0.5) * 0.4 : spread),
      length * (0.68 + random() * 0.18),
      thickness * 0.72,
      depth - 1,
    )
  }
  if (depth < 3) colony.polyps.push({ x: ex, y: ey })
}

function drawTable(ctx: CanvasRenderingContext2D, colony: Colony): void {
  const { x, baseY, size } = colony
  const stalk = size * 0.55
  const topY = baseY - stalk
  ctx.fillStyle = colony.body
  ctx.beginPath()
  ctx.moveTo(x - size * 0.12, baseY)
  ctx.lineTo(x - size * 0.06, topY)
  ctx.lineTo(x + size * 0.06, topY)
  ctx.lineTo(x + size * 0.12, baseY)
  ctx.closePath()
  ctx.fill()
  const plate = ctx.createLinearGradient(x, topY - 10 * scale, x, topY + 8)
  plate.addColorStop(0, colony.rim)
  plate.addColorStop(1, colony.body)
  ctx.fillStyle = plate
  ctx.beginPath()
  ctx.ellipse(x, topY, size * 1.05, size * 0.14, 0, 0, TWO_PI)
  ctx.fill()
  ctx.strokeStyle = 'rgba(20, 24, 44, 0.3)'
  ctx.lineWidth = 1 * scale
  for (let r = 0.35; r < 1; r += 0.22) {
    ctx.beginPath()
    ctx.ellipse(x, topY, size * 1.05 * r, size * 0.14 * r, 0, Math.PI, TWO_PI)
    ctx.stroke()
  }
  const polypCount = Math.round(size / (4 * scale))
  for (let i = 0; i < polypCount; i += 1) {
    const a = Math.PI + Math.PI * random()
    const r = 0.2 + random() * 0.8
    colony.polyps.push({
      x: x + Math.cos(a) * size * 1.05 * r,
      y: topY + Math.sin(a) * size * 0.14 * r,
    })
  }
}

function buildBackground(): void {
  backgroundCanvas = makeCanvas(width, height)
  const ctx = backgroundCanvas.getContext('2d')
  if (!ctx) return
  const water = ctx.createLinearGradient(0, 0, 0, height)
  water.addColorStop(0, '#16345a')
  water.addColorStop(0.35, '#0d2445')
  water.addColorStop(1, '#040b1c')
  ctx.fillStyle = water
  ctx.fillRect(0, 0, width, height)
  // Snell's window: the moon's glow concentrated beneath it.
  const glow = ctx.createRadialGradient(
    moonX,
    surfaceY,
    4,
    moonX,
    surfaceY,
    Math.max(width, height) * 0.55,
  )
  glow.addColorStop(0, 'rgba(190, 215, 255, 0.32)')
  glow.addColorStop(0.3, 'rgba(120, 160, 220, 0.12)')
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)
  // Sand slope with faint ripples.
  ctx.beginPath()
  ctx.moveTo(0, height)
  for (let x = 0; x <= width + 4; x += 4) ctx.lineTo(x, seabedAt(x))
  ctx.lineTo(width, height)
  ctx.closePath()
  const sand = ctx.createLinearGradient(0, height * 0.8, 0, height)
  sand.addColorStop(0, '#3b4560')
  sand.addColorStop(1, '#151a2b')
  ctx.fillStyle = sand
  ctx.fill()
  ctx.strokeStyle = 'rgba(160, 180, 220, 0.08)'
  ctx.lineWidth = 1
  for (let i = 0; i < 18; i += 1) {
    const y = height * 0.9 + random() * height * 0.1
    const x = random() * width
    ctx.beginPath()
    ctx.ellipse(x, y, (30 + random() * 50) * scale, 2 * scale, 0, 0, Math.PI)
    ctx.stroke()
  }
  // Distant reef silhouettes.
  ctx.fillStyle = 'rgba(8, 16, 36, 0.55)'
  for (let i = 0; i < 9; i += 1) {
    const x = random() * width
    const w = (40 + random() * 90) * scale
    const y = seabedAt(x) - height * 0.04
    ctx.beginPath()
    ctx.ellipse(x, y, w, w * 0.35, 0, Math.PI, TWO_PI)
    ctx.fill()
  }
}

function buildReef(): void {
  reefCanvas = makeCanvas(width, height)
  const ctx = reefCanvas.getContext('2d')
  if (!ctx) return
  for (const colony of colonies) {
    colony.polyps.length = 0
    if (colony.kind === 'brain') drawBrain(ctx, colony)
    else if (colony.kind === 'table') drawTable(ctx, colony)
    else {
      const trunks = 3 + Math.floor(random() * 2)
      for (let i = 0; i < trunks; i += 1) {
        const angle = -Math.PI / 2 + (i / (trunks - 1) - 0.5) * 1.1
        drawBranch(
          ctx,
          colony,
          colony.x + (i - (trunks - 1) / 2) * 6 * scale,
          colony.baseY,
          angle,
          colony.size * 0.42,
          7 * scale,
          3,
        )
      }
    }
  }
}

// ---------- spawning schedule ----------

function scheduleCycle(index: number): void {
  cycleIndex = index
  const origin = colonies[Math.floor(random() * colonies.length)]
  const originX = origin?.x ?? width / 2
  const start = index * CYCLE + 14
  for (const colony of colonies) {
    const delay = Math.abs(colony.x - originX) / (CUE_SPEED * scale)
    colony.spawnAt = start + delay + random() * 1.2
  }
}

function settingAmount(colony: Colony, seconds: number): number {
  if (seconds < colony.burstUntil) return 1
  const lead = colony.spawnAt - seconds
  if (lead > SETTING_LEAD) return 0
  if (lead > 0) return 1 - lead / SETTING_LEAD
  return clamp(1 - -lead / SPAWN_SPAN, 0, 1)
}

function releaseRate(colony: Colony, seconds: number): number {
  if (seconds < colony.burstUntil) return 1
  const since = seconds - colony.spawnAt
  if (since < 0 || since > SPAWN_SPAN) return 0
  // A quick surge then a long taper as the last polyps empty.
  return Math.min(1, since * 1.6) * (1 - since / SPAWN_SPAN) ** 0.6
}

function releaseFrom(colony: Colony): void {
  const polyp = colony.polyps[Math.floor(random() * colony.polyps.length)]
  if (!polyp || bundles.length >= MAX_BUNDLES) return
  bundles.push({
    x: polyp.x,
    y: polyp.y,
    vx: (random() - 0.5) * 6 * scale,
    vy: -(8 + random() * 10) * scale,
    r: (1.4 + random() * 1.6) * scale,
    phase: random() * TWO_PI,
    color: pick(BUNDLE_COLORS, '#ff9fb4'),
    age: 0,
  })
}

// ---------- simulation ----------

function addSpark(x: number, y: number): void {
  if (sparks.length >= MAX_SPARKS) return
  sparks.push({ x, y, age: 0, life: 0.6 + random() * 0.9 })
}

function stepColonies(dt: number): void {
  const index = Math.floor(clock / CYCLE)
  if (index !== cycleIndex) scheduleCycle(index)
  for (const colony of colonies) {
    const rate = releaseRate(colony, clock)
    if (rate <= 0) continue
    colony.carry += rate * colony.polyps.length * 0.9 * dt
    while (colony.carry >= 1) {
      colony.carry -= 1
      releaseFrom(colony)
    }
  }
}

function stepBundles(dt: number): void {
  const target = pointerActive()
    ? clamp((pointerX / width - 0.5) * 2, -1, 1)
    : 0
  currentX += (target * 22 * scale - currentX) * Math.min(1, dt * 0.8)
  const drift = 5 * scale + currentX
  for (let i = bundles.length - 1; i >= 0; i -= 1) {
    const b = bundles[i]
    if (!b) continue
    b.age += dt
    b.phase += dt * 3
    // Buoyant: the bundles accelerate gently to a terminal rise speed.
    b.vy += (-(22 + b.r * 4) * scale - b.vy) * Math.min(1, dt * 0.7)
    b.vx += (drift - b.vx) * Math.min(1, dt * 0.5)
    if (pointerActive()) {
      const dx = b.x - pointerX
      const dy = b.y - pointerY
      const d2 = dx * dx + dy * dy
      const reach = 90 * scale
      if (d2 < reach * reach) {
        const push = (1 - Math.sqrt(d2) / reach) * 40 * scale * dt
        b.vx += Math.sign(dx || 1) * push
      }
    }
    b.x += (b.vx + Math.sin(b.phase) * 4 * scale) * dt
    b.y += b.vy * dt
    if (b.y <= surfaceAt(b.x, clock) + 2) {
      if (slick.length < MAX_SLICK) {
        slick.push({
          x: b.x,
          y: surfaceAt(b.x, clock) + random() * 4 * scale,
          r: b.r,
          age: 0,
          life: 26 + random() * 14,
          color: b.color,
        })
      }
      bundles.splice(i, 1)
    } else if (b.x < -20 || b.x > width + 20) {
      bundles.splice(i, 1)
    }
  }
}

function stepSlick(dt: number): void {
  for (let i = slick.length - 1; i >= 0; i -= 1) {
    const s = slick[i]
    if (!s) continue
    s.age += dt
    s.x += (4 * scale + currentX * 0.4) * dt
    s.r += dt * 0.08 * scale
    if (s.age > s.life || s.x > width + 30) slick.splice(i, 1)
  }
}

function stepFish(dt: number): void {
  for (const fish of fishes) {
    fish.phase += dt * (fish.dart > 0 ? 14 : 6)
    fish.turnAt -= dt
    fish.dart = Math.max(0, fish.dart - dt)
    let speed = fish.speed * (fish.dart > 0 ? 3 : 1)
    // Chase the nearest rising bundle in front of the fish.
    let best: Bundle | null = null
    let bestD = 120 * scale
    for (const b of bundles) {
      const dx = (b.x - fish.x) * fish.dir
      if (dx < 0) continue
      const d = Math.hypot(b.x - fish.x, b.y - fish.y)
      if (d < bestD) {
        bestD = d
        best = b
      }
    }
    if (best) {
      fish.dart = Math.max(fish.dart, 0.25)
      fish.y += clamp(best.y - fish.y, -1, 1) * 30 * scale * dt
      speed *= 1.6
      if (bestD < 6 * scale) {
        const index = bundles.indexOf(best)
        if (index >= 0) bundles.splice(index, 1)
        addSpark(fish.x, fish.y)
      }
    } else {
      fish.y += Math.sin(fish.phase * 0.2) * 6 * scale * dt
    }
    fish.x += fish.dir * speed * dt
    fish.y = clamp(fish.y, surfaceY + 30 * scale, height * 0.8)
    if (fish.turnAt <= 0 || fish.x < -40 || fish.x > width + 40) {
      if (fish.x < -40) fish.dir = 1
      else if (fish.x > width + 40) fish.dir = -1
      else fish.dir *= -1
      fish.turnAt = 6 + random() * 10
    }
    if (random() < dt * 0.6) addSpark(fish.x - fish.dir * 8 * scale, fish.y)
  }
}

function stepSparks(dt: number): void {
  for (let i = sparks.length - 1; i >= 0; i -= 1) {
    const s = sparks[i]
    if (!s) continue
    s.age += dt
    s.y -= 3 * scale * dt
    if (s.age > s.life) sparks.splice(i, 1)
  }
  if (pointerActive() && random() < dt * 8) {
    addSpark(
      pointerX + (random() - 0.5) * 30 * scale,
      pointerY + (random() - 0.5) * 30 * scale,
    )
  }
}

function simulate(dt: number): void {
  clock += dt
  stepColonies(dt)
  stepBundles(dt)
  stepSlick(dt)
  stepFish(dt)
  stepSparks(dt)
}

// ---------- drawing ----------

function drawMoonRays(seconds: number): void {
  if (!context) return
  const ctx = context
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 7; i += 1) {
    const sway = Math.sin(seconds * 0.25 + i * 1.7) * 0.06
    const angle = Math.PI / 2 + (i - 3) * 0.13 + sway
    const len = height * 0.95
    const spread = 0.025 + 0.015 * Math.sin(seconds * 0.4 + i)
    const alpha = 0.035 + 0.025 * Math.sin(seconds * 0.5 + i * 2.1) ** 2
    const grad = ctx.createLinearGradient(
      moonX,
      surfaceY,
      moonX,
      surfaceY + len,
    )
    grad.addColorStop(0, `rgba(190, 215, 255, ${alpha})`)
    grad.addColorStop(1, 'rgba(190, 215, 255, 0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.moveTo(moonX, surfaceY)
    ctx.lineTo(
      moonX + Math.cos(angle - spread) * len,
      surfaceY + Math.sin(angle - spread) * len,
    )
    ctx.lineTo(
      moonX + Math.cos(angle + spread) * len,
      surfaceY + Math.sin(angle + spread) * len,
    )
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

function drawSurface(seconds: number): void {
  if (!context) return
  const ctx = context
  // The underside of the surface, a silvered mirror with the moon broken
  // into shivering pieces directly overhead.
  ctx.fillStyle = 'rgba(20, 44, 80, 0.85)'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  for (let x = 0; x <= width + 6; x += 6) ctx.lineTo(x, surfaceAt(x, seconds))
  ctx.lineTo(width, 0)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(180, 205, 245, 0.45)'
  ctx.lineWidth = 1.4 * scale
  ctx.beginPath()
  for (let x = 0; x <= width + 6; x += 6) {
    const y = surfaceAt(x, seconds)
    if (x === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 16; i += 1) {
    const offset = (i - 7.5) * 9 * scale
    const jitter = Math.sin(seconds * 2.3 + i * 4.1) * 5 * scale
    const x = moonX + offset + jitter
    const y = surfaceAt(x, seconds) - 3 * scale
    const w = (10 - Math.abs(i - 7.5)) * 1.6 * scale
    const a = 0.25 + 0.2 * Math.sin(seconds * 3 + i) ** 2
    ctx.fillStyle = `rgba(235, 242, 255, ${a})`
    ctx.beginPath()
    ctx.ellipse(x, y, Math.max(2, w), 2.2 * scale, 0, 0, TWO_PI)
    ctx.fill()
  }
  ctx.restore()
}

function drawSlick(): void {
  if (!context) return
  const ctx = context
  for (const s of slick) {
    const fade = Math.min(1, s.age * 2) * (1 - s.age / s.life)
    ctx.globalAlpha = clamp(fade * 0.8, 0, 1)
    ctx.fillStyle = s.color
    ctx.beginPath()
    ctx.ellipse(s.x, s.y, s.r * 2.2, s.r * 0.9, 0, 0, TWO_PI)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawPolyps(seconds: number): void {
  if (!context) return
  const ctx = context
  for (const colony of colonies) {
    const set = settingAmount(colony, seconds)
    if (set <= 0.02) continue
    for (let i = 0; i < colony.polyps.length; i += 1) {
      const p = colony.polyps[i]
      if (!p) continue
      const pulse = 0.8 + 0.2 * Math.sin(seconds * 2 + i)
      const r = (0.6 + set * 1.8) * scale * pulse
      ctx.fillStyle = `rgba(255, 190, 200, ${0.25 + set * 0.6})`
      ctx.beginPath()
      ctx.arc(p.x, p.y, r, 0, TWO_PI)
      ctx.fill()
    }
  }
}

function drawBundles(): void {
  if (!context) return
  const ctx = context
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const b of bundles) {
    ctx.fillStyle = 'rgba(255, 150, 170, 0.08)'
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.r * 3, 0, TWO_PI)
    ctx.fill()
  }
  ctx.restore()
  for (const b of bundles) {
    ctx.fillStyle = b.color
    ctx.beginPath()
    ctx.arc(b.x, b.y, b.r, 0, TWO_PI)
    ctx.fill()
  }
}

function drawFish(fish: Fish): void {
  if (!context) return
  const ctx = context
  const len = 14 * scale
  const tail = Math.sin(fish.phase) * 0.45
  ctx.save()
  ctx.translate(fish.x, fish.y)
  ctx.scale(fish.dir, 1)
  ctx.fillStyle = fish.hue
  ctx.globalAlpha = 0.85
  ctx.beginPath()
  ctx.ellipse(0, 0, len * 0.6, len * 0.24, 0, 0, TWO_PI)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-len * 0.5, 0)
  ctx.lineTo(-len * 0.95, -len * 0.25 + tail * len * 0.3)
  ctx.lineTo(-len * 0.95, len * 0.25 + tail * len * 0.3)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#0b1222'
  ctx.beginPath()
  ctx.arc(len * 0.35, -len * 0.05, 1.2 * scale, 0, TWO_PI)
  ctx.fill()
  ctx.restore()
}

function drawSparks(): void {
  if (!context) return
  const ctx = context
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  for (const s of sparks) {
    const t = s.age / s.life
    const a = Math.sin(Math.PI * t) * 0.9
    ctx.fillStyle = `rgba(120, 230, 255, ${a})`
    ctx.beginPath()
    ctx.arc(s.x, s.y, 1.4 * scale, 0, TWO_PI)
    ctx.fill()
  }
  ctx.restore()
}

function drawScene(seconds: number): void {
  if (!context) return
  context.clearRect(0, 0, width, height)
  if (backgroundCanvas) context.drawImage(backgroundCanvas, 0, 0, width, height)
  drawMoonRays(seconds)
  for (const fish of fishes) if (fish.y > height * 0.55) drawFish(fish)
  if (reefCanvas) context.drawImage(reefCanvas, 0, 0, width, height)
  drawPolyps(seconds)
  drawBundles()
  for (const fish of fishes) if (fish.y <= height * 0.55) drawFish(fish)
  drawSparks()
  drawSurface(seconds)
  drawSlick()
}

// ---------- interaction ----------

function handlePointerMove(event: PointerEvent): void {
  if (reducedMotion) return
  const point = canvasPoint(event)
  if (!point) {
    pointerX = -1
    pointerY = -1
    return
  }
  if (Math.hypot(point.x - pointerX, point.y - pointerY) > 1.5) {
    lastPointerMoveTs = performance.now()
  }
  pointerX = point.x
  pointerY = point.y
}

function handlePointerDown(event: PointerEvent): void {
  if (reducedMotion) return
  const point = canvasPoint(event)
  if (!point) return
  let hit: Colony | null = null
  for (const colony of colonies) {
    const top = colony.baseY - colony.size * 1.2
    if (Math.abs(point.x - colony.x) > colony.size * 1.05) continue
    if (point.y < top || point.y > colony.baseY + 10 * scale) continue
    hit = colony
    break
  }
  if (hit) {
    hit.burstUntil = clock + 4
    // The chemical cue travels: close neighbours follow a moment later.
    for (const colony of colonies) {
      if (colony === hit) continue
      const d = Math.abs(colony.x - hit.x)
      if (d < 260 * scale && clock >= colony.burstUntil) {
        colony.burstUntil = clock + 4 + d / (CUE_SPEED * scale)
      }
    }
    return
  }
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * TWO_PI
    const r = (8 + random() * 26) * scale
    addSpark(point.x + Math.cos(a) * r, point.y + Math.sin(a) * r)
  }
  for (const b of bundles) {
    const dx = b.x - point.x
    const dy = b.y - point.y
    const d = Math.hypot(dx, dy)
    if (d < 80 * scale && d > 0) {
      b.vx += (-dy / d) * 30 * scale
      b.vy += (dx / d) * 30 * scale
    }
  }
}

// ---------- lifecycle ----------

function warmUp(seconds: number): void {
  const step = 1 / 20
  for (let t = 0; t < seconds; t += step) simulate(step)
}

function resetScene(): void {
  seedState = 20261205
  clock = 0
  cycleIndex = -1
  currentX = 0
  bundles.length = 0
  slick.length = 0
  sparks.length = 0
  fishes.length = 0
  for (const colony of colonies) {
    colony.burstUntil = -1
    colony.carry = 0
  }
  const fishCount = clamp(Math.round(width / (220 * scale)), 3, 8)
  for (let i = 0; i < fishCount; i += 1) {
    fishes.push({
      x: random() * width,
      y: height * (0.25 + random() * 0.5),
      dir: random() < 0.5 ? -1 : 1,
      speed: (16 + random() * 16) * scale,
      phase: random() * 10,
      turnAt: 5 + random() * 10,
      dart: 0,
      hue: pick(FISH_HUES, '#c9d6e8'),
    })
  }
  // Open just before the reef lets go; the reduced-motion still frame shows
  // the columns of bundles mid-rise with the first slick forming above.
  warmUp(reducedMotion ? 25 : 11)
}

function resizeCanvas(): void {
  const canvas = canvasRef.value
  if (!canvas || !context) return
  const rect = canvas.getBoundingClientRect()
  width = Math.max(1, rect.width)
  height = Math.max(1, rect.height)
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
  scale = Math.max(0.6, Math.min(1.4, Math.min(width, height) / 800))
  surfaceY = height * 0.09
  moonX = width * 0.62
  seedState = 5122026
  layoutReef()
  buildBackground()
  buildReef()
  resetScene()
}

function renderFrame(timestamp: number): void {
  if (!context) return
  const dt = lastFrameTs ? Math.min(0.05, (timestamp - lastFrameTs) / 1000) : 0
  lastFrameTs = timestamp
  simulate(dt)
  drawScene(clock)
  animationFrameId = window.requestAnimationFrame(renderFrame)
}

function handleMotionChange(event: MediaQueryListEvent): void {
  reducedMotion = event.matches
  pointerX = -1
  pointerY = -1
  if (reducedMotion) {
    if (animationFrameId !== null) window.cancelAnimationFrame(animationFrameId)
    animationFrameId = null
    resetScene()
    drawScene(clock)
  } else if (animationFrameId === null) {
    resetScene()
    lastFrameTs = 0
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
    resizeCanvas()
    if (reducedMotion) drawScene(clock)
  })
  resizeObserver.observe(canvas)
  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  window.addEventListener('pointerdown', handlePointerDown, { passive: true })
  resizeCanvas()
  if (reducedMotion) drawScene(clock)
  else animationFrameId = window.requestAnimationFrame(renderFrame)
})

onBeforeUnmount(() => {
  if (animationFrameId !== null) window.cancelAnimationFrame(animationFrameId)
  animationFrameId = null
  resizeObserver?.disconnect()
  motionQuery?.removeEventListener('change', handleMotionChange)
  window.removeEventListener('pointermove', handlePointerMove)
  window.removeEventListener('pointerdown', handlePointerDown)
  context = null
  backgroundCanvas = null
  reefCanvas = null
  colonies.length = 0
  bundles.length = 0
  slick.length = 0
  fishes.length = 0
  sparks.length = 0
})
</script>

<style scoped>
.coral-spawning-moon {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
