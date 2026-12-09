<template>
  <canvas ref="canvasRef" class="onsen-snow-monkeys" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A troop of red-faced snow monkeys soaking in a mountain hot spring while
// snow falls at blue hour. Steam rolls off the turquoise pool and swallows
// the flakes before they land; the monkeys bob with their eyes shut, slowly
// collecting little caps of snow on their heads until one ducks under to
// rinse it off. Every so often a monkey hops out onto the stone rim, sits
// and grooms a neighbour while the snow piles on, then shakes itself off in
// a burst of powder and hops back in with a splash. A stone lantern glows by
// the pool. The pointer makes nearby monkeys open their eyes and peer at it;
// a click on the water sends out ripples that make the closest monkeys
// blink and duck, a click on the snowy bank calls a soaker up onto the rim
// nearest the click (or a sitter back in), and a click in the sky blows a
// brief snow squall across the valley.

type MonkeyState = 'soak' | 'dunk' | 'hop' | 'sit' | 'shake'

interface Monkey {
  x: number
  y: number
  state: MonkeyState
  timer: number
  stay: number
  tx: number
  ty: number
  fromX: number
  fromY: number
  hopT: number
  hopLen: number
  hopTo: 'soak' | 'sit'
  snow: number
  look: number
  blink: number
  phase: number
  size: number
  facing: number
  groom: Monkey | null
  rimA: number
}

interface Flake {
  x: number
  y: number
  vy: number
  sway: number
  size: number
  floor: number
  melt: number
}

interface Puff {
  x: number
  y: number
  age: number
  life: number
  r: number
  vx: number
}

interface Ripple {
  x: number
  y: number
  age: number
  life: number
  max: number
}

interface Speck {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  water: boolean
}

const TWO_PI = Math.PI * 2
const MONKEY_COUNT = 6
const MAX_FLAKES = 260
const MAX_PUFFS = 70
const MAX_SPECKS = 140
const MAX_SITTERS = 3
const POINTER_MEMORY_MS = 2200

let context: CanvasRenderingContext2D | null = null
let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null
let animationFrameId: number | null = null
let backgroundCanvas: HTMLCanvasElement | null = null
let puffSprite: HTMLCanvasElement | null = null
let lastFrameTs = 0
let clock = 0
let width = 1
let height = 1
let reducedMotion = false
let seedState = 1
let pointerX = -1
let pointerY = -1
let lastPointerMoveTs = 0

// Layout, recomputed on resize.
let unit = 1
let horizonY = 1
let poolX = 1
let poolY = 1
let poolRx = 1
let poolRy = 1
let lanternX = 1
let lanternY = 1
let squall = 0
let squallDir = 1
let flakeTimer = 0
let puffTimer = 0

const monkeys: Monkey[] = []
const flakes: Flake[] = []
const puffs: Puff[] = []
const ripples: Ripple[] = []
const specks: Speck[] = []

