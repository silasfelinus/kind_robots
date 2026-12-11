<template>
  <canvas ref="canvasRef" class="lotus-pond-frog-chorus" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A lotus pond on a warm summer evening. Frogs sit on the lily pads and
// sing in call-and-response: when one puffs out its pale vocal sac and
// croaks, rings spread across the water and its neighbours answer a beat
// later, so little waves of song roll around the pond and fade away. Pink
// lotus flowers slowly open and close on their pads, fireflies drift over
// the water and the moon's reflection shivers in long bright streaks. Now
// and then a frog flicks its tongue at a firefly that wanders too close,
// or leaps from one pad to another with a splash. The pointer is a
// looming shape: frogs right under it hush and crouch low while those
// farther away turn to watch it. A click on a lily pad starts a chorus
// that rolls outward from that spot, a click on open water plops a pebble
// so nearby frogs dive in and later climb back out, and a click in the sky
// releases a swirl of fireflies.

type FrogState = 'sit' | 'hop' | 'swim'

interface Pad {
  x: number
  y: number
  r: number
  angle: number
  notch: number
  tint: string
  lotus: boolean
  lotusPhase: number
  lotusHue: number
  bob: number
  frog: number
}

interface Frog {
  state: FrogState
  pad: number
  x: number
  y: number
  fromX: number
  fromY: number
  toX: number
  toY: number
  toPad: number
  hopT: number
  hopDur: number
  dir: number
  size: number
  skin: string
  belly: string
  sac: number
  croakPulses: number
  croakTimer: number
  answerIn: number
  cooldown: number
  idle: number
  crouch: number
  tongue: number
  tongueX: number
  tongueY: number
  swimTime: number
  blink: number
}

interface Ripple {
  x: number
  y: number
  age: number
  life: number
  max: number
  strength: number
}

interface Firefly {
  x: number
  y: number
  vx: number
  vy: number
  phase: number
  rate: number
  life: number
}

const TWO_PI = Math.PI * 2
const MAX_RIPPLES = 48
const MAX_FIREFLIES = 60
const POINTER_MEMORY_MS = 2200
const SKINS = ['#5f9a3c', '#6aa845', '#4f8a3a', '#79a83f', '#5c9450']
const BELLIES = ['#e7e3a4', '#ecd99a', '#dfe6ac', '#efe2b0']
const PAD_TINTS = ['#2f6b3c', '#34763f', '#2a6237', '#3a7d45', '#2d6f45']
const LOTUS_HUES = [338, 345, 330, 350, 322]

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
let moonX = 1
let moonY = 1
let moonR = 1
let chorusTimer = 0
let hopTimer = 0

const pads: Pad[] = []
const frogs: Frog[] = []
const ripples: Ripple[] = []
const fireflies: Firefly[] = []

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
  return 0.38 + 0.82 * clamp((y - horizonY) / span, 0, 1)
}

function frogScale(f: Frog, y = f.y): number {
  return depthScale(y) * f.size * unit * 1.3
}

function padAt(x: number, y: number): number {
  for (let i = pads.length - 1; i >= 0; i -= 1) {
    const p = pads[i]
    if (!p) continue
    const dx = (x - p.x) / p.r
    const dy = (y - p.y) / (p.r * 0.42)
    if (dx * dx + dy * dy <= 1) return i
  }
  return -1
}

function addRipple(x: number, y: number, max: number, strength = 1): void {
  if (ripples.length >= MAX_RIPPLES) ripples.shift()
  ripples.push({ x, y, age: 0, life: 1.6 + strength, max, strength })
}

function addFirefly(x: number, y: number, burst: boolean): void {
  if (fireflies.length >= MAX_FIREFLIES) fireflies.shift()
  const a = random() * TWO_PI
  const speed = (burst ? 40 + random() * 50 : 8 + random() * 12) * unit
  fireflies.push({
    x,
    y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed * 0.6,
    phase: random() * TWO_PI,
    rate: 1.4 + random() * 1.6,
    life: burst ? 16 + random() * 10 : 1e9,
  })
}

// ---------- scene construction ----------

function buildPads(): void {
  pads.length = 0
  const area = width * span
  const target = clamp(Math.round(area / 26000), 9, 24)
  let attempts = 0
  while (pads.length < target && attempts < target * 40) {
    attempts += 1
    const y = horizonY + span * (0.1 + 0.85 * Math.pow(random(), 0.8))
    const ds = depthScale(y)
    const r = (34 + random() * 26) * unit * ds
    const x = r + random() * (width - 2 * r)
    let clear = true
    for (const p of pads) {
      const dx = (x - p.x) / (r + p.r)
      const dy = (y - p.y) / ((r + p.r) * 0.45)
      if (dx * dx + dy * dy < 1.05) {
        clear = false
        break
      }
    }
    // Keep the moon's reflection mostly open water.
    if (Math.abs(x - moonX) < 30 * unit * ds && random() < 0.7) clear = false
    if (!clear) continue
    pads.push({
      x,
      y,
      r,
      angle: random() * TWO_PI,
      notch: 0.35 + random() * 0.2,
      tint: pick(PAD_TINTS, '#2f6b3c'),
      lotus: random() < 0.3,
      lotusPhase: random() * TWO_PI,
      lotusHue: pick(LOTUS_HUES, 338),
      bob: random() * TWO_PI,
      frog: -1,
    })
  }
  pads.sort((a, b) => a.y - b.y)
}

