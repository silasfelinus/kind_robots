<template>
  <canvas ref="canvasRef" class="fiddler-crab-mudflat" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A colony of fiddler crabs on a tidal mudflat at sunset. The males each
// carry one huge orange claw and wave it in slow, beckoning arcs; when one
// starts, its neighbours catch the rhythm until whole patches of the flat
// are waving together. Between displays the crabs scuttle sideways, dab
// mud into their mouths with their small claws and leave little trails of
// sand pellets around their burrows. The tide breathes in and out across
// the flat: as the shining water creeps up, crabs near the waterline dash
// down their burrows and stay hidden until it ebbs again, washing the
// pellets away. Now and then a white egret stalks across the flat, and
// every crab near it vanishes, then peeks out on eye-stalks once it has
// passed. The pointer casts a shadow that sends nearby crabs scurrying
// while those a little farther away wave at it; a click on the mud thumps
// the flat so the whole colony bursts into a synchronised wave, a click on
// the water pushes a surge up the flat, and a click in the sky calls in an
// egret (or a pair of gulls when one is already hunting).

type CrabState = 'out' | 'flee' | 'hidden' | 'peek'

interface Crab {
  x: number
  y: number
  bx: number
  by: number
  state: CrabState
  timer: number
  tx: number
  ty: number
  moving: boolean
  pause: number
  male: boolean
  bigSide: number
  size: number
  body: string
  shell: string
  claw: string
  walkPhase: number
  wave: number
  waveTime: number
  wavePhase: number
  waveRate: number
  feed: number
  pelletTimer: number
  lookX: number
}

interface Pellet {
  x: number
  y: number
  age: number
  r: number
}

interface Ripple {
  x: number
  y: number
  age: number
  life: number
  max: number
  water: boolean
}

interface Gull {
  x: number
  y: number
  vx: number
  flap: number
  size: number
}

interface Egret {
  active: boolean
  x: number
  y: number
  dir: number
  walkPhase: number
  pause: number
  strike: number
  strikeTimer: number
}

const TWO_PI = Math.PI * 2
const MAX_PELLETS = 320
const MAX_RIPPLES = 24
const TIDE_PERIOD = 84
const POINTER_MEMORY_MS = 2200
const MALE_BODIES = ['#3f8fb5', '#4aa0a8', '#6a7fc0', '#2f7f9a', '#5d93b8']
const MALE_SHELLS = ['#9fd3e6', '#a8e0dc', '#b9c6f0', '#8fc6d8', '#b0d4ec']
const FEMALE_BODIES = ['#8a6a55', '#7a5e4c', '#93745c', '#806450']
const FEMALE_SHELLS = ['#c9a98e', '#b8987e', '#d0b296', '#c1a084']
const CLAWS = ['#f2a23a', '#f5c048', '#ef8a3a', '#f7d77a', '#f3b05a']

let context: CanvasRenderingContext2D | null = null
let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null
let animationFrameId: number | null = null
let backgroundCanvas: HTMLCanvasElement | null = null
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
let span = 1
let sunX = 1
let sunY = 1
let sunR = 1
let flatTop = 1
let tide = 0
let surge = 0
let waterY = 1
let egretTimer = 0
let gullTimer = 0

