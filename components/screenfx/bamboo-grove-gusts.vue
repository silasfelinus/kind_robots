<template>
  <canvas ref="canvasRef" class="bamboo-grove-gusts" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A bamboo grove on a still morning, seen from a mossy path beside a stone
// lantern. Each culm is a damped cantilever: taller culms sway more slowly
// (their natural frequency falls with height) and the leaves add drag that
// both catches the wind and damps the swing. Wind arrives as gust fronts that
// roll across the grove from upwind, so the sway visibly travels: each culm
// leans when the front reaches it, overshoots and rings down at its own
// pitch. Drag goes with the square of the wind speed, and where it blows
// hardest the leaves flip to show their pale undersides, so every gust can be
// seen as a silver band sweeping through the canopy. Neighbouring culms in a
// clump swing at different frequencies and knock together, trading momentum
// with a hollow clack. Stripped leaves ride the wind down and skitter along
// the path, and the dappled light on the ground shifts as the canopy moves.
// The pointer is a breeze: sweep it sideways to push the grove. A click on a
// culm knocks it, a click on the path lifts a whirl of leaves and a click in
// the canopy sends a fresh gust from there.

const TWO_PI = Math.PI * 2
const MAX_LEAVES = 280
const MAX_CLACKS = 24
const MAX_GUSTS = 6
const MAX_MOTES = 70
const CLICK_COOLDOWN_MS = 350

interface Branch {
  s: number
  side: number
  len: number
  droop: number
  count: number
  phase: number
}

interface Culm {
  layer: number
  x: number
  base: number
  height: number
  width: number
  nodes: number
  theta: number
  vel: number
  omega: number
  zeta: number
  drag: number
  gust: number
  color: readonly [number, number, number]
  branches: Branch[]
  clackAt: number
}

interface Gust {
  front: number
  speed: number
  spread: number
  strength: number
}

interface Leaf {
  x: number
  y: number
  vx: number
  vy: number
  ang: number
  spin: number
  size: number
  floor: number
  life: number
  landed: boolean
  tint: number
}

interface Clack {
  x: number
  y: number
  age: number
  power: number
}

interface Mote {
  x: number
  y: number
  phase: number
}

const CULM_COLORS = [
  [66, 112, 46],
  [84, 128, 52],
  [104, 140, 58],
  [58, 98, 52],
  [150, 146, 70],
] as const

const LEAF_TINTS = [
  [96, 140, 56],
  [128, 156, 62],
  [176, 164, 82],
  [196, 150, 74],
] as const

const culms: Culm[] = []
const gusts: Gust[] = []
const leaves: Leaf[] = []
const clacks: Clack[] = []
const motes: Mote[] = []

let context: CanvasRenderingContext2D | null = null
let backdrop: HTMLCanvasElement | null = null
let shade: HTMLCanvasElement | null = null
let pixelRatio = 1
let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null
let animationFrameId: number | null = null
let lastFrameTs = 0
let clock = 0
let width = 1
let height = 1
let reducedMotion = false
let seed = 1
let nextGustAt = 0
let leafCursor = 0
let meanSway = 0

let horizonY = 0
let groundY = 0
let lanternX = 0

let pointerX = -1e4
let pointerY = -1e4
let pointerWind = 0
let lastPointerTs = 0
let lastClickTs = 0
let pendingClick: { x: number; y: number } | null = null

