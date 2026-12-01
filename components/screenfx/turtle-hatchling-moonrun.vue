<template>
  <canvas ref="canvasRef" class="turtle-hatchling-moonrun" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A moonlit nesting beach. Every so often a nest in the dry sand starts to
// boil: the sand slumps, grains spray, and a clutch of sea-turtle hatchlings
// scrambles out over several seconds. Each hatchling flipper-walks toward the
// brightest horizon -- the moon's glitter path on the sea -- leaving paired
// flipper tracks, pausing to rest, veering around scuttling ghost crabs. When
// the swash runs up over them they are lifted off the sand and paddle out
// through the breakers until they vanish. Waves wash the lower tracks smooth.
// The pointer is a beachcomber's lantern: hatchlings near it are drawn off
// course toward the light, and find the sea again once it goes still or
// leaves. A click on the dry sand starts a new nest boiling.

type HatchlingState = 'crawl' | 'rest' | 'swim'

interface Hatchling {
  x: number
  y: number
  heading: number
  gait: number
  speed: number
  size: number
  state: HatchlingState
  restFor: number
  stepSide: number
  stepCounter: number
  alpha: number
  bias: number
}

interface Nest {
  x: number
  y: number
  age: number
  clutch: number
  emitted: number
  boilSeconds: number
  emitSeconds: number
}

interface Crab {
  x: number
  y: number
  dir: number
  speed: number
  pause: number
  run: number
  leg: number
}

interface Grain {
  x: number
  y: number
  vx: number
  vy: number
  life: number
}

interface Star {
  x: number
  y: number
  r: number
  twinkle: number
}

interface Blade {
  x: number
  baseY: number
  length: number
  lean: number
  phase: number
  seedHead: boolean
}

const TWO_PI = Math.PI * 2
const WAVE_PERIOD = 8.5
const TRACK_SCALE = 0.5
const TRACK_FADE_INTERVAL = 0.4
const LIGHT_MEMORY_MS = 2600
const CLICK_COOLDOWN_MS = 900
const MAX_NESTS = 3

let context: CanvasRenderingContext2D | null = null
let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null
let animationFrameId: number | null = null
let lastFrameTs = 0
let clock = 0
let width = 1
let height = 1
let scale = 1
let reducedMotion = false
let horizonY = 1
let shoreY = 1
let runupSpan = 1
let duneY = 1
let moonX = 1
let moonY = 1
let maxHatchlings = 160
let nextNestAt = 0
let nextCrabAt = 0
let trackFadeTimer = 0
let lastClickTs = 0
let pointerX = -1
let pointerY = -1
let lastPointerMoveTs = 0
let seedState = 1

let backgroundCanvas: HTMLCanvasElement | null = null
let trackCanvas: HTMLCanvasElement | null = null

const hatchlings: Hatchling[] = []
const nests: Nest[] = []
const crabs: Crab[] = []
const grains: Grain[] = []
const stars: Star[] = []
const blades: Blade[] = []

