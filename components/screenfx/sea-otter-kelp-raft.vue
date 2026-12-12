<template>
  <canvas ref="canvasRef" class="sea-otter-kelp-raft" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A kelp bed off a rocky headland at sunset. Sea otters float on their
// backs among the golden kelp canopy, rising and falling on slow swells.
// Some hold paws in pairs so they will not drift apart, some have wrapped
// a kelp strand across their bellies as an anchor, and one mother carries
// a fluffy pup on her chest. Every so often an otter flips over and dives,
// leaving a ring on the water, then pops up somewhere else holding an
// urchin or a clam, balances a stone on its belly and taps its catch open
// in little bursts of shell. Others groom, wriggling side to side, or roll
// right over with a splash. Gulls glide past the low sun and its glitter
// path shimmers across the swell. Hover and the otters nearby lift their
// heads to look at you (the ones right underneath paddle politely aside);
// click an otter to make it roll, open water to send the nearest otter
// diving to forage at that spot, or the sky to send gulls gliding by.

type OtterState =
  | 'float'
  | 'crack'
  | 'groom'
  | 'roll'
  | 'dive'
  | 'under'
  | 'surface'
type Catch = 'none' | 'urchin' | 'clam'

interface Otter {
  state: OtterState
  x: number
  y: number
  vx: number
  vy: number
  dir: number
  size: number
  fur: string
  face: string
  stateT: number
  stateDur: number
  timer: number
  holding: Catch
  tap: number
  peek: number
  look: number
  partner: number
  anchor: number
  anchorTime: number
  pup: boolean
  pupLift: number
  targetX: number
  targetY: number
  blink: number
}

interface KelpBlade {
  angle: number
  len: number
  phase: number
  bulbs: number
}

interface Kelp {
  x: number
  y: number
  blades: KelpBlade[]
  tint: string
}

interface Ripple {
  x: number
  y: number
  age: number
  life: number
  max: number
}

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

interface Gull {
  x: number
  y: number
  vx: number
  flap: number
  size: number
}

const TWO_PI = Math.PI * 2
const MAX_RIPPLES = 40
const MAX_PARTICLES = 160
const MAX_GULLS = 8
const POINTER_MEMORY_MS = 2200
const FURS = ['#5a3b26', '#4e3322', '#634129', '#553824']
const FACES = ['#c9b08f', '#d6c2a3', '#bba083', '#e0cfb2']
const KELP_TINTS = ['#8a7a2f', '#7d6d28', '#968636', '#85752c']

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
let gullTimer = 0

const otters: Otter[] = []
const kelps: Kelp[] = []
const ripples: Ripple[] = []
const particles: Particle[] = []
const gulls: Gull[] = []