function random(): number {
  seed = (seed + 0x6d2b79f5) | 0
  let t = seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function unit(): number {
  return Math.min(width, height) / 700
}

function smoothstep(a: number, b: number, v: number): number {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Deflection shape of a cantilever under a load spread over its crown,
// normalised so the tip (s = 1) moves by theta * height.
function bendShape(s: number): number {
  return (s * s * (3 - s)) / 2
}

function bendSlope(s: number): number {
  return (6 * s - 3 * s * s) / 2
}

function culmPoint(culm: Culm, s: number): { x: number; y: number } {
  const lean = culm.theta
  return {
    x: culm.x + lean * culm.height * bendShape(s),
    y: culm.base - culm.height * s * (1 - 0.18 * lean * lean),
  }
}

function windAt(x: number, y = groundY * 0.5): number {
  let wind =
    0.22 + Math.sin(clock * 0.13) * 0.08 + Math.sin(clock * 0.47) * 0.04
  for (const gust of gusts) {
    const d = (x - gust.front) / gust.spread
    wind += gust.strength * Math.exp(-d * d)
  }
  if (pointerWind !== 0) {
    const r = 150 * unit()
    const dx = (x - pointerX) / r
    const dy = (y - pointerY) / (r * 3)
    wind += pointerWind * Math.exp(-dx * dx - dy * dy)
  }
  return wind
}

function addCulm(
  layer: number,
  x: number,
  base: number,
  culmHeight: number,
  culmWidth: number,
): void {
  const color =
    CULM_COLORS[Math.floor(random() * CULM_COLORS.length)] ?? CULM_COLORS[0]
  const frequency = (0.42 + random() * 0.12) * Math.sqrt(height / culmHeight)
  const nodes = Math.round(9 + random() * 6)
  const branches: Branch[] = []
  if (layer > 0) {
    let side = random() < 0.5 ? -1 : 1
    for (let n = 0; n < nodes; n += 1) {
      const s = (n + 0.5) / nodes
      if (s < 0.42) continue
      side = -side
      branches.push({
        s,
        side,
        len: (0.06 + random() * 0.05) * culmHeight * (1.15 - s * 0.4),
        droop: 0.35 + random() * 0.4,
        count: 3 + Math.floor(random() * 3),
        phase: random() * TWO_PI,
      })
    }
  }
  culms.push({
    layer,
    x,
    base,
    height: culmHeight,
    width: culmWidth,
    nodes,
    theta: 0,
    vel: 0,
    omega: TWO_PI * frequency,
    zeta: 0.05 + random() * 0.03,
    drag: 0.7 + random() * 0.4,
    gust: 0,
    color,
    branches,
    clackAt: 0,
  })
}

function buildGrove(): void {
  culms.length = 0
  const u = unit()
  horizonY = height * 0.62
  groundY = height * 0.72
  lanternX = width * (width > height ? 0.2 : 0.16)

  const farCount = Math.max(18, Math.round(width / 24))
  for (let i = 0; i < farCount; i += 1) {
    const x = (i + random()) * (width / farCount)
    addCulm(
      0,
      x,
      horizonY + random() * 6 * u,
      height * (0.5 + random() * 0.2),
      3 * u,
    )
  }

  const midCount = Math.max(9, Math.round(width / 52))
  for (let i = 0; i < midCount; i += 1) {
    const x = (i + 0.2 + random() * 0.6) * (width / midCount)
    const base = groundY + (random() * 0.05 - 0.01) * height
    addCulm(
      1,
      x,
      base,
      height * (0.72 + random() * 0.2),
      (6 + random() * 2.5) * u,
    )
  }

  let x = -random() * 60 * u
  while (x < width + 60 * u) {
    const clump = 1 + Math.floor(random() * 3)
    for (let c = 0; c < clump; c += 1) {
      const culmWidth = (13 + random() * 7) * u
      if (Math.abs(x - lanternX) > 70 * u) {
        const base = height * (0.9 + random() * 0.1)
        addCulm(2, x, base, height * (1.0 + random() * 0.25), culmWidth)
      }
      x += culmWidth * (2.2 + random() * 1.4)
    }
    x += (90 + random() * 120) * u
  }
  culms.sort((a, b) => a.layer - b.layer || a.x - b.x)

  motes.length = 0
  for (let i = 0; i < MAX_MOTES; i += 1) {
    motes.push({
      x: random() * width,
      y: random() * groundY,
      phase: random() * TWO_PI,
    })
  }
}

function spawnGust(front: number, strength: number): void {
  if (gusts.length >= MAX_GUSTS) gusts.shift()
  gusts.push({
    front,
    speed: width * (0.17 + random() * 0.12),
    spread: width * (0.14 + random() * 0.12),
    strength,
  })
}

function scheduleGusts(): void {
  if (clock < nextGustAt) return
  const strength = 0.55 + random() * 0.6
  spawnGust(-width * 0.35, strength)
  const inSet = random() < 0.35
  nextGustAt = clock + (inSet ? 1.4 + random() * 1.2 : 4 + random() * 5)
}

function stepGusts(dt: number): void {
  for (let g = gusts.length - 1; g >= 0; g -= 1) {
    const gust = gusts[g]
    if (!gust) continue
    gust.front += gust.speed * dt
    if (gust.front - gust.spread * 2 > width) gusts.splice(g, 1)
  }
  pointerWind *= Math.exp(-dt * 2.5)
  if (Math.abs(pointerWind) < 0.01) pointerWind = 0
}

function shedLeaf(x: number, y: number, burst = 0): void {
  const u = unit()
  const leaf: Leaf = {
    x,
    y,
    vx: (random() - 0.5) * 40 * u + burst * (random() - 0.5) * 220 * u,
    vy: -burst * (80 + random() * 160) * u,
    ang: random() * TWO_PI,
    spin: (random() - 0.5) * 6,
    size: (5 + random() * 4) * u,
    floor: height * (0.76 + random() * 0.23),
    life: 1,
    landed: false,
    tint: Math.floor(random() * LEAF_TINTS.length),
  }
  if (leaves.length < MAX_LEAVES) {
    leaves.push(leaf)
  } else {
    leaves[leafCursor] = leaf
    leafCursor = (leafCursor + 1) % MAX_LEAVES
  }
}

function stepCulms(dt: number): void {
  let swaySum = 0
  let swayCount = 0
  for (const culm of culms) {
    const crown = culmPoint(culm, 0.75)
    const wind = windAt(culm.x, crown.y)
    culm.gust += (Math.abs(wind) - culm.gust) * Math.min(1, dt * 4)
    const force = culm.drag * 0.75 * wind * Math.abs(wind)
    const zeta = culm.zeta + 0.04 * Math.min(1.5, culm.gust)
    const omega = culm.omega
    const accel =
      force * (omega * omega) * 0.11 -
      2 * zeta * omega * culm.vel -
      omega * omega * culm.theta
    culm.vel += accel * dt
    culm.theta += culm.vel * dt
    culm.theta = Math.max(-0.32, Math.min(0.32, culm.theta))
    if (culm.layer === 2) {
      swaySum += culm.theta
      swayCount += 1
    }
    if (culm.layer > 0 && culm.gust > 0.7 && culm.branches.length > 0) {
      const rate = (culm.gust - 0.7) * (culm.layer === 2 ? 1.4 : 0.6)
      if (random() < rate * dt) {
        const branch =
          culm.branches[Math.floor(random() * culm.branches.length)]
        if (branch) {
          const p = culmPoint(culm, branch.s)
          shedLeaf(p.x + branch.side * branch.len * 0.6, p.y)
        }
      }
    }
  }
  meanSway = swayCount > 0 ? swaySum / swayCount : 0
}

function collideCulms(): void {
  const u = unit()
  for (let i = 0; i < culms.length - 1; i += 1) {
    const a = culms[i]
    const b = culms[i + 1]
    if (!a || !b || a.layer !== b.layer || a.layer === 0) continue
    const s = 0.8
    const k = bendShape(s)
    const ax = a.x + a.theta * a.height * k
    const bx = b.x + b.theta * b.height * k
    const minGap = (a.width + b.width) * 0.55
    const gap = bx - ax
    if (gap >= minGap) continue
    const ua = a.vel * a.height * k
    const ub = b.vel * b.height * k
    const overlap = minGap - gap
    a.theta -= overlap / 2 / (a.height * k)
    b.theta += overlap / 2 / (b.height * k)
    if (ua <= ub) continue
    const mean = (ua + ub) / 2
    const half = ((ua - ub) / 2) * 0.35
    a.vel = (mean - half) / (a.height * k)
    b.vel = (mean + half) / (b.height * k)
    const impact = ua - ub
    if (impact > 30 * u && clock - a.clackAt > 0.25) {
      a.clackAt = clock
      const y = (culmPoint(a, s).y + culmPoint(b, s).y) / 2
      if (clacks.length >= MAX_CLACKS) clacks.shift()
      clacks.push({
        x: (ax + bx) / 2,
        y,
        age: 0,
        power: Math.min(1, impact / (220 * u)),
      })
    }
  }
}

function stepLeaves(dt: number): void {
  const u = unit()
  for (let i = leaves.length - 1; i >= 0; i -= 1) {
    const leaf = leaves[i]
    if (!leaf) continue
    const wind = windAt(leaf.x, leaf.y)
    if (leaf.landed) {
      if (Math.abs(wind) > 0.75) {
        leaf.vx += (wind * 90 * u - leaf.vx) * Math.min(1, dt * 2)
        leaf.spin = leaf.vx * 0.02
      } else {
        leaf.vx *= Math.exp(-dt * 6)
        leaf.spin *= Math.exp(-dt * 6)
      }
      leaf.life -= dt * 0.035
    } else {
      const flutter = Math.sin(clock * 3.1 + leaf.ang * 2) * 26 * u
      leaf.vx += (wind * 150 * u + flutter - leaf.vx) * Math.min(1, dt * 1.6)
      leaf.vy += (34 * u - leaf.vy) * Math.min(1, dt * 1.2)
      leaf.vy += 60 * u * dt
      leaf.spin += (Math.sin(clock * 2 + i) * 0.8 - leaf.spin * 0.2) * dt
      if (leaf.y >= leaf.floor && leaf.vy > 0) {
        leaf.landed = true
        leaf.y = leaf.floor
        leaf.vy = 0
        leaf.spin = 0
      }
    }
    leaf.x += leaf.vx * dt
    leaf.y += leaf.vy * dt
    leaf.ang += leaf.spin * dt
    if (leaf.x > width + 30) leaf.x -= width + 60
    if (leaf.x < -30) leaf.x += width + 60
    if (leaf.life <= 0) leaves.splice(i, 1)
  }
  if (leafCursor >= leaves.length) leafCursor = 0
  for (let c = clacks.length - 1; c >= 0; c -= 1) {
    const clack = clacks[c]
    if (!clack) continue
    clack.age += dt
    if (clack.age > 0.9) clacks.splice(c, 1)
  }
  for (const mote of motes) {
    mote.x +=
      (windAt(mote.x, mote.y) * 22 + Math.sin(clock + mote.phase) * 4) * u * dt
    mote.y += Math.sin(clock * 0.7 + mote.phase * 3) * 6 * u * dt
    if (mote.x > width + 10) mote.x = -10
    if (mote.x < -10) mote.x = width + 10
  }
}

function applyClick(x: number, y: number): void {
  const u = unit()
  let target: Culm | null = null
  let best = Infinity
  for (let i = culms.length - 1; i >= 0; i -= 1) {
    const culm = culms[i]
    if (!culm || culm.layer === 0) continue
    const s = (culm.base - y) / culm.height
    if (s < 0 || s > 1) continue
    const p = culmPoint(culm, s)
    const d = Math.abs(p.x - x)
    const reach = culm.width * 0.5 + 12 * u
    if (d < reach && d < best) {
      best = d
      target = culm
      if (culm.layer === 2) break
    }
  }
  if (target) {
    const s = Math.max(0.1, (target.base - y) / target.height)
    const p = culmPoint(target, s)
    const dir = x < p.x ? 1 : -1
    target.vel += (dir * 0.22) / Math.max(0.3, s)
    if (clacks.length >= MAX_CLACKS) clacks.shift()
    clacks.push({ x: p.x, y: p.y, age: 0, power: 0.9 })
    for (let k = 0; k < 4; k += 1) {
      const branch =
        target.branches[Math.floor(random() * target.branches.length)]
      if (!branch) continue
      const b = culmPoint(target, branch.s)
      shedLeaf(b.x + branch.side * branch.len * 0.5, b.y)
    }
    return
  }
  if (y > groundY) {
    for (let k = 0; k < 14; k += 1) {
      shedLeaf(x + (random() - 0.5) * 30 * u, y - random() * 10 * u, 1)
    }
    pointerWind += 0.4 * (random() < 0.5 ? -1 : 1)
    pointerX = x
    pointerY = y
    return
  }
  spawnGust(x - width * 0.1, 0.9 + random() * 0.4)
}

function drawSky(): void {
  if (!context) return
  const sky = context.createLinearGradient(0, 0, 0, groundY)
  sky.addColorStop(0, '#dfe8c8')
  sky.addColorStop(0.5, '#eef0cf')
  sky.addColorStop(1, '#f6e9c2')
  context.fillStyle = sky
  context.fillRect(0, 0, width, groundY + 2)
  const sun = context.createRadialGradient(
    width * 0.82,
    height * 0.08,
    0,
    width * 0.82,
    height * 0.08,
    Math.max(width, height) * 0.5,
  )
  sun.addColorStop(0, 'rgba(255, 246, 210, 0.9)')
  sun.addColorStop(1, 'rgba(255, 246, 210, 0)')
  context.fillStyle = sun
  context.fillRect(0, 0, width, groundY)
}

const culmXs = new Float32Array(24)
const culmYs = new Float32Array(24)

function strokeCulm(culm: Culm, alpha: number): void {
  if (!context) return
  const [r, g, b] = culm.color
  const segments = Math.min(23, culm.nodes)
  for (let n = 0; n <= segments; n += 1) {
    const p = culmPoint(culm, n / segments)
    culmXs[n] = p.x
    culmYs[n] = p.y
  }
  context.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`
  if (culm.layer === 0) {
    context.strokeStyle = context.fillStyle
    context.lineWidth = culm.width
    context.beginPath()
    context.moveTo(culmXs[0] ?? 0, culmYs[0] ?? 0)
    for (let n = 1; n <= segments; n += 1) {
      context.lineTo(culmXs[n] ?? 0, culmYs[n] ?? 0)
    }
    context.stroke()
    return
  }
  context.beginPath()
  for (let n = 0; n <= segments; n += 1) {
    const half = (culm.width * (1 - (n / segments) * 0.45)) / 2
    const x = (culmXs[n] ?? 0) - half
    if (n === 0) context.moveTo(x, culmYs[n] ?? 0)
    else context.lineTo(x, culmYs[n] ?? 0)
  }
  for (let n = segments; n >= 0; n -= 1) {
    const half = (culm.width * (1 - (n / segments) * 0.45)) / 2
    context.lineTo((culmXs[n] ?? 0) + half, culmYs[n] ?? 0)
  }
  context.closePath()
  context.fill()

  context.strokeStyle = `rgba(255, 250, 200, ${0.22 * alpha})`
  context.lineWidth = culm.width * 0.2
  context.beginPath()
  for (let n = 0; n <= segments; n += 1) {
    const off = culm.width * (1 - (n / segments) * 0.45) * 0.22
    const x = (culmXs[n] ?? 0) + off
    if (n === 0) context.moveTo(x, culmYs[n] ?? 0)
    else context.lineTo(x, culmYs[n] ?? 0)
  }
  context.stroke()

  context.strokeStyle = `rgba(${r * 0.55}, ${g * 0.55}, ${b * 0.5}, ${alpha})`
  context.lineWidth = Math.max(1, culm.width * 0.16)
  context.beginPath()
  for (let n = 1; n < segments; n += 1) {
    const angle = Math.atan(culm.theta * bendSlope(n / segments))
    const half = culm.width * (1 - (n / segments) * 0.45) * 0.62
    const x = culmXs[n] ?? 0
    const y = culmYs[n] ?? 0
    context.moveTo(x - Math.cos(angle) * half, y - Math.sin(angle) * half)
    context.lineTo(x + Math.cos(angle) * half, y + Math.sin(angle) * half)
  }
  context.stroke()
}

function traceLeaf(x: number, y: number, ang: number, len: number): void {
  if (!context) return
  const c = Math.cos(ang)
  const s = Math.sin(ang)
  const w = len * 0.18
  const tipX = x + c * len
  const tipY = y + s * len
  context.moveTo(x, y)
  context.quadraticCurveTo(
    x + c * len * 0.45 - s * w,
    y + s * len * 0.45 + c * w,
    tipX,
    tipY,
  )
  context.quadraticCurveTo(
    x + c * len * 0.45 + s * w,
    y + s * len * 0.45 - c * w,
    x,
    y,
  )
}

function drawLeafShape(x: number, y: number, ang: number, len: number): void {
  if (!context) return
  context.beginPath()
  traceLeaf(x, y, ang, len)
  context.fill()
}

function drawFoliage(culm: Culm, alpha: number): void {
  if (!context) return
  const silver = smoothstep(0.5, 1.15, culm.gust)
  const u = unit()
  for (const branch of culm.branches) {
    const p = culmPoint(culm, branch.s)
    const slope = Math.atan(culm.theta * bendSlope(branch.s))
    const flutter =
      Math.sin(clock * (2.4 + culm.gust * 5) + branch.phase) *
      (0.06 + culm.gust * 0.22)
    const base = branch.side > 0 ? -0.5 : Math.PI + 0.5
    const lean = culm.theta * 2.2 + culm.vel * 0.3
    const angle = base + branch.side * branch.droop + slope + flutter + lean
    const endX = p.x + Math.cos(angle) * branch.len
    const endY = p.y + Math.sin(angle) * branch.len
    context.strokeStyle = `rgba(92, 104, 52, ${0.7 * alpha})`
    context.lineWidth = Math.max(0.8, culm.width * 0.12)
    context.beginPath()
    context.moveTo(p.x, p.y)
    context.lineTo(endX, endY)
    context.stroke()
    const flip = silver * (0.5 + 0.5 * Math.sin(clock * 6 + branch.phase))
    const r = Math.round(70 + 150 * flip)
    const g = Math.round(120 + 98 * flip)
    const b = Math.round(44 + 150 * flip)
    context.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.92 * alpha})`
    context.beginPath()
    for (let k = 0; k < branch.count; k += 1) {
      const t = 0.35 + (k / branch.count) * 0.65
      const lx = p.x + (endX - p.x) * t
      const ly = p.y + (endY - p.y) * t
      const wiggle =
        Math.sin(clock * (3 + culm.gust * 7) + branch.phase + k * 1.7) *
        (0.1 + culm.gust * 0.35)
      const hang = 1.05 + (k % 2 === 0 ? 0.35 : -0.35) - lean * 0.8
      const leafAngle =
        angle * 0.35 + hang + wiggle + Math.min(0.9, culm.gust * 0.5)
      traceLeaf(
        lx,
        ly,
        leafAngle,
        (14 + (k % 3) * 3) * u * (culm.layer === 2 ? 1.5 : 1),
      )
    }
    context.fill()
  }
}

function drawFarGrove(): void {
  if (!context) return
  const u = unit()
  context.strokeStyle = 'rgba(150, 172, 120, 0.5)'
  context.lineWidth = 3 * u
  context.beginPath()
  for (const culm of culms) {
    if (culm.layer !== 0) continue
    for (let n = 0; n <= 6; n += 1) {
      const p = culmPoint(culm, n / 6)
      if (n === 0) context.moveTo(p.x, p.y)
      else context.lineTo(p.x, p.y)
    }
  }
  context.stroke()
  context.lineWidth = 2 * u
  for (let bucket = 0; bucket < 4; bucket += 1) {
    const silver = bucket / 3
    context.strokeStyle = `rgba(${Math.round(160 + silver * 70)}, ${Math.round(180 + silver * 50)}, ${Math.round(136 + silver * 80)}, 0.5)`
    context.beginPath()
    for (const culm of culms) {
      if (culm.layer !== 0) continue
      const level = Math.round(smoothstep(0.5, 1.15, culm.gust) * 3)
      if (level !== bucket) continue
      for (let k = 0; k < 6; k += 1) {
        const p = culmPoint(culm, 0.55 + k * 0.07)
        const a = (k % 2 === 0 ? 0.6 : Math.PI - 0.6) + culm.theta * 3
        context.moveTo(p.x, p.y)
        context.lineTo(p.x + Math.cos(a) * 12 * u, p.y + Math.sin(a) * 12 * u)
      }
    }
    context.stroke()
  }
}

function drawGround(): void {
  if (!context) return
  const ground = context.createLinearGradient(0, horizonY, 0, height)
  ground.addColorStop(0, '#9aa067')
  ground.addColorStop(0.35, '#6f7a42')
  ground.addColorStop(1, '#4a5430')
  context.fillStyle = ground
  context.beginPath()
  context.moveTo(0, groundY)
  for (let x = 0; x < width + 20; x += 20) {
    const edge = Math.min(x, width)
    context.lineTo(edge, groundY - 6 * unit() * (1 + Math.sin(edge * 0.013)))
  }
  context.lineTo(width, height)
  context.lineTo(0, height)
  context.closePath()
  context.fill()

  const vanishX = width * 0.56
  const path = context.createLinearGradient(0, groundY, 0, height)
  path.addColorStop(0, 'rgba(206, 186, 140, 0.55)')
  path.addColorStop(1, 'rgba(176, 150, 106, 0.95)')
  context.fillStyle = path
  context.beginPath()
  context.moveTo(vanishX - 6, groundY)
  context.bezierCurveTo(
    width * 0.48,
    height * 0.8,
    width * 0.66,
    height * 0.88,
    width * 0.34,
    height,
  )
  context.lineTo(width * 0.78, height)
  context.bezierCurveTo(
    width * 0.78,
    height * 0.88,
    width * 0.56,
    height * 0.8,
    vanishX + 6,
    groundY,
  )
  context.closePath()
  context.fill()
}

function drawDapples(): void {
  if (!context) return
  const u = unit()
  context.save()
  context.globalCompositeOperation = 'screen'
  for (let i = 0; i < 46; i += 1) {
    const fx = ((i * 0.6180339) % 1) * width
    const fy = groundY + ((i * 0.7548776) % 1) ** 0.8 * (height - groundY)
    const depth = (fy - groundY) / Math.max(1, height - groundY)
    const sway = meanSway * (80 + depth * 140) * u
    const drift =
      Math.sin(clock * 0.9 + i * 2.1) * (4 + Math.abs(meanSway) * 60) * u
    const flicker = 0.5 + 0.5 * Math.sin(clock * (1.3 + (i % 5) * 0.4) + i)
    const r = (10 + (i % 7) * 4) * u * (0.6 + depth * 0.8)
    context.fillStyle = `rgba(255, 228, 150, ${0.06 + flicker * 0.1})`
    context.beginPath()
    context.ellipse(fx + sway + drift, fy, r, r * 0.38, 0, 0, TWO_PI)
    context.fill()
  }
  context.restore()
}

function drawBeams(): void {
  if (!context) return
  context.save()
  context.globalCompositeOperation = 'screen'
  const span = Math.max(width, height)
  for (let i = 0; i < 4; i += 1) {
    const topX = width * (0.55 + i * 0.13)
    const bottomX = topX - span * 0.55
    const w = span * (0.03 + (i % 2) * 0.02)
    const breathe =
      0.05 + 0.035 * Math.sin(clock * 0.3 + i * 1.9) - Math.abs(meanSway) * 0.12
    const beam = context.createLinearGradient(topX, 0, bottomX, height)
    beam.addColorStop(0, `rgba(255, 240, 190, ${Math.max(0, breathe)})`)
    beam.addColorStop(1, 'rgba(255, 240, 190, 0)')
    context.fillStyle = beam
    context.beginPath()
    context.moveTo(topX, 0)
    context.lineTo(topX + w, 0)
    context.lineTo(bottomX + w * 2.4, height)
    context.lineTo(bottomX, height)
    context.closePath()
    context.fill()
  }
  const u = unit()
  for (const mote of motes) {
    const glow = 0.25 + 0.25 * Math.sin(clock * 1.7 + mote.phase)
    context.fillStyle = `rgba(255, 244, 210, ${glow})`
    context.beginPath()
    context.arc(mote.x, mote.y, 1.2 * u + 0.4, 0, TWO_PI)
    context.fill()
  }
  context.restore()
}

function drawLantern(): void {
  if (!context) return
  const s = unit() * 1.15
  const x = lanternX
  const y = height * 0.9
  context.save()
  context.translate(x, y)
  context.fillStyle = 'rgba(40, 44, 24, 0.3)'
  context.beginPath()
  context.ellipse(18 * s, 2 * s, 46 * s, 9 * s, 0, 0, TWO_PI)
  context.fill()
  const stone = '#8a8a78'
  const shade = '#6b6c5c'
  context.fillStyle = shade
  context.fillRect(-26 * s, -12 * s, 52 * s, 12 * s)
  context.fillStyle = stone
  context.fillRect(-10 * s, -70 * s, 20 * s, 58 * s)
  context.fillRect(-24 * s, -84 * s, 48 * s, 14 * s)
  context.fillStyle = shade
  context.fillRect(-18 * s, -122 * s, 36 * s, 38 * s)
  const glow = 0.45 + 0.08 * Math.sin(clock * 1.3)
  context.fillStyle = '#3a3426'
  context.fillRect(-9 * s, -114 * s, 18 * s, 20 * s)
  context.fillStyle = `rgba(255, 196, 110, ${glow})`
  context.fillRect(-9 * s, -114 * s, 18 * s, 20 * s)
  context.fillStyle = stone
  context.beginPath()
  context.moveTo(-40 * s, -122 * s)
  context.quadraticCurveTo(0, -140 * s, 40 * s, -122 * s)
  context.quadraticCurveTo(0, -132 * s, -40 * s, -122 * s)
  context.closePath()
  context.fill()
  context.beginPath()
  context.moveTo(-34 * s, -124 * s)
  context.quadraticCurveTo(0, -158 * s, 34 * s, -124 * s)
  context.closePath()
  context.fill()
  context.beginPath()
  context.arc(0, -145 * s, 6 * s, 0, TWO_PI)
  context.fill()
  context.fillStyle = 'rgba(96, 124, 52, 0.75)'
  for (const [mx, my, rx, ry] of [
    [-12, -130, 16, 4],
    [-14, -6, 14, 5],
    [-18, -78, 8, 3],
  ] as const) {
    context.beginPath()
    context.ellipse(mx * s, my * s, rx * s, ry * s, 0, 0, TWO_PI)
    context.fill()
  }
  context.restore()
}

function drawLeaves(landed: boolean): void {
  if (!context) return
  for (const leaf of leaves) {
    if (leaf.landed !== landed) continue
    const tint = LEAF_TINTS[leaf.tint] ?? LEAF_TINTS[0]
    const alpha = Math.min(1, leaf.life * 3) * (landed ? 0.8 : 0.95)
    context.fillStyle = `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${alpha})`
    const squash = landed ? 1 : 0.45 + 0.55 * Math.abs(Math.cos(leaf.ang * 1.7))
    drawLeafShape(leaf.x, leaf.y, leaf.ang, leaf.size * 2 * squash)
  }
}

function drawClacks(): void {
  if (!context) return
  const u = unit()
  context.lineCap = 'round'
  for (const clack of clacks) {
    const t = clack.age / 0.9
    const alpha = (1 - t) * (0.35 + clack.power * 0.5)
    context.strokeStyle = `rgba(255, 252, 230, ${alpha})`
    context.lineWidth = 1.6 * u
    for (let ring = 0; ring < 2; ring += 1) {
      const r = (6 + t * 34 + ring * 9) * u * (0.6 + clack.power * 0.6)
      context.beginPath()
      context.arc(clack.x, clack.y, r, -0.9, 0.9)
      context.stroke()
      context.beginPath()
      context.arc(clack.x, clack.y, r, Math.PI - 0.9, Math.PI + 0.9)
      context.stroke()
    }
  }
}

function drawVignette(): void {
  if (!context) return
  const vignette = context.createRadialGradient(
    width / 2,
    height * 0.45,
    Math.min(width, height) * 0.3,
    width / 2,
    height * 0.45,
    Math.max(width, height) * 0.8,
  )
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)')
  vignette.addColorStop(1, 'rgba(24, 32, 12, 0.45)')
  context.fillStyle = vignette
  context.fillRect(0, 0, width, height)
}