function random(): number {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296
  return seedState / 4294967296
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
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

function angleDelta(from: number, to: number): number {
  let d = to - from
  while (d > Math.PI) d -= TWO_PI
  while (d < -Math.PI) d += TWO_PI
  return d
}

// ---------- the sea's edge ----------

function waveIndex(seconds: number): number {
  return Math.floor(seconds / WAVE_PERIOD)
}

// 0 at slack low water, rising quickly to 1 at full run-up, then a slower
// backwash returning to 0 before the next wave arrives.
function runupProfile(seconds: number): number {
  const p = (seconds % WAVE_PERIOD) / WAVE_PERIOD
  if (p < 0.32) {
    const u = p / 0.32
    return 1 - (1 - u) * (1 - u)
  }
  const u = (p - 0.32) / 0.68
  return (1 - u) * (1 - u) * (1 + 2 * u)
}

function waveStrength(seconds: number): number {
  const k = waveIndex(seconds)
  const set = 0.5 + 0.5 * Math.sin(k * 0.9)
  return 0.45 + 0.35 * hash(k) + 0.25 * set
}

function edgeAt(x: number, seconds: number, profile?: number): number {
  const k = waveIndex(seconds)
  const prof = profile ?? runupProfile(seconds)
  const reach = runupSpan * waveStrength(seconds) * prof
  const lace =
    (Math.sin(x * 0.011 + k * 1.7) * 9 +
      Math.sin(x * 0.037 + seconds * 0.6 + k) * 4 +
      Math.sin(x * 0.093 - seconds * 1.1) * 1.6) *
    scale *
    (0.35 + prof)
  return shoreY + reach + lace
}

function isRising(seconds: number): boolean {
  return (seconds % WAVE_PERIOD) / WAVE_PERIOD < 0.32
}

// ---------- static layers ----------

function softLight(
  target: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
): void {
  if (radius <= 0 || alpha <= 0) return
  const g = target.createRadialGradient(x, y, 0, x, y, radius)
  g.addColorStop(0, `rgba(${color}, ${alpha})`)
  g.addColorStop(0.4, `rgba(${color}, ${alpha * 0.45})`)
  g.addColorStop(1, `rgba(${color}, 0)`)
  target.fillStyle = g
  target.beginPath()
  target.arc(x, y, radius, 0, TWO_PI)
  target.fill()
}

function buildBackground(): void {
  backgroundCanvas = makeCanvas(width, height)
  const bg = backgroundCanvas.getContext('2d')
  if (!bg) return
  const saved = seedState
  seedState = 4111

  const sky = bg.createLinearGradient(0, 0, 0, horizonY)
  sky.addColorStop(0, '#050a1c')
  sky.addColorStop(0.6, '#0e1b3a')
  sky.addColorStop(1, '#22345e')
  bg.fillStyle = sky
  bg.fillRect(0, 0, width, horizonY + 1)

  softLight(bg, moonX, moonY, 240 * scale, '150, 175, 230', 0.22)
  softLight(bg, moonX, moonY, 70 * scale, '220, 230, 255', 0.35)
  const moonR = 26 * scale
  const disc = bg.createRadialGradient(
    moonX - moonR * 0.3,
    moonY - moonR * 0.3,
    moonR * 0.1,
    moonX,
    moonY,
    moonR,
  )
  disc.addColorStop(0, '#fffbe8')
  disc.addColorStop(1, '#dcdcc8')
  bg.fillStyle = disc
  bg.beginPath()
  bg.arc(moonX, moonY, moonR, 0, TWO_PI)
  bg.fill()
  bg.fillStyle = 'rgba(150, 150, 135, 0.28)'
  for (let i = 0; i < 6; i += 1) {
    const a = random() * TWO_PI
    const d = random() * moonR * 0.6
    bg.beginPath()
    bg.arc(
      moonX + Math.cos(a) * d,
      moonY + Math.sin(a) * d,
      moonR * (0.1 + random() * 0.16),
      0,
      TWO_PI,
    )
    bg.fill()
  }

  const sea = bg.createLinearGradient(0, horizonY, 0, shoreY + runupSpan)
  sea.addColorStop(0, '#1c2c52')
  sea.addColorStop(0.5, '#132244')
  sea.addColorStop(1, '#0d1a33')
  bg.fillStyle = sea
  bg.fillRect(0, horizonY, width, shoreY + runupSpan - horizonY)
  bg.fillStyle = 'rgba(200, 215, 255, 0.25)'
  bg.fillRect(0, horizonY, width, Math.max(1, scale))

  const sandTop = shoreY - 6 * scale
  const sand = bg.createLinearGradient(0, sandTop, 0, height)
  sand.addColorStop(0, '#4b4f5e')
  sand.addColorStop(0.35, '#5d5a5c')
  sand.addColorStop(1, '#3b3534')
  bg.fillStyle = sand
  bg.fillRect(0, sandTop, width, height - sandTop)
  // Moonlight falls more brightly on the sand beneath the moon.
  const wash = bg.createRadialGradient(
    moonX,
    shoreY,
    0,
    moonX,
    shoreY,
    Math.max(width, height) * 0.7,
  )
  wash.addColorStop(0, 'rgba(190, 200, 230, 0.16)')
  wash.addColorStop(1, 'rgba(190, 200, 230, 0)')
  bg.fillStyle = wash
  bg.fillRect(0, sandTop, width, height - sandTop)

  // Grain texture and a few shells and bits of wrack.
  const grainCount = Math.round((width * (height - sandTop)) / 260)
  for (let i = 0; i < grainCount; i += 1) {
    const light = random() > 0.5
    bg.fillStyle = light
      ? `rgba(220, 220, 235, ${0.04 + random() * 0.08})`
      : `rgba(10, 10, 16, ${0.05 + random() * 0.1})`
    const gx = random() * width
    const gy = sandTop + random() * (height - sandTop)
    bg.fillRect(gx, gy, 1.2, 1.2)
  }
  // Wind ripples in the dry sand.
  bg.strokeStyle = 'rgba(15, 15, 22, 0.16)'
  bg.lineWidth = Math.max(1, scale)
  const dryTop = shoreY + runupSpan * 1.25
  for (let r = 0; r < 26; r += 1) {
    const ry = dryTop + random() * (height - dryTop)
    const rx = random() * width
    const len = (40 + random() * 90) * scale
    bg.beginPath()
    for (let s = 0; s <= 10; s += 1) {
      const px = rx + (s / 10) * len
      const py = ry + Math.sin(s * 0.8 + r) * 2.5 * scale
      if (s === 0) bg.moveTo(px, py)
      else bg.lineTo(px, py)
    }
    bg.stroke()
  }
  for (let i = 0; i < 14; i += 1) {
    const sx = random() * width
    const sy = shoreY + runupSpan * (1.1 + random() * 0.6)
    bg.fillStyle = `rgba(230, 220, 210, ${0.35 + random() * 0.3})`
    bg.beginPath()
    bg.ellipse(
      sx,
      sy,
      (2 + random() * 3) * scale,
      (1.4 + random() * 1.6) * scale,
      random() * Math.PI,
      0,
      TWO_PI,
    )
    bg.fill()
  }
  bg.strokeStyle = 'rgba(25, 22, 18, 0.55)'
  bg.lineWidth = Math.max(1, 1.6 * scale)
  for (let i = 0; i < 5; i += 1) {
    const wx = random() * width
    const wy = shoreY + runupSpan * (1.05 + random() * 0.2)
    bg.beginPath()
    bg.moveTo(wx, wy)
    bg.quadraticCurveTo(
      wx + 20 * scale,
      wy - 6 * scale,
      wx + (40 + random() * 30) * scale,
      wy + 2 * scale,
    )
    bg.stroke()
  }

  stars.length = 0
  const starCount = Math.round(Math.min(220, (width * horizonY) / 2600))
  for (let i = 0; i < starCount; i += 1) {
    const x = random() * width
    const y = random() * horizonY * 0.92
    if (Math.hypot(x - moonX, y - moonY) < 90 * scale) continue
    stars.push({
      x,
      y,
      r: (0.4 + random() * 1.1) * scale,
      twinkle: random() * TWO_PI,
    })
  }

  blades.length = 0
  const bladeCount = Math.round(Math.max(30, Math.min(110, width / 14)))
  for (let i = 0; i < bladeCount; i += 1) {
    const x = random() * width
    blades.push({
      x,
      baseY: duneY + duneProfile(x) + (4 + random() * 10) * scale,
      length: (26 + random() * 46) * scale,
      lean: (random() - 0.5) * 0.5,
      phase: random() * TWO_PI,
      seedHead: random() < 0.35,
    })
  }
  seedState = saved
}

function duneProfile(x: number): number {
  return (
    Math.sin(x * 0.006 + 0.7) * 14 * scale +
    Math.sin(x * 0.017 + 2.1) * 6 * scale
  )
}

function resetTracks(): void {
  trackCanvas = makeCanvas(width * TRACK_SCALE, height * TRACK_SCALE)
}

function stampTrack(x: number, y: number, heading: number, side: number) {
  const t = trackCanvas?.getContext('2d')
  if (!t) return
  const nx = -Math.sin(heading)
  const ny = Math.cos(heading)
  const offset = 3.4 * scale * side
  const px = (x + nx * offset) * TRACK_SCALE
  const py = (y + ny * offset) * TRACK_SCALE
  t.fillStyle = 'rgba(14, 12, 16, 0.3)'
  t.beginPath()
  t.ellipse(
    px,
    py,
    1.3 * scale * TRACK_SCALE + 0.4,
    0.6 * scale * TRACK_SCALE + 0.3,
    heading + side * 0.6,
    0,
    TWO_PI,
  )
  t.fill()
}

function fadeTracks(amount: number): void {
  const t = trackCanvas?.getContext('2d')
  if (!t || !trackCanvas) return
  t.save()
  t.globalCompositeOperation = 'destination-out'
  t.fillStyle = `rgba(0, 0, 0, ${amount})`
  t.fillRect(0, 0, trackCanvas.width, trackCanvas.height)
  t.restore()
}

function washTracks(seconds: number): void {
  const t = trackCanvas?.getContext('2d')
  if (!t) return
  t.save()
  t.globalCompositeOperation = 'destination-out'
  t.fillStyle = 'rgba(0, 0, 0, 0.18)'
  t.beginPath()
  t.moveTo(0, 0)
  for (let x = 0; x <= width + 24; x += 24) {
    t.lineTo(x * TRACK_SCALE, edgeAt(x, seconds) * TRACK_SCALE)
  }
  t.lineTo(width * TRACK_SCALE, 0)
  t.closePath()
  t.fill()
  t.restore()
}

// ---------- life on the beach ----------

function startNest(x: number, y: number, quick: boolean): void {
  if (nests.length >= MAX_NESTS) nests.shift()
  nests.push({
    x,
    y,
    age: 0,
    clutch: Math.round(28 + random() * 36),
    emitted: 0,
    boilSeconds: quick ? 1.2 : 3 + random() * 2,
    emitSeconds: 7 + random() * 6,
  })
}

function autoNestSpot(): { x: number; y: number } {
  const top = shoreY + runupSpan * 1.6
  const bottom = duneY - 10 * scale
  return {
    x: width * (0.12 + random() * 0.76),
    y: top + random() * Math.max(10, bottom - top),
  }
}

function spawnHatchling(nest: Nest): void {
  if (hatchlings.length >= maxHatchlings) return
  const a = random() * TWO_PI
  const d = random() * 10 * scale
  hatchlings.push({
    x: nest.x + Math.cos(a) * d,
    y: nest.y + Math.sin(a) * d * 0.6,
    heading: -Math.PI / 2 + (random() - 0.5) * 2.2,
    gait: random() * TWO_PI,
    speed: (22 + random() * 16) * scale,
    size: (5 + random() * 1.6) * scale,
    state: 'crawl',
    restFor: 0,
    stepSide: 1,
    stepCounter: 0,
    alpha: 1,
    bias: (random() - 0.5) * 1.1,
  })
  for (let i = 0; i < 4; i += 1) {
    grains.push({
      x: nest.x,
      y: nest.y,
      vx: (random() - 0.5) * 60 * scale,
      vy: -(20 + random() * 50) * scale,
      life: 0.5 + random() * 0.4,
    })
  }
}

function stepNests(dt: number, seconds: number): void {
  if (seconds >= nextNestAt) {
    const spot = autoNestSpot()
    startNest(spot.x, spot.y, false)
    nextNestAt = seconds + 26 + random() * 18
  }
  let write = 0
  for (const nest of nests) {
    nest.age += dt
    if (nest.age < nest.boilSeconds) {
      if (random() < dt * 14) {
        grains.push({
          x: nest.x + (random() - 0.5) * 14 * scale,
          y: nest.y + (random() - 0.5) * 6 * scale,
          vx: (random() - 0.5) * 30 * scale,
          vy: -(10 + random() * 25) * scale,
          life: 0.4 + random() * 0.3,
        })
      }
    } else {
      const u = Math.min(1, (nest.age - nest.boilSeconds) / nest.emitSeconds)
      // Hatchlings leave in pulses, the way real clutches erupt.
      const pulse = 0.5 + 0.5 * Math.sin(nest.age * 2.3)
      const shaped = Math.min(1, u + pulse * 0.08 * (1 - u))
      const target = Math.floor(nest.clutch * shaped)
      while (nest.emitted < target) {
        spawnHatchling(nest)
        nest.emitted += 1
      }
    }
    if (nest.age > nest.boilSeconds + nest.emitSeconds + 30) continue
    nests[write] = nest
    write += 1
  }
  nests.length = write
}

function stepCrabs(dt: number, seconds: number): void {
  if (seconds >= nextCrabAt && crabs.length < 2) {
    const dir = random() < 0.5 ? 1 : -1
    crabs.push({
      x: dir > 0 ? -30 * scale : width + 30 * scale,
      y: shoreY + runupSpan * (1.15 + random() * 0.9),
      dir,
      speed: (110 + random() * 80) * scale,
      pause: 0,
      run: 0.6 + random() * 1.2,
      leg: 0,
    })
    nextCrabAt = seconds + 14 + random() * 16
  }
  let write = 0
  for (const crab of crabs) {
    if (crab.pause > 0) {
      crab.pause -= dt
      if (crab.pause <= 0) crab.run = 0.4 + random() * 1.3
    } else {
      crab.x += crab.dir * crab.speed * dt
      crab.leg += dt * 30
      crab.run -= dt
      if (crab.run <= 0) crab.pause = 0.5 + random() * 1.6
    }
    if (crab.x < -60 * scale || crab.x > width + 60 * scale) continue
    crabs[write] = crab
    write += 1
  }
  crabs.length = write
}

function lightActive(): boolean {
  return (
    pointerX >= 0 && performance.now() - lastPointerMoveTs < LIGHT_MEMORY_MS
  )
}

function stepHatchlings(dt: number, seconds: number): void {
  const lit = lightActive()
  const lightReach = Math.max(width, height) * 0.42
  let write = 0
  for (const h of hatchlings) {
    const edge = edgeAt(h.x, seconds)
    if (h.state !== 'swim' && h.y < edge) {
      h.state = 'swim'
      h.heading = -Math.PI / 2 + (random() - 0.5) * 0.6
    }

    if (h.state === 'swim') {
      const backwash = isRising(seconds) ? -0.6 : 1.4
      h.gait += dt * 9
      h.y -= (14 * scale + backwash * 16 * scale) * dt
      h.x += Math.sin(h.gait * 0.3 + h.bias * 6) * 6 * scale * dt
      if (h.y < shoreY - (shoreY - horizonY) * 0.08) h.alpha -= dt * 0.35
      h.size = Math.max(1.6 * scale, h.size - dt * 0.35 * scale)
      if (h.alpha <= 0) continue
      hatchlings[write] = h
      write += 1
      continue
    }

    if (h.state === 'rest') {
      h.restFor -= dt
      if (h.restFor <= 0) h.state = 'crawl'
    } else {
      // Head for the brightest horizon: the moon's path on the water.
      const seaX = h.x + (moonX - h.x) * 0.25
      let desired = Math.atan2(edge - 40 * scale - h.y, seaX - h.x) + h.bias
      if (lit) {
        const dx = pointerX - h.x
        const dy = pointerY - h.y
        const dist = Math.hypot(dx, dy)
        if (dist < lightReach) {
          const pull = 1 - dist / lightReach
          const toLight = Math.atan2(dy, dx)
          if (dist < 18 * scale) {
            desired = toLight + Math.PI / 2 + Math.sin(seconds + h.bias * 9)
          } else {
            desired += angleDelta(desired, toLight) * Math.min(1, pull * 1.6)
          }
        }
      }
      for (const crab of crabs) {
        const dx = h.x - crab.x
        const dy = h.y - crab.y
        const dist = Math.hypot(dx, dy)
        const fear = 70 * scale
        if (dist < fear) {
          const away = Math.atan2(dy, dx)
          desired += angleDelta(desired, away) * (1 - dist / fear)
        }
      }
      const turn = angleDelta(h.heading, desired)
      h.heading +=
        Math.sign(turn) * Math.min(Math.abs(turn), dt * 2.4) +
        (random() - 0.5) * dt * 1.5
      h.gait += dt * 7.5
      const stroke = Math.max(0, Math.sin(h.gait))
      const v = h.speed * (0.25 + 0.95 * stroke)
      h.x += Math.cos(h.heading) * v * dt
      h.y += Math.sin(h.heading) * v * dt
      h.stepCounter += v * dt
      if (h.stepCounter > 4.2 * scale) {
        h.stepCounter = 0
        h.stepSide = -h.stepSide
        stampTrack(h.x, h.y, h.heading, h.stepSide)
      }
      if (random() < dt * 0.07) {
        h.state = 'rest'
        h.restFor = 0.5 + random() * 1.4
      }
      h.x = Math.max(-10, Math.min(width + 10, h.x))
      h.y = Math.min(height + 10, h.y)
    }
    hatchlings[write] = h
    write += 1
  }
  hatchlings.length = write
}

function stepGrains(dt: number): void {
  let write = 0
  for (const g of grains) {
    g.life -= dt
    if (g.life <= 0) continue
    g.vy += 160 * scale * dt
    g.x += g.vx * dt
    g.y += g.vy * dt
    grains[write] = g
    write += 1
  }
  grains.length = write
}

// ---------- input ----------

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
  const now = performance.now()
  if (now - lastClickTs < CLICK_COOLDOWN_MS) return
  lastClickTs = now
  const minY = shoreY + runupSpan * 1.3
  const y = Math.max(minY, Math.min(duneY - 6 * scale, point.y))
  startNest(point.x, y, true)
}