function random(): number {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296
  return seedState / 4294967296
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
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

// ---------- geometry ----------

// Normalised elliptical distance from the pool centre (1 = water's edge).
function poolDist(x: number, y: number): number {
  return Math.hypot((x - poolX) / poolRx, (y - poolY) / poolRy)
}

function inPool(x: number, y: number, pad = 1): boolean {
  return poolDist(x, y) < pad
}

function depthScale(y: number): number {
  const t = clamp((y - horizonY) / Math.max(1, height - horizonY), 0, 1)
  return (0.55 + 0.75 * t) * unit
}

// Monkeys scale with the pool so they read at every screen size.
function monkeyScale(y: number): number {
  return (depthScale(y) / unit) * (poolRx / 250)
}

function rimPoint(a: number): { x: number; y: number } {
  return {
    x: poolX + Math.cos(a) * poolRx * 1.1,
    y: poolY + Math.sin(a) * poolRy * 1.2,
  }
}

function poolSpot(): { x: number; y: number } {
  const a = random() * TWO_PI
  const r = Math.sqrt(random()) * 0.72
  return {
    x: poolX + Math.cos(a) * poolRx * r,
    y: poolY + Math.sin(a) * poolRy * r * 0.9,
  }
}

// Free rim angles: the back arc and the two flanks, spaced from other sitters.
function freeRimAngle(near: number | null): number | null {
  let best: number | null = null
  let bestScore = Infinity
  for (let i = 0; i < 14; i += 1) {
    const a = Math.PI * 0.92 + (i / 13) * Math.PI * 1.16
    let crowded = false
    for (const m of monkeys) {
      const onRim =
        m.state === 'sit' ||
        m.state === 'shake' ||
        (m.state === 'hop' && m.hopTo === 'sit')
      if (!onRim) continue
      const d = Math.abs(Math.atan2(Math.sin(a - m.rimA), Math.cos(a - m.rimA)))
      if (d < 0.32) crowded = true
    }
    if (crowded) continue
    const target =
      near === null
        ? random() * 10
        : Math.abs(Math.atan2(Math.sin(a - near), Math.cos(a - near)))
    if (target < bestScore) {
      bestScore = target
      best = a
    }
  }
  return best
}

function sitterCount(): number {
  let n = 0
  for (const m of monkeys)
    if (m.state === 'sit' || m.state === 'shake' || m.hopTo === 'sit') n += 1
  return n
}

// ---------- effects ----------

function addRipple(x: number, y: number, max: number): void {
  if (ripples.length > 40) ripples.shift()
  ripples.push({ x, y, age: 0, life: 1.6 + random() * 0.8, max })
}

function addSpeck(
  x: number,
  y: number,
  vx: number,
  vy: number,
  water: boolean,
): void {
  if (specks.length >= MAX_SPECKS) specks.shift()
  specks.push({ x, y, vx, vy, age: 0, life: 0.6 + random() * 0.6, water })
}

function splash(x: number, y: number, power: number): void {
  addRipple(x, y, 26 * power * unit)
  addRipple(x, y, 14 * power * unit)
  const n = Math.round(10 * power)
  for (let i = 0; i < n; i += 1) {
    const a = -Math.PI * (0.15 + random() * 0.7)
    const v = (40 + random() * 70) * power * unit
    addSpeck(x, y, Math.cos(a) * v, Math.sin(a) * v, true)
  }
}

function spawnPuff(): void {
  if (puffs.length >= MAX_PUFFS) return
  const spot = poolSpot()
  puffs.push({
    x: spot.x,
    y: spot.y,
    age: 0,
    life: 5 + random() * 4,
    r: (18 + random() * 22) * depthScale(spot.y),
    vx: (random() - 0.5) * 6 * unit,
  })
}

function spawnFlake(top: boolean): void {
  if (flakes.length >= MAX_FLAKES) return
  const near = random()
  flakes.push({
    x: random() * (width + 120) - 60,
    y: top ? -10 : random() * height,
    vy: (14 + near * 30) * unit,
    sway: random() * TWO_PI,
    size: (0.7 + near * 1.9) * unit,
    floor: lerp(horizonY, height + 20, Math.pow(random(), 0.7)),
    melt: -1,
  })
}

// ---------- monkeys ----------

function makeMonkey(size: number): Monkey {
  const spot = poolSpot()
  return {
    x: spot.x,
    y: spot.y,
    state: 'soak',
    timer: 0,
    stay: 14 + random() * 24,
    tx: spot.x,
    ty: spot.y,
    fromX: spot.x,
    fromY: spot.y,
    hopT: 0,
    hopLen: 1,
    hopTo: 'soak',
    snow: random() * 0.6,
    look: 0,
    blink: 0,
    phase: random() * TWO_PI,
    size,
    facing: random() < 0.5 ? -1 : 1,
    groom: null,
    rimA: 0,
  }
}

function startHop(m: Monkey, tx: number, ty: number, to: 'soak' | 'sit'): void {
  m.groom = null
  for (const other of monkeys) if (other.groom === m) other.groom = null
  m.state = 'hop'
  m.fromX = m.x
  m.fromY = m.y
  m.tx = tx
  m.ty = ty
  m.hopT = 0
  m.hopLen = 0.75 + Math.hypot(tx - m.x, ty - m.y) / (600 * unit)
  m.hopTo = to
  m.facing = tx >= m.x ? 1 : -1
  if (to === 'sit') splash(m.x, m.y, 0.6)
}

function climbOut(m: Monkey, near: number | null): boolean {
  if (sitterCount() >= MAX_SITTERS) return false
  const a = freeRimAngle(near)
  if (a === null) return false
  m.rimA = a
  const p = rimPoint(a)
  startHop(m, p.x, p.y, 'sit')
  return true
}

function climbIn(m: Monkey): void {
  const spot = poolSpot()
  startHop(m, spot.x, spot.y, 'soak')
}

function landHop(m: Monkey): void {
  m.x = m.tx
  m.y = m.ty
  m.timer = 0
  if (m.hopTo === 'soak') {
    m.state = 'soak'
    m.stay = 16 + random() * 26
    splash(m.x, m.y, 1)
    const spot = poolSpot()
    m.tx = spot.x
    m.ty = spot.y
  } else {
    m.state = 'sit'
    m.stay = 12 + random() * 16
    m.facing = m.x < poolX ? 1 : -1
    // Pair up with a sitter close by for grooming.
    for (const other of monkeys) {
      if (other === m || other.state !== 'sit') continue
      if (Math.abs(other.x - m.x) < poolRx * 0.45 && !other.groom && !m.groom) {
        m.groom = other
        m.facing = other.x >= m.x ? 1 : -1
        other.facing = -m.facing
        break
      }
    }
  }
}

function updateMonkey(m: Monkey, dt: number, pointerOn: boolean): void {
  m.timer += dt
  m.blink = Math.max(0, m.blink - dt)

  // Curiosity: open eyes and turn toward a nearby pointer.
  let wantLook = 0
  if (pointerOn) {
    const d = Math.hypot(pointerX - m.x, pointerY - m.y)
    if (d < 170 * unit) {
      wantLook = 1
      if (m.state === 'soak' || m.state === 'sit')
        m.facing = pointerX >= m.x ? 1 : -1
    }
  }
  if (m.state === 'sit' || m.state === 'shake' || m.state === 'hop')
    wantLook = Math.max(wantLook, 0.85)
  m.look = lerp(m.look, wantLook, clamp(dt * 3, 0, 1))

  const snowRate = (m.state === 'sit' ? 0.07 : 0.025) * (1 + squall * 2)

  switch (m.state) {
    case 'soak': {
      m.snow = Math.min(1.2, m.snow + dt * snowRate)
      const d = Math.hypot(m.tx - m.x, m.ty - m.y)
      if (d < 4 * unit) {
        if (random() < dt * 0.15) {
          const spot = poolSpot()
          m.tx = spot.x
          m.ty = spot.y
        }
      } else {
        const sp = 9 * unit * dt
        m.x += ((m.tx - m.x) / d) * sp
        m.y += ((m.ty - m.y) / d) * sp * 0.6
        if (Math.abs(m.tx - m.x) > 2) m.facing = m.tx > m.x ? 1 : -1
      }
      if (m.snow > 1) {
        m.state = 'dunk'
        m.timer = 0
      } else if (m.timer > m.stay) {
        if (!climbOut(m, null)) m.timer = m.stay - 6
      }
      break
    }
    case 'dunk': {
      if (m.timer > 0.7 && m.snow > 0) {
        m.snow = 0
        addRipple(m.x, m.y, 22 * unit)
      }
      if (m.timer > 1.6) {
        m.state = 'soak'
        m.timer = Math.min(m.timer, m.stay * 0.5)
        splash(m.x, m.y - 6 * unit, 0.45)
      }
      break
    }
    case 'hop': {
      m.hopT += dt / m.hopLen
      const t = clamp(m.hopT, 0, 1)
      m.x = lerp(m.fromX, m.tx, t)
      m.y = lerp(m.fromY, m.ty, t)
      if (t >= 1) landHop(m)
      break
    }
    case 'sit': {
      m.snow = Math.min(1.2, m.snow + dt * snowRate)
      if (m.timer > m.stay || m.snow > 1) {
        m.state = 'shake'
        m.timer = 0
      }
      break
    }
    case 'shake': {
      if (m.timer < 0.9 && random() < dt * 40 * Math.max(0.2, m.snow)) {
        const s = monkeyScale(m.y) * m.size
        const a = random() * TWO_PI
        const v = (40 + random() * 60) * unit
        addSpeck(
          m.x + Math.cos(a) * 10 * s,
          m.y - 20 * s,
          Math.cos(a) * v,
          -Math.abs(Math.sin(a)) * v,
          false,
        )
      }
      m.snow = Math.max(0, m.snow - dt * 1.6)
      if (m.timer > 1) climbIn(m)
      break
    }
  }
}

// ---------- simulation ----------

function simulate(dt: number): void {
  clock += dt
  squall = Math.max(0, squall - dt * 0.18)
  const wind = (Math.sin(clock * 0.21) * 8 + squall * 120 * squallDir) * unit
  const pointerOn = pointerActive()

  flakeTimer += dt * (55 + squall * 160)
  while (flakeTimer > 1) {
    flakeTimer -= 1
    spawnFlake(true)
  }
  for (let i = flakes.length - 1; i >= 0; i -= 1) {
    const f = flakes[i]
    if (!f) continue
    if (f.melt >= 0) {
      f.melt += dt * 3
      if (f.melt > 1) flakes.splice(i, 1)
      continue
    }
    f.sway += dt * 1.3
    f.x += (Math.sin(f.sway) * 12 * unit + wind * (f.size / unit)) * dt
    f.y += f.vy * dt * (1 + squall * 0.6)
    // Steam above the water melts flakes before they land.
    if (f.y > poolY - poolRy * 2.2 && inPool(f.x, f.y + poolRy * 0.9, 1.15)) {
      if (random() < dt * 4) f.melt = 0
    }
    if (f.y > f.floor || f.x < -80 || f.x > width + 80) flakes.splice(i, 1)
  }

  puffTimer += dt * 7
  while (puffTimer > 1) {
    puffTimer -= 1
    spawnPuff()
  }
  for (let i = puffs.length - 1; i >= 0; i -= 1) {
    const p = puffs[i]
    if (!p) continue
    p.age += dt
    p.y -= (14 + p.age * 3) * unit * dt
    p.x += (p.vx + wind * 0.35) * dt
    if (p.age > p.life) puffs.splice(i, 1)
  }

  for (let i = ripples.length - 1; i >= 0; i -= 1) {
    const r = ripples[i]
    if (!r) continue
    r.age += dt
    if (r.age > r.life) ripples.splice(i, 1)
  }

  for (let i = specks.length - 1; i >= 0; i -= 1) {
    const s = specks[i]
    if (!s) continue
    s.age += dt
    s.vy += 220 * unit * dt
    s.x += s.vx * dt
    s.y += s.vy * dt
    if (s.age > s.life) specks.splice(i, 1)
  }

  for (const m of monkeys) updateMonkey(m, dt, pointerOn)

  // Bobbing soakers leave faint rings now and then.
  for (const m of monkeys) {
    if (m.state === 'soak' && random() < dt * 0.25)
      addRipple(m.x, m.y + 2 * unit, 16 * monkeyScale(m.y))
  }

  // Keep at least one monkey on the rim most of the time.
  if (sitterCount() === 0 && random() < dt * 0.08) {
    const soakers = monkeys.filter((m) => m.state === 'soak' && m.timer > 6)
    const pick = soakers[Math.floor(random() * soakers.length)]
    if (pick) climbOut(pick, null)
  }
}

// ---------- drawing ----------

function buildPuffSprite(): void {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const g = c.getContext('2d')
  if (!g) return
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'rgba(236, 244, 255, 0.55)')
  grad.addColorStop(0.5, 'rgba(226, 236, 250, 0.22)')
  grad.addColorStop(1, 'rgba(220, 232, 248, 0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  puffSprite = c
}

function drawPine(
  g: CanvasRenderingContext2D,
  x: number,
  base: number,
  h: number,
  tone: string,
): void {
  const w = h * 0.36
  g.fillStyle = tone
  g.beginPath()
  g.moveTo(x, base - h)
  for (let k = 0; k < 4; k += 1) {
    const ty = base - h + (h * (k + 1)) / 4.2
    const tw = (w * (k + 1)) / 4
    g.lineTo(x + tw, ty)
    g.lineTo(x + tw * 0.45, ty)
  }
  g.lineTo(x + w * 0.12, base)
  g.lineTo(x - w * 0.12, base)
  for (let k = 3; k >= 0; k -= 1) {
    const ty = base - h + (h * (k + 1)) / 4.2
    const tw = (w * (k + 1)) / 4
    g.lineTo(x - tw * 0.45, ty)
    g.lineTo(x - tw, ty)
  }
  g.closePath()
  g.fill()
  // Snow on the boughs.
  g.fillStyle = 'rgba(232, 240, 252, 0.85)'
  for (let k = 0; k < 4; k += 1) {
    const ty = base - h + (h * (k + 1)) / 4.2
    const tw = (w * (k + 1)) / 4
    g.beginPath()
    g.ellipse(x, ty - h * 0.06, tw * 0.62, h * 0.025, 0, Math.PI, TWO_PI)
    g.fill()
  }
}

function buildBackground(): void {
  const canvas = document.createElement('canvas')
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const g = canvas.getContext('2d')
  if (!g) return
  g.setTransform(ratio, 0, 0, ratio, 0, 0)

  const sky = g.createLinearGradient(0, 0, 0, horizonY)
  sky.addColorStop(0, '#0f1834')
  sky.addColorStop(0.5, '#25365f')
  sky.addColorStop(0.85, '#55678f')
  sky.addColorStop(1, '#7d8bab')
  g.fillStyle = sky
  g.fillRect(0, 0, width, horizonY + 1)

  for (let i = 0; i < 70; i += 1) {
    const y = Math.pow(random(), 2) * horizonY * 0.5
    g.globalAlpha = (1 - y / (horizonY * 0.5)) * (0.2 + random() * 0.5)
    g.fillStyle = '#eef3ff'
    g.fillRect(random() * width, y, 1.1, 1.1)
  }
  g.globalAlpha = 1

  // Far snowy peaks.
  const peaks: [string, string, number, number][] = [
    ['#5d6d93', '#c9d4ea', 0.55, 0.34],
    ['#3f4f74', '#aebcda', 0.78, 0.24],
  ]
  for (const [rock, cap, base, amp] of peaks) {
    const top = horizonY * base
    const pts: { x: number; y: number }[] = []
    let x = -20
    while (x < width + 60) {
      pts.push({ x, y: top + (random() - 0.5) * horizonY * amp })
      x += (70 + random() * 110) * unit
    }
    g.fillStyle = rock
    g.beginPath()
    g.moveTo(-20, horizonY + 2)
    for (const p of pts) g.lineTo(p.x, p.y)
    g.lineTo(width + 60, horizonY + 2)
    g.closePath()
    g.fill()
    g.fillStyle = cap
    for (let k = 0; k < pts.length; k += 1) {
      const p = pts[k]
      if (!p) continue
      const prev = pts[k - 1] ?? p
      const next = pts[k + 1] ?? p
      const isPeak = p.y < prev.y && p.y < next.y
      if (!isPeak) continue
      const drop = horizonY * 0.06
      g.beginPath()
      g.moveTo(p.x, p.y)
      g.lineTo(lerp(p.x, prev.x, 0.3), lerp(p.y, prev.y, 0.3) + drop * 0.2)
      g.lineTo(lerp(p.x, prev.x, 0.15), p.y + drop * 0.7)
      g.lineTo(p.x, p.y + drop * 0.45)
      g.lineTo(lerp(p.x, next.x, 0.18), p.y + drop * 0.8)
      g.lineTo(lerp(p.x, next.x, 0.3), lerp(p.y, next.y, 0.3) + drop * 0.2)
      g.closePath()
      g.fill()
    }
  }

  // Snowfield.
  const ground = g.createLinearGradient(0, horizonY, 0, height)
  ground.addColorStop(0, '#9eadc9')
  ground.addColorStop(0.4, '#c3cee2')
  ground.addColorStop(1, '#dfe6f2')
  g.fillStyle = ground
  g.fillRect(0, horizonY, width, height - horizonY)

  // Treeline along the horizon and a few closer pines at the edges.
  for (let x = -10; x < width + 20; x += (14 + random() * 16) * unit) {
    const h = (30 + random() * 34) * unit
    drawPine(g, x, horizonY + 6 * unit, h, '#24344f')
  }
  for (let x = -10; x < width + 20; x += (26 + random() * 30) * unit) {
    if (Math.abs(x - poolX) < poolRx * 0.9) continue
    const h = (60 + random() * 50) * unit
    drawPine(g, x, horizonY + 24 * unit, h, '#1c2b42')
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k += 1) {
      const x = side < 0 ? width * (0.02 + k * 0.07) : width * (0.98 - k * 0.07)
      const base = horizonY + (height - horizonY) * (0.42 + k * 0.08)
      drawPine(g, x, base, (120 + random() * 60) * unit, '#15233a')
    }
  }

  // Soft drifts.
  for (let i = 0; i < 9; i += 1) {
    const y = lerp(horizonY + 30 * unit, height, random())
    g.fillStyle = 'rgba(244, 248, 255, 0.35)'
    g.beginPath()
    g.ellipse(
      random() * width,
      y,
      (80 + random() * 160) * unit,
      (8 + random() * 10) * unit,
      0,
      0,
      TWO_PI,
    )
    g.fill()
  }

  // Stone rim: a ring of snow-capped boulders around the pool.
  const stones: { x: number; y: number; r: number }[] = []
  for (let i = 0; i < 46; i += 1) {
    const a = (i / 46) * TWO_PI + random() * 0.06
    const p = {
      x: poolX + Math.cos(a) * poolRx * (1.06 + random() * 0.06),
      y: poolY + Math.sin(a) * poolRy * (1.12 + random() * 0.1),
    }
    stones.push({ ...p, r: (13 + random() * 9) * depthScale(p.y) })
  }
  stones.sort((a, b) => a.y - b.y)
  // Dark rocky bed under the water's edge.
  g.fillStyle = '#3a3f4c'
  g.beginPath()
  g.ellipse(poolX, poolY, poolRx * 1.08, poolRy * 1.16, 0, 0, TWO_PI)
  g.fill()
  for (const s of stones) {
    const tone = 50 + Math.floor(random() * 26)
    g.fillStyle = `rgb(${tone}, ${tone + 4}, ${tone + 14})`
    g.beginPath()
    g.ellipse(s.x, s.y, s.r * 1.25, s.r * 0.8, 0, 0, TWO_PI)
    g.fill()
    g.fillStyle = 'rgba(240, 245, 255, 0.92)'
    g.beginPath()
    g.ellipse(s.x, s.y - s.r * 0.35, s.r * 1.05, s.r * 0.42, 0, 0, TWO_PI)
    g.fill()
  }

  // Stone lantern (tōrō) on the left bank.
  const ls = depthScale(lanternY)
  g.fillStyle = '#4b505d'
  g.fillRect(lanternX - 5 * ls, lanternY - 34 * ls, 10 * ls, 34 * ls)
  g.fillRect(lanternX - 13 * ls, lanternY - 6 * ls, 26 * ls, 6 * ls)
  g.fillRect(lanternX - 11 * ls, lanternY - 54 * ls, 22 * ls, 20 * ls)
  g.beginPath()
  g.moveTo(lanternX - 22 * ls, lanternY - 54 * ls)
  g.lineTo(lanternX, lanternY - 68 * ls)
  g.lineTo(lanternX + 22 * ls, lanternY - 54 * ls)
  g.closePath()
  g.fill()
  g.fillStyle = 'rgba(240, 245, 255, 0.95)'
  g.beginPath()
  g.ellipse(lanternX, lanternY - 62 * ls, 16 * ls, 5 * ls, 0, 0, TWO_PI)
  g.fill()
  g.fillStyle = '#ffcf7a'
  g.fillRect(lanternX - 6 * ls, lanternY - 50 * ls, 12 * ls, 11 * ls)

  backgroundCanvas = canvas
}

