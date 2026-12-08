<template>
  <canvas ref="canvasRef" class="beaver-pond-dusk" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A beaver family working a mountain pond at autumn dusk. On the near bank a
// stand of golden aspens waits; a beaver sits up against one trunk and gnaws,
// chips flying, until the hourglass notch gives and the tree creaks over into
// the water with a splash. The rest of the family swims out, each one leaving
// a widening V-shaped wake on the mirror-still water, tows a leafy branch back
// across the pond and dives at the stick-and-mud lodge to add it to the winter
// food cache piling up beside it. Stumps sprout new suckers that grow back
// into saplings, so the work never ends. The pointer makes nearby beavers stop
// and look up; a click on the water makes the closest one slap its tail in
// alarm so the whole family dives, a click on the bank sets a beaver to work on
// the nearest aspen (or hurries a half-cut one over), and a click in the sky
// sends a skein of geese honking south past the moon.

type BeaverState = 'swim' | 'dive' | 'lodge' | 'walk' | 'gnaw'
type TreeState = 'stand' | 'falling' | 'down' | 'stump' | 'growing'
type Goal = 'idle' | 'branch' | 'lodge' | 'tree'

interface Tree {
  x: number
  y: number
  height: number
  notch: number
  state: TreeState
  angle: number
  angVel: number
  timer: number
  growth: number
  sway: number
  gnawer: Beaver | null
}

interface Branch {
  x: number
  y: number
  angle: number
  len: number
  bob: number
  taken: boolean
}

interface Beaver {
  x: number
  y: number
  heading: number
  state: BeaverState
  goal: Goal
  tx: number
  ty: number
  timer: number
  look: number
  phase: number
  size: number
  carry: Branch | null
  tree: Tree | null
  branch: Branch | null
  wakeTimer: number
  pause: number
}

interface Wake {
  x: number
  y: number
  nx: number
  ny: number
  age: number
  life: number
  s: number
}

interface Ripple {
  x: number
  y: number
  age: number
  life: number
  max: number
  strength: number
}

interface Speck {
  x: number
  y: number
  vx: number
  vy: number
  age: number
  life: number
  floor: number
  kind: 'drop' | 'chip' | 'leaf'
}

interface Skein {
  x: number
  y: number
  vx: number
  count: number
  phase: number
}

const TWO_PI = Math.PI * 2
const BEAVER_COUNT = 4
const MAX_BRANCHES = 18
const MAX_SPECKS = 160
const MAX_CACHE = 16
const POINTER_MEMORY_MS = 2200
const TREE_SLOTS = [0.14, 0.36, 0.58, 0.84] as const
const BEAVER_SCALE = 2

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
let bankFar = 0.86
let bankSpread = 0.24
let lodgeX = 1
let lodgeY = 1
let lodgeR = 1
let moonX = 1
let moonY = 1
let cache = 4
let cacheTimer = 0
let alarmUntil = -1

const trees: Tree[] = []
const branches: Branch[] = []
const beavers: Beaver[] = []
const wakes: Wake[] = []
const ripples: Ripple[] = []
const specks: Speck[] = []
const skeins: Skein[] = []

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

// ---------- geometry ----------

function depthT(y: number): number {
  return clamp((y - horizonY) / Math.max(1, height - horizonY), 0, 1)
}

// On-screen size multiplier for something standing at screen row y.
function depthScale(y: number): number {
  return (0.45 + 1.05 * depthT(y)) * unit
}

// Screen x where the pond meets the near (right-hand) bank at row y.
function shoreX(y: number): number {
  return width * (bankFar - bankSpread * depthT(y))
}

function onWater(x: number, y: number): boolean {
  return y > horizonY + 4 && x < shoreX(y) - 2
}

function nearLodge(x: number, y: number, pad: number): boolean {
  return (
    Math.hypot(
      (x - lodgeX) / (lodgeR + pad),
      ((y - lodgeY) * 2.6) / (lodgeR + pad),
    ) < 1
  )
}

// ---------- spawning ----------

function addRipple(x: number, y: number, max: number, strength = 1): void {
  if (ripples.length > 60) ripples.shift()
  ripples.push({ x, y, age: 0, life: 1.6 + strength * 0.8, max, strength })
}

function addSpeck(
  x: number,
  y: number,
  vx: number,
  vy: number,
  kind: Speck['kind'],
  floor: number,
): void {
  if (specks.length >= MAX_SPECKS) specks.shift()
  specks.push({ x, y, vx, vy, age: 0, life: 0.9 + random() * 0.8, floor, kind })
}

function splash(x: number, y: number, power: number): void {
  const s = depthScale(y)
  addRipple(x, y, 60 * s * power, power)
  addRipple(x, y, 34 * s * power, power * 0.6)
  const n = Math.round(10 * power)
  for (let i = 0; i < n; i += 1) {
    addSpeck(
      x + (random() - 0.5) * 10 * s,
      y,
      (random() - 0.5) * 90 * s,
      -(60 + random() * 120) * s * power,
      'drop',
      y,
    )
  }
}

function makeTree(slot: number, k: number): Tree {
  const y = horizonY + (height - horizonY) * (0.08 + slot * 0.86)
  const s = depthScale(y)
  const x = shoreX(y) + (34 + k * 22) * s
  return {
    x,
    y,
    height: (190 + random() * 60) * s,
    notch: 0,
    state: 'stand',
    angle: 0,
    angVel: 0,
    timer: 0,
    growth: 1,
    sway: random() * TWO_PI,
    gnawer: null,
  }
}

function makeBeaver(x: number, y: number, size: number): Beaver {
  return {
    x,
    y,
    heading: random() * TWO_PI,
    state: 'swim',
    goal: 'idle',
    tx: x,
    ty: y,
    timer: 0,
    look: 0,
    phase: random() * TWO_PI,
    size,
    carry: null,
    tree: null,
    branch: null,
    wakeTimer: 0,
    pause: 0,
  }
}