// ---------- drawing ----------

function drawSky(seconds: number): void {
  if (!context) return
  for (const s of stars) {
    const a = 0.45 + 0.4 * Math.sin(seconds * 1.7 + s.twinkle * 3)
    context.fillStyle = `rgba(225, 232, 255, ${a})`
    context.fillRect(s.x, s.y, s.r, s.r)
  }
}

function drawSea(seconds: number): void {
  if (!context) return
  context.save()
  context.globalCompositeOperation = 'lighter'
  // The moon's glitter path, widening toward the shore.
  const span = shoreY + runupSpan - horizonY
  for (let i = 0; i < 90; i += 1) {
    const u = hash(i * 3.1)
    const y = horizonY + 2 + u * u * span
    const spread = (10 + u * u * 120) * scale
    const drift = Math.sin(seconds * (0.6 + hash(i) * 1.3) + i) * spread
    const x = moonX + drift * (hash(i * 7.7) > 0.5 ? 1 : -1)
    const flicker = Math.max(0, Math.sin(seconds * (2 + hash(i) * 4) + i * 2))
    const len = (3 + u * 22) * scale
    context.fillStyle = `rgba(230, 235, 255, ${0.08 + flicker * 0.4})`
    context.fillRect(x - len / 2, y, len, Math.max(1, (0.6 + u) * scale))
  }
  // Breaker lines rolling in from the sandbar.
  for (let b = 0; b < 3; b += 1) {
    const phase = (((seconds / WAVE_PERIOD + b / 3) % 1) + 1) % 1
    const y = horizonY + span * (0.38 + phase * 0.5)
    const alpha = Math.sin(phase * Math.PI) * 0.35
    context.strokeStyle = `rgba(210, 225, 255, ${alpha})`
    context.lineWidth = (1 + phase * 2.5) * scale
    context.beginPath()
    for (let x = -10; x <= width + 20; x += 20) {
      const yy =
        y + Math.sin(x * 0.012 + b * 2 + seconds * 0.3) * 4 * scale * phase
      if (x === -10) context.moveTo(x, yy)
      else context.lineTo(x, yy)
    }
    context.stroke()
  }
  context.restore()
}

