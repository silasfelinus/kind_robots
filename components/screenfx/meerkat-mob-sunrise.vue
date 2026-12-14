<template>
  <canvas ref="canvasRef" class="meerkat-mob-sunrise" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// A Kalahari morning, told as a slow time-lapse day. Before dawn the red
// sand is cold and the mob is asleep underground. As the sun lifts over the
// dunes, meerkats pop out of their burrow mounds one by one, stand up tall
// and turn their pale bellies to the sun to warm up. Then the mob gets to
// work: they scurry about with tails up, dig for grubs and kick little
// sprays of sand behind them while the pups follow the grown-ups around and
// sometimes tumble into a wrestling roll. One meerkat always climbs the old
// termite mound to stand guard, head turning, peeping now and then. When a
// hawk glides over, the sentinel barks the alarm and the whole mob dashes
// for the burrows and vanishes, then peeks back out once the sky is clear.
// Weaver birds fly to their big shared nest in the acacia. At dusk the mob
// heads home and the stars come out. Hover and nearby meerkats stand up to
// stare at you (come too close and they dive into their burrow); click a
// burrow to pop meerkats out of it, click a meerkat to make it peep, click
// the sand to drop a beetle for the nearest forager, or click the sky to
// send a hawk over.

type MeerState =
  | 'under'
  | 'emerge'
  | 'stand'
  | 'bask'
  | 'walk'
  | 'dig'
  | 'post'
  | 'sentinel'
  | 'flee'
  | 'home'
  | 'dive'
  | 'hunt'
  | 'eat'

interface Burrow {
  x: number
  y: number
}

interface Beetle {
  x: number
  y: number
  dir: number
  t: number
  life: number
  claimed: boolean
  eaten: boolean
}

interface Meerkat {
  burrow: number
  x: number
  y: number
  dir: number
  state: MeerState
  timer: number
  up: number
  upTarget: number
  sink: number
  tx: number
  ty: number
  size: number
  pup: boolean
  look: number
  phase: number
  walk: number
  dig: number
  lift: number
  tumble: number
  prey: Beetle | null
}

interface Hawk {
  x: number
  baseY: number
  y: number
  vx: number
  t: number
  alarmed: boolean
}

interface Bird {
  x: number
  y: number
  fromX: number
  fromY: number
  toX: number
  toY: number
  t: number
  dur: number
  rest: number
  leg: number
  flap: number
}

interface Ring {
  x: number
  y: number
  t: number
  delay: number
}

interface Mote {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

interface Star {
  x: number
  y: number
  r: number
  phase: number
}

type Drawable =
  | { y: number; kind: 'burrow'; item: Burrow }
  | { y: number; kind: 'meerkat'; item: Meerkat }
  | { y: number; kind: 'mound'; item: null }
  | { y: number; kind: 'beetle'; item: Beetle }

const TWO_PI = Math.PI * 2
const SUN_CYCLE = 200
const DARK_DAY = 0.15
const MAX_MOTES = 200
const MAX_BIRDS = 6
const MAX_BEETLES = 6
const POINTER_MEMORY_MS = 2200
// Overall size of the animals and props on the sand.
const BODY = 2

let context: CanvasRenderingContext2D | null = null
let resizeObserver: ResizeObserver | null = null
let motionQuery: MediaQueryList | null = null
let animationFrameId: number | null = null
let skyCanvas: HTMLCanvasElement | null = null
let landCanvas: HTMLCanvasElement | null = null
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
let sunR = 1
let moundX = 0
let moundY = 0
let moundH = 1
let nestX = 0
let nestY = 0

let hawk: Hawk | null = null
let hawkTimer = 0
let alarmHold = 0
let birdTimer = 0
let sentinel: Meerkat | null = null
let sentinelTimer = 0

const burrows: Burrow[] = []
const meerkats: Meerkat[] = []
const beetles: Beetle[] = []
const birds: Bird[] = []
const rings: Ring[] = []
const motes: Mote[] = []
const stars: Star[] = []

function random(): number {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296
  return seedState / 4294967296
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

function smooth(t: number): number {
  const c = clamp(t, 0, 1)
  return c * c * (3 - 2 * c)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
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

// ---------- geometry and daylight ----------

function depth(y: number): number {
  return clamp((y - horizonY) / span, 0, 1)
}

function depthScale(y: number): number {
  return 0.4 + 0.9 * depth(y)
}

function scaleOf(m: Meerkat): number {
  return depthScale(m.y) * unit * BODY * m.size
}

// Sun progress through a slow time-lapse day: 0 below the dunes, 1 high.
// It lingers high so most of the cycle is daylight, with a short night.
function sunRise(): number {
  const p = (clock % SUN_CYCLE) / SUN_CYCLE
  return smooth(1.5 * (1 - Math.abs(2 * p - 1)))
}

function rising(): boolean {
  return clock % SUN_CYCLE < SUN_CYCLE / 2
}

function sunPos(): { x: number; y: number } {
  const r = sunRise()
  const p = (clock % SUN_CYCLE) / SUN_CYCLE
  return {
    x: width * (0.78 - 0.5 * p),
    y: horizonY + sunR * 0.8 - r * (horizonY * 0.6 + sunR),
  }
}

function isDark(): boolean {
  return sunRise() < DARK_DAY
}

function above(m: Meerkat): boolean {
  return m.state !== 'under' && m.state !== 'dive' && m.state !== 'emerge'
}

function idle(m: Meerkat): boolean {
  return (
    m.state === 'stand' ||
    m.state === 'bask' ||
    m.state === 'walk' ||
    m.state === 'dig'
  )
}

// ---------- particles ----------

function addMote(
  x: number,
  y: number,
  vx: number,
  vy: number,
  life: number,
  size: number,
  color: string,
): void {
  if (motes.length >= MAX_MOTES) motes.shift()
  motes.push({ x, y, vx, vy, life, maxLife: life, size, color })
}

function kickSand(x: number, y: number, dir: number, count: number): void {
  for (let i = 0; i < count; i += 1) {
    addMote(
      x,
      y - 2 * unit,
      dir * (20 + random() * 50) * unit,
      -(30 + random() * 50) * unit,
      0.5 + random() * 0.5,
      (0.8 + random() * 1.4) * unit,
      random() < 0.5 ? '#e7a874' : '#c97d4f',
    )
  }
}

function puff(x: number, y: number, count: number): void {
  for (let i = 0; i < count; i += 1) {
    const a = random() * Math.PI
    const v = (15 + random() * 35) * unit
    addMote(
      x,
      y,
      Math.cos(a) * v,
      -Math.sin(a) * v * 0.7,
      0.6 + random() * 0.6,
      (1 + random() * 1.8) * unit,
      'rgba(236, 180, 128, 0.8)',
    )
  }
}

function crunch(x: number, y: number): void {
  for (let i = 0; i < 6; i += 1) {
    const a = random() * TWO_PI
    const v = (20 + random() * 30) * unit
    addMote(
      x,
      y,
      Math.cos(a) * v,
      Math.sin(a) * v - 25 * unit,
      0.4 + random() * 0.3,
      (0.7 + random()) * unit,
      random() < 0.5 ? '#2c3b2a' : '#6a8f4a',
    )
  }
}

function peep(m: Meerkat, count: number): void {
  const k = scaleOf(m)
  const head = headPos(m, k)
  for (let i = 0; i < count; i += 1) {
    rings.push({ x: head.x, y: head.y, t: 0, delay: i * 0.18 })
  }
}

function headPos(m: Meerkat, k: number): { x: number; y: number } {
  const hx = lerp(12, 0.5, m.up)
  const hy = lerp(-7, -28, m.up)
  return {
    x: m.x + hx * k * m.dir,
    y: m.y - m.lift + (hy + m.sink * 36) * k,
  }
}

// ---------- building ----------

function buildStars(): void {
  stars.length = 0
  const count = Math.round(70 * clamp(width / 900, 0.5, 1.6))
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: random() * width,
      y: random() * horizonY * 0.85,
      r: (0.4 + random() * 1.1) * unit,
      phase: random() * TWO_PI,
    })
  }
}