function freePad(nearX: number, nearY: number, maxDist: number): number {
  let best = -1
  let bestD = Infinity
  for (let i = 0; i < pads.length; i += 1) {
    const p = pads[i]
    if (!p || p.frog !== -1 || p.lotus) continue
    const d = Math.hypot(p.x - nearX, (p.y - nearY) * 1.8)
    if (d < 1 || d > maxDist) continue
    const score = d * (0.7 + random() * 0.6)
    if (score < bestD) {
      bestD = score
      best = i
    }
  }
  return best
}

function makeFrog(padIndex: number): Frog {
  const p = pads[padIndex]
  const x = p ? p.x : width / 2
  const y = p ? p.y : height * 0.7
  return {
    state: 'sit',
    pad: padIndex,
    x,
    y,
    fromX: x,
    fromY: y,
    toX: x,
    toY: y,
    toPad: -1,
    hopT: 0,
    hopDur: 0.7,
    dir: random() < 0.5 ? -1 : 1,
    size: 0.85 + random() * 0.35,
    skin: pick(SKINS, '#5f9a3c'),
    belly: pick(BELLIES, '#e7e3a4'),
    sac: 0,
    croakPulses: 0,
    croakTimer: 0,
    answerIn: -1,
    cooldown: random() * 4,
    idle: 4 + random() * 10,
    crouch: 0,
    tongue: 0,
    tongueX: 0,
    tongueY: 0,
    swimTime: 0,
    blink: random() * 5,
  }
}

function buildFrogs(): void {
  frogs.length = 0
  const candidates = pads
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => !p.lotus && p.r > 18 * unit * 0.5)
  const count = clamp(Math.round(candidates.length * 0.6), 4, 12)
  for (let n = 0; n < count && candidates.length > 0; n += 1) {
    const at = Math.floor(random() * candidates.length)
    const chosen = candidates.splice(at, 1)[0]
    if (!chosen) break
    chosen.p.frog = frogs.length
    frogs.push(makeFrog(chosen.i))
  }
}

// ---------- behaviour ----------

function startCroak(f: Frog): void {
  if (f.state !== 'sit' || f.croakPulses > 0) return
  f.croakPulses = 2 + Math.floor(random() * 3)
  f.croakTimer = 0
  f.cooldown = 3.5 + random() * 3
  f.answerIn = -1
}

function startHop(index: number, toPad: number): void {
  const f = frogs[index]
  const p = pads[toPad]
  if (!f || !p) return
  const from = pads[f.pad]
  if (from && from.frog === index) from.frog = -1
  p.frog = index
  f.state = 'hop'
  f.fromX = f.x
  f.fromY = f.y
  f.toX = p.x
  f.toY = p.y
  f.toPad = toPad
  f.hopT = 0
  f.hopDur = 0.55 + Math.hypot(p.x - f.x, p.y - f.y) / (900 * unit)
  f.dir = p.x >= f.x ? 1 : -1
  f.croakPulses = 0
  f.sac = 0
  f.answerIn = -1
}

function dive(index: number, awayX: number, awayY: number): void {
  const f = frogs[index]
  if (!f || f.state !== 'sit') return
  const from = pads[f.pad]
  if (from && from.frog === index) from.frog = -1
  const ang = Math.atan2(f.y - awayY, f.x - awayX)
  const reach = 60 * unit * depthScale(f.y)
  f.state = 'hop'
  f.fromX = f.x
  f.fromY = f.y
  f.toX = clamp(f.x + Math.cos(ang) * reach, 10, width - 10)
  f.toY = clamp(f.y + Math.sin(ang) * reach * 0.4, horizonY + 6, height - 6)
  f.toPad = -1
  f.pad = -1
  f.hopT = 0
  f.hopDur = 0.45
  f.dir = f.toX >= f.x ? 1 : -1
  f.croakPulses = 0
  f.sac = 0
  f.answerIn = -1
}

