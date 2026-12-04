<template>
  <canvas ref="canvasRef" class="canal-lock-staircase" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A staircase lock on a quiet canal in the last hour of sun, seen in cutaway
// from the towpath side. The chambers share their gates, so a boat cannot
// simply walk up the hill: every chamber borrows its water from the one above
// and lends it to the one below. A lock keeper sets the flight before each
// passage (bottom chamber empty and the rest full for a boat going up, top
// chamber full and the rest empty for one coming down), then winds the paddles
// one gate at a time. Water really is conserved: when a paddle is drawn the
// upper chamber sinks exactly as far as the lower one rises, the flow tapers
// as the head disappears, and a gate only swings once the levels either side
// have met. The narrowboat rides the surface up or down each step, the wet
// stone it leaves behind shows how far the water has fallen, and ducks get on
// with their evening in the pounds. The pointer is a breeze that ruffles the
// water beneath it and leans the chimney smoke; a click on a gate lends the
// keeper a hand at the paddles, and a click on a duck makes it dabble.

type OpKind = 'walk' | 'flow' | 'open' | 'close' | 'move' | 'depart' | 'pause'

interface Op {
  kind: OpKind
  gate: number
  body: number
  time: number
}

interface Boat {
  x: number
  targetX: number
  dir: number
  hull: string
  cabin: string
  trim: string
  bob: number
  speed: number
  smokeCarry: number
  active: boolean
}

interface Bubble {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  age: number
  life: number
  body: number
  foam: boolean
}

interface Puff {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  age: number
  life: number
}

interface Duck {
  x: number
  body: number
  dir: number
  speed: number
  phase: number
  dabble: number
  turnAt: number
}

interface Cloud {
  x: number
  y: number
  w: number
  speed: number
  seed: number
}

interface Point {
  x: number
  y: number
}

const TWO_PI = Math.PI * 2
const MAX_BUBBLES = 420
const MAX_PUFFS = 60
const POINTER_MEMORY_MS = 2400
const LEVEL_EPSILON = 0.004
const BOAT_SCHEMES: [string, string, string][] = [
  ['#1d2a33', '#1f6b52', '#e8c35a'],
  ['#231c1c', '#8f2f2a', '#f0d9a0'],
  ['#1b2238', '#2b4f8c', '#f2b84b'],
  ['#20261c', '#6b3f78', '#e9d27a'],
  ['#2a1f16', '#b5622a', '#f4e3b1'],
]

let context: CanvasRenderingContext2D | null = null
let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null
let animationFrameId: number | null = null
let backgroundCanvas: HTMLCanvasElement | null = null
let foregroundCanvas: HTMLCanvasElement | null = null
let lastFrameTs = 0
let clock = 0
let width = 1
let height = 1
let scale = 1
let reducedMotion = false
let seedState = 1

// Geometry. Levels are measured in "rises": the lower canal sits at 0, each
// chamber k swings between k - 1 (empty) and k (full), the upper canal at n.
let chamberCount = 3
let baseY = 1
let riseH = 1
let depthH = 1
let freeH = 1
let boatLen = 1
const gateX: number[] = []
const levels: number[] = []
const turbulence: number[] = []
const gateOpen: number[] = []
const gateTarget: number[] = []
const gateBoost: number[] = []

const ops: Op[] = []
let opClock = 0
let nextDirection = 1
let keeperX = 0
let keeperWalk = 0
let keeperWinding = 0
let keeperFacing = 1
let flowingGate = -1
let flowStrength = 0
let bubbleCarry = 0

let pointerX = -1
let pointerY = -1
let lastPointerMoveTs = 0
let breeze = 0

const boat: Boat = {
  x: 0,
  targetX: 0,
  dir: 1,
  hull: '#1d2a33',
  cabin: '#1f6b52',
  trim: '#e8c35a',
  bob: 0,
  speed: 0,
  smokeCarry: 0,
  active: false,
}
const bubbles: Bubble[] = []
const puffs: Puff[] = []
const ducks: Duck[] = []
const clouds: Cloud[] = []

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