function random(): number {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296
  return seedState / 4294967296
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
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

function depth(y: number): number {
  return clamp((y - horizonY) / span, 0, 1)
}

function depthScale(y: number): number {
  return 0.32 + 0.88 * depth(y)
}

function otterScale(o: Otter): number {
  return depthScale(o.y) * o.size * unit * 1.35
}

function swell(x: number, y: number, t: number): number {
  const d = depth(y)
  const amp = (1.5 + 6 * d) * unit
  const k = 1 / (0.35 + d)
  return (
    amp *
    (Math.sin(x * 0.009 * k + t * 0.8 + y * 0.035) * 0.6 +
      Math.sin(x * 0.021 * k - t * 1.2 + y * 0.05) * 0.4)
  )
}

function addRipple(x: number, y: number, max: number, life = 2): void {
  if (ripples.length >= MAX_RIPPLES) ripples.shift()
  ripples.push({ x, y, age: 0, life, max })
}

function addParticle(
  x: number,
  y: number,
  vx: number,
  vy: number,
  life: number,
  size: number,
  color: string,
): void {
  if (particles.length >= MAX_PARTICLES) particles.shift()
  particles.push({ x, y, vx, vy, life, maxLife: life, size, color })
}

function splash(x: number, y: number, count: number, strength: number): void {
  const s = depthScale(y) * unit
  for (let i = 0; i < count; i += 1) {
    const a = -Math.PI * (0.15 + random() * 0.7)
    const v = (40 + random() * 70) * strength * s
    addParticle(
      x + (random() - 0.5) * 20 * s,
      y,
      Math.cos(a) * v,
      Math.sin(a) * v,
      0.5 + random() * 0.4,
      (1.2 + random() * 1.8) * s,
      'rgba(235, 244, 255, 0.85)',
    )
  }
}

function addGull(fromLeft: boolean, y: number): void {
  if (gulls.length >= MAX_GULLS) gulls.shift()
  const size = (0.7 + random() * 0.6) * unit
  gulls.push({
    x: fromLeft ? -40 * unit : width + 40 * unit,
    y,
    vx: (fromLeft ? 1 : -1) * (45 + random() * 35) * unit,
    flap: random() * TWO_PI,
    size,
  })
}

// ---------- scene construction ----------

function buildKelp(): void {
  kelps.length = 0
  const count = Math.round(clamp((width * height) / 55000, 9, 20))
  for (let i = 0; i < count; i += 1) {
    const y = horizonY + span * (0.08 + 0.85 * random())
    const blades: KelpBlade[] = []
    const n = 4 + Math.floor(random() * 4)
    for (let b = 0; b < n; b += 1) {
      blades.push({
        angle: random() * TWO_PI,
        len: 45 + random() * 60,
        phase: random() * TWO_PI,
        bulbs: 1 + Math.floor(random() * 3),
      })
    }
    kelps.push({
      x: random() * width,
      y,
      blades,
      tint: pick(KELP_TINTS, '#8a7a2f'),
    })
  }
}

function makeOtter(x: number, y: number): Otter {
  return {
    state: 'float',
    x,
    y,
    vx: (random() - 0.5) * 6 * unit,
    vy: 0,
    dir: random() < 0.5 ? -1 : 1,
    size: 0.85 + random() * 0.3,
    fur: pick(FURS, '#5a3b26'),
    face: pick(FACES, '#c9b08f'),
    stateT: 0,
    stateDur: 0,
    timer: 2 + random() * 8,
    holding: 'none',
    tap: 0,
    peek: 0,
    look: 0,
    partner: -1,
    anchor: -1,
    anchorTime: 0,
    pup: false,
    pupLift: 0,
    targetX: x,
    targetY: y,
    blink: random() * 5,
  }
}

function buildOtters(): void {
  otters.length = 0
  const count = Math.round(clamp((width * height) / 90000, 6, 12))
  for (let i = 0; i < count; i += 1) {
    const y = horizonY + span * (0.15 + 0.78 * random())
    otters.push(makeOtter(random() * width, y))
  }
  // One mother with a pup, and a couple of paw-holding pairs.
  const mother = otters[0]
  if (mother) {
    mother.pup = true
    mother.size = 1.1
  }
  for (let i = 1; i + 1 < otters.length && i < 5; i += 2) {
    const a = otters[i]
    const b = otters[i + 1]
    if (!a || !b) continue
    a.partner = i + 1
    b.partner = i
    b.x = a.x + 6 * unit
    b.y = a.y + 22 * unit * depthScale(a.y)
    b.dir = a.dir
  }
}

// ---------- behaviour ----------

function setState(o: Otter, state: OtterState, dur: number): void {
  o.state = state
  o.stateT = 0
  o.stateDur = dur
}

function unpair(index: number): void {
  const o = otters[index]
  if (!o) return
  const p = otters[o.partner]
  if (p && p.partner === index) p.partner = -1
  o.partner = -1
}

function startDive(index: number, tx: number, ty: number): void {
  const o = otters[index]
  if (!o || o.pup) return
  if (o.state === 'dive' || o.state === 'under' || o.state === 'surface') return
  unpair(index)
  o.anchor = -1
  o.holding = 'none'
  o.targetX = clamp(tx, 20 * unit, width - 20 * unit)
  o.targetY = clamp(ty, horizonY + span * 0.06, height - 10 * unit)
  setState(o, 'dive', 0.9)
}

function startRoll(o: Otter): void {
  if (o.state !== 'float' && o.state !== 'groom') return
  setState(o, 'roll', 1.1)
  splash(o.x, o.y, 6, 0.8)
  addRipple(o.x, o.y, 50 * unit * depthScale(o.y), 1.6)
}

function chooseAction(index: number): void {
  const o = otters[index]
  if (!o) return
  if (o.holding !== 'none') {
    setState(o, 'crack', 4 + random() * 2.5)
    return
  }
  const r = random()
  if (o.pup) {
    if (r < 0.5) setState(o, 'groom', 2.5 + random() * 2)
    o.timer = 4 + random() * 6
    return
  }
  if (r < 0.28) setState(o, 'groom', 2.5 + random() * 2)
  else if (r < 0.55 && o.partner < 0 && o.anchor < 0) {
    const a = random() * TWO_PI
    const reach = (90 + random() * 160) * unit
    startDive(index, o.x + Math.cos(a) * reach, o.y + Math.sin(a) * reach * 0.4)
  } else if (r < 0.68) startRoll(o)
  o.timer = 5 + random() * 9
}

function updateOtter(index: number, dt: number, pointerOn: boolean): void {
  const o = otters[index]
  if (!o) return
  const s = otterScale(o)
  o.stateT += dt
  o.blink -= dt
  if (o.blink < -0.14) o.blink = 2 + random() * 5

  // Pointer: lift heads and look; paddle aside if it is right overhead.
  let peekTarget = 0
  if (pointerOn && o.state !== 'under') {
    const dx = pointerX - o.x
    const dy = (pointerY - o.y) * 1.8
    const d = Math.hypot(dx, dy)
    const radius = 230 * unit
    if (d < radius) {
      peekTarget = 1 - d / radius
      o.look += (Math.sign(dx) * o.dir - o.look) * Math.min(1, dt * 4)
      if (d < 60 * unit && o.anchor < 0) {
        o.vx -= (dx / (d + 1)) * 30 * unit * dt
        o.vy -= (dy / (d + 1)) * 12 * unit * dt
      }
    }
  } else {
    o.look += (0 - o.look) * Math.min(1, dt * 2)
  }
  o.peek += (peekTarget - o.peek) * Math.min(1, dt * 3)

  if (o.pup) o.pupLift = Math.max(0, Math.sin(clock * 0.7 + index) - 0.6) * 2.5

  switch (o.state) {
    case 'dive':
      if (o.stateT >= o.stateDur) {
        addRipple(o.x, o.y, 60 * unit * depthScale(o.y), 2.2)
        splash(o.x, o.y, 4, 0.5)
        setState(o, 'under', 3 + random() * 3)
      }
      return
    case 'under': {
      const k = Math.min(1, dt / Math.max(0.1, o.stateDur - o.stateT + dt))
      o.x += (o.targetX - o.x) * k
      o.y += (o.targetY - o.y) * k
      if (random() < dt * 1.5)
        addRipple(o.x, o.y, 12 * unit * depthScale(o.y), 1)
      if (o.stateT >= o.stateDur) {
        o.holding = random() < 0.65 ? 'urchin' : 'clam'
        o.vx = 0
        o.vy = 0
        addRipple(o.x, o.y, 55 * unit * depthScale(o.y), 2)
        splash(o.x, o.y, 9, 0.9)
        setState(o, 'surface', 0.7)
      }
      return
    }
    case 'surface':
      if (o.stateT >= o.stateDur) {
        setState(o, 'float', 0)
        o.timer = 0.6 + random()
      }
      return
    case 'crack': {
      const prev = o.tap
      o.tap = (o.stateT * 2.6) % 1
      // Each time the paws come down, a tap and a few shell bits.
      if (o.tap < prev && o.stateT < o.stateDur - 0.8) {
        const hx = o.x + o.dir * 6 * s
        const hy = o.y + swell(o.x, o.y, clock) - 14 * s
        const color = o.holding === 'urchin' ? '#7a3f7d' : '#d8cdb8'
        for (let i = 0; i < 3; i += 1)
          addParticle(
            hx,
            hy,
            (random() - 0.5) * 50 * s,
            -(20 + random() * 40) * s,
            0.6,
            1.4 * s,
            color,
          )
        addRipple(o.x, o.y, 18 * s, 0.9)
      }
      if (o.stateT >= o.stateDur) {
        o.holding = 'none'
        setState(o, 'float', 0)
        o.timer = 3 + random() * 6
      }
      break
    }
    case 'groom':
    case 'roll':
      if (o.stateT >= o.stateDur) {
        if (o.state === 'roll') splash(o.x, o.y, 5, 0.6)
        setState(o, 'float', 0)
      }
      break
    case 'float':
      o.timer -= dt
      if (o.timer <= 0) chooseAction(index)
      break
  }

  // Drifting on the surface.
  const partner = otters[o.partner]
  if (o.anchor >= 0) {
    const k = kelps[o.anchor]
    o.anchorTime -= dt
    if (!k || o.anchorTime <= 0) o.anchor = -1
    else {
      o.vx += (k.x - o.x) * 0.3 * dt
      o.vy += (k.y - o.y) * 0.3 * dt
    }
  } else if (partner && partner.state !== 'under' && partner.state !== 'dive') {
    // Paw holders drift side by side.
    const gap = 22 * unit * depthScale(o.y)
    const want = index < o.partner ? -gap : gap
    o.vx += (partner.x - o.x) * 0.6 * dt
    o.vy += (partner.y + want - o.y) * 0.9 * dt
    o.dir = partner.dir
  } else {
    o.vx += 0.6 * unit * dt
    // Look for a kelp strand to wrap up in, or a partner to hold.
    if (random() < dt * 0.05) {
      for (let i = 0; i < kelps.length; i += 1) {
        const k = kelps[i]
        if (k && Math.hypot(k.x - o.x, (k.y - o.y) * 1.6) < 60 * unit) {
          o.anchor = i
          o.anchorTime = 14 + random() * 16
          break
        }
      }
    }
    if (o.partner < 0 && !o.pup && random() < dt * 0.04) {
      for (let j = 0; j < otters.length; j += 1) {
        const q = otters[j]
        if (!q || j === index || q.partner >= 0 || q.pup) continue
        if (q.state === 'under' || q.state === 'dive') continue
        if (Math.hypot(q.x - o.x, (q.y - o.y) * 1.6) < 90 * unit) {
          o.partner = j
          q.partner = index
          break
        }
      }
    }
  }
  o.vx *= Math.pow(0.6, dt)
  o.vy *= Math.pow(0.6, dt)
  o.x += o.vx * dt
  o.y += o.vy * dt
  o.y = clamp(o.y, horizonY + span * 0.08, height - 8 * unit)
  const margin = 70 * unit
  if (o.x > width + margin) {
    o.x = -margin
    unpair(index)
  } else if (o.x < -margin) {
    o.x = width + margin
    unpair(index)
  }
}

function simulate(dt: number): void {
  clock += dt
  const pointerOn = !reducedMotion && pointerActive()
  for (let i = 0; i < otters.length; i += 1) updateOtter(i, dt, pointerOn)

  for (let i = ripples.length - 1; i >= 0; i -= 1) {
    const r = ripples[i]
    if (!r) continue
    r.age += dt
    if (r.age >= r.life) ripples.splice(i, 1)
  }
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i]
    if (!p) continue
    p.life -= dt
    p.vy += 160 * unit * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    if (p.life <= 0) particles.splice(i, 1)
  }
  gullTimer -= dt
  if (gullTimer <= 0) {
    addGull(random() < 0.5, horizonY * (0.25 + random() * 0.6))
    gullTimer = 9 + random() * 14
  }
  for (let i = gulls.length - 1; i >= 0; i -= 1) {
    const g = gulls[i]
    if (!g) continue
    g.x += g.vx * dt
    g.y += Math.sin(clock * 0.8 + i) * 4 * unit * dt
    g.flap += dt * (Math.sin(clock * 0.3 + i) > 0.2 ? 0.6 : 6)
    if (g.x < -80 * unit || g.x > width + 80 * unit) gulls.splice(i, 1)
  }
}

