<template>
  <canvas ref="canvasRef" class="geyser-basin-eruption" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A geyser basin on a late autumn afternoon, seen from the boardwalk. A sinter
// cone stands among hot-spring pools ringed with blue water and yellow, orange
// and brown microbial mats. The geyser keeps its own cycle: in the quiet phase
// the vent slowly refills, then preplay surges slop water over the rim and down
// the runoff channels, then the column launches -- every droplet is a ballistic
// particle that rises, slows, drifts downwind and falls back as a spray curtain
// -- and finally a roaring steam phase blows itself out. As at Old Faithful, the
// ranger's sign predicts the next interval from the length of the last
// eruption (long eruptions buy long rests), and the geyser roughly keeps to it.
// The surprise: the low sun is behind the viewer, so each falling droplet glows
// the colour its own angle from the antisolar point dictates -- a primary bow at
// ~42 deg and a faint reversed secondary at ~51 deg assemble themselves only
// where spray actually hangs in the air, brighter inside the primary, dark in
// Alexander's band. A connected pool sinks while the geyser erupts and slowly
// refills, and now and then a bison ambles across, pauses to graze in the warm
// steam and breathes little clouds of its own. The pointer is a breeze: the
// plume leans away from it and steam parts around it. A click on a pool bursts a
// gas bubble; a click on the cone stirs the geyser into an early surge.

type GeyserPhase = 'quiet' | 'preplay' | 'erupt' | 'steam'

interface Droplet {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  depth: number
  floor: number
}

interface Puff {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  grow: number
  age: number
  life: number
  alpha: number
}

interface Ripple {
  x: number
  y: number
  age: number
  life: number
  reach: number
  flat: number
}

interface Pool {
  x: number
  y: number
  rx: number
  ry: number
  level: number
  linked: boolean
  nextBubble: number
  water: HTMLCanvasElement | null
}

interface Bison {
  x: number
  y: number
  dir: number
  speed: number
  size: number
  state: 'walk' | 'graze'
  timer: number
  gait: number
  breath: number
  grazeX: number
  grazed: boolean
}

interface Point {
  x: number
  y: number
}

const TWO_PI = Math.PI * 2
const MAX_DROPLETS = 1100
const MAX_PUFFS = 170
const POINTER_MEMORY_MS = 2400
const CLICK_COOLDOWN_MS = 700
// Band edges in degrees from the antisolar point, slightly widened from the
// textbook 40.5-42.3 / 50.4-53.5 so the blurred band stays legible on screen.
const PRIMARY_INNER = 39.8
const PRIMARY_SPAN = 3
const SECONDARY_INNER = 49.8
const SECONDARY_SPAN = 4
const SPECTRUM_STEPS = 64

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
let seedState = 1

let horizonY = 1
let groundY = 1
let gx = 1
let ventY = 1
let coneH = 1
let coneHalf = 1
let eruptH = 1
let gravity = 1
let v0 = 1
let degPx = 1
let bisonLineY = 1
let deckY = 1

let phase: GeyserPhase = 'quiet'
let phaseT = 0
let phaseLen = 1
let lastDuration = 11
let predictedAt = 0
let quietEnd = 0
let nextSurgeAt = 0
let jet = 0
let ventLevel = 0.6
let runoff = 0
let emitCarry = 0
let puffCarry = 0
let wind = 0
let nextBisonAt = 0

let pointerX = -1
let pointerY = -1
let lastPointerMoveTs = 0
let lastClickTs = 0

let backgroundCanvas: HTMLCanvasElement | null = null
let foregroundCanvas: HTMLCanvasElement | null = null
let puffSprite: HTMLCanvasElement | null = null
let bowCanvas: HTMLCanvasElement | null = null
let bowContext: CanvasRenderingContext2D | null = null
let bowImage: ImageData | null = null
let bowDensity: Float32Array | null = null
let bowCell = 8
let bowW = 1
let bowH = 1

const droplets: Droplet[] = []
const puffs: Puff[] = []
const ripples: Ripple[] = []
const pools: Pool[] = []
const channels: Point[][] = []
const herd: Bison[] = []
const spectrum = new Uint8ClampedArray(SPECTRUM_STEPS * 4)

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