function at(list: number[], index: number): number {
  return list[index] ?? 0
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

// ---------- geometry ----------

// Bodies of water are numbered 0 (lower canal), 1..n (chambers), n + 1 (upper
// canal). Gate k stands between body k and body k + 1.
function bodyLeft(body: number): number {
  return body <= 0 ? -40 : at(gateX, body - 1)
}

function bodyRight(body: number): number {
  return body > chamberCount ? width + 40 : at(gateX, body)
}

function bodyAt(x: number): number {
  for (let k = 0; k <= chamberCount; k += 1) {
    if (x < at(gateX, k)) return k
  }
  return chamberCount + 1
}

function levelY(level: number): number {
  return baseY - level * riseH
}

function surfaceY(body: number): number {
  return levelY(at(levels, body))
}

function floorY(body: number): number {
  const low = body > chamberCount ? chamberCount : Math.max(0, body - 1)
  return levelY(low) + depthH
}

function copingY(body: number): number {
  const top = Math.min(chamberCount, Math.max(0, body))
  return levelY(top) - freeH
}

function bankY(x: number): number {
  // The towpath climbs a short ramp beside each gate instead of a sheer step.
  // The ramp lies wholly on the low side so the path never sinks into stone.
  const ramp = 44 * scale
  for (let k = 1; k <= chamberCount; k += 1) {
    const gx = at(gateX, k - 1)
    if (x <= gx && x > gx - ramp) {
      const t = (x - gx + ramp) / ramp
      return copingY(k - 1) + (copingY(k) - copingY(k - 1)) * t
    }
  }
  return copingY(Math.min(chamberCount, bodyAt(x)))
}

function waveY(body: number, x: number, seconds: number): number {
  const rough = at(turbulence, body)
  const calm =
    Math.sin(x * 0.045 + seconds * 1.3 + body) * 0.7 +
    Math.sin(x * 0.11 - seconds * 1.9) * 0.35
  const churn =
    Math.sin(x * 0.19 + seconds * 6.1 + body * 2) +
    Math.sin(x * 0.31 - seconds * 8.3) * 0.6
  return surfaceY(body) + (calm + churn * rough * 3.4) * scale
}

function bodyCentre(body: number): number {
  if (body <= 0) return at(gateX, 0) - boatLen * 0.75
  if (body > chamberCount) return at(gateX, chamberCount) + boatLen * 0.75
  return (bodyLeft(body) + bodyRight(body)) / 2
}

// ---------- the keeper's plan ----------

function push(kind: OpKind, gate = -1, body = -1, time = 0): void {
  ops.push({ kind, gate, body, time })
}

function planFlow(sim: number[], gate: number): void {
  const lowFinite = gate >= 1
  const highFinite = gate + 1 <= chamberCount
  const lo = at(sim, gate)
  const hi = at(sim, gate + 1)
  if (hi - lo < LEVEL_EPSILON) return
  if (lowFinite && highFinite) {
    sim[gate] = (lo + hi) / 2
    sim[gate + 1] = (lo + hi) / 2
  } else if (lowFinite) {
    sim[gate] = hi
  } else {
    sim[gate + 1] = lo
  }
  push('walk', gate)
  push('flow', gate)
}

function planSetting(sim: number[], direction: number): void {
  const n = chamberCount
  for (let guard = 0; guard < 24; guard += 1) {
    let gate = -1
    if (direction > 0) {
      // Going up: every chamber above the bottom one must be full.
      for (let k = n; k >= 2; k -= 1) {
        if (at(sim, k) < k - LEVEL_EPSILON) {
          gate = k
          break
        }
      }
      if (gate < 0 && at(sim, 1) > LEVEL_EPSILON) gate = 0
    } else {
      // Coming down: every chamber below the top one must be empty.
      for (let k = 1; k < n; k += 1) {
        if (at(sim, k) > k - 1 + LEVEL_EPSILON) {
          gate = k - 1
          break
        }
      }
      if (gate < 0 && at(sim, n) < n - LEVEL_EPSILON) gate = n
    }
    if (gate < 0) return
    planFlow(sim, gate)
  }
}

function planPassage(): void {
  const n = chamberCount
  const direction = nextDirection
  nextDirection = -direction
  const scheme =
    BOAT_SCHEMES[Math.floor(random() * BOAT_SCHEMES.length)] ?? BOAT_SCHEMES[0]
  if (scheme) {
    boat.hull = scheme[0]
    boat.cabin = scheme[1]
    boat.trim = scheme[2]
  }
  boat.dir = direction
  boat.active = true
  boat.x = direction > 0 ? -boatLen : width + boatLen
  boat.targetX = bodyCentre(direction > 0 ? 0 : n + 1)

  const sim = levels.slice()
  planSetting(sim, direction)
  const first = direction > 0 ? 0 : n
  const last = direction > 0 ? n : 0
  for (let gate = first; gate !== last + direction; gate += direction) {
    if (gate !== first) planFlow(sim, gate)
    push('walk', gate)
    push('open', gate)
    push('move', -1, direction > 0 ? gate + 1 : gate)
    if (gate === last) push('depart')
    push('close', gate)
  }
  push('pause', -1, -1, 4 + random() * 3)
}

function stepFlow(gate: number, dt: number): boolean {
  const lo = at(levels, gate)
  const hi = at(levels, gate + 1)
  const head = hi - lo
  if (head < LEVEL_EPSILON) {
    const lowFinite = gate >= 1
    const highFinite = gate + 1 <= chamberCount
    if (lowFinite && highFinite) {
      levels[gate] = (lo + hi) / 2
      levels[gate + 1] = (lo + hi) / 2
    } else if (lowFinite) levels[gate] = hi
    else levels[gate + 1] = lo
    return true
  }
  const boost = 1 + at(gateBoost, gate) * 1.6
  // Torricelli: discharge through the paddle goes as the root of the head.
  const rate = (0.035 + 0.2 * Math.sqrt(head)) * boost
  const lowFinite = gate >= 1
  const highFinite = gate + 1 <= chamberCount
  const shared = lowFinite && highFinite
  const moved = Math.min(rate * dt, shared ? head / 2 : head)
  if (lowFinite) levels[gate] = lo + moved
  if (highFinite) levels[gate + 1] = hi - moved
  flowingGate = gate
  flowStrength = clamp(Math.sqrt(head) * boost, 0, 1.6)
  return false
}

function stepPlan(dt: number): void {
  flowingGate = -1
  flowStrength = 0
  keeperWinding = Math.max(0, keeperWinding - dt * 3)
  if (ops.length === 0) planPassage()
  const op = ops[0]
  if (!op) return
  opClock += dt
  let done = false
  if (op.kind === 'walk') {
    const target = at(gateX, op.gate) - 9 * scale
    const gap = target - keeperX
    const stride = 46 * scale * dt
    if (Math.abs(gap) <= stride) {
      keeperX = target
      done = true
    } else {
      keeperFacing = gap > 0 ? 1 : -1
      keeperX += keeperFacing * stride
      keeperWalk += dt * 9
    }
  } else if (op.kind === 'flow') {
    keeperFacing = 1
    keeperWinding = 1
    done = stepFlow(op.gate, dt)
  } else if (op.kind === 'open' || op.kind === 'close') {
    const want = op.kind === 'open' ? 1 : 0
    gateTarget[op.gate] = want
    keeperFacing = 1
    done = Math.abs(at(gateOpen, op.gate) - want) < 0.01
  } else if (op.kind === 'move') {
    boat.targetX = bodyCentre(op.body)
    done = Math.abs(boat.x - boat.targetX) < 1.5 && opClock > 0.3
  } else if (op.kind === 'depart') {
    boat.targetX = boat.dir > 0 ? width + boatLen * 1.4 : -boatLen * 1.4
    // The keeper may shut the gate once the stern is clear of it.
    const clear = boat.dir > 0 ? at(gateX, chamberCount) : at(gateX, 0)
    done = (boat.x - clear) * boat.dir > boatLen * 0.75
  } else {
    done =
      opClock >= op.time &&
      (!boat.active || boat.x < -boatLen || boat.x > width + boatLen)
  }
  if (done) {
    ops.shift()
    opClock = 0
  }
}

// ---------- simulation ----------

function stepGates(dt: number): void {
  for (let k = 0; k <= chamberCount; k += 1) {
    const want = at(gateTarget, k)
    const now = at(gateOpen, k)
    const step = dt / 2.2
    gateOpen[k] =
      Math.abs(want - now) <= step ? want : now + Math.sign(want - now) * step
    gateBoost[k] = Math.max(0, at(gateBoost, k) - dt / 5)
  }
}

function stepWater(dt: number): void {
  for (let body = 0; body <= chamberCount + 1; body += 1) {
    let want = 0
    if (flowingGate === body) want = flowStrength
    else if (flowingGate + 1 === body) want = flowStrength * 0.35
    const now = at(turbulence, body)
    turbulence[body] =
      now + (want - now) * Math.min(1, dt * (want > now ? 4 : 0.7))
  }
  let target = 0
  if (pointerActive()) {
    target = clamp((pointerX - width / 2) / (width / 2), -1, 1) * -1
    const body = bodyAt(pointerX)
    if (Math.abs(pointerY - surfaceY(body)) < riseH * 0.9) {
      turbulence[body] = Math.max(at(turbulence, body), 0.28)
    }
  }
  breeze += (target - breeze) * Math.min(1, dt * 1.5)
}

function stepBubbles(dt: number): void {
  if (flowingGate >= 0 && flowStrength > 0.02) {
    const gate = flowingGate
    const gx = at(gateX, gate)
    const cill = floorY(gate + 1)
    const surf = surfaceY(gate)
    bubbleCarry += dt * (40 + 150 * flowStrength)
    while (bubbleCarry >= 1 && bubbles.length < MAX_BUBBLES) {
      bubbleCarry -= 1
      const deep = Math.max(
        surf + 3 * scale,
        Math.min(cill, floorY(gate)) - 4 * scale,
      )
      bubbles.push({
        x: gx - (4 + random() * 8) * scale,
        y: surf + (deep - surf) * (0.3 + random() * 0.7),
        vx: -(30 + random() * 70) * scale * (0.5 + flowStrength),
        vy: (random() - 0.2) * 30 * scale,
        r: (1 + random() * 2.4) * scale,
        age: 0,
        life: 1.6 + random() * 2.4,
        body: gate,
        foam: false,
      })
    }
    if (bubbleCarry > 4) bubbleCarry = 0
  }
  for (let i = bubbles.length - 1; i >= 0; i -= 1) {
    const b = bubbles[i]
    if (!b) continue
    b.age += dt
    const surf = surfaceY(b.body)
    if (b.foam) {
      b.y = surf
      b.vx *= 1 - Math.min(1, dt * 0.9)
      b.x += b.vx * dt
    } else {
      b.vy -= 70 * scale * dt
      b.vx *= 1 - Math.min(1, dt * 1.4)
      b.x += b.vx * dt
      b.y += b.vy * dt
      if (b.y <= surf) {
        b.foam = true
        b.y = surf
        b.age = 0
        b.life = 1.2 + random() * 2.2
      }
    }
    const left = bodyLeft(b.body) + 3 * scale
    if (b.x < left) {
      b.x = left
      b.vx = Math.abs(b.vx) * 0.4
    }
    if (b.age >= b.life) bubbles.splice(i, 1)
  }
}

function boatDeckY(seconds: number): number {
  const body = bodyAt(boat.x)
  const rough = at(turbulence, body)
  return (
    waveY(body, boat.x, seconds * 0.4) +
    Math.sin(seconds * 2.3) * rough * 2.2 * scale +
    Math.sin(boat.bob) * 0.8 * scale
  )
}

function stepBoat(dt: number): void {
  if (!boat.active) return
  const gap = boat.targetX - boat.x
  const cruise = 34 * scale
  const want = clamp(gap * 1.4, -cruise, cruise)
  boat.speed += (want - boat.speed) * Math.min(1, dt * 1.6)
  boat.x += boat.speed * dt
  boat.bob += dt * 1.7
  if (Math.abs(boat.speed) > 2 * scale) {
    const body = bodyAt(boat.x)
    turbulence[body] = Math.max(at(turbulence, body), 0.08)
  }
  if (
    ops[0]?.kind === 'pause' &&
    (boat.x < -boatLen * 1.3 || boat.x > width + boatLen * 1.3)
  ) {
    boat.active = false
  }
  boat.smokeCarry += dt * (1.2 + Math.abs(boat.speed) * 0.08)
  if (boat.smokeCarry >= 1 && puffs.length < MAX_PUFFS) {
    boat.smokeCarry = 0
    const cx = boat.x - boat.dir * boatLen * 0.22
    puffs.push({
      x: cx,
      y: boatDeckY(clock) - boatLen * 0.3,
      vx: (random() - 0.5) * 6 * scale,
      vy: -(12 + random() * 8) * scale,
      r: (2.4 + random() * 1.6) * scale,
      age: 0,
      life: 2.6 + random() * 1.6,
    })
  }
}

function stepPuffs(dt: number): void {
  for (let i = puffs.length - 1; i >= 0; i -= 1) {
    const p = puffs[i]
    if (!p) continue
    p.age += dt
    p.vx += (breeze * 46 * scale - p.vx) * Math.min(1, dt * 0.9)
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.r += dt * 3.4 * scale
    if (p.age >= p.life) puffs.splice(i, 1)
  }
}

function stepDucks(dt: number): void {
  for (const duck of ducks) {
    duck.phase += dt
    duck.dabble = Math.max(0, duck.dabble - dt)
    const left = bodyLeft(duck.body) + 24 * scale
    const right = bodyRight(duck.body) - 24 * scale
    const lo = duck.body === 0 ? Math.max(left, 14 * scale) : left
    const hi = duck.body === 0 ? right : Math.min(right, width - 14 * scale)
    let pace = duck.speed
    if (boat.active && bodyAt(boat.x) === duck.body) {
      const away = duck.x - boat.x
      if (Math.abs(away) < boatLen * 1.1) {
        duck.dir = away >= 0 ? 1 : -1
        pace = duck.speed * 3.2
      }
    }
    if (duck.dabble <= 0) duck.x += duck.dir * pace * dt
    if (duck.x < lo) {
      duck.x = lo
      duck.dir = 1
    } else if (duck.x > hi) {
      duck.x = hi
      duck.dir = -1
    } else if (duck.phase > duck.turnAt) {
      duck.turnAt = duck.phase + 5 + random() * 9
      if (random() < 0.5) duck.dir = -duck.dir
      else if (random() < 0.4) duck.dabble = 1.8
    }
  }
}

function stepClouds(dt: number): void {
  for (const cloud of clouds) {
    cloud.x += (cloud.speed + breeze * 5) * scale * dt
    if (cloud.x - cloud.w > width) cloud.x = -cloud.w
    if (cloud.x + cloud.w < 0) cloud.x = width + cloud.w
  }
}

function simulate(dt: number): void {
  clock += dt
  stepPlan(dt)
  stepGates(dt)
  stepWater(dt)
  stepBubbles(dt)
  stepBoat(dt)
  stepPuffs(dt)
  stepDucks(dt)
  stepClouds(dt)
}

// ---------- static layers ----------

function drawTree(
  target: CanvasRenderingContext2D,
  x: number,
  ground: number,
  size: number,
  seed: number,
): void {
  target.fillStyle = '#3b2a1f'
  target.fillRect(x - size * 0.05, ground - size * 0.5, size * 0.1, size * 0.5)
  for (let i = 0; i < 7; i += 1) {
    const a = hash(seed + i) * TWO_PI
    const d = hash(seed + i * 3.1) * size * 0.26
    const r = size * (0.2 + hash(seed + i * 7.7) * 0.14)
    const cx = x + Math.cos(a) * d
    const cy = ground - size * 0.72 + Math.sin(a) * d * 0.7
    target.fillStyle = i % 2 === 0 ? '#2f5a37' : '#3d7040'
    target.beginPath()
    target.arc(cx, cy, r, 0, TWO_PI)
    target.fill()
  }
  // Low sun rims the western side of the crown.
  target.fillStyle = 'rgba(255, 196, 110, 0.22)'
  target.beginPath()
  target.arc(x - size * 0.16, ground - size * 0.82, size * 0.2, 0, TWO_PI)
  target.fill()
}

function drawCottage(
  target: CanvasRenderingContext2D,
  x: number,
  ground: number,
  size: number,
): void {
  const w = size
  const h = size * 0.56
  target.fillStyle = '#e9dcc3'
  target.fillRect(x - w / 2, ground - h, w, h)
  target.fillStyle = 'rgba(120, 70, 40, 0.22)'
  target.fillRect(x, ground - h, w / 2, h)
  target.fillStyle = '#6d3b2c'
  target.beginPath()
  target.moveTo(x - w * 0.58, ground - h)
  target.lineTo(x, ground - h - size * 0.36)
  target.lineTo(x + w * 0.58, ground - h)
  target.closePath()
  target.fill()
  target.fillStyle = '#54372c'
  target.fillRect(
    x + w * 0.22,
    ground - h - size * 0.4,
    size * 0.1,
    size * 0.26,
  )
  target.fillStyle = '#3a2a22'
  target.fillRect(x - w * 0.07, ground - h * 0.62, w * 0.14, h * 0.62)
  for (const side of [-1, 1]) {
    const wx = x + side * w * 0.3 - w * 0.08
    const glow = target.createRadialGradient(
      wx + w * 0.08,
      ground - h * 0.56,
      0,
      wx + w * 0.08,
      ground - h * 0.56,
      w * 0.3,
    )
    glow.addColorStop(0, 'rgba(255, 205, 110, 0.5)')
    glow.addColorStop(1, 'rgba(255, 205, 110, 0)')
    target.fillStyle = glow
    target.fillRect(wx - w * 0.3, ground - h * 1.1, w * 0.76, h)
    target.fillStyle = '#ffd98a'
    target.fillRect(wx, ground - h * 0.72, w * 0.16, h * 0.32)
    target.strokeStyle = '#5a3d2c'
    target.lineWidth = Math.max(1, scale)
    target.strokeRect(wx, ground - h * 0.72, w * 0.16, h * 0.32)
  }
}

function buildBackground(): void {
  backgroundCanvas = makeCanvas(width, height)
  const g = backgroundCanvas.getContext('2d')
  if (!g) return
  const n = chamberCount

  const sky = g.createLinearGradient(0, 0, 0, height * 0.7)
  sky.addColorStop(0, '#31466e')
  sky.addColorStop(0.42, '#8f7f9c')
  sky.addColorStop(0.72, '#f0a868')
  sky.addColorStop(1, '#ffd99a')
  g.fillStyle = sky
  g.fillRect(0, 0, width, height)

  const sunX = width * 0.16
  const sunY = levelY(n) - height * 0.2
  const sun = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, height * 0.42)
  sun.addColorStop(0, 'rgba(255, 244, 210, 0.95)')
  sun.addColorStop(0.07, 'rgba(255, 226, 160, 0.8)')
  sun.addColorStop(0.3, 'rgba(255, 190, 120, 0.25)')
  sun.addColorStop(1, 'rgba(255, 190, 120, 0)')
  g.fillStyle = sun
  g.fillRect(0, 0, width, height)

  // Hills climb with the canal: far ridge, then nearer pasture.
  const tones = ['#7d7896', '#5f6f6a', '#4d6a4a']
  for (let layer = 0; layer < 3; layer += 1) {
    g.fillStyle = tones[layer] ?? '#4d6a4a'
    g.beginPath()
    g.moveTo(0, height)
    for (let x = 0; x <= width + 8; x += 8) {
      const t = x / width
      const climb = levelY(n * t * (0.55 + layer * 0.15)) - freeH
      const roll =
        Math.sin(t * (5 + layer * 3) + layer * 2.1) * height * 0.022 +
        Math.sin(t * (13 + layer * 5) + layer) * height * 0.009
      g.lineTo(x, climb - height * (0.2 - layer * 0.07) + roll)
    }
    g.lineTo(width, height)
    g.closePath()
    g.fill()
  }

  // The far bank and towpath: grass down to the coping of every chamber.
  g.fillStyle = '#5b8246'
  g.beginPath()
  g.moveTo(0, height)
  for (let x = 0; x <= width + 4; x += 4) g.lineTo(x, bankY(x) - 15 * scale)
  g.lineTo(width, height)
  g.closePath()
  g.fill()
  g.fillStyle = '#c9b48a'
  g.beginPath()
  for (let x = 0; x <= width + 4; x += 4) g.lineTo(x, bankY(x) - 5 * scale)
  for (let x = width + 4; x >= 0; x -= 4) g.lineTo(x, bankY(x) + 1)
  g.closePath()
  g.fill()

  const portrait = width < height
  const treeSize = (portrait ? 70 : 96) * scale
  drawTree(g, width * 0.07, bankY(width * 0.07) - 12 * scale, treeSize, 3)
  drawTree(
    g,
    at(gateX, 1) + (bodyRight(2) - bodyLeft(2)) * 0.5,
    bankY(at(gateX, 1) + (bodyRight(2) - bodyLeft(2)) * 0.5) - 13 * scale,
    treeSize * 0.8,
    11,
  )
  const cottageX = Math.min(width - 50 * scale, at(gateX, n) + 70 * scale)
  drawCottage(
    g,
    cottageX,
    copingY(n) - 13 * scale,
    (portrait ? 46 : 62) * scale,
  )
  if (!portrait) {
    drawTree(g, width * 0.97, copingY(n) - 12 * scale, treeSize * 1.1, 23)
  }

  // Masonry: each body is a stone trough standing on its own foundation.
  for (let body = 0; body <= n + 1; body += 1) {
    const x0 = Math.max(0, bodyLeft(body))
    const x1 = Math.min(width, bodyRight(body))
    const top = copingY(Math.min(n, body))
    const bed = floorY(body)
    const wall = g.createLinearGradient(0, top, 0, bed)
    wall.addColorStop(0, '#8d8577')
    wall.addColorStop(1, '#5c5a57')
    g.fillStyle = wall
    g.fillRect(x0, top, x1 - x0, bed - top)
    const course = 9 * scale
    g.strokeStyle = 'rgba(40, 36, 32, 0.28)'
    g.lineWidth = Math.max(0.6, scale * 0.8)
    for (let row = 0, y = top + course; y < bed; y += course, row += 1) {
      g.beginPath()
      g.moveTo(x0, y)
      g.lineTo(x1, y)
      g.stroke()
      for (
        let x = x0 + (row % 2) * course * 1.3 + hash(body * 31 + row) * 4;
        x < x1;
        x += course * 2.6
      ) {
        g.beginPath()
        g.moveTo(x, y - course)
        g.lineTo(x, y)
        g.stroke()
      }
    }
    const earth = g.createLinearGradient(0, bed, 0, height)
    earth.addColorStop(0, '#4a4039')
    earth.addColorStop(1, '#2a221d')
    g.fillStyle = earth
    g.fillRect(x0, bed, x1 - x0, height - bed)
    // Puddled clay and rubble under the invert.
    for (let i = 0; i < (x1 - x0) / (14 * scale); i += 1) {
      const sx = x0 + hash(body * 53 + i * 1.9) * (x1 - x0)
      const sy = bed + 8 * scale + hash(body * 71 + i * 4.3) * (height - bed)
      g.fillStyle =
        hash(i * 6.1 + body) > 0.5
          ? 'rgba(120, 104, 88, 0.22)'
          : 'rgba(20, 16, 14, 0.25)'
      g.beginPath()
      g.ellipse(
        sx,
        sy,
        (5 + hash(i * 3.7) * 9) * scale,
        2.4 * scale,
        0,
        0,
        TWO_PI,
      )
      g.fill()
    }
    g.fillStyle = '#3c3a38'
    g.fillRect(x0, bed, x1 - x0, 3 * scale)
    g.fillStyle = '#b9b09d'
    g.fillRect(x0, top - 3 * scale, x1 - x0, 4 * scale)
  }
  // Cill walls under each gate, with the paddle culvert mouth.
  for (let k = 1; k <= n; k += 1) {
    const gx = at(gateX, k)
    g.fillStyle = '#4c4a48'
    g.fillRect(
      gx - 5 * scale,
      floorY(k + 1),
      10 * scale,
      floorY(k) - floorY(k + 1),
    )
    g.fillStyle = '#15191c'
    g.fillRect(gx - 6 * scale, floorY(k + 1) + 3 * scale, 5 * scale, 7 * scale)
  }
}