// ---------- drawing ----------

function buildBackground(): void {
  backgroundCanvas = document.createElement('canvas')
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  backgroundCanvas.width = Math.round(width * ratio)
  backgroundCanvas.height = Math.round(height * ratio)
  const g = backgroundCanvas.getContext('2d')
  if (!g) return
  g.setTransform(ratio, 0, 0, ratio, 0, 0)

  const sky = g.createLinearGradient(0, 0, 0, horizonY)
  sky.addColorStop(0, '#34366a')
  sky.addColorStop(0.45, '#8a5e8e')
  sky.addColorStop(0.8, '#f0a27a')
  sky.addColorStop(1, '#ffd49a')
  g.fillStyle = sky
  g.fillRect(0, 0, width, horizonY + 1)

  // Soft cloud streaks.
  for (let i = 0; i < 6; i += 1) {
    const cy = horizonY * (0.2 + random() * 0.6)
    const cx = random() * width
    const cw = (120 + random() * 220) * unit
    const ch = (5 + random() * 7) * unit
    const cloud = g.createRadialGradient(cx, cy, 0, cx, cy, cw)
    cloud.addColorStop(0, 'rgba(255, 196, 180, 0.35)')
    cloud.addColorStop(1, 'rgba(255, 196, 180, 0)')
    g.save()
    g.translate(cx, cy)
    g.scale(1, ch / cw)
    g.translate(-cx, -cy)
    g.fillStyle = cloud
    g.beginPath()
    g.arc(cx, cy, cw, 0, TWO_PI)
    g.fill()
    g.restore()
  }

  // Sun and its glow.
  const glow = g.createRadialGradient(
    sunX,
    sunY,
    sunR * 0.5,
    sunX,
    sunY,
    sunR * 7,
  )
  glow.addColorStop(0, 'rgba(255, 226, 160, 0.75)')
  glow.addColorStop(1, 'rgba(255, 200, 140, 0)')
  g.fillStyle = glow
  g.fillRect(0, 0, width, horizonY)
  g.fillStyle = '#fff1c9'
  g.beginPath()
  g.arc(sunX, sunY, sunR, 0, TWO_PI)
  g.fill()

  // Rocky headland with cypress trees on the far side.
  const portrait = width < height
  const startX = width * (portrait ? 0.55 : 0.62)
  g.fillStyle = '#3e2f4c'
  g.beginPath()
  g.moveTo(startX, horizonY + 1)
  let hx = startX
  while (hx < width + 20) {
    const t = (hx - startX) / (width - startX + 1)
    const hy =
      horizonY -
      (6 + 34 * Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5)) * unit
    g.lineTo(hx, hy - random() * 3 * unit)
    hx += 12 * unit
  }
  g.lineTo(width + 20, horizonY + 1)
  g.closePath()
  g.fill()
  g.fillStyle = '#33263f'
  for (let i = 0; i < 5; i += 1) {
    const tx = startX + (width - startX) * (0.3 + i * 0.14)
    const t = (tx - startX) / (width - startX + 1)
    const base =
      horizonY -
      (6 + 34 * Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5)) * unit
    const th = (16 + random() * 14) * unit
    g.beginPath()
    g.ellipse(tx, base - th * 0.6, th * 0.9, th * 0.45, -0.15, 0, TWO_PI)
    g.ellipse(
      tx + th * 0.5,
      base - th * 0.85,
      th * 0.6,
      th * 0.3,
      0.1,
      0,
      TWO_PI,
    )
    g.fill()
    g.fillRect(tx - unit, base - th * 0.6, 2 * unit, th * 0.6)
  }

  // The sea.
  const sea = g.createLinearGradient(0, horizonY, 0, height)
  sea.addColorStop(0, '#d9a07f')
  sea.addColorStop(0.18, '#8d7a8e')
  sea.addColorStop(0.55, '#3f5877')
  sea.addColorStop(1, '#1d3049')
  g.fillStyle = sea
  g.fillRect(0, horizonY, width, height - horizonY)

  // Warm reflection column under the sun.
  const column = g.createLinearGradient(
    sunX - 90 * unit,
    0,
    sunX + 90 * unit,
    0,
  )
  column.addColorStop(0, 'rgba(255, 210, 150, 0)')
  column.addColorStop(0.5, 'rgba(255, 210, 150, 0.22)')
  column.addColorStop(1, 'rgba(255, 210, 150, 0)')
  g.fillStyle = column
  g.fillRect(sunX - 90 * unit, horizonY, 180 * unit, height - horizonY)
}

