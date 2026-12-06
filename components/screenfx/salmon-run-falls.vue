<template>
  <canvas ref="canvasRef" class="salmon-run-falls" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// An autumn river at golden hour, stepping down two rock ledges into a long
// lower pool. Sockeye in spawning colours (crimson bodies, olive heads) push
// upstream against the current, stage in the churn below each fall and then
// leap: every jump is a real ballistic arc, so a weak one bonks the lip and
// drops back with a splash while a strong one clears it and swims on. Each
// failed try leaves the fish a little more determined. A brown bear stands at
// the lip of the upper fall and now and then lunges to snatch a jumper out of
// the air. Spray boils up where the sheets land, catches the low sun as a
// faint rainbow, and glints and foam ride the current downstream. The pointer
// spooks swimming fish; a click near a fall sends everyone staged there up at
// once, a click in open water releases a few more fish, a click on the bear
// makes it swipe, and a click in the sky drives the whole run to surge.

type FishState = 'swim' | 'hold' | 'leap' | 'caught'

interface Pool {
  x0: number
  x1: number
  surface: number
  bed: number
  current: number
}

interface Fall {
  x: number
  top: number
  bottom: number
  out: number
  landingX: number
}

interface Salmon {
  x: number
  y: number
  vx: number
  vy: number
  pool: number
  state: FishState
  len: number
  phase: number
  holdUntil: number
  stageX: number
  depth: number
  speed: number
  attempts: number
  doomed: boolean
  angle: number
  body: string
  head: string
}

interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  age: number
  life: number
  heavy: boolean
}

interface Bear {
  x: number
  baseY: number
  lunge: number
  swipeUntil: number
  holding: Salmon | null
  holdUntil: number
}

const TWO_PI = Math.PI * 2
const GRAVITY = 900
const MAX_DROPS = 520
const MAX_EXTRA_FISH = 8
const POINTER_MEMORY_MS = 2200
const BODY_COLORS = ['#c8362c', '#b52d2a', '#d1473a', '#a8302b']
const HEAD_COLORS = ['#3f5a36', '#4a6238', '#36502f']
const RAINBOW = [
  '#ff6b6b',
  '#ffb36b',
  '#ffe57a',
  '#7ee08a',
  '#6fb7ff',
  '#a58bff',
]

let context: CanvasRenderingContext2D | null = null
let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null
let animationFrameId: number | null = null
let backgroundCanvas: HTMLCanvasElement | null = null
let rockCanvas: HTMLCanvasElement | null = null
let lastFrameTs = 0
let clock = 0
let width = 1
let height = 1
let scale = 1
let reducedMotion = false
let seedState = 1
let baseFishCount = 10
let pointerX = -1
let pointerY = -1
let lastPointerMoveTs = 0
let sunX = 1
let sunY = 1

const pools: Pool[] = []
const falls: Fall[] = []
const salmon: Salmon[] = []
const drops: Drop[] = []
const bear: Bear = {
  x: 0,
  baseY: 0,
  lunge: 0,
  swipeUntil: -1,
  holding: null,
  holdUntil: 0,
}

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