function buildForeground(): void {
  foregroundCanvas = makeCanvas(width, height)
  const g = foregroundCanvas.getContext('2d')
  if (!g) return
  const top = height - 26 * scale
  const bank = g.createLinearGradient(0, top, 0, height)
  bank.addColorStop(0, '#2c4a2a')
  bank.addColorStop(1, '#152416')
  g.fillStyle = bank
  g.beginPath()
  g.moveTo(0, height)
  for (let x = 0; x <= width + 6; x += 6) {
    g.lineTo(x, top + Math.sin(x * 0.02) * 4 * scale + hash(x) * 3 * scale)
  }
  g.lineTo(width, height)
  g.closePath()
  g.fill()
  const count = Math.round(width / 9)
  for (let i = 0; i < count; i += 1) {
    const x = hash(i * 1.7) * width
    const tall = (14 + hash(i * 5.3) * 30) * scale
    const lean = (hash(i * 9.1) - 0.5) * 12 * scale
    g.strokeStyle = hash(i * 2.9) > 0.5 ? '#3f6a37' : '#24442a'
    g.lineWidth = Math.max(1, 1.4 * scale)
    g.beginPath()
    g.moveTo(x, height)
    g.quadraticCurveTo(x, height - tall * 0.6, x + lean, height - tall)
    g.stroke()
    if (hash(i * 13.3) > 0.82) {
      g.fillStyle = '#5a3a24'
      g.beginPath()
      g.ellipse(
        x + lean,
        height - tall,
        1.8 * scale,
        6 * scale,
        lean * 0.02,
        0,
        TWO_PI,
      )
      g.fill()
    } else if (hash(i * 17.9) > 0.9) {
      g.fillStyle = hash(i) > 0.5 ? '#f4e9a8' : '#e7b7d6'
      g.beginPath()
      g.arc(x + lean, height - tall, 2 * scale, 0, TWO_PI)
      g.fill()
    }
  }
}