const crabs: Crab[] = []
const pellets: Pellet[] = []
const ripples: Ripple[] = []
const gulls: Gull[] = []
const egret: Egret = {
  active: false,
  x: 0,
  y: 0,
  dir: 1,
  walkPhase: 0,
  pause: 0,
  strike: 0,
  strikeTimer: 0,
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

function depthScale(y: number): number {
  return 0.42 + 0.78 * clamp((y - horizonY) / span, 0, 1)
}

function crabScale(c: Crab, y = c.y): number {
  return depthScale(y) * c.size * unit * 1.75
}

function waterEdge(x: number): number {
  return (
    waterY +
    Math.sin(x * 0.018 + clock * 1.1) * 2 * unit +
    Math.sin(x * 0.006 - clock * 0.55) * 3.5 * unit
  )
}

function flooded(y: number): boolean {
  return y < waterY + 7 * unit
}

function egretNear(x: number, y: number, pad: number): boolean {
  if (!egret.active) return false
  const reach = 150 * unit * depthScale(egret.y) * pad
  return Math.hypot((x - egret.x) * 0.8, (y - egret.y) * 1.6) < reach
}

// ---------- spawning ----------

function addRipple(x: number, y: number, max: number, water: boolean): void {
  if (ripples.length >= MAX_RIPPLES) ripples.shift()
  ripples.push({ x, y, age: 0, life: 1.4, max, water })
}

function dropPellet(c: Crab): void {
  if (pellets.length >= MAX_PELLETS) pellets.shift()
  const s = crabScale(c)
  pellets.push({
    x: c.x + (random() - 0.5) * 10 * s,
    y: c.y + (random() * 2 + 1) * s,
    age: 0,
    r: (0.9 + random() * 0.6) * s,
  })
}

function makeCrab(index: number, count: number): Crab {
  const male = random() < 0.66
  // Burrows spread across the flat in loose bands so the tide floods the
  // upper colony first.
  const band = (index + random() * 0.8) / count
  const by = horizonY + span * (0.24 + 0.7 * band) + (random() - 0.5) * 8
  const bx = width * (0.06 + random() * 0.88)
  const crab: Crab = {
    x: bx,
    y: by,
    bx,
    by: Math.min(by, height - 12 * unit),
    state: 'hidden',
    timer: random() * 3,
    tx: bx,
    ty: by,
    moving: false,
    pause: random() * 2,
    male,
    bigSide: random() < 0.5 ? -1 : 1,
    size: male ? 0.9 + random() * 0.3 : 0.75 + random() * 0.2,
    body: male ? pick(MALE_BODIES, '#3f8fb5') : pick(FEMALE_BODIES, '#8a6a55'),
    shell: male ? pick(MALE_SHELLS, '#9fd3e6') : pick(FEMALE_SHELLS, '#c9a98e'),
    claw: pick(CLAWS, '#f2a23a'),
    walkPhase: random() * TWO_PI,
    wave: 0,
    waveTime: 0,
    wavePhase: random() * TWO_PI,
    waveRate: 3.2 + random() * 1.2,
    feed: random() * TWO_PI,
    pelletTimer: random() * 2,
    lookX: 0,
  }
  return crab
}

function startWave(c: Crab, seconds: number, phase: number | null): void {
  if (!c.male || c.state !== 'out') return
  c.waveTime = Math.max(c.waveTime, seconds)
  if (phase !== null) c.wavePhase = phase
  c.moving = false
  c.pause = Math.max(c.pause, seconds)
}

function scare(c: Crab): void {
  if (c.state === 'out' || c.state === 'peek') {
    c.state = 'flee'
    c.waveTime = 0
    c.timer = 0
  } else if (c.state === 'hidden') {
    c.timer = Math.min(c.timer, 0)
  }
}

function pickTarget(c: Crab): void {
  const low = Math.max(flatTop, waterY + 16 * unit)
  c.tx = clamp(c.bx + (random() - 0.5) * 140 * unit, 10, width - 10)
  c.ty = clamp(c.by + (random() - 0.5) * 46 * unit, low, height - 8 * unit)
  c.moving = true
}

function sendEgret(fromX: number | null): void {
  if (egret.active) return
  egret.active = true
  egret.dir =
    fromX === null ? (random() < 0.5 ? 1 : -1) : fromX < width / 2 ? 1 : -1
  egret.x = egret.dir > 0 ? -60 * unit : width + 60 * unit
  egret.y = horizonY + span * (0.55 + random() * 0.3)
  egret.walkPhase = 0
  egret.pause = 0
  egret.strike = 0
  egret.strikeTimer = 3 + random() * 3
}

function sendGulls(count: number): void {
  for (let i = 0; i < count; i += 1) {
    const dir = random() < 0.5 ? 1 : -1
    gulls.push({
      x: dir > 0 ? -40 - i * 50 : width + 40 + i * 50,
      y: horizonY * (0.25 + random() * 0.5),
      vx: dir * (26 + random() * 16) * unit,
      flap: random() * TWO_PI,
      size: (0.7 + random() * 0.5) * unit,
    })
  }
}

// ---------- simulation ----------

function updateCrab(c: Crab, dt: number, pointerOn: boolean): void {
  const s = crabScale(c)
  const pd = pointerOn ? Math.hypot(c.x - pointerX, c.y - pointerY) : Infinity
  const threat =
    pd < 46 * unit * depthScale(c.y) + 18 * unit ||
    egretNear(c.x, c.y, 1) ||
    flooded(c.by)

  switch (c.state) {
    case 'out': {
      if (threat) {
        scare(c)
        return
      }
      // Waving display.
      if (c.waveTime > 0) {
        c.waveTime -= dt
        c.wave = Math.min(1, c.wave + dt * 3)
        c.wavePhase += dt * c.waveRate
      } else {
        c.wave = Math.max(0, c.wave - dt * 2)
      }
      // Look toward the pointer when it is near, else drift.
      const targetLook =
        pointerOn && pd < 260 * unit
          ? clamp((pointerX - c.x) / (60 * unit), -1, 1)
          : Math.sin(clock * 0.3 + c.walkPhase) * 0.4
      c.lookX += (targetLook - c.lookX) * Math.min(1, dt * 4)

      if (c.moving && c.waveTime <= 0) {
        const dx = c.tx - c.x
        const dy = c.ty - c.y
        const d = Math.hypot(dx, dy)
        const speed = 24 * unit * depthScale(c.y)
        if (d < 2) {
          c.moving = false
          c.pause = 1.5 + random() * 4
        } else {
          c.x += (dx / d) * speed * dt
          c.y += (dy / d) * speed * dt * 0.7
          c.walkPhase += dt * 14
        }
      } else {
        c.pause -= dt
        // Feeding: the small claw dabs mud to the mouth and leaves pellets.
        c.feed += dt * 5
        c.pelletTimer -= dt
        if (c.pelletTimer <= 0 && c.wave < 0.2) {
          c.pelletTimer = 1.6 + random() * 2.4
          dropPellet(c)
        }
        if (c.pause <= 0 && c.waveTime <= 0) {
          if (c.male && random() < 0.35) startWave(c, 2.5 + random() * 3, null)
          else pickTarget(c)
        }
      }
      // Wander too far from home: head back toward the burrow.
      if (Math.hypot(c.x - c.bx, c.y - c.by) > 110 * unit && !c.moving) {
        c.tx = c.bx + (random() - 0.5) * 30 * unit
        c.ty = c.by
        c.moving = true
      }
      // Waving is contagious and the pointer draws a display too.
      if (c.male && c.waveTime <= 0) {
        let chance = 0.03
        if (pointerOn && pd < 190 * unit) chance += 0.9
        for (const o of crabs) {
          if (o === c || o.waveTime <= 0 || o.state !== 'out') continue
          if (Math.hypot(o.x - c.x, o.y - c.y) < 150 * unit) {
            chance += 0.45
            break
          }
        }
        if (random() < chance * dt) startWave(c, 2 + random() * 3, null)
      }
      break
    }
    case 'flee': {
      c.wave = Math.max(0, c.wave - dt * 5)
      const dx = c.bx - c.x
      const dy = c.by - c.y
      const d = Math.hypot(dx, dy)
      const speed = 170 * unit * depthScale(c.y)
      c.walkPhase += dt * 34
      if (d < speed * dt + 1) {
        c.x = c.bx
        c.y = c.by
        c.state = 'hidden'
        c.timer = 3 + random() * 5
        addRipple(c.bx, c.by, 6 * s, false)
      } else {
        c.x += (dx / d) * speed * dt
        c.y += (dy / d) * speed * dt
      }
      break
    }
    case 'hidden': {
      c.wave = 0
      c.timer -= dt
      if (threat) c.timer = Math.max(c.timer, 1.5 + random())
      if (c.timer <= 0) {
        c.state = 'peek'
        c.timer = 1.2 + random() * 1.8
      }
      break
    }
    case 'peek': {
      c.timer -= dt
      if (threat) {
        c.state = 'hidden'
        c.timer = 2 + random() * 3
      } else if (c.timer <= 0) {
        c.state = 'out'
        c.x = c.bx
        c.y = c.by
        c.pause = 0.6 + random()
        c.moving = false
      }
      break
    }
  }
}

function updateEgret(dt: number): void {
  if (!egret.active) {
    egretTimer -= dt
    if (egretTimer <= 0) {
      sendEgret(null)
      egretTimer = 45 + random() * 30
    }
    return
  }
  if (egret.strike > 0) {
    egret.strike = Math.max(0, egret.strike - dt * 2.2)
    if (egret.strike > 0.5 && egret.strike - dt * 2.2 <= 0.5) {
      addRipple(egret.x + egret.dir * 24 * unit, egret.y, 10 * unit, false)
    }
    return
  }
  if (egret.pause > 0) {
    egret.pause -= dt
  } else {
    egret.x += egret.dir * 30 * unit * depthScale(egret.y) * dt
    egret.walkPhase += dt * 3.2
    if (random() < dt * 0.35) egret.pause = 1 + random() * 2.5
  }
  egret.strikeTimer -= dt
  if (egret.strikeTimer <= 0) {
    egret.strike = 1
    egret.strikeTimer = 4 + random() * 5
    egret.pause = 0.8
  }
  if (egret.x < -90 * unit || egret.x > width + 90 * unit) egret.active = false
}

function simulate(dt: number): void {
  clock += dt
  const base = 0.5 - 0.5 * Math.cos((clock / TIDE_PERIOD) * TWO_PI + 2.2)
  tide = base
  surge = Math.max(0, surge - dt * 0.18)
  waterY = horizonY + span * (0.08 + 0.27 * tide + 0.14 * surge)

  const pointerOn = pointerActive()
  for (const c of crabs) updateCrab(c, dt, pointerOn)
  updateEgret(dt)

  for (let i = pellets.length - 1; i >= 0; i -= 1) {
    const p = pellets[i]
    if (!p) continue
    p.age += dt
    // The tide washes pellets away; old ones crumble.
    if (p.y < waterY + 2 * unit || p.age > 90) pellets.splice(i, 1)
  }
  for (let i = ripples.length - 1; i >= 0; i -= 1) {
    const r = ripples[i]
    if (!r) continue
    r.age += dt
    if (r.age >= r.life) ripples.splice(i, 1)
  }
  gullTimer -= dt
  if (gullTimer <= 0) {
    gullTimer = 18 + random() * 20
    sendGulls(1 + Math.floor(random() * 3))
  }
  for (let i = gulls.length - 1; i >= 0; i -= 1) {
    const g = gulls[i]
    if (!g) continue
    g.x += g.vx * dt
    g.flap += dt * 5
    g.y += Math.sin(g.flap * 0.3) * 4 * dt
    if (g.x < -120 || g.x > width + 120) gulls.splice(i, 1)
  }
}

// ---------- drawing ----------

function buildBackground(): void {
  const canvas = document.createElement('canvas')
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const g = canvas.getContext('2d')
  if (!g) return
  g.setTransform(ratio, 0, 0, ratio, 0, 0)

  // Sunset sky.
  const sky = g.createLinearGradient(0, 0, 0, horizonY)
  sky.addColorStop(0, '#2a2552')
  sky.addColorStop(0.4, '#6c3d70')
  sky.addColorStop(0.75, '#d8696a')
  sky.addColorStop(1, '#ffc27a')
  g.fillStyle = sky
  g.fillRect(0, 0, width, horizonY + 1)

  // Sun glow and disc sitting on the horizon.
  const glow = g.createRadialGradient(
    sunX,
    sunY,
    sunR * 0.4,
    sunX,
    sunY,
    sunR * 7,
  )
  glow.addColorStop(0, 'rgba(255, 228, 160, 0.75)')
  glow.addColorStop(0.3, 'rgba(255, 170, 110, 0.28)')
  glow.addColorStop(1, 'rgba(255, 140, 110, 0)')
  g.fillStyle = glow
  g.fillRect(0, 0, width, horizonY)
  g.fillStyle = '#fff0c2'
  g.beginPath()
  g.arc(sunX, sunY, sunR, 0, TWO_PI)
  g.fill()

  // Thin cloud streaks lit from below.
  for (let i = 0; i < 7; i += 1) {
    const cy = horizonY * (0.18 + random() * 0.6)
    const cx = random() * width
    const len = (120 + random() * 260) * unit
    const grad = g.createLinearGradient(cx - len, 0, cx + len, 0)
    grad.addColorStop(0, 'rgba(255, 170, 150, 0)')
    grad.addColorStop(0.5, `rgba(255, 180, 150, ${0.18 + random() * 0.2})`)
    grad.addColorStop(1, 'rgba(255, 170, 150, 0)')
    g.fillStyle = grad
    g.beginPath()
    g.ellipse(cx, cy, len, (2 + random() * 4) * unit, 0, 0, TWO_PI)
    g.fill()
  }

  // Distant mangrove headlands.
  g.fillStyle = '#3a2a45'
  for (const right of [false, true]) {
    const reach = width * (right ? 0.22 : 0.3)
    const steps = 18
    g.beginPath()
    g.moveTo(right ? width : 0, horizonY + 1)
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps
      const x = right ? width - reach * t : reach * t
      const bumps = (Math.sin(i * 2.3 + (right ? 1 : 0)) * 0.5 + 0.5) * 5
      const h = (16 + bumps) * unit * Math.pow(1 - t, 0.7)
      g.lineTo(x, horizonY - h)
    }
    g.lineTo(right ? width - reach : reach, horizonY + 1)
    g.closePath()
    g.fill()
  }

  // The mudflat.
  const mud = g.createLinearGradient(0, horizonY, 0, height)
  mud.addColorStop(0, '#8a5c58')
  mud.addColorStop(0.25, '#76504a')
  mud.addColorStop(0.7, '#5a3d33')
  mud.addColorStop(1, '#3f2a22')
  g.fillStyle = mud
  g.fillRect(0, horizonY, width, height - horizonY)

  // Sun path reflected on the wet flat, built from soft stacked layers.
  for (let layer = 0; layer < 7; layer += 1) {
    const widen = 0.5 + layer * 0.45
    const path = g.createLinearGradient(0, horizonY, 0, height)
    path.addColorStop(0, 'rgba(255, 200, 140, 0.09)')
    path.addColorStop(1, 'rgba(255, 170, 120, 0.01)')
    g.fillStyle = path
    g.beginPath()
    g.moveTo(sunX - sunR * widen * 0.6, horizonY)
    g.lineTo(sunX + sunR * widen * 0.6, horizonY)
    g.lineTo(sunX + sunR * widen * 2.6, height)
    g.lineTo(sunX - sunR * widen * 2.6, height)
    g.closePath()
    g.fill()
  }

  // Ripple marks left by the last tide.
  g.lineWidth = Math.max(1, unit)
  for (let i = 0; i < 46; i += 1) {
    const y = horizonY + span * (0.12 + random() * 0.88)
    const s = depthScale(y)
    const x0 = random() * width
    const len = (40 + random() * 140) * unit * s
    g.strokeStyle = `rgba(${random() < 0.5 ? '40, 24, 20' : '200, 150, 130'}, ${0.12 + random() * 0.12})`
    g.beginPath()
    for (let k = 0; k <= 12; k += 1) {
      const x = x0 + (k / 12) * len
      const yy = y + Math.sin(k * 1.4 + i) * 1.6 * s * unit
      if (k === 0) g.moveTo(x, yy)
      else g.lineTo(x, yy)
    }
    g.stroke()
  }

  // Mud specks and a few shells.
  for (let i = 0; i < 700; i += 1) {
    const y = horizonY + span * Math.pow(random(), 0.7)
    const s = depthScale(y)
    g.fillStyle =
      random() < 0.5
        ? `rgba(35, 20, 16, ${0.15 + random() * 0.2})`
        : `rgba(210, 170, 150, ${0.08 + random() * 0.14})`
    g.fillRect(random() * width, y, 1.4 * s * unit, 1 * s * unit)
  }
  for (let i = 0; i < 16; i += 1) {
    const y = horizonY + span * (0.3 + random() * 0.7)
    const s = depthScale(y) * unit
    const x = random() * width
    g.fillStyle = random() < 0.5 ? '#efe0d2' : '#e8c8b8'
    g.beginPath()
    g.ellipse(x, y, 3.2 * s, 2 * s, random() - 0.5, 0, TWO_PI)
    g.fill()
    g.strokeStyle = 'rgba(120, 80, 70, 0.5)'
    g.lineWidth = 0.6 * s
    g.stroke()
  }
  backgroundCanvas = canvas
}