function buildBurrows(): void {
  burrows.length = 0
  const portrait = width < height
  const spots = portrait
    ? [
        [0.28, 0.32],
        [0.72, 0.52],
        [0.36, 0.8],
      ]
    : [
        [0.24, 0.5],
        [0.56, 0.3],
        [0.8, 0.72],
      ]
  for (const s of spots) {
    const [fx, fd] = s as [number, number]
    burrows.push({ x: width * fx, y: horizonY + span * fd })
  }
  moundX = width * (portrait ? 0.58 : 0.42)
  moundY = horizonY + span * (portrait ? 0.24 : 0.42)
  moundH = 34 * depthScale(moundY) * unit * BODY
}

function makeMeerkat(burrow: number, pup: boolean): Meerkat {
  const b = burrows[burrow]
  const x = b ? b.x : width / 2
  const y = b ? b.y : horizonY + span / 2
  return {
    burrow,
    x,
    y,
    dir: random() < 0.5 ? -1 : 1,
    state: 'under',
    timer: 0.2 + random() * 3.5,
    up: 1,
    upTarget: 1,
    sink: 1,
    tx: x,
    ty: y,
    size: pup ? 0.6 : 0.92 + random() * 0.14,
    pup,
    look: 0,
    phase: random() * TWO_PI,
    walk: 0,
    dig: 0,
    lift: 0,
    tumble: 0,
    prey: null,
  }
}

function buildMob(): void {
  meerkats.length = 0
  sentinel = null
  for (let b = 0; b < burrows.length; b += 1) {
    const adults = 3
    const pups = b === 2 ? 1 : 2
    for (let i = 0; i < adults; i += 1) meerkats.push(makeMeerkat(b, false))
    for (let i = 0; i < pups; i += 1) meerkats.push(makeMeerkat(b, true))
  }
}

// ---------- behaviour ----------

function setWalk(m: Meerkat, x: number, y: number): void {
  m.tx = clamp(x, width * 0.03, width * 0.97)
  m.ty = clamp(y, horizonY + span * 0.08, height - 6 * unit)
  m.state = 'walk'
}

function goHome(m: Meerkat, fast: boolean): void {
  const b = burrows[m.burrow]
  if (!b) return
  if (sentinel === m) sentinel = null
  m.prey = null
  m.tx = b.x
  m.ty = b.y
  m.state = fast ? 'flee' : 'home'
}

function nextAction(m: Meerkat): void {
  const b = burrows[m.burrow]
  if (!b) return
  if (isDark()) {
    goHome(m, false)
    return
  }
  const r = random()
  const day = sunRise()
  if (!m.pup && rising() && day < 0.7 && r < 0.3) {
    m.state = 'bask'
    m.timer = 3 + random() * 3
    return
  }
  if (r < 0.48) {
    m.state = 'stand'
    m.timer = 1.4 + random() * 2
    return
  }
  if (m.pup) {
    // Pups trail a grown-up from their own burrow.
    const adults = meerkats.filter(
      (o) => !o.pup && o.burrow === m.burrow && above(o) && o !== sentinel,
    )
    const a = adults[Math.floor(random() * adults.length)]
    if (a) {
      setWalk(
        m,
        a.x + (random() - 0.5) * 40 * unit,
        a.y + (random() - 0.3) * 16 * unit,
      )
      return
    }
  }
  const reach = (m.pup ? 50 : 120) * unit
  setWalk(
    m,
    b.x + (random() - 0.5) * 2 * reach,
    b.y + (random() - 0.5) * reach * 0.6,
  )
}

function triggerAlarm(): void {
  const caller = sentinel ?? meerkats.find((m) => above(m))
  if (caller) peep(caller, 3)
  for (const m of meerkats) if (above(m)) goHome(m, true)
}

function spawnHawk(fromLeft: boolean): void {
  if (hawk) return
  const baseY = horizonY * (0.2 + random() * 0.2)
  hawk = {
    x: fromLeft ? -70 * unit : width + 70 * unit,
    baseY,
    y: baseY,
    vx: (fromLeft ? 1 : -1) * (95 + random() * 30) * unit,
    t: 0,
    alarmed: false,
  }
}

function spawnBeetle(x: number, y: number): void {
  if (beetles.length >= MAX_BEETLES) beetles.shift()
  const beetle: Beetle = {
    x,
    y,
    dir: random() < 0.5 ? -1 : 1,
    t: 0,
    life: 20,
    claimed: false,
    eaten: false,
  }
  beetles.push(beetle)
  assignHunter(beetle)
}