function formatSeconds(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

// ---------- optics ----------

// Visible spectrum from violet (t = 0) to red (t = 1), with a soft band edge
// folded into the alpha channel so each bow fades in and out at its rims.
function buildSpectrum(): void {
  for (let i = 0; i < SPECTRUM_STEPS; i += 1) {
    const t = i / (SPECTRUM_STEPS - 1)
    const hue = (1 - t) * 275
    const c = 1
    const hp = hue / 60
    const x = c * (1 - Math.abs((hp % 2) - 1))
    let r = 0
    let g = 0
    let b = 0
    if (hp < 1) [r, g, b] = [c, x, 0]
    else if (hp < 2) [r, g, b] = [x, c, 0]
    else if (hp < 3) [r, g, b] = [0, c, x]
    else if (hp < 4) [r, g, b] = [0, x, c]
    else [r, g, b] = [x, 0, c]
    const lift = 0.28
    spectrum[i * 4] = Math.round((r * (1 - lift) + lift) * 255)
    spectrum[i * 4 + 1] = Math.round((g * (1 - lift) + lift) * 255)
    spectrum[i * 4 + 2] = Math.round((b * (1 - lift) + lift) * 255)
    spectrum[i * 4 + 3] = Math.round(Math.pow(Math.sin(Math.PI * t), 0.6) * 255)
  }
}

// The low sun hangs behind the viewer's right shoulder; its elevation drifts
// slowly, sliding the antisolar point (and both bows) up and down.
function sunElevation(seconds: number): number {
  return 10 + 2.5 * Math.sin((seconds * TWO_PI) / 240)
}

function antisolarPoint(seconds: number): Point {
  return {
    x: gx - 42 * degPx * 0.18,
    y: horizonY + sunElevation(seconds) * degPx,
  }
}

function surfaceAt(x: number): number {
  const d = Math.abs(x - gx) / coneHalf
  if (d < 1) return ventY + coneH * Math.pow(d, 1.3)
  return groundY
}

// ---------- static layers ----------

function buildPuffSprite(): void {
  const size = 96
  puffSprite = makeCanvas(size, size)
  const ps = puffSprite.getContext('2d')
  if (!ps) return
  const g = ps.createRadialGradient(
    size * 0.6,
    size * 0.4,
    0,
    size / 2,
    size / 2,
    size / 2,
  )
  g.addColorStop(0, 'rgba(255, 249, 238, 1)')
  g.addColorStop(0.42, 'rgba(238, 238, 236, 0.78)')
  g.addColorStop(0.78, 'rgba(192, 200, 214, 0.32)')
  g.addColorStop(1, 'rgba(180, 190, 205, 0)')
  ps.fillStyle = g
  ps.fillRect(0, 0, size, size)
}

function buildPoolWater(pool: Pool): void {
  const wrx = pool.rx * 0.8
  const wry = pool.ry * 0.8
  pool.water = makeCanvas(wrx * 2, wry * 2)
  const pw = pool.water.getContext('2d')
  if (!pw) return
  pw.save()
  pw.scale(1, wry / wrx)
  const g = pw.createRadialGradient(wrx, wrx, 0, wrx, wrx, wrx)
  g.addColorStop(0, '#0a3f78')
  g.addColorStop(0.35, '#1872ad')
  g.addColorStop(0.7, '#43b2c8')
  g.addColorStop(0.9, '#86d3b9')
  g.addColorStop(1, 'rgba(160, 214, 160, 0.6)')
  pw.fillStyle = g
  pw.beginPath()
  pw.arc(wrx, wrx, wrx, 0, TWO_PI)
  pw.fill()
  pw.restore()
}

function makePool(
  x: number,
  y: number,
  rx: number,
  ry: number,
  linked: boolean,
): Pool {
  const pool: Pool = {
    x,
    y,
    rx,
    ry,
    level: 1,
    linked,
    nextBubble: 1 + hash(x) * 3,
    water: null,
  }
  buildPoolWater(pool)
  return pool
}

function buildChannels(): void {
  channels.length = 0
  const saved = seedState
  seedState = 7321
  const starts = [-1, -0.35, 0.4, 1]
  for (const s of starts) {
    const pts: Point[] = []
    let x = gx + s * 9 * scale
    let y = ventY + 2 * scale
    const dir = s < 0 ? -1 : 1
    const endY = groundY + (14 + random() * 34) * scale
    pts.push({ x, y })
    let guard = 0
    while (y < endY && guard < 200) {
      guard += 1
      y += 4 * scale
      x +=
        dir * (1.2 + random() * 2.6) * scale * (y < groundY ? 1.4 : 0.6) +
        Math.sin(y * 0.09 + s * 3) * 1.4 * scale
      pts.push({ x, y })
    }
    channels.push(pts)
  }
  seedState = saved
}

function strokePath(target: CanvasRenderingContext2D, pts: Point[]): void {
  target.beginPath()
  pts.forEach((p, i) => {
    if (i === 0) target.moveTo(p.x, p.y)
    else target.lineTo(p.x, p.y)
  })
  target.stroke()
}

function buildBackground(): void {
  backgroundCanvas = makeCanvas(width, height)
  const bg = backgroundCanvas.getContext('2d')
  if (!bg) return
  const saved = seedState
  seedState = 5099

  // Late-afternoon sky, warm toward the horizon.
  const sky = bg.createLinearGradient(0, 0, 0, horizonY)
  sky.addColorStop(0, '#5476a8')
  sky.addColorStop(0.55, '#9db6d2')
  sky.addColorStop(1, '#f1d6a8')
  bg.fillStyle = sky
  bg.fillRect(0, 0, width, horizonY + 2)

  // Thin cirrus.
  bg.strokeStyle = 'rgba(255, 246, 232, 0.28)'
  bg.lineCap = 'round'
  for (let i = 0; i < 9; i += 1) {
    const cx = random() * width
    const cy = horizonY * (0.12 + random() * 0.45)
    const len = (80 + random() * 180) * scale
    bg.lineWidth = (1.5 + random() * 3) * scale
    bg.beginPath()
    bg.moveTo(cx - len / 2, cy)
    bg.quadraticCurveTo(cx, cy - 8 * scale, cx + len / 2, cy + 3 * scale)
    bg.stroke()
  }

  // Distant ridge.
  bg.fillStyle = '#7d8ea8'
  bg.beginPath()
  bg.moveTo(0, horizonY)
  for (let x = 0; x <= width + 16; x += 16) {
    const y =
      horizonY -
      height * 0.05 -
      Math.sin(x * 0.004 + 1.2) * height * 0.025 -
      Math.sin(x * 0.013) * height * 0.008
    bg.lineTo(x, y)
  }
  bg.lineTo(width, horizonY)
  bg.closePath()
  bg.fill()

  // Basin floor: pale sinter, warmer toward the viewer.
  const floor = bg.createLinearGradient(0, horizonY, 0, height)
  floor.addColorStop(0, '#b9b4a6')
  floor.addColorStop(0.35, '#d3ccbb')
  floor.addColorStop(1, '#c0b39c')
  bg.fillStyle = floor
  bg.fillRect(0, horizonY, width, height - horizonY)

  // Lodgepole tree line with a few bleached snags out on the flats.
  bg.fillStyle = '#2f4038'
  for (let x = -6; x < width + 6; x += (3 + random() * 6) * scale) {
    const th = (12 + random() * 24) * scale * (0.7 + 0.6 * hash(x * 0.01))
    const base = horizonY + 3 * scale
    bg.beginPath()
    bg.moveTo(x - th * 0.13, base)
    bg.lineTo(x, base - th)
    bg.lineTo(x + th * 0.13, base)
    bg.closePath()
    bg.fill()
  }
  bg.strokeStyle = 'rgba(228, 220, 204, 0.7)'
  bg.lineWidth = Math.max(1, 1.4 * scale)
  for (let i = 0; i < 7; i += 1) {
    const x = random() * width
    if (Math.abs(x - gx) < coneHalf * 1.5) continue
    const base = horizonY + (8 + random() * 22) * scale
    const th = (14 + random() * 22) * scale
    bg.beginPath()
    bg.moveTo(x, base)
    bg.lineTo(x + (random() - 0.5) * 3 * scale, base - th)
    bg.stroke()
  }

  // Low sun raking across the crust: thin bright and shadowed striations,
  // packed closer toward the horizon.
  for (let i = 0; i < 70; i += 1) {
    const depth = Math.pow(random(), 1.7)
    const y = horizonY + 4 * scale + depth * (height - horizonY)
    const len = (30 + random() * 160) * scale * (0.4 + depth)
    const x = random() * width
    bg.fillStyle =
      random() < 0.5 ? 'rgba(255, 240, 212, 0.16)' : 'rgba(110, 94, 74, 0.09)'
    bg.beginPath()
    bg.ellipse(x, y, len, (0.8 + depth * 2.5) * scale, 0, 0, TWO_PI)
    bg.fill()
  }

  // Mineral stains and microbial mats across the flats.
  for (let i = 0; i < 26; i += 1) {
    const x = random() * width
    const y =
      horizonY + (groundY - horizonY) * 0.3 + random() * (height - horizonY)
    const r = (20 + random() * 70) * scale
    const hue = random()
    bg.fillStyle =
      hue < 0.45
        ? 'rgba(212, 130, 60, 0.13)'
        : hue < 0.75
          ? 'rgba(150, 110, 80, 0.12)'
          : 'rgba(235, 232, 220, 0.3)'
    bg.beginPath()
    bg.ellipse(x, y, r, r * 0.22, 0, 0, TWO_PI)
    bg.fill()
  }

  // Hot-spring pool rims: brown, orange, yellow and green mats around a
  // dark crater the water fills.
  const rings = ['#8a5a34', '#c9733a', '#e39a45', '#e9c95a', '#a9cf72']
  for (const pool of pools) {
    rings.forEach((color, i) => {
      const k = 1.35 - i * 0.1
      bg.fillStyle = color
      bg.beginPath()
      bg.ellipse(pool.x, pool.y, pool.rx * k, pool.ry * k, 0, 0, TWO_PI)
      bg.fill()
    })
    bg.fillStyle = '#2a4148'
    bg.beginPath()
    bg.ellipse(pool.x, pool.y, pool.rx * 0.82, pool.ry * 0.82, 0, 0, TWO_PI)
    bg.fill()
  }

  // Runoff channels, darkened by years of water, fringed with orange mats.
  bg.lineCap = 'round'
  bg.lineJoin = 'round'
  for (const ch of channels) {
    bg.strokeStyle = 'rgba(205, 120, 50, 0.2)'
    bg.lineWidth = 10 * scale
    strokePath(bg, ch.slice(Math.floor(ch.length * 0.25)))
    bg.strokeStyle = 'rgba(110, 96, 82, 0.22)'
    bg.lineWidth = 3 * scale
    strokePath(bg, ch)
  }

  // Sinter cone, lit from the right.
  const left = gx - coneHalf * 1.25
  const right = gx + coneHalf * 1.25
  bg.beginPath()
  bg.moveTo(left, groundY + 6 * scale)
  for (let x = left; x <= right; x += 4) {
    bg.lineTo(
      x,
      Math.min(surfaceAt(x), groundY) +
        (Math.abs(x - gx) > coneHalf ? 4 * scale : 0),
    )
  }
  bg.lineTo(right, groundY + 6 * scale)
  bg.closePath()
  const cone = bg.createLinearGradient(left, 0, right, 0)
  cone.addColorStop(0, '#a59a86')
  cone.addColorStop(0.55, '#e4dccb')
  cone.addColorStop(1, '#f2ead9')
  bg.fillStyle = cone
  bg.fill()
  // Scalloped terrace ledges.
  bg.strokeStyle = 'rgba(120, 104, 84, 0.35)'
  bg.lineWidth = Math.max(1, scale)
  for (let row = 1; row <= 5; row += 1) {
    const t = row / 6
    const span = coneHalf * Math.pow(t, 1 / 1.3)
    const y = ventY + coneH * t
    const step = 9 * scale
    for (let x = gx - span; x < gx + span - step; x += step) {
      bg.beginPath()
      bg.arc(x + step / 2, y - 1, step / 2, 0.15 * Math.PI, 0.85 * Math.PI)
      bg.stroke()
    }
  }
  bg.fillStyle = 'rgba(214, 128, 58, 0.16)'
  bg.beginPath()
  bg.ellipse(gx, groundY + 4 * scale, coneHalf * 1.4, 9 * scale, 0, 0, TWO_PI)
  bg.fill()
  // The vent throat.
  bg.fillStyle = '#3b3633'
  bg.beginPath()
  bg.ellipse(gx, ventY, 14 * scale, 4 * scale, 0, 0, TWO_PI)
  bg.fill()

  seedState = saved
}

function buildForeground(): void {
  foregroundCanvas = makeCanvas(width, height)
  const fg = foregroundCanvas.getContext('2d')
  if (!fg) return
  const deckH = Math.max(14, height * 0.045)
  // Posts below the deck.
  fg.fillStyle = '#3a281b'
  for (let x = 30 * scale; x < width; x += 90 * scale) {
    fg.fillRect(x, deckY + deckH, 6 * scale, height - deckY - deckH)
  }
  // Deck planks.
  const deck = fg.createLinearGradient(0, deckY, 0, deckY + deckH)
  deck.addColorStop(0, '#8a6544')
  deck.addColorStop(1, '#5d412b')
  fg.fillStyle = deck
  fg.fillRect(0, deckY, width, deckH)
  fg.strokeStyle = 'rgba(40, 26, 16, 0.45)'
  fg.lineWidth = 1
  for (let x = 0; x < width; x += 12 * scale) {
    fg.beginPath()
    fg.moveTo(x, deckY)
    fg.lineTo(x - 3 * scale, deckY + deckH)
    fg.stroke()
  }
  fg.fillStyle = 'rgba(255, 226, 170, 0.35)'
  fg.fillRect(0, deckY, width, Math.max(1, 1.5 * scale))
  // Ground below and in front of the boardwalk.
  fg.fillStyle = 'rgba(70, 56, 42, 0.55)'
  fg.fillRect(0, deckY + deckH, width, height - deckY - deckH)

  // Ranger prediction sign.
  const sign = signBox()
  fg.fillStyle = '#3a281b'
  fg.fillRect(
    sign.x + sign.w * 0.46,
    sign.y + sign.h,
    sign.w * 0.08,
    deckY - sign.y - sign.h + 2,
  )
  fg.fillStyle = '#5a3b24'
  fg.fillRect(sign.x, sign.y, sign.w, sign.h)
  fg.strokeStyle = '#d9c39a'
  fg.lineWidth = Math.max(1, 1.2 * scale)
  fg.strokeRect(sign.x + 2, sign.y + 2, sign.w - 4, sign.h - 4)
}

function signFont(): number {
  return Math.max(9, 11 * scale)
}

function signBox(): { x: number; y: number; w: number; h: number } {
  const fs = signFont()
  const w = fs * 10.5
  const h = fs * 4.2
  const x = Math.min(width - w - 12, width * 0.78)
  return { x, y: deckY - h - fs * 2.2, w, h }
}

// ---------- the geyser ----------

function spawnPuff(
  x: number,
  y: number,
  vx: number,
  vy: number,
  r: number,
  life: number,
  alpha: number,
): void {
  if (puffs.length >= MAX_PUFFS) return
  puffs.push({
    x,
    y,
    vx,
    vy,
    r,
    grow: r * (0.35 + random() * 0.3),
    age: 0,
    life,
    alpha,
  })
}

function emitDroplet(speed: number, spread: number): void {
  if (droplets.length >= MAX_DROPLETS) return
  const angle = -Math.PI / 2 + (random() - 0.5) * spread
  droplets.push({
    x: gx + (random() - 0.5) * 9 * scale,
    y: ventY - 2 * scale,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    size: (1.2 + random() * 1.6) * Math.max(0.8, scale),
    depth: random() * height * 0.05,
    floor: -1,
  })
}

function surge(strength: number): void {
  const n = Math.round(25 + 55 * strength)
  for (let i = 0; i < n; i += 1) {
    emitDroplet(v0 * (0.14 + 0.3 * strength) * (0.55 + 0.45 * random()), 1)
  }
  for (let i = 0; i < 3; i += 1) {
    spawnPuff(
      gx + (random() - 0.5) * 20 * scale,
      ventY - 10 * scale,
      0,
      -(30 + 60 * strength) * scale,
      (14 + random() * 12) * scale,
      4 + random() * 2,
      0.45,
    )
  }
  runoff = Math.min(1, runoff + 0.18 * strength)
  ripples.push({
    x: gx,
    y: ventY,
    age: 0,
    life: 1.2,
    reach: 22 * scale,
    flat: 0.3,
  })
}

function enterPhase(next: GeyserPhase): void {
  phase = next
  phaseT = 0
  if (next === 'preplay') {
    phaseLen = 4.5 + random() * 3.5
    nextSurgeAt = clock + 0.3
  } else if (next === 'erupt') {
    const long = random() < 0.68
    phaseLen = long ? 10 + random() * 4 : 4.5 + random() * 2
    lastDuration = phaseLen
    for (let i = 0; i < 6; i += 1) {
      spawnPuff(
        gx + (random() - 0.5) * 30 * scale,
        ventY - random() * 40 * scale,
        (random() - 0.5) * 20 * scale,
        -v0 * (0.2 + random() * 0.2),
        (22 + random() * 16) * scale,
        6 + random() * 3,
        0.55,
      )
    }
  } else if (next === 'steam') {
    phaseLen = 5 + random() * 3
  } else {
    // Long eruptions empty the plumbing more deeply, so the rest is longer.
    const interval = 12 + 1.9 * lastDuration
    predictedAt = clock + interval
    quietEnd = predictedAt + (random() - 0.5) * 7
    phaseLen = quietEnd - clock
  }
}

function stepGeyser(dt: number): void {
  phaseT += dt
  if (phase === 'quiet') {
    jet = 0
    ventLevel = Math.min(0.75, ventLevel + dt * 0.03)
    if (random() < dt * 0.9) {
      spawnPuff(
        gx + (random() - 0.5) * 16 * scale,
        ventY - 4 * scale,
        0,
        -14 * scale,
        (8 + random() * 8) * scale,
        4 + random() * 2,
        0.22,
      )
    }
    if (clock >= quietEnd) enterPhase('preplay')
  } else if (phase === 'preplay') {
    jet = 0
    ventLevel = Math.min(1, ventLevel + dt * 0.2)
    if (clock >= nextSurgeAt) {
      surge(0.25 + 0.4 * (phaseT / phaseLen))
      nextSurgeAt = clock + 0.6 + random() * 1.1
    }
    if (phaseT >= phaseLen) enterPhase('erupt')
  } else if (phase === 'erupt') {
    const p = phaseT / phaseLen
    const rise = Math.min(1, phaseT / 1.1)
    const decline = p > 0.62 ? 1 - ((p - 0.62) / 0.38) * 0.65 : 1
    const flicker =
      0.88 + 0.12 * Math.sin(clock * 13.7) * Math.sin(clock * 5.3 + 1)
    jet = rise * decline * flicker
    ventLevel = 1
    emitCarry += dt * 300 * jet
    const core = Math.sqrt(jet)
    while (emitCarry >= 1) {
      emitCarry -= 1
      // Most water rides the core; a share is torn off as a slower, wider
      // curtain that hangs in the air longer -- that is where the bow forms.
      if (random() < 0.4) {
        emitDroplet(v0 * core * (0.5 + random() * 0.25), 0.42)
      } else {
        emitDroplet(v0 * core * (0.84 + random() * 0.2), 0.18)
      }
    }
    puffCarry += dt * 11 * jet
    while (puffCarry >= 1) {
      puffCarry -= 1
      const h = (0.3 + 0.7 * random()) * eruptH * 0.85 * core
      spawnPuff(
        gx + (random() - 0.5) * 30 * scale,
        ventY - h,
        0,
        -(v0 * 0.1 + random() * 30 * scale),
        (14 + random() * 16) * scale * (1 + h / eruptH),
        6 + random() * 4,
        0.26,
      )
    }
    runoff = Math.min(1, runoff + dt * 0.25)
    for (const pool of pools) {
      if (pool.linked) pool.level = Math.max(0.55, pool.level - dt * 0.03)
    }
    if (phaseT >= phaseLen) enterPhase('steam')
  } else {
    const fade = 1 - phaseT / phaseLen
    jet = 0.16 * fade
    emitCarry += dt * 40 * fade
    while (emitCarry >= 1) {
      emitCarry -= 1
      emitDroplet(v0 * 0.42 * (0.7 + random() * 0.3), 0.3)
    }
    puffCarry += dt * 12 * fade
    while (puffCarry >= 1) {
      puffCarry -= 1
      spawnPuff(
        gx + (random() - 0.5) * 12 * scale,
        ventY - 6 * scale,
        (random() - 0.5) * 10 * scale,
        -v0 * (0.35 + 0.25 * fade),
        (14 + random() * 10) * scale,
        6 + random() * 3,
        0.5 * fade + 0.1,
      )
    }
    ventLevel = Math.max(0, ventLevel - dt * 0.4)
    if (phaseT >= phaseLen) enterPhase('quiet')
  }
  runoff = Math.max(0, runoff - dt * 0.05)
  if (phase !== 'erupt') {
    for (const pool of pools) {
      if (pool.linked) pool.level = Math.min(1, pool.level + dt * 0.006)
    }
  }
}

function windAt(y: number, windPx: number): number {
  const lift = clamp((groundY - y) / eruptH, 0, 1.3)
  return windPx * (0.35 + 1.2 * lift)
}

function stepWind(dt: number): void {
  let target =
    (Math.sin(clock * 0.05) * 0.5 + Math.sin(clock * 0.013 + 1.3) * 0.4) * 0.6
  if (pointerActive()) {
    // A breeze from the pointer: the plume leans away from it.
    target -= clamp((pointerX - gx) / (width * 0.4), -1, 1) * 1.1
  }
  wind += (target - wind) * Math.min(1, dt * 0.6)
}

function stepDroplets(dt: number): void {
  const windPx = wind * 38 * scale
  const drag = Math.min(1, dt * 0.35)
  let write = 0
  for (const d of droplets) {
    d.vy += gravity * dt
    d.vx += (windAt(d.y, windPx) * 0.8 - d.vx) * drag
    d.x += d.vx * dt
    d.y += d.vy * dt
    if (d.vy > 0) {
      const floor =
        d.floor >= 0
          ? d.floor
          : surfaceAt(d.x) +
            (Math.abs(d.x - gx) > coneHalf * 0.7 ? d.depth : d.depth * 0.2)
      if (d.y >= floor) {
        if (d.floor < 0) runoff = Math.min(1, runoff + 0.0005)
        continue
      }
    }
    if (d.x < -60 || d.x > width + 60) continue
    droplets[write] = d
    write += 1
  }
  droplets.length = write
}

function stepPuffs(dt: number): void {
  const windPx = wind * 38 * scale
  const lit = pointerActive()
  const reachBase = 110 * scale
  let write = 0
  for (const p of puffs) {
    p.age += dt
    if (p.age >= p.life) continue
    p.vx += (windAt(p.y, windPx) - p.vx) * Math.min(1, dt * 0.5)
    p.vy = p.vy * (1 - Math.min(1, dt * 0.45)) - 7 * scale * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.r += p.grow * dt
    if (lit) {
      const dx = p.x - pointerX
      const dy = p.y - pointerY
      const dist = Math.hypot(dx, dy) || 1
      const reach = reachBase + p.r
      if (dist < reach) {
        const push = (1 - dist / reach) * 70 * scale * dt
        p.x += (dx / dist) * push
        p.y += (dy / dist) * push * 0.6
      }
    }
    if (p.y + p.r < -40) continue
    puffs[write] = p
    write += 1
  }
  puffs.length = write
}

function stepPools(dt: number): void {
  for (const pool of pools) {
    if (random() < dt * 1.4 * (pool.rx / (80 * scale))) {
      const a = random() * TWO_PI
      const d = random() * 0.6
      spawnPuff(
        pool.x + Math.cos(a) * pool.rx * d,
        pool.y + Math.sin(a) * pool.ry * d - 4 * scale,
        0,
        -10 * scale,
        (8 + random() * 10) * scale,
        4 + random() * 2.5,
        0.2 + random() * 0.08,
      )
    }
    if (clock >= pool.nextBubble) {
      pool.nextBubble = clock + 1.5 + random() * 4
      const a = random() * TWO_PI
      const d = random() * 0.5 * pool.level
      ripples.push({
        x: pool.x + Math.cos(a) * pool.rx * d,
        y: pool.y + Math.sin(a) * pool.ry * d,
        age: 0,
        life: 1.8,
        reach: pool.rx * 0.25,
        flat: pool.ry / pool.rx,
      })
    }
  }
  let write = 0
  for (const r of ripples) {
    r.age += dt
    if (r.age >= r.life) continue
    ripples[write] = r
    write += 1
  }
  ripples.length = write
}

function burstPool(pool: Pool, at: Point): void {
  let dx = (at.x - pool.x) / pool.rx
  let dy = (at.y - pool.y) / pool.ry
  const len = Math.hypot(dx, dy)
  if (len > 0.55) {
    dx = (dx / len) * 0.55
    dy = (dy / len) * 0.55
  }
  const x = pool.x + dx * pool.rx * pool.level
  const y = pool.y + dy * pool.ry * pool.level
  for (let i = 0; i < 3; i += 1) {
    ripples.push({
      x,
      y,
      age: -i * 0.25,
      life: 2.2,
      reach: pool.rx * 0.45,
      flat: pool.ry / pool.rx,
    })
  }
  for (let i = 0; i < 14; i += 1) {
    if (droplets.length >= MAX_DROPLETS) break
    const a = -Math.PI / 2 + (random() - 0.5) * 1.6
    const v = v0 * (0.06 + random() * 0.06)
    droplets.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      size: (0.9 + random()) * scale,
      depth: 0,
      floor: y + 1,
    })
  }
  for (let i = 0; i < 3; i += 1) {
    spawnPuff(
      x + (random() - 0.5) * 14 * scale,
      y - 6 * scale,
      0,
      -(26 + random() * 20) * scale,
      (12 + random() * 10) * scale,
      4 + random() * 2,
      0.4,
    )
  }
}