function drawSea(g: CanvasRenderingContext2D): void {
  const steps = Math.max(24, Math.ceil(width / 18))
  g.beginPath()
  g.moveTo(0, horizonY)
  g.lineTo(width, horizonY)
  for (let i = steps; i >= 0; i -= 1) {
    const x = (i / steps) * width
    g.lineTo(x, waterEdge(x))
  }
  g.closePath()
  const sea = g.createLinearGradient(0, horizonY, 0, waterY + 4 * unit)
  sea.addColorStop(0, '#c78a8c')
  sea.addColorStop(0.35, '#8b6f93')
  sea.addColorStop(1, '#a5899f')
  g.fillStyle = sea
  g.fill()

  // Sun glitter on the water.
  const depth = waterY - horizonY
  for (let k = 0; k < 60; k += 1) {
    const t = ((k * 0.6180339) % 1) * 0.96 + 0.02
    const y = horizonY + depth * t
    const spread = sunR * (0.8 + t * 3)
    const x = sunX + Math.sin(k * 12.9898) * spread
    const twinkle = 0.5 + 0.5 * Math.sin(clock * (2 + (k % 5)) + k * 1.7)
    g.fillStyle = `rgba(255, 236, 190, ${0.15 + twinkle * 0.55 * (1 - t * 0.5)})`
    g.fillRect(x, y, (4 + twinkle * 8) * unit * (0.4 + t), Math.max(1, unit))
  }

  // Wet sheen and foam where the tide meets the mud.
  const sheen = g.createLinearGradient(0, waterY, 0, waterY + 46 * unit)
  sheen.addColorStop(0, 'rgba(255, 190, 160, 0.32)')
  sheen.addColorStop(1, 'rgba(255, 190, 160, 0)')
  g.fillStyle = sheen
  g.fillRect(0, waterY - 4 * unit, width, 50 * unit)
  g.strokeStyle = 'rgba(255, 240, 225, 0.55)'
  g.lineWidth = 1.4 * unit
  g.beginPath()
  for (let i = 0; i <= steps; i += 1) {
    const x = (i / steps) * width
    const y = waterEdge(x) + 0.5
    if (i === 0) g.moveTo(x, y)
    else g.lineTo(x, y)
  }
  g.stroke()
}