function scheduleAnswers(caller: Frog): void {
  for (const other of frogs) {
    if (other === caller || other.state !== 'sit') continue
    if (other.cooldown > 0 || other.croakPulses > 0 || other.answerIn >= 0)
      continue
    const d = Math.hypot(other.x - caller.x, (other.y - caller.y) * 1.6)
    if (d > 260 * unit) continue
    if (random() < 0.55)
      other.answerIn = 0.35 + d / (420 * unit) + random() * 0.4
  }
}

function updateFrog(index: number, dt: number, pointerOn: boolean): void {
  const f = frogs[index]
  if (!f) return
  f.blink -= dt
  if (f.blink < -0.14) f.blink = 2 + random() * 5
  f.tongue = Math.max(0, f.tongue - dt * 5)

  if (f.state === 'hop') {
    f.hopT += dt / f.hopDur
    const t = clamp(f.hopT, 0, 1)
    f.x = f.fromX + (f.toX - f.fromX) * t
    f.y = f.fromY + (f.toY - f.fromY) * t
    if (f.hopT >= 1) {
      f.x = f.toX
      f.y = f.toY
      if (f.toPad >= 0) {
        f.state = 'sit'
        f.pad = f.toPad
        f.idle = 5 + random() * 10
        f.cooldown = 1 + random() * 2
        addRipple(f.x, f.y, 34 * unit * depthScale(f.y), 0.5)
      } else {
        f.state = 'swim'
        f.swimTime = 4 + random() * 5
        addRipple(f.x, f.y, 60 * unit * depthScale(f.y), 1.2)
      }
    }
    return
  }

  if (f.state === 'swim') {
    f.swimTime -= dt
    f.x += Math.sin(clock * 0.7 + index) * 4 * unit * dt
    if (f.swimTime <= 0) {
      const target = freePad(f.x, f.y, 400 * unit)
      if (target >= 0) {
        f.pad = -1
        startHop(index, target)
      } else f.swimTime = 2
    }
    return
  }

  // Sitting on a pad.
  const pad = pads[f.pad]
  if (pad) {
    f.x = pad.x
    f.y = pad.y + Math.sin(clock * 1.2 + pad.bob) * 0.8 * unit
  }
  f.cooldown -= dt

  let hush = false
  if (pointerOn) {
    const d = Math.hypot(pointerX - f.x, (pointerY - f.y) * 1.4)
    if (d < 110 * unit) hush = true
    else if (d < 420 * unit) f.dir = pointerX >= f.x ? 1 : -1
  }
  f.crouch += ((hush ? 1 : 0) - f.crouch) * Math.min(1, dt * 6)
  if (hush) {
    f.croakPulses = 0
    f.answerIn = -1
    f.sac = Math.max(0, f.sac - dt * 4)
    return
  }

  // Tongue flick at a nearby firefly.
  if (f.tongue <= 0 && f.cooldown < 2) {
    const reach = 70 * unit * depthScale(f.y)
    for (let i = 0; i < fireflies.length; i += 1) {
      const fl = fireflies[i]
      if (!fl) continue
      const s = frogScale(f)
      const mx = f.x + f.dir * 14 * s
      const my = f.y - 10 * s
      if (Math.hypot(fl.x - mx, fl.y - my) < reach && fl.y < f.y) {
        f.dir = fl.x >= f.x ? 1 : -1
        f.tongue = 1
        f.tongueX = fl.x
        f.tongueY = fl.y
        fireflies.splice(i, 1)
        f.cooldown = 2.5
        break
      }
    }
  }

  if (f.answerIn >= 0) {
    f.answerIn -= dt
    if (f.answerIn < 0) startCroak(f)
  }

  if (f.croakPulses > 0) {
    f.croakTimer += dt
    const pulse = 0.42
    const local = f.croakTimer % pulse
    f.sac = Math.sin((local / pulse) * Math.PI)
    if (f.croakTimer >= pulse) {
      f.croakTimer -= pulse
      f.croakPulses -= 1
      const s = frogScale(f)
      addRipple(f.x + f.dir * 8 * s, f.y, 46 * unit * depthScale(f.y), 0.7)
      if (f.croakPulses === 0) {
        f.sac = 0
        scheduleAnswers(f)
      }
    }
  } else {
    f.sac = Math.max(0, f.sac - dt * 4)
  }

  f.idle -= dt
  if (f.idle <= 0) {
    f.idle = 6 + random() * 10
    if (random() < 0.3) f.dir = -f.dir
  }
}

