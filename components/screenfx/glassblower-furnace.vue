<template>
  <canvas ref="canvasRef" class="glassblower-furnace" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A glassblower's studio after dark. The only light is the glory hole of the
// furnace, so the whole room breathes with its flicker. An unseen gaffer works
// one piece at a time on a turning blowpipe: gather a gob from the furnace,
// marver it into a preform, inflate it in four breaths into a vase, bowl,
// bottle, bud vase or fishing float, reheat it, finish it and let it cool before
// it is set on the annealing shelf beside the earlier pieces. The pipe never
// stops turning (and now and then rolls back the other way), so twisted frit
// canes wind around the bubble in true 3D, faint on the far wall of the glass.
// The surprise is the temperature: it is a real Newtonian cooling model, and
// the colour of the glass is computed from it. A fresh gather glows the
// blackbody orange-white of ~1180 C; as it cools the glow deepens to cherry and
// then blood red, and close to the Draper point (~525 C) the incandescence
// gives way and the glass's true colour -- cobalt, amber, emerald, ruby --
// surfaces from underneath, read off a small pyrometer beside the piece. The
// pointer is a cooling breath: hold it near the hot glass and watch it redden
// faster. A click on the piece adds the next frit colour, a click on a shelf
// piece rings it, and a click on the glory hole throws sparks.

type Phase =
  | 'gather'
  | 'withdraw'
  | 'marver'
  | 'blow'
  | 'reheat'
  | 'finish'
  | 'cool'
  | 'transfer'

type ShapeName = 'vase' | 'bowl' | 'bottle' | 'float' | 'bud'

interface Rgb {
  r: number
  g: number
  b: number
}

interface ShapeDef {
  profile: number[]
  aspect: number
  cap: number
  size: number
}

interface Piece {
  shape: ShapeName
  glass: Rgb
  frit: Rgb
  fritIndex: number
  stripes: number
  twist: number
  radius: number
}

interface Geometry {
  profile: number[]
  radius: number
  length: number
  cap: number
}

interface ShelfItem {
  piece: Piece
  ring: number
  wobble: number
}

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
}

interface Haze {
  x: number
  y: number
  age: number
  life: number
  amp: number
  phase: number
  len: number
}

const PHASE_SECONDS: Record<Phase, number> = {
  gather: 4.5,
  withdraw: 1.6,
  marver: 3,
  blow: 5.5,
  reheat: 3.2,
  finish: 2.4,
  cool: 7,
  transfer: 2.6,
}

const NEXT_PHASE: Record<Phase, Phase> = {
  gather: 'withdraw',
  withdraw: 'marver',
  marver: 'blow',
  blow: 'reheat',
  reheat: 'finish',
  finish: 'cool',
  cool: 'transfer',
  transfer: 'gather',
}

// Radius profiles along the piece, from the neck at the blowpipe (first value)
// to the closed far end. Every profile has the same number of control points so
// the bubble can morph smoothly from one to the next.
const SHAPES: Record<ShapeName, ShapeDef> = {
  vase: {
    profile: [0.3, 0.24, 0.22, 0.34, 0.58, 0.8, 0.93, 0.98, 0.94, 0.82],
    aspect: 3.3,
    cap: 0.45,
    size: 0.074,
  },
  bowl: {
    profile: [0.36, 0.62, 0.8, 0.92, 0.98, 1, 0.99, 0.95, 0.88, 0.76],
    aspect: 1.8,
    cap: 0.55,
    size: 0.088,
  },
  bottle: {
    profile: [0.17, 0.15, 0.15, 0.18, 0.46, 0.82, 0.94, 0.97, 0.96, 0.9],
    aspect: 3.6,
    cap: 0.35,
    size: 0.066,
  },
  float: {
    profile: [0.16, 0.62, 0.83, 0.95, 1, 1, 0.95, 0.83, 0.62, 0.36],
    aspect: 2.1,
    cap: 0.9,
    size: 0.076,
  },
  bud: {
    profile: [0.24, 0.2, 0.24, 0.4, 0.64, 0.84, 0.94, 0.95, 0.88, 0.72],
    aspect: 3,
    cap: 0.6,
    size: 0.06,
  },
}

const GOB: ShapeDef = {
  profile: [0.42, 0.78, 0.93, 1, 1, 0.98, 0.95, 0.9, 0.82, 0.7],
  aspect: 1.7,
  cap: 0.95,
  size: 0,
}

const PREFORM: ShapeDef = {
  profile: [0.46, 0.7, 0.82, 0.88, 0.9, 0.9, 0.9, 0.88, 0.84, 0.78],
  aspect: 2.7,
  cap: 0.8,
  size: 0,
}

const SHAPE_NAMES: ShapeName[] = ['vase', 'bowl', 'bottle', 'float', 'bud']

const GLASS_COLOURS: Rgb[] = [
  { r: 40, g: 76, b: 206 }, // cobalt
  { r: 206, g: 132, b: 34 }, // amber
  { r: 32, g: 156, b: 96 }, // emerald
  { r: 196, g: 36, b: 66 }, // ruby
  { r: 36, g: 150, b: 160 }, // teal
  { r: 128, g: 68, b: 176 }, // amethyst
  { r: 196, g: 210, b: 214 }, // clear crystal
]

const FRIT_COLOURS: Rgb[] = [
  { r: 244, g: 242, b: 236 }, // white latticino
  { r: 236, g: 196, b: 92 }, // gold
  { r: 150, g: 214, b: 232 }, // opal blue
  { r: 232, g: 120, b: 150 }, // rose
  { r: 34, g: 30, b: 38 }, // jet
]

const AMBIENT_C = 24
const FURNACE_C = 1180
const SAMPLES = 36

let context: CanvasRenderingContext2D | null = null
let backgroundCanvas: HTMLCanvasElement | null = null
let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null
let animationFrameId: number | null = null
let reducedMotion = false
let lastFrameTs = 0
let clock = 0

let width = 0
let height = 0
let unit = 1
let scale = 1
let floorY = 0
let furnaceX1 = 0
let furnaceY0 = 0
let holeX = 0
let holeY = 0
let holeR = 0
let workX = 0
let shelfY = 0
let shelfX0 = 0
let shelfX1 = 0
let shelfSlot = 0
let shelfCapacity = 1
const shelfScale = 0.5
let shelfHeadroom = 0

