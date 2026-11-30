<template>
  <canvas ref="canvasRef" class="cafe-window-rain" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A rainy night seen from inside a café. The glass fogs over; condensation
// beads appear, raindrops strike and merge by area, and any drop heavy enough
// breaks loose, slides down, swallows the beads in its path, sheds a trail of
// smaller beads and wipes a clear channel through the fog that slowly mists
// over again. Behind the glass a blurred street glows with lamps, a flickering
// neon sign and passing headlights. Now and then a breath fogs a patch and an
// unseen finger doodles in it. The pointer is a fingertip wiping the glass; a
// click taps the pane and shakes nearby drops loose.

interface Drop {
  x: number
  y: number
  r: number
  vy: number
  sliding: boolean
  wander: number
  trail: number
  px: number
  py: number
}

interface Car {
  x: number
  speed: number
  lane: number
  head: boolean
  hue: number
}

interface Breath {
  x: number
  y: number
  size: number
  age: number
  shape: number[][]
  shapeLength: number
  traced: number
}

interface Tap {
  x: number
  y: number
  age: number
}

const TWO_PI = Math.PI * 2
const FOG_SCALE = 0.5
const REFOG_INTERVAL = 0.5
const REFOG_RATE = 0.06
const TAP_COOLDOWN_MS = 600
const BREATH_FOG_SECONDS = 1.2
const BREATH_TRACE_SECONDS = 2.6
const BREATH_LIFE_SECONDS = 4.5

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
let sillY = 1
let roadY = 1
let maxDrops = 600
let refogTimer = 0
let nextBreathAt = 18
let nextCarAt = 0
let lastTapTs = 0
let pointerX = -1
let pointerY = -1
let lastPointerX = -1
let lastPointerY = -1
let seedState = 1

let backgroundCanvas: HTMLCanvasElement | null = null
let fogMask: HTMLCanvasElement | null = null
let fogView: HTMLCanvasElement | null = null
let dropSprite: HTMLCanvasElement | null = null

const drops: Drop[] = []
const cars: Car[] = []
const taps: Tap[] = []
let breath: Breath | null = null