function updateFireflies(dt: number): void {
  const baseline = clamp(Math.round(width / 70), 8, 22)
  let wild = 0
  for (const fl of fireflies) if (fl.life > 1e8) wild += 1
  if (wild < baseline && random() < dt * 0.8) {
    addFirefly(
      random() * width,
      horizonY - 30 * unit + random() * span * 0.7,
      false,
    )
  }
  for (let i = fireflies.length - 1; i >= 0; i -= 1) {
    const fl = fireflies[i]
    if (!fl) continue
    fl.life -= dt
    fl.phase += dt * fl.rate
    const wander = 18 * unit
    fl.vx += (Math.sin(fl.phase * 0.7 + i) * wander - fl.vx * 0.6) * dt
    fl.vy +=
      (Math.cos(fl.phase * 0.53 + i * 1.7) * wander * 0.5 - fl.vy * 0.6) * dt
    fl.x += fl.vx * dt
    fl.y += fl.vy * dt
    const top = horizonY - 120 * unit
    if (fl.y < top) fl.vy += 20 * unit * dt
    if (fl.y > height - 20 * unit) fl.vy -= 20 * unit * dt
    if (fl.x < -20) fl.x = width + 20
    if (fl.x > width + 20) fl.x = -20
    if (fl.life <= 0) fireflies.splice(i, 1)
  }
}

function simulate(dt: number): void {
  clock += dt
  const pointerOn = pointerActive()
  for (let i = 0; i < frogs.length; i += 1) updateFrog(i, dt, pointerOn)
  updateFireflies(dt)

  for (let i = ripples.length - 1; i >= 0; i -= 1) {
    const r = ripples[i]
    if (!r) continue
    r.age += dt
    if (r.age >= r.life) ripples.splice(i, 1)
  }

  // A spontaneous solo now and then starts a new round of the chorus.
  chorusTimer -= dt
  if (chorusTimer <= 0) {
    chorusTimer = 3 + random() * 5
    const singers = frogs.filter(
      (f) => f.state === 'sit' && f.cooldown <= 0 && f.croakPulses === 0,
    )
    const solo = singers[Math.floor(random() * singers.length)]
    if (solo) startCroak(solo)
  }

  hopTimer -= dt
  if (hopTimer <= 0) {
    hopTimer = 7 + random() * 8
    const index = Math.floor(random() * frogs.length)
    const f = frogs[index]
    if (f && f.state === 'sit' && f.croakPulses === 0 && f.crouch < 0.2) {
      const target = freePad(f.x, f.y, 260 * unit)
      if (target >= 0) startHop(index, target)
    }
  }
}

// ---------- drawing ----------

function buildBackground(): void {
  const canvas = document.createElement('canvas')
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const g = canvas.getContext('2d')
  if (!g) {
    backgroundCanvas = null
    return
  }
  g.setTransform(ratio, 0, 0, ratio, 0, 0)

  const sky = g.createLinearGradient(0, 0, 0, horizonY)
  sky.addColorStop(0, '#141a3d')
  sky.addColorStop(0.55, '#3b2f62')
  sky.addColorStop(1, '#a8607a')
  g.fillStyle = sky
  g.fillRect(0, 0, width, horizonY + 2)

  for (let i = 0; i < 90; i += 1) {
    const x = random() * width
    const y = random() * horizonY * 0.75
    g.fillStyle = `rgba(255, 248, 230, ${0.25 + random() * 0.6})`
    g.fillRect(x, y, random() < 0.15 ? 1.6 : 1, random() < 0.15 ? 1.6 : 1)
  }

  const glow = g.createRadialGradient(moonX, moonY, 0, moonX, moonY, moonR * 5)
  glow.addColorStop(0, 'rgba(255, 240, 210, 0.35)')
  glow.addColorStop(1, 'rgba(255, 240, 210, 0)')
  g.fillStyle = glow
  g.fillRect(0, 0, width, horizonY)
  g.fillStyle = '#fff3d6'
  g.beginPath()
  g.arc(moonX, moonY, moonR, 0, TWO_PI)
  g.fill()
  g.fillStyle = 'rgba(214, 196, 160, 0.35)'
  for (let i = 0; i < 4; i += 1) {
    g.beginPath()
    g.arc(
      moonX + (random() - 0.5) * moonR,
      moonY + (random() - 0.5) * moonR,
      moonR * (0.12 + random() * 0.14),
      0,
      TWO_PI,
    )
    g.fill()
  }

  // Far bank: willows and reeds in silhouette.
  g.fillStyle = '#1d2236'
  g.beginPath()
  g.moveTo(0, horizonY)
  for (let x = 0; x <= width + 20; x += 18) {
    const h =
      18 * unit +
      Math.sin(x * 0.011) * 14 * unit +
      Math.sin(x * 0.037 + 2) * 7 * unit +
      random() * 6 * unit
    g.lineTo(x, horizonY - h)
  }
  g.lineTo(width, horizonY + 2)
  g.closePath()
  g.fill()
  g.strokeStyle = '#1d2236'
  g.lineWidth = Math.max(1, 1.4 * unit)
  for (let i = 0; i < 60; i += 1) {
    const x = random() * width
    const h = (14 + random() * 26) * unit
    g.beginPath()
    g.moveTo(x, horizonY)
    g.quadraticCurveTo(
      x + 3 * unit,
      horizonY - h * 0.6,
      x + random() * 6 * unit,
      horizonY - h,
    )
    g.stroke()
  }

  // The pond.
  const water = g.createLinearGradient(0, horizonY, 0, height)
  water.addColorStop(0, '#4a3c63')
  water.addColorStop(0.25, '#243457')
  water.addColorStop(1, '#0d1a2c')
  g.fillStyle = water
  g.fillRect(0, horizonY, width, height - horizonY)
  const sheen = g.createLinearGradient(0, horizonY, 0, horizonY + span * 0.25)
  sheen.addColorStop(0, 'rgba(168, 96, 122, 0.35)')
  sheen.addColorStop(1, 'rgba(168, 96, 122, 0)')
  g.fillStyle = sheen
  g.fillRect(0, horizonY, width, span * 0.25)

  backgroundCanvas = canvas
}