function drawWetSand(seconds: number): void {
  if (!context) return
  // The band of dark, shining sand the last wave reached.
  context.fillStyle = 'rgba(20, 26, 44, 0.42)'
  context.beginPath()
  context.moveTo(0, shoreY - 10 * scale)
  for (let x = 0; x <= width + 24; x += 24) {
    context.lineTo(x, edgeAt(x, seconds, 1) + 4 * scale)
  }
  context.lineTo(width, shoreY - 10 * scale)
  context.closePath()
  context.fill()
  context.save()
  context.globalCompositeOperation = 'lighter'
  const shine = context.createLinearGradient(
    moonX - 160 * scale,
    0,
    moonX + 160 * scale,
    0,
  )
  shine.addColorStop(0, 'rgba(180, 195, 240, 0)')
  shine.addColorStop(0.5, 'rgba(180, 195, 240, 0.14)')
  shine.addColorStop(1, 'rgba(180, 195, 240, 0)')
  context.fillStyle = shine
  context.fill()
  context.restore()
}

function drawSwash(seconds: number): void {
  if (!context) return
  const prof = runupProfile(seconds)
  context.fillStyle = `rgba(40, 62, 104, ${0.55 + 0.2 * prof})`
  context.beginPath()
  context.moveTo(0, shoreY - 20 * scale)
  const points: number[] = []
  for (let x = 0; x <= width + 16; x += 16) {
    const y = edgeAt(x, seconds)
    points.push(x, y)
    context.lineTo(x, y)
  }
  context.lineTo(width, shoreY - 20 * scale)
  context.closePath()
  context.fill()
  // Lacy foam along the leading edge, thick on the run-up, thinning on the
  // backwash.
  const foam = isRising(seconds) ? 0.75 : 0.25 + 0.4 * prof
  context.strokeStyle = `rgba(235, 242, 255, ${foam})`
  context.lineWidth = (1.2 + 2.2 * prof) * scale
  context.beginPath()
  for (let i = 0; i < points.length; i += 2) {
    const x = points[i] ?? 0
    const y = points[i + 1] ?? 0
    if (i === 0) context.moveTo(x, y)
    else context.lineTo(x, y)
  }
  context.stroke()
  context.fillStyle = `rgba(235, 242, 255, ${foam * 0.5})`
  for (let i = 0; i < points.length; i += 2) {
    const x = (points[i] ?? 0) + Math.sin(i * 1.3 + seconds) * 6 * scale
    const y = (points[i + 1] ?? 0) - (3 + hash(i) * 10) * scale
    context.beginPath()
    context.arc(x, y, (0.8 + hash(i + 3) * 1.8) * scale, 0, TWO_PI)
    context.fill()
  }
}