function canvasPoint(event: PointerEvent): { x: number; y: number } | null {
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

function surfaceAt(pool: Pool, x: number, seconds: number): number {
  return (
    pool.surface +
    Math.sin(x * 0.03 + seconds * 2.1) * 1.4 * scale +
    Math.sin(x * 0.071 - seconds * 3.3) * 0.8 * scale
  )
}

function faceJitter(index: number, y: number): number {
  return (
    Math.sin(y * 0.09 + index * 3.1) * 3 * scale +
    Math.sin(y * 0.031 + index) * 4 * scale
  )
}

function mouthPoint(): { x: number; y: number } {
  return {
    x: bear.x - (24 + bear.lunge * 30) * scale,
    y: bear.baseY - (54 - bear.lunge * 20) * scale,
  }
}

// ---------- layout ----------

function layoutRiver(): void {
  pools.length = 0
  falls.length = 0
  const fall1X = width * 0.4
  const fall2X = width * 0.72
  const y0 = height * 0.8
  const y1 = height * 0.62
  const y2 = height * 0.45
  pools.push(
    { x0: -20, x1: fall1X + 8, surface: y0, bed: height + 4, current: 34 },
    {
      x0: fall1X,
      x1: fall2X + 8,
      surface: y1,
      bed: y1 + height * 0.1,
      current: 42,
    },
    {
      x0: fall2X,
      x1: width + 20,
      surface: y2,
      bed: y2 + height * 0.09,
      current: 36,
    },
  )
  for (let i = 0; i < 2; i += 1) {
    const upper = pools[i + 1]
    const lower = pools[i]
    if (!upper || !lower) continue
    const out = (22 + (lower.surface - upper.surface) / (14 * scale)) * scale
    falls.push({
      x: upper.x0,
      top: upper.surface,
      bottom: lower.surface,
      out,
      landingX: upper.x0 - out * 0.75,
    })
  }
  for (const pool of pools) pool.current *= scale
  bear.x = fall2X + 34 * scale
  bear.baseY = y2 + 14 * scale
  sunX = width * 0.17
  sunY = height * 0.33
}

function buildBackground(): void {
  backgroundCanvas = makeCanvas(width, height)
  const ctx = backgroundCanvas.getContext('2d')
  if (!ctx) return
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.6)
  sky.addColorStop(0, '#26355f')
  sky.addColorStop(0.45, '#8a5a78')
  sky.addColorStop(0.8, '#e0896a')
  sky.addColorStop(1, '#f4b877')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
  const sun = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, height * 0.5)
  sun.addColorStop(0, 'rgba(255, 236, 190, 0.95)')
  sun.addColorStop(0.06, 'rgba(255, 214, 150, 0.7)')
  sun.addColorStop(0.3, 'rgba(255, 170, 110, 0.18)')
  sun.addColorStop(1, 'rgba(255, 150, 100, 0)')
  ctx.fillStyle = sun
  ctx.fillRect(0, 0, width, height)
  // Two ranges of mountains, hazier with distance.
  const ranges: [string, number, number][] = [
    ['rgba(96, 84, 120, 0.75)', height * 0.34, 0.004],
    ['rgba(62, 58, 88, 0.9)', height * 0.41, 0.007],
  ]
  for (const [color, base, freq] of ranges) {
    const phase = random() * 10
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(0, height)
    for (let x = 0; x <= width + 6; x += 6) {
      const y =
        base -
        Math.abs(Math.sin(x * freq + phase)) * height * 0.09 -
        Math.sin(x * freq * 3.3 + phase * 2) * height * 0.015
      ctx.lineTo(x, y)
    }
    ctx.lineTo(width, height)
    ctx.closePath()
    ctx.fill()
  }
  // Conifer forest on the far bank.
  const ridge = height * 0.5
  ctx.fillStyle = '#1c2a2c'
  ctx.fillRect(0, ridge, width, height - ridge)
  for (let x = -10; x < width + 20; x += (7 + random() * 9) * scale) {
    const treeH = (34 + random() * 46) * scale
    const treeW = treeH * 0.32
    const base = ridge + random() * 6 * scale
    ctx.fillStyle = random() < 0.5 ? '#1c2a2c' : '#22302f'
    for (let tier = 0; tier < 4; tier += 1) {
      const ty = base - (treeH * tier) / 4
      const tw = treeW * (1 - tier * 0.2)
      ctx.beginPath()
      ctx.moveTo(x - tw, ty)
      ctx.lineTo(x, ty - treeH * 0.42)
      ctx.lineTo(x + tw, ty)
      ctx.closePath()
      ctx.fill()
    }
  }
  // Sunlit rim along the tree line.
  const rim = ctx.createLinearGradient(0, ridge - 70 * scale, 0, ridge)
  rim.addColorStop(0, 'rgba(255, 180, 120, 0)')
  rim.addColorStop(1, 'rgba(255, 180, 120, 0.12)')
  ctx.fillStyle = rim
  ctx.fillRect(0, ridge - 70 * scale, width * 0.6, 70 * scale)
  // Near bank: an autumn hillside sloping down to the lower pool.
  const lower = pools[0]
  const bankTop = ridge + height * 0.04
  const bankBottom = lower ? lower.surface : height
  const hill = ctx.createLinearGradient(0, bankTop, 0, bankBottom)
  hill.addColorStop(0, '#3a3a26')
  hill.addColorStop(0.5, '#4d4428')
  hill.addColorStop(1, '#5e5238')
  ctx.fillStyle = hill
  ctx.beginPath()
  ctx.moveTo(0, bankBottom)
  for (let x = 0; x <= width + 6; x += 6) {
    ctx.lineTo(x, bankTop + Math.sin(x * 0.006 + 0.8) * height * 0.025)
  }
  ctx.lineTo(width, bankBottom)
  ctx.closePath()
  ctx.fill()
  const warm = ctx.createRadialGradient(
    sunX,
    bankTop,
    4,
    sunX,
    bankTop,
    width * 0.55,
  )
  warm.addColorStop(0, 'rgba(255, 190, 110, 0.28)')
  warm.addColorStop(1, 'rgba(255, 190, 110, 0)')
  ctx.fillStyle = warm
  ctx.fillRect(0, bankTop - height * 0.05, width, bankBottom - bankTop)
  // Deciduous trees in fall colour, sunlit on their western side.
  const leafColors = ['#c4622d', '#d98a2b', '#e0b040', '#a8432a', '#8a8a3a']
  for (let x = -20; x < width + 30; x += (26 + random() * 34) * scale) {
    const base =
      bankTop +
      Math.sin(x * 0.006 + 0.8) * height * 0.025 +
      random() * height * 0.06
    const crown = (16 + random() * 18) * scale
    ctx.strokeStyle = '#2a1f18'
    ctx.lineWidth = 2.5 * scale
    ctx.beginPath()
    ctx.moveTo(x, base)
    ctx.lineTo(x, base - crown * 1.4)
    ctx.stroke()
    const tone = pick(leafColors, '#d98a2b')
    for (let i = 0; i < 7; i += 1) {
      const cx = x + (random() - 0.5) * crown * 1.4
      const cy = base - crown * 1.5 + (random() - 0.5) * crown
      const r = crown * (0.45 + random() * 0.35)
      ctx.fillStyle = tone
      ctx.globalAlpha = 0.85
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, TWO_PI)
      ctx.fill()
      ctx.fillStyle = 'rgba(255, 220, 150, 0.35)'
      ctx.globalAlpha = 1
      ctx.beginPath()
      ctx.arc(cx - r * 0.3, cy - r * 0.2, r * 0.5, 0, TWO_PI)
      ctx.fill()
      ctx.fillStyle = 'rgba(30, 20, 30, 0.25)'
      ctx.beginPath()
      ctx.arc(cx + r * 0.35, cy + r * 0.25, r * 0.45, 0, TWO_PI)
      ctx.fill()
    }
  }
  ctx.globalAlpha = 1
  // Gravel bar and grass tufts at the water's edge.
  for (let i = 0; i < 140; i += 1) {
    const x = random() * width
    const y = bankBottom - random() * height * 0.07
    ctx.fillStyle = pick(
      ['#7a6a52', '#8c7b5e', '#6a5d48', '#9a8a6a'],
      '#7a6a52',
    )
    ctx.beginPath()
    ctx.ellipse(
      x,
      y,
      (2 + random() * 4) * scale,
      (1.2 + random() * 2) * scale,
      0,
      0,
      TWO_PI,
    )
    ctx.fill()
  }
  ctx.strokeStyle = 'rgba(190, 170, 90, 0.6)'
  ctx.lineWidth = 1.2 * scale
  for (let i = 0; i < 120; i += 1) {
    const x = random() * width
    const y = bankBottom - height * 0.07 - random() * height * 0.12
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (random() - 0.5) * 6 * scale, y - (5 + random() * 7) * scale)
    ctx.stroke()
  }
  // Riverbed stones under the lower pool.
  if (lower) {
    const bed = ctx.createLinearGradient(0, lower.surface, 0, height)
    bed.addColorStop(0, '#3a3a34')
    bed.addColorStop(1, '#1d1d1b')
    ctx.fillStyle = bed
    ctx.fillRect(0, lower.surface - 4, width, height - lower.surface + 4)
    for (let i = 0; i < 60; i += 1) {
      const x = random() * width
      const y = lower.surface + 14 * scale + random() * (height - lower.surface)
      const r = (4 + random() * 12) * scale
      ctx.fillStyle = pick(
        ['#5a5246', '#4b4a42', '#6a5d4a', '#3f3d37'],
        '#4b4a42',
      )
      ctx.beginPath()
      ctx.ellipse(x, y, r, r * 0.6, random() * 0.4, 0, TWO_PI)
      ctx.fill()
    }
  }
}