function drawMoonPath(g: CanvasRenderingContext2D): void {
  g.save()
  g.globalCompositeOperation = 'lighter'
  const rows = 34
  for (let i = 0; i < rows; i += 1) {
    const t = i / rows
    const y = horizonY + 4 + t * span * 0.9
    const ds = depthScale(y)
    const w =
      (10 + t * 60) *
      unit *
      (0.6 + 0.4 * Math.sin(clock * 1.7 + i * 1.3) * Math.sin(i * 0.7))
    const off = Math.sin(clock * 0.9 + i * 0.8) * 8 * unit * ds
    const a = (1 - t) * 0.32 + 0.04
    g.fillStyle = `rgba(255, 236, 200, ${a})`
    g.fillRect(
      moonX + off - Math.abs(w) / 2,
      y,
      Math.abs(w),
      Math.max(1, 2 * ds),
    )
  }
  g.restore()
}

function drawRipples(g: CanvasRenderingContext2D): void {
  g.save()
  for (const r of ripples) {
    const t = r.age / r.life
    const rad = r.max * (0.15 + t)
    const ds = depthScale(r.y)
    g.strokeStyle = `rgba(220, 230, 255, ${(1 - t) * 0.45 * Math.min(1, r.strength)})`
    g.lineWidth = Math.max(0.6, 1.4 * ds)
    g.beginPath()
    g.ellipse(r.x, r.y, rad, rad * 0.36, 0, 0, TWO_PI)
    g.stroke()
    if (rad > 12 * unit) {
      g.strokeStyle = `rgba(220, 230, 255, ${(1 - t) * 0.22})`
      g.beginPath()
      g.ellipse(r.x, r.y, rad * 0.6, rad * 0.22, 0, 0, TWO_PI)
      g.stroke()
    }
  }
  g.restore()
}

function drawPad(g: CanvasRenderingContext2D, p: Pad): void {
  const bob = Math.sin(clock * 1.2 + p.bob) * 0.8 * unit
  g.save()
  g.translate(p.x, p.y + bob)
  g.scale(1, 0.42)
  g.fillStyle = 'rgba(5, 12, 20, 0.35)'
  g.beginPath()
  g.arc(2 * unit, 5 * unit, p.r, 0, TWO_PI)
  g.fill()
  g.fillStyle = p.tint
  g.beginPath()
  g.moveTo(0, 0)
  g.arc(0, 0, p.r, p.angle + p.notch / 2, p.angle - p.notch / 2 + TWO_PI)
  g.closePath()
  g.fill()
  g.strokeStyle = 'rgba(160, 210, 140, 0.35)'
  g.lineWidth = Math.max(0.8, p.r * 0.04)
  g.stroke()
  g.strokeStyle = 'rgba(20, 60, 30, 0.5)'
  g.lineWidth = Math.max(0.5, p.r * 0.02)
  for (let k = 1; k < 7; k += 1) {
    const a = p.angle + p.notch / 2 + ((TWO_PI - p.notch) * k) / 7
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(Math.cos(a) * p.r * 0.85, Math.sin(a) * p.r * 0.85)
    g.stroke()
  }
  g.restore()
  if (p.lotus) drawLotus(g, p, bob)
}