function assignHunter(beetle: Beetle): void {
  let best: Meerkat | null = null
  let bestD = Infinity
  for (const m of meerkats) {
    if (!idle(m) || m === sentinel) continue
    const d = Math.hypot(m.x - beetle.x, m.y - beetle.y)
    if (d < bestD) {
      bestD = d
      best = m
    }
  }
  if (best) {
    best.prey = beetle
    beetle.claimed = true
    best.state = 'hunt'
  }
}

function spawnBird(): void {
  if (birds.length >= MAX_BIRDS) return
  const fromLeft = random() < 0.5
  const fromX = fromLeft ? -20 * unit : width + 20 * unit
  const fromY = horizonY * (0.3 + random() * 0.4)
  birds.push({
    x: fromX,
    y: fromY,
    fromX,
    fromY,
    toX: nestX + (random() - 0.5) * 30 * unit,
    toY: nestY + random() * 6 * unit,
    t: 0,
    dur: 3 + random() * 2,
    rest: 0.8 + random() * 1.6,
    leg: 0,
    flap: random() * TWO_PI,
  })
}

function moveToward(m: Meerkat, speed: number, dt: number): boolean {
  const dx = m.tx - m.x
  const dy = m.ty - m.y
  const d = Math.hypot(dx, dy)
  const step = speed * dt
  if (Math.abs(dx) > 0.5) m.dir = dx > 0 ? 1 : -1
  if (d <= step || d < 1) {
    m.x = m.tx
    m.y = m.ty
    return true
  }
  m.x += (dx / d) * step
  m.y += (dy / d) * step
  m.walk += dt * speed * 0.35
  return false
}

function updateMeerkat(m: Meerkat, dt: number): void {
  const b = burrows[m.burrow]
  if (!b) return
  const k = scaleOf(m)
  const pace = depthScale(m.y) * unit * (m.pup ? 34 : 40)
  m.up += (m.upTarget - m.up) * Math.min(1, dt * 7)
  if (m.tumble > 0) m.tumble = Math.max(0, m.tumble - dt)
  if (m !== sentinel || m.state !== 'sentinel') {
    m.lift = Math.max(0, m.lift - dt * moundH * 2)
  }

  switch (m.state) {
    case 'under':
      m.sink = 1
      m.x = b.x
      m.y = b.y
      if (!isDark() && !hawk && alarmHold <= 0) m.timer -= dt
      if (m.timer <= 0) {
        m.state = 'emerge'
        m.up = 1
        m.upTarget = 1
        m.look = 0
      }
      break
    case 'emerge':
      m.sink -= dt * 1.1
      m.look = Math.sin(clock * 2 + m.phase) * 0.6
      if (m.sink <= 0) {
        m.sink = 0
        m.state = 'stand'
        m.timer = 1.2 + random() * 2
      }
      break
    case 'stand':
      m.upTarget = 1
      m.look = Math.sin(clock * 1.3 + m.phase) * 0.8
      m.timer -= dt
      if (m.timer <= 0) nextAction(m)
      break
    case 'bask': {
      m.upTarget = 0.94
      const s = sunPos()
      m.dir = s.x > m.x ? 1 : -1
      m.look = -0.25 + Math.sin(clock * 0.6 + m.phase) * 0.1
      m.timer -= dt
      if (m.timer <= 0) nextAction(m)
      break
    }
    case 'walk':
      m.upTarget = 0.06
      m.look = 0
      if (moveToward(m, pace, dt)) {
        m.state = 'dig'
        m.timer = 1.4 + random() * 2.6
      }
      break
    case 'dig':
      m.upTarget = 0.02
      m.look = 0.4
      m.dig += dt * 16
      m.timer -= dt
      if (random() < dt * 5) kickSand(m.x - m.dir * 8 * k, m.y, -m.dir, 2)
      if (m.timer <= 0) {
        if (random() < 0.35) crunch(m.x + m.dir * 12 * k, m.y - 4 * k)
        nextAction(m)
      }
      break
    case 'post':
      m.upTarget = 0.08
      if (moveToward(m, pace * 1.3, dt)) {
        m.state = 'sentinel'
        m.dir = m.x < width / 2 ? 1 : -1
      }
      break
    case 'sentinel':
      m.upTarget = 1
      m.lift = Math.min(moundH * 0.86, m.lift + dt * moundH * 1.4)
      m.look = Math.sin(clock * 0.9 + m.phase) * 1
      if (Math.sin(clock * 0.45 + m.phase) > 0.995) m.dir = -m.dir
      if (m.lift >= moundH * 0.86 && random() < dt * 0.25) peep(m, 1)
      break
    case 'flee':
    case 'home':
      m.upTarget = m.state === 'flee' ? 0.12 : 0.06
      if (moveToward(m, pace * (m.state === 'flee' ? 3.4 : 1.2), dt)) {
        m.state = 'dive'
        puff(m.x, m.y, 4)
      }
      break
    case 'dive':
      m.upTarget = 0.5
      m.sink += dt * 3
      if (m.sink >= 1) {
        m.sink = 1
        m.state = 'under'
        m.timer = 1.5 + random() * 3
      }
      break
    case 'hunt': {
      const prey = m.prey
      if (!prey || prey.eaten) {
        m.prey = null
        nextAction(m)
        break
      }
      m.upTarget = 0.1
      m.tx = prey.x - m.dir * 10 * k
      m.ty = prey.y
      if (moveToward(m, pace * 2.2, dt)) {
        m.dir = prey.x > m.x ? 1 : -1
        m.state = 'eat'
        m.timer = 1.8
      }
      break
    }
    case 'eat':
      m.upTarget = m.timer > 0.9 ? 0.02 : 0.75
      m.dig += dt * 20
      m.timer -= dt
      if (m.prey && !m.prey.eaten && m.timer < 0.9) {
        m.prey.eaten = true
        crunch(m.prey.x, m.prey.y - 3 * k)
        kickSand(m.prey.x, m.prey.y, m.dir, 3)
      }
      if (m.timer <= 0) {
        m.prey = null
        m.state = 'stand'
        m.timer = 1 + random()
      }
      break
  }

  // Pups sometimes bump into each other and roll over in a little tussle.
  if (m.pup && m.state === 'walk' && m.tumble <= 0 && random() < dt * 0.8) {
    for (const o of meerkats) {
      if (o === m || !o.pup || o.state !== 'walk' || o.tumble > 0) continue
      if (Math.hypot(o.x - m.x, o.y - m.y) < 22 * unit) {
        m.tumble = 1.3
        o.tumble = 1.3
        puff((m.x + o.x) / 2, (m.y + o.y) / 2, 5)
        break
      }
    }
  }

  // At dusk anyone still out heads home.
  if (isDark() && idle(m)) goHome(m, false)
}