function drawStep(
  ctx: CanvasRenderingContext2D,
  index: number,
  top: number,
): void {
  const fall = falls[index]
  if (!fall) return
  ctx.beginPath()
  ctx.moveTo(width + 10, height + 10)
  ctx.lineTo(fall.x + faceJitter(index, height), height + 10)
  for (let y = height; y >= top - 4 * scale; y -= 4) {
    ctx.lineTo(fall.x + 4 * scale + faceJitter(index, y), y)
  }
  ctx.lineTo(width + 10, top - 4 * scale)
  ctx.closePath()
  const rock = ctx.createLinearGradient(
    fall.x,
    top,
    fall.x + width * 0.2,
    height,
  )
  rock.addColorStop(0, '#5e534a')
  rock.addColorStop(0.5, '#3f3832')
  rock.addColorStop(1, '#25211e')
  ctx.fillStyle = rock
  ctx.fill()
  ctx.save()
  ctx.clip()
  // Strata, cracks and wet moss.
  ctx.strokeStyle = 'rgba(20, 16, 14, 0.4)'
  ctx.lineWidth = 1.3 * scale
  for (let i = 0; i < 9; i += 1) {
    const y = top + random() * (height - top)
    ctx.beginPath()
    ctx.moveTo(fall.x - 10, y)
    for (let x = fall.x; x < width; x += 10) {
      ctx.lineTo(x, y + Math.sin(x * 0.05 + i) * 3 * scale)
    }
    ctx.stroke()
  }
  for (let i = 0; i < 70; i += 1) {
    const y = top + random() * (height - top) * 0.9
    const x = fall.x + random() * 30 * scale
    ctx.fillStyle =
      random() < 0.6 ? 'rgba(78, 110, 58, 0.55)' : 'rgba(110, 140, 70, 0.4)'
    ctx.beginPath()
    ctx.arc(x, y, (1.5 + random() * 3) * scale, 0, TWO_PI)
    ctx.fill()
  }
  ctx.restore()
  // Sunlit lip edge.
  ctx.strokeStyle = 'rgba(255, 196, 140, 0.35)'
  ctx.lineWidth = 2 * scale
  ctx.beginPath()
  ctx.moveTo(fall.x + 4 * scale + faceJitter(index, top), top - 3 * scale)
  ctx.lineTo(
    fall.x + 4 * scale + faceJitter(index, top + 30 * scale),
    top + 30 * scale,
  )
  ctx.stroke()
}

function buildRocks(): void {
  rockCanvas = makeCanvas(width, height)
  const ctx = rockCanvas.getContext('2d')
  if (!ctx) return
  const p1 = pools[1]
  const p2 = pools[2]
  if (p1) drawStep(ctx, 0, p1.surface)
  if (p2) drawStep(ctx, 1, p2.surface)
}

// ---------- fish ----------