function drawWater(g: CanvasRenderingContext2D): void {
  // Swell highlight lines.
  g.lineWidth = Math.max(0.6, unit)
  const rows = 16
  for (let r = 0; r < rows; r += 1) {
    const t = (r + 0.5) / rows
    const y0 = horizonY + span * t * t
    g.strokeStyle = `rgba(255, 225, 200, ${0.05 + 0.08 * (1 - t)})`
    g.beginPath()
    const step = 14 * unit
    for (let x = -step; x <= width + step; x += step) {
      const y = y0 + swell(x, y0, clock)
      if (x === -step) g.moveTo(x, y)
      else g.lineTo(x, y)
    }
    g.stroke()
  }

  // Glitter path under the sun.
  const frame = Math.floor(clock * 4)
  for (let i = 0; i < 70; i += 1) {
    const hy = hash(i * 3.1 + frame * 0.37)
    const y = horizonY + span * hy * hy * 0.95 + 2
    const spread = (20 + 110 * depth(y)) * unit
    const x = sunX + (hash(i * 7.7 + frame) - 0.5) * 2 * spread
    const w = (3 + 14 * depth(y)) * unit * (0.4 + hash(i + frame * 1.3))
    const a = (0.3 + 0.5 * hash(i * 1.9 + frame)) * (1 - depth(y) * 0.5)
    g.fillStyle = `rgba(255, 236, 190, ${a})`
    g.fillRect(x - w / 2, y + swell(x, y, clock), w, Math.max(1, unit * 1.2))
  }
}