function drawBurrow(g: CanvasRenderingContext2D, c: Crab): void {
  if (flooded(c.by - 4 * unit)) return
  const s = crabScale(c, c.by)
  g.fillStyle = 'rgba(150, 110, 95, 0.55)'
  g.beginPath()
  g.ellipse(c.bx, c.by - 0.6 * s, 6.5 * s, 2.8 * s, 0, Math.PI, TWO_PI)
  g.fill()
  g.fillStyle = '#26160f'
  g.beginPath()
  g.ellipse(c.bx, c.by, 4.6 * s, 2 * s, 0, 0, TWO_PI)
  g.fill()
}

function drawEyes(
  g: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  s: number,
  rise: number,
  look: number,
  color: string,
): void {
  g.strokeStyle = color
  g.lineWidth = 1.1 * s
  for (const side of [-1, 1]) {
    const bx = x + side * 2.4 * s
    const tx = bx + side * 0.6 * s + look * 0.8 * s
    const ty = baseY - rise
    g.beginPath()
    g.moveTo(bx, baseY)
    g.lineTo(tx, ty)
    g.stroke()
    g.fillStyle = '#1a1414'
    g.beginPath()
    g.arc(tx, ty, 1.3 * s, 0, TWO_PI)
    g.fill()
    g.fillStyle = 'rgba(255, 255, 255, 0.8)'
    g.beginPath()
    g.arc(tx - 0.4 * s + look * 0.3 * s, ty - 0.4 * s, 0.45 * s, 0, TWO_PI)
    g.fill()
  }
}