function paintLayer(paint: () => void): HTMLCanvasElement | null {
  const main = context
  if (!main) return null
  const layer = document.createElement('canvas')
  layer.width = Math.round(width * pixelRatio)
  layer.height = Math.round(height * pixelRatio)
  const layerContext = layer.getContext('2d')
  if (!layerContext) return null
  layerContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context = layerContext
  paint()
  context = main
  return layer
}

function buildLayers(): void {
  backdrop = paintLayer(() => {
    drawSky()
    drawGround()
  })
  shade = paintLayer(drawVignette)
}

function blitLayer(layer: HTMLCanvasElement | null, paint: () => void): void {
  if (!context) return
  if (layer) context.drawImage(layer, 0, 0, width, height)
  else paint()
}

function drawFrame(): void {
  if (!context) return
  blitLayer(backdrop, () => {
    drawSky()
    drawGround()
  })
  drawFarGrove()
  for (const culm of culms) {
    if (culm.layer !== 1) continue
    strokeCulm(culm, 0.85)
    drawFoliage(culm, 0.85)
  }
  drawDapples()
  drawLeaves(true)
  drawLantern()
  for (const culm of culms) {
    if (culm.layer !== 2) continue
    strokeCulm(culm, 1)
    drawFoliage(culm, 1)
  }
  drawLeaves(false)
  drawClacks()
  drawBeams()
  blitLayer(shade, drawVignette)
}