// ---------- drawing ----------

function drawClouds(): void {
  if (!context) return
  for (const cloud of clouds) {
    for (let i = 0; i < 5; i += 1) {
      const ox = (hash(cloud.seed + i) - 0.5) * cloud.w * 1.5
      const oy = (hash(cloud.seed + i * 4.2) - 0.5) * cloud.w * 0.16
      const r = cloud.w * (0.26 + hash(cloud.seed + i * 8.8) * 0.2)
      const fill = context.createRadialGradient(
        cloud.x + ox,
        cloud.y + oy,
        0,
        cloud.x + ox,
        cloud.y + oy,
        r,
      )
      fill.addColorStop(0, 'rgba(255, 224, 196, 0.5)')
      fill.addColorStop(0.6, 'rgba(250, 190, 170, 0.2)')
      fill.addColorStop(1, 'rgba(250, 190, 170, 0)')
      context.fillStyle = fill
      context.beginPath()
      context.ellipse(cloud.x + ox, cloud.y + oy, r, r * 0.42, 0, 0, TWO_PI)
      context.fill()
    }
  }
}

function drawWetStone(): void {
  if (!context) return
  // Stone that was under water a moment ago is darker than the dry wall.
  context.fillStyle = 'rgba(22, 30, 34, 0.3)'
  for (let k = 1; k <= chamberCount; k += 1) {
    const top = levelY(k)
    const surf = surfaceY(k)
    if (surf - top < 1) continue
    context.fillRect(bodyLeft(k), top, bodyRight(k) - bodyLeft(k), surf - top)
  }
}