let phase: Phase = 'gather'
let phaseT = 0
let piece: Piece = makePiece(null)
let geometry: Geometry = shapeGeometry(GOB, 0)
let temperature = FURNACE_C
let rotation = 0
let rotationDir = 1
let rollSwapIn = 3
let tipX = 0
let breathing = false
let transferFrom = { x: 0, y: 0 }
let flicker = 1
let flickerTarget = 1

let pointerX = -1
let pointerY = -1

const shelf: ShelfItem[] = []
const sparks: Spark[] = []
const haze: Haze[] = []

const profileScratch: number[] = new Array<number>(SAMPLES + 1).fill(0)

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value))
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function smooth(t: number): number {
  const c = clamp(t, 0, 1)
  return c * c * (3 - 2 * c)
}

function pick<T>(list: readonly T[], fallback: T): T {
  return list[Math.floor(Math.random() * list.length)] ?? fallback
}

function rgba(c: Rgb, alpha: number): string {
  return `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${alpha.toFixed(3)})`
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return { r: lerp(a.r, b.r, t), g: lerp(a.g, b.g, t), b: lerp(a.b, b.b, t) }
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w))
  canvas.height = Math.max(1, Math.round(h))
  return canvas
}

// Blackbody colour of a body at the given temperature (Celsius), from Tanner
// Helland's fit to the CIE colour-matching data, brightened towards white as
// the radiance (Stefan-Boltzmann, T^4) climbs.
function incandescence(celsius: number): Rgb {
  const kelvin = celsius + 273.15
  const t = kelvin / 100
  let r = 255
  let g: number
  let b: number
  if (t <= 66) {
    g = 99.4708025861 * Math.log(t) - 161.1195681661
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592)
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492)
  }
  if (t >= 66) b = 255
  else if (t <= 19) b = 0
  else b = 138.5177312231 * Math.log(t - 10) - 305.0447927307
  const base = { r: clamp(r, 0, 255), g: clamp(g, 0, 255), b: clamp(b, 0, 255) }
  const radiance = Math.pow(kelvin / (FURNACE_C + 273.15), 4)
  const whiten = clamp((radiance - 0.62) * 0.9, 0, 0.45)
  return mix(base, { r: 255, g: 246, b: 214 }, whiten)
}

// How visible the incandescent glow is. Below the Draper point (~525 C) a body
// gives off almost no visible light at all.
function glowAmount(celsius: number): number {
  return Math.pow(clamp((celsius - 480) / 560, 0, 1), 1.25)
}

function makePiece(previous: Piece | null): Piece {
  let shape = pick(SHAPE_NAMES, 'vase')
  if (previous && shape === previous.shape) {
    shape =
      SHAPE_NAMES[(SHAPE_NAMES.indexOf(shape) + 2) % SHAPE_NAMES.length] ??
      'bowl'
  }
  let glass = pick(GLASS_COLOURS, GLASS_COLOURS[0] ?? { r: 40, g: 76, b: 206 })
  if (previous && glass === previous.glass) {
    glass =
      GLASS_COLOURS[
        (GLASS_COLOURS.indexOf(glass) + 3) % GLASS_COLOURS.length
      ] ?? glass
  }
  const fritIndex = Math.floor(Math.random() * FRIT_COLOURS.length)
  const plain = Math.random() < 0.22
  const def = SHAPES[shape]
  return {
    shape,
    glass,
    frit: FRIT_COLOURS[fritIndex] ?? { r: 244, g: 242, b: 236 },
    fritIndex,
    stripes: plain ? 0 : 3 + Math.floor(Math.random() * 6),
    twist: (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 3.2),
    radius: def.size * (0.9 + Math.random() * 0.2),
  }
}

function shapeGeometry(def: ShapeDef, radius: number): Geometry {
  return {
    profile: def.profile.slice(),
    radius,
    length: radius * def.aspect,
    cap: def.cap,
  }
}

function blendGeometry(
  a: ShapeDef,
  b: ShapeDef,
  t: number,
  radius: number,
): Geometry {
  const profile = a.profile.map((value, i) =>
    lerp(value, b.profile[i] ?? value, t),
  )
  const aspect = lerp(a.aspect, b.aspect, t)
  return {
    profile,
    radius,
    length: radius * aspect,
    cap: lerp(a.cap, b.cap, t),
  }
}

// Catmull-Rom sample of a profile at s in [0, 1].
function sampleProfile(profile: number[], s: number): number {
  const n = profile.length - 1
  const f = clamp(s, 0, 1) * n
  const i = Math.min(n - 1, Math.floor(f))
  const t = f - i
  const p0 = profile[Math.max(0, i - 1)] ?? 0
  const p1 = profile[i] ?? 0
  const p2 = profile[Math.min(n, i + 1)] ?? 0
  const p3 = profile[Math.min(n, i + 2)] ?? 0
  const t2 = t * t
  const t3 = t2 * t
  return Math.max(
    0.04,
    0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3),
  )
}

function workGeometry(): Geometry {
  const target = SHAPES[piece.shape]
  const R = piece.radius * unit
  const gobR = R * 0.48
  const p = clamp(phaseT / PHASE_SECONDS[phase], 0, 1)
  switch (phase) {
    case 'gather': {
      const grow = 0.15 + 0.85 * Math.sqrt(smooth(p * 1.15))
      return shapeGeometry(GOB, gobR * grow)
    }
    case 'withdraw':
      return shapeGeometry(GOB, gobR)
    case 'marver':
      return blendGeometry(GOB, PREFORM, smooth(p), gobR * lerp(1, 0.92, p))
    case 'blow': {
      // Four breaths: each one inflates the bubble a step and lets it settle.
      const breaths = 4
      const f = p * breaths
      const step = Math.min(breaths - 1, Math.floor(f))
      const local = f - step
      breathing = local < 0.55
      const progress = (step + smooth(local / 0.55)) / breaths
      const swell = 1 + 0.035 * Math.sin(Math.min(1, local / 0.55) * Math.PI)
      const radius = lerp(gobR * 0.92, R, smooth(progress)) * swell
      return blendGeometry(PREFORM, target, smooth(progress), radius)
    }
    default:
      return shapeGeometry(target, R)
  }
}