function updatePointer(): void {
  if (!pointerActive()) return
  for (const m of meerkats) {
    if (!idle(m) || m === sentinel) continue
    const k = scaleOf(m)
    const d = Math.hypot(pointerX - m.x, pointerY - (m.y - 14 * k))
    if (d < 34 * k) {
      goHome(m, true)
    } else if (d < 150 * unit) {
      m.state = 'stand'
      m.timer = Math.max(m.timer, 1.2)
      m.dir = pointerX > m.x ? 1 : -1
      m.look = clamp((pointerY - m.y) / (120 * unit), -0.6, 0.6)
    }
  }
}

function updateSentinel(dt: number): void {
  if (sentinel && sentinel.state !== 'post' && sentinel.state !== 'sentinel') {
    sentinel = null
  }
  sentinelTimer -= dt
  if (isDark() || hawk) return
  if (sentinel && sentinelTimer > 0) return
  const pool = meerkats.filter((m) => !m.pup && idle(m) && m !== sentinel)
  const next = pool[Math.floor(random() * pool.length)]
  if (!next) return
  const old = sentinel
  sentinel = next
  next.tx = moundX + (random() - 0.5) * 2 * unit
  next.ty = moundY + 1
  next.state = 'post'
  sentinelTimer = 22 + random() * 14
  if (old) {
    old.state = 'stand'
    old.timer = 1.5
    old.y = moundY + 6 * unit
  }
}

function updateHawk(dt: number): void {
  hawkTimer -= dt
  if (!hawk && hawkTimer <= 0) {
    hawkTimer = 45 + random() * 30
    if (sunRise() > 0.3) spawnHawk(random() < 0.5)
  }
  if (alarmHold > 0) alarmHold -= dt
  const h = hawk
  if (!h) return
  h.t += dt
  h.x += h.vx * dt
  h.y = h.baseY + Math.sin(h.t * 0.8) * 12 * unit
  if (!h.alarmed && h.x > width * 0.06 && h.x < width * 0.94) {
    h.alarmed = true
    triggerAlarm()
  }
  if (h.x < -100 * unit || h.x > width + 100 * unit) {
    hawk = null
    alarmHold = 2.5
  }
}

function updateBeetles(dt: number): void {
  for (let i = beetles.length - 1; i >= 0; i -= 1) {
    const bt = beetles[i]
    if (!bt) continue
    bt.t += dt
    bt.life -= dt
    if (!bt.eaten) {
      const pace = 6 * depthScale(bt.y) * unit
      bt.x += bt.dir * pace * dt
      if (random() < dt * 0.4) bt.dir = -bt.dir
    }
    if (bt.eaten || bt.life <= 0) {
      beetles.splice(i, 1)
      continue
    }
    // A hunter that got startled away leaves the beetle for someone else.
    if (bt.claimed && !meerkats.some((m) => m.prey === bt)) bt.claimed = false
    if (!bt.claimed && random() < dt * 2) assignHunter(bt)
  }
}

function updateBirds(dt: number): void {
  birdTimer -= dt
  if (birdTimer <= 0) {
    birdTimer = 4 + random() * 5
    if (!isDark()) spawnBird()
  }
  for (let i = birds.length - 1; i >= 0; i -= 1) {
    const bd = birds[i]
    if (!bd) continue
    bd.flap += dt * 16
    if (bd.leg === 1) {
      bd.rest -= dt
      if (bd.rest <= 0) {
        bd.leg = 2
        bd.t = 0
        bd.fromX = bd.x
        bd.fromY = bd.y
        const left = random() < 0.5
        bd.toX = left ? -30 * unit : width + 30 * unit
        bd.toY = horizonY * (0.2 + random() * 0.4)
      }
      continue
    }
    bd.t += dt / bd.dur
    const t = smooth(bd.t)
    bd.x = lerp(bd.fromX, bd.toX, t)
    bd.y = lerp(bd.fromY, bd.toY, t) - Math.sin(t * Math.PI) * 30 * unit
    if (bd.t >= 1) {
      if (bd.leg === 0) bd.leg = 1
      else birds.splice(i, 1)
    }
  }
}

function updateParticles(dt: number): void {
  for (let i = motes.length - 1; i >= 0; i -= 1) {
    const p = motes[i]
    if (!p) continue
    p.life -= dt
    if (p.life <= 0) {
      motes.splice(i, 1)
      continue
    }
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.vy += 140 * unit * dt
    p.vx *= 1 - dt * 1.5
  }
  for (let i = rings.length - 1; i >= 0; i -= 1) {
    const r = rings[i]
    if (!r) continue
    if (r.delay > 0) r.delay -= dt
    else r.t += dt
    if (r.t > 0.9) rings.splice(i, 1)
  }
}

function simulate(dt: number): void {
  clock += dt
  updateHawk(dt)
  updateSentinel(dt)
  updatePointer()
  for (const m of meerkats) updateMeerkat(m, dt)
  updateBeetles(dt)
  updateBirds(dt)
  updateParticles(dt)
}

// ---------- drawing ----------