function drawGate(k: number): void {
  if (!context) return
  const gx = at(gateX, k)
  const open = at(gateOpen, k)
  const top = copingY(Math.min(chamberCount, k + 1)) - 2 * scale
  const bottom = floorY(k + 1)
  const leaf = Math.min(46 * scale, (bodyRight(k + 1) - bodyLeft(k + 1)) * 0.3)
  // Closed, the mitred leaves meet across the chamber and we see them end on.
  // Open, each leaf swings upstream to lie in its recess along the wall.
  const w = 7 * scale + (leaf - 7 * scale) * open
  context.fillStyle = open > 0.5 ? '#4a3a2c' : '#2b211a'
  context.fillRect(gx - 3.5 * scale, top, w, bottom - top)
  context.strokeStyle = 'rgba(0, 0, 0, 0.3)'
  context.lineWidth = Math.max(0.6, scale * 0.8)
  if (w > 12 * scale) {
    for (let x = gx + 3 * scale; x < gx - 3.5 * scale + w; x += 7 * scale) {
      context.beginPath()
      context.moveTo(x, top)
      context.lineTo(x, bottom)
      context.stroke()
    }
  }
  context.fillStyle = '#16110d'
  context.fillRect(gx - 3.5 * scale, top + (bottom - top) * 0.3, w, 2 * scale)
  context.fillRect(gx - 3.5 * scale, top + (bottom - top) * 0.7, w, 2 * scale)
  // Balance beam: white-tipped, swinging round with the leaf.
  const beam = 34 * scale * (1 - open * 0.75)
  context.fillStyle = '#231a14'
  context.fillRect(gx - beam, top - 5 * scale, beam + 4 * scale, 5 * scale)
  context.fillStyle = '#efe9da'
  context.fillRect(
    gx - beam,
    top - 5 * scale,
    Math.min(beam, 7 * scale),
    5 * scale,
  )
  // Paddle gear post, lit while the paddle is drawn.
  context.fillStyle = '#1b1b1d'
  context.fillRect(gx + 1 * scale, top - 16 * scale, 3 * scale, 12 * scale)
  if (flowingGate === k) {
    context.fillStyle = 'rgba(255, 240, 200, 0.85)'
    context.fillRect(gx + 0.5 * scale, top - 18 * scale, 4 * scale, 3 * scale)
  }
}

