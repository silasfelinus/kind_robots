<template>
  <canvas ref="canvasRef" class="penguin-huddle-blizzard" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// An emperor penguin colony riding out a polar-twilight blizzard on the sea
// ice. The birds pack into one tight huddle and the huddle behaves the way
// real ones do: the penguins on the windward rim slowly lose heat, peel off,
// waddle around the outside and press back in on the sheltered lee side, so
// the whole mass creeps downwind like a slow treadmill. Birds deep inside
// warm up and steam rises off their backs; the exposed rim grows white rime.
// Some parents carry a grey chick on their feet that peeks out when the
// group is warm. Snow streaks past on the gusts, spindrift snakes across the
// ice and, when the huddle drifts too far, the wind swings round and the
// rotation reverses. The pointer makes nearby birds lift their heads and look;
// a click in the sky swings the wind to blow from that side, a click on the
// huddle makes everyone shuffle and the chicks peek, and a click on open ice
// sends a straggler tobogganing in on its belly to join.

type PenguinState = 'huddle' | 'walk' | 'toboggan'

interface Penguin {
  x: number
  z: number
  vx: number
  vz: number
  heat: number
  state: PenguinState
  facing: number
  orbitDir: number
  walkTime: number
  phase: number
  look: number
  chick: boolean
  chickPeek: number
  size: number
  exposed: boolean
}

interface Flake {
  x: number
  y: number
  depth: number
  wobble: number
}

interface Wisp {
  x: number
  y: number
  len: number
  age: number
  life: number
  speed: number
}

interface Puff {
  x: number
  y: number
  r: number
  age: number
  life: number
}

const TWO_PI = Math.PI * 2
const PENGUIN_HEIGHT = 1.12
const SPACING = 0.5
const CAM_HEIGHT = 1.5
const BASE_COUNT = 38
const MAX_EXTRA = 10
const MAX_PUFFS = 90
const POINTER_MEMORY_MS = 2200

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

// Camera: a simple pinhole looking along +z over flat sea ice.
let focal = 1
let camDist = 9
let horizonY = 1
let centerX = 1

// Wind blows along (cos windAngle, sin windAngle) in ground coordinates.
let windAngle = 0.15
let windTarget = 0.15
let gustBoost = 0
let shuffleUntil = -1

const penguins: Penguin[] = []
const flakes: Flake[] = []
const wisps: Wisp[] = []
const puffs: Puff[] = []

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