function stirGeyser(): void {
  if (phase === 'quiet') {
    quietEnd = clock + Math.max(2, (quietEnd - clock) * 0.55)
    surge(0.35)
  } else if (phase === 'preplay') {
    surge(0.6)
  } else {
    for (let i = 0; i < 5; i += 1) {
      spawnPuff(
        gx + (random() - 0.5) * 30 * scale,
        ventY - random() * 30 * scale,
        (random() - 0.5) * 20 * scale,
        -v0 * 0.25,
        (18 + random() * 10) * scale,
        5 + random() * 2,
        0.45,
      )
    }
  }
}

// ---------- bison ----------

function spawnBison(grazing: boolean): void {
  const dir = random() < 0.5 ? 1 : -1
  const size = (0.9 + random() * 0.2) * scale
  herd.push({
    x: grazing ? width * 0.3 : dir > 0 ? -110 * size : width + 110 * size,
    y: bisonLineY,
    dir,
    speed: 15 * scale,
    size,
    state: grazing ? 'graze' : 'walk',
    timer: grazing ? 6 : 0,
    gait: 0,
    breath: 1,
    grazeX: width * (0.25 + random() * 0.5),
    grazed: false,
  })
}

function stepBison(dt: number): void {
  if (!herd.length && clock >= nextBisonAt) spawnBison(false)
  let write = 0
  for (const b of herd) {
    if (b.state === 'walk') {
      b.x += b.dir * b.speed * dt
      b.gait += (dt * b.speed) / (9 * b.size)
      const reached = b.dir > 0 ? b.x >= b.grazeX : b.x <= b.grazeX
      if (!b.grazed && reached) {
        b.state = 'graze'
        b.timer = 5 + random() * 5
      }
    } else {
      b.timer -= dt
      if (b.timer <= 0) {
        b.state = 'walk'
        b.grazed = true
      }
    }
    b.breath -= dt
    if (b.breath <= 0) {
      b.breath = 2.2 + random() * 1.2
      const head = bisonMuzzle(b)
      spawnPuff(
        head.x,
        head.y,
        b.dir * 8 * scale,
        -4 * scale,
        5 * b.size,
        2.2,
        0.25,
      )
    }
    const off = b.dir > 0 ? b.x > width + 120 * b.size : b.x < -120 * b.size
    if (off) {
      nextBisonAt = clock + 70 + random() * 50
      continue
    }
    herd[write] = b
    write += 1
  }
  herd.length = write
}