function drawBigClaw(
  g: CanvasRenderingContext2D,
  c: Crab,
  px: number,
  py: number,
  s: number,
): void {
  const lift = c.wave * (0.5 + 0.5 * Math.sin(c.wavePhase - Math.PI / 2))
  const theta = 0.55 - lift * 2.1
  g.save()
  g.translate(px, py)
  g.scale(c.bigSide, 1)
  g.rotate(theta)
  // Arm.
  g.strokeStyle = c.claw
  g.lineCap = 'round'
  g.lineWidth = 2.6 * s
  g.beginPath()
  g.moveTo(0, 0)
  g.lineTo(6 * s, 0)
  g.stroke()
  // Palm.
  const grad = g.createLinearGradient(6 * s, -4 * s, 16 * s, 4 * s)
  grad.addColorStop(0, c.claw)
  grad.addColorStop(1, '#fff3d6')
  g.fillStyle = grad
  g.beginPath()
  g.ellipse(11 * s, 0, 6 * s, 3.8 * s, 0, 0, TWO_PI)
  g.fill()
  // Fixed finger and the hinged dactyl, which opens a little at the top of
  // each wave.
  const gape = 0.15 + lift * 0.35
  g.beginPath()
  g.moveTo(15 * s, 1 * s)
  g.quadraticCurveTo(19 * s, 2.4 * s, 21 * s, 1.2 * s)
  g.lineTo(15.5 * s, 3 * s)
  g.closePath()
  g.fill()
  g.save()
  g.translate(15 * s, -1.5 * s)
  g.rotate(-gape)
  g.beginPath()
  g.moveTo(0, 0)
  g.quadraticCurveTo(4 * s, -1.8 * s, 6.5 * s, 0.4 * s)
  g.lineTo(0.4 * s, 1.6 * s)
  g.closePath()
  g.fill()
  g.restore()
  g.fillStyle = 'rgba(255, 255, 255, 0.45)'
  g.beginPath()
  g.ellipse(10 * s, -1.6 * s, 3 * s, 1 * s, 0, 0, TWO_PI)
  g.fill()
  g.restore()
}