function angleDelta(from: number, to: number): number {
  let d = (to - from) % TWO_PI
  if (d > Math.PI) d -= TWO_PI
  if (d < -Math.PI) d += TWO_PI
  return d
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

// ---------- projection ----------

function project(x: number, z: number): { sx: number; sy: number; s: number } {
  const depth = Math.max(0.5, z + camDist)
  const s = focal / depth
  return { sx: centerX + x * s, sy: horizonY + CAM_HEIGHT * s, s }
}

function groundPoint(px: number, py: number): { x: number; z: number } | null {
  if (py <= horizonY + 2) return null
  const depth = (CAM_HEIGHT * focal) / (py - horizonY)
  return { x: ((px - centerX) * depth) / focal, z: depth - camDist }
}

function windX(): number {
  return Math.cos(windAngle)
}

function windZ(): number {
  return Math.sin(windAngle)
}

function gust(t: number): number {
  return clamp(
    0.85 +
      0.35 * Math.sin(t * 0.21) +
      0.2 * Math.sin(t * 0.67 + 1.3) +
      gustBoost,
    0.35,
    2.2,
  )
}

// ---------- colony ----------

function makePenguin(x: number, z: number, state: PenguinState): Penguin {
  return {
    x,
    z,
    vx: 0,
    vz: 0,
    heat: 0.4 + random() * 0.5,
    state,
    facing: windAngle + (random() - 0.5) * 0.6,
    orbitDir: random() < 0.5 ? -1 : 1,
    walkTime: 0,
    phase: random() * TWO_PI,
    look: 0,
    chick: random() < 0.22,
    chickPeek: 0,
    size: 0.92 + random() * 0.16,
    exposed: false,
  }
}

function huddleCentre(): { x: number; z: number; n: number } {
  let x = 0
  let z = 0
  let n = 0
  for (const p of penguins) {
    if (p.state !== 'huddle') continue
    x += p.x
    z += p.z
    n += 1
  }
  if (n === 0) return { x: 0, z: 0, n: 0 }
  return { x: x / n, z: z / n, n }
}

function huddleRadius(n: number): number {
  return 0.27 * Math.sqrt(Math.max(1, n)) * (SPACING / 0.5)
}

function simulate(dt: number): void {
  if (dt <= 0) return
  clock += dt
  gustBoost = Math.max(0, gustBoost - dt * 0.25)
  const g = gust(clock)
  const centre = huddleCentre()
  const radius = huddleRadius(centre.n)

  // Keep the drifting huddle on stage: when it creeps too far downwind, the
  // weather swings round and the treadmill runs the other way.
  if (centre.x > 2.2 && Math.cos(windTarget) > 0) windTarget = Math.PI - 0.15
  if (centre.x < -2.2 && Math.cos(windTarget) < 0) windTarget = 0.15
  if (centre.z > 1.6)
    windTarget = Math.cos(windTarget) > 0 ? -0.35 : Math.PI + 0.35
  if (centre.z < -1.6)
    windTarget = Math.cos(windTarget) > 0 ? 0.35 : Math.PI - 0.35
  windAngle += angleDelta(windAngle, windTarget) * Math.min(1, dt * 0.18)

  const wx = windX()
  const wz = windZ()
  const walkers = penguins.filter((p) => p.state === 'walk').length
  const maxWalkers = Math.max(2, Math.round(penguins.length / 9))
  const groundPointer = pointerActive() ? groundPoint(pointerX, pointerY) : null
  const shuffling = clock < shuffleUntil

  for (const p of penguins) {
    // Exposure: does anyone shield this bird from the wind?
    let neighbours = 0
    let shield = 0
    for (const o of penguins) {
      if (o === p || o.state === 'toboggan') continue
      const dx = o.x - p.x
      const dz = o.z - p.z
      const d2 = dx * dx + dz * dz
      if (d2 > 0.81) continue
      neighbours += 1
      if (-(dx * wx + dz * wz) > 0.12) shield += 1
    }
    p.exposed = shield === 0

    if (p.state === 'huddle') {
      const warmth = neighbours >= 5 && !p.exposed ? 0.06 : 0
      const chill = p.exposed ? 0.05 * g : neighbours < 3 ? 0.03 * g : 0
      p.heat = clamp(p.heat + (warmth - chill) * dt, 0, 1)
      if (
        p.exposed &&
        p.heat < 0.32 &&
        walkers < maxWalkers &&
        random() < dt * 0.6
      ) {
        p.state = 'walk'
        p.walkTime = 0
        const cross = (p.x - centre.x) * wz - (p.z - centre.z) * wx
        p.orbitDir =
          Math.abs(cross) < 0.05 ? (random() < 0.5 ? -1 : 1) : Math.sign(cross)
      }
    } else if (p.state === 'walk') {
      p.heat = clamp(p.heat - 0.02 * g * dt, 0, 1)
    } else {
      p.heat = clamp(p.heat - 0.01 * dt, 0, 1)
    }

    let tx = 0
    let tz = 0
    if (p.state === 'huddle') {
      const dx = centre.x - p.x
      const dz = centre.z - p.z
      const d = Math.hypot(dx, dz) || 1
      // Lee-side birds push in hardest; everyone creeps a little downwind.
      const lee = clamp(-(dx * wx + dz * wz) / d, 0, 1)
      const pull = 0.12 + 0.22 * lee
      tx = (dx / d) * pull * Math.min(1, d) + wx * 0.03
      tz = (dz / d) * pull * Math.min(1, d) + wz * 0.03
      if (shuffling) {
        tx += Math.sin(clock * 9 + p.phase) * 0.12
        tz += Math.cos(clock * 7 + p.phase) * 0.06
      }
      const turn = angleDelta(p.facing, windAngle + Math.sin(p.phase) * 0.35)
      p.facing += turn * Math.min(1, dt * 0.6)
    } else if (p.state === 'walk') {
      p.walkTime += dt
      const rx = p.x - centre.x
      const rz = p.z - centre.z
      const r = Math.hypot(rx, rz) || 1
      const ux = rx / r
      const uz = rz / r
      const ring = radius + 0.38
      const tangentX = -uz * p.orbitDir
      const tangentZ = ux * p.orbitDir
      // Turn the tangent so it always heads towards the sheltered side.
      const towardsLee = tangentX * wx + tangentZ * wz
      const dir = towardsLee < 0 ? -1 : 1
      const speed = 0.32
      tx = tangentX * dir * speed + ux * (ring - r) * 0.9
      tz = tangentZ * dir * speed + uz * (ring - r) * 0.9
      const onLee = ux * wx + uz * wz > 0.82
      if ((onLee && p.walkTime > 1.5) || p.walkTime > 40) {
        p.state = 'huddle'
      }
    } else {
      const dx = centre.x - p.x
      const dz = centre.z - p.z
      const d = Math.hypot(dx, dz) || 1
      tx = (dx / d) * 1.1
      tz = (dz / d) * 1.1
      if (d < radius + 0.7) {
        p.state = 'walk'
        p.walkTime = 0
        p.vx *= 0.3
        p.vz *= 0.3
      }
      if (random() < dt * 30) {
        const at = project(p.x, p.z)
        if (puffs.length < MAX_PUFFS)
          puffs.push({
            x: at.sx - (dx / d) * at.s * 0.5,
            y: at.sy - at.s * 0.08,
            r: at.s * (0.05 + random() * 0.06),
            age: 0,
            life: 0.6,
          })
      }
    }

    const ease = Math.min(1, dt * (p.state === 'toboggan' ? 1.5 : 3))
    p.vx += (tx - p.vx) * ease
    p.vz += (tz - p.vz) * ease
    p.x += p.vx * dt
    p.z += p.vz * dt
    const moving = Math.hypot(p.vx, p.vz)
    if (p.state !== 'huddle' && moving > 0.05) {
      const heading = Math.atan2(p.vz, p.vx)
      p.facing += angleDelta(p.facing, heading) * Math.min(1, dt * 4)
    }
    p.phase += dt * (p.state === 'walk' ? 7 : 1 + moving * 4)

    // Curiosity: birds near the pointer lift their heads.
    let wantLook = 0
    if (groundPointer) {
      const d = Math.hypot(groundPointer.x - p.x, groundPointer.z - p.z)
      wantLook = clamp(1.6 - d, 0, 1)
    }
    if (shuffling) wantLook = Math.max(wantLook, 0.6)
    p.look += (wantLook - p.look) * Math.min(1, dt * 3)

    const peek = p.chick && p.state === 'huddle' && (p.heat > 0.7 || shuffling)
    p.chickPeek += ((peek ? 1 : 0) - p.chickPeek) * Math.min(1, dt * 1.5)

    // Steam off warm backs.
    if (
      p.state === 'huddle' &&
      p.heat > 0.72 &&
      puffs.length < MAX_PUFFS &&
      random() < dt * 0.35
    ) {
      const at = project(p.x, p.z)
      puffs.push({
        x: at.sx,
        y: at.sy - at.s * PENGUIN_HEIGHT * p.size * 0.9,
        r: at.s * 0.12,
        age: 0,
        life: 2.4 + random() * 1.4,
      })
    }
  }

  // Positional separation keeps the packing tight but not overlapping.
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < penguins.length; i += 1) {
      const a = penguins[i]
      if (!a || a.state === 'toboggan') continue
      for (let j = i + 1; j < penguins.length; j += 1) {
        const b = penguins[j]
        if (!b || b.state === 'toboggan') continue
        const dx = b.x - a.x
        const dz = b.z - a.z
        const d2 = dx * dx + dz * dz
        const min = SPACING * (a.size + b.size) * 0.5
        if (d2 >= min * min || d2 === 0) continue
        const d = Math.sqrt(d2)
        const push = (min - d) * 0.5
        const nx = dx / d
        const nz = dz / d
        a.x -= nx * push
        a.z -= nz * push
        b.x += nx * push
        b.z += nz * push
      }
    }
  }

  updateWeather(dt, g)
}