function spawnSalmon(x: number, poolIndex: number): Salmon {
  const pool = pools[poolIndex] ?? pools[0]
  const len = (26 + random() * 12) * scale
  const surface = pool ? pool.surface : height * 0.8
  const bed = pool ? pool.bed : height
  const depth =
    8 * scale +
    random() * Math.max(4, Math.min(bed - surface - 18 * scale, 80 * scale))
  const fish: Salmon = {
    x,
    y: surface + depth,
    vx: 0,
    vy: 0,
    pool: poolIndex,
    state: 'swim',
    len,
    phase: random() * TWO_PI,
    holdUntil: 0,
    stageX: 0,
    depth,
    speed: (52 + random() * 34) * scale,
    attempts: 0,
    doomed: false,
    angle: 0,
    body: pick(BODY_COLORS, '#c8362c'),
    head: pick(HEAD_COLORS, '#3f5a36'),
  }
  chooseStage(fish)
  return fish
}

function chooseStage(fish: Salmon): void {
  const fall = falls[fish.pool]
  if (fall) fish.stageX = fall.landingX - (14 + random() * 60) * scale
}

function setDepth(fish: Salmon): void {
  const pool = pools[fish.pool]
  if (!pool) return
  const room = Math.max(
    4,
    Math.min(pool.bed - pool.surface - 18 * scale, 80 * scale),
  )
  fish.depth = 8 * scale + random() * room
}

function leap(fish: Salmon): void {
  const fall = falls[fish.pool]
  const pool = pools[fish.pool]
  if (!fall || !pool) return
  const drop = fall.bottom - fall.top
  const lift = drop + 20 * scale
  let power = 0.8 + random() * 0.34 + fish.attempts * 0.08
  fish.doomed =
    fish.pool === 1 &&
    bear.holding === null &&
    clock > bear.holdUntil &&
    random() < 0.3
  if (fish.doomed) power = Math.max(power, 1.06)
  fish.vy = -Math.sqrt(2 * GRAVITY * scale * lift * power)
  const toApex = -fish.vy / (GRAVITY * scale)
  fish.vx = (fall.x + 20 * scale - fish.x) / toApex
  fish.y = pool.surface
  fish.state = 'leap'
  splash(fish.x, pool.surface, 8, 0.7)
}

function landIn(fish: Salmon, poolIndex: number): void {
  const pool = pools[poolIndex]
  if (!pool) return
  splash(fish.x, pool.surface, 12, 1)
  fish.pool = poolIndex
  fish.state = 'swim'
  fish.vx = 0
  fish.vy = 0
  setDepth(fish)
  fish.y = pool.surface + 6 * scale
  chooseStage(fish)
}

function resetToMouth(fish: Salmon): void {
  const fresh = spawnSalmon(-fish.len - random() * 80 * scale, 0)
  Object.assign(fish, fresh)
}

function stepSalmon(dt: number): void {
  const spooked = pointerActive()
  for (let i = salmon.length - 1; i >= 0; i -= 1) {
    const fish = salmon[i]
    if (!fish) continue
    fish.phase += dt * (fish.state === 'leap' ? 18 : 9)
    const pool = pools[fish.pool]
    if (!pool) continue
    if (fish.state === 'caught') continue
    if (fish.state === 'leap') {
      const prevX = fish.x
      fish.vy += GRAVITY * scale * dt
      fish.x += fish.vx * dt
      fish.y += fish.vy * dt
      fish.angle = Math.atan2(fish.vy, fish.vx)
      const fall = falls[fish.pool]
      if (!fall) continue
      if (fish.doomed && bear.holding === null) {
        const mouth = mouthPoint()
        if (Math.hypot(fish.x - mouth.x, fish.y - mouth.y) < 46 * scale) {
          fish.state = 'caught'
          bear.holding = fish
          bear.holdUntil = clock + 3.6
          splash(fish.x, fish.y, 6, 0.5)
          continue
        }
      }
      if (prevX < fall.x && fish.x >= fall.x && fish.y > fall.top - 4 * scale) {
        // Bonked the lip: knocked back into the falling sheet.
        fish.vx = -Math.abs(fish.vx) * 0.3
        fish.x = fall.x - 1
        splash(fish.x, fish.y, 6, 0.6)
      }
      const upper = pools[fish.pool + 1]
      if (upper && fish.x > fall.x && fish.vy > 0 && fish.y >= upper.surface) {
        fish.attempts = 0
        landIn(fish, fish.pool + 1)
        continue
      }
      if (fish.x <= fall.x && fish.vy > 0 && fish.y >= pool.surface) {
        fish.attempts += 1
        landIn(fish, fish.pool)
        fish.x -= 10 * scale
        continue
      }
      continue
    }
    // Underwater swimming against the current.
    let push = 0
    let lift = 0
    if (spooked) {
      const dx = fish.x - pointerX
      const dy = fish.y - pointerY
      const d = Math.hypot(dx, dy)
      if (d < 90 * scale && d > 0) {
        const f = (1 - d / (90 * scale)) * 220 * scale
        push = (dx / d) * f
        lift = (dy / d) * f
      }
    }
    const fall = falls[fish.pool]
    if (fish.state === 'hold') {
      const target = fish.stageX + Math.sin(fish.phase * 0.3) * 6 * scale
      fish.vx += ((target - fish.x) * 3 - fish.vx * 2) * dt + push * dt
      if (clock >= fish.holdUntil && push === 0) leap(fish)
    } else {
      const want = fish.speed - pool.current
      fish.vx += ((want - fish.vx) * 1.5 + push) * dt
      if (fall && fish.x >= fish.stageX) {
        fish.state = 'hold'
        fish.holdUntil = clock + 0.6 + random() * 3.2
      }
    }
    const targetY =
      pool.surface + fish.depth + Math.sin(fish.phase * 0.25) * 4 * scale
    fish.vy += ((targetY - fish.y) * 2 - fish.vy * 1.6 + lift) * dt
    fish.x += fish.vx * dt
    fish.y += fish.vy * dt
    fish.y = clamp(fish.y, pool.surface + 5 * scale, pool.bed - 5 * scale)
    if (fish.pool > 0) fish.x = Math.max(fish.x, pool.x0 + fish.len)
    fish.angle = Math.atan2(fish.vy * 0.4, Math.max(8, Math.abs(fish.vx))) * 0.6
    if (fish.pool === 2 && fish.x > width + fish.len * 2) {
      if (i >= baseFishCount) salmon.splice(i, 1)
      else resetToMouth(fish)
    }
  }
}