function drawSmallClaw(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: number,
  s: number,
  t: number,
  color: string,
): void {
  // t in 0..1: 0 = down on the mud, 1 = up at the mouth.
  const tipX = x + side * (8 - t * 5.5) * s
  const tipY = y + (2.5 - t * 6.5) * s
  g.strokeStyle = color
  g.lineWidth = 1.2 * s
  g.beginPath()
  g.moveTo(x + side * 5 * s, y - 1 * s)
  g.lineTo(tipX, tipY)
  g.stroke()
  g.fillStyle = color
  g.beginPath()
  g.arc(tipX, tipY, 1.1 * s, 0, TWO_PI)
  g.fill()
}

function drawCrab(g: CanvasRenderingContext2D, c: Crab): void {
  if (c.state === 'hidden') return
  const s = crabScale(c)
  if (c.state === 'peek') {
    const rise = (1 - clamp(c.timer - 0.5, 0, 1) * 0.3) * 4.5 * s
    drawEyes(g, c.bx, c.by + 0.5 * s, s, rise, c.lookX, c.body)
    return
  }
  const x = c.x
  const y = c.y
  const moving = c.state === 'flee' || c.moving

  g.fillStyle = 'rgba(30, 16, 12, 0.3)'
  g.beginPath()
  g.ellipse(x, y + 2.4 * s, 13 * s, 3 * s, 0, 0, TWO_PI)
  g.fill()

  // Walking legs, four a side.
  g.strokeStyle = c.body
  g.lineWidth = 1.3 * s
  g.lineCap = 'round'
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i += 1) {
      const lift = moving
        ? Math.max(0, Math.sin(c.walkPhase + i * 1.6 + side * 0.8)) * 2 * s
        : 0
      const bx = x + side * 6 * s
      const by = y - 3.5 * s + i * 1.3 * s
      const kx = x + side * (11 + i * 1.1) * s
      const ky = y - 5.5 * s + i * 1.6 * s - lift
      const fx = x + side * (13.5 + i * 1.6) * s
      const fy = y + 2 * s - lift * 0.4
      g.beginPath()
      g.moveTo(bx, by)
      g.lineTo(kx, ky)
      g.lineTo(fx, fy)
      g.stroke()
    }
  }

  // Carapace.
  const bob = moving ? Math.sin(c.walkPhase * 2) * 0.4 * s : 0
  const cy = y - 3.6 * s + bob
  const shell = g.createLinearGradient(x, cy - 5 * s, x, cy + 4 * s)
  shell.addColorStop(0, c.shell)
  shell.addColorStop(1, c.body)
  g.fillStyle = shell
  g.beginPath()
  g.moveTo(x - 8.5 * s, cy - 2.2 * s)
  g.quadraticCurveTo(x, cy - 6.5 * s, x + 8.5 * s, cy - 2.2 * s)
  g.quadraticCurveTo(x + 7 * s, cy + 4 * s, x, cy + 4.2 * s)
  g.quadraticCurveTo(x - 7 * s, cy + 4 * s, x - 8.5 * s, cy - 2.2 * s)
  g.fill()
  g.fillStyle = 'rgba(255, 255, 255, 0.25)'
  g.beginPath()
  g.ellipse(x - 1.5 * s, cy - 2.6 * s, 4 * s, 1.2 * s, -0.1, 0, TWO_PI)
  g.fill()

  drawEyes(g, x, cy - 3.2 * s, s, 5 * s, c.lookX, c.body)

  const dab =
    c.state === 'out' && !c.moving && c.wave < 0.3
      ? Math.max(0, Math.sin(c.feed))
      : 0
  if (c.male) {
    drawSmallClaw(g, x, cy, -c.bigSide, s, dab, c.shell)
    drawBigClaw(g, c, x + c.bigSide * 6.5 * s, cy + 0.5 * s, s)
  } else {
    drawSmallClaw(g, x, cy, -1, s, dab, c.shell)
    drawSmallClaw(
      g,
      x,
      cy,
      1,
      s,
      Math.max(0, Math.sin(c.feed + Math.PI)),
      c.shell,
    )
  }
}