function drawNests(): void {
  if (!context) return
  for (const nest of nests) {
    const r = 16 * scale
    const settle = Math.min(1, nest.age / Math.max(0.1, nest.boilSeconds))
    const fade =
      1 -
      Math.max(
        0,
        Math.min(1, (nest.age - nest.boilSeconds - nest.emitSeconds) / 30),
      )
    context.fillStyle = `rgba(18, 15, 18, ${0.5 * settle * fade})`
    context.beginPath()
    context.ellipse(
      nest.x,
      nest.y,
      r * (0.6 + 0.5 * settle),
      r * 0.45 * (0.6 + 0.5 * settle),
      0,
      0,
      TWO_PI,
    )
    context.fill()
    context.strokeStyle = `rgba(200, 200, 215, ${0.22 * settle * fade})`
    context.lineWidth = Math.max(1, 1.4 * scale)
    context.beginPath()
    context.ellipse(
      nest.x,
      nest.y + 2 * scale,
      r * 1.15,
      r * 0.55,
      0,
      Math.PI * 0.05,
      Math.PI * 0.95,
    )
    context.stroke()
  }
  context.fillStyle = 'rgba(190, 185, 190, 0.8)'
  for (const g of grains) {
    context.fillRect(g.x, g.y, 1.4 * scale, 1.4 * scale)
  }
}