function updateWeather(dt: number, g: number): void {
  const wx = windX()
  const scale = Math.min(width, height) / 800
  for (const f of flakes) {
    const sp = 0.4 + f.depth
    f.x += wx * (180 + 340 * f.depth) * g * scale * dt
    f.y +=
      (50 + 80 * f.depth) * scale * dt +
      Math.sin(clock * 3 + f.wobble) * 20 * scale * dt * sp
    if (f.x > width + 20) f.x -= width + 40
    if (f.x < -20) f.x += width + 40
    if (f.y > height + 10) {
      f.y = -10
      f.x = random() * width
    }
  }
  for (let i = wisps.length - 1; i >= 0; i -= 1) {
    const w = wisps[i]
    if (!w) continue
    w.age += dt
    w.x += wx * w.speed * g * dt
    if (w.age > w.life) wisps.splice(i, 1)
  }
  const wantWisps = Math.round(18 * g)
  if (wisps.length < wantWisps && random() < dt * 6) {
    const y = lerp(horizonY + 8, height, Math.pow(random(), 0.7))
    const near = (y - horizonY) / Math.max(1, height - horizonY)
    wisps.push({
      x: wx > 0 ? -random() * width * 0.3 : width + random() * width * 0.3,
      y,
      len: (80 + random() * 220) * (0.4 + near) * scale,
      age: 0,
      life: 4 + random() * 4,
      speed: (160 + random() * 200) * (0.4 + near) * scale,
    })
  }
  for (let i = puffs.length - 1; i >= 0; i -= 1) {
    const p = puffs[i]
    if (!p) continue
    p.age += dt
    p.x += wx * 40 * g * scale * dt
    p.y -= 14 * scale * dt
    p.r += 10 * scale * dt
    if (p.age > p.life) puffs.splice(i, 1)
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

  const sky = g.createLinearGradient(0, 0, 0, horizonY)
  sky.addColorStop(0, '#070b22')
  sky.addColorStop(0.45, '#1b2a5c')
  sky.addColorStop(0.78, '#5b5a8f')
  sky.addColorStop(0.93, '#c78a9c')
  sky.addColorStop(1, '#f1bf9a')
  g.fillStyle = sky
  g.fillRect(0, 0, width, horizonY + 1)

  // Stars thin out towards the twilight glow.
  for (let i = 0; i < 160; i += 1) {
    const y = Math.pow(random(), 1.8) * horizonY * 0.7
    g.globalAlpha = (1 - y / (horizonY * 0.7)) * (0.3 + random() * 0.6)
    g.fillStyle = '#e8ecff'
    g.fillRect(random() * width, y, 1.2, 1.2)
  }
  g.globalAlpha = 1

  // Faint aurora curtains.
  for (let band = 0; band < 3; band += 1) {
    const baseY = horizonY * (0.18 + band * 0.1)
    const amp = horizonY * 0.06
    for (let x = 0; x < width; x += 3) {
      const t = x / width
      const y =
        baseY +
        Math.sin(t * 5 + band * 1.7) * amp +
        Math.sin(t * 13 + band) * amp * 0.3
      const h = horizonY * (0.12 + 0.08 * Math.sin(t * 9 + band * 2))
      const grad = g.createLinearGradient(0, y - h, 0, y)
      const a = 0.05 + 0.05 * Math.max(0, Math.sin(t * 7 + band * 2.3))
      grad.addColorStop(0, 'rgba(120, 255, 190, 0)')
      grad.addColorStop(1, `rgba(120, 255, 190, ${a.toFixed(3)})`)
      g.fillStyle = grad
      g.fillRect(x, y - h, 3, h)
    }
  }

  // Low glow where the sun sits just below the horizon.
  const sunX = width * 0.72
  const glow = g.createRadialGradient(
    sunX,
    horizonY,
    0,
    sunX,
    horizonY,
    width * 0.5,
  )
  glow.addColorStop(0, 'rgba(255, 196, 150, 0.55)')
  glow.addColorStop(1, 'rgba(255, 196, 150, 0)')
  g.fillStyle = glow
  g.fillRect(0, 0, width, horizonY + 1)

  // Distant tabular bergs and an ice-shelf front.
  g.fillStyle = '#8d93bf'
  g.beginPath()
  g.moveTo(0, horizonY)
  let x = 0
  while (x < width) {
    const w = (40 + random() * 160) * (width / 1200)
    const h =
      random() < 0.35 ? (6 + random() * 18) * (height / 900) : 1 + random() * 3
    g.lineTo(x + w * 0.05, horizonY - h)
    g.lineTo(x + w * 0.95, horizonY - h)
    g.lineTo(x + w, horizonY)
    x += w + random() * 60
    g.lineTo(x, horizonY)
  }
  g.lineTo(width, horizonY)
  g.closePath()
  g.fill()
  g.fillStyle = 'rgba(255, 214, 190, 0.35)'
  g.fillRect(0, horizonY - 1, width, 1)

  const ice = g.createLinearGradient(0, horizonY, 0, height)
  ice.addColorStop(0, '#b9b6d6')
  ice.addColorStop(0.25, '#cdd3ea')
  ice.addColorStop(1, '#e9eef9')
  g.fillStyle = ice
  g.fillRect(0, horizonY, width, height - horizonY)

  // Sastrugi: wind-carved ridges, foreshortened by distance.
  g.lineCap = 'round'
  for (let i = 0; i < 90; i += 1) {
    const t = Math.pow(random(), 1.6)
    const y = horizonY + 4 + t * (height - horizonY)
    const len = (30 + random() * 120) * (0.2 + t * 1.4) * (width / 1200)
    const sx = random() * width
    g.strokeStyle = `rgba(120, 128, 180, ${(0.08 + t * 0.14).toFixed(3)})`
    g.lineWidth = 0.6 + t * 1.6
    g.beginPath()
    g.moveTo(sx, y)
    g.quadraticCurveTo(sx + len * 0.5, y - 2 - t * 5, sx + len, y + 1)
    g.stroke()
    g.strokeStyle = `rgba(255, 255, 255, ${(0.2 + t * 0.3).toFixed(3)})`
    g.lineWidth = 0.5 + t
    g.beginPath()
    g.moveTo(sx + 2, y - 1.5)
    g.quadraticCurveTo(sx + len * 0.5, y - 3 - t * 5, sx + len - 2, y)
    g.stroke()
  }
  backgroundCanvas = canvas
}

function drawPenguin(g: CanvasRenderingContext2D, p: Penguin): void {
  const at = project(p.x, p.z)
  const h = PENGUIN_HEIGHT * p.size * at.s
  if (h < 2) return
  const fx = Math.cos(p.facing)
  const fz = Math.sin(p.facing)
  const front = clamp(-fz, 0, 1)
  const side = fx >= 0 ? 1 : -1

  // Shadow on the ice.
  g.fillStyle = 'rgba(70, 70, 120, 0.22)'
  g.beginPath()
  g.ellipse(at.sx + h * 0.06, at.sy, h * 0.3, h * 0.07, 0, 0, TWO_PI)
  g.fill()

  if (p.state === 'toboggan') {
    drawToboggan(g, p, at.sx, at.sy, h, fx)
    return
  }

  const waddle =
    p.state === 'walk'
      ? Math.sin(p.phase) * 0.09
      : Math.sin(p.phase * 0.5) * 0.015
  const tuck =
    p.state === 'huddle'
      ? clamp(1 - p.look, 0, 1) * clamp(1.1 - p.heat, 0.3, 1)
      : 0
  g.save()
  g.translate(at.sx, at.sy)
  g.rotate(waddle)

  // Body: broad low belly tapering to narrow shoulders.
  const body = new Path2D()
  const lean = fx * h * 0.03
  body.moveTo(-h * 0.12, -h * 0.01)
  body.bezierCurveTo(
    -h * 0.21 + lean,
    -h * 0.1,
    -h * 0.21 + lean,
    -h * 0.44,
    -h * 0.13,
    -h * 0.64,
  )
  body.bezierCurveTo(-h * 0.09, -h * 0.76, -h * 0.05, -h * 0.8, 0, -h * 0.8)
  body.bezierCurveTo(
    h * 0.05,
    -h * 0.8,
    h * 0.09,
    -h * 0.76,
    h * 0.13,
    -h * 0.64,
  )
  body.bezierCurveTo(
    h * 0.21 + lean,
    -h * 0.44,
    h * 0.21 + lean,
    -h * 0.1,
    h * 0.12,
    -h * 0.01,
  )
  body.quadraticCurveTo(0, h * 0.03, -h * 0.12, -h * 0.01)
  body.closePath()
  const bodyGrad = g.createLinearGradient(-h * 0.2, 0, h * 0.2, 0)
  bodyGrad.addColorStop(0, '#2a3450')
  bodyGrad.addColorStop(0.5, '#141a2b')
  bodyGrad.addColorStop(1, '#222a40')
  g.fillStyle = bodyGrad
  g.fill(body)

  // Belly: full when facing us, a crescent in profile, hidden from behind.
  if (fz < 0.55) {
    const bellyW = h * (0.06 + 0.11 * front)
    const bellyX = fx * h * 0.13 * (1 - front * 0.85)
    const belly = g.createLinearGradient(0, -h * 0.7, 0, -h * 0.05)
    belly.addColorStop(0, '#f6cf6a')
    belly.addColorStop(0.22, '#fbf1d8')
    belly.addColorStop(1, '#f1eee8')
    g.save()
    g.clip(body)
    g.fillStyle = belly
    g.beginPath()
    g.ellipse(bellyX, -h * 0.34, bellyW, h * 0.34, 0, 0, TWO_PI)
    g.fill()
    g.restore()
  }

  // Flipper.
  g.fillStyle = '#10141f'
  g.beginPath()
  g.ellipse(
    -side * h * 0.14 * (1 - front * 0.4),
    -h * 0.42,
    h * 0.05,
    h * 0.2,
    side * 0.18,
    0,
    TWO_PI,
  )
  g.fill()

  // Chick on the parent's feet, peeking out from the brood pouch.
  if (p.chick && p.chickPeek > 0.05 && fz < 0.4) {
    const cx = fx * h * 0.1
    const cy = -h * 0.07 - p.chickPeek * h * 0.06
    const cr = h * 0.085
    g.globalAlpha = clamp(p.chickPeek * 1.3, 0, 1)
    g.fillStyle = '#a7a9b3'
    g.beginPath()
    g.arc(cx, cy, cr, 0, TWO_PI)
    g.fill()
    g.fillStyle = '#1a1d26'
    g.beginPath()
    g.arc(cx + fx * cr * 0.2, cy - cr * 0.9, cr * 0.62, 0, TWO_PI)
    g.fill()
    g.fillStyle = '#f2f2f4'
    g.beginPath()
    g.ellipse(
      cx + fx * cr * 0.25,
      cy - cr * 0.85,
      cr * 0.42,
      cr * 0.32,
      0,
      0,
      TWO_PI,
    )
    g.fill()
    g.fillStyle = '#111'
    g.beginPath()
    g.arc(cx + fx * cr * 0.25 - cr * 0.15, cy - cr * 0.9, cr * 0.07, 0, TWO_PI)
    g.arc(cx + fx * cr * 0.25 + cr * 0.15, cy - cr * 0.9, cr * 0.07, 0, TWO_PI)
    g.fill()
    g.globalAlpha = 1
  }

  // Head: tucked into the shoulders in the huddle, raised when curious.
  const hx = fx * h * 0.05
  const hy = -h * (0.86 - tuck * 0.09)
  const hr = h * 0.105
  g.fillStyle = '#121725'
  g.beginPath()
  g.arc(hx, hy, hr, 0, TWO_PI)
  g.fill()

  // Golden ear patches.
  if (fz < 0.85) {
    g.fillStyle = '#f2a43a'
    if (front > 0.6) {
      for (const s of [-1, 1]) {
        g.beginPath()
        g.ellipse(
          hx + s * hr * 0.75,
          hy + hr * 0.35,
          hr * 0.28,
          hr * 0.42,
          s * 0.4,
          0,
          TWO_PI,
        )
        g.fill()
      }
    } else {
      g.beginPath()
      g.ellipse(
        hx - fx * hr * 0.15,
        hy + hr * 0.3,
        hr * 0.32,
        hr * 0.48,
        -fx * 0.5,
        0,
        TWO_PI,
      )
      g.fill()
    }
  }

  // Long, slightly decurved bill with an orange stripe.
  if (fz < 0.7) {
    const lift = (p.look - tuck) * 0.25
    const bx = hx + fx * hr * 0.8
    const by = hy + hr * 0.15
    const len = hr * (0.7 + 1.0 * Math.abs(fx))
    const ex = bx + fx * len
    const ey = by + hr * 0.35 - lift * hr
    g.strokeStyle = '#151820'
    g.lineWidth = Math.max(1, hr * 0.28)
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo(bx, by)
    g.quadraticCurveTo(bx + fx * len * 0.6, by - hr * 0.05, ex, ey)
    g.stroke()
    g.strokeStyle = '#e98a5b'
    g.lineWidth = Math.max(0.6, hr * 0.1)
    g.beginPath()
    g.moveTo(bx + fx * len * 0.1, by + hr * 0.1)
    g.lineTo(bx + fx * len * 0.65, by + hr * 0.18 - lift * hr * 0.5)
    g.stroke()
  }

  // Rime on cold backs and heads.
  const frost = clamp((0.55 - p.heat) / 0.55, 0, 1)
  if (frost > 0.02) {
    g.save()
    g.clip(body)
    const rime = g.createLinearGradient(0, -h * 0.82, 0, -h * 0.55)
    rime.addColorStop(0, `rgba(236, 243, 255, ${(frost * 0.6).toFixed(3)})`)
    rime.addColorStop(1, 'rgba(236, 243, 255, 0)')
    g.fillStyle = rime
    g.fillRect(-h * 0.3, -h * 0.85, h * 0.6, h * 0.3)
    g.restore()
    g.fillStyle = `rgba(236, 243, 255, ${(frost * 0.55).toFixed(3)})`
    g.beginPath()
    g.arc(hx, hy, hr, Math.PI * 1.1, Math.PI * 1.9)
    g.closePath()
    g.fill()
  }
  g.restore()
}

function drawToboggan(
  g: CanvasRenderingContext2D,
  p: Penguin,
  sx: number,
  sy: number,
  h: number,
  fx: number,
): void {
  const dir = fx >= 0 ? 1 : -1
  g.save()
  g.translate(sx, sy - h * 0.12)
  g.scale(dir, 1)
  g.fillStyle = '#141a2b'
  g.beginPath()
  g.ellipse(0, 0, h * 0.42, h * 0.13, -0.05, 0, TWO_PI)
  g.fill()
  g.fillStyle = '#f4f1ea'
  g.beginPath()
  g.ellipse(h * 0.02, h * 0.05, h * 0.34, h * 0.07, -0.05, 0, TWO_PI)
  g.fill()
  g.fillStyle = '#121725'
  g.beginPath()
  g.arc(h * 0.42, -h * 0.03, h * 0.11, 0, TWO_PI)
  g.fill()
  g.fillStyle = '#f2a43a'
  g.beginPath()
  g.ellipse(h * 0.39, h * 0.0, h * 0.035, h * 0.05, 0, 0, TWO_PI)
  g.fill()
  g.strokeStyle = '#151820'
  g.lineWidth = Math.max(1, h * 0.03)
  g.beginPath()
  g.moveTo(h * 0.5, -h * 0.02)
  g.lineTo(h * 0.66, h * 0.02)
  g.stroke()
  // Flippers paddling the ice.
  const paddle = Math.sin(p.phase * 2) * 0.5
  g.fillStyle = '#10141f'
  g.beginPath()
  g.ellipse(h * 0.08, h * 0.08, h * 0.04, h * 0.16, 0.9 + paddle, 0, TWO_PI)
  g.fill()
  g.restore()
}

function drawScene(): void {
  const g = context
  if (!g) return
  if (backgroundCanvas) g.drawImage(backgroundCanvas, 0, 0, width, height)
  const gs = gust(clock)
  const wx = windX()

  // Spindrift ribbons hugging the ice.
  for (const w of wisps) {
    const fade = Math.sin(clamp(w.age / w.life, 0, 1) * Math.PI)
    g.strokeStyle = `rgba(255, 255, 255, ${(0.16 * fade).toFixed(3)})`
    g.lineWidth = 1 + ((w.y - horizonY) / Math.max(1, height - horizonY)) * 3
    g.beginPath()
    g.moveTo(w.x, w.y)
    g.bezierCurveTo(
      w.x - wx * w.len * 0.3,
      w.y - 3 + Math.sin(clock * 2 + w.x * 0.01) * 3,
      w.x - wx * w.len * 0.6,
      w.y + 3,
      w.x - wx * w.len,
      w.y,
    )
    g.stroke()
  }

  // Far birds first.
  const order = penguins.slice().sort((a, b) => b.z - a.z)
  for (const p of order) drawPenguin(g, p)

  for (const p of puffs) {
    const t = p.age / p.life
    g.fillStyle = `rgba(245, 246, 255, ${(0.09 * Math.sin(t * Math.PI)).toFixed(3)})`
    g.beginPath()
    g.arc(p.x, p.y, p.r, 0, TWO_PI)
    g.fill()
  }

  // Blowing snow, streaked along the wind.
  const scale = Math.min(width, height) / 800
  g.lineCap = 'round'
  for (const f of flakes) {
    const len = (4 + 18 * f.depth) * gs * scale
    g.strokeStyle = `rgba(255, 255, 255, ${(0.25 + 0.55 * f.depth).toFixed(3)})`
    g.lineWidth = 0.6 + f.depth * 1.8 * Math.max(0.7, scale)
    g.beginPath()
    g.moveTo(f.x, f.y)
    g.lineTo(f.x - wx * len, f.y - len * 0.18)
    g.stroke()
  }

  // A whiteout veil that thickens on the big gusts.
  const veil = clamp((gs - 1.1) * 0.12, 0, 0.14)
  if (veil > 0.005) {
    g.fillStyle = `rgba(235, 240, 255, ${veil.toFixed(3)})`
    g.fillRect(0, 0, width, height)
  }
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
  const ground = groundPoint(point.x, point.y)
  if (!ground) {
    // Sky: the wind swings round to blow from the clicked side.
    windTarget = point.x < centerX ? 0.2 : Math.PI - 0.2
    gustBoost = 0.9
    return
  }
  const centre = huddleCentre()
  const radius = huddleRadius(centre.n)
  if (Math.hypot(ground.x - centre.x, ground.z - centre.z) < radius + 0.45) {
    shuffleUntil = clock + 2.2
    for (const p of penguins)
      if (p.chick) p.chickPeek = Math.max(p.chickPeek, 0.4)
    return
  }
  if (penguins.length >= BASE_COUNT + MAX_EXTRA) return
  const x = clamp(ground.x, -9, 9)
  const z = clamp(ground.z, -4, 6)
  const straggler = makePenguin(x, z, 'toboggan')
  straggler.heat = 0.35
  straggler.facing = Math.atan2(centre.z - z, centre.x - x)
  straggler.vx = Math.cos(straggler.facing) * 0.8
  straggler.vz = Math.sin(straggler.facing) * 0.8
  penguins.push(straggler)
}

// ---------- lifecycle ----------

function resetScene(): void {
  seedState = 20261207
  clock = 0
  windAngle = 0.15
  windTarget = 0.15
  gustBoost = 0
  shuffleUntil = -1
  penguins.length = 0
  wisps.length = 0
  puffs.length = 0
  flakes.length = 0
  // Seed a rough hexagonal packing; the simulation settles it.
  let placed = 0
  for (let ring = 0; placed < BASE_COUNT; ring += 1) {
    const count = ring === 0 ? 1 : ring * 6
    for (let k = 0; k < count && placed < BASE_COUNT; k += 1) {
      const a = (k / count) * TWO_PI + ring * 0.3
      const r = ring * SPACING * 0.95
      penguins.push(
        makePenguin(
          Math.cos(a) * r + (random() - 0.5) * 0.08,
          Math.sin(a) * r,
          'huddle',
        ),
      )
      placed += 1
    }
  }
  const flakeCount = clamp(Math.round((width * height) / 4200), 120, 420)
  for (let i = 0; i < flakeCount; i += 1) {
    flakes.push({
      x: random() * width,
      y: random() * height,
      depth: Math.pow(random(), 1.6),
      wobble: random() * TWO_PI,
    })
  }
  // Reduced motion settles on a moment with the treadmill under way.
  const seconds = reducedMotion ? 40 : 12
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

  // Frame the huddle at roughly 45% of the width, its feet in the lower third.
  centerX = width / 2
  focal = Math.min(width * 1.3, height * 2.4)
  camDist = clamp(
    Math.max(
      (3.4 * focal) / Math.max(1, width * (width < height ? 0.72 : 0.36)),
      (PENGUIN_HEIGHT * focal) / Math.max(1, height * 0.2),
    ),
    6,
    24,
  )
  const footDrop = (CAM_HEIGHT * focal) / camDist
  horizonY = clamp(height * 0.86 - footDrop, height * 0.3, height * 0.62)
  seedState = 7122026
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
  penguins.length = 0
  flakes.length = 0
  wisps.length = 0
  puffs.length = 0
})
</script>

<style scoped>
.penguin-huddle-blizzard {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