function drawEgret(g: CanvasRenderingContext2D): void {
  if (!egret.active) return
  const s = depthScale(egret.y) * unit * 1.7
  const x = egret.x
  const y = egret.y
  const d = egret.dir

  // Reflection-ish shadow on the wet mud.
  g.fillStyle = 'rgba(30, 16, 12, 0.25)'
  g.beginPath()
  g.ellipse(x, y + 1 * s, 16 * s, 3 * s, 0, 0, TWO_PI)
  g.fill()

  // Legs: alternate stride while walking.
  const stride =
    egret.pause > 0 || egret.strike > 0
      ? 0
      : Math.sin(egret.walkPhase * Math.PI)
  g.strokeStyle = '#1d1a1a'
  g.lineWidth = 1.6 * s
  g.lineCap = 'round'
  const hipX = x
  const hipY = y - 36 * s
  for (const leg of [-1, 1]) {
    const footX = x + leg * stride * 7 * s
    const kneeX = (hipX + footX) / 2 + d * 2 * s
    g.beginPath()
    g.moveTo(hipX, hipY)
    g.lineTo(kneeX, y - 18 * s - Math.max(0, leg * stride) * 3 * s)
    g.lineTo(footX, y)
    g.stroke()
  }

  // Body.
  g.fillStyle = '#f6f2ec'
  g.beginPath()
  g.ellipse(x - d * 2 * s, y - 42 * s, 14 * s, 7.5 * s, d * -0.25, 0, TWO_PI)
  g.fill()
  g.beginPath()
  g.moveTo(x - d * 12 * s, y - 42 * s)
  g.lineTo(x - d * 22 * s, y - 36 * s)
  g.lineTo(x - d * 11 * s, y - 38 * s)
  g.closePath()
  g.fill()

  // S-shaped neck; it uncoils into a strike.
  const k = egret.strike > 0 ? Math.sin(egret.strike * Math.PI) : 0
  const neckX = x + d * 9 * s
  const neckY = y - 46 * s
  const headX = x + d * (12 + k * 14) * s
  const headY = y - (66 - k * 58) * s
  g.strokeStyle = '#f6f2ec'
  g.lineWidth = 3.4 * s
  g.beginPath()
  g.moveTo(neckX, neckY)
  g.bezierCurveTo(
    x + d * (2 + k * 10) * s,
    y - (56 - k * 30) * s,
    x + d * (18 + k * 6) * s,
    y - (58 - k * 40) * s,
    headX,
    headY,
  )
  g.stroke()
  g.fillStyle = '#f6f2ec'
  g.beginPath()
  g.ellipse(headX, headY, 3.6 * s, 2.6 * s, 0, 0, TWO_PI)
  g.fill()
  const billA = k * 1.2
  g.strokeStyle = '#e8b830'
  g.lineWidth = 1.5 * s
  g.beginPath()
  g.moveTo(headX + d * 2.5 * s, headY)
  g.lineTo(
    headX + d * Math.cos(billA) * 13 * s,
    headY + Math.sin(billA) * 13 * s,
  )
  g.stroke()
  g.fillStyle = '#1d1a1a'
  g.beginPath()
  g.arc(headX + d * 1 * s, headY - 0.6 * s, 0.7 * s, 0, TWO_PI)
  g.fill()
}