function drawLotus(g: CanvasRenderingContext2D, p: Pad, bob: number): void {
  const open = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(clock * 0.12 + p.lotusPhase))
  const s = p.r * 0.55
  const cx = p.x
  const cy = p.y + bob - s * 0.15
  g.save()
  g.translate(cx, cy)
  const layers = [
    { n: 7, len: 1, spread: 1, light: 72 },
    { n: 5, len: 0.8, spread: 0.7, light: 82 },
    { n: 3, len: 0.6, spread: 0.4, light: 90 },
  ]
  for (const layer of layers) {
    for (let i = 0; i < layer.n; i += 1) {
      const frac = layer.n === 1 ? 0.5 : i / (layer.n - 1)
      const a =
        -Math.PI / 2 + (frac - 0.5) * Math.PI * 1.25 * layer.spread * open
      g.save()
      g.rotate(a + Math.PI / 2)
      g.fillStyle = `hsl(${p.lotusHue}, 70%, ${layer.light}%)`
      g.strokeStyle = `hsla(${p.lotusHue}, 60%, 45%, 0.6)`
      g.lineWidth = Math.max(0.5, s * 0.03)
      g.beginPath()
      g.ellipse(
        0,
        -s * 0.5 * layer.len,
        s * 0.2,
        s * 0.5 * layer.len,
        0,
        0,
        TWO_PI,
      )
      g.fill()
      g.stroke()
      g.restore()
    }
  }
  g.fillStyle = '#f5d35a'
  g.beginPath()
  g.ellipse(0, -s * 0.12, s * 0.18 * open, s * 0.08, 0, 0, TWO_PI)
  g.fill()
  g.restore()
  // A soft glow so the blossoms read at night.
  g.save()
  g.globalCompositeOperation = 'lighter'
  const glow = g.createRadialGradient(
    cx,
    cy - s * 0.3,
    0,
    cx,
    cy - s * 0.3,
    s * 1.6,
  )
  glow.addColorStop(0, `hsla(${p.lotusHue}, 80%, 70%, ${0.12 * open})`)
  glow.addColorStop(1, `hsla(${p.lotusHue}, 80%, 70%, 0)`)
  g.fillStyle = glow
  g.fillRect(cx - s * 1.6, cy - s * 1.9, s * 3.2, s * 3.2)
  g.restore()
}