function fellTree(tree: Tree): void {
  tree.state = 'falling'
  tree.angVel = 0.05
  const b = tree.gnawer
  if (b) {
    b.tree = null
    if (b.state === 'swim') {
      assignGoal(b)
    } else {
      b.goal = 'idle'
      b.state = 'walk'
      b.tx = shoreX(b.y) - 10 * depthScale(b.y)
      b.ty = b.y
    }
  }
  tree.gnawer = null
}

function treeLanded(tree: Tree): void {
  tree.state = 'down'
  tree.timer = 0
  const s = depthScale(tree.y)
  const len = tree.height * tree.growth
  splash(tree.x - len * 0.75, tree.y + 4 * s, 1.6)
  for (let i = 0; i < 18; i += 1) {
    addSpeck(
      tree.x - len * (0.5 + random() * 0.5),
      tree.y - random() * 20 * s,
      (random() - 0.5) * 60 * s,
      -(20 + random() * 50) * s,
      'leaf',
      tree.y + (random() - 0.2) * 14 * s,
    )
  }
  const count = 3 + Math.floor(random() * 3)
  for (let i = 0; i < count && branches.length < MAX_BRANCHES; i += 1) {
    const along = 0.45 + (i / count) * 0.5 + random() * 0.05
    const bx = clamp(tree.x - len * along, width * 0.05, shoreX(tree.y) - 8 * s)
    branches.push({
      x: bx,
      y: tree.y + (random() - 0.5) * 22 * s,
      angle: (random() - 0.5) * 0.9,
      len: (50 + random() * 30) * s,
      bob: random() * TWO_PI,
      taken: false,
    })
  }
}

// ---------- behaviour ----------

function assignGoal(b: Beaver): void {
  b.goal = 'idle'
  b.branch = null
  // Fetch the nearest loose branch first.
  let best: Branch | null = null
  let bestD = Infinity
  for (const br of branches) {
    if (br.taken) continue
    if (beavers.some((o) => o !== b && o.branch === br)) continue
    const d = Math.hypot(br.x - b.x, br.y - b.y)
    if (d < bestD) {
      bestD = d
      best = br
    }
  }
  if (best) {
    b.goal = 'branch'
    b.branch = best
    b.tx = best.x
    b.ty = best.y
    return
  }
  // Otherwise go and work on a standing aspen nobody is cutting.
  const gnawing = beavers.filter((o) => o.tree).length
  if (gnawing < 2 && b.size > 0.8) {
    const choices = trees.filter(
      (t) => t.state === 'stand' && !t.gnawer && t.growth >= 1,
    )
    if (choices.length > 0) {
      const tree = choices[Math.floor(random() * choices.length)]
      if (tree) {
        sendToTree(b, tree)
        return
      }
    }
  }
  // Loaf near the lodge.
  const a = random() * TWO_PI
  b.tx = clamp(
    lodgeX + lodgeR * 1.4 + Math.cos(a) * lodgeR * 1.6,
    width * 0.05,
    shoreX(lodgeY) - 30,
  )
  b.ty = clamp(lodgeY + Math.sin(a) * lodgeR * 0.8, horizonY + 20, height - 10)
  b.timer = 4 + random() * 5
}

function sendToTree(b: Beaver, tree: Tree): void {
  b.goal = 'tree'
  b.tree = tree
  tree.gnawer = b
  b.tx = shoreX(tree.y) - 10 * depthScale(tree.y)
  b.ty = tree.y
}

function steer(b: Beaver, dt: number, speed: number): number {
  const dx = b.tx - b.x
  const dy = (b.ty - b.y) * 1.8
  const dist = Math.hypot(dx, dy)
  const want = Math.atan2(dy, dx)
  b.heading += angleDelta(b.heading, want) * Math.min(1, dt * 2.4)
  const s = depthScale(b.y)
  const v =
    speed * s * (b.pause > 0 ? 0.15 : 1) * clamp(dist / (20 * s), 0.3, 1)
  b.x += Math.cos(b.heading) * v * dt
  b.y += (Math.sin(b.heading) * v * dt) / 1.8
  return dist
}

function surface(b: Beaver): void {
  b.state = 'swim'
  addRipple(b.x, b.y, 26 * depthScale(b.y), 0.6)
}