function drawWater(g: CanvasRenderingContext2D): void {
  g.save()
  g.beginPath()
  g.ellipse(poolX, poolY, poolRx, poolRy, 0, 0, TWO_PI)
  g.clip()
  const water = g.createLinearGradient(0, poolY - poolRy, 0, poolY + poolRy)
  water.addColorStop(0, '#3e8b9a')
  water.addColorStop(0.5, '#4fb0b2')
  water.addColorStop(1, '#2f7787')
  g.fillStyle = water
  g.fillRect(poolX - poolRx, poolY - poolRy, poolRx * 2, poolRy * 2)

  // Lantern reflection.
  const glow = g.createRadialGradient(
    lanternX + poolRx * 0.25,
    poolY,
    0,
    lanternX + poolRx * 0.25,
    poolY,
    poolRx * 0.5,
  )
  glow.addColorStop(0, 'rgba(255, 206, 130, 0.22)')
  glow.addColorStop(1, 'rgba(255, 206, 130, 0)')
  g.fillStyle = glow
  g.fillRect(poolX - poolRx, poolY - poolRy, poolRx * 2, poolRy * 2)

  // Gentle shimmer bands.
  g.strokeStyle = 'rgba(214, 248, 246, 0.22)'
  g.lineWidth = 1.2
  for (let k = 0; k < 9; k += 1) {
    const y = poolY - poolRy + ((k + 0.5) / 9) * poolRy * 2
    const span =
      poolRx * Math.sqrt(Math.max(0, 1 - ((y - poolY) / poolRy) ** 2))
    const off = Math.sin(clock * 0.6 + k * 1.7) * span * 0.3
    g.beginPath()
    g.moveTo(poolX + off - span * 0.3, y)
    g.lineTo(poolX + off + span * 0.3, y)
    g.stroke()
  }

  for (const r of ripples) {
    const t = r.age / r.life
    g.strokeStyle = `rgba(224, 250, 248, ${0.45 * (1 - t)})`
    g.lineWidth = 1.3
    g.beginPath()
    g.ellipse(r.x, r.y, r.max * t + 1, (r.max * t + 1) * 0.36, 0, 0, TWO_PI)
    g.stroke()
  }
  g.restore()

  g.strokeStyle = 'rgba(30, 50, 60, 0.5)'
  g.lineWidth = 2
  g.beginPath()
  g.ellipse(poolX, poolY, poolRx, poolRy, 0, 0, TWO_PI)
  g.stroke()
}