function drawGulls(g: CanvasRenderingContext2D): void {
  g.strokeStyle = 'rgba(40, 28, 50, 0.75)'
  g.lineCap = 'round'
  for (const gull of gulls) {
    const s = gull.size
    const w = Math.sin(gull.flap) * 4 * s
    g.lineWidth = 1.4 * s
    g.beginPath()
    g.moveTo(gull.x - 10 * s, gull.y - w)
    g.quadraticCurveTo(gull.x - 5 * s, gull.y - 4 * s - w * 0.4, gull.x, gull.y)
    g.quadraticCurveTo(
      gull.x + 5 * s,
      gull.y - 4 * s - w * 0.4,
      gull.x + 10 * s,
      gull.y - w,
    )
    g.stroke()
  }
}

function drawScene(): void {
  const g = context
  if (!g) return
  if (backgroundCanvas) g.drawImage(backgroundCanvas, 0, 0, width, height)
  drawGulls(g)
  drawSea(g)

  for (const p of pellets) {
    const fade = clamp(1 - (p.age - 70) / 20, 0, 1)
    g.fillStyle = `rgba(150, 112, 92, ${0.9 * fade})`
    g.beginPath()
    g.arc(p.x, p.y, p.r, 0, TWO_PI)
    g.fill()
  }
  for (const c of crabs) drawBurrow(g, c)

  for (const r of ripples) {
    const t = r.age / r.life
    g.strokeStyle = r.water
      ? `rgba(255, 240, 225, ${0.6 * (1 - t)})`
      : `rgba(60, 34, 26, ${0.45 * (1 - t)})`
    g.lineWidth = Math.max(1, 1.4 * unit)
    g.beginPath()
    g.ellipse(r.x, r.y, r.max * t, r.max * t * 0.32, 0, 0, TWO_PI)
    g.stroke()
  }

  // Painter's order: crabs and the egret sorted by depth.
  const order: Array<Crab | Egret> = crabs.filter((c) => c.state !== 'hidden')
  if (egret.active) order.push(egret)
  order.sort((a, b) => a.y - b.y)
  for (const item of order) {
    if (item === egret) drawEgret(g)
    else drawCrab(g, item as Crab)
  }

  // Warm vignette.
  const vignette = g.createRadialGradient(
    width / 2,
    height * 0.55,
    Math.min(width, height) * 0.35,
    width / 2,
    height * 0.55,
    Math.max(width, height) * 0.85,
  )
  vignette.addColorStop(0, 'rgba(40, 20, 30, 0)')
  vignette.addColorStop(1, 'rgba(40, 20, 30, 0.45)')
  g.fillStyle = vignette
  g.fillRect(0, 0, width, height)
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
  pointerX = point.x
  pointerY = point.y
  lastPointerMoveTs = performance.now()
}

function handlePointerDown(event: PointerEvent): void {
  if (reducedMotion) return
  const point = canvasPoint(event)
  if (!point) return
  if (point.y < horizonY) {
    // Sky: call in an egret, or a pair of gulls if one is already hunting.
    if (egret.active) sendGulls(2)
    else sendEgret(point.x)
    return
  }
  if (point.y < waterEdge(point.x)) {
    // Water: push a surge up the flat.
    surge = Math.min(1, surge + 0.7)
    addRipple(point.x, point.y, 50 * unit, true)
    return
  }
  // Mud: a thump scatters crabs close by and sets the whole colony waving
  // in time.
  addRipple(point.x, point.y, 70 * unit * depthScale(point.y), false)
  const phase = random() * TWO_PI
  for (const c of crabs) {
    const d = Math.hypot(c.x - point.x, c.y - point.y)
    if (d < 70 * unit) scare(c)
    else if (c.male && c.state === 'out') startWave(c, 4 + random(), phase)
  }
}

// ---------- lifecycle ----------

function resetScene(): void {
  seedState = 20261210
  clock = 0
  surge = 0
  egretTimer = 14
  gullTimer = 3
  crabs.length = 0
  pellets.length = 0
  ripples.length = 0
  gulls.length = 0
  egret.active = false
  const area = width * (height - horizonY)
  const count = clamp(Math.round(area / 30000), 8, 18)
  for (let i = 0; i < count; i += 1) crabs.push(makeCrab(i, count))
  const seconds = reducedMotion ? 22 : 6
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
  unit = clamp(Math.min(width / 900, height / 800), 0.5, 1.6)
  horizonY = height * (portrait ? 0.34 : 0.38)
  span = height - horizonY
  sunX = width * (portrait ? 0.6 : 0.68)
  sunR = 30 * unit
  sunY = horizonY - sunR * 0.35
  flatTop = horizonY + span * 0.14
  waterY = horizonY + span * 0.2
  seedState = 10122026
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
  crabs.length = 0
  pellets.length = 0
  ripples.length = 0
  gulls.length = 0
  egret.active = false
})
</script>

<style scoped>
.fiddler-crab-mudflat {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