function drawFrog(g: CanvasRenderingContext2D, f: Frog): void {
  const s = frogScale(f)
  let lift = 0
  let stretch = 0
  if (f.state === 'hop') {
    const t = clamp(f.hopT, 0, 1)
    lift = Math.sin(t * Math.PI) * (40 + Math.abs(f.toX - f.fromX) * 0.15) * s
    stretch = Math.sin(t * Math.PI)
  }

  if (f.state === 'swim') {
    // Only the eyes and a sliver of back show above the water.
    g.save()
    g.translate(f.x, f.y)
    g.scale(f.dir, 1)
    g.fillStyle = 'rgba(200, 220, 255, 0.25)'
    g.beginPath()
    g.ellipse(0, 1 * s, 16 * s, 4 * s, 0, 0, TWO_PI)
    g.fill()
    g.fillStyle = f.skin
    g.beginPath()
    g.ellipse(0, 0, 11 * s, 3 * s, 0, Math.PI, TWO_PI)
    g.fill()
    for (const ex of [4, 9]) {
      g.fillStyle = f.skin
      g.beginPath()
      g.arc(ex * s, -2 * s, 2.6 * s, 0, TWO_PI)
      g.fill()
      g.fillStyle = '#1a1408'
      g.beginPath()
      g.arc(ex * s + 0.6 * s, -2.3 * s, 1.3 * s, 0, TWO_PI)
      g.fill()
    }
    g.restore()
    return
  }

  // Shadow on the pad or the water.
  g.fillStyle = 'rgba(5, 12, 20, 0.35)'
  g.beginPath()
  g.ellipse(f.x, f.y + 1 * s, 14 * s * (1 - stretch * 0.3), 4 * s, 0, 0, TWO_PI)
  g.fill()

  const crouch = f.crouch
  g.save()
  g.translate(f.x, f.y - lift)
  g.scale(f.dir, 1)
  if (f.state === 'hop')
    g.rotate(-0.35 * Math.cos(clamp(f.hopT, 0, 1) * Math.PI))

  // Back leg: folded when sitting, kicked out while leaping.
  g.fillStyle = f.skin
  g.strokeStyle = 'rgba(20, 40, 15, 0.6)'
  g.lineWidth = Math.max(0.6, 0.8 * s)
  if (stretch > 0.05) {
    g.beginPath()
    g.ellipse(
      -14 * s,
      -2 * s,
      12 * s * (0.6 + stretch * 0.6),
      3 * s,
      0.25,
      0,
      TWO_PI,
    )
    g.fill()
    g.stroke()
  } else {
    g.beginPath()
    g.ellipse(-8 * s, -3 * s, 8 * s, 5 * s, -0.2, 0, TWO_PI)
    g.fill()
    g.stroke()
    g.beginPath()
    g.ellipse(-3 * s, -0.5 * s, 7 * s, 2 * s, 0, 0, TWO_PI)
    g.fill()
  }

  // Body.
  const bodyH = (10 - crouch * 3) * s
  g.fillStyle = f.skin
  g.beginPath()
  g.ellipse(0, -bodyH * 0.8, 13 * s, bodyH, -0.15 + crouch * 0.12, 0, TWO_PI)
  g.fill()
  g.stroke()
  // Belly.
  g.fillStyle = f.belly
  g.beginPath()
  g.ellipse(3 * s, -bodyH * 0.35, 9 * s, bodyH * 0.45, -0.1, 0, Math.PI)
  g.fill()
  // Back spots.
  g.fillStyle = 'rgba(30, 60, 20, 0.45)'
  for (const [sx, sy, sr] of [
    [-5, 1.3, 2],
    [0, 1.6, 1.6],
    [-2, 0.9, 1.3],
  ] as const) {
    g.beginPath()
    g.arc(sx * s, -bodyH * sy, sr * s, 0, TWO_PI)
    g.fill()
  }

  // Front leg.
  g.fillStyle = f.skin
  g.beginPath()
  g.ellipse(8 * s, -1.5 * s, 2 * s, 4.5 * s, 0.3, 0, TWO_PI)
  g.fill()
  g.stroke()

  // Vocal sac under the chin.
  if (f.sac > 0.02) {
    const r = (3 + f.sac * 6) * s
    g.fillStyle = `rgba(246, 236, 196, ${0.75 + f.sac * 0.2})`
    g.beginPath()
    g.arc(11 * s, -bodyH * 0.5 + r * 0.3, r, 0, TWO_PI)
    g.fill()
    g.strokeStyle = 'rgba(160, 140, 90, 0.5)'
    g.stroke()
  }

  // Head bump and eye.
  const eyeX = 7 * s
  const eyeY = -bodyH * 1.55
  g.fillStyle = f.skin
  g.beginPath()
  g.arc(eyeX, eyeY, 4.2 * s, 0, TWO_PI)
  g.fill()
  g.strokeStyle = 'rgba(20, 40, 15, 0.6)'
  g.stroke()
  if (f.blink > 0) {
    g.fillStyle = '#e8c45a'
    g.beginPath()
    g.arc(eyeX + 0.4 * s, eyeY, 3 * s, 0, TWO_PI)
    g.fill()
    g.fillStyle = '#16120a'
    g.beginPath()
    g.ellipse(eyeX + 0.9 * s, eyeY, 2 * s, 1.1 * s, 0, 0, TWO_PI)
    g.fill()
    g.fillStyle = 'rgba(255, 255, 255, 0.8)'
    g.beginPath()
    g.arc(eyeX + 1.6 * s, eyeY - 1.1 * s, 0.7 * s, 0, TWO_PI)
    g.fill()
  } else {
    g.strokeStyle = '#2a3a18'
    g.beginPath()
    g.moveTo(eyeX - 2.6 * s, eyeY)
    g.lineTo(eyeX + 3 * s, eyeY)
    g.stroke()
  }
  // Mouth line.
  g.strokeStyle = 'rgba(20, 40, 15, 0.7)'
  g.beginPath()
  g.moveTo(13 * s, -bodyH * 0.95)
  g.quadraticCurveTo(8 * s, -bodyH * 0.75, 3 * s, -bodyH * 0.95)
  g.stroke()
  g.restore()

  // Tongue flick, drawn in world space toward the caught firefly.
  if (f.tongue > 0) {
    const mx = f.x + f.dir * 13 * s
    const my = f.y - lift - bodyH * 0.95
    const reach = Math.sin(f.tongue * Math.PI)
    g.strokeStyle = '#e0707a'
    g.lineWidth = Math.max(1, 1.6 * s)
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(mx, my)
    g.lineTo(mx + (f.tongueX - mx) * reach, my + (f.tongueY - my) * reach)
    g.stroke()
    g.lineCap = 'butt'
  }
}

function drawFireflies(g: CanvasRenderingContext2D): void {
  g.save()
  g.globalCompositeOperation = 'lighter'
  for (const fl of fireflies) {
    const blink = Math.max(0, Math.sin(fl.phase * 2))
    const fade = Math.min(1, fl.life / 2)
    const a = (0.15 + blink * 0.85) * fade
    const ds = depthScale(Math.max(fl.y, horizonY))
    const r = (8 + blink * 6) * unit * ds
    const glow = g.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, r)
    glow.addColorStop(0, `rgba(230, 255, 140, ${a})`)
    glow.addColorStop(0.3, `rgba(190, 240, 90, ${a * 0.4})`)
    glow.addColorStop(1, 'rgba(190, 240, 90, 0)')
    g.fillStyle = glow
    g.fillRect(fl.x - r, fl.y - r, r * 2, r * 2)
    // Reflection on the water.
    if (fl.y > horizonY) {
      g.fillStyle = `rgba(210, 250, 120, ${a * 0.18})`
      g.fillRect(fl.x - 1.5 * ds, fl.y + 30 * unit * ds, 3 * ds, 6 * ds)
    }
  }
  g.restore()
}