function drawHead(
  g: CanvasRenderingContext2D,
  m: Monkey,
  hx: number,
  hy: number,
  s: number,
): void {
  const f = m.facing
  // Fur ruff.
  g.fillStyle = '#9b8a78'
  g.beginPath()
  g.ellipse(hx, hy, 15 * s, 13.5 * s, 0, 0, TWO_PI)
  g.fill()
  g.fillStyle = '#b6a590'
  g.beginPath()
  g.ellipse(hx - f * 2 * s, hy - 4 * s, 11 * s, 8 * s, 0, 0, TWO_PI)
  g.fill()
  // Ears.
  g.fillStyle = '#c9776f'
  for (const side of [-1, 1]) {
    g.beginPath()
    g.ellipse(hx + side * 13 * s, hy + 1 * s, 3 * s, 4 * s, 0, 0, TWO_PI)
    g.fill()
  }
  // Red face, turned toward `facing`.
  const fx = hx + f * 3.5 * s
  const fy = hy + 2 * s
  g.fillStyle = '#d9545a'
  g.beginPath()
  g.ellipse(fx, fy, 8.5 * s, 9 * s, 0, 0, TWO_PI)
  g.fill()
  g.fillStyle = '#e56d6d'
  g.beginPath()
  g.ellipse(fx + f * 1 * s, fy + 4 * s, 5 * s, 4 * s, 0, 0, TWO_PI)
  g.fill()
  // Brow.
  g.fillStyle = '#b8434b'
  g.fillRect(fx - 7 * s, fy - 4.5 * s, 14 * s, 2 * s)
  // Eyes: shut in contentment unless curious.
  const open = m.look > 0.5 && m.blink <= 0 && m.state !== 'dunk'
  g.strokeStyle = '#3a1d20'
  g.fillStyle = '#2a1416'
  g.lineWidth = Math.max(1, 1.3 * s)
  for (const side of [-1, 1]) {
    const ex = fx + side * 3.4 * s + f * 0.8 * s
    const ey = fy - 1.5 * s
    if (open) {
      g.beginPath()
      g.arc(ex, ey, 1.6 * s, 0, TWO_PI)
      g.fill()
    } else {
      g.beginPath()
      g.arc(ex, ey - 1 * s, 2 * s, Math.PI * 0.15, Math.PI * 0.85)
      g.stroke()
    }
  }
  // Nostrils / mouth.
  g.fillStyle = '#8f2f37'
  g.fillRect(fx + f * 1 * s - 1.5 * s, fy + 3.2 * s, 3 * s, 1 * s)
  // Snow cap.
  if (m.snow > 0.04) {
    const c = Math.min(1, m.snow)
    g.fillStyle = 'rgba(248, 251, 255, 0.97)'
    g.beginPath()
    g.ellipse(
      hx,
      hy - 11 * s - c * 2.5 * s,
      (7 + c * 6) * s,
      (2 + c * 3.5) * s,
      0,
      0,
      TWO_PI,
    )
    g.fill()
  }
}