// ---------- bear ----------

function stepBear(dt: number): void {
  let want = 0
  for (const fish of salmon) {
    if (fish.state !== 'leap' || !fish.doomed) continue
    if (Math.hypot(fish.x - bear.x, fish.y - bear.baseY) < 150 * scale) want = 1
  }
  if (clock < bear.swipeUntil) want = 1
  if (bear.holding) want = 0.25
  bear.lunge +=
    (want - bear.lunge) * Math.min(1, dt * (want > bear.lunge ? 10 : 3))
  if (bear.holding && clock >= bear.holdUntil) {
    const fish = bear.holding
    bear.holding = null
    const index = salmon.indexOf(fish)
    if (index >= baseFishCount) salmon.splice(index, 1)
    else resetToMouth(fish)
    bear.holdUntil = clock + 4
  }
}

// ---------- spray ----------

function addDrop(drop: Drop): void {
  if (drops.length >= MAX_DROPS) drops.shift()
  drops.push(drop)
}

function splash(x: number, y: number, count: number, strength: number): void {
  for (let i = 0; i < count; i += 1) {
    const a = -Math.PI / 2 + (random() - 0.5) * 1.6
    const v = (60 + random() * 140) * strength * scale
    addDrop({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      r: (1 + random() * 1.8) * scale,
      age: 0,
      life: 0.5 + random() * 0.5,
      heavy: true,
    })
  }
}

function stepDrops(dt: number): void {
  for (const fall of falls) {
    const rate = ((fall.bottom - fall.top) / (scale * 100)) * 34
    let budget = rate * dt
    while (budget > 0) {
      if (random() < budget) {
        addDrop({
          x: fall.landingX + (random() - 0.5) * 34 * scale,
          y: fall.bottom - 2 * scale,
          vx: (-14 + (random() - 0.5) * 40) * scale,
          vy: -(26 + random() * 60) * scale,
          r: (3 + random() * 5) * scale,
          age: 0,
          life: 1.2 + random() * 1.4,
          heavy: false,
        })
      }
      budget -= 1
    }
  }
  for (let i = drops.length - 1; i >= 0; i -= 1) {
    const drop = drops[i]
    if (!drop) continue
    drop.age += dt
    if (drop.heavy) drop.vy += GRAVITY * 0.7 * scale * dt
    else {
      drop.vy += 12 * scale * dt
      drop.vx *= 1 - dt * 0.6
      drop.r += dt * 4 * scale
    }
    drop.x += drop.vx * dt
    drop.y += drop.vy * dt
    if (drop.age >= drop.life) drops.splice(i, 1)
  }
}

function simulate(dt: number): void {
  clock += dt
  stepSalmon(dt)
  stepBear(dt)
  stepDrops(dt)
}

// ---------- drawing ----------

function drawSalmon(fish: Salmon, underwater: boolean): void {
  if (!context) return
  const ctx = context
  const len = fish.len
  const flip = fish.state === 'leap' ? 1 : fish.vx < -4 * scale ? -1 : 1
  const wag = Math.sin(fish.phase) * (fish.state === 'leap' ? 0.5 : 0.3)
  ctx.save()
  ctx.translate(fish.x, fish.y)
  ctx.rotate(fish.angle)
  ctx.scale(flip, 1)
  ctx.globalAlpha = underwater ? 0.74 : 1
  // Tail.
  ctx.save()
  ctx.translate(-len * 0.42, 0)
  ctx.rotate(wag)
  ctx.fillStyle = fish.head
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(-len * 0.22, -len * 0.14)
  ctx.lineTo(-len * 0.16, 0)
  ctx.lineTo(-len * 0.22, len * 0.14)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
  // Body: humped spawning profile.
  ctx.fillStyle = fish.body
  ctx.beginPath()
  ctx.moveTo(len * 0.5, 0)
  ctx.bezierCurveTo(
    len * 0.3,
    -len * 0.26,
    -len * 0.2,
    -len * 0.22,
    -len * 0.44,
    -len * 0.03,
  )
  ctx.lineTo(-len * 0.44, len * 0.03)
  ctx.bezierCurveTo(-len * 0.2, len * 0.17, len * 0.3, len * 0.17, len * 0.5, 0)
  ctx.closePath()
  ctx.fill()
  // Olive head with a hooked jaw.
  ctx.fillStyle = fish.head
  ctx.beginPath()
  ctx.moveTo(len * 0.52, len * 0.02)
  ctx.bezierCurveTo(
    len * 0.46,
    -len * 0.16,
    len * 0.28,
    -len * 0.2,
    len * 0.22,
    -len * 0.14,
  )
  ctx.lineTo(len * 0.22, len * 0.12)
  ctx.bezierCurveTo(
    len * 0.34,
    len * 0.13,
    len * 0.48,
    len * 0.1,
    len * 0.52,
    len * 0.02,
  )
  ctx.fill()
  if (!underwater) {
    ctx.strokeStyle = 'rgba(255, 220, 170, 0.5)'
    ctx.lineWidth = 1 * scale
    ctx.beginPath()
    ctx.moveTo(len * 0.3, -len * 0.17)
    ctx.quadraticCurveTo(0, -len * 0.25, -len * 0.38, -len * 0.05)
    ctx.stroke()
  }
  ctx.fillStyle = '#f2e3b0'
  ctx.beginPath()
  ctx.arc(len * 0.38, -len * 0.05, Math.max(1, len * 0.035), 0, TWO_PI)
  ctx.fill()
  ctx.restore()
}