function random(): number {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296
  return seedState / 4294967296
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

// ---------- static layers ----------

function softLight(
  target: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
): void {
  const g = target.createRadialGradient(x, y, 0, x, y, radius)
  g.addColorStop(0, `rgba(${color}, ${alpha})`)
  g.addColorStop(0.45, `rgba(${color}, ${alpha * 0.55})`)
  g.addColorStop(1, `rgba(${color}, 0)`)
  target.fillStyle = g
  target.beginPath()
  target.arc(x, y, radius, 0, TWO_PI)
  target.fill()
}

function buildBackground(): void {
  const bw = Math.max(1, Math.round(width * 0.5))
  const bh = Math.max(1, Math.round(height * 0.5))
  backgroundCanvas = makeCanvas(bw, bh)
  const bg = backgroundCanvas.getContext('2d')
  if (!bg) return
  bg.scale(0.5, 0.5)
  const saved = seedState
  seedState = 9127

  const sky = bg.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#0b1020')
  sky.addColorStop(0.55, '#141a2e')
  sky.addColorStop(0.72, '#1d1b2a')
  sky.addColorStop(1, '#0c0a10')
  bg.fillStyle = sky
  bg.fillRect(0, 0, width, height)

  // Blurred buildings across the street.
  let bx = -20
  while (bx < width) {
    const bwid = (60 + random() * 120) * scale
    const top = height * (0.12 + random() * 0.3)
    bg.fillStyle = `rgba(${18 + random() * 12}, ${20 + random() * 12}, ${34 + random() * 14}, 0.9)`
    bg.fillRect(bx, top, bwid, roadY - top)
    // Lit windows as soft squares of light.
    const cols = Math.max(1, Math.floor(bwid / (22 * scale)))
    const rows = Math.max(1, Math.floor((roadY - top) / (30 * scale)))
    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        if (random() > 0.3) continue
        const wx = bx + (c + 0.5) * (bwid / cols)
        const wy = top + (r + 0.5) * ((roadY - top) / rows)
        const warm = random() > 0.3
        softLight(
          bg,
          wx,
          wy,
          (9 + random() * 7) * scale,
          warm ? '255, 196, 120' : '170, 210, 255',
          0.35 + random() * 0.25,
        )
      }
    }
    bx += bwid + random() * 18 * scale
  }

  // Wet street with long reflections.
  const street = bg.createLinearGradient(0, roadY, 0, height)
  street.addColorStop(0, '#191722')
  street.addColorStop(1, '#09080c')
  bg.fillStyle = street
  bg.fillRect(0, roadY, width, height - roadY)

  // Sodium street lamps and their smeared reflections.
  const lamps = Math.max(3, Math.round(width / (260 * scale)))
  for (let i = 0; i < lamps; i += 1) {
    const lx = ((i + 0.3 + random() * 0.4) / lamps) * width
    const ly = height * (0.3 + random() * 0.08)
    softLight(bg, lx, ly, 46 * scale, '255, 170, 70', 0.75)
    softLight(bg, lx, ly, 14 * scale, '255, 230, 180', 0.9)
    for (let k = 0; k < 7; k += 1) {
      softLight(
        bg,
        lx + (random() - 0.5) * 6 * scale,
        roadY + (k + 1) * 9 * scale,
        (18 - k * 1.5) * scale,
        '255, 160, 60',
        0.22 - k * 0.025,
      )
    }
  }

  // Scattered colour bokeh: traffic lights, shop fronts, a bus stop.
  const palette = [
    '255, 90, 140',
    '80, 220, 210',
    '255, 210, 120',
    '120, 160, 255',
    '120, 255, 160',
  ]
  for (let i = 0; i < 26; i += 1) {
    const color =
      palette[Math.floor(random() * palette.length)] ?? '255, 210, 120'
    softLight(
      bg,
      random() * width,
      height * (0.4 + random() * 0.3),
      (10 + random() * 26) * scale,
      color,
      0.18 + random() * 0.25,
    )
  }
  seedState = saved
}

function buildDropSprite(): void {
  const size = 64
  dropSprite = makeCanvas(size, size)
  const g = dropSprite.getContext('2d')
  if (!g) return
  const c = size / 2
  const r = size / 2 - 1
  // Lens body: the drop refracts an upside-down street, so it is darker at
  // the top rim and catches warm lamp light along its lower edge.
  const body = g.createRadialGradient(c, c + r * 0.15, r * 0.1, c, c, r)
  body.addColorStop(0, 'rgba(255, 240, 220, 0.24)')
  body.addColorStop(0.7, 'rgba(180, 195, 225, 0.2)')
  body.addColorStop(0.92, 'rgba(10, 12, 22, 0.38)')
  body.addColorStop(1, 'rgba(8, 10, 20, 0)')
  g.fillStyle = body
  g.beginPath()
  g.arc(c, c, r, 0, TWO_PI)
  g.fill()
  const caustic = g.createLinearGradient(0, c, 0, size)
  caustic.addColorStop(0, 'rgba(255, 190, 110, 0)')
  caustic.addColorStop(1, 'rgba(255, 190, 110, 0.45)')
  g.fillStyle = caustic
  g.beginPath()
  g.arc(c, c, r * 0.82, 0.15 * Math.PI, 0.85 * Math.PI)
  g.closePath()
  g.fill()
  const spec = g.createRadialGradient(
    c - r * 0.35,
    c - r * 0.4,
    0,
    c - r * 0.35,
    c - r * 0.4,
    r * 0.32,
  )
  spec.addColorStop(0, 'rgba(255, 255, 255, 0.9)')
  spec.addColorStop(1, 'rgba(255, 255, 255, 0)')
  g.fillStyle = spec
  g.beginPath()
  g.arc(c - r * 0.35, c - r * 0.4, r * 0.32, 0, TWO_PI)
  g.fill()
}