function updateBeaver(
  b: Beaver,
  dt: number,
  pointer: { x: number; y: number } | null,
): void {
  b.pause = Math.max(0, b.pause - dt)
  let targetLook = 0
  if (pointer && b.state !== 'dive' && b.state !== 'lodge') {
    const d = Math.hypot(pointer.x - b.x, pointer.y - b.y)
    if (d < 130 * unit) {
      targetLook = 1
      b.pause = Math.max(b.pause, 0.4)
    }
  }
  if (clock < alarmUntil && b.state === 'gnaw') targetLook = 1
  b.look = lerp(b.look, targetLook, Math.min(1, dt * 4))
  const s = depthScale(b.y)

  if (b.state === 'lodge') {
    b.timer -= dt
    if (b.timer <= 0) {
      b.x = lodgeX + lodgeR * 1.05
      b.y = lodgeY + 4 * s
      b.heading = 0.3
      surface(b)
      assignGoal(b)
    }
    return
  }

  if (b.state === 'dive') {
    b.timer -= dt
    const left = steer(b, dt, 44)
    if (random() < dt * 5) addSpeck(b.x, b.y, 0, -6 * s, 'drop', b.y)
    if (b.timer <= 0) {
      if (b.goal === 'lodge' && left < 14 * s) {
        enterLodge(b)
      } else {
        surface(b)
      }
    }
    return
  }

  if (b.state === 'gnaw') {
    const tree = b.tree
    if (!tree || tree.state !== 'stand') {
      b.state = 'walk'
      b.tree = null
      b.tx = shoreX(b.y) - 10 * s
      b.ty = b.y
      return
    }
    if (b.look < 0.5) {
      tree.notch = Math.min(1, tree.notch + dt * 0.022)
      if (random() < dt * 9) {
        addSpeck(
          tree.x + 4 * s,
          tree.y - 30 * depthScale(tree.y),
          (10 + random() * 50) * s,
          -(30 + random() * 50) * s,
          'chip',
          tree.y + random() * 6 * s,
        )
      }
    }
    if (tree.notch >= 1) fellTree(tree)
    return
  }

  if (b.state === 'walk') {
    const dx = b.tx - b.x
    const dy = b.ty - b.y
    const d = Math.hypot(dx, dy)
    const v = 22 * s * (b.pause > 0 ? 0.1 : 1)
    if (d > 1) {
      b.heading = Math.atan2(dy, dx)
      b.x += (dx / d) * Math.min(d, v * dt)
      b.y += (dy / d) * Math.min(d, v * dt)
    }
    if (d < 2) {
      if (b.tree && b.tree.state === 'stand' && b.x > shoreX(b.y)) {
        b.state = 'gnaw'
        b.heading = Math.PI
      } else if (b.x <= shoreX(b.y)) {
        b.state = 'swim'
        addRipple(b.x, b.y, 22 * s, 0.5)
        assignGoal(b)
      } else {
        // Climbed out at the bank; head for the trunk.
        if (b.tree) {
          b.tx = b.tree.x + 24 * depthScale(b.tree.y)
          b.ty = b.tree.y + 2
        } else {
          b.tx = shoreX(b.y) - 10 * s
        }
      }
    }
    return
  }

  // Swimming on the surface.
  if (b.goal === 'branch' && b.branch) {
    if (b.branch.taken) assignGoal(b)
    else {
      b.tx = b.branch.x
      b.ty = b.branch.y
    }
  }
  const dist = steer(b, dt, b.carry ? 30 : 38)
  b.wakeTimer -= dt
  if (b.wakeTimer <= 0 && b.pause <= 0) {
    b.wakeTimer = 0.11
    wakes.push({
      x: b.x - Math.cos(b.heading) * 12 * BEAVER_SCALE * s,
      y: b.y + 1,
      nx: -Math.sin(b.heading),
      ny: Math.cos(b.heading) * 0.35,
      age: 0,
      life: 3.2,
      s: s * 1.6,
    })
  }
  if (b.carry) {
    b.carry.x = b.x + Math.cos(b.heading) * 10 * BEAVER_SCALE * s
    b.carry.y = b.y + 1
    b.carry.angle =
      Math.atan2(Math.sin(b.heading) * 0.4, Math.cos(b.heading)) +
      (Math.PI / 2) * 0.9
  }
  if (dist > 8 * s) return
  if (b.goal === 'branch' && b.branch) {
    b.branch.taken = true
    b.carry = b.branch
    b.branch = null
    b.goal = 'lodge'
    b.tx = lodgeX + lodgeR * 1.05
    b.ty = lodgeY + 4 * s
  } else if (b.goal === 'lodge') {
    b.state = 'dive'
    b.timer = 0.6
    addRipple(b.x, b.y, 30 * s, 0.8)
  } else if (b.goal === 'tree' && b.tree) {
    b.state = 'walk'
    b.tx = b.tree.x + 24 * depthScale(b.tree.y)
    b.ty = b.tree.y + 2
  } else {
    b.timer -= dt
    if (b.timer <= 0) {
      if (random() < 0.35) {
        b.goal = 'lodge'
        b.tx = lodgeX + lodgeR * 1.05
        b.ty = lodgeY + 4 * s
      } else assignGoal(b)
    }
  }
}

function enterLodge(b: Beaver): void {
  b.state = 'lodge'
  b.timer = 3 + random() * 4
  b.goal = 'idle'
  if (b.carry) {
    const idx = branches.indexOf(b.carry)
    if (idx >= 0) branches.splice(idx, 1)
    b.carry = null
    cache = Math.min(MAX_CACHE, cache + 1)
  }
}

function tailSlap(x: number, y: number): void {
  let best: Beaver | null = null
  let bestD = Infinity
  for (const b of beavers) {
    if (b.state !== 'swim') continue
    const d = Math.hypot(b.x - x, b.y - y)
    if (d < bestD) {
      bestD = d
      best = b
    }
  }
  if (best)
    splash(
      best.x - Math.cos(best.heading) * 14 * depthScale(best.y),
      best.y,
      1.3,
    )
  else splash(x, y, 0.6)
  alarmUntil = clock + 2.5
  for (const b of beavers) {
    if (b.state !== 'swim') continue
    b.state = 'dive'
    b.timer = 2.5 + random() * 3
    addRipple(b.x, b.y, 24 * depthScale(b.y), 0.6)
  }
}