function buildBackground(): void {
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  const make = (): HTMLCanvasElement => {
    const c = document.createElement('canvas')
    c.width = Math.round(width * ratio)
    c.height = Math.round(height * ratio)
    return c
  }

  skyCanvas = make()
  const sky = skyCanvas.getContext('2d')
  if (sky) {
    sky.setTransform(ratio, 0, 0, ratio, 0, 0)
    const g = sky.createLinearGradient(0, 0, 0, horizonY)
    g.addColorStop(0, '#3a3a78')
    g.addColorStop(0.45, '#9a6aa0')
    g.addColorStop(0.78, '#f09a78')
    g.addColorStop(1, '#ffc27a')
    sky.fillStyle = g
    sky.fillRect(0, 0, width, horizonY + 2)
  }

  landCanvas = make()
  const land = landCanvas.getContext('2d')
  if (!land) return
  land.setTransform(ratio, 0, 0, ratio, 0, 0)

  // Two lines of distant dunes.
  const dune = (
    top: number,
    amp: number,
    freq: number,
    shift: number,
    color: string,
  ): void => {
    land.fillStyle = color
    land.beginPath()
    land.moveTo(0, horizonY + 2)
    for (let x = 0; x <= width + 8; x += 8) {
      const y =
        top -
        amp *
          (0.6 * Math.sin(x * freq + shift) +
            0.4 * Math.sin(x * freq * 2.3 + shift * 1.7))
      land.lineTo(x, y)
    }
    land.lineTo(width, horizonY + 2)
    land.closePath()
    land.fill()
  }
  dune(horizonY - 22 * unit, 14 * unit, 0.006, 1.2, '#8a4a52')
  dune(horizonY - 8 * unit, 9 * unit, 0.011, 3.1, '#b05a46')

  // Red sand, warmer toward the viewer.
  const sand = land.createLinearGradient(0, horizonY, 0, height)
  sand.addColorStop(0, '#c4673f')
  sand.addColorStop(1, '#e49a5e')
  land.fillStyle = sand
  land.fillRect(0, horizonY, width, span)

  // The acacia on the left horizon with a weaver colony nest.
  const ax = width * (width < height ? 0.16 : 0.12)
  const ay = horizonY + span * 0.04
  const ak = unit * 1.3
  land.strokeStyle = '#3b2622'
  land.lineCap = 'round'
  land.lineWidth = 5 * ak
  land.beginPath()
  land.moveTo(ax, ay)
  land.quadraticCurveTo(ax + 4 * ak, ay - 40 * ak, ax - 6 * ak, ay - 70 * ak)
  land.moveTo(ax + 1 * ak, ay - 36 * ak)
  land.quadraticCurveTo(ax + 22 * ak, ay - 50 * ak, ax + 30 * ak, ay - 70 * ak)
  land.stroke()
  land.lineWidth = 2.5 * ak
  land.beginPath()
  land.moveTo(ax - 3 * ak, ay - 56 * ak)
  land.lineTo(ax - 26 * ak, ay - 70 * ak)
  land.stroke()
  land.fillStyle = '#3f3a26'
  for (let i = 0; i < 7; i += 1) {
    const cx = ax + (-44 + i * 13) * ak
    const cy = ay - (74 + Math.sin(i * 1.7) * 3) * ak
    land.beginPath()
    land.ellipse(cx, cy, 18 * ak, 6 * ak, 0, 0, TWO_PI)
    land.fill()
  }
  land.fillStyle = '#7a6440'
  land.beginPath()
  land.ellipse(ax + 6 * ak, ay - 64 * ak, 16 * ak, 7 * ak, 0, 0, TWO_PI)
  land.fill()
  land.fillStyle = '#4e3d26'
  for (let i = 0; i < 5; i += 1) {
    land.beginPath()
    land.arc(ax + (-6 + i * 6) * ak, ay - 59 * ak, 1.1 * ak, 0, TWO_PI)
    land.fill()
  }
  nestX = ax + 6 * ak
  nestY = ay - 60 * ak

  // Grass tufts and pebbles scattered over the sand.
  const count = Math.round(90 * clamp(width / 900, 0.5, 1.6))
  for (let i = 0; i < count; i += 1) {
    const x = random() * width
    const y = horizonY + span * (0.04 + 0.96 * random() * random() * 1.2)
    if (y > height) continue
    const s = depthScale(y) * unit
    if (random() < 0.7) {
      land.strokeStyle = random() < 0.5 ? '#a99050' : '#8c8442'
      land.lineWidth = Math.max(0.6, 1.2 * s)
      land.beginPath()
      for (let j = 0; j < 5; j += 1) {
        const a = -Math.PI / 2 + (j - 2) * 0.3 + (random() - 0.5) * 0.2
        const len = (6 + random() * 8) * s
        land.moveTo(x, y)
        land.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len)
      }
      land.stroke()
    } else {
      land.fillStyle = 'rgba(120, 60, 40, 0.45)'
      land.beginPath()
      land.ellipse(x, y, 2.2 * s, 1.3 * s, 0, 0, TWO_PI)
      land.fill()
    }
  }
}

function drawSun(ctx: CanvasRenderingContext2D): void {
  const s = sunPos()
  const r = sunRise()
  const low = 1 - r
  const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, sunR * 6)
  glow.addColorStop(0, `rgba(255, ${190 + 50 * r}, 120, ${0.45 + 0.2 * low})`)
  glow.addColorStop(1, 'rgba(255, 200, 120, 0)')
  ctx.fillStyle = glow
  ctx.fillRect(s.x - sunR * 6, s.y - sunR * 6, sunR * 12, sunR * 12)
  ctx.fillStyle = `rgb(255, ${150 + 90 * r}, ${70 + 130 * r})`
  ctx.beginPath()
  ctx.arc(s.x, s.y, sunR * (1 + 0.15 * low), 0, TWO_PI)
  ctx.fill()
}

function drawStars(ctx: CanvasRenderingContext2D, alpha: number): void {
  if (alpha <= 0.01) return
  for (const st of stars) {
    const tw = 0.6 + 0.4 * Math.sin(clock * 2 + st.phase)
    ctx.fillStyle = `rgba(255, 245, 225, ${alpha * tw})`
    ctx.beginPath()
    ctx.arc(st.x, st.y, st.r, 0, TWO_PI)
    ctx.fill()
  }
}

function drawBurrow(ctx: CanvasRenderingContext2D, b: Burrow): void {
  const k = depthScale(b.y) * unit * BODY
  ctx.fillStyle = '#d88d58'
  ctx.beginPath()
  ctx.ellipse(b.x, b.y + 1 * k, 26 * k, 7 * k, 0, Math.PI, TWO_PI)
  ctx.ellipse(b.x, b.y + 1 * k, 26 * k, 3 * k, 0, 0, Math.PI)
  ctx.fill()
  ctx.fillStyle = '#3a1d12'
  ctx.beginPath()
  ctx.ellipse(b.x, b.y, 8 * k, 3 * k, 0, 0, TWO_PI)
  ctx.fill()
}