function startPhase(next: Phase): void {
  phase = next
  phaseT = 0
  breathing = false
  if (next === 'gather') {
    piece = makePiece(piece)
    temperature = FURNACE_C - 10
  }
  if (next === 'transfer') {
    transferFrom = { x: tipX, y: holeY }
  }
}

function shelfSlotX(index: number): number {
  return shelfX0 + shelfSlot * (index + 0.5)
}

function retireToShelf(): void {
  shelf.push({ piece, ring: 0, wobble: 0 })
  while (shelf.length > shelfCapacity) shelf.shift()
}

function tipTarget(): number {
  const inX = holeX + holeR * 0.35
  const p = clamp(phaseT / PHASE_SECONDS[phase], 0, 1)
  switch (phase) {
    case 'gather':
      return inX
    case 'withdraw':
      return lerp(inX, workX, smooth(p))
    case 'reheat': {
      if (p < 0.3) return lerp(workX, inX, smooth(p / 0.3))
      if (p < 0.7) return inX
      return lerp(inX, workX, smooth((p - 0.7) / 0.3))
    }
    case 'transfer':
      return lerp(workX, inX, smooth(p))
    default:
      return workX
  }
}

function pieceCentre(): { x: number; y: number } {
  return { x: tipX - geometry.length * 0.55, y: holeY }
}

function tipInHole(): boolean {
  return Math.abs(tipX - (holeX + holeR * 0.35)) < holeR * 0.5
}

function spawnSpark(x: number, y: number, burst: boolean): void {
  if (sparks.length > 160) return
  const angle = -Math.PI / 2 + (Math.random() - 0.35) * (burst ? 2.6 : 1.2)
  const speed = (burst ? 140 : 70) * scale * (0.5 + Math.random())
  sparks.push({
    x,
    y,
    vx: Math.cos(angle) * speed + 25 * scale,
    vy: Math.sin(angle) * speed,
    age: 0,
    life: 0.6 + Math.random() * (burst ? 1.2 : 0.7),
  })
}

function spawnHaze(x: number, y: number, spread: number): void {
  if (haze.length > 70) return
  haze.push({
    x: x + (Math.random() - 0.5) * spread,
    y,
    age: 0,
    life: 1.6 + Math.random() * 1.4,
    amp: (2 + Math.random() * 4) * scale,
    phase: Math.random() * Math.PI * 2,
    len: (18 + Math.random() * 26) * scale,
  })
}

function simulate(dt: number): void {
  clock += dt
  phaseT += dt
  if (phaseT >= PHASE_SECONDS[phase]) {
    if (phase === 'transfer') retireToShelf()
    startPhase(NEXT_PHASE[phase])
  }

  // The gaffer rolls the pipe along the bench arms, reversing now and then.
  rollSwapIn -= dt
  if (rollSwapIn <= 0) {
    rotationDir = -rotationDir
    rollSwapIn = 1.6 + Math.random() * 3
  }
  const rollSpeed = phase === 'gather' || phase === 'reheat' ? 3.4 : 2.4
  rotation += rotationDir * rollSpeed * dt

  tipX = lerp(tipX, tipTarget(), 1 - Math.exp(-dt * 14))
  if (phase !== 'transfer') geometry = workGeometry()

  // Newtonian cooling towards the room, plus radiant heating inside the furnace.
  const centre = pieceCentre()
  let k = phase === 'cool' ? 0.32 : 0.03
  if (pointerX >= 0 && phase !== 'transfer') {
    const d = Math.hypot(pointerX - centre.x, pointerY - centre.y)
    const reach = unit * 0.22 + geometry.length * 0.5
    if (d < reach) k += 0.55 * (1 - d / reach)
  }
  const heat = tipInHole() && phase !== 'transfer' ? 1.4 : 0
  temperature +=
    (-k * (temperature - AMBIENT_C) + heat * (FURNACE_C - temperature)) * dt
  temperature = clamp(temperature, AMBIENT_C, FURNACE_C)

  // Furnace flicker drifts between random targets.
  if (Math.random() < dt * 6) flickerTarget = 0.82 + Math.random() * 0.28
  flicker = lerp(flicker, flickerTarget, 1 - Math.exp(-dt * 9))

  if (Math.random() < dt * (tipInHole() ? 7 : 2.2)) {
    spawnSpark(
      holeX + (Math.random() - 0.5) * holeR,
      holeY - holeR * 0.6,
      false,
    )
  }
  if (Math.random() < dt * 9) spawnHaze(holeX, holeY - holeR * 1.1, holeR * 1.4)
  if (temperature > 620 && phase !== 'transfer' && Math.random() < dt * 6) {
    spawnHaze(centre.x, centre.y - geometry.radius * 1.2, geometry.length * 0.8)
  }

  for (let i = sparks.length - 1; i >= 0; i--) {
    const s = sparks[i]
    if (!s) continue
    s.age += dt
    s.vy += 260 * scale * dt
    s.vx *= 1 - dt * 0.6
    s.x += s.vx * dt
    s.y += s.vy * dt
    if (s.age > s.life || s.y > floorY) sparks.splice(i, 1)
  }
  for (let i = haze.length - 1; i >= 0; i--) {
    const h = haze[i]
    if (!h) continue
    h.age += dt
    h.y -= 34 * scale * dt
    if (h.age > h.life) haze.splice(i, 1)
  }
  for (const item of shelf) {
    item.ring = Math.max(0, item.ring - dt * 0.7)
    item.wobble += dt
  }
}

// --- Drawing -----------------------------------------------------------------