function step(dt: number): void {
  clock += dt
  scheduleGusts()
  stepGusts(dt)
  stepCulms(dt)
  collideCulms()
  stepLeaves(dt)
}

function renderFrame(timestamp: number): void {
  if (!context) return
  const dt = lastFrameTs ? Math.min(0.05, (timestamp - lastFrameTs) / 1000) : 0
  lastFrameTs = timestamp
  if (pendingClick) {
    applyClick(pendingClick.x, pendingClick.y)
    pendingClick = null
  }
  const steps = Math.max(1, Math.ceil(dt * 60))
  for (let s = 0; s < steps; s += 1) step(dt / steps)
  drawFrame()
  animationFrameId = window.requestAnimationFrame(renderFrame)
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

function handlePointerMove(event: PointerEvent): void {
  if (reducedMotion) return
  const point = canvasPoint(event)
  if (!point) return
  const now = performance.now()
  const elapsed = Math.max(8, now - lastPointerTs)
  if (lastPointerTs > 0 && now - lastPointerTs < 200) {
    const speed = ((point.x - pointerX) / elapsed) * 1000
    const push = Math.max(-1.8, Math.min(1.8, speed / (700 * unit())))
    pointerWind += (push - pointerWind) * 0.35
  }
  pointerX = point.x
  pointerY = point.y
  lastPointerTs = now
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

function resetGrove(): void {
  buildGrove()
  gusts.length = 0
  leaves.length = 0
  clacks.length = 0
  leafCursor = 0
  clock = 0
  nextGustAt = 1
  pointerWind = 0
  pendingClick = null
}

function resizeCanvas(): void {
  const canvas = canvasRef.value
  if (!canvas || !context) return
  const rect = canvas.getBoundingClientRect()
  const oldW = width
  const oldH = height
  width = Math.max(1, rect.width)
  height = Math.max(1, rect.height)
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.round(width * pixelRatio)
  canvas.height = Math.round(height * pixelRatio)
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  if (
    culms.length === 0 ||
    Math.abs(oldW - width) > 40 ||
    Math.abs(oldH - height) > 40
  ) {
    resetGrove()
  }
  horizonY = height * 0.62
  groundY = height * 0.72
  buildLayers()
}

function drawStill(): void {
  seed = 23
  resetGrove()
  spawnGust(width * 0.3, 1)
  for (let s = 0; s < 240; s += 1) step(1 / 60)
  drawFrame()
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
    resetGrove()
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
  seed = reducedMotion ? 23 : Math.floor(Math.random() * 1e9)

  resizeObserver = new ResizeObserver(() => {
    resizeCanvas()
    if (reducedMotion) drawStill()
  })
  resizeObserver.observe(canvas)
  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  window.addEventListener('pointerdown', handlePointerDown, { passive: true })
  resizeCanvas()
  if (reducedMotion) {
    drawStill()
  } else {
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
  backdrop = null
  shade = null
  culms.length = 0
  gusts.length = 0
  leaves.length = 0
  clacks.length = 0
  lastFrameTs = 0
})
</script>

<style scoped>
.bamboo-grove-gusts {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