function drawKeeper(seconds: number): void {
  if (!context) return
  const h = 27 * scale
  const x = keeperX
  const y = bankY(x) - 2 * scale
  const walking = ops[0]?.kind === 'walk'
  const swing = walking ? Math.sin(keeperWalk) * 0.5 : 0
  context.strokeStyle = '#26303f'
  context.lineWidth = Math.max(1.4, 2.4 * scale)
  context.lineCap = 'round'
  for (const side of [-1, 1]) {
    context.beginPath()
    context.moveTo(x, y - h * 0.45)
    context.lineTo(x + Math.sin(swing * side) * h * 0.28, y)
    context.stroke()
  }
  context.strokeStyle = '#8a3b2e'
  context.lineWidth = Math.max(2.4, 4.4 * scale)
  context.beginPath()
  context.moveTo(x, y - h * 0.46)
  context.lineTo(x, y - h * 0.78)
  context.stroke()
  // Arm: winds the windlass in a circle while a paddle is drawn.
  context.lineWidth = Math.max(1.2, 2 * scale)
  const shoulderY = y - h * 0.74
  let handX = x + keeperFacing * h * 0.18 - Math.sin(swing) * h * 0.2
  let handY = y - h * 0.46
  if (keeperWinding > 0.05) {
    const a = seconds * 7
    handX = x + keeperFacing * (h * 0.36 + Math.cos(a) * h * 0.14)
    handY = y - h * 0.62 + Math.sin(a) * h * 0.14
  } else if (ops[0]?.kind === 'open' || ops[0]?.kind === 'close') {
    handX = x + keeperFacing * h * 0.4
    handY = y - h * 0.6
  }
  context.beginPath()
  context.moveTo(x, shoulderY)
  context.lineTo(handX, handY)
  context.stroke()
  context.fillStyle = '#e3b48d'
  context.beginPath()
  context.arc(x, y - h * 0.9, h * 0.12, 0, TWO_PI)
  context.fill()
  context.fillStyle = '#2b2f3a'
  context.fillRect(x - h * 0.15, y - h * 1.04, h * 0.3, h * 0.07)
  context.fillRect(x - h * 0.1, y - h * 1.1, h * 0.24, h * 0.09)
  context.lineCap = 'butt'
}