function simulate(dt: number): void {
  if (dt <= 0) return
  clock += dt
  const pointer = pointerActive() ? { x: pointerX, y: pointerY } : null

  for (const tree of trees) {
    if (tree.state === 'falling') {
      tree.angVel += dt * (0.4 + Math.abs(tree.angle) * 3.2)
      tree.angle -= tree.angVel * dt
      if (tree.angle <= -1.42) {
        tree.angle = -1.42
        treeLanded(tree)
      }
    } else if (tree.state === 'down') {
      tree.timer += dt
      if (tree.timer > 9) {
        tree.state = 'stump'
        tree.timer = 0
      }
    } else if (tree.state === 'stump') {
      tree.timer += dt
      if (tree.timer > 14) {
        tree.state = 'growing'
        tree.growth = 0.08
        tree.angle = 0
        tree.notch = 0
      }
    } else if (tree.state === 'growing') {
      tree.growth = Math.min(1, tree.growth + dt * 0.035)
      if (tree.growth >= 1) tree.state = 'stand'
    }
  }

  for (const b of beavers) updateBeaver(b, dt, pointer)

  // Loose branches drift slowly with the faint inflow towards the lodge.
  for (const br of branches) {
    if (br.taken) continue
    br.bob += dt
    const dx = lodgeX - br.x
    if (Math.abs(dx) > lodgeR * 2.2) br.x += Math.sign(dx) * dt * 1.5 * unit
    br.x = Math.min(br.x, shoreX(br.y) - 6)
  }

  cacheTimer += dt
  if (cacheTimer > 24) {
    cacheTimer = 0
    if (cache > 5) cache -= 1
  }

  for (let i = wakes.length - 1; i >= 0; i -= 1) {
    const w = wakes[i]
    if (!w) continue
    w.age += dt
    if (w.age >= w.life) wakes.splice(i, 1)
  }
  for (let i = ripples.length - 1; i >= 0; i -= 1) {
    const r = ripples[i]
    if (!r) continue
    r.age += dt
    if (r.age >= r.life) ripples.splice(i, 1)
  }
  for (let i = specks.length - 1; i >= 0; i -= 1) {
    const p = specks[i]
    if (!p) continue
    p.age += dt
    if (p.kind === 'leaf') {
      p.vy += 40 * unit * dt
      p.vx += Math.sin(clock * 3 + i) * 20 * unit * dt
      p.vy = Math.min(p.vy, 30 * unit)
    } else p.vy += 320 * unit * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    if (p.y >= p.floor && p.vy > 0) {
      if (p.kind === 'drop') {
        specks.splice(i, 1)
        continue
      }
      p.y = p.floor
      p.vx *= 0.6
      p.vy = 0
      p.life = Math.max(p.life, 3)
    }
    if (p.age >= p.life + (p.kind === 'drop' ? 0 : 2)) specks.splice(i, 1)
  }
  for (let i = skeins.length - 1; i >= 0; i -= 1) {
    const k = skeins[i]
    if (!k) continue
    k.x += k.vx * dt
    k.phase += dt * 6
    if (k.x < -260 * unit || k.x > width + 260 * unit) skeins.splice(i, 1)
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
  sky.addColorStop(0, '#1b1d45')
  sky.addColorStop(0.42, '#4a3a72')
  sky.addColorStop(0.72, '#b75f73')
  sky.addColorStop(0.9, '#ec9a5c')
  sky.addColorStop(1, '#f7c47a')
  g.fillStyle = sky
  g.fillRect(0, 0, width, horizonY + 1)

  for (let i = 0; i < 90; i += 1) {
    const y = Math.pow(random(), 2) * horizonY * 0.45
    g.globalAlpha = (1 - y / (horizonY * 0.45)) * (0.25 + random() * 0.6)
    g.fillStyle = '#fdf6e6'
    g.fillRect(random() * width, y, 1.1, 1.1)
  }
  g.globalAlpha = 1

  // Rising moon with a soft halo.
  const mr = 16 * unit
  const halo = g.createRadialGradient(
    moonX,
    moonY,
    mr * 0.5,
    moonX,
    moonY,
    mr * 5,
  )
  halo.addColorStop(0, 'rgba(255, 236, 200, 0.35)')
  halo.addColorStop(1, 'rgba(255, 236, 200, 0)')
  g.fillStyle = halo
  g.fillRect(moonX - mr * 5, moonY - mr * 5, mr * 10, mr * 10)
  g.fillStyle = '#fff1d6'
  g.beginPath()
  g.arc(moonX, moonY, mr, 0, TWO_PI)
  g.fill()

  // Distant ridges.
  const ridges: [string, number, number][] = [
    ['#6b4a77', 0.62, 0.11],
    ['#4b3a63', 0.78, 0.07],
  ]
  for (const [color, base, amp] of ridges) {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(0, horizonY)
    for (let x = 0; x <= width; x += 8) {
      const t = x / width
      const y =
        horizonY * base -
        horizonY *
          amp *
          (Math.sin(t * 4.2 + base * 9) * 0.6 +
            Math.sin(t * 11 + base) * 0.25 +
            0.4)
      g.lineTo(x, y)
    }
    g.lineTo(width, horizonY)
    g.closePath()
    g.fill()
  }

  // Far-shore conifers, plus their mirrored reflections.
  const pines: [number, number][] = []
  for (let x = -10; x < width + 10; x += 5 + random() * 9) {
    pines.push([x, (18 + random() * 34) * unit])
  }
  for (const [x, h] of pines) {
    g.fillStyle = '#23203a'
    g.beginPath()
    g.moveTo(x, horizonY - h)
    g.lineTo(x - h * 0.22, horizonY + 1)
    g.lineTo(x + h * 0.22, horizonY + 1)
    g.closePath()
    g.fill()
  }

  // Water mirrors the sky, darkening towards the viewer.
  const water = g.createLinearGradient(0, horizonY, 0, height)
  water.addColorStop(0, '#d98a62')
  water.addColorStop(0.18, '#8d5571')
  water.addColorStop(0.55, '#3c3157')
  water.addColorStop(1, '#1a1a33')
  g.fillStyle = water
  g.fillRect(0, horizonY, width, height - horizonY)

  g.globalAlpha = 0.45
  for (const [x, h] of pines) {
    g.fillStyle = '#2a2240'
    g.beginPath()
    g.moveTo(x, horizonY + h * 0.8)
    g.lineTo(x - h * 0.22, horizonY)
    g.lineTo(x + h * 0.22, horizonY)
    g.closePath()
    g.fill()
  }
  g.globalAlpha = 1

  // Near bank: grass, a mud lip and scattered fallen leaves.
  g.fillStyle = '#3a2e2a'
  g.beginPath()
  g.moveTo(shoreX(horizonY) - 4, horizonY)
  for (let y = horizonY; y <= height; y += 6) {
    g.lineTo(shoreX(y) - 4 - Math.sin(y * 0.05) * 3 * depthScale(y), y)
  }
  g.lineTo(width, height)
  g.lineTo(width, horizonY)
  g.closePath()
  g.fill()
  const grass = g.createLinearGradient(0, horizonY, 0, height)
  grass.addColorStop(0, '#5d5a3a')
  grass.addColorStop(1, '#3d3a24')
  g.fillStyle = grass
  g.beginPath()
  g.moveTo(shoreX(horizonY) + 4, horizonY)
  for (let y = horizonY; y <= height; y += 6) {
    g.lineTo(shoreX(y) + 6 * depthScale(y) + Math.sin(y * 0.07) * 3, y)
  }
  g.lineTo(width, height)
  g.lineTo(width, horizonY)
  g.closePath()
  g.fill()
  for (let i = 0; i < 160; i += 1) {
    const y = horizonY + Math.pow(random(), 0.8) * (height - horizonY)
    const x = shoreX(y) + 8 * depthScale(y) + random() * (width - shoreX(y))
    const s = depthScale(y)
    g.fillStyle = random() < 0.5 ? '#d9a13b' : '#b8642f'
    g.globalAlpha = 0.7
    g.beginPath()
    g.ellipse(x, y, 3 * s, 1.4 * s, random() * Math.PI, 0, TWO_PI)
    g.fill()
  }
  g.globalAlpha = 1

  backgroundCanvas = canvas
}

function drawWater(g: CanvasRenderingContext2D): void {
  // Moon glitter and slow surface sheen.
  for (let i = 0; i < 26; i += 1) {
    const t = i / 26
    const y = horizonY + 6 + t * t * (height - horizonY) * 0.7
    const s = depthScale(y)
    const w =
      (10 + 40 * t) * unit * (0.6 + 0.4 * Math.sin(clock * 1.3 + i * 1.7))
    const x = moonX + Math.sin(clock * 0.7 + i * 2.1) * 6 * s
    if (x > shoreX(y) - 4) continue
    g.strokeStyle = `rgba(255, 236, 200, ${(0.28 * (1 - t)).toFixed(3)})`
    g.lineWidth = Math.max(0.8, 1.6 * s)
    g.beginPath()
    g.moveTo(x - w / 2, y)
    g.lineTo(x + w / 2, y)
    g.stroke()
  }
  for (let i = 0; i < 18; i += 1) {
    const y =
      horizonY + 10 + ((i * 53.7 + clock * 3) % (height - horizonY - 10))
    const s = depthScale(y)
    const x0 = ((i * 211.3 + clock * 6 * s) % (width * 0.9)) - 40
    const len = 60 * s
    if (x0 + len > shoreX(y)) continue
    g.strokeStyle = 'rgba(255, 210, 190, 0.07)'
    g.lineWidth = 1
    g.beginPath()
    g.moveTo(x0, y)
    g.lineTo(x0 + len, y)
    g.stroke()
  }

  for (const w of wakes) {
    const t = w.age / w.life
    const spread = (6 + w.age * 26) * w.s
    const a = 0.32 * (1 - t)
    g.strokeStyle = `rgba(255, 228, 205, ${a.toFixed(3)})`
    g.lineWidth = Math.max(0.6, 1.3 * w.s)
    for (const side of [-1, 1]) {
      const cx = w.x + w.nx * spread * side
      const cy = w.y + w.ny * spread * side
      if (!onWater(cx, cy)) continue
      g.beginPath()
      g.moveTo(cx - w.ny * 5 * w.s - w.nx * 3 * w.s * side, cy + w.nx * 2 * w.s)
      g.lineTo(cx + w.ny * 5 * w.s + w.nx * 3 * w.s * side, cy - w.nx * 2 * w.s)
      g.stroke()
    }
  }

  for (const r of ripples) {
    const t = r.age / r.life
    const rad = r.max * (0.15 + 0.85 * Math.sqrt(t))
    g.strokeStyle = `rgba(255, 232, 214, ${(0.4 * r.strength * (1 - t)).toFixed(3)})`
    g.lineWidth = Math.max(0.7, 1.5 * depthScale(r.y))
    g.beginPath()
    g.ellipse(r.x, r.y, rad, rad * 0.3, 0, 0, TWO_PI)
    g.stroke()
  }
}

function drawLodge(g: CanvasRenderingContext2D): void {
  const r = lodgeR
  // Reflection.
  g.globalAlpha = 0.3
  g.fillStyle = '#2b1c18'
  g.beginPath()
  g.ellipse(lodgeX, lodgeY, r, r * 0.5, 0, 0, Math.PI)
  g.fill()
  g.globalAlpha = 1
  const mound = g.createLinearGradient(0, lodgeY - r * 0.75, 0, lodgeY)
  mound.addColorStop(0, '#6a4a35')
  mound.addColorStop(1, '#3a281f')
  g.fillStyle = mound
  g.beginPath()
  g.ellipse(lodgeX, lodgeY, r, r * 0.72, 0, Math.PI, TWO_PI)
  g.fill()
  // Sticks woven over the mud.
  const prev = seedState
  seedState = 4242
  g.lineCap = 'round'
  for (let i = 0; i < 46; i += 1) {
    const a = Math.PI + random() * Math.PI
    const rr = Math.sqrt(random()) * 0.92
    const x = lodgeX + Math.cos(a) * r * rr
    const y = lodgeY + Math.sin(a) * r * 0.72 * rr
    const ang = (random() - 0.5) * 1.6
    const len = (14 + random() * 22) * unit
    g.strokeStyle = random() < 0.5 ? '#8a6446' : '#55392a'
    g.lineWidth = (1.5 + random() * 2) * unit
    g.beginPath()
    g.moveTo(x - Math.cos(ang) * len * 0.5, y - Math.sin(ang) * len * 0.5)
    g.lineTo(x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5)
    g.stroke()
  }
  // Winter food cache: sticks poking from the water beside the lodge.
  for (let i = 0; i < cache; i += 1) {
    const x = lodgeX - r * 1.05 - (i % 6) * 10 * unit + random() * 4 * unit
    const y = lodgeY + 2 * unit + Math.floor(i / 6) * 7 * unit
    const tilt = -0.5 + random() * 1.0
    const len = (26 + random() * 18) * unit
    g.strokeStyle = random() < 0.5 ? '#9b7552' : '#6d4b33'
    g.lineWidth = 2.8 * unit
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + Math.sin(tilt) * len, y - Math.cos(tilt) * len)
    g.stroke()
    if (i > cache - 4) {
      g.fillStyle = '#e0a83c'
      g.beginPath()
      g.arc(
        x + Math.sin(tilt) * len,
        y - Math.cos(tilt) * len,
        2.4 * unit,
        0,
        TWO_PI,
      )
      g.fill()
    }
  }
  seedState = prev
  g.lineCap = 'butt'
  // Waterline.
  g.strokeStyle = 'rgba(255, 220, 190, 0.25)'
  g.lineWidth = 1
  g.beginPath()
  g.ellipse(lodgeX, lodgeY, r * 1.02, r * 0.12, 0, 0, TWO_PI)
  g.stroke()
}