function drawCrab(crab: Crab): void {
  if (!context) return
  const s = 7 * scale
  context.save()
  context.translate(crab.x, crab.y)
  context.fillStyle = 'rgba(0, 0, 0, 0.25)'
  context.beginPath()
  context.ellipse(0, s * 0.8, s * 1.4, s * 0.4, 0, 0, TWO_PI)
  context.fill()
  context.strokeStyle = 'rgba(205, 200, 190, 0.85)'
  context.lineWidth = Math.max(1, 1.1 * scale)
  for (let side = -1; side <= 1; side += 2) {
    for (let k = 0; k < 4; k += 1) {
      const swing = crab.pause > 0 ? 0 : Math.sin(crab.leg + k * 1.4) * 0.35
      const ax = side * s * 0.6
      const ay = -s * 0.2 + k * s * 0.22
      const bx = side * s * (1.4 + 0.15 * k)
      const by = ay + s * (0.3 + swing)
      context.beginPath()
      context.moveTo(ax, ay)
      context.lineTo(bx, by - s * 0.3)
      context.lineTo(bx + side * s * 0.25, by + s * 0.35)
      context.stroke()
    }
  }
  context.fillStyle = 'rgba(214, 208, 196, 0.95)'
  context.beginPath()
  context.ellipse(0, 0, s, s * 0.7, 0, 0, TWO_PI)
  context.fill()
  context.fillStyle = '#121014'
  context.fillRect(-s * 0.45, -s * 0.95, s * 0.22, s * 0.32)
  context.fillRect(s * 0.23, -s * 0.95, s * 0.22, s * 0.32)
  context.restore()
}