function drawBoat(seconds: number): void {
  if (!context || !boat.active) return
  const L = boatLen
  const deck = boatDeckY(seconds)
  const body = bodyAt(boat.x)
  const tilt =
    Math.sin(seconds * 1.9) * at(turbulence, body) * 0.035 +
    Math.sin(boat.bob) * 0.006
  context.save()
  context.translate(boat.x, deck)
  context.rotate(tilt)
  context.scale(boat.dir, 1)
  const hullTop = -L * 0.045
  const hullBottom = L * 0.05
  context.fillStyle = boat.hull
  context.beginPath()
  context.moveTo(-L * 0.5, hullTop)
  context.lineTo(L * 0.42, hullTop)
  context.quadraticCurveTo(L * 0.51, hullTop, L * 0.52, hullTop - L * 0.025)
  context.quadraticCurveTo(L * 0.5, hullBottom, L * 0.4, hullBottom)
  context.lineTo(-L * 0.46, hullBottom)
  context.quadraticCurveTo(-L * 0.5, hullBottom, -L * 0.5, hullTop)
  context.closePath()
  context.fill()
  context.fillStyle = boat.trim
  context.fillRect(-L * 0.49, hullTop, L * 0.92, L * 0.012)
  // Cabin, with coach lines and brass portholes.
  const cabinTop = hullTop - L * 0.105
  context.fillStyle = boat.cabin
  context.fillRect(-L * 0.36, cabinTop, L * 0.66, L * 0.105)
  context.fillStyle = 'rgba(255, 190, 120, 0.2)'
  context.fillRect(-L * 0.36, cabinTop, L * 0.66, L * 0.03)
  context.strokeStyle = boat.trim
  context.lineWidth = Math.max(0.8, L * 0.008)
  context.strokeRect(-L * 0.34, cabinTop + L * 0.02, L * 0.2, L * 0.07)
  context.strokeRect(L * 0.08, cabinTop + L * 0.02, L * 0.2, L * 0.07)
  for (let i = 0; i < 3; i += 1) {
    const px = -L * 0.09 + i * L * 0.065
    context.fillStyle = '#ffdf9a'
    context.beginPath()
    context.arc(px, cabinTop + L * 0.055, L * 0.017, 0, TWO_PI)
    context.fill()
    context.stroke()
  }
  context.fillStyle = '#17171a'
  context.fillRect(-L * 0.37, cabinTop - L * 0.012, L * 0.68, L * 0.014)
  // Chimney with brass bands.
  context.fillRect(-L * 0.235, cabinTop - L * 0.08, L * 0.03, L * 0.07)
  context.fillStyle = boat.trim
  context.fillRect(-L * 0.235, cabinTop - L * 0.066, L * 0.03, L * 0.008)
  context.fillRect(-L * 0.235, cabinTop - L * 0.046, L * 0.03, L * 0.008)
  // Steerer at the tiller.
  const sx = -L * 0.43
  context.strokeStyle = '#3b2b20'
  context.lineWidth = Math.max(1, L * 0.012)
  context.beginPath()
  context.moveTo(-L * 0.5, hullTop - L * 0.05)
  context.lineTo(sx + L * 0.03, hullTop - L * 0.07)
  context.stroke()
  context.fillStyle = '#34506b'
  context.fillRect(sx - L * 0.014, hullTop - L * 0.105, L * 0.03, L * 0.105)
  context.fillStyle = '#e3b48d'
  context.beginPath()
  context.arc(sx, hullTop - L * 0.125, L * 0.018, 0, TWO_PI)
  context.fill()
  context.fillStyle = '#b9482f'
  context.fillRect(sx - L * 0.02, hullTop - L * 0.148, L * 0.04, L * 0.012)
  // A potted geranium on the roof.
  context.fillStyle = '#9a5a3a'
  context.fillRect(L * 0.2, cabinTop - L * 0.03, L * 0.03, L * 0.02)
  context.fillStyle = '#d9413f'
  context.beginPath()
  context.arc(L * 0.215, cabinTop - L * 0.042, L * 0.02, 0, TWO_PI)
  context.fill()
  context.restore()
}

function drawPuffs(): void {
  if (!context) return
  for (const p of puffs) {
    const fade = 1 - p.age / p.life
    context.fillStyle = `rgba(236, 226, 214, ${(fade * 0.34).toFixed(3)})`
    context.beginPath()
    context.arc(p.x, p.y, p.r, 0, TWO_PI)
    context.fill()
  }
}

function drawDuck(duck: Duck, seconds: number): void {
  if (!context) return
  const s = 7 * scale
  const y = waveY(duck.body, duck.x, seconds) - s * 0.2
  context.save()
  context.translate(duck.x, y + Math.sin(duck.phase * 2.2) * 0.6 * scale)
  context.scale(duck.dir, 1)
  if (duck.dabble > 0) {
    // Tail in the air, head under.
    context.fillStyle = '#6b5340'
    context.beginPath()
    context.moveTo(-s * 0.5, s * 0.15)
    context.lineTo(0, -s * 0.95)
    context.lineTo(s * 0.5, s * 0.15)
    context.closePath()
    context.fill()
    context.fillStyle = '#f1ece2'
    context.fillRect(-s * 0.12, -s * 0.95, s * 0.24, s * 0.3)
  } else {
    context.fillStyle = '#7a6048'
    context.beginPath()
    context.ellipse(0, 0, s, s * 0.45, 0, 0, TWO_PI)
    context.fill()
    context.fillStyle = '#d8d0c2'
    context.beginPath()
    context.ellipse(-s * 0.15, s * 0.05, s * 0.55, s * 0.22, 0, 0, TWO_PI)
    context.fill()
    context.fillStyle = '#1f5a45'
    context.beginPath()
    context.arc(s * 0.85, -s * 0.5, s * 0.3, 0, TWO_PI)
    context.fill()
    context.fillStyle = '#e7a63a'
    context.fillRect(s * 1.08, -s * 0.52, s * 0.34, s * 0.13)
  }
  context.restore()
}