function drawMonkey(g: CanvasRenderingContext2D, m: Monkey): void {
  const s = monkeyScale(m.y) * m.size
  const bob = Math.sin(clock * 1.4 + m.phase) * 1.2 * s

  if (m.state === 'soak' || m.state === 'dunk') {
    let sink = 0
    if (m.state === 'dunk') {
      const t = m.timer / 1.6
      sink = Math.sin(clamp(t, 0, 1) * Math.PI) * 30 * s
    }
    const wl = m.y
    g.save()
    g.beginPath()
    g.rect(m.x - 40 * s, wl - 80 * s, 80 * s, 80 * s)
    g.clip()
    const by = wl + 4 * s + sink + bob
    // Shoulders just above the water.
    g.fillStyle = '#8c7b6a'
    g.beginPath()
    g.ellipse(m.x, by, 19 * s, 11 * s, 0, 0, TWO_PI)
    g.fill()
    drawHead(g, m, m.x, by - 14 * s, s)
    g.restore()
    // Waterline collar.
    g.strokeStyle = 'rgba(220, 250, 248, 0.55)'
    g.lineWidth = 1.4
    g.beginPath()
    g.ellipse(m.x, wl, 21 * s, 4.5 * s, 0, 0, TWO_PI)
    g.stroke()
    return
  }

  let x = m.x
  let y = m.y
  let lift = 0
  if (m.state === 'hop') {
    const t = clamp(m.hopT, 0, 1)
    lift = Math.sin(t * Math.PI) * 40 * s
  }
  y -= lift
  let shakeX = 0
  if (m.state === 'shake' && m.timer < 0.9)
    shakeX = Math.sin(m.timer * 60) * 3 * s
  x += shakeX

  // Shadow on snow/rock.
  if (m.state !== 'hop' || !inPool(m.x, m.y)) {
    g.fillStyle = 'rgba(30, 40, 60, 0.25)'
    g.beginPath()
    g.ellipse(m.x, m.y + 2 * s, 20 * s, 5 * s, 0, 0, TWO_PI)
    g.fill()
  }
  const wet = m.state === 'hop' && m.hopTo === 'sit' ? 1 : 0
  const fur = wet ? '#7a6a5b' : '#9b8a78'

  // Tail stub.
  g.fillStyle = fur
  g.beginPath()
  g.ellipse(x - m.facing * 15 * s, y - 6 * s, 4 * s, 3 * s, 0, 0, TWO_PI)
  g.fill()
  // Body hunched.
  g.beginPath()
  g.ellipse(x, y - 14 * s, 17 * s, 16 * s, 0, 0, TWO_PI)
  g.fill()
  g.fillStyle = wet ? '#8a7969' : '#ad9c88'
  g.beginPath()
  g.ellipse(x + m.facing * 4 * s, y - 11 * s, 9 * s, 10 * s, 0, 0, TWO_PI)
  g.fill()
  // Feet.
  g.fillStyle = '#c9776f'
  g.fillRect(x - 10 * s, y - 2 * s, 7 * s, 3 * s)
  g.fillRect(x + 3 * s, y - 2 * s, 7 * s, 3 * s)
  // Snow settled on the back.
  if (m.snow > 0.05) {
    const c = Math.min(1, m.snow)
    g.fillStyle = 'rgba(248, 251, 255, 0.95)'
    g.beginPath()
    g.ellipse(
      x - m.facing * 6 * s,
      y - 27 * s,
      (6 + c * 8) * s,
      (1.5 + c * 3) * s,
      -m.facing * 0.3,
      0,
      TWO_PI,
    )
    g.fill()
  }
  // Grooming arm reaching toward the partner.
  if (m.state === 'sit' && m.groom) {
    const reach = Math.sin(clock * 3 + m.phase) * 3 * s
    g.strokeStyle = fur
    g.lineWidth = 5 * s
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(x + m.facing * 10 * s, y - 18 * s)
    g.lineTo(x + m.facing * (24 * s + reach), y - 22 * s - reach * 0.5)
    g.stroke()
    g.lineCap = 'butt'
  }
  drawHead(g, m, x + m.facing * 3 * s, y - 34 * s, s)
}