function drawRipples(g: CanvasRenderingContext2D): void {
  for (const r of ripples) {
    const t = r.age / r.life
    const rad = r.max * (0.2 + 0.8 * Math.sqrt(t))
    g.strokeStyle = `rgba(240, 236, 230, ${0.5 * (1 - t)})`
    g.lineWidth = Math.max(0.6, 1.4 * unit * depthScale(r.y))
    g.beginPath()
    g.ellipse(r.x, r.y + swell(r.x, r.y, clock), rad, rad * 0.34, 0, 0, TWO_PI)
    g.stroke()
  }
}

function drawKelp(g: CanvasRenderingContext2D, k: Kelp): void {
  const s = depthScale(k.y) * unit
  const cy = k.y + swell(k.x, k.y, clock)
  g.lineCap = 'round'
  for (const b of k.blades) {
    const sway = Math.sin(clock * 0.7 + b.phase) * 0.25
    const a = b.angle + sway
    const len = b.len * s
    const ex = k.x + Math.cos(a) * len
    const ey = cy + Math.sin(a) * len * 0.35
    const mx = k.x + Math.cos(a + 0.35) * len * 0.55
    const my = cy + Math.sin(a + 0.35) * len * 0.2
    g.strokeStyle = k.tint
    g.lineWidth = 6 * s
    g.beginPath()
    g.moveTo(k.x, cy)
    g.quadraticCurveTo(
      mx,
      my,
      ex,
      ey + swell(ex, k.y, clock) - swell(k.x, k.y, clock),
    )
    g.stroke()
    g.strokeStyle = 'rgba(230, 210, 120, 0.35)'
    g.lineWidth = 1.2 * s
    g.stroke()
    for (let i = 1; i <= b.bulbs; i += 1) {
      const t = i / (b.bulbs + 1)
      const bx = k.x + (ex - k.x) * t
      const by = cy + (ey - cy) * t
      g.fillStyle = '#a8963f'
      g.beginPath()
      g.ellipse(bx, by, 3 * s, 2.2 * s, a, 0, TWO_PI)
      g.fill()
      g.fillStyle = 'rgba(255, 240, 180, 0.6)'
      g.beginPath()
      g.arc(bx - s, by - 0.8 * s, 0.9 * s, 0, TWO_PI)
      g.fill()
    }
  }
}