function resetFog(): void {
  fogMask = makeCanvas(width * FOG_SCALE, height * FOG_SCALE)
  fogView = makeCanvas(width * FOG_SCALE, height * FOG_SCALE)
  const m = fogMask.getContext('2d')
  if (!m) return
  m.fillStyle = 'rgba(255, 255, 255, 1)'
  m.fillRect(0, 0, fogMask.width, fogMask.height)
}

// ---------- fog mask helpers (all in CSS px, scaled internally) ----------

function clearFogLine(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  lineWidth: number,
): void {
  const m = fogMask?.getContext('2d')
  if (!m) return
  m.save()
  m.globalCompositeOperation = 'destination-out'
  m.strokeStyle = 'rgba(0, 0, 0, 0.85)'
  m.lineCap = 'round'
  m.lineWidth = Math.max(1, lineWidth * FOG_SCALE)
  m.beginPath()
  m.moveTo(x0 * FOG_SCALE, y0 * FOG_SCALE)
  m.lineTo(x1 * FOG_SCALE, y1 * FOG_SCALE)
  m.stroke()
  m.restore()
}

function addFogPatch(
  x: number,
  y: number,
  radius: number,
  alpha: number,
): void {
  const m = fogMask?.getContext('2d')
  if (!m) return
  const fx = x * FOG_SCALE
  const fy = y * FOG_SCALE
  const fr = radius * FOG_SCALE
  const g = m.createRadialGradient(fx, fy, 0, fx, fy, fr)
  g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`)
  g.addColorStop(0.6, `rgba(255, 255, 255, ${alpha * 0.7})`)
  g.addColorStop(1, 'rgba(255, 255, 255, 0)')
  m.fillStyle = g
  m.beginPath()
  m.arc(fx, fy, fr, 0, TWO_PI)
  m.fill()
}

function refog(amount: number): void {
  const m = fogMask?.getContext('2d')
  if (!m || !fogMask) return
  m.fillStyle = `rgba(255, 255, 255, ${amount})`
  m.fillRect(0, 0, fogMask.width, fogMask.height)
}

// ---------- drops ----------

function slideRadius(): number {
  return 4.6 * scale
}

function addDrop(x: number, y: number, r: number): void {
  if (y > sillY - r) return
  // A new drop that lands on an old one joins it, conserving area.
  for (const d of drops) {
    const dx = d.x - x
    const dy = d.y - y
    const reach = d.r + r
    if (dx * dx + dy * dy < reach * reach) {
      const total = d.r * d.r + r * r
      d.x = (d.x * d.r * d.r + x * r * r) / total
      d.y = (d.y * d.r * d.r + y * r * r) / total
      d.r = Math.sqrt(total)
      return
    }
  }
  if (drops.length >= maxDrops) return
  drops.push({
    x,
    y,
    r,
    vy: 0,
    sliding: false,
    wander: random() * TWO_PI,
    trail: 0,
    px: x,
    py: y,
  })
}

function rainIntensity(seconds: number): number {
  return (
    0.55 +
    0.3 * Math.sin(seconds * 0.071) +
    0.15 * Math.sin(seconds * 0.23 + 1.3)
  )
}

function stepDrops(dt: number, seconds: number): void {
  const intensity = Math.max(0.1, rainIntensity(seconds))
  // Condensation beads and fresh raindrops.
  const beads = (38 * intensity * dt * (width * height)) / 900000
  let beadCount = Math.floor(beads)
  if (random() < beads - beadCount) beadCount += 1
  for (let n = 0; n < beadCount; n += 1) {
    addDrop(random() * width, random() * sillY, (0.5 + random() * 1.3) * scale)
  }
  const strikes = (10 * intensity * dt * (width * height)) / 900000
  if (random() < strikes) {
    addDrop(random() * width, random() * sillY, (2 + random() * 4.2) * scale)
  }

  const slideR = slideRadius()
  for (const d of drops) {
    d.px = d.x
    d.py = d.y
    if (!d.sliding) {
      if (d.r > slideR && random() < dt * 1.4) d.sliding = true
      continue
    }
    const terminal = (30 + (d.r / scale - 4) * 26) * scale
    d.vy += (terminal - d.vy) * Math.min(1, dt * 3)
    d.wander += (random() - 0.5) * dt * 9
    d.x += Math.sin(d.wander) * d.vy * 0.18 * dt
    d.y += d.vy * dt
    d.trail += d.vy * dt
    const gap = d.r * 1.4
    if (d.trail > gap) {
      d.trail = 0
      const bead = d.r * (0.16 + random() * 0.14)
      d.r = Math.sqrt(Math.max(0, d.r * d.r - bead * bead))
      if (drops.length < maxDrops) {
        drops.push({
          x: d.x + (random() - 0.5) * d.r * 0.4,
          y: d.y - d.r * 1.2,
          r: bead,
          vy: 0,
          sliding: false,
          wander: 0,
          trail: 0,
          px: d.x,
          py: d.y - d.r * 1.2,
        })
      }
    }
    if (d.r < slideR * 0.72 && random() < dt * 2.5) {
      d.sliding = false
      d.vy = 0
    }
  }

  // Sliding drops swallow whatever they run into.
  for (const d of drops) {
    if (!d.sliding || d.r <= 0) continue
    for (const o of drops) {
      if (o === d || o.r <= 0) continue
      const dx = o.x - d.x
      const dy = o.y - d.y
      const reach = (d.r + o.r) * 0.9
      if (dx * dx + dy * dy < reach * reach) {
        const total = d.r * d.r + o.r * o.r
        d.r = Math.sqrt(total)
        d.vy = Math.max(d.vy, o.vy)
        o.r = 0
      }
    }
  }

  // Clear fog under moving water, then drop what fell off the glass.
  let write = 0
  for (let i = 0; i < drops.length; i += 1) {
    const d = drops[i]
    if (!d || d.r <= 0) continue
    if (d.sliding) clearFogLine(d.px, d.py, d.x, d.y, d.r * 1.8)
    if (d.y - d.r > sillY || d.x < -20 || d.x > width + 20) continue
    drops[write] = d
    write += 1
  }
  drops.length = write
}

// ---------- street life ----------

function stepCars(dt: number, seconds: number): void {
  if (seconds >= nextCarAt) {
    const head = random() < 0.5
    cars.push({
      x: head ? -120 * scale : width + 120 * scale,
      speed: (head ? 1 : -1) * (90 + random() * 140) * scale,
      lane: head ? 0.012 : -0.006,
      head,
      hue: random(),
    })
    nextCarAt = seconds + 2.5 + random() * 6
  }
  let write = 0
  for (const car of cars) {
    car.x += car.speed * dt
    if (car.x < -200 * scale || car.x > width + 200 * scale) continue
    cars[write] = car
    write += 1
  }
  cars.length = write
}

function drawStreetLife(seconds: number): void {
  if (!context) return
  context.save()
  context.globalCompositeOperation = 'lighter'
  for (const car of cars) {
    const y = roadY + height * car.lane
    const spacing = 30 * scale
    const color = car.head ? '255, 240, 210' : '255, 50, 40'
    const glow = car.head ? 0.55 : 0.45
    const lead = car.head ? 1 : -1
    for (const offset of [0, spacing]) {
      const x = car.x - offset * lead
      softLight(context, x, y, 22 * scale, color, glow)
      softLight(context, x, y + 26 * scale, 16 * scale, color, glow * 0.35)
    }
  }
  // A neon café sign across the street that hums and occasionally stutters.
  const flick = Math.sin(seconds * 37) > 0.97 || Math.sin(seconds * 0.9) > 0.995
  const neon = flick ? 0.15 : 0.5 + 0.08 * Math.sin(seconds * 6)
  const nx = width * 0.72
  const ny = height * 0.36
  for (let i = 0; i < 5; i += 1) {
    softLight(
      context,
      nx + (i - 2) * 24 * scale,
      ny + Math.sin(i * 1.7) * 6 * scale,
      24 * scale,
      '255, 70, 160',
      neon,
    )
  }
  softLight(
    context,
    nx,
    ny + 40 * scale,
    60 * scale,
    '255, 70, 160',
    neon * 0.25,
  )
  context.restore()
}

// ---------- breath doodles ----------

function heartShape(): number[][] {
  const points: number[] = []
  for (let i = 0; i <= 60; i += 1) {
    const t = (i / 60) * TWO_PI
    const x = 16 * Math.sin(t) ** 3
    const y =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t)
    points.push(x / 17, -y / 17)
  }
  return [points]
}

function smileShape(): number[][] {
  const face: number[] = []
  for (let i = 0; i <= 48; i += 1) {
    const t = (i / 48) * TWO_PI - Math.PI / 2
    face.push(Math.cos(t), Math.sin(t))
  }
  const mouth: number[] = []
  for (let i = 0; i <= 16; i += 1) {
    const t = Math.PI * (0.2 + (i / 16) * 0.6)
    mouth.push(Math.cos(t) * 0.55, Math.sin(t) * 0.55)
  }
  return [face, [-0.35, -0.35, -0.33, -0.2], [0.35, -0.35, 0.33, -0.2], mouth]
}

function starShape(): number[][] {
  const points: number[] = []
  for (let i = 0; i <= 5; i += 1) {
    const t = -Math.PI / 2 + (i * 4 * Math.PI) / 5
    points.push(Math.cos(t), Math.sin(t))
  }
  return [points]
}

function waveShape(): number[][] {
  const points: number[] = []
  for (let i = 0; i <= 40; i += 1) {
    const u = i / 40
    points.push(-1.2 + u * 2.4, Math.sin(u * TWO_PI * 1.5) * 0.35)
  }
  return [points]
}

function polylineLength(shape: number[][]): number {
  let total = 0
  for (const line of shape) {
    for (let i = 2; i + 1 < line.length; i += 2) {
      total += Math.hypot(
        (line[i] ?? 0) - (line[i - 2] ?? 0),
        (line[i + 1] ?? 0) - (line[i - 1] ?? 0),
      )
    }
  }
  return total
}

function startBreath(): void {
  const makers = [heartShape, smileShape, starShape, waveShape]
  const maker = makers[Math.floor(random() * makers.length)] ?? heartShape
  const shape = maker()
  breath = {
    x: width * (0.25 + random() * 0.5),
    y: sillY - height * (0.18 + random() * 0.2),
    size: Math.min(width, height) * (0.07 + random() * 0.03),
    age: 0,
    shape,
    shapeLength: polylineLength(shape),
    traced: 0,
  }
}

function traceBreath(from: number, to: number): void {
  if (!breath) return
  let walked = 0
  const s = breath.size
  for (const line of breath.shape) {
    for (let i = 2; i + 1 < line.length; i += 2) {
      const ax = line[i - 2] ?? 0
      const ay = line[i - 1] ?? 0
      const bx = line[i] ?? 0
      const by = line[i + 1] ?? 0
      const seg = Math.hypot(bx - ax, by - ay)
      const a = walked
      const b = walked + seg
      walked = b
      if (b <= from || a >= to || seg <= 0) continue
      const t0 = Math.max(0, (from - a) / seg)
      const t1 = Math.min(1, (to - a) / seg)
      clearFogLine(
        breath.x + (ax + (bx - ax) * t0) * s,
        breath.y + (ay + (by - ay) * t0) * s,
        breath.x + (ax + (bx - ax) * t1) * s,
        breath.y + (ay + (by - ay) * t1) * s,
        7 * scale,
      )
    }
  }
}

function stepBreath(dt: number, seconds: number): void {
  if (!breath) {
    if (seconds >= nextBreathAt) startBreath()
    return
  }
  breath.age += dt
  if (breath.age < BREATH_FOG_SECONDS) {
    addFogPatch(breath.x, breath.y, breath.size * 2.1, dt * 1.6)
  } else {
    const progress = Math.min(
      1,
      (breath.age - BREATH_FOG_SECONDS - 0.3) / BREATH_TRACE_SECONDS,
    )
    const target = Math.max(0, progress) * breath.shapeLength
    if (target > breath.traced) {
      traceBreath(breath.traced, target)
      breath.traced = target
    }
  }
  if (breath.age > BREATH_LIFE_SECONDS) {
    breath = null
    nextBreathAt = seconds + 35 + random() * 30
  }
}

// ---------- input ----------

function handlePointerMove(event: PointerEvent): void {
  if (reducedMotion) return
  const point = canvasPoint(event)
  if (!point) {
    pointerX = -1
    pointerY = -1
    lastPointerX = -1
    return
  }
  pointerX = point.x
  pointerY = point.y
}

function handlePointerDown(event: PointerEvent): void {
  if (reducedMotion) return
  const point = canvasPoint(event)
  if (!point) return
  const now = performance.now()
  if (now - lastTapTs < TAP_COOLDOWN_MS) return
  lastTapTs = now
  taps.push({ x: point.x, y: point.y, age: 0 })
  const reach = 200 * scale
  for (const d of drops) {
    const dist = Math.hypot(d.x - point.x, d.y - point.y)
    if (dist > reach || d.r < 1.8 * scale) continue
    d.sliding = true
    d.vy = Math.max(d.vy, (40 + (1 - dist / reach) * 90) * scale)
  }
}

function applyFingertip(): void {
  if (pointerX < 0) return
  const radius = 16 * scale
  if (lastPointerX >= 0) {
    const moved = Math.hypot(pointerX - lastPointerX, pointerY - lastPointerY)
    if (moved > 0.5) {
      clearFogLine(lastPointerX, lastPointerY, pointerX, pointerY, radius * 2)
      for (const d of drops) {
        if (Math.hypot(d.x - pointerX, d.y - pointerY) < radius + d.r) {
          d.r = 0
        }
      }
    }
  }
  lastPointerX = pointerX
  lastPointerY = pointerY
}

// ---------- drawing ----------

function drawSill(): void {
  if (!context) return
  const wood = context.createLinearGradient(0, sillY, 0, height)
  wood.addColorStop(0, '#4a2f1d')
  wood.addColorStop(0.12, '#2e1c11')
  wood.addColorStop(1, '#170d07')
  context.fillStyle = wood
  context.fillRect(0, sillY, width, height - sillY)
  context.fillStyle = 'rgba(255, 200, 140, 0.18)'
  context.fillRect(0, sillY, width, Math.max(1, 2 * scale))
  // A mug silhouette on the sill.
  const mx = width * 0.82
  const size = Math.min(58 * scale, (height - sillY) * 1.4)
  context.fillStyle = '#0f0906'
  context.beginPath()
  context.moveTo(mx - size * 0.5, sillY + 2)
  context.lineTo(mx - size * 0.45, sillY - size)
  context.lineTo(mx + size * 0.45, sillY - size)
  context.lineTo(mx + size * 0.5, sillY + 2)
  context.closePath()
  context.fill()
  context.strokeStyle = '#0f0906'
  context.lineWidth = Math.max(2, size * 0.12)
  context.beginPath()
  context.arc(mx + size * 0.55, sillY - size * 0.5, size * 0.24, -1.2, 1.2)
  context.stroke()
}

function drawFog(seconds: number): void {
  if (!context || !fogMask || !fogView) return
  const v = fogView.getContext('2d')
  if (!v) return
  v.globalCompositeOperation = 'source-over'
  v.clearRect(0, 0, fogView.width, fogView.height)
  const tint = v.createLinearGradient(0, 0, 0, fogView.height)
  const shimmer = 0.02 * Math.sin(seconds * 0.4)
  tint.addColorStop(0, `rgba(165, 175, 198, ${0.3 + shimmer})`)
  tint.addColorStop(0.7, `rgba(185, 190, 208, ${0.4 + shimmer})`)
  tint.addColorStop(1, 'rgba(200, 196, 204, 0.52)')
  v.fillStyle = tint
  v.fillRect(0, 0, fogView.width, fogView.height)
  v.globalCompositeOperation = 'destination-in'
  v.drawImage(fogMask, 0, 0)
  context.drawImage(fogView, 0, 0, width, height)
}

function drawDrops(): void {
  if (!context || !dropSprite) return
  context.fillStyle = 'rgba(225, 232, 245, 0.4)'
  for (const d of drops) {
    if (d.r < 1.3) {
      context.fillRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2)
      continue
    }
    const stretch = d.sliding ? 1 + Math.min(0.5, d.vy / (260 * scale)) : 1
    const w = d.r * 2
    const h = d.r * 2 * stretch
    context.drawImage(dropSprite, d.x - d.r, d.y - h + d.r, w, h)
  }
}

function drawTaps(dt: number): void {
  if (!context) return
  let write = 0
  for (const tap of taps) {
    tap.age += dt
    if (tap.age > 0.8) continue
    const k = tap.age / 0.8
    context.strokeStyle = `rgba(220, 230, 250, ${0.35 * (1 - k)})`
    context.lineWidth = 1.5
    context.beginPath()
    context.arc(tap.x, tap.y, (10 + k * 120) * scale, 0, TWO_PI)
    context.stroke()
    taps[write] = tap
    write += 1
  }
  taps.length = write
}

function drawScene(seconds: number, dt: number): void {
  if (!context) return
  if (backgroundCanvas) context.drawImage(backgroundCanvas, 0, 0, width, height)
  else {
    context.fillStyle = '#0b1020'
    context.fillRect(0, 0, width, height)
  }
  drawStreetLife(seconds)
  drawFog(seconds)
  drawDrops()
  drawTaps(dt)
  drawSill()
}

function simulate(dt: number): void {
  clock += dt
  stepCars(dt, clock)
  stepBreath(dt, clock)
  stepDrops(dt, clock)
  applyFingertip()
  refogTimer += dt
  if (refogTimer >= REFOG_INTERVAL) {
    refog(1 - Math.exp(-REFOG_RATE * refogTimer))
    refogTimer = 0
  }
}

function warmUp(seconds: number): void {
  const step = 1 / 20
  for (let t = 0; t < seconds; t += step) simulate(step)
}

function resetScene(): void {
  seedState = 20261130
  drops.length = 0
  cars.length = 0
  taps.length = 0
  breath = null
  clock = 0
  refogTimer = 0
  nextCarAt = 0
  nextBreathAt = 18
  resetFog()
  warmUp(reducedMotion ? 30 : 8)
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
  sillY = height * 0.9
  roadY = height * 0.68
  maxDrops = Math.round(Math.max(300, Math.min(1100, (width * height) / 1000)))
  buildBackground()
  resetScene()
}

function renderFrame(timestamp: number): void {
  if (!context) return
  const dt = lastFrameTs ? Math.min(0.05, (timestamp - lastFrameTs) / 1000) : 0
  lastFrameTs = timestamp
  simulate(dt)
  drawScene(clock, dt)
  animationFrameId = window.requestAnimationFrame(renderFrame)
}

function handleMotionChange(event: MediaQueryListEvent): void {
  reducedMotion = event.matches
  pointerX = -1
  pointerY = -1
  lastPointerX = -1
  if (reducedMotion) {
    if (animationFrameId !== null) window.cancelAnimationFrame(animationFrameId)
    animationFrameId = null
    resetScene()
    drawScene(clock, 0)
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
  buildDropSprite()

  resizeObserver = new ResizeObserver(() => {
    resizeCanvas()
    if (reducedMotion) drawScene(clock, 0)
  })
  resizeObserver.observe(canvas)
  window.addEventListener('pointermove', handlePointerMove, { passive: true })
  window.addEventListener('pointerdown', handlePointerDown, { passive: true })
  resizeCanvas()
  if (reducedMotion) drawScene(clock, 0)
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
  fogMask = null
  fogView = null
  dropSprite = null
  drops.length = 0
  cars.length = 0
  taps.length = 0
  breath = null
})
</script>

<style scoped>
.cafe-window-rain {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