function bisonMuzzle(b: Bison): Point {
  const low = b.state === 'graze'
  return {
    x: b.x + b.dir * b.size * (low ? 50 : 52),
    y: b.y - b.size * (low ? 6 : 20),
  }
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
  if (
    Math.abs(point.x - gx) < coneHalf * 1.1 &&
    point.y < groundY + 20 * scale &&
    point.y > ventY - eruptH
  ) {
    stirGeyser()
    return
  }
  let best: Pool | null = null
  let bestDist = Infinity
  for (const pool of pools) {
    const d = Math.hypot(
      (point.x - pool.x) / pool.rx,
      (point.y - pool.y) / pool.ry,
    )
    if (d < bestDist) {
      bestDist = d
      best = pool
    }
  }
  if (best) burstPool(best, point)
}

// ---------- drawing ----------

function drawPools(): void {
  if (!context) return
  for (const pool of pools) {
    if (pool.water) {
      const k = 0.55 + 0.45 * pool.level
      const w = pool.rx * 0.8 * k
      const h = pool.ry * 0.8 * k
      context.drawImage(pool.water, pool.x - w, pool.y - h, w * 2, h * 2)
      // Sky glint across the far side of the water.
      context.strokeStyle = 'rgba(240, 246, 255, 0.32)'
      context.lineWidth = Math.max(1, 1.4 * scale)
      context.beginPath()
      context.ellipse(
        pool.x,
        pool.y,
        w * 0.86,
        h * 0.8,
        0,
        Math.PI * 1.15,
        Math.PI * 1.75,
      )
      context.stroke()
    }
  }
  context.lineWidth = Math.max(1, scale)
  for (const r of ripples) {
    if (r.age < 0) continue
    const t = r.age / r.life
    const rx = r.reach * (0.15 + t)
    context.strokeStyle = `rgba(235, 248, 255, ${0.5 * (1 - t)})`
    context.beginPath()
    context.ellipse(r.x, r.y, rx, rx * r.flat, 0, 0, TWO_PI)
    context.stroke()
  }
}