function drawCatch(
  g: CanvasRenderingContext2D,
  kind: Catch,
  x: number,
  y: number,
  s: number,
): void {
  if (kind === 'urchin') {
    g.strokeStyle = '#5a2a5e'
    g.lineWidth = 0.8 * s
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TWO_PI
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + Math.cos(a) * 6 * s, y + Math.sin(a) * 6 * s)
      g.stroke()
    }
    g.fillStyle = '#7a3f7d'
    g.beginPath()
    g.arc(x, y, 3.6 * s, 0, TWO_PI)
    g.fill()
  } else if (kind === 'clam') {
    g.fillStyle = '#d8cdb8'
    g.beginPath()
    g.ellipse(x, y, 5 * s, 3.4 * s, 0, 0, TWO_PI)
    g.fill()
    g.strokeStyle = '#9d8f78'
    g.lineWidth = 0.7 * s
    for (let i = -1; i <= 1; i += 1) {
      g.beginPath()
      g.moveTo(x, y + 3 * s)
      g.lineTo(x + i * 3.5 * s, y - 2.6 * s)
      g.stroke()
    }
  }
}

function drawOtter(g: CanvasRenderingContext2D, o: Otter): void {
  if (o.state === 'under') return
  const s = otterScale(o)
  const wy = o.y + swell(o.x, o.y, clock)
  const tilt =
    (swell(o.x + 20 * unit, o.y, clock) - swell(o.x - 20 * unit, o.y, clock)) /
    (40 * unit)

  // Dive and surface: tilt head-down and sink, or bob up.
  let sink = 0
  let diveRot = 0
  let alpha = 1
  if (o.state === 'dive') {
    const t = o.stateT / o.stateDur
    diveRot = -t * 1.3
    sink = t * t * 18 * s
    alpha = 1 - t * t * 0.9
  } else if (o.state === 'surface') {
    const t = o.stateT / o.stateDur
    sink = (1 - t) * 12 * s
    alpha = 0.3 + 0.7 * t
  }

  // Roll: the body turns over along its long axis.
  let roll = 1
  if (o.state === 'roll') roll = Math.cos((o.stateT / o.stateDur) * TWO_PI)
  let wiggle = 0
  if (o.state === 'groom') wiggle = Math.sin(o.stateT * 9) * 0.12

  g.save()
  g.globalAlpha = alpha
  g.translate(o.x, wy + sink)
  g.rotate(Math.atan(tilt) * 0.6 + diveRot * o.dir)
  g.scale(o.dir, 1)

  // Water shadow and waterline.
  g.fillStyle = 'rgba(15, 25, 45, 0.35)'
  g.beginPath()
  g.ellipse(0, 4 * s, 40 * s, 8 * s, 0, 0, TWO_PI)
  g.fill()

  const belly = roll > 0
  const by = Math.abs(roll)

  // Tail.
  g.fillStyle = o.fur
  g.beginPath()
  g.moveTo(-28 * s, -2 * s)
  g.quadraticCurveTo(-46 * s, -3 * s, -54 * s, 1 * s)
  g.quadraticCurveTo(-46 * s, 4 * s, -28 * s, 4 * s)
  g.closePath()
  g.fill()

  // Hind feet poking up from the water.
  if (belly && o.state !== 'dive') {
    for (let i = 0; i < 2; i += 1) {
      const fx = (-26 - i * 5) * s
      const lift = (7 + Math.sin(clock * 1.6 + i + o.size * 9) * 1.5) * s * by
      g.fillStyle = '#3d281a'
      g.beginPath()
      g.ellipse(fx, -lift, 3.2 * s, 4.8 * s, -0.5 + i * 0.25, 0, TWO_PI)
      g.fill()
    }
  }

  // Body.
  g.save()
  g.rotate(wiggle)
  g.fillStyle = o.fur
  g.beginPath()
  g.ellipse(0, 0, 32 * s, (6 + 6 * by) * s, 0, 0, TWO_PI)
  g.fill()
  if (belly) {
    g.fillStyle = 'rgba(160, 120, 85, 0.45)'
    g.beginPath()
    g.ellipse(4 * s, -4 * s * by, 22 * s, 4 * s * by, 0, 0, TWO_PI)
    g.fill()
  }
  // Wet sheen along the back edge.
  g.strokeStyle = 'rgba(255, 220, 180, 0.35)'
  g.lineWidth = 1 * s
  g.beginPath()
  g.ellipse(0, 0, 31 * s, (5.5 + 6 * by) * s, 0, Math.PI * 1.1, Math.PI * 1.7)
  g.stroke()

  // Kelp strand wrapped across the belly when anchored.
  if (o.anchor >= 0) {
    g.strokeStyle = '#8a7a2f'
    g.lineWidth = 2.6 * s
    g.beginPath()
    g.moveTo(-6 * s, -10 * s * by)
    g.quadraticCurveTo(-2 * s, 2 * s, -10 * s, 14 * s)
    g.stroke()
  }

  // Pup asleep on the chest, lifting its head now and then.
  if (o.pup && belly) {
    g.fillStyle = '#9b7a58'
    g.beginPath()
    g.ellipse(8 * s, -10 * s * by, 12 * s, 6 * s, 0, 0, TWO_PI)
    g.fill()
    g.fillStyle = '#c8ad88'
    g.beginPath()
    g.arc(19 * s, (-12 - o.pupLift) * s * by, 5 * s, 0, TWO_PI)
    g.fill()
    g.fillStyle = '#2a1a10'
    g.beginPath()
    g.arc(22 * s, (-13 - o.pupLift) * s * by, 0.9 * s, 0, TWO_PI)
    g.fill()
  }

  // Forepaws, a stone and the catch when cracking or carrying.
  if (belly && !o.pup) {
    let pawY = -10 * s * by
    if (o.state === 'crack') {
      const lift = o.tap < 0.7 ? o.tap / 0.7 : 1 - (o.tap - 0.7) / 0.3
      g.fillStyle = '#8a8580'
      g.beginPath()
      g.ellipse(4 * s, -11 * s * by, 6 * s, 3.4 * s, 0, 0, TWO_PI)
      g.fill()
      pawY = (-14 - lift * 10) * s * by
      drawCatch(g, o.holding, 8 * s, pawY - 3 * s, s)
    } else if (o.holding !== 'none') {
      drawCatch(g, o.holding, 12 * s, pawY - 4 * s, s)
    }
    g.fillStyle = '#3d281a'
    g.beginPath()
    g.ellipse(10 * s, pawY, 3 * s, 2.4 * s, 0, 0, TWO_PI)
    g.ellipse(14 * s, pawY + 1 * s, 3 * s, 2.4 * s, 0, 0, TWO_PI)
    g.fill()
  }
  g.restore()

  // Head: pale face, lifted when peeking.
  const lift = (o.peek * 8 + (o.state === 'crack' ? 3 : 0)) * s
  const hx = 34 * s
  const hy = (-4 * by - lift) * (belly ? 1 : 0.3)
  g.fillStyle = o.fur
  g.beginPath()
  g.ellipse(28 * s, hy * 0.5, 8 * s, 7 * s, 0, 0, TWO_PI)
  g.fill()
  g.fillStyle = belly ? o.face : o.fur
  g.beginPath()
  g.arc(hx, hy, 10 * s, 0, TWO_PI)
  g.fill()
  // Ears.
  g.fillStyle = o.fur
  g.beginPath()
  g.arc(hx - 6 * s, hy - 7 * s, 2.4 * s, 0, TWO_PI)
  g.arc(hx + 4 * s, hy - 8.5 * s, 2.4 * s, 0, TWO_PI)
  g.fill()
  if (belly) {
    const lookShift = o.look * 2.5 * s
    // Eyes.
    g.fillStyle = '#1e140c'
    if (o.blink > 0) {
      g.beginPath()
      g.arc(hx + 1 * s + lookShift, hy - 3 * s, 1.5 * s, 0, TWO_PI)
      g.arc(hx + 6 * s + lookShift, hy - 2.5 * s, 1.5 * s, 0, TWO_PI)
      g.fill()
    } else {
      g.fillRect(hx - 0.5 * s + lookShift, hy - 3 * s, 3 * s, 0.8 * s)
      g.fillRect(hx + 4.5 * s + lookShift, hy - 2.5 * s, 3 * s, 0.8 * s)
    }
    // Nose and whiskers.
    g.beginPath()
    g.ellipse(
      hx + 7.5 * s + lookShift,
      hy + 1.5 * s,
      2 * s,
      1.4 * s,
      0,
      0,
      TWO_PI,
    )
    g.fill()
    g.strokeStyle = 'rgba(255, 250, 240, 0.7)'
    g.lineWidth = 0.5 * s
    for (let i = -1; i <= 1; i += 1) {
      g.beginPath()
      g.moveTo(hx + 6 * s, hy + 3 * s)
      g.lineTo(hx + 15 * s, hy + (3 + i * 2.5) * s)
      g.stroke()
    }
  }

  g.restore()
}