function drawHatchling(h: Hatchling): void {
  if (!context) return
  const s = h.size
  context.save()
  context.translate(h.x, h.y)
  context.rotate(h.heading + Math.PI / 2)
  context.globalAlpha = Math.max(0, h.alpha)
  const swimming = h.state === 'swim'
  const crawling = h.state === 'crawl'
  if (!swimming) {
    context.fillStyle = 'rgba(0, 0, 0, 0.3)'
    context.beginPath()
    context.ellipse(s * 0.25, s * 0.35, s * 0.75, s, 0, 0, TWO_PI)
    context.fill()
  }
  // Fore-flippers row together, hind flippers paddle.
  const row = crawling || swimming ? Math.sin(h.gait) : 0.2
  context.fillStyle = swimming ? 'rgba(28, 34, 48, 0.9)' : '#1d1a1c'
  for (let side = -1; side <= 1; side += 2) {
    context.save()
    context.translate(side * s * 0.55, -s * 0.35)
    context.rotate(side * (0.9 + row * 0.6))
    context.beginPath()
    context.ellipse(0, -s * 0.55, s * 0.22, s * 0.78, 0, 0, TWO_PI)
    context.fill()
    context.restore()
    context.save()
    context.translate(side * s * 0.42, s * 0.6)
    context.rotate(side * (2.3 - row * 0.3))
    context.beginPath()
    context.ellipse(0, -s * 0.25, s * 0.14, s * 0.32, 0, 0, TWO_PI)
    context.fill()
    context.restore()
  }
  context.fillStyle = swimming ? 'rgba(30, 38, 54, 0.95)' : '#262225'
  context.beginPath()
  context.ellipse(0, s * 0.1, s * 0.62, s * 0.78, 0, 0, TWO_PI)
  context.fill()
  context.beginPath()
  context.ellipse(0, -s * 0.85, s * 0.27, s * 0.32, 0, 0, TWO_PI)
  context.fill()
  // Moonlit rim along the carapace ridge.
  context.strokeStyle = swimming
    ? 'rgba(160, 190, 240, 0.35)'
    : 'rgba(200, 205, 225, 0.45)'
  context.lineWidth = Math.max(0.8, 0.12 * s)
  context.beginPath()
  context.ellipse(
    0,
    s * 0.1,
    s * 0.5,
    s * 0.66,
    0,
    Math.PI * 1.1,
    Math.PI * 1.9,
  )
  context.stroke()
  context.beginPath()
  context.moveTo(0, -s * 0.5)
  context.lineTo(0, s * 0.7)
  context.stroke()
  context.restore()
}