function buildBackground(): void {
  backgroundCanvas = makeCanvas(width, height)
  const ctx = backgroundCanvas.getContext('2d')
  if (!ctx) return

  const wall = ctx.createLinearGradient(0, 0, 0, floorY)
  wall.addColorStop(0, '#0d0a0b')
  wall.addColorStop(1, '#1c1412')
  ctx.fillStyle = wall
  ctx.fillRect(0, 0, width, floorY)

  // Rough board wall.
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)'
  ctx.lineWidth = Math.max(1, scale)
  const board = 46 * scale
  for (let x = board * 0.5; x < width; x += board) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, floorY)
    ctx.stroke()
  }

  // Tools hanging on the wall: jacks, shears, a wooden paddle and a block.
  // In portrait they hang above the shelf pieces; in landscape they hang below
  // the shelf, to the right of the work position, clear of the glass.
  const portrait = width < height
  const toolX0 = portrait
    ? shelfX0
    : Math.min(shelfX1 - unit * 0.2, workX + unit * 0.05)
  const toolSpan = shelfX1 - toolX0
  const toolY = portrait
    ? Math.max(height * 0.03, shelfY - shelfHeadroom - unit * 0.24)
    : shelfY + 9 * scale + unit * 0.035
  const toolRoom = portrait
    ? shelfY - shelfHeadroom - toolY - unit * 0.03
    : holeY - unit * 0.04 - toolY
  const tools = Math.max(2, Math.floor(toolSpan / (unit * 0.12)))
  ctx.strokeStyle = 'rgba(70, 58, 52, 0.55)'
  ctx.fillStyle = 'rgba(70, 58, 52, 0.55)'
  ctx.lineCap = 'round'
  for (let i = 0; i < tools; i++) {
    const x = toolX0 + ((i + 0.5) / tools) * toolSpan
    const kind = i % 4
    const len = Math.min(unit * (0.13 + 0.03 * ((i * 7) % 3)), toolRoom)
    if (len < unit * 0.05) break
    ctx.lineWidth = Math.max(1, 2.2 * scale)
    ctx.beginPath()
    ctx.arc(x, toolY, 3 * scale, 0, Math.PI * 2)
    ctx.fill()
    if (kind === 0) {
      ctx.beginPath()
      ctx.moveTo(x, toolY)
      ctx.lineTo(x - len * 0.12, toolY + len)
      ctx.moveTo(x, toolY)
      ctx.lineTo(x + len * 0.12, toolY + len)
      ctx.stroke()
    } else if (kind === 1) {
      ctx.beginPath()
      ctx.moveTo(x, toolY)
      ctx.lineTo(x, toolY + len * 0.55)
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(
        x,
        toolY + len * 0.72,
        len * 0.1,
        len * 0.22,
        0,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    } else if (kind === 2) {
      ctx.beginPath()
      ctx.moveTo(x - len * 0.08, toolY + len * 0.1)
      ctx.lineTo(x + len * 0.06, toolY + len)
      ctx.moveTo(x + len * 0.08, toolY + len * 0.1)
      ctx.lineTo(x - len * 0.06, toolY + len)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x - len * 0.08, toolY + len * 0.08, len * 0.06, 0, Math.PI * 2)
      ctx.arc(x + len * 0.08, toolY + len * 0.08, len * 0.06, 0, Math.PI * 2)
      ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.moveTo(x, toolY)
      ctx.lineTo(x, toolY + len * 0.4)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x, toolY + len * 0.62, len * 0.2, Math.PI, 0)
      ctx.lineTo(x + len * 0.2, toolY + len * 0.7)
      ctx.lineTo(x - len * 0.2, toolY + len * 0.7)
      ctx.closePath()
      ctx.fill()
    }
  }

  // Annealing shelf plank and brackets.
  const plank = 9 * scale
  ctx.fillStyle = '#3a2618'
  ctx.fillRect(
    shelfX0 - 8 * scale,
    shelfY,
    shelfX1 - shelfX0 + 16 * scale,
    plank,
  )
  ctx.fillStyle = 'rgba(255, 190, 130, 0.08)'
  ctx.fillRect(
    shelfX0 - 8 * scale,
    shelfY,
    shelfX1 - shelfX0 + 16 * scale,
    2 * scale,
  )
  ctx.fillStyle = '#25180f'
  for (const bx of [shelfX0 + 14 * scale, shelfX1 - 14 * scale]) {
    ctx.beginPath()
    ctx.moveTo(bx, shelfY + plank)
    ctx.lineTo(bx, shelfY + plank + 30 * scale)
    ctx.lineTo(bx - 24 * scale, shelfY + plank)
    ctx.closePath()
    ctx.fill()
  }

  // Concrete floor.
  const floor = ctx.createLinearGradient(0, floorY, 0, height)
  floor.addColorStop(0, '#1d1714')
  floor.addColorStop(1, '#0b0909')
  ctx.fillStyle = floor
  ctx.fillRect(0, floorY, width, height - floorY)

  // Steel marver table under the work position.
  const tableTop = holeY + unit * 0.13
  const tableX0 = furnaceX1 + unit * 0.04
  const tableX1 = workX - unit * 0.02
  if (tableX1 > tableX0 && tableTop < floorY) {
    ctx.fillStyle = '#15171a'
    ctx.fillRect(tableX0 + 8 * scale, tableTop, 6 * scale, floorY - tableTop)
    ctx.fillRect(tableX1 - 14 * scale, tableTop, 6 * scale, floorY - tableTop)
    const top = ctx.createLinearGradient(0, tableTop, 0, tableTop + 10 * scale)
    top.addColorStop(0, '#6d747c')
    top.addColorStop(1, '#2a2e33')
    ctx.fillStyle = top
    ctx.fillRect(tableX0, tableTop, tableX1 - tableX0, 10 * scale)
  }

  // Bench arms the pipe rolls on.
  const benchX = workX + unit * 0.12
  ctx.fillStyle = '#20160f'
  ctx.fillRect(
    benchX,
    holeY + 6 * scale,
    10 * scale,
    floorY - holeY - 6 * scale,
  )
  ctx.fillRect(benchX - unit * 0.02, holeY + 4 * scale, unit * 0.2, 7 * scale)

  // Furnace body: a brick block with a domed top.
  const fx0 = -unit * 0.04
  ctx.fillStyle = '#2b1712'
  ctx.beginPath()
  ctx.moveTo(fx0, floorY)
  ctx.lineTo(fx0, furnaceY0 + unit * 0.08)
  ctx.quadraticCurveTo(
    (fx0 + furnaceX1) / 2,
    furnaceY0 - unit * 0.05,
    furnaceX1,
    furnaceY0 + unit * 0.08,
  )
  ctx.lineTo(furnaceX1, floorY)
  ctx.closePath()
  ctx.fill()
  ctx.save()
  ctx.clip()
  const brickH = 14 * scale
  const brickW = 34 * scale
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)'
  ctx.lineWidth = Math.max(1, scale)
  for (
    let y = floorY, row = 0;
    y > furnaceY0 - unit * 0.06;
    y -= brickH, row++
  ) {
    ctx.beginPath()
    ctx.moveTo(fx0, y)
    ctx.lineTo(furnaceX1, y)
    ctx.stroke()
    const offset = row % 2 ? brickW / 2 : 0
    for (let x = fx0 + offset; x < furnaceX1; x += brickW) {
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x, y - brickH)
      ctx.stroke()
    }
  }
  const edge = ctx.createLinearGradient(
    furnaceX1 - unit * 0.08,
    0,
    furnaceX1,
    0,
  )
  edge.addColorStop(0, 'rgba(0, 0, 0, 0)')
  edge.addColorStop(1, 'rgba(0, 0, 0, 0.45)')
  ctx.fillStyle = edge
  ctx.fillRect(
    furnaceX1 - unit * 0.08,
    furnaceY0 - unit * 0.06,
    unit * 0.08,
    floorY,
  )
  ctx.restore()

  // Steel collar around the glory hole.
  ctx.lineWidth = holeR * 0.28
  ctx.strokeStyle = '#3c3836'
  ctx.beginPath()
  ctx.arc(holeX, holeY, holeR * 1.12, 0, Math.PI * 2)
  ctx.stroke()
}