function drawParticles(g: CanvasRenderingContext2D): void {
  for (const p of particles) {
    g.globalAlpha = clamp(p.life / p.maxLife, 0, 1)
    g.fillStyle = p.color
    g.beginPath()
    g.arc(p.x, p.y, p.size, 0, TWO_PI)
    g.fill()
  }
  g.globalAlpha = 1
}

function drawGulls(g: CanvasRenderingContext2D): void {
  g.strokeStyle = 'rgba(45, 35, 60, 0.85)'
  g.lineCap = 'round'
  for (const gull of gulls) {
    const s = gull.size
    const w = Math.sin(gull.flap) * 5 * s
    g.lineWidth = 1.8 * s
    g.beginPath()
    g.moveTo(gull.x - 12 * s, gull.y - w)
    g.quadraticCurveTo(gull.x - 5 * s, gull.y - 6 * s - w * 0.5, gull.x, gull.y)
    g.quadraticCurveTo(
      gull.x + 5 * s,
      gull.y - 6 * s - w * 0.5,
      gull.x + 12 * s,
      gull.y - w,
    )
    g.stroke()
  }
}

function drawScene(): void {
  const g = context
  if (!g) return
  g.clearRect(0, 0, width, height)
  if (backgroundCanvas) g.drawImage(backgroundCanvas, 0, 0, width, height)
  drawWater(g)
  drawRipples(g)

  // Painter's order: kelp and otters back to front.
  const items: { y: number; draw: () => void }[] = []
  for (const k of kelps)
    items.push({ y: k.y - 0.5, draw: () => drawKelp(g, k) })
  for (const o of otters) items.push({ y: o.y, draw: () => drawOtter(g, o) })
  items.sort((a, b) => a.y - b.y)
  for (const item of items) item.draw()

  drawParticles(g)
  drawGulls(g)

  const vignette = g.createRadialGradient(
    width / 2,
    height * 0.55,
    Math.min(width, height) * 0.3,
    width / 2,
    height * 0.55,
    Math.max(width, height) * 0.85,
  )
  vignette.addColorStop(0, 'rgba(15, 12, 30, 0)')
  vignette.addColorStop(1, 'rgba(15, 12, 30, 0.45)')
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
    // Sky: gulls glide past at that height.
    const fromLeft = point.x > width / 2
    addGull(fromLeft, point.y)
    addGull(fromLeft, point.y + 18 * unit)
    return
  }
  // An otter: it rolls over with a splash.
  let best = -1
  let bestD = Infinity
  for (let i = 0; i < otters.length; i += 1) {
    const o = otters[i]
    if (!o || o.state === 'under') continue
    const s = otterScale(o)
    const d = Math.hypot(point.x - o.x, (point.y - o.y) * 1.8)
    if (d < 40 * s && d < bestD) {
      best = i
      bestD = d
    }
  }
  const hit = otters[best]
  if (hit) {
    startRoll(hit)
    return
  }
  // Open water: the nearest free otter dives to forage there.
  addRipple(point.x, point.y, 40 * unit * depthScale(point.y), 1.4)
  let diver = -1
  bestD = Infinity
  for (let i = 0; i < otters.length; i += 1) {
    const o = otters[i]
    if (!o || o.pup) continue
    if (o.state !== 'float' && o.state !== 'groom') continue
    const d = Math.hypot(point.x - o.x, point.y - o.y)
    if (d < bestD) {
      diver = i
      bestD = d
    }
  }
  if (diver >= 0) startDive(diver, point.x, point.y)
}

// ---------- lifecycle ----------

function resetScene(): void {
  seedState = 20261212
  clock = 0
  gullTimer = 3
  ripples.length = 0
  particles.length = 0
  gulls.length = 0
  buildKelp()
  buildOtters()
  addGull(true, horizonY * 0.45)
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
  horizonY = height * (portrait ? 0.3 : 0.36)
  span = height - horizonY
  sunX = width * (portrait ? 0.32 : 0.3)
  sunR = 24 * unit
  sunY = horizonY - sunR * 0.55
  seedState = 12122026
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
  otters.length = 0
  kelps.length = 0
  ripples.length = 0
  particles.length = 0
  gulls.length = 0
})
</script>

<style scoped>
.sea-otter-kelp-raft {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