function drawBear(): void {
  if (!context) return
  const ctx = context
  const s = scale
  const lunge = bear.lunge
  const bob = Math.sin(clock * 0.9) * 1.5 * s
  const bx = bear.x
  const by = bear.baseY + bob
  ctx.save()
  // Body leaning toward the fall as it lunges.
  ctx.fillStyle = '#3a2a1f'
  ctx.beginPath()
  ctx.ellipse(
    bx + 8 * s,
    by - 18 * s,
    36 * s,
    30 * s,
    -0.25 - lunge * 0.35,
    0,
    TWO_PI,
  )
  ctx.fill()
  ctx.fillStyle = '#4a3526'
  ctx.beginPath()
  ctx.ellipse(bx + 20 * s, by - 40 * s, 18 * s, 14 * s, -0.4, 0, TWO_PI)
  ctx.fill()
  // Forelimb raised for a swipe.
  const swipe =
    clock < bear.swipeUntil ? Math.sin((bear.swipeUntil - clock) * 9) : 0
  ctx.strokeStyle = '#33251b'
  ctx.lineCap = 'round'
  ctx.lineWidth = 11 * s
  ctx.beginPath()
  ctx.moveTo(bx - 6 * s, by - 22 * s)
  ctx.lineTo(bx - (22 + swipe * 10 + lunge * 8) * s, by - (6 + swipe * 22) * s)
  ctx.stroke()
  // Head.
  const head = mouthPoint()
  const hx = head.x + 14 * s
  const hy = head.y - 2 * s + bob
  ctx.fillStyle = '#3f2e22'
  ctx.beginPath()
  ctx.arc(hx + 6 * s, hy - 4 * s, 14 * s, 0, TWO_PI)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(hx + 12 * s, hy - 16 * s, 4.5 * s, 0, TWO_PI)
  ctx.arc(hx, hy - 17 * s, 4.5 * s, 0, TWO_PI)
  ctx.fill()
  ctx.fillStyle = '#6b4c34'
  ctx.beginPath()
  ctx.ellipse(
    hx - 8 * s,
    hy + 1 * s,
    10 * s,
    6 * s,
    0.2 + lunge * 0.3,
    0,
    TWO_PI,
  )
  ctx.fill()
  ctx.fillStyle = '#120c08'
  ctx.beginPath()
  ctx.arc(hx - 16 * s, hy - 1 * s, 2.4 * s, 0, TWO_PI)
  ctx.arc(hx + 1 * s, hy - 8 * s, 1.6 * s, 0, TWO_PI)
  ctx.fill()
  // Sun rim on the western side.
  ctx.strokeStyle = 'rgba(255, 190, 120, 0.45)'
  ctx.lineWidth = 2 * s
  ctx.beginPath()
  ctx.arc(hx + 6 * s, hy - 4 * s, 14 * s, Math.PI * 0.9, Math.PI * 1.5)
  ctx.stroke()
  ctx.restore()
}