function drawVentAndRunoff(seconds: number): void {
  if (!context) return
  if (ventLevel > 0.02) {
    context.fillStyle = `rgba(120, 190, 220, ${0.35 + 0.5 * ventLevel})`
    context.beginPath()
    context.ellipse(
      gx,
      ventY,
      13 * scale * ventLevel,
      3.5 * scale * ventLevel,
      0,
      0,
      TWO_PI,
    )
    context.fill()
  }
  if (runoff > 0.02) {
    context.save()
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.strokeStyle = `rgba(170, 200, 214, ${0.2 * runoff})`
    context.lineWidth = 3 * scale
    for (const ch of channels) strokePath(context, ch)
    context.strokeStyle = `rgba(240, 248, 255, ${0.42 * runoff})`
    context.lineWidth = 1.1 * scale
    context.setLineDash([6 * scale, 11 * scale])
    context.lineDashOffset = -seconds * 28 * scale
    for (const ch of channels) strokePath(context, ch)
    context.restore()
  }
}

function drawJet(seconds: number): void {
  if (!context || jet < 0.02) return
  const windPx = wind * 38 * scale
  const reach = eruptH * 0.78 * Math.sqrt(jet)
  const topY = ventY - reach
  const lean = windPx * 0.9 * (reach / eruptH)
  const sway = Math.sin(seconds * 7.1) * 3 * scale
  const base = 7 * scale
  const top = 22 * scale * (0.6 + jet * 0.4)
  const g = context.createLinearGradient(0, ventY, 0, topY)
  g.addColorStop(0, `rgba(250, 252, 255, ${0.85 * Math.min(1, jet * 1.4)})`)
  g.addColorStop(0.6, `rgba(236, 242, 250, ${0.5 * jet})`)
  g.addColorStop(1, 'rgba(230, 236, 246, 0)')
  context.fillStyle = g
  context.beginPath()
  context.moveTo(gx - base, ventY)
  context.quadraticCurveTo(
    gx - base * 1.3 + lean * 0.3,
    ventY - reach * 0.5,
    gx - top + lean + sway,
    topY,
  )
  context.lineTo(gx + top + lean + sway, topY)
  context.quadraticCurveTo(
    gx + base * 1.3 + lean * 0.3,
    ventY - reach * 0.5,
    gx + base,
    ventY,
  )
  context.closePath()
  context.fill()
}