function drawLantern(): void {
  if (!context || !lightActive()) return
  const fade = 1 - (performance.now() - lastPointerMoveTs) / LIGHT_MEMORY_MS
  context.save()
  context.globalCompositeOperation = 'lighter'
  softLight(
    context,
    pointerX,
    pointerY,
    150 * scale,
    '255, 196, 110',
    0.22 * fade,
  )
  softLight(
    context,
    pointerX,
    pointerY,
    26 * scale,
    '255, 230, 170',
    0.5 * fade,
  )
  context.restore()
}

function drawDunes(seconds: number): void {
  if (!context) return
  context.fillStyle = '#16131a'
  context.beginPath()
  context.moveTo(0, height)
  for (let x = 0; x <= width + 20; x += 20) {
    context.lineTo(x, duneY + duneProfile(x))
  }
  context.lineTo(width, height)
  context.closePath()
  context.fill()
  context.strokeStyle = 'rgba(180, 190, 220, 0.12)'
  context.lineWidth = Math.max(1, scale)
  context.beginPath()
  for (let x = 0; x <= width + 20; x += 20) {
    const y = duneY + duneProfile(x)
    if (x === 0) context.moveTo(x, y)
    else context.lineTo(x, y)
  }
  context.stroke()
  // Sea oats bending in the onshore breeze.
  context.strokeStyle = '#0f0d12'
  context.fillStyle = '#0f0d12'
  context.lineWidth = Math.max(1, 1.3 * scale)
  for (const b of blades) {
    const sway =
      Math.sin(seconds * 1.3 + b.phase) * 0.12 +
      Math.sin(seconds * 0.4 + b.x * 0.01) * 0.1
    const tipX = b.x + Math.sin(b.lean + sway) * b.length
    const tipY = b.baseY - Math.cos(b.lean + sway) * b.length
    context.beginPath()
    context.moveTo(b.x, b.baseY)
    context.quadraticCurveTo(
      b.x + (tipX - b.x) * 0.3,
      b.baseY - b.length * 0.6,
      tipX,
      tipY,
    )
    context.stroke()
    if (b.seedHead) {
      context.beginPath()
      context.ellipse(
        tipX,
        tipY + 4 * scale,
        2 * scale,
        6 * scale,
        b.lean + sway,
        0,
        TWO_PI,
      )
      context.fill()
    }
  }
}

function drawScene(seconds: number): void {
  if (!context) return
  if (backgroundCanvas) context.drawImage(backgroundCanvas, 0, 0, width, height)
  else {
    context.fillStyle = '#050a1c'
    context.fillRect(0, 0, width, height)
  }
  drawSky(seconds)
  drawSea(seconds)
  drawWetSand(seconds)
  if (trackCanvas) context.drawImage(trackCanvas, 0, 0, width, height)
  drawNests()
  for (const crab of crabs) drawCrab(crab)
  for (const h of hatchlings) if (h.state !== 'swim') drawHatchling(h)
  drawSwash(seconds)
  for (const h of hatchlings) if (h.state === 'swim') drawHatchling(h)
  drawLantern()
  drawDunes(seconds)
}

function simulate(dt: number): void {
  clock += dt
  stepNests(dt, clock)
  stepCrabs(dt, clock)
  stepHatchlings(dt, clock)
  stepGrains(dt)
  if (isRising(clock)) washTracks(clock)
  trackFadeTimer += dt
  if (trackFadeTimer >= TRACK_FADE_INTERVAL) {
    fadeTracks(0.012)
    trackFadeTimer = 0
  }
}

function warmUp(seconds: number): void {
  const step = 1 / 20
  for (let t = 0; t < seconds; t += step) simulate(step)
}

function resetScene(): void {
  seedState = 20261201
  hatchlings.length = 0
  nests.length = 0
  crabs.length = 0
  grains.length = 0
  clock = 0
  trackFadeTimer = 0
  nextNestAt = 0
  nextCrabAt = 9
  resetTracks()
  warmUp(reducedMotion ? 11 : 6)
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
  horizonY = height * 0.3
  shoreY = height * 0.46
  runupSpan = height * 0.1
  duneY = height * 0.9
  moonX = width * 0.62
  moonY = horizonY * 0.42
  maxHatchlings = Math.round(
    Math.max(90, Math.min(220, (width * height) / 5000)),
  )
  buildBackground()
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
  resizeObserver?.disconnect()
  motionQuery?.removeEventListener('change', handleMotionChange)
  window.removeEventListener('pointermove', handlePointerMove)
  window.removeEventListener('pointerdown', handlePointerDown)
  context = null
  backgroundCanvas = null
  trackCanvas = null
  hatchlings.length = 0
  nests.length = 0
  crabs.length = 0
  grains.length = 0
  stars.length = 0
  blades.length = 0
})
</script>

<style scoped>
.turtle-hatchling-moonrun {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