function drawScene(): void {
  const g = context
  if (!g) return
  if (backgroundCanvas) g.drawImage(backgroundCanvas, 0, 0, width, height)
  drawWater(g)

  const order = [...monkeys].sort((a, b) => a.y - b.y)
  for (const m of order) drawMonkey(g, m)

  for (const p of specks) {
    const t = p.age / p.life
    g.fillStyle = p.water
      ? `rgba(210, 246, 244, ${0.8 * (1 - t)})`
      : `rgba(250, 252, 255, ${0.9 * (1 - t)})`
    g.fillRect(p.x, p.y, 2 * unit, 2 * unit)
  }

  // Steam.
  if (puffSprite) {
    for (const p of puffs) {
      const t = p.age / p.life
      const a = Math.sin(clamp(t, 0, 1) * Math.PI) * 0.85
      const r = p.r * (1 + t * 1.6)
      g.globalAlpha = a
      g.drawImage(puffSprite, p.x - r, p.y - r, r * 2, r * 2)
    }
    g.globalAlpha = 1
  }

  // Lantern glow flicker.
  const ls = depthScale(lanternY)
  const flick =
    0.8 + Math.sin(clock * 7.3) * 0.08 + Math.sin(clock * 13.1) * 0.06
  const lg = g.createRadialGradient(
    lanternX,
    lanternY - 45 * ls,
    0,
    lanternX,
    lanternY - 45 * ls,
    70 * ls,
  )
  lg.addColorStop(0, `rgba(255, 200, 120, ${0.35 * flick})`)
  lg.addColorStop(1, 'rgba(255, 200, 120, 0)')
  g.fillStyle = lg
  g.fillRect(lanternX - 70 * ls, lanternY - 115 * ls, 140 * ls, 140 * ls)

  // Snowfall.
  g.fillStyle = '#f6f9ff'
  for (const f of flakes) {
    const a = f.melt >= 0 ? 1 - f.melt : 1
    g.globalAlpha = a * (0.55 + (f.size / unit) * 0.2)
    g.beginPath()
    g.arc(f.x, f.y, f.size, 0, TWO_PI)
    g.fill()
  }
  g.globalAlpha = 1

  // Blue-hour vignette.
  const vig = g.createRadialGradient(
    width / 2,
    height * 0.55,
    Math.min(width, height) * 0.35,
    width / 2,
    height * 0.55,
    Math.max(width, height) * 0.8,
  )
  vig.addColorStop(0, 'rgba(8, 14, 30, 0)')
  vig.addColorStop(1, 'rgba(8, 14, 30, 0.45)')
  g.fillStyle = vig
  g.fillRect(0, 0, width, height)
}