function drawMound(ctx: CanvasRenderingContext2D): void {
  const k = depthScale(moundY) * unit * BODY
  const w = 18 * k
  ctx.fillStyle = 'rgba(70, 30, 20, 0.25)'
  ctx.beginPath()
  ctx.ellipse(moundX, moundY, w * 1.2, 4 * k, 0, 0, TWO_PI)
  ctx.fill()
  const g = ctx.createLinearGradient(moundX - w, 0, moundX + w, 0)
  g.addColorStop(0, '#b4583a')
  g.addColorStop(1, '#8a3f2c')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(moundX - w, moundY)
  ctx.quadraticCurveTo(
    moundX - w * 0.7,
    moundY - moundH * 0.6,
    moundX - w * 0.35,
    moundY - moundH,
  )
  ctx.lineTo(moundX + w * 0.25, moundY - moundH * 0.97)
  ctx.quadraticCurveTo(
    moundX + w * 0.5,
    moundY - moundH * 0.4,
    moundX + w,
    moundY,
  )
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(60, 25, 15, 0.35)'
  ctx.lineWidth = Math.max(0.7, 1.1 * k)
  ctx.beginPath()
  ctx.moveTo(moundX - w * 0.2, moundY - moundH * 0.8)
  ctx.lineTo(moundX - w * 0.3, moundY - moundH * 0.2)
  ctx.moveTo(moundX + w * 0.3, moundY - moundH * 0.5)
  ctx.lineTo(moundX + w * 0.45, moundY - moundH * 0.05)
  ctx.stroke()
}

function drawMeerkat(ctx: CanvasRenderingContext2D, m: Meerkat): void {
  if (m.sink >= 1) return
  const k = scaleOf(m)
  const up = m.up
  const L = (a: number, b: number): number => a + (b - a) * up
  const moving = m.state === 'walk' || m.state === 'flee' || m.state === 'home'
  const step = moving ? Math.sin(m.walk) : 0
  const bob = moving ? Math.abs(step) * 1.2 : 0

  // Long shadows stretch away from the low sun.
  const sun = sunPos()
  const low = 1.2 - sunRise()
  const away = clamp((m.x - sun.x) / (width * 0.4), -1, 1)
  if (m.lift < 1) {
    ctx.fillStyle = `rgba(80, 30, 20, ${0.22 * (1 - m.sink)})`
    ctx.beginPath()
    ctx.ellipse(
      m.x + away * low * 14 * k,
      m.y,
      (8 + low * 6 * Math.abs(away)) * k,
      2 * k,
      0,
      0,
      TWO_PI,
    )
    ctx.fill()
  }

  ctx.save()
  ctx.translate(m.x, m.y - m.lift)
  if (m.sink > 0) {
    ctx.beginPath()
    ctx.rect(-40 * k, -70 * k, 80 * k, 70 * k)
    ctx.clip()
    ctx.translate(0, m.sink * 36 * k)
  }
  if (m.tumble > 0) {
    const t = 1 - m.tumble / 1.3
    ctx.translate(0, -6 * k)
    ctx.rotate(t * TWO_PI * m.dir)
    ctx.translate(0, 6 * k)
  }
  ctx.translate(0, -bob * k)
  ctx.scale(m.dir * k, k)

  const fur = '#c99f68'
  const back = '#8e6a42'
  const belly = '#ecd4a2'
  const dark = '#2a1b10'

  // Tail: up and curved while foraging, a prop on the ground when standing.
  ctx.strokeStyle = back
  ctx.lineCap = 'round'
  ctx.lineWidth = 2.2
  ctx.beginPath()
  ctx.moveTo(L(-9, -4), L(-5, -4))
  ctx.quadraticCurveTo(L(-17, -9), L(-10, -1), L(-19, -16), L(-17, 0))
  ctx.stroke()
  ctx.strokeStyle = dark
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(L(-18.2, -14), L(-14.5, -0.2))
  ctx.lineTo(L(-19, -16), L(-17, 0))
  ctx.stroke()

  // Legs.
  ctx.strokeStyle = back
  ctx.lineWidth = 2
  if (up < 0.6) {
    const sw = step * 2.5
    ctx.beginPath()
    ctx.moveTo(-6, -3)
    ctx.lineTo(-7 - sw, 0)
    ctx.moveTo(-4, -3)
    ctx.lineTo(-5 + sw, 0)
    ctx.stroke()
  } else {
    ctx.fillStyle = fur
    ctx.beginPath()
    ctx.ellipse(-1.5, -3.5, 5, 3.4, 0, 0, TWO_PI)
    ctx.fill()
    ctx.fillStyle = back
    ctx.beginPath()
    ctx.ellipse(1.5, -0.5, 3, 1, 0, 0, TWO_PI)
    ctx.fill()
  }

  // Body with its back stripes and pale belly.
  const bx = L(0, -1)
  const by = L(-6, -14)
  const rx = L(10.5, 5.4)
  const ry = L(4.8, 12)
  const rot = L(0.08, -0.12)
  ctx.fillStyle = fur
  ctx.beginPath()
  ctx.ellipse(bx, by, rx, ry, rot, 0, TWO_PI)
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.fillStyle = belly
  ctx.beginPath()
  ctx.ellipse(L(1, 2), L(-2.6, -13), L(8, 3), L(2.2, 9.5), rot, 0, TWO_PI)
  ctx.fill()
  ctx.strokeStyle = 'rgba(70, 45, 25, 0.55)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = 0; i < 4; i += 1) {
    ctx.moveTo(L(-6 + i * 3.4, -7), L(-22 + i * 4, -22 + i * 4))
    ctx.lineTo(L(-6.6 + i * 3.4, -10.5), L(-3.5, -21 + i * 4))
  }
  ctx.stroke()
  ctx.restore()

  // Front paws: held at the chest when up, scrabbling when digging.
  ctx.strokeStyle = back
  ctx.lineWidth = 1.8
  if (up < 0.6) {
    const scrab =
      m.state === 'dig' || m.state === 'eat' ? Math.sin(m.dig) : -step
    ctx.beginPath()
    ctx.moveTo(6, -4)
    ctx.lineTo(8 + scrab * 2.5, 0)
    ctx.moveTo(4.5, -4)
    ctx.lineTo(5.5 - scrab * 2, 0)
    ctx.stroke()
  } else {
    ctx.fillStyle = back
    ctx.beginPath()
    ctx.ellipse(3.4, -19, 1.6, 1.1, 0.4, 0, TWO_PI)
    ctx.ellipse(2.2, -18, 1.6, 1.1, 0.4, 0, TWO_PI)
    ctx.fill()
  }

  // Head with dark eye patches, a pointed snout and tiny dark ears.
  ctx.save()
  ctx.translate(L(12, 0.5), L(-7, -28))
  ctx.rotate(L(0.35, 0) + m.look * 0.3)
  ctx.fillStyle = fur
  ctx.beginPath()
  ctx.ellipse(-0.5, 0, 4.4, 3.6, 0, 0, TWO_PI)
  ctx.fill()
  ctx.fillStyle = '#dec497'
  ctx.beginPath()
  ctx.moveTo(1.5, -2)
  ctx.lineTo(8.2, 0.9)
  ctx.lineTo(1.5, 2.6)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = dark
  ctx.beginPath()
  ctx.arc(7.9, 0.8, 0.95, 0, TWO_PI)
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(1.8, -0.9, 1.7, 1.25, 0.2, 0, TWO_PI)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(-2.3, -2.3, 1.3, 0, TWO_PI)
  ctx.fill()
  ctx.fillStyle = 'rgba(255, 240, 210, 0.9)'
  ctx.beginPath()
  ctx.arc(2.2, -1.2, 0.45, 0, TWO_PI)
  ctx.fill()
  ctx.restore()

  ctx.restore()
}