function drawFurnaceGlow(ctx: CanvasRenderingContext2D): void {
  const core = incandescence(FURNACE_C + 40 * (flicker - 1))
  const mouth = ctx.createRadialGradient(holeX, holeY, 0, holeX, holeY, holeR)
  mouth.addColorStop(0, rgba({ r: 255, g: 250, b: 226 }, 1))
  mouth.addColorStop(0.55, rgba(core, 1))
  mouth.addColorStop(1, rgba({ r: 200, g: 70, b: 20 }, 1))
  ctx.fillStyle = mouth
  ctx.beginPath()
  ctx.arc(holeX, holeY, holeR, 0, Math.PI * 2)
  ctx.fill()

  // Rolling flame tongues inside the mouth.
  ctx.save()
  ctx.beginPath()
  ctx.arc(holeX, holeY, holeR, 0, Math.PI * 2)
  ctx.clip()
  ctx.globalCompositeOperation = 'lighter'
  for (let i = 0; i < 5; i++) {
    const a = clock * (0.9 + i * 0.23) + i * 1.7
    const fx = holeX + Math.cos(a) * holeR * 0.45
    const fy = holeY + Math.sin(a * 1.3) * holeR * 0.35
    const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, holeR * 0.6)
    g.addColorStop(0, 'rgba(255, 236, 170, 0.22)')
    g.addColorStop(1, 'rgba(255, 140, 40, 0)')
    ctx.fillStyle = g
    ctx.fillRect(holeX - holeR, holeY - holeR, holeR * 2, holeR * 2)
  }
  ctx.restore()
}

function drawRoomLight(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  const reach = unit * 1.25
  const light = ctx.createRadialGradient(
    holeX,
    holeY,
    holeR,
    holeX,
    holeY,
    reach,
  )
  light.addColorStop(0, `rgba(255, 150, 60, ${(0.26 * flicker).toFixed(3)})`)
  light.addColorStop(0.4, `rgba(220, 90, 30, ${(0.09 * flicker).toFixed(3)})`)
  light.addColorStop(1, 'rgba(120, 40, 10, 0)')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, width, height)

  // A warm pool on the floor in front of the furnace.
  const poolY = floorY + (height - floorY) * 0.35
  ctx.save()
  ctx.translate(furnaceX1 + unit * 0.12, poolY)
  ctx.scale(1, 0.25)
  const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, unit * 0.5)
  pool.addColorStop(0, `rgba(255, 130, 50, ${(0.2 * flicker).toFixed(3)})`)
  pool.addColorStop(1, 'rgba(255, 130, 50, 0)')
  ctx.fillStyle = pool
  ctx.fillRect(-unit * 0.5, -unit * 0.5, unit, unit)
  ctx.restore()
  ctx.restore()
}