// ---------- input ----------

function handlePointerMove(event: PointerEvent): void {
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
  if (point.y < horizonY) {
    squall = 1
    squallDir = point.x < width / 2 ? 1 : -1
    return
  }
  if (inPool(point.x, point.y)) {
    splash(point.x, point.y, 0.7)
    for (const m of monkeys) {
      const d = Math.hypot(m.x - point.x, m.y - point.y)
      if (d > 120 * unit) continue
      m.blink = 0.5
      if (m.state === 'soak' && d < 70 * unit) {
        m.state = 'dunk'
        m.timer = 0
      }
    }
    return
  }
  // Bank: call a soaker up onto the rim near the click, or a sitter back in.
  const clickA = Math.atan2(
    (point.y - poolY) / poolRy,
    (point.x - poolX) / poolRx,
  )
  let nearestSitter: Monkey | null = null
  let bestD = Infinity
  for (const m of monkeys) {
    if (m.state !== 'sit') continue
    const d = Math.hypot(m.x - point.x, m.y - point.y)
    if (d < bestD) {
      bestD = d
      nearestSitter = m
    }
  }
  if (nearestSitter && bestD < 80 * unit) {
    nearestSitter.state = 'shake'
    nearestSitter.timer = 0
    return
  }
  let pick: Monkey | null = null
  bestD = Infinity
  for (const m of monkeys) {
    if (m.state !== 'soak') continue
    const d = Math.hypot(m.x - point.x, m.y - point.y)
    if (d < bestD) {
      bestD = d
      pick = m
    }
  }
  if (!pick) return
  if (!climbOut(pick, clickA) && nearestSitter) {
    nearestSitter.state = 'shake'
    nearestSitter.timer = 0
  }
}