function drawBranch(
  g: CanvasRenderingContext2D,
  br: Branch,
  held: boolean,
): void {
  const s = depthScale(br.y)
  const bob = held ? 0 : Math.sin(clock * 1.4 + br.bob) * 1.2 * s
  g.save()
  g.translate(br.x, br.y + bob)
  g.rotate(held ? br.angle : br.angle * 0.3)
  g.strokeStyle = '#c9b38a'
  g.lineWidth = Math.max(1, 2.6 * s)
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(-br.len / 2, 0)
  g.lineTo(br.len / 2, 0)
  g.moveTo(br.len * 0.1, 0)
  g.lineTo(br.len * 0.3, -br.len * 0.18)
  g.stroke()
  g.fillStyle = '#e8b13d'
  for (let i = 0; i < 5; i += 1) {
    const px = br.len * (0.12 + i * 0.09)
    const py =
      -br.len * 0.06 * (i % 2 === 0 ? 1 : -1) - (i > 2 ? br.len * 0.12 : 0)
    g.beginPath()
    g.ellipse(px, py, 3.2 * s, 2.2 * s, i, 0, TWO_PI)
    g.fill()
  }
  g.restore()
  g.lineCap = 'butt'
}

function drawTree(g: CanvasRenderingContext2D, tree: Tree): void {
  const s = depthScale(tree.y)
  const trunkW = 9 * s * Math.max(0.35, tree.growth)
  if (
    tree.state === 'stump' ||
    tree.state === 'growing' ||
    tree.state === 'down'
  ) {
    // Pointed beaver-cut stump.
    g.fillStyle = '#d8cfbd'
    g.beginPath()
    g.moveTo(tree.x - (9 * s) / 2, tree.y)
    g.lineTo(tree.x - (9 * s) / 2, tree.y - 24 * s)
    g.lineTo(tree.x, tree.y - 31 * s)
    g.lineTo(tree.x + (9 * s) / 2, tree.y - 25 * s)
    g.lineTo(tree.x + (9 * s) / 2, tree.y)
    g.closePath()
    g.fill()
    g.fillStyle = '#e7c48c'
    g.fillRect(tree.x - 3 * s, tree.y - 27 * s, 6 * s, 2 * s)
  }
  if (tree.state === 'down') {
    // The felled trunk lying out across the water, settling lower.
    const len = tree.height
    const sink = Math.min(1, tree.timer / 9)
    g.globalAlpha = 1 - sink * 0.85
    g.strokeStyle = '#dcd3c2'
    g.lineWidth = trunkW
    g.beginPath()
    g.moveTo(tree.x - 6 * s, tree.y - 6 * s)
    g.lineTo(tree.x - len * 0.95, tree.y + 2 * s)
    g.stroke()
    // Its crown, still golden, spread on the water and being stripped.
    const leaves = Math.round(12 * (1 - sink))
    for (let i = 0; i < leaves; i += 1) {
      const along = 0.62 + (i / 12) * 0.36
      g.fillStyle = i % 2 === 0 ? '#f2c443' : '#e09a2c'
      g.beginPath()
      g.ellipse(
        tree.x - len * along,
        tree.y + Math.sin(i * 2.3) * 9 * s,
        len * 0.06,
        len * 0.025,
        0,
        0,
        TWO_PI,
      )
      g.fill()
    }
    g.globalAlpha = 1
    return
  }
  if (tree.state === 'stump') return

  const h = tree.height * tree.growth
  const sway = Math.sin(clock * 0.8 + tree.sway) * 0.015
  g.save()
  g.translate(tree.x, tree.y - (tree.state === 'falling' ? 28 * s : 0))
  g.rotate(
    tree.angle +
      (tree.state === 'stand' || tree.state === 'growing' ? sway : 0),
  )
  // Pale aspen trunk with dark eye-marks.
  g.fillStyle = '#e6dfd0'
  g.beginPath()
  g.moveTo(-trunkW / 2, 0)
  g.lineTo(-trunkW * 0.25, -h)
  g.lineTo(trunkW * 0.25, -h)
  g.lineTo(trunkW / 2, 0)
  g.closePath()
  g.fill()
  g.fillStyle = '#3b3530'
  for (let i = 1; i < 6; i += 1) {
    const y = -h * (i / 7)
    g.fillRect(-trunkW * 0.35, y, trunkW * 0.4, 1.3 * s)
  }
  // Hourglass notch being chewed through.
  if (tree.notch > 0 && tree.state === 'stand') {
    const depth = trunkW * 0.48 * tree.notch
    const ny = -15 * BEAVER_SCALE * s
    g.fillStyle = '#e8c186'
    g.beginPath()
    g.moveTo(-trunkW / 2, ny - 7 * s)
    g.lineTo(-trunkW / 2 + depth, ny)
    g.lineTo(-trunkW / 2, ny + 6 * s)
    g.closePath()
    g.fill()
    g.beginPath()
    g.moveTo(trunkW / 2, ny - 7 * s)
    g.lineTo(trunkW / 2 - depth, ny)
    g.lineTo(trunkW / 2, ny + 6 * s)
    g.closePath()
    g.fill()
  }
  // Golden canopy of trembling leaf clusters.
  const prev = seedState
  seedState = Math.round(tree.sway * 1000) + 7
  const crownY = -h * 0.78
  const crownR = h * 0.2
  for (let i = 0; i < 16; i += 1) {
    const a = random() * TWO_PI
    const rr = Math.sqrt(random()) * crownR
    const x = Math.cos(a) * rr * 0.75
    const y = crownY + Math.sin(a) * rr * 1.1
    const flutter = Math.sin(clock * 5 + i * 1.3 + tree.sway) * 1.2 * s
    g.fillStyle = i % 3 === 0 ? '#f2c443' : i % 3 === 1 ? '#e09a2c' : '#f6dd73'
    g.globalAlpha = 0.9
    g.beginPath()
    g.ellipse(x + flutter, y, crownR * 0.36, crownR * 0.3, a, 0, TWO_PI)
    g.fill()
  }
  g.globalAlpha = 1
  seedState = prev
  g.restore()
  if (tree.state === 'falling') {
    // The stump left behind as it goes over.
    g.fillStyle = '#d8cfbd'
    g.fillRect(tree.x - (9 * s) / 2, tree.y - 28 * s, 9 * s, 28 * s)
  }
}