function drawBeetle(ctx: CanvasRenderingContext2D, bt: Beetle): void {
  const k = depthScale(bt.y) * unit * BODY
  const wig = Math.sin(bt.t * 22) * 0.8
  ctx.save()
  ctx.translate(bt.x, bt.y)
  ctx.scale(bt.dir * k, k)
  ctx.strokeStyle = '#1c1a12'
  ctx.lineWidth = 0.7
  ctx.beginPath()
  for (let i = -1; i <= 1; i += 1) {
    const w = i % 2 === 0 ? wig : -wig
    ctx.moveTo(i * 1.4, -1)
    ctx.lineTo(i * 1.8 + w, 0.6)
  }
  ctx.stroke()
  ctx.fillStyle = '#2c3b2a'
  ctx.beginPath()
  ctx.ellipse(0, -1.6, 2.6, 1.6, 0, 0, TWO_PI)
  ctx.fill()
  ctx.fillStyle = '#1c1a12'
  ctx.beginPath()
  ctx.arc(2.6, -1.5, 0.9, 0, TWO_PI)
  ctx.fill()
  ctx.fillStyle = 'rgba(160, 220, 150, 0.6)'
  ctx.beginPath()
  ctx.ellipse(-0.4, -2.3, 1.2, 0.4, 0, 0, TWO_PI)
  ctx.fill()
  ctx.restore()
}

function drawHawk(ctx: CanvasRenderingContext2D, h: Hawk): void {
  // Its shadow slides across the sand below.
  const sy = horizonY + span * 0.55
  const shadow = ctx.createRadialGradient(
    h.x + 30 * unit,
    sy,
    0,
    h.x + 30 * unit,
    sy,
    46 * unit,
  )
  shadow.addColorStop(0, 'rgba(60, 20, 15, 0.22)')
  shadow.addColorStop(1, 'rgba(60, 20, 15, 0)')
  ctx.fillStyle = shadow
  ctx.save()
  ctx.translate(0, sy)
  ctx.scale(1, 0.3)
  ctx.translate(0, -sy)
  ctx.fillRect(h.x - 20 * unit, sy - 46 * unit, 100 * unit, 92 * unit)
  ctx.restore()

  const s = 1.3 * unit
  const dir = h.vx > 0 ? 1 : -1
  const flap = Math.sin(h.t * 3) > 0.7 ? Math.sin(h.t * 12) * 4 : 0
  ctx.save()
  ctx.translate(h.x, h.y)
  ctx.scale(dir * s, s)
  ctx.fillStyle = '#2e2220'
  ctx.beginPath()
  ctx.moveTo(-10, 0)
  ctx.quadraticCurveTo(-4, -2, 0, -1)
  ctx.lineTo(6, -2)
  ctx.lineTo(10, 0)
  ctx.lineTo(6, 1.5)
  ctx.lineTo(-2, 2)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-2, -1)
  ctx.quadraticCurveTo(-10, -8 - flap, -26, -5 - flap)
  ctx.lineTo(-20, -2)
  ctx.lineTo(-24, 0)
  ctx.quadraticCurveTo(-10, 1, 2, 0)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(2, -1)
  ctx.quadraticCurveTo(6, -9 - flap, 20, -9 - flap)
  ctx.lineTo(15, -4)
  ctx.lineTo(18, -2)
  ctx.quadraticCurveTo(8, 0, 2, 0.5)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawBirds(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = '#3a2a24'
  ctx.lineWidth = Math.max(0.8, 1.2 * unit)
  ctx.lineCap = 'round'
  for (const bd of birds) {
    const w = (bd.leg === 1 ? 0.5 : Math.sin(bd.flap) * 2.5) * unit
    const s = 3.5 * unit
    ctx.beginPath()
    ctx.moveTo(bd.x - s, bd.y - w)
    ctx.quadraticCurveTo(bd.x - s * 0.4, bd.y - w * 0.3, bd.x, bd.y)
    ctx.quadraticCurveTo(bd.x + s * 0.4, bd.y - w * 0.3, bd.x + s, bd.y - w)
    ctx.stroke()
  }
}

function drawRings(ctx: CanvasRenderingContext2D): void {
  ctx.lineWidth = Math.max(0.8, 1.3 * unit)
  for (const r of rings) {
    if (r.delay > 0) continue
    const a = 1 - r.t / 0.9
    ctx.strokeStyle = `rgba(255, 248, 225, ${a * 0.85})`
    ctx.beginPath()
    ctx.arc(r.x, r.y, (4 + r.t * 26) * unit, -Math.PI * 0.85, -Math.PI * 0.15)
    ctx.stroke()
  }
}