// ---------- lifecycle ----------

function resetScene(): void {
  seedState = 20261209
  clock = 0
  squall = 0
  flakeTimer = 0
  puffTimer = 0
  monkeys.length = 0
  flakes.length = 0
  puffs.length = 0
  ripples.length = 0
  specks.length = 0
  const sizes = [1.05, 1, 0.95, 0.9, 0.7, 0.62]
  for (let i = 0; i < MONKEY_COUNT; i += 1)
    monkeys.push(makeMonkey(sizes[i] ?? 0.85))
  // One adult already on the rim with a youngster grooming nearby.
  const first = monkeys[0]
  if (first) climbOut(first, Math.PI * 1.25)
  if (first) landHop(first)
  const second = monkeys[4]
  if (second) climbOut(second, Math.PI * 1.4)
  if (second) landHop(second)
  for (let i = 0; i < 220; i += 1) spawnFlake(false)
  const seconds = reducedMotion ? 20 : 4
  const step = 1 / 30
  for (let t = 0; t < seconds; t += step) simulate(step)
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

  const portrait = width < height
  unit = clamp(Math.min(width / 900, height / 800), 0.45, 1.6)
  horizonY = height * (portrait ? 0.36 : 0.4)
  poolX = width * 0.52
  poolY = horizonY + (height - horizonY) * (portrait ? 0.42 : 0.56)
  poolRx = portrait ? width * 0.42 : Math.min(width * 0.34, height * 0.55)
  poolRy = Math.min(
    poolRx * (portrait ? 0.46 : 0.34),
    (height - horizonY) * 0.28,
  )
  // Lantern on the left bank, or the near-right bank when the pool fills
  // a narrow portrait screen.
  const leftRoom = poolX - poolRx * 1.32 > 30 * unit
  lanternX = leftRoom ? poolX - poolRx * 1.32 : poolX + poolRx * 0.8
  lanternY = leftRoom ? poolY - poolRy * 0.3 : poolY + poolRy * 1.75
  seedState = 9122026
  buildBackground()
  resetScene()
}

function renderFrame(timestamp: number): void {
  if (!context) return
  const dt = lastFrameTs ? Math.min(0.05, (timestamp - lastFrameTs) / 1000) : 0
  lastFrameTs = timestamp
  simulate(dt)
  drawScene()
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
    drawScene()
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

  buildPuffSprite()
  resizeObserver = new ResizeObserver(() => {
    resizeCanvas()
    if (reducedMotion) drawScene()
  })
  resizeObserver.observe(canvas)
  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  window.addEventListener('pointerdown', handlePointerDown, { passive: true })
  resizeCanvas()
  if (reducedMotion) drawScene()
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
  puffSprite = null
  monkeys.length = 0
  flakes.length = 0
  puffs.length = 0
  ripples.length = 0
  specks.length = 0
})
</script>

<style scoped>
.onsen-snow-monkeys {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