function drawBeaver(g: CanvasRenderingContext2D, b: Beaver): void {
  if (b.state === 'lodge') return
  const s = depthScale(b.y) * b.size * BEAVER_SCALE
  if (b.state === 'dive') return
  const dir = Math.cos(b.heading) >= 0 ? 1 : -1
  g.save()
  g.translate(b.x, b.y)
  g.scale(dir, 1)
  const fur = '#6b4128'
  const furDark = '#4a2b1a'
  if (b.state === 'swim') {
    const bob = Math.sin(clock * 3 + b.phase) * 0.8 * s
    // Back hump and head breaking the surface.
    g.fillStyle = furDark
    g.beginPath()
    g.ellipse(-6 * s, bob, 13 * s, 4.5 * s, 0, Math.PI, TWO_PI)
    g.fill()
    const lift = b.look * 4 * s
    g.fillStyle = fur
    g.beginPath()
    g.ellipse(
      8 * s,
      bob - 2 * s - lift,
      6.5 * s,
      4.6 * s,
      -0.1 - b.look * 0.3,
      0,
      TWO_PI,
    )
    g.fill()
    g.fillStyle = furDark
    g.beginPath()
    g.arc(6 * s, bob - 6.2 * s - lift, 1.6 * s, 0, TWO_PI)
    g.fill()
    g.fillStyle = '#1c120c'
    g.beginPath()
    g.arc(12.6 * s, bob - 3 * s - lift, 1.3 * s, 0, TWO_PI)
    g.fill()
    g.fillStyle = '#f1e6d6'
    g.fillRect(9.5 * s, bob - 4.2 * s - lift, 1 * s, 1 * s)
    // Waterline glint.
    g.strokeStyle = 'rgba(255, 228, 205, 0.45)'
    g.lineWidth = Math.max(0.6, 1 * s)
    g.beginPath()
    g.moveTo(-20 * s, bob + 0.5)
    g.lineTo(14 * s, bob + 0.5)
    g.stroke()
  } else if (b.state === 'walk') {
    const step = Math.sin(clock * 9 + b.phase) * 1.5 * s
    g.fillStyle = '#2d221e'
    g.beginPath()
    g.ellipse(-16 * s, -1.5 * s, 8 * s, 2.6 * s, 0.1, 0, TWO_PI)
    g.fill()
    g.fillStyle = fur
    g.beginPath()
    g.ellipse(-2 * s, -8 * s + step * 0.3, 11 * s, 7.5 * s, 0, 0, TWO_PI)
    g.fill()
    g.beginPath()
    g.ellipse(9 * s, -9 * s, 5.5 * s, 4.5 * s, 0.1, 0, TWO_PI)
    g.fill()
    g.fillStyle = furDark
    g.fillRect(-6 * s + step, -2 * s, 3 * s, 2.5 * s)
    g.fillRect(4 * s - step, -2 * s, 3 * s, 2.5 * s)
    g.fillStyle = '#1c120c'
    g.beginPath()
    g.arc(11 * s, -10.5 * s, 1.1 * s, 0, TWO_PI)
    g.fill()
  } else {
    // Gnawing: sat up on the tail against the trunk, jaw working.
    const chew = b.look > 0.5 ? 0 : Math.sin(clock * 16 + b.phase) * 1.2 * s
    g.fillStyle = '#2d221e'
    g.beginPath()
    g.ellipse(-12 * s, -1.5 * s, 9 * s, 2.8 * s, 0, 0, TWO_PI)
    g.fill()
    g.fillStyle = fur
    g.beginPath()
    g.ellipse(-2 * s, -8 * s, 8 * s, 8.5 * s, 0.25, 0, TWO_PI)
    g.fill()
    const lift = b.look * 4 * s
    g.beginPath()
    g.ellipse(
      4 * s + chew * 0.4,
      -15 * s - lift,
      5.5 * s,
      5 * s,
      0.2,
      0,
      TWO_PI,
    )
    g.fill()
    g.fillStyle = furDark
    g.beginPath()
    g.arc(1 * s, -19.5 * s - lift, 1.5 * s, 0, TWO_PI)
    g.fill()
    g.fillRect(3 * s, -9 * s, 4 * s, 2.5 * s)
    g.fillStyle = '#1c120c'
    g.beginPath()
    g.arc(6 * s, -16.5 * s - lift, 1.1 * s, 0, TWO_PI)
    g.fill()
    g.fillStyle = '#f29a3c'
    g.fillRect(8.4 * s + chew * 0.4, -13.4 * s - lift, 1.3 * s, 2 * s)
  }
  g.restore()
}