function drawWater(seconds: number): void {
  if (!context) return
  for (let body = 0; body <= chamberCount + 1; body += 1) {
    const x0 = Math.max(0, bodyLeft(body))
    const x1 = Math.min(width, bodyRight(body))
    const surf = surfaceY(body)
    const bed = floorY(body)
    const fill = context.createLinearGradient(0, surf, 0, bed)
    fill.addColorStop(0, 'rgba(96, 150, 150, 0.62)')
    fill.addColorStop(0.25, 'rgba(46, 104, 112, 0.72)')
    fill.addColorStop(1, 'rgba(18, 50, 62, 0.86)')
    context.fillStyle = fill
    context.beginPath()
    context.moveTo(x0, bed)
    const step = Math.max(3, 4 * scale)
    for (let x = x0; x < x1; x += step)
      context.lineTo(x, waveY(body, x, seconds))
    context.lineTo(x1, waveY(body, x1, seconds))
    context.lineTo(x1, bed)
    context.closePath()
    context.fill()
    // Evening sky lying on the surface.
    context.strokeStyle = 'rgba(255, 214, 160, 0.6)'
    context.lineWidth = Math.max(1, 1.5 * scale)
    context.beginPath()
    for (let x = x0; x < x1; x += step) {
      const y = waveY(body, x, seconds)
      if (x === x0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.stroke()
    context.fillStyle = 'rgba(255, 236, 200, 0.5)'
    const glints = Math.max(3, Math.round((x1 - x0) / (46 * scale)))
    for (let i = 0; i < glints; i += 1) {
      const t = hash(body * 17 + i * 3.3)
      const gx = x0 + ((t + seconds * 0.012 * (1 + i * 0.1)) % 1) * (x1 - x0)
      const twinkle = 0.5 + 0.5 * Math.sin(seconds * 2.4 + i * 1.7 + body)
      if (twinkle < 0.35) continue
      context.fillRect(
        gx,
        waveY(body, gx, seconds) + 2.5 * scale,
        (6 + t * 10) * scale * twinkle,
        Math.max(1, scale),
      )
    }
  }
}

function drawFlow(seconds: number): void {
  if (!context) return
  if (flowingGate >= 0 && flowStrength > 0.02) {
    const gate = flowingGate
    const gx = at(gateX, gate)
    const sluice = floorY(gate + 1) + 6 * scale
    const surf = surfaceY(gate)
    if (surf > sluice) {
      // The culvert is still above the lower water: it spills as a cascade.
      const wide = (5 + flowStrength * 5) * scale
      const fall = context.createLinearGradient(0, sluice, 0, surf)
      fall.addColorStop(0, 'rgba(235, 246, 248, 0.85)')
      fall.addColorStop(1, 'rgba(210, 236, 240, 0.55)')
      context.fillStyle = fall
      context.beginPath()
      context.moveTo(gx - 5 * scale, sluice)
      context.quadraticCurveTo(
        gx - 5 * scale - wide,
        sluice,
        gx - 6 * scale - wide * 1.6 + Math.sin(seconds * 17) * scale,
        surf,
      )
      context.lineTo(gx - 5 * scale, surf)
      context.closePath()
      context.fill()
    }
  }
  for (const b of bubbles) {
    const fade = 1 - b.age / b.life
    if (b.foam) {
      context.fillStyle = `rgba(244, 250, 250, ${(fade * 0.75).toFixed(3)})`
      context.beginPath()
      context.ellipse(b.x, b.y, b.r * 1.9, b.r * 0.7, 0, 0, TWO_PI)
      context.fill()
    } else {
      context.fillStyle = `rgba(214, 240, 244, ${(0.25 + fade * 0.35).toFixed(3)})`
      context.beginPath()
      context.arc(b.x, b.y, b.r, 0, TWO_PI)
      context.fill()
    }
  }
}

function drawScene(seconds: number): void {
  if (!context) return
  context.clearRect(0, 0, width, height)
  if (backgroundCanvas) context.drawImage(backgroundCanvas, 0, 0, width, height)
  drawClouds()
  drawWetStone()
  drawKeeper(seconds)
  for (let k = 0; k <= chamberCount; k += 1) {
    if (at(gateOpen, k) > 0.5) drawGate(k)
  }
  drawPuffs()
  drawBoat(seconds)
  for (const duck of ducks) drawDuck(duck, seconds)
  for (let k = 0; k <= chamberCount; k += 1) {
    if (at(gateOpen, k) <= 0.5) drawGate(k)
  }
  drawWater(seconds)
  drawFlow(seconds)
  if (foregroundCanvas) context.drawImage(foregroundCanvas, 0, 0, width, height)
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
  for (const duck of ducks) {
    const dy = point.y - surfaceY(duck.body)
    if (Math.abs(point.x - duck.x) < 22 * scale && Math.abs(dy) < 24 * scale) {
      duck.dabble = 2.4
      return
    }
  }
  for (let k = 0; k <= chamberCount; k += 1) {
    if (Math.abs(point.x - at(gateX, k)) > 26 * scale) continue
    if (point.y < copingY(Math.min(chamberCount, k + 1)) - 30 * scale) continue
    if (point.y > floorY(k) + 8 * scale) continue
    gateBoost[k] = 1
    return
  }
  const body = bodyAt(point.x)
  if (point.y > surfaceY(body) - 10 * scale && point.y < floorY(body)) {
    turbulence[body] = Math.max(at(turbulence, body), 0.55)
  }
}

// ---------- lifecycle ----------

function warmUp(seconds: number): void {
  const step = 1 / 20
  for (let t = 0; t < seconds; t += step) simulate(step)
}

function resetScene(): void {
  seedState = 20261203
  const n = chamberCount
  clock = 0
  opClock = 0
  nextDirection = 1
  breeze = 0
  bubbleCarry = 0
  flowingGate = -1
  flowStrength = 0
  keeperWinding = 0
  keeperWalk = 0
  keeperFacing = 1
  ops.length = 0
  bubbles.length = 0
  puffs.length = 0
  ducks.length = 0
  clouds.length = 0
  levels.length = 0
  turbulence.length = 0
  gateOpen.length = 0
  gateTarget.length = 0
  gateBoost.length = 0
  // The last boat came down, so the flight starts with every chamber empty.
  for (let body = 0; body <= n + 1; body += 1) {
    levels.push(body > n ? n : Math.max(0, body - 1))
    turbulence.push(0)
  }
  for (let k = 0; k <= n; k += 1) {
    gateOpen.push(0)
    gateTarget.push(0)
    gateBoost.push(0)
  }
  keeperX = at(gateX, n) - 30 * scale
  boat.active = false
  boat.speed = 0
  boat.smokeCarry = 0
  for (let i = 0; i < 4; i += 1) {
    const body = i % 2 === 0 ? 0 : n + 1
    const span = bodyRight(body) - bodyLeft(body)
    ducks.push({
      x: clamp(bodyLeft(body) + span * (0.25 + random() * 0.5), 20, width - 20),
      body,
      dir: random() < 0.5 ? -1 : 1,
      speed: (5 + random() * 5) * scale,
      phase: random() * 10,
      dabble: 0,
      turnAt: 4 + random() * 8,
    })
  }
  const skyBottom = levelY(n) - height * 0.16
  for (let i = 0; i < 5; i += 1) {
    clouds.push({
      x: random() * width,
      y: height * 0.05 + random() * Math.max(10, skyBottom - height * 0.05),
      w: (70 + random() * 90) * scale,
      speed: 3 + random() * 5,
      seed: i * 13.7 + 1,
    })
  }
  // Open on a working flight: the still frame for reduced motion catches the
  // keeper setting the chambers while a boat waits in the lower pound.
  warmUp(reducedMotion ? 34 : 9)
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

  const portrait = width < height
  chamberCount = portrait ? 2 : 3
  const n = chamberCount
  baseY = height * (portrait ? 0.83 : 0.84)
  riseH = height * (portrait ? 0.125 : 0.14)
  depthH = riseH * 0.62
  freeH = riseH * 0.3
  gateX.length = 0
  const first = portrait ? 0.3 : 0.24
  const lastGate = portrait ? 0.74 : 0.8
  for (let k = 0; k <= n; k += 1) {
    gateX.push(width * (first + ((lastGate - first) * k) / n))
  }
  const chamber = at(gateX, 1) - at(gateX, 0)
  boatLen = Math.min(chamber * 0.74, 190 * scale)

  buildBackground()
  buildForeground()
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
  foregroundCanvas = null
  ops.length = 0
  bubbles.length = 0
  puffs.length = 0
  ducks.length = 0
  clouds.length = 0
})
</script>

<style scoped>
.canal-lock-staircase {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