function drawDroplets(): void {
  if (!context || !droplets.length) return
  context.fillStyle = 'rgba(236, 244, 255, 0.78)'
  context.beginPath()
  for (const d of droplets) {
    context.rect(d.x, d.y, d.size, d.size * 1.4)
  }
  context.fill()
}

function drawPuffs(): void {
  if (!context || !puffSprite) return
  for (const p of puffs) {
    const t = p.age / p.life
    const envelope = t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88
    const a = p.alpha * envelope
    if (a <= 0.004) continue
    context.globalAlpha = a
    context.drawImage(puffSprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2)
  }
  context.globalAlpha = 1
}

// Each droplet in the air scatters the colour fixed by its angle from the
// antisolar point; accumulate droplets per cell and paint only where spray is.
function drawBow(seconds: number): void {
  if (!context || !bowContext || !bowImage || !bowDensity || !bowCanvas) return
  const dens = bowDensity
  for (let i = 0; i < dens.length; i += 1) dens[i] = (dens[i] ?? 0) * 0.72
  const inv = 1 / bowCell
  let any = false
  for (const d of droplets) {
    if (d.floor >= 0) continue
    const cx = Math.floor(d.x * inv)
    const cy = Math.floor(d.y * inv)
    if (cx < 0 || cy < 0 || cx >= bowW || cy >= bowH) continue
    const idx = cy * bowW + cx
    dens[idx] = (dens[idx] ?? 0) + 1
    any = true
  }
  if (!any && jet <= 0) {
    let left = 0
    for (let i = 0; i < dens.length; i += 1) left += dens[i] ?? 0
    if (left < 1) return
  }
  const anti = antisolarPoint(seconds)
  const data = bowImage.data
  const maxStep = SPECTRUM_STEPS - 1
  for (let cy = 0; cy < bowH; cy += 1) {
    const py = (cy + 0.5) * bowCell - anti.y
    for (let cx = 0; cx < bowW; cx += 1) {
      const idx = cy * bowW + cx
      const o = idx * 4
      const v = dens[idx] ?? 0
      if (v < 0.05 || py > 0) {
        data[o + 3] = 0
        continue
      }
      const px = (cx + 0.5) * bowCell - anti.x
      const deg = Math.sqrt(px * px + py * py) / degPx
      const amount = Math.min(1, v / 3.6)
      let t = -1
      let gain = 0
      if (deg >= PRIMARY_INNER && deg <= PRIMARY_INNER + PRIMARY_SPAN) {
        t = (deg - PRIMARY_INNER) / PRIMARY_SPAN
        gain = 0.72
      } else if (
        deg >= SECONDARY_INNER &&
        deg <= SECONDARY_INNER + SECONDARY_SPAN
      ) {
        // Reflected twice, so the order is reversed: red on the inside.
        t = 1 - (deg - SECONDARY_INNER) / SECONDARY_SPAN
        gain = 0.32
      }
      if (t >= 0) {
        const s = Math.round(t * maxStep) * 4
        data[o] = spectrum[s] ?? 0
        data[o + 1] = spectrum[s + 1] ?? 0
        data[o + 2] = spectrum[s + 2] ?? 0
        data[o + 3] = Math.round((spectrum[s + 3] ?? 0) * amount * gain)
      } else if (deg < PRIMARY_INNER) {
        // Light from every smaller angle piles up inside the primary.
        data[o] = 255
        data[o + 1] = 248
        data[o + 2] = 236
        data[o + 3] = Math.round(26 * amount)
      } else {
        data[o + 3] = 0
      }
    }
  }
  bowContext.putImageData(bowImage, 0, 0)
  // Plain alpha blending rather than additive light: the basin sky is already
  // bright, and a tint is what reads as a bow against it.
  context.save()
  context.imageSmoothingEnabled = true
  context.drawImage(bowCanvas, 0, 0, bowW * bowCell, bowH * bowCell)
  context.restore()
}