function drawSkein(g: CanvasRenderingContext2D, k: Skein): void {
  const dir = Math.sign(k.vx) || 1
  g.strokeStyle = 'rgba(30, 24, 48, 0.85)'
  g.lineWidth = Math.max(1, 1.4 * unit)
  for (let i = 0; i < k.count; i += 1) {
    const row = Math.ceil(i / 2)
    const side = i % 2 === 0 ? 1 : -1
    const x = k.x - dir * row * 18 * unit
    const y = k.y + side * row * 9 * unit
    const flap = Math.sin(k.phase + i * 0.7) * 4 * unit
    g.beginPath()
    g.moveTo(x - 7 * unit, y - flap)
    g.lineTo(x, y)
    g.lineTo(x + 7 * unit, y - flap)
    g.stroke()
  }
}

function drawScene(): void {
  const g = context
  if (!g) return
  if (backgroundCanvas) g.drawImage(backgroundCanvas, 0, 0, width, height)
  for (const k of skeins) drawSkein(g, k)
  drawWater(g)

  // Bubbles over diving beavers.
  for (const b of beavers) {
    if (b.state !== 'dive') continue
    const s = depthScale(b.y)
    g.fillStyle = 'rgba(255, 236, 214, 0.45)'
    for (let i = 0; i < 3; i += 1) {
      const t = (clock * 1.5 + i / 3 + b.phase) % 1
      g.beginPath()
      g.arc(
        b.x - Math.cos(b.heading) * i * 6 * s,
        b.y,
        (0.8 + t * 1.5) * s,
        0,
        TWO_PI,
      )
      g.fill()
    }
  }

  const items: { y: number; draw: () => void }[] = []
  items.push({ y: lodgeY, draw: () => drawLodge(g) })
  for (const tree of trees)
    items.push({ y: tree.y, draw: () => drawTree(g, tree) })
  for (const br of branches) {
    if (br.taken) continue
    items.push({ y: br.y, draw: () => drawBranch(g, br, false) })
  }
  for (const b of beavers) {
    items.push({
      y: b.y + (b.state === 'gnaw' ? 1 : 0),
      draw: () => {
        drawBeaver(g, b)
        if (b.carry && b.state === 'swim') drawBranch(g, b.carry, true)
      },
    })
  }
  items.sort((a, b) => a.y - b.y)
  for (const item of items) item.draw()

  for (const p of specks) {
    const fade = clamp(1 - (p.age - p.life) / 2, 0, 1)
    const s = depthScale(p.floor)
    if (p.kind === 'drop') {
      g.fillStyle = 'rgba(255, 238, 220, 0.7)'
      g.fillRect(p.x, p.y, 1.6 * s, 1.6 * s)
    } else if (p.kind === 'chip') {
      g.globalAlpha = fade
      g.fillStyle = '#e8c186'
      g.fillRect(p.x, p.y, 2.2 * s, 1.4 * s)
    } else {
      g.globalAlpha = fade
      g.fillStyle = '#f0b63a'
      g.beginPath()
      g.ellipse(p.x, p.y, 2.6 * s, 1.6 * s, p.age * 3, 0, TWO_PI)
      g.fill()
    }
    g.globalAlpha = 1
  }

  // Dusk vignette.
  const vig = g.createRadialGradient(
    width / 2,
    height * 0.55,
    Math.min(width, height) * 0.35,
    width / 2,
    height * 0.55,
    Math.max(width, height) * 0.8,
  )
  vig.addColorStop(0, 'rgba(10, 8, 24, 0)')
  vig.addColorStop(1, 'rgba(10, 8, 24, 0.45)')
  g.fillStyle = vig
  g.fillRect(0, 0, width, height)
}