function drawMotes(ctx: CanvasRenderingContext2D): void {
  for (const p of motes) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1)
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.size, 0, TWO_PI)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawScene(): void {
  const ctx = context
  if (!ctx) return
  const day = sunRise()
  const night = 1 - smooth(day / 0.45)
  ctx.clearRect(0, 0, width, height)
  if (skyCanvas) ctx.drawImage(skyCanvas, 0, 0, width, height)
  // Full day washes the top of the sky blue; night turns it navy.
  const blue = ctx.createLinearGradient(0, 0, 0, horizonY)
  blue.addColorStop(
    0,
    `rgba(110, 165, 220, ${smooth((day - 0.4) / 0.6) * 0.85})`,
  )
  blue.addColorStop(
    1,
    `rgba(200, 220, 235, ${smooth((day - 0.5) / 0.5) * 0.5})`,
  )
  ctx.fillStyle = blue
  ctx.fillRect(0, 0, width, horizonY + 2)
  ctx.fillStyle = `rgba(10, 12, 40, ${night * 0.72})`
  ctx.fillRect(0, 0, width, horizonY + 2)
  drawStars(ctx, night)
  drawSun(ctx)
  if (landCanvas) ctx.drawImage(landCanvas, 0, 0, width, height)

  // Low warm light near the sun, cooler shade at night.
  const s = sunPos()
  const wash = ctx.createRadialGradient(
    s.x,
    horizonY,
    0,
    s.x,
    horizonY,
    width * 0.7,
  )
  wash.addColorStop(0, `rgba(255, 190, 120, ${0.18 * (1 - night)})`)
  wash.addColorStop(1, 'rgba(255, 190, 120, 0)')
  ctx.fillStyle = wash
  ctx.fillRect(0, horizonY - 30 * unit, width, span + 30 * unit)

  const items: Drawable[] = []
  for (const b of burrows) items.push({ y: b.y - 0.5, kind: 'burrow', item: b })
  for (const m of meerkats) items.push({ y: m.y, kind: 'meerkat', item: m })
  for (const bt of beetles) items.push({ y: bt.y, kind: 'beetle', item: bt })
  items.push({ y: moundY, kind: 'mound', item: null })
  items.sort((a, b) => a.y - b.y)
  for (const d of items) {
    if (d.kind === 'burrow') drawBurrow(ctx, d.item)
    else if (d.kind === 'meerkat') drawMeerkat(ctx, d.item)
    else if (d.kind === 'beetle') drawBeetle(ctx, d.item)
    else drawMound(ctx)
  }

  ctx.fillStyle = `rgba(14, 14, 44, ${night * 0.5})`
  ctx.fillRect(0, horizonY - 40 * unit, width, span + 40 * unit)

  drawMotes(ctx)
  drawRings(ctx)
  drawBirds(ctx)
  if (hawk) drawHawk(ctx, hawk)
}

// ---------- input ----------

function handlePointerMove(event: PointerEvent): void {
  const point = canvasPoint(event)
  if (!point) return
  pointerX = point.x
  pointerY = point.y
  lastPointerMoveTs = performance.now()
}

function handlePointerDown(event: PointerEvent): void {
  if (reducedMotion) return
  const point = canvasPoint(event)
  if (!point) return

  // A meerkat: it stands up and peeps.
  for (let i = meerkats.length - 1; i >= 0; i -= 1) {
    const m = meerkats[i]
    if (!m || !above(m)) continue
    const k = scaleOf(m)
    const top = m.y - m.lift - lerp(12, 34, m.up) * k
    if (
      Math.abs(point.x - m.x) < 12 * k &&
      point.y > top &&
      point.y < m.y - m.lift + 2 * k
    ) {
      if (idle(m)) {
        m.state = 'stand'
        m.timer = 2
      }
      peep(m, 2)
      return
    }
  }

  // A burrow: up to two meerkats pop out of it.
  for (let i = 0; i < burrows.length; i += 1) {
    const b = burrows[i]
    if (!b) continue
    const k = depthScale(b.y) * unit * BODY
    if (Math.abs(point.x - b.x) < 26 * k && Math.abs(point.y - b.y) < 12 * k) {
      let popped = 0
      for (const m of meerkats) {
        if (m.burrow !== i || m.state !== 'under' || popped >= 2) continue
        m.timer = 0
        m.state = 'emerge'
        m.up = 1
        m.upTarget = 1
        popped += 1
      }
      if (popped === 0) {
        for (const m of meerkats) {
          if (m.burrow === i && idle(m)) {
            m.state = 'stand'
            m.timer = 2
            m.dir = b.x > m.x ? 1 : -1
          }
        }
      }
      puff(b.x, b.y, 6)
      return
    }
  }

  if (point.y < horizonY) {
    // Sky: a hawk glides over from that side (or weavers if one is already up).
    if (hawk) {
      spawnBird()
      spawnBird()
    } else {
      spawnHawk(point.x < width / 2)
    }
    return
  }
  // Sand: a beetle for the nearest forager.
  spawnBeetle(point.x, point.y)
  puff(point.x, point.y, 3)
}

// ---------- lifecycle ----------

function resetScene(): void {
  seedState = 20261214
  clock = reducedMotion ? SUN_CYCLE * 0.3 : SUN_CYCLE * 0.11
  hawk = null
  hawkTimer = 30
  alarmHold = 0
  birdTimer = 1.5
  sentinelTimer = 0
  beetles.length = 0
  birds.length = 0
  rings.length = 0
  motes.length = 0
  buildStars()
  buildMob()
  const seconds = reducedMotion ? 14 : 5
  const step = 1 / 30
  for (let t = 0; t < seconds; t += step) simulate(step)
  if (reducedMotion) {
    // A still frame: the sentinel on watch, the mob out foraging.
    hawk = null
    rings.length = 0
    motes.length = 0
    for (const m of meerkats) {
      if (m === sentinel) {
        m.x = moundX
        m.y = moundY + 1
        m.state = 'sentinel'
        m.lift = moundH * 0.86
        m.up = 1
        m.look = 0
      } else if (
        m.state !== 'stand' &&
        m.state !== 'bask' &&
        m.state !== 'dig'
      ) {
        m.state = 'stand'
        m.sink = 0
        m.up = 1
        m.look = 0
      } else {
        m.up = m.upTarget
      }
    }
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

  const portrait = width < height
  unit = clamp(Math.min(width / 900, height / 800), 0.5, 1.6)
  horizonY = height * (portrait ? 0.45 : 0.5)
  span = height - horizonY
  sunR = 30 * unit
  seedState = 14122026
  buildBurrows()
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
  skyCanvas = null
  landCanvas = null
  hawk = null
  sentinel = null
  burrows.length = 0
  meerkats.length = 0
  beetles.length = 0
  birds.length = 0
  rings.length = 0
  motes.length = 0
  stars.length = 0
})
</script>

<style scoped>
.meerkat-mob-sunrise {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