function drawHaze(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineWidth = Math.max(1, 2.4 * scale)
  for (const h of haze) {
    const fade = Math.sin((h.age / h.life) * Math.PI)
    ctx.strokeStyle = `rgba(255, 210, 170, ${(0.06 * fade).toFixed(3)})`
    ctx.beginPath()
    for (let j = 0; j <= 6; j++) {
      const t = j / 6
      const x = h.x + Math.sin(h.phase + clock * 3 + t * 4) * h.amp
      const y = h.y - t * h.len
      if (j === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.restore()
}

function drawSparks(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  ctx.globalCompositeOperation = 'lighter'
  ctx.lineCap = 'round'
  for (const s of sparks) {
    const life = 1 - s.age / s.life
    const c = incandescence(700 + 600 * life)
    ctx.strokeStyle = rgba(c, 0.9 * life)
    ctx.lineWidth = Math.max(1, 1.8 * scale)
    ctx.beginPath()
    ctx.moveTo(s.x, s.y)
    ctx.lineTo(s.x - s.vx * 0.025, s.y - s.vy * 0.025)
    ctx.stroke()
  }
  ctx.restore()
}

function drawPipe(ctx: CanvasRenderingContext2D, fromX: number): void {
  const pipeR = Math.max(1.5, 3.2 * scale)
  const grad = ctx.createLinearGradient(0, holeY - pipeR, 0, holeY + pipeR)
  grad.addColorStop(0, '#9aa1a8')
  grad.addColorStop(0.45, '#4a4f55')
  grad.addColorStop(1, '#1a1c1f')
  ctx.fillStyle = grad
  ctx.fillRect(fromX, holeY - pipeR, width - fromX + 4, pipeR * 2)

  // The tip end of the pipe stays hot after a gather.
  const hot = glowAmount(temperature)
  if (hot > 0.01) {
    const glow = ctx.createLinearGradient(fromX, 0, fromX + unit * 0.12, 0)
    glow.addColorStop(0, rgba(incandescence(temperature - 260), 0.75 * hot))
    glow.addColorStop(1, rgba(incandescence(temperature - 260), 0))
    ctx.fillStyle = glow
    ctx.fillRect(fromX, holeY - pipeR, unit * 0.12, pipeR * 2)
  }

  // Rolling marks: short collar bands that show the pipe turning.
  ctx.strokeStyle = 'rgba(210, 215, 220, 0.5)'
  ctx.lineWidth = Math.max(1, scale)
  for (let x = fromX + unit * 0.16; x < width; x += unit * 0.14) {
    const v = Math.sin(rotation + x * 0.01) * pipeR
    if (Math.cos(rotation + x * 0.01) < 0) continue
    ctx.beginPath()
    ctx.moveTo(x - 3 * scale, holeY + v)
    ctx.lineTo(x + 3 * scale, holeY + v)
    ctx.stroke()
  }
}

interface PieceDraw {
  x: number
  y: number
  angle: number
  size: number
  geometry: Geometry
  piece: Piece
  temperature: number
  rim: number
  turn: number
  lit: number
  ring: number
}

function drawPiece(ctx: CanvasRenderingContext2D, d: PieceDraw): void {
  const g = d.geometry
  const R = g.radius
  const L = g.length
  if (R < 0.5) return
  for (let i = 0; i <= SAMPLES; i++) {
    profileScratch[i] = sampleProfile(g.profile, i / SAMPLES) * R
  }
  const rEnd = profileScratch[SAMPLES] ?? R
  const capRx = rEnd * g.cap

  // Local frame: u runs from the neck along the piece, v across it. The frame is
  // mirrored so that -v always faces up/left, towards the furnace light.
  const ax = Math.cos(d.angle)
  const ay = Math.sin(d.angle)
  ctx.save()
  ctx.translate(d.x, d.y)
  ctx.transform(ax * d.size, ay * d.size, ay * d.size, -ax * d.size, 0, 0)

  const outline = new Path2D()
  outline.moveTo(0, -(profileScratch[0] ?? R))
  for (let i = 1; i <= SAMPLES; i++) {
    outline.lineTo((i / SAMPLES) * L, -(profileScratch[i] ?? R))
  }
  outline.ellipse(
    L,
    0,
    Math.max(0.01, capRx),
    rEnd,
    0,
    -Math.PI / 2,
    Math.PI / 2,
  )
  for (let i = SAMPLES; i >= 0; i--) {
    outline.lineTo((i / SAMPLES) * L, profileScratch[i] ?? R)
  }
  outline.closePath()

  const glow = glowAmount(d.temperature)
  const hot = incandescence(d.temperature)
  const glass = d.piece.glass
  const deep = mix(glass, { r: 0, g: 0, b: 0 }, 0.55)
  const pale = mix(glass, { r: 255, g: 255, b: 255 }, 0.35)
  const bodyAlpha = 1 - 0.75 * glow

  // Glass body: dark at the edges where light crosses more glass, clear in the
  // middle.
  const body = ctx.createLinearGradient(0, -R, 0, R)
  body.addColorStop(0, rgba(deep, 0.95 * bodyAlpha))
  body.addColorStop(0.2, rgba(glass, 0.75 * bodyAlpha))
  body.addColorStop(0.45, rgba(pale, 0.45 * bodyAlpha))
  body.addColorStop(0.75, rgba(glass, 0.7 * bodyAlpha))
  body.addColorStop(1, rgba(deep, 0.95 * bodyAlpha))
  ctx.fillStyle = body
  ctx.fill(outline)

  // Frit canes twisting around the bubble. Far-side stripes show faintly
  // through the glass; near-side stripes are solid.
  if (d.piece.stripes > 0) {
    ctx.save()
    ctx.clip(outline)
    ctx.lineCap = 'round'
    const n = d.piece.stripes
    const frit = mix(d.piece.frit, hot, glow * 0.8)
    for (const front of [false, true]) {
      for (let k = 0; k < n; k++) {
        const base = d.turn + (k / n) * Math.PI * 2
        for (let i = 0; i < SAMPLES; i++) {
          const s0 = i / SAMPLES
          const s1 = (i + 1) / SAMPLES
          const a0 = base + d.piece.twist * s0
          const a1 = base + d.piece.twist * s1
          const facing = Math.cos((a0 + a1) / 2)
          if (front !== facing > 0) continue
          const r0 = profileScratch[i] ?? R
          const r1 = profileScratch[i + 1] ?? R
          ctx.strokeStyle = rgba(
            frit,
            front ? 0.88 * (0.45 + 0.55 * facing) : 0.22,
          )
          ctx.lineWidth = Math.max(0.6, ((r0 + r1) / 2) * (front ? 0.13 : 0.09))
          ctx.beginPath()
          ctx.moveTo(s0 * L, r0 * 0.94 * Math.sin(a0))
          ctx.lineTo(s1 * L, r1 * 0.94 * Math.sin(a1))
          ctx.stroke()
        }
      }
    }
    ctx.restore()
  }

  // Incandescence on top of everything, so the hot glass reads as light.
  if (glow > 0.005) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    const inner = ctx.createLinearGradient(0, -R, 0, R)
    inner.addColorStop(0, rgba(hot, 0.55 * glow))
    inner.addColorStop(
      0.5,
      rgba(mix(hot, { r: 255, g: 250, b: 230 }, 0.35), 0.95 * glow),
    )
    inner.addColorStop(1, rgba(hot, 0.55 * glow))
    ctx.fillStyle = inner
    ctx.shadowColor = rgba(hot, 0.8 * glow)
    ctx.shadowBlur = 26 * scale * glow * d.size
    ctx.fill(outline)
    ctx.restore()
  }

  // Specular streak and furnace reflection on the light-facing side.
  const lit = clamp(d.lit, 0, 1.4)
  ctx.lineCap = 'round'
  ctx.strokeStyle = `rgba(255, 245, 230, ${(0.32 + 0.25 * lit).toFixed(3)})`
  ctx.lineWidth = Math.max(0.6, R * 0.07)
  ctx.beginPath()
  for (let i = 4; i <= SAMPLES - 5; i++) {
    const u = (i / SAMPLES) * L
    const v = -(profileScratch[i] ?? R) * 0.62
    if (i === 4) ctx.moveTo(u, v)
    else ctx.lineTo(u, v)
  }
  ctx.stroke()
  const glint = ctx.createRadialGradient(
    L * 0.62,
    -R * 0.55,
    0,
    L * 0.62,
    -R * 0.55,
    R * 0.4,
  )
  glint.addColorStop(
    0,
    `rgba(255, 196, 140, ${(0.35 * lit + 0.25 * d.ring).toFixed(3)})`,
  )
  glint.addColorStop(1, 'rgba(255, 196, 140, 0)')
  ctx.fillStyle = glint
  ctx.fill(outline)

  // The ringing glow of a tapped piece.
  if (d.ring > 0.01) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.fillStyle = rgba(pale, 0.35 * d.ring)
    ctx.fill(outline)
    ctx.restore()
  }

  // Thin outline so cool glass reads against the dark room.
  ctx.strokeStyle = rgba(mix(pale, hot, glow), 0.35 + 0.3 * glow)
  ctx.lineWidth = Math.max(0.5, R * 0.025)
  ctx.stroke(outline)

  // Once cracked off the pipe the neck opens into a rim.
  if (d.rim > 0.01) {
    const r0 = profileScratch[0] ?? R
    ctx.fillStyle = rgba(deep, 0.9 * d.rim)
    ctx.beginPath()
    ctx.ellipse(0, 0, r0 * 0.32, r0, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = rgba(pale, 0.7 * d.rim)
    ctx.lineWidth = Math.max(0.6, r0 * 0.12)
    ctx.stroke()
  }
  ctx.restore()
}

function drawShelf(ctx: CanvasRenderingContext2D): void {
  shelf.forEach((item, index) => {
    const def = SHAPES[item.piece.shape]
    const R = item.piece.radius * unit
    const geo = shapeGeometry(def, R)
    geo.cap = 0.12
    const x = shelfSlotX(index)
    const top =
      shelfY -
      geo.length * shelfScale -
      R * 0.12 * shelfScale * (def.profile[9] ?? 1)
    const wob =
      item.ring > 0 ? Math.sin(item.wobble * 30) * 0.06 * item.ring : 0
    const distance = Math.hypot(x - holeX, shelfY - holeY)
    const lit = flicker * clamp(unit / (distance + unit * 0.3), 0.2, 1.2)

    // Faint shadow under the piece on the plank.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'
    ctx.beginPath()
    ctx.ellipse(
      x,
      shelfY + 1,
      R * shelfScale * 0.9,
      3 * scale,
      0,
      0,
      Math.PI * 2,
    )
    ctx.fill()

    drawPiece(ctx, {
      x,
      y: top,
      angle: Math.PI / 2 + wob,
      size: shelfScale,
      geometry: geo,
      piece: item.piece,
      temperature: AMBIENT_C,
      rim: 1,
      turn: index * 1.3,
      lit,
      ring: item.ring,
    })
  })
}

function drawPyrometer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
): void {
  const glow = glowAmount(temperature)
  const colour =
    glow > 0.05 ? incandescence(temperature) : { r: 170, g: 180, b: 190 }
  const fontSize = Math.max(10, Math.round(12 * scale))
  ctx.save()
  ctx.font = `${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillStyle = rgba(colour, 0.85)
  ctx.fillText(`${Math.round(temperature).toLocaleString('en-US')} °C`, x, y)
  if (Math.abs(temperature - 525) < 70 && phase === 'cool') {
    ctx.fillStyle = 'rgba(200, 190, 180, 0.6)'
    ctx.font = `${Math.max(9, Math.round(10 * scale))}px ui-monospace, SFMono-Regular, Menlo, monospace`
    ctx.fillText('draper point', x, y + fontSize * 1.3)
  }
  ctx.restore()
}

function drawScene(): void {
  if (!context) return
  const ctx = context
  ctx.clearRect(0, 0, width, height)
  if (backgroundCanvas) ctx.drawImage(backgroundCanvas, 0, 0, width, height)

  drawFurnaceGlow(ctx)
  drawRoomLight(ctx)
  drawShelf(ctx)

  // The working piece, or the finished piece flying to the shelf.
  const lit = flicker * 0.9
  if (phase === 'transfer') {
    const p = smooth(phaseT / PHASE_SECONDS.transfer)
    const slot = Math.min(shelf.length, shelfCapacity - 1)
    const tx = shelfSlotX(slot)
    const def = SHAPES[piece.shape]
    const shelfTop =
      shelfY -
      geometry.length * shelfScale -
      geometry.radius * 0.12 * shelfScale * (def.profile[9] ?? 1)
    const midX = (transferFrom.x + tx) / 2
    const midY = Math.min(transferFrom.y, shelfTop) - unit * 0.18
    const bx =
      (1 - p) * (1 - p) * transferFrom.x + 2 * (1 - p) * p * midX + p * p * tx
    const by =
      (1 - p) * (1 - p) * transferFrom.y +
      2 * (1 - p) * p * midY +
      p * p * shelfTop
    const geo: Geometry = {
      ...geometry,
      cap: lerp(SHAPES[piece.shape].cap, 0.12, p),
    }
    drawPipe(ctx, tipX)
    drawPiece(ctx, {
      x: bx,
      y: by,
      angle: lerp(Math.PI, Math.PI / 2, p),
      size: lerp(1, shelfScale, p),
      geometry: geo,
      piece,
      temperature,
      rim: p,
      turn: rotation * (1 - p),
      lit,
      ring: 0,
    })
  } else {
    const inHole =
      tipInHole() ||
      (phase === 'reheat' && tipX < holeX + holeR * 1.4 + geometry.length)
    ctx.save()
    if (inHole) {
      // Inside the furnace only the part in the mouth is visible.
      const clip = new Path2D()
      clip.rect(furnaceX1, 0, width - furnaceX1, height)
      clip.arc(holeX, holeY, holeR * 0.98, 0, Math.PI * 2)
      ctx.clip(clip, 'nonzero')
    }
    drawPiece(ctx, {
      x: tipX,
      y: holeY,
      angle: Math.PI,
      size: 1,
      geometry,
      piece,
      temperature,
      rim: 0,
      turn: rotation,
      lit,
      ring: 0,
    })
    ctx.restore()
    drawPipe(ctx, tipX)
    if (
      phase === 'marver' ||
      phase === 'finish' ||
      phase === 'cool' ||
      phase === 'blow'
    ) {
      const glow = glowAmount(temperature)
      if (glow > 0.02) {
        // Hot glass lights the steel table under it.
        const tableTop = holeY + unit * 0.13
        const cx = tipX - geometry.length * 0.5
        ctx.save()
        ctx.globalCompositeOperation = 'lighter'
        ctx.translate(cx, tableTop)
        ctx.scale(1, 0.2)
        const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, geometry.length)
        pool.addColorStop(0, rgba(incandescence(temperature), 0.45 * glow))
        pool.addColorStop(1, rgba(incandescence(temperature), 0))
        ctx.fillStyle = pool
        ctx.fillRect(
          -geometry.length,
          -geometry.length,
          geometry.length * 2,
          geometry.length * 2,
        )
        ctx.restore()
      }
    }
    if (breathing) {
      // A soft pulse along the pipe as the gaffer blows.
      const pulse = (clock * 1.6) % 1
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.25 * (1 - pulse)).toFixed(3)})`
      ctx.beginPath()
      ctx.arc(lerp(width, tipX, pulse), holeY, 3 * scale, 0, Math.PI * 2)
      ctx.fill()
    }
    if (phase !== 'gather' && !inHole) {
      drawPyrometer(
        ctx,
        tipX - geometry.length * 0.5,
        holeY + geometry.radius + 10 * scale,
      )
    }
  }

  drawHaze(ctx)
  drawSparks(ctx)
}