function drawPool(pool: Pool, seconds: number, index: number): void {
  if (!context) return
  const ctx = context
  ctx.beginPath()
  ctx.moveTo(pool.x0, pool.bed)
  for (let x = pool.x0; x <= pool.x1; x += 6)
    ctx.lineTo(x, surfaceAt(pool, x, seconds))
  ctx.lineTo(pool.x1, surfaceAt(pool, pool.x1, seconds))
  ctx.lineTo(pool.x1, pool.bed)
  ctx.closePath()
  const water = ctx.createLinearGradient(0, pool.surface, 0, pool.bed)
  water.addColorStop(0, 'rgba(92, 132, 140, 0.72)')
  water.addColorStop(0.3, 'rgba(40, 82, 96, 0.68)')
  water.addColorStop(1, 'rgba(14, 38, 50, 0.82)')
  ctx.fillStyle = water
  ctx.fill()
  // Sky reflection along the surface.
  ctx.strokeStyle = 'rgba(255, 206, 160, 0.45)'
  ctx.lineWidth = 1.4 * scale
  ctx.beginPath()
  for (let x = pool.x0; x <= pool.x1; x += 6) {
    const y = surfaceAt(pool, x, seconds)
    if (x === pool.x0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.stroke()
  // Glints and foam carried downstream by the current.
  const span = pool.x1 - pool.x0
  const count = Math.max(6, Math.round(span / (26 * scale)))
  const fall = falls[index - 1]
  for (let i = 0; i < count; i += 1) {
    const offset = ((i * 97.3) % 1) + i / count
    let x = pool.x1 - ((offset * span + seconds * pool.current) % span)
    if (x < pool.x0) x += span
    const y = surfaceAt(pool, x, seconds) + ((i * 37) % 7) * scale * 1.6
    const flicker = 0.25 + 0.5 * Math.sin(seconds * 3 + i * 1.7) ** 2
    const nearFall = fall
      ? 1 - clamp(Math.abs(x - fall.landingX) / (120 * scale), 0, 1)
      : 0
    const sunNear = 1 - clamp(Math.abs(x - sunX) / (width * 0.5), 0, 1)
    ctx.strokeStyle = `rgba(255, ${Math.round(220 + nearFall * 35)}, ${Math.round(170 + nearFall * 85)}, ${flicker * (0.35 + sunNear * 0.4 + nearFall * 0.4)})`
    ctx.lineWidth = (1 + nearFall) * scale
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (6 + nearFall * 10) * scale, y)
    ctx.stroke()
  }
}

function drawFall(fall: Fall, index: number, seconds: number): void {
  if (!context) return
  const ctx = context
  const drop = fall.bottom - fall.top
  const thick = 9 * scale
  const strand = (k: number, s: number): [number, number] => [
    fall.x + 2 * scale - fall.out * (1 - k * 0.55) * Math.sqrt(s),
    fall.top + k * thick * (1 - s) + drop * s,
  ]
  // Sheet body.
  ctx.beginPath()
  for (let s = 0; s <= 1.001; s += 0.05) {
    const [x, y] = strand(0, s)
    if (s === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  for (let s = 1; s >= -0.001; s -= 0.05) {
    const [x, y] = strand(1, s)
    ctx.lineTo(x + 6 * scale, y)
  }
  ctx.closePath()
  const sheet = ctx.createLinearGradient(0, fall.top, 0, fall.bottom)
  sheet.addColorStop(0, 'rgba(120, 170, 175, 0.85)')
  sheet.addColorStop(0.5, 'rgba(200, 228, 225, 0.72)')
  sheet.addColorStop(1, 'rgba(240, 250, 248, 0.85)')
  ctx.fillStyle = sheet
  ctx.fill()
  // Falling streaks.
  ctx.lineCap = 'round'
  for (let i = 0; i < 12; i += 1) {
    const k = i / 11
    const speed = (180 + ((i * 53) % 70)) * scale
    ctx.setLineDash([
      (10 + ((i * 7) % 12)) * scale,
      (14 + ((i * 11) % 16)) * scale,
    ])
    ctx.lineDashOffset = -(seconds * speed + i * 17)
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.35 + (i % 3) * 0.15})`
    ctx.lineWidth = (1 + (i % 2)) * scale
    ctx.beginPath()
    for (let s = 0; s <= 1.001; s += 0.05) {
      const [x, y] = strand(k, s)
      if (s === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.setLineDash([])
  // Churning foam where the sheet lands.
  for (let i = 0; i < 9; i += 1) {
    const wobble = Math.sin(seconds * 5 + i * 2.3 + index)
    const x = fall.landingX + (i - 4) * 7 * scale + wobble * 3 * scale
    ctx.fillStyle = `rgba(245, 250, 250, ${0.55 + wobble * 0.2})`
    ctx.beginPath()
    ctx.ellipse(
      x,
      fall.bottom,
      (8 + Math.abs(wobble) * 6) * scale,
      (3 + Math.abs(wobble) * 2) * scale,
      0,
      0,
      TWO_PI,
    )
    ctx.fill()
  }
}

function drawMistAndRainbow(seconds: number): void {
  if (!context) return
  const ctx = context
  falls.forEach((fall, index) => {
    const r = (fall.bottom - fall.top) * 0.9
    const mist = ctx.createRadialGradient(
      fall.landingX,
      fall.bottom,
      2,
      fall.landingX,
      fall.bottom,
      r,
    )
    mist.addColorStop(0, 'rgba(255, 245, 235, 0.32)')
    mist.addColorStop(1, 'rgba(255, 245, 235, 0)')
    ctx.fillStyle = mist
    ctx.fillRect(fall.landingX - r, fall.bottom - r, r * 2, r * 2)
    if (index !== 0) return
    // The low sun behind the viewer's left shoulder paints a bow in the spray.
    const pulse = 0.05 + 0.035 * Math.sin(seconds * 0.4) ** 2
    ctx.save()
    ctx.lineWidth = 3 * scale
    RAINBOW.forEach((color, band) => {
      ctx.strokeStyle = color
      ctx.globalAlpha = pulse
      ctx.beginPath()
      ctx.arc(
        fall.landingX - 10 * scale,
        fall.bottom + 6 * scale,
        r * 0.75 - band * 3 * scale,
        Math.PI * 1.08,
        Math.PI * 1.62,
      )
      ctx.stroke()
    })
    ctx.restore()
  })
}

function drawDrops(): void {
  if (!context) return
  const ctx = context
  for (const drop of drops) {
    const t = drop.age / drop.life
    const alpha = drop.heavy ? 0.85 * (1 - t) : 0.18 * Math.sin(Math.PI * t)
    ctx.fillStyle = `rgba(250, 252, 255, ${alpha})`
    ctx.beginPath()
    ctx.arc(drop.x, drop.y, drop.r, 0, TWO_PI)
    ctx.fill()
  }
}

function drawScene(seconds: number): void {
  if (!context) return
  const ctx = context
  ctx.clearRect(0, 0, width, height)
  if (backgroundCanvas) ctx.drawImage(backgroundCanvas, 0, 0, width, height)
  // Lower pool fish swim behind the step's rock face.
  for (const fish of salmon) {
    if (fish.state !== 'leap' && fish.state !== 'caught' && fish.pool === 0)
      drawSalmon(fish, true)
  }
  const lower = pools[0]
  if (lower) drawPool(lower, seconds, 0)
  if (rockCanvas) ctx.drawImage(rockCanvas, 0, 0, width, height)
  for (const fish of salmon) {
    if (fish.state !== 'leap' && fish.state !== 'caught' && fish.pool > 0)
      drawSalmon(fish, true)
  }
  drawBear()
  for (let i = 1; i < pools.length; i += 1) {
    const pool = pools[i]
    if (pool) drawPool(pool, seconds, i)
  }
  falls.forEach((fall, index) => drawFall(fall, index, seconds))
  drawMistAndRainbow(seconds)
  for (const fish of salmon) if (fish.state === 'leap') drawSalmon(fish, false)
  if (bear.holding) {
    const mouth = mouthPoint()
    const fish = bear.holding
    fish.x = mouth.x
    fish.y = mouth.y + 4 * scale
    fish.angle = 0.3 + Math.sin(seconds * 14) * 0.25
    drawSalmon(fish, false)
  }
  drawDrops()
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

function poolAt(x: number, y: number): number {
  for (let i = pools.length - 1; i >= 0; i -= 1) {
    const pool = pools[i]
    if (!pool) continue
    if (
      x >= pool.x0 &&
      x <= pool.x1 &&
      y >= pool.surface - 8 * scale &&
      y <= pool.bed
    )
      return i
  }
  return -1
}

function handlePointerDown(event: PointerEvent): void {
  if (reducedMotion) return
  const point = canvasPoint(event)
  if (!point) return
  if (
    Math.hypot(point.x - bear.x, point.y - (bear.baseY - 30 * scale)) <
    48 * scale
  ) {
    bear.swipeUntil = clock + 0.9
    splash(bear.x - 30 * scale, bear.baseY - 8 * scale, 14, 0.9)
    return
  }
  for (let i = 0; i < falls.length; i += 1) {
    const fall = falls[i]
    if (!fall) continue
    if (
      Math.abs(point.x - fall.landingX) < 90 * scale &&
      point.y > fall.top &&
      point.y < fall.bottom + 60 * scale
    ) {
      splash(fall.landingX, fall.bottom, 26, 1.3)
      for (const fish of salmon) {
        if (
          fish.pool === i &&
          (fish.state === 'hold' ||
            (fish.state === 'swim' &&
              Math.abs(fish.x - fall.landingX) < 220 * scale))
        ) {
          fish.state = 'hold'
          fish.stageX = Math.min(fish.x, fall.landingX - 10 * scale)
          fish.holdUntil = clock + random() * 0.8
        }
      }
      return
    }
  }
  const poolIndex = poolAt(point.x, point.y)
  if (poolIndex >= 0) {
    const pool = pools[poolIndex]
    if (pool) splash(point.x, pool.surface, 10, 0.8)
    for (
      let i = 0;
      i < 3 && salmon.length < baseFishCount + MAX_EXTRA_FISH;
      i += 1
    ) {
      const fish = spawnSalmon(
        point.x + (random() - 0.5) * 30 * scale,
        poolIndex,
      )
      salmon.push(fish)
    }
    return
  }
  // Sky: the whole run surges.
  for (const fish of salmon) {
    if (fish.state === 'swim') fish.speed *= 1.5
    if (fish.state === 'hold') fish.holdUntil = clock + random() * 1.5
  }
}

// ---------- lifecycle ----------

function warmUp(seconds: number): void {
  const step = 1 / 30
  for (let t = 0; t < seconds; t += step) simulate(step)
}

function resetScene(): void {
  seedState = 20261206
  clock = 0
  drops.length = 0
  salmon.length = 0
  bear.lunge = 0
  bear.swipeUntil = -1
  bear.holding = null
  bear.holdUntil = 0
  baseFishCount = clamp(Math.round(width / (80 * scale)), 7, 16)
  for (let i = 0; i < baseFishCount; i += 1) {
    const poolIndex = i % 4 === 3 ? 1 : i % 7 === 5 ? 2 : 0
    const pool = pools[poolIndex]
    if (!pool) continue
    const x = pool.x0 + random() * (pool.x1 - pool.x0) * 0.8
    salmon.push(spawnSalmon(x, poolIndex))
  }
  // Reduced motion lands on a moment with fish in the air over both falls.
  warmUp(reducedMotion ? 14 : 6)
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
  seedState = 6122026
  layoutRiver()
  buildBackground()
  buildRocks()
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
  rockCanvas = null
  pools.length = 0
  falls.length = 0
  salmon.length = 0
  drops.length = 0
  bear.holding = null
})
</script>

<style scoped>
.salmon-run-falls {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