// ---------- input ----------

function handlePointerMove(event: PointerEvent): void {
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
  if (point.y < horizonY) {
    // A skein of geese crosses past the moon.
    if (skeins.length >= 3) return
    const fromLeft = point.x > width / 2
    skeins.push({
      x: fromLeft ? -40 * unit : width + 40 * unit,
      y: clamp(point.y, horizonY * 0.12, horizonY * 0.8),
      vx: (fromLeft ? 1 : -1) * (70 + random() * 30) * unit,
      count: 7 + Math.floor(random() * 6),
      phase: random() * TWO_PI,
    })
    return
  }
  if (onWater(point.x, point.y) && !nearLodge(point.x, point.y, 0)) {
    tailSlap(point.x, point.y)
    return
  }
  if (point.x < shoreX(point.y)) return
  // Bank: hurry the nearest aspen along.
  let best: Tree | null = null
  let bestD = Infinity
  for (const tree of trees) {
    if (tree.state !== 'stand') continue
    const d = Math.hypot(tree.x - point.x, (tree.y - point.y) * 0.6)
    if (d < bestD) {
      bestD = d
      best = tree
    }
  }
  const tree: Tree | null = best
  if (!tree) return
  if (tree.notch > 0.55) {
    tree.notch = 1
    fellTree(tree)
    return
  }
  tree.notch = Math.min(0.9, tree.notch + 0.2)
  if (!tree.gnawer) {
    const free = beavers
      .filter((b) => b.state === 'swim' && !b.carry && !b.tree && b.size > 0.8)
      .sort(
        (a, b) =>
          Math.hypot(a.x - tree.x, a.y - tree.y) -
          Math.hypot(b.x - tree.x, b.y - tree.y),
      )[0]
    if (free) sendToTree(free, tree)
  }
}

// ---------- lifecycle ----------

function resetScene(): void {
  seedState = 20261208
  clock = 0
  cache = 4
  cacheTimer = 0
  alarmUntil = -1
  trees.length = 0
  branches.length = 0
  beavers.length = 0
  wakes.length = 0
  ripples.length = 0
  specks.length = 0
  skeins.length = 0
  TREE_SLOTS.forEach((slot, k) => trees.push(makeTree(slot, k)))
  const first = trees[1]
  if (first) first.notch = 0.55
  const sizes = [1, 0.95, 0.72, 0.66]
  for (let i = 0; i < BEAVER_COUNT; i += 1) {
    const y = lodgeY + (random() - 0.3) * (height - lodgeY) * 0.6
    const x = lerp(lodgeX + lodgeR * 1.5, shoreX(y) - 40 * unit, random())
    const b = makeBeaver(x, y, sizes[i] ?? 0.8)
    beavers.push(b)
  }
  const worker = beavers[0]
  if (worker && first) {
    sendToTree(worker, first)
    worker.x = first.x + 24 * depthScale(first.y)
    worker.y = first.y + 2
    worker.state = 'gnaw'
    worker.heading = Math.PI
  }
  for (const b of beavers) if (b.state === 'swim') assignGoal(b)
  const seconds = reducedMotion ? 26 : 3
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
  unit = clamp(Math.min(width / 900, height / 800), 0.45, 1.6)
  horizonY = height * (portrait ? 0.38 : 0.42)
  bankFar = portrait ? 0.8 : 0.86
  bankSpread = portrait ? 0.3 : 0.24
  lodgeR = (portrait ? 46 : 70) * unit * (portrait ? 1.4 : 1)
  lodgeX = width * (portrait ? 0.3 : 0.24)
  lodgeY = horizonY + (height - horizonY) * 0.36
  moonX = width * (portrait ? 0.5 : 0.46)
  moonY = horizonY * 0.42
  seedState = 8122026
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
  trees.length = 0
  branches.length = 0
  beavers.length = 0
  wakes.length = 0
  ripples.length = 0
  specks.length = 0
  skeins.length = 0
})
</script>

<style scoped>
.beaver-pond-dusk {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