function drawBison(b: Bison, seconds: number): void {
  if (!context) return
  const grazing = b.state === 'graze'
  context.save()
  context.translate(b.x, b.y)
  context.fillStyle = 'rgba(60, 44, 30, 0.25)'
  context.beginPath()
  context.ellipse(0, 1, 44 * b.size, 5 * b.size, 0, 0, TWO_PI)
  context.fill()
  context.scale(b.dir * b.size, b.size)
  // Legs, far pair darker.
  const legs: [number, number, string][] = [
    [-24, 0, '#2a1d14'],
    [20, Math.PI, '#2a1d14'],
    [-18, Math.PI, '#35251a'],
    [26, 0, '#35251a'],
  ]
  context.lineCap = 'round'
  context.lineWidth = 6
  for (const [lx, ph, color] of legs) {
    const swing = grazing ? 0 : Math.sin(b.gait + ph) * 0.32
    context.strokeStyle = color
    context.beginPath()
    context.moveTo(lx, -18)
    context.lineTo(lx + Math.sin(swing) * 16, -1)
    context.stroke()
  }
  // Body and the shaggy shoulder hump.
  context.fillStyle = '#3d2c1f'
  context.beginPath()
  context.ellipse(-6, -30, 34, 16, 0, 0, TWO_PI)
  context.fill()
  context.fillStyle = '#5a4230'
  context.beginPath()
  context.ellipse(16, -36, 22, 21, -0.2, 0, TWO_PI)
  context.fill()
  // Head, lowered when grazing.
  const nod = grazing ? Math.sin(seconds * 1.7) * 1.5 : 0
  const hx = grazing ? 42 : 40
  const hy = grazing ? -12 + nod : -24
  // Shaggy neck and beard joining the hump to the head.
  context.fillStyle = '#4f3a29'
  context.beginPath()
  context.ellipse(
    (16 + hx) / 2 + 2,
    (-36 + hy) / 2 + 4,
    13,
    15,
    grazing ? 0.7 : 0.3,
    0,
    TWO_PI,
  )
  context.fill()
  context.fillStyle = '#4a3526'
  context.beginPath()
  context.ellipse(hx, hy, 10, 12, grazing ? 0.5 : 0.25, 0, TWO_PI)
  context.fill()
  context.beginPath()
  context.moveTo(hx - 4, hy + 8)
  context.lineTo(hx + 2, hy + 18)
  context.lineTo(hx + 6, hy + 8)
  context.closePath()
  context.fill()
  context.strokeStyle = '#d8ccb4'
  context.lineWidth = 2
  context.beginPath()
  context.arc(hx - 2, hy - 10, 4, Math.PI * 0.9, Math.PI * 1.6)
  context.stroke()
  // Tail.
  context.strokeStyle = '#2a1d14'
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(-39, -34)
  context.quadraticCurveTo(-44, -26 + Math.sin(seconds * 2) * 2, -42, -18)
  context.stroke()
  // Warm rim light along the back from the low sun.
  context.strokeStyle = 'rgba(255, 214, 150, 0.4)'
  context.lineWidth = 2
  context.beginPath()
  context.ellipse(-6, -30, 34, 16, 0, Math.PI * 1.15, Math.PI * 1.7)
  context.stroke()
  context.beginPath()
  context.ellipse(16, -36, 22, 21, -0.2, Math.PI * 1.1, Math.PI * 1.75)
  context.stroke()
  context.restore()
}