function drawReeds(g: CanvasRenderingContext2D): void {
  // Foreground cattails at the near corners, swaying in the evening air.
  const clusters = [
    { x: width * 0.02, n: 7 },
    { x: width * 0.94, n: 6 },
  ]
  g.save()
  for (const c of clusters) {
    for (let i = 0; i < c.n; i += 1) {
      const x = c.x + (i - c.n / 2) * 9 * unit
      const h = (120 + ((i * 37) % 60)) * unit
      const sway = Math.sin(clock * 0.8 + i * 0.9 + c.x) * 8 * unit
      const tipX = x + sway
      const tipY = height - h
      g.strokeStyle = '#0f1d16'
      g.lineWidth = Math.max(1, 2.4 * unit)
      g.beginPath()
      g.moveTo(x, height + 4)
      g.quadraticCurveTo(x + sway * 0.3, height - h * 0.5, tipX, tipY)
      g.stroke()
      if (i % 2 === 0) {
        g.fillStyle = '#3a2618'
        g.beginPath()
        g.ellipse(
          tipX,
          tipY + 16 * unit,
          4 * unit,
          13 * unit,
          sway * 0.004,
          0,
          TWO_PI,
        )
        g.fill()
      } else {
        g.strokeStyle = '#13261a'
        g.lineWidth = Math.max(1, 3 * unit)
        g.beginPath()
        g.moveTo(x, height)
        g.quadraticCurveTo(
          x - 14 * unit + sway,
          height - h * 0.4,
          x - 26 * unit + sway * 1.4,
          height - h * 0.7,
        )
        g.stroke()
      }
    }
  }
  g.restore()
}

function drawScene(): void {
  const g = context
  if (!g) return
  g.clearRect(0, 0, width, height)
  if (backgroundCanvas) g.drawImage(backgroundCanvas, 0, 0, width, height)
  drawMoonPath(g)
  drawRipples(g)

  // Painter's order: pads and frogs sorted back to front.
  const items: { y: number; draw: () => void }[] = []
  for (const p of pads) items.push({ y: p.y - 0.01, draw: () => drawPad(g, p) })
  for (const f of frogs)
    items.push({
      y: f.state === 'hop' ? Math.max(f.fromY, f.toY) : f.y,
      draw: () => drawFrog(g, f),
    })
  items.sort((a, b) => a.y - b.y)
  for (const item of items) item.draw()

  drawFireflies(g)
  drawReeds(g)

  const vignette = g.createRadialGradient(
    width / 2,
    height * 0.55,
    Math.min(width, height) * 0.3,
    width / 2,
    height * 0.55,
    Math.max(width, height) * 0.85,
  )
  vignette.addColorStop(0, 'rgba(8, 10, 25, 0)')
  vignette.addColorStop(1, 'rgba(8, 10, 25, 0.5)')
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
    // Sky: release a swirl of fireflies.
    for (let i = 0; i < 10; i += 1) addFirefly(point.x, point.y, true)
    return
  }
  const pad = padAt(point.x, point.y)
  if (pad >= 0) {
    // Lily pad: a chorus rolls outward from here.
    addRipple(point.x, point.y, 40 * unit * depthScale(point.y), 0.6)
    for (const f of frogs) {
      if (f.state !== 'sit') continue
      const d = Math.hypot(f.x - point.x, (f.y - point.y) * 1.6)
      f.cooldown = 0
      f.croakPulses = 0
      f.answerIn = 0.1 + d / (380 * unit)
    }
    return
  }
  // Open water: a pebble plops in and the frogs nearby dive.
  addRipple(point.x, point.y, 90 * unit * depthScale(point.y), 1.6)
  addRipple(point.x, point.y, 50 * unit * depthScale(point.y), 1)
  for (let i = 0; i < frogs.length; i += 1) {
    const f = frogs[i]
    if (!f) continue
    const d = Math.hypot(f.x - point.x, (f.y - point.y) * 1.6)
    if (d < 140 * unit) dive(i, point.x, point.y)
  }
}

// ---------- lifecycle ----------

function resetScene(): void {
  seedState = 20261211
  clock = 0
  chorusTimer = 1
  hopTimer = 6
  ripples.length = 0
  fireflies.length = 0
  buildPads()
  buildFrogs()
  const seconds = reducedMotion ? 9 : 4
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
  horizonY = height * (portrait ? 0.3 : 0.34)
  span = height - horizonY
  moonX = width * (portrait ? 0.62 : 0.7)
  moonR = 22 * unit
  moonY = horizonY * 0.38
  seedState = 11122026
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
  pads.length = 0
  frogs.length = 0
  ripples.length = 0
  fireflies.length = 0
})
</script>

<style scoped>
.lotus-pond-frog-chorus {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