// --- Lifecycle ---------------------------------------------------------------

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
  pointerX = point ? point.x : -1
  pointerY = point ? point.y : -1
}

function handlePointerDown(event: PointerEvent): void {
  if (reducedMotion) return
  const point = canvasPoint(event)
  if (!point) return

  for (let i = 0; i < shelf.length; i++) {
    const item = shelf[i]
    if (!item) continue
    const def = SHAPES[item.piece.shape]
    const R = item.piece.radius * unit * shelfScale
    const h = R * def.aspect
    const x = shelfSlotX(i)
    if (
      Math.abs(point.x - x) < R * 1.1 &&
      point.y < shelfY + 4 * scale &&
      point.y > shelfY - h - R * 0.3
    ) {
      item.ring = 1
      item.wobble = 0
      return
    }
  }

  if (Math.hypot(point.x - holeX, point.y - holeY) < holeR * 1.3) {
    for (let i = 0; i < 26; i++) spawnSpark(holeX, holeY - holeR * 0.3, true)
    return
  }

  if (phase !== 'transfer') {
    const centre = pieceCentre()
    if (
      Math.abs(point.x - centre.x) < geometry.length * 0.7 + 12 * scale &&
      Math.abs(point.y - centre.y) < geometry.radius * 1.4 + 12 * scale
    ) {
      piece.fritIndex = (piece.fritIndex + 1) % FRIT_COLOURS.length
      piece.frit = FRIT_COLOURS[piece.fritIndex] ?? piece.frit
      piece.stripes = Math.max(4, piece.stripes)
    }
  }
}