function signText(): [string, string] {
  if (phase === 'quiet') {
    const left = predictedAt - clock
    return [
      left > 0 ? `~${formatSeconds(left)}  ± 0:04` : 'ANY MOMENT',
      `LAST ${formatSeconds(lastDuration)} ${lastDuration > 8 ? 'LONG' : 'SHORT'}`,
    ]
  }
  if (phase === 'preplay') return ['ANY MOMENT', 'PREPLAY SURGES']
  if (phase === 'erupt') return ['ERUPTING', 'STAND BACK']
  return ['STEAM PHASE', 'RECHARGING']
}

function drawSign(): void {
  if (!context) return
  const box = signBox()
  const fs = signFont()
  const [main, sub] = signText()
  context.save()
  context.fillStyle = '#f2e6c8'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  const cx = box.x + box.w / 2
  context.font = `600 ${fs * 0.78}px ui-monospace, Menlo, monospace`
  context.fillText('NEXT ERUPTION', cx, box.y + box.h * 0.24)
  context.font = `700 ${fs * 1.05}px ui-monospace, Menlo, monospace`
  context.fillText(main, cx, box.y + box.h * 0.52)
  context.font = `500 ${fs * 0.68}px ui-monospace, Menlo, monospace`
  context.fillStyle = 'rgba(242, 230, 200, 0.75)'
  context.fillText(sub, cx, box.y + box.h * 0.79)
  context.restore()
}

function drawScene(seconds: number): void {
  if (!context) return
  if (backgroundCanvas) context.drawImage(backgroundCanvas, 0, 0, width, height)
  else {
    context.fillStyle = '#9db6d2'
    context.fillRect(0, 0, width, height)
  }
  drawPools()
  drawVentAndRunoff(seconds)
  drawJet(seconds)
  drawDroplets()
  drawPuffs()
  drawBow(seconds)
  for (const b of herd) drawBison(b, seconds)
  if (foregroundCanvas) context.drawImage(foregroundCanvas, 0, 0, width, height)
  drawSign()
}

function simulate(dt: number): void {
  clock += dt
  stepWind(dt)
  stepGeyser(dt)
  stepDroplets(dt)
  stepPuffs(dt)
  stepPools(dt)
  stepBison(dt)
}

function warmUp(seconds: number): void {
  const step = 1 / 20
  for (let t = 0; t < seconds; t += step) simulate(step)
}

function resetScene(): void {
  seedState = 20261202
  droplets.length = 0
  puffs.length = 0
  ripples.length = 0
  herd.length = 0
  clock = 0
  wind = 0
  runoff = 0
  emitCarry = 0
  puffCarry = 0
  ventLevel = 0.6
  lastDuration = 11
  for (const pool of pools) pool.level = 1
  if (bowDensity) bowDensity.fill(0)
  if (reducedMotion) {
    // One still frame, caught mid-eruption with the bow standing in the spray
    // and a bison grazing below.
    enterPhase('erupt')
    phaseLen = Math.max(phaseLen, 11)
    spawnBison(true)
    nextBisonAt = Infinity
    warmUp(4.5)
  } else {
    enterPhase('quiet')
    predictedAt = 6
    quietEnd = 5.5
    phaseLen = quietEnd
    nextBisonAt = 16
    warmUp(3)
  }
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

  horizonY = height * 0.5
  groundY = height * 0.66
  gx = width * 0.5
  coneH = 34 * scale
  coneHalf = 110 * scale
  ventY = groundY - coneH
  eruptH = (ventY - height * 0.09) * 0.9
  const apexTime = 1.7
  gravity = (2 * eruptH) / (apexTime * apexTime)
  v0 = gravity * apexTime
  // Fix the camera's angular scale so the bow's apex sits three quarters up a
  // full column when the sun is at its mean elevation.
  const apexY = ventY - eruptH * 0.74
  degPx = Math.max(1, (horizonY - apexY) / (42 - 10))
  bisonLineY = groundY + height * 0.165
  deckY = height * 0.885

  const portrait = width < height
  pools.length = 0
  pools.push(
    makePool(
      width * (portrait ? 0.24 : 0.2),
      groundY + height * 0.075,
      105 * scale,
      24 * scale,
      true,
    ),
  )
  pools.push(
    makePool(
      width * (portrait ? 0.8 : 0.79),
      groundY + height * 0.035,
      70 * scale,
      15 * scale,
      false,
    ),
  )
  pools.push(
    makePool(
      width * 0.62,
      groundY + height * 0.13,
      46 * scale,
      12 * scale,
      false,
    ),
  )

  bowCell = Math.max(5, Math.round(7 * scale))
  bowW = Math.ceil(width / bowCell)
  bowH = Math.ceil(height / bowCell)
  bowCanvas = makeCanvas(bowW, bowH)
  bowContext = bowCanvas.getContext('2d')
  bowImage = bowContext ? bowContext.createImageData(bowW, bowH) : null
  bowDensity = new Float32Array(bowW * bowH)

  buildChannels()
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

  buildSpectrum()
  buildPuffSprite()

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
  puffSprite = null
  bowCanvas = null
  bowContext = null
  bowImage = null
  bowDensity = null
  droplets.length = 0
  puffs.length = 0
  ripples.length = 0
  pools.length = 0
  channels.length = 0
  herd.length = 0
})
</script>

<style scoped>
.geyser-basin-eruption {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