function resetScene(): void {
  shelf.length = 0
  sparks.length = 0
  haze.length = 0
  let previous: Piece | null = null
  const prefill = Math.max(1, Math.floor(shelfCapacity * 0.6))
  for (let i = 0; i < prefill; i++) {
    const made = makePiece(previous)
    shelf.push({ piece: made, ring: 0, wobble: 0 })
    previous = made
  }
  piece = makePiece(previous)
  if (reducedMotion) {
    // A still frame: a piece freshly blown, still glowing cherry red.
    phase = 'finish'
    phaseT = 0
    temperature = 860
    tipX = workX
    geometry = shapeGeometry(SHAPES[piece.shape], piece.radius * unit)
  } else {
    phase = 'gather'
    phaseT = 0
    temperature = FURNACE_C - 10
    tipX = holeX + holeR * 0.35
    geometry = workGeometry()
  }
  clock = 0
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
  unit = Math.min(width, height * (portrait ? 1 : 1.15))
  scale = unit / 720
  floorY = height * (portrait ? 0.74 : 0.8)
  furnaceX1 = width * (portrait ? 0.3 : 0.24)
  furnaceY0 = floorY - unit * (portrait ? 0.58 : 0.62)
  holeR = unit * 0.07
  holeX = furnaceX1 - holeR * 1.6
  holeY = furnaceY0 + (floorY - furnaceY0) * 0.42
  // The longest piece must clear the furnace when the tip is at the bench.
  const longest = Math.max(
    ...SHAPE_NAMES.map((name) => SHAPES[name].size * 1.1 * SHAPES[name].aspect),
  )
  workX = Math.min(width * 0.86, furnaceX1 + unit * (longest + 0.07))
  // Leave room above the shelf for the tallest finished piece.
  shelfHeadroom = unit * longest * shelfScale
  shelfY = Math.max(
    Math.min(height * 0.3, holeY - unit * 0.2),
    shelfHeadroom + unit * 0.04,
  )
  shelfX0 = portrait ? width * 0.08 : furnaceX1 + unit * 0.12
  shelfX1 = width - unit * 0.05
  shelfSlot = unit * 0.13
  shelfCapacity = Math.max(2, Math.floor((shelfX1 - shelfX0) / shelfSlot))
  shelfSlot = (shelfX1 - shelfX0) / shelfCapacity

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
  shelf.length = 0
  sparks.length = 0
  haze.length = 0
})
</script>

<style scoped>
.glassblower-furnace {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
