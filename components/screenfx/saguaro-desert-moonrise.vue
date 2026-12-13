<template>
  <canvas ref="canvasRef" class="saguaro-desert-moonrise" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// The Sonoran desert just after sunset. A huge full moon climbs slowly out
// from behind a line of distant mesas while the last rose light drains from
// the sky and the stars come out one by one. Tall saguaros stand across the
// sand, their arm tips crowned with night-blooming flowers that open wider
// as the moon gets higher. Tiny elf owls live in holes pecked into the
// trunks: they peek out, blink and sometimes flutter off to hunt moths
// before coming home. Long-nosed bats swoop from flower to flower in little
// hovering visits that shake loose glittering pollen. Jackrabbits hop
// between the creosote bushes, pausing with their huge ears glowing pink
// against the moon, and every so often a breeze sends a tumbleweed
// bouncing across the flats. Now and then a shooting star slides over.
// Hover and the jackrabbits near you freeze, ears up, then bound away if
// you come too close; click a saguaro to call its owl out with a hoot,
// click the sand to set a tumbleweed rolling from there, or click the sky
// to send a flight of bats out to the flowers.

type OwlState = 'hidden' | 'peek' | 'out' | 'away'
type HareState = 'sit' | 'hop' | 'alert' | 'bolt'

interface Arm {
  side: number
  at: number
  out: number
  up: number
}

interface Flower {
  x: number
  y: number
  bloom: number
  phase: number
  shake: number
}

interface Saguaro {
  x: number
  y: number
  h: number
  w: number
  arms: Arm[]
  holeAt: number
  holeSide: number
  owl: OwlState
  owlT: number
  owlTimer: number
  blink: number
  hoot: number
  flowers: Flower[]
}

interface Hare {
  state: HareState
  x: number
  y: number
  dir: number
  hopT: number
  hopDur: number
  hopDist: number
  fromX: number
  fromY: number
  toY: number
  timer: number
  ear: number
  size: number
}

interface Tumbleweed {
  x: number
  y: number
  ground: number
  vx: number
  vy: number
  r: number
  spin: number
  life: number
}

interface Bat {
  x: number
  y: number
  vx: number
  vy: number
  flap: number
  target: number
  flower: number
  visit: number
  size: number
  leaving: boolean
}

interface OwlFlight {
  x: number
  y: number
  home: number
  t: number
  dur: number
  dir: number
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
  appear: number
  phase: number
}

interface Bush {
  x: number
  y: number
  r: number
}

interface ShootingStar {
  x: number
  y: number
  vx: number
  vy: number
  life: number
}

const TWO_PI = Math.PI * 2
const MAX_MOTES = 180
const MAX_BATS = 12
const MAX_WEEDS = 5
const MOON_CYCLE = 150
const POINTER_MEMORY_MS = 2200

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
let moonR = 1
let weedTimer = 0
let batTimer = 0
let starTimer = 0

const saguaros: Saguaro[] = []
const hares: Hare[] = []
const weeds: Tumbleweed[] = []
const bats: Bat[] = []
const owlFlights: OwlFlight[] = []
const motes: Mote[] = []
const stars: Star[] = []
const bushes: Bush[] = []
const shooting: ShootingStar[] = []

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
  return 0.35 + 0.95 * depth(y)
}

// Moon progress through a slow time-lapse rise and set: 0 at the horizon,
// 1 high up. It lingers at the top so most of the cycle is full night.
function moonRise(): number {
  const p = (clock % MOON_CYCLE) / MOON_CYCLE
  return smooth(1.6 * (1 - Math.abs(2 * p - 1)))
}

function moonPos(): { x: number; y: number } {
  const r = moonRise()
  return {
    x: width * (0.68 - 0.1 * r),
    y: horizonY + moonR * 0.6 - r * (horizonY * 0.62 + moonR),
  }
}

// Night deepens as the moon rises (0 dusk, 1 full night).
function nightness(): number {
  return clamp(0.25 + moonRise() * 0.75, 0, 1)
}

function trunkTop(s: Saguaro): number {
  return s.y - s.h * depthScale(s.y) * unit
}

function holePos(s: Saguaro): { x: number; y: number } {
  const k = depthScale(s.y) * unit
  return {
    x: s.x + s.holeSide * s.w * 0.18 * k,
    y: s.y - s.h * s.holeAt * k,
  }
}

function armTip(s: Saguaro, a: Arm): { x: number; y: number } {
  const k = depthScale(s.y) * unit
  return {
    x: s.x + a.side * (s.w * 0.5 + a.out) * k,
    y: s.y - (s.h * a.at + a.up) * k,
  }
}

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

function puffDust(x: number, y: number, count: number, strength: number): void {
  const k = depthScale(y) * unit
  for (let i = 0; i < count; i += 1) {
    const a = -Math.PI * (0.1 + random() * 0.8)
    const v = (14 + random() * 30) * strength * k
    addMote(
      x + (random() - 0.5) * 10 * k,
      y,
      Math.cos(a) * v,
      Math.sin(a) * v * 0.6,
      0.6 + random() * 0.6,
      (1.5 + random() * 2.5) * k,
      'rgba(214, 180, 150, 0.5)',
    )
  }
}

function pollen(x: number, y: number, count: number): void {
  for (let i = 0; i < count; i += 1) {
    addMote(
      x + (random() - 0.5) * 6 * unit,
      y + (random() - 0.5) * 4 * unit,
      (random() - 0.5) * 14 * unit,
      (8 + random() * 16) * unit,
      1 + random() * 1.2,
      (0.8 + random() * 1.2) * unit,
      'rgba(255, 238, 170, 0.9)',
    )
  }
}

// ---------- scene construction ----------

function buildStars(): void {
  stars.length = 0
  const count = Math.round(clamp((width * horizonY) / 2200, 60, 260))
  for (let i = 0; i < count; i += 1) {
    const y = random() * horizonY * 0.92
    stars.push({
      x: random() * width,
      y,
      r: (0.4 + random() * random() * 1.4) * unit,
      // Higher stars come out first.
      appear: clamp(y / horizonY + random() * 0.35, 0, 1),
      phase: random() * TWO_PI,
    })
  }
}

function buildSaguaros(): void {
  saguaros.length = 0
  const count = Math.round(clamp(width / 210, 4, 8))
  for (let i = 0; i < count; i += 1) {
    const lane = (i + 0.2 + random() * 0.6) / count
    const y = horizonY + span * (0.12 + 0.8 * random())
    const h = 170 + random() * 90
    const w = 24 + random() * 8
    const arms: Arm[] = []
    const armCount = random() < 0.15 ? 0 : 1 + Math.floor(random() * 3)
    for (let a = 0; a < armCount; a += 1) {
      arms.push({
        side: a % 2 === 0 ? (random() < 0.5 ? -1 : 1) : 0,
        at: 0.35 + random() * 0.3,
        out: 14 + random() * 14,
        up: 30 + random() * 45,
      })
    }
    // Alternate unassigned sides so arms do not overlap.
    let last = 1
    for (const a of arms) {
      if (a.side === 0) a.side = -last
      last = a.side
    }
    const s: Saguaro = {
      x: lane * width,
      y,
      h,
      w,
      arms,
      holeAt: 0.55 + random() * 0.25,
      holeSide: random() < 0.5 ? -1 : 1,
      owl: 'hidden',
      owlT: 0,
      owlTimer: 3 + random() * 14,
      blink: random() * 4,
      hoot: 0,
      flowers: [],
    }
    const tips = arms.map((a) => armTip(s, a))
    tips.push({ x: s.x, y: trunkTop(s) })
    const k = depthScale(y) * unit
    for (const tip of tips) {
      s.flowers.push({
        x: (tip.x - s.x) / k,
        y: (tip.y - s.y) / k,
        bloom: 0,
        phase: random() * TWO_PI,
        shake: 0,
      })
    }
    saguaros.push(s)
  }
  saguaros.sort((a, b) => a.y - b.y)
}

function buildBushes(): void {
  bushes.length = 0
  const count = Math.round(clamp(width / 70, 10, 26))
  for (let i = 0; i < count; i += 1) {
    const y = horizonY + span * (0.05 + 0.92 * random())
    bushes.push({ x: random() * width, y, r: 10 + random() * 14 })
  }
  bushes.sort((a, b) => a.y - b.y)
}

function makeHare(x: number, y: number): Hare {
  return {
    state: 'sit',
    x,
    y,
    dir: random() < 0.5 ? -1 : 1,
    hopT: 0,
    hopDur: 0.4,
    hopDist: 0,
    fromX: x,
    fromY: y,
    toY: y,
    timer: 1 + random() * 4,
    ear: 0,
    size: 1.35 + random() * 0.45,
  }
}

function buildHares(): void {
  hares.length = 0
  const count = Math.round(clamp(width / 360, 2, 5))
  for (let i = 0; i < count; i += 1) {
    hares.push(
      makeHare(random() * width, horizonY + span * (0.2 + 0.75 * random())),
    )
  }
}

function addWeed(x: number, ground: number, dir: number): void {
  if (weeds.length >= MAX_WEEDS) weeds.shift()
  const k = depthScale(ground) * unit
  weeds.push({
    x,
    y: ground - 30 * k,
    ground,
    vx: dir * (55 + random() * 40) * k,
    vy: 0,
    r: (11 + random() * 6) * k,
    spin: random() * TWO_PI,
    life: 0,
  })
}

function bloomingFlower(): { s: number; f: number } | null {
  const options: { s: number; f: number }[] = []
  saguaros.forEach((s, si) => {
    s.flowers.forEach((fl, fi) => {
      if (fl.bloom > 0.35) options.push({ s: si, f: fi })
    })
  })
  if (options.length === 0) return null
  return options[Math.floor(random() * options.length)] ?? null
}

function addBat(fromX: number, fromY: number): void {
  if (bats.length >= MAX_BATS) bats.shift()
  const target = bloomingFlower()
  bats.push({
    x: fromX,
    y: fromY,
    vx: (random() - 0.5) * 60 * unit,
    vy: (random() - 0.5) * 30 * unit,
    flap: random() * TWO_PI,
    target: target?.s ?? -1,
    flower: target?.f ?? -1,
    visit: 0,
    size: (0.8 + random() * 0.4) * unit,
    leaving: target === null,
  })
}

// ---------- behaviour ----------

function callOwl(s: Saguaro, hoot: boolean): void {
  if (s.owl === 'away') return
  s.owl = 'out'
  s.owlT = 0
  s.owlTimer = 4 + random() * 4
  if (hoot) s.hoot = 1.4
}

function updateSaguaros(dt: number): void {
  const night = nightness()
  saguaros.forEach((s, si) => {
    s.blink -= dt
    if (s.blink < -0.15) s.blink = 2 + random() * 4
    s.hoot = Math.max(0, s.hoot - dt)
    s.owlT += dt
    s.owlTimer -= dt
    for (const fl of s.flowers) {
      const target =
        smooth((night - 0.35) / 0.55) * (0.85 + 0.15 * Math.sin(fl.phase))
      fl.bloom += (target - fl.bloom) * Math.min(1, dt * 0.4)
      fl.shake = Math.max(0, fl.shake - dt * 1.6)
    }
    if (s.owlTimer > 0) return
    switch (s.owl) {
      case 'hidden':
        s.owl = 'peek'
        s.owlT = 0
        s.owlTimer = 2 + random() * 4
        break
      case 'peek':
        if (random() < 0.45) {
          callOwl(s, random() < 0.4)
        } else {
          s.owl = 'hidden'
          s.owlT = 0
          s.owlTimer = 5 + random() * 12
        }
        break
      case 'out':
        if (random() < 0.4 && night > 0.4) {
          // Off to hunt moths, back in a while.
          const h = holePos(s)
          s.owl = 'away'
          s.owlT = 0
          s.owlTimer = 999
          owlFlights.push({
            x: h.x,
            y: h.y,
            home: si,
            t: 0,
            dur: 7 + random() * 5,
            dir: random() < 0.5 ? -1 : 1,
          })
        } else {
          s.owl = 'peek'
          s.owlT = 0
          s.owlTimer = 1.5 + random() * 2
        }
        break
      case 'away':
        break
    }
  })
}

function updateOwlFlights(dt: number): void {
  for (let i = owlFlights.length - 1; i >= 0; i -= 1) {
    const f = owlFlights[i]
    if (!f) continue
    const s = saguaros[f.home]
    if (!s) {
      owlFlights.splice(i, 1)
      continue
    }
    f.t += dt
    const p = f.t / f.dur
    const h = holePos(s)
    // A lazy loop out over the flats and back to the hole.
    const loopR = 90 * unit * depthScale(s.y)
    const a = p * TWO_PI
    f.x = h.x + f.dir * Math.sin(a) * loopR * 1.6
    f.y = h.y - Math.sin(a * 0.5) * loopR * 0.9 + Math.sin(a * 3) * 6 * unit
    if (p >= 1) {
      owlFlights.splice(i, 1)
      s.owl = 'out'
      s.owlT = 0
      s.owlTimer = 2 + random() * 3
    }
  }
}

function startHop(h: Hare, dist: number, dur: number): void {
  h.hopT = 0
  h.hopDur = dur
  h.hopDist = dist
  h.fromX = h.x
  h.fromY = h.y
  h.toY = clamp(
    h.y + (random() - 0.5) * 30 * unit,
    horizonY + span * 0.12,
    height - 8 * unit,
  )
}

function updateHares(dt: number): void {
  const near = pointerActive()
  for (const h of hares) {
    const k = depthScale(h.y) * unit * h.size
    const pd = near ? Math.hypot(pointerX - h.x, pointerY - h.y) : Infinity
    if (h.state !== 'bolt' && h.state !== 'hop') {
      if (pd < 70 * k) {
        h.state = 'bolt'
        h.dir = pointerX < h.x ? 1 : -1
        startHop(h, 70 * k, 0.32)
        puffDust(h.x, h.y, 5, 1)
      } else if (pd < 190 * k) {
        h.state = 'alert'
        h.timer = 1 + random()
      }
    }
    const earTarget = h.state === 'alert' || h.state === 'bolt' ? 1 : 0.35
    h.ear += (earTarget - h.ear) * Math.min(1, dt * 6)
    if (h.state === 'hop' || h.state === 'bolt') {
      h.hopT += dt
      const p = clamp(h.hopT / h.hopDur, 0, 1)
      h.x = h.fromX + h.dir * h.hopDist * p
      h.y = h.fromY + (h.toY - h.fromY) * p
      if (p >= 1) {
        puffDust(h.x, h.y, 2, 0.5)
        if (h.state === 'bolt' && pd < 220 * k && random() < 0.8) {
          startHop(h, 70 * k, 0.32)
        } else {
          h.state = 'sit'
          h.timer = 1.5 + random() * 4
        }
      }
    } else {
      h.timer -= dt
      if (h.timer <= 0) {
        h.state = 'hop'
        if (random() < 0.25) h.dir = -h.dir
        startHop(h, (22 + random() * 18) * k, 0.38 + random() * 0.1)
      }
    }
    // Wrap around the edges, re-entering at a new depth.
    const margin = 40 * unit
    if (h.x < -margin || h.x > width + margin) {
      const y = horizonY + span * (0.2 + 0.75 * random())
      h.x = h.x < 0 ? width + margin * 0.8 : -margin * 0.8
      h.y = y
      h.fromX = h.x
      h.fromY = y
      h.toY = y
      h.state = 'sit'
      h.timer = 1 + random() * 2
    }
  }
}

function updateWeeds(dt: number): void {
  weedTimer -= dt
  if (weedTimer <= 0) {
    weedTimer = 9 + random() * 12
    const dir = random() < 0.7 ? 1 : -1
    addWeed(
      dir > 0 ? -30 * unit : width + 30 * unit,
      horizonY + span * (0.15 + 0.8 * random()),
      dir,
    )
  }
  for (let i = weeds.length - 1; i >= 0; i -= 1) {
    const w = weeds[i]
    if (!w) continue
    w.life += dt
    w.vy += 260 * unit * depthScale(w.ground) * dt
    w.x += w.vx * dt
    w.y += w.vy * dt
    w.spin += (w.vx / Math.max(1, w.r)) * dt
    const floor = w.ground - w.r
    if (w.y > floor) {
      w.y = floor
      const bounce = (40 + random() * 50) * unit * depthScale(w.ground)
      w.vy = -bounce
      puffDust(w.x, w.ground, 3, 0.7)
    }
    if (w.x < -80 * unit || w.x > width + 80 * unit || w.life > 60) {
      weeds.splice(i, 1)
    }
  }
}

function updateBats(dt: number): void {
  batTimer -= dt
  if (batTimer <= 0 && nightness() > 0.5) {
    batTimer = 6 + random() * 8
    addBat(random() < 0.5 ? -20 * unit : width + 20 * unit, horizonY * 0.4)
  }
  for (let i = bats.length - 1; i >= 0; i -= 1) {
    const b = bats[i]
    if (!b) continue
    b.flap += dt * 22
    const s = saguaros[b.target]
    const fl = s?.flowers[b.flower]
    if (!b.leaving && s && fl) {
      const tx = s.x + fl.x * depthScale(s.y) * unit
      const ty = s.y + fl.y * depthScale(s.y) * unit - 8 * unit
      const dx = tx - b.x
      const dy = ty - b.y
      const d = Math.hypot(dx, dy)
      if (d < 10 * unit) {
        // Hover-feeding at the bloom.
        b.visit += dt
        b.vx *= 0.8
        b.vy *= 0.8
        b.x += Math.sin(clock * 9 + i) * 0.4
        fl.shake = 1
        if (random() < dt * 8) pollen(tx, ty + 6 * unit, 1)
        if (b.visit > 1.2 + random() * 0.6) {
          b.visit = 0
          if (random() < 0.55) {
            const next = bloomingFlower()
            if (next) {
              b.target = next.s
              b.flower = next.f
            } else b.leaving = true
          } else b.leaving = true
          b.vy = -60 * unit
        }
      } else {
        const speed = 120 * unit
        b.vx += ((dx / d) * speed - b.vx) * Math.min(1, dt * 3)
        b.vy += ((dy / d) * speed - b.vy) * Math.min(1, dt * 3)
      }
    } else {
      b.leaving = true
      b.vy += (-50 * unit - b.vy) * Math.min(1, dt)
      b.vx += (Math.sign(b.vx || 1) * 140 * unit - b.vx) * Math.min(1, dt)
    }
    // Jittery bat flight.
    b.x += (b.vx + Math.sin(clock * 7 + i * 3) * 25 * unit) * dt
    b.y += (b.vy + Math.cos(clock * 6 + i * 2) * 18 * unit) * dt
    if (
      b.leaving &&
      (b.x < -60 * unit || b.x > width + 60 * unit || b.y < -60 * unit)
    ) {
      bats.splice(i, 1)
    }
  }
}

function updateSky(dt: number): void {
  starTimer -= dt
  if (starTimer <= 0 && nightness() > 0.55) {
    starTimer = 10 + random() * 16
    const fromLeft = random() < 0.5
    shooting.push({
      x: width * (fromLeft ? 0.1 + random() * 0.4 : 0.5 + random() * 0.4),
      y: horizonY * (0.05 + random() * 0.3),
      vx: (fromLeft ? 1 : -1) * (380 + random() * 200) * unit,
      vy: (140 + random() * 80) * unit,
      life: 0.9,
    })
  }
  for (let i = shooting.length - 1; i >= 0; i -= 1) {
    const s = shooting[i]
    if (!s) continue
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.life -= dt
    if (s.life <= 0) shooting.splice(i, 1)
  }
}

function updateMotes(dt: number): void {
  for (let i = motes.length - 1; i >= 0; i -= 1) {
    const m = motes[i]
    if (!m) continue
    m.life -= dt
    if (m.life <= 0) {
      motes.splice(i, 1)
      continue
    }
    m.x += m.vx * dt
    m.y += m.vy * dt
    m.vx *= 1 - dt * 1.5
    m.vy *= 1 - dt * 1.2
  }
}

function simulate(dt: number): void {
  clock += dt
  updateSaguaros(dt)
  updateOwlFlights(dt)
  updateHares(dt)
  updateWeeds(dt)
  updateBats(dt)
  updateSky(dt)
  updateMotes(dt)
}

// ---------- drawing ----------

function buildBackground(): void {
  skyCanvas = document.createElement('canvas')
  landCanvas = document.createElement('canvas')
  const ratio = Math.min(window.devicePixelRatio || 1, 2)
  for (const c of [skyCanvas, landCanvas]) {
    c.width = Math.round(width * ratio)
    c.height = Math.round(height * ratio)
  }
  const sky = skyCanvas.getContext('2d')
  const land = landCanvas.getContext('2d')
  if (!sky || !land) return
  sky.setTransform(ratio, 0, 0, ratio, 0, 0)
  land.setTransform(ratio, 0, 0, ratio, 0, 0)

  const g = sky.createLinearGradient(0, 0, 0, horizonY)
  g.addColorStop(0, '#0b1030')
  g.addColorStop(0.5, '#27234f')
  g.addColorStop(0.82, '#6a3f66')
  g.addColorStop(1, '#c97a6a')
  sky.fillStyle = g
  sky.fillRect(0, 0, width, horizonY + 2)

  // Far mesas, two layers.
  const layers = [
    { color: '#3a2b4a', top: 0.12, rough: 0.05 },
    { color: '#2a2038', top: 0.06, rough: 0.035 },
  ]
  layers.forEach((layer, li) => {
    land.fillStyle = layer.color
    land.beginPath()
    land.moveTo(0, horizonY + 2)
    let x = 0
    while (x < width) {
      const flat = 60 + random() * 160
      const isMesa = random() < 0.45
      const h = isMesa
        ? horizonY * (layer.top + random() * layer.top)
        : horizonY * random() * layer.rough
      const slope = 12 + random() * 20
      land.lineTo(x + slope, horizonY - h)
      land.lineTo(x + flat - slope, horizonY - h + (random() - 0.5) * 3)
      land.lineTo(x + flat, horizonY - h * 0.2 * li)
      x += flat
    }
    land.lineTo(width, horizonY + 2)
    land.closePath()
    land.fill()
  })

  // Desert floor.
  const fg = land.createLinearGradient(0, horizonY, 0, height)
  fg.addColorStop(0, '#3b2c3e')
  fg.addColorStop(0.4, '#4d3a42')
  fg.addColorStop(1, '#5c4740')
  land.fillStyle = fg
  land.fillRect(0, horizonY, width, height - horizonY)

  // Wind-combed sand streaks and pebbles.
  for (let i = 0; i < 90; i += 1) {
    const y = horizonY + span * random()
    const k = depthScale(y)
    land.strokeStyle = `rgba(230, 190, 170, ${0.04 + 0.05 * k})`
    land.lineWidth = Math.max(1, 1.2 * k * unit)
    const x = random() * width
    const len = (30 + random() * 90) * k * unit
    land.beginPath()
    land.moveTo(x, y)
    land.quadraticCurveTo(x + len / 2, y - 3 * k, x + len, y)
    land.stroke()
  }
  for (let i = 0; i < 160; i += 1) {
    const y = horizonY + span * random()
    const k = depthScale(y)
    land.fillStyle = 'rgba(30, 20, 30, 0.35)'
    land.beginPath()
    land.ellipse(
      random() * width,
      y,
      (1 + random() * 2) * k * unit,
      (0.6 + random()) * k * unit,
      0,
      0,
      TWO_PI,
    )
    land.fill()
  }
}

function drawStars(ctx: CanvasRenderingContext2D, night: number): void {
  for (const s of stars) {
    const vis = clamp((night - (1 - s.appear) * 0.75) * 3, 0, 1)
    if (vis <= 0) continue
    const tw = 0.65 + 0.35 * Math.sin(clock * 2.2 + s.phase)
    ctx.fillStyle = `rgba(240, 236, 255, ${vis * tw * 0.9})`
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, TWO_PI)
    ctx.fill()
  }
  for (const s of shooting) {
    const a = clamp(s.life / 0.9, 0, 1)
    const tail = 0.12
    const grad = ctx.createLinearGradient(
      s.x,
      s.y,
      s.x - s.vx * tail,
      s.y - s.vy * tail,
    )
    grad.addColorStop(0, `rgba(255, 250, 230, ${a})`)
    grad.addColorStop(1, 'rgba(255, 250, 230, 0)')
    ctx.strokeStyle = grad
    ctx.lineWidth = 1.6 * unit
    ctx.beginPath()
    ctx.moveTo(s.x, s.y)
    ctx.lineTo(s.x - s.vx * tail, s.y - s.vy * tail)
    ctx.stroke()
  }
}

function drawMoon(ctx: CanvasRenderingContext2D): void {
  const m = moonPos()
  const r = moonRise()
  // Low moons look bigger and warmer.
  const size = moonR * (1.15 - 0.15 * r)
  const glow = ctx.createRadialGradient(
    m.x,
    m.y,
    size * 0.8,
    m.x,
    m.y,
    size * 4,
  )
  glow.addColorStop(0, 'rgba(255, 226, 180, 0.35)')
  glow.addColorStop(1, 'rgba(255, 226, 180, 0)')
  ctx.fillStyle = glow
  ctx.beginPath()
  ctx.arc(m.x, m.y, size * 4, 0, TWO_PI)
  ctx.fill()
  const warm = 1 - r
  const body = ctx.createRadialGradient(
    m.x - size * 0.3,
    m.y - size * 0.3,
    size * 0.1,
    m.x,
    m.y,
    size,
  )
  body.addColorStop(0, `rgb(255, ${248 - warm * 20}, ${232 - warm * 70})`)
  body.addColorStop(
    1,
    `rgb(${238 - warm * 10}, ${214 - warm * 40}, ${180 - warm * 80})`,
  )
  ctx.fillStyle = body
  ctx.beginPath()
  ctx.arc(m.x, m.y, size, 0, TWO_PI)
  ctx.fill()
  // Maria.
  ctx.fillStyle = 'rgba(160, 130, 120, 0.22)'
  const spots = [
    [-0.3, -0.2, 0.28],
    [0.2, -0.35, 0.18],
    [0.15, 0.2, 0.32],
    [-0.35, 0.35, 0.16],
  ] as const
  for (const [dx, dy, rr] of spots) {
    ctx.beginPath()
    ctx.arc(m.x + dx * size, m.y + dy * size, rr * size, 0, TWO_PI)
    ctx.fill()
  }
}

function drawBush(ctx: CanvasRenderingContext2D, b: Bush): void {
  const k = depthScale(b.y) * unit
  ctx.fillStyle = '#2b2a2c'
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI * (0.15 + i * 0.175)
    ctx.beginPath()
    ctx.ellipse(
      b.x + Math.cos(a) * b.r * 0.6 * k,
      b.y + Math.sin(a) * b.r * 0.5 * k,
      b.r * 0.55 * k,
      b.r * 0.4 * k,
      0,
      0,
      TWO_PI,
    )
    ctx.fill()
  }
}

function drawFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  fl: Flower,
  k: number,
): void {
  const open = fl.bloom
  const wob = Math.sin(clock * 30) * fl.shake * 1.5 * k
  const r = (3 + 6 * open) * k
  ctx.save()
  ctx.translate(x + wob, y - 2 * k)
  if (open > 0.2) {
    ctx.fillStyle = `rgba(255, 250, 235, ${0.15 * open})`
    ctx.beginPath()
    ctx.arc(0, 0, r * 2, 0, TWO_PI)
    ctx.fill()
  }
  const petals = 8
  ctx.fillStyle = '#f7f1e3'
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * TWO_PI + fl.phase
    const spread = 0.35 + 0.65 * open
    ctx.beginPath()
    ctx.ellipse(
      Math.cos(a) * r * 0.5 * spread,
      Math.sin(a) * r * 0.35 * spread - r * 0.2,
      r * 0.45,
      r * 0.22,
      a,
      0,
      TWO_PI,
    )
    ctx.fill()
  }
  ctx.fillStyle = '#e8c24a'
  ctx.beginPath()
  ctx.arc(0, -r * 0.2, r * 0.22, 0, TWO_PI)
  ctx.fill()
  ctx.restore()
}

function drawOwl(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  k: number,
  amount: number,
  blink: boolean,
  flying: boolean,
): void {
  ctx.save()
  ctx.translate(x, y)
  if (!flying) {
    // Clip to the hole so the owl rises out of it.
    ctx.beginPath()
    ctx.rect(-12 * k, -40 * k, 24 * k, 40 * k + 5 * k)
    ctx.clip()
  }
  const lift = flying ? 0 : (1 - amount) * 14 * k
  ctx.translate(0, lift)
  if (flying) {
    const flap = Math.sin(clock * 16) * 0.8
    ctx.fillStyle = '#6a5240'
    for (const side of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(0, -3 * k)
      ctx.quadraticCurveTo(
        side * 9 * k,
        (-8 + flap * 6) * k,
        side * 13 * k,
        flap * 4 * k,
      )
      ctx.quadraticCurveTo(side * 6 * k, 0, 0, 2 * k)
      ctx.fill()
    }
  }
  ctx.fillStyle = '#7b5f48'
  ctx.beginPath()
  ctx.ellipse(0, -4 * k, 5.5 * k, 7 * k, 0, 0, TWO_PI)
  ctx.fill()
  ctx.fillStyle = '#c9ac88'
  ctx.beginPath()
  ctx.ellipse(0, -6 * k, 4.6 * k, 3.6 * k, 0, 0, TWO_PI)
  ctx.fill()
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#ffe58a'
    ctx.beginPath()
    if (blink)
      ctx.ellipse(side * 2 * k, -6.5 * k, 1.5 * k, 0.4 * k, 0, 0, TWO_PI)
    else ctx.arc(side * 2 * k, -6.5 * k, 1.5 * k, 0, TWO_PI)
    ctx.fill()
    if (!blink) {
      ctx.fillStyle = '#1c140f'
      ctx.beginPath()
      ctx.arc(side * 2 * k, -6.5 * k, 0.7 * k, 0, TWO_PI)
      ctx.fill()
    }
  }
  ctx.fillStyle = '#8a6a2e'
  ctx.beginPath()
  ctx.moveTo(-0.7 * k, -5 * k)
  ctx.lineTo(0.7 * k, -5 * k)
  ctx.lineTo(0, -3.6 * k)
  ctx.fill()
  ctx.restore()
}

function drawSaguaro(
  ctx: CanvasRenderingContext2D,
  s: Saguaro,
  night: number,
): void {
  const k = depthScale(s.y) * unit
  const w = s.w * k
  const top = trunkTop(s)
  const lit = 0.25 + 0.4 * night
  const body = '#24331f'
  const rim = `rgba(230, 220, 190, ${lit * 0.45})`

  // Shadow on the sand, cast away from the moon.
  const m = moonPos()
  const shadowDir = s.x < m.x ? -1 : 1
  ctx.fillStyle = 'rgba(15, 10, 25, 0.35)'
  ctx.beginPath()
  ctx.ellipse(
    s.x + shadowDir * s.h * 0.25 * k,
    s.y + 2 * k,
    s.h * 0.3 * k,
    4 * k,
    0,
    0,
    TWO_PI,
  )
  ctx.fill()

  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  // Arms: out, then up.
  for (const a of s.arms) {
    const baseY = s.y - s.h * a.at * k
    const tip = armTip(s, a)
    const elbowX = tip.x
    const elbowY = baseY + 2 * k
    ctx.strokeStyle = body
    ctx.lineWidth = w * 0.62
    ctx.beginPath()
    ctx.moveTo(s.x, baseY + w * 0.2)
    ctx.quadraticCurveTo(elbowX, elbowY + w * 0.3, elbowX, elbowY - w * 0.4)
    ctx.lineTo(tip.x, tip.y)
    ctx.stroke()
    ctx.strokeStyle = rim
    ctx.lineWidth = Math.max(1, w * 0.1)
    ctx.beginPath()
    ctx.moveTo(tip.x + a.side * w * 0.22 * shadowDir * -1, elbowY - w * 0.4)
    ctx.lineTo(tip.x + a.side * w * 0.22 * shadowDir * -1, tip.y)
    ctx.stroke()
  }
  // Trunk.
  ctx.strokeStyle = body
  ctx.lineWidth = w
  ctx.beginPath()
  ctx.moveTo(s.x, s.y)
  ctx.lineTo(s.x, top)
  ctx.stroke()
  // Ribs and moonlit rim.
  ctx.strokeStyle = 'rgba(10, 20, 10, 0.45)'
  ctx.lineWidth = Math.max(0.6, w * 0.06)
  for (const off of [-0.25, 0, 0.25]) {
    ctx.beginPath()
    ctx.moveTo(s.x + off * w, s.y)
    ctx.lineTo(s.x + off * w, top)
    ctx.stroke()
  }
  ctx.strokeStyle = rim
  ctx.lineWidth = Math.max(1, w * 0.12)
  ctx.beginPath()
  ctx.moveTo(s.x - shadowDir * w * 0.36, s.y - w * 0.3)
  ctx.lineTo(s.x - shadowDir * w * 0.36, top)
  ctx.stroke()

  // Owl hole and its occupant.
  const h = holePos(s)
  ctx.fillStyle = '#0d120c'
  ctx.beginPath()
  ctx.ellipse(h.x, h.y, 5.5 * k, 7 * k, 0, 0, TWO_PI)
  ctx.fill()
  if (s.owl === 'peek' || s.owl === 'out') {
    const target = s.owl === 'peek' ? 0.45 : 1
    const amount = target * smooth(s.owlT / 0.5)
    drawOwl(ctx, h.x, h.y + 5 * k, k * 1.3, amount, s.blink < 0, false)
  }
  if (s.hoot > 0) {
    const p = 1 - s.hoot / 1.4
    ctx.strokeStyle = `rgba(255, 240, 200, ${0.6 * (1 - p)})`
    ctx.lineWidth = 1.2 * k
    for (let i = 0; i < 2; i += 1) {
      const rr = (10 + p * 26 + i * 8) * k
      ctx.beginPath()
      ctx.arc(h.x, h.y - 6 * k, rr, -Math.PI * 0.8, -Math.PI * 0.2)
      ctx.stroke()
    }
  }

  // Night-blooming flowers on every tip.
  for (const fl of s.flowers) {
    drawFlower(
      ctx,
      s.x + fl.x * depthScale(s.y) * unit,
      s.y + fl.y * depthScale(s.y) * unit,
      fl,
      k,
    )
  }
}

function drawHare(ctx: CanvasRenderingContext2D, h: Hare, night: number): void {
  const k = depthScale(h.y) * unit * h.size
  let lift = 0
  let stretch = 0
  if (h.state === 'hop' || h.state === 'bolt') {
    const p = clamp(h.hopT / h.hopDur, 0, 1)
    lift = Math.sin(p * Math.PI) * (h.state === 'bolt' ? 16 : 9) * k
    stretch = Math.sin(p * Math.PI)
  }
  ctx.fillStyle = 'rgba(15, 10, 25, 0.3)'
  ctx.beginPath()
  ctx.ellipse(h.x, h.y + 1 * k, 9 * k, 2.2 * k, 0, 0, TWO_PI)
  ctx.fill()
  ctx.save()
  ctx.translate(h.x, h.y - lift)
  ctx.scale(h.dir, 1)
  const fur = '#8a7563'
  // Hind body and haunch.
  ctx.fillStyle = fur
  ctx.beginPath()
  ctx.ellipse(
    -2 * k,
    -6 * k,
    (8 + stretch * 3) * k,
    (5.5 - stretch) * k,
    -0.15 - stretch * 0.2,
    0,
    TWO_PI,
  )
  ctx.fill()
  // Head.
  ctx.beginPath()
  ctx.ellipse(6 * k, -10 * k + stretch * 2 * k, 3.6 * k, 3 * k, 0.2, 0, TWO_PI)
  ctx.fill()
  // Ears, glowing pink when the moon is behind them.
  const earAng = -1.25 + (1 - h.ear) * 0.9
  for (const off of [0, 1.4]) {
    ctx.save()
    ctx.translate((5 + off * 0.6) * k, -12 * k + stretch * 2 * k)
    ctx.rotate(earAng - off * 0.08)
    ctx.fillStyle = fur
    ctx.beginPath()
    ctx.ellipse(5 * k, 0, 6 * k, 1.6 * k, 0, 0, TWO_PI)
    ctx.fill()
    ctx.fillStyle = `rgba(240, 150, 160, ${0.35 + 0.4 * night})`
    ctx.beginPath()
    ctx.ellipse(5 * k, 0, 4.6 * k, 0.8 * k, 0, 0, TWO_PI)
    ctx.fill()
    ctx.restore()
  }
  // Eye and tail.
  ctx.fillStyle = '#16100c'
  ctx.beginPath()
  ctx.arc(7 * k, -10.6 * k + stretch * 2 * k, 0.8 * k, 0, TWO_PI)
  ctx.fill()
  ctx.fillStyle = '#e8e0d4'
  ctx.beginPath()
  ctx.arc(-9.5 * k, -7 * k, 1.8 * k, 0, TWO_PI)
  ctx.fill()
  ctx.restore()
}

function drawWeed(ctx: CanvasRenderingContext2D, w: Tumbleweed): void {
  const k = w.r / 12
  const height01 = clamp((w.ground - w.r - w.y) / (40 * k), 0, 1)
  ctx.fillStyle = `rgba(15, 10, 25, ${0.3 * (1 - height01 * 0.6)})`
  ctx.beginPath()
  ctx.ellipse(
    w.x,
    w.ground,
    w.r * (1 - height01 * 0.3),
    w.r * 0.2,
    0,
    0,
    TWO_PI,
  )
  ctx.fill()
  ctx.save()
  ctx.translate(w.x, w.y)
  ctx.rotate(w.spin)
  ctx.strokeStyle = 'rgba(176, 140, 100, 0.85)'
  ctx.lineWidth = Math.max(0.6, 0.9 * k)
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * TWO_PI
    ctx.beginPath()
    ctx.ellipse(0, 0, w.r, w.r * 0.45, a, 0, TWO_PI)
    ctx.stroke()
  }
  ctx.restore()
}

function drawBat(ctx: CanvasRenderingContext2D, b: Bat): void {
  const flap = Math.sin(b.flap)
  const s = b.size
  ctx.save()
  ctx.translate(b.x, b.y)
  ctx.scale(b.vx < 0 ? -1 : 1, 1)
  ctx.fillStyle = '#17121f'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.quadraticCurveTo(
    -5 * s,
    (-6 - flap * 6) * s,
    -11 * s,
    (-2 - flap * 7) * s,
  )
  ctx.quadraticCurveTo(-7 * s, 1 * s, -4 * s, 2 * s)
  ctx.quadraticCurveTo(-2 * s, 1 * s, 0, 2 * s)
  ctx.quadraticCurveTo(2 * s, 1 * s, 4 * s, 2 * s)
  ctx.quadraticCurveTo(7 * s, 1 * s, 11 * s, (-2 - flap * 7) * s)
  ctx.quadraticCurveTo(5 * s, (-6 - flap * 6) * s, 0, 0)
  ctx.fill()
  // Long nose for flower feeding.
  ctx.beginPath()
  ctx.ellipse(2.5 * s, 0.5 * s, 2.6 * s, 1.2 * s, 0.2, 0, TWO_PI)
  ctx.fill()
  ctx.restore()
}

function drawMotes(ctx: CanvasRenderingContext2D): void {
  for (const m of motes) {
    const a = clamp(m.life / m.maxLife, 0, 1)
    ctx.globalAlpha = a
    ctx.fillStyle = m.color
    ctx.beginPath()
    ctx.arc(m.x, m.y, m.size, 0, TWO_PI)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

type Drawable =
  | { y: number; kind: 'saguaro'; item: Saguaro }
  | { y: number; kind: 'hare'; item: Hare }
  | { y: number; kind: 'bush'; item: Bush }
  | { y: number; kind: 'weed'; item: Tumbleweed }

function drawScene(): void {
  const ctx = context
  if (!ctx) return
  const night = nightness()
  ctx.clearRect(0, 0, width, height)
  if (skyCanvas) ctx.drawImage(skyCanvas, 0, 0, width, height)
  // The sky darkens as the moon climbs.
  ctx.fillStyle = `rgba(8, 10, 32, ${night * 0.55})`
  ctx.fillRect(0, 0, width, horizonY + 2)
  drawStars(ctx, night)
  drawMoon(ctx)
  if (landCanvas) ctx.drawImage(landCanvas, 0, 0, width, height)

  // Moonlight wash across the flats.
  const m = moonPos()
  const wash = ctx.createRadialGradient(
    m.x,
    horizonY,
    0,
    m.x,
    horizonY,
    width * 0.7,
  )
  wash.addColorStop(0, `rgba(255, 225, 190, ${0.06 + 0.1 * moonRise()})`)
  wash.addColorStop(1, 'rgba(255, 225, 190, 0)')
  ctx.fillStyle = wash
  ctx.fillRect(0, horizonY, width, span)
  ctx.fillStyle = `rgba(10, 10, 35, ${night * 0.3})`
  ctx.fillRect(0, horizonY, width, span)

  const items: Drawable[] = []
  for (const s of saguaros) items.push({ y: s.y, kind: 'saguaro', item: s })
  for (const h of hares) items.push({ y: h.y, kind: 'hare', item: h })
  for (const b of bushes) items.push({ y: b.y, kind: 'bush', item: b })
  for (const w of weeds) items.push({ y: w.ground, kind: 'weed', item: w })
  items.sort((a, b) => a.y - b.y)
  for (const d of items) {
    if (d.kind === 'saguaro') drawSaguaro(ctx, d.item, night)
    else if (d.kind === 'hare') drawHare(ctx, d.item, night)
    else if (d.kind === 'bush') drawBush(ctx, d.item)
    else drawWeed(ctx, d.item)
  }

  for (const f of owlFlights) {
    const s = saguaros[f.home]
    if (s) drawOwl(ctx, f.x, f.y, depthScale(s.y) * unit * 1.3, 1, false, true)
  }
  for (const b of bats) drawBat(ctx, b)
  drawMotes(ctx)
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
  // A saguaro: its owl pops out and hoots.
  for (let i = saguaros.length - 1; i >= 0; i -= 1) {
    const s = saguaros[i]
    if (!s) continue
    const k = depthScale(s.y) * unit
    const nearTrunk =
      Math.abs(point.x - s.x) < s.w * 0.8 * k &&
      point.y < s.y + 4 * k &&
      point.y > trunkTop(s) - 8 * k
    const nearArm = s.arms.some((a) => {
      const tip = armTip(s, a)
      return (
        Math.abs(point.x - tip.x) < s.w * 0.6 * k &&
        point.y > tip.y - 6 * k &&
        point.y < s.y - s.h * a.at * k + 8 * k
      )
    })
    if (nearTrunk || nearArm) {
      callOwl(s, true)
      for (const fl of s.flowers) fl.shake = 1
      return
    }
  }
  if (point.y < horizonY) {
    // Sky: a little flight of bats heads for the flowers.
    for (let i = 0; i < 3; i += 1) {
      addBat(point.x + (random() - 0.5) * 30 * unit, point.y + i * 8 * unit)
    }
    return
  }
  // Sand: a tumbleweed sets off from here, with the wind.
  const dir = point.x < width / 2 ? 1 : -1
  addWeed(point.x, point.y, dir)
  puffDust(point.x, point.y, 6, 1)
}

// ---------- lifecycle ----------

function resetScene(): void {
  seedState = 20261213
  clock = reducedMotion ? MOON_CYCLE * 0.55 : MOON_CYCLE * 0.12
  weedTimer = 4
  batTimer = 2
  starTimer = 6
  weeds.length = 0
  bats.length = 0
  owlFlights.length = 0
  motes.length = 0
  shooting.length = 0
  buildStars()
  buildBushes()
  buildSaguaros()
  buildHares()
  addWeed(width * 0.2, horizonY + span * 0.6, 1)
  const seconds = reducedMotion ? 10 : 4
  const step = 1 / 30
  for (let t = 0; t < seconds; t += step) simulate(step)
  if (reducedMotion) {
    // A still frame: one owl watching, flowers open.
    const s = saguaros[Math.floor(saguaros.length / 2)]
    if (s) {
      s.owl = 'out'
      s.owlT = 1
      s.hoot = 0
    }
    owlFlights.length = 0
    for (const sg of saguaros) if (sg.owl === 'away') sg.owl = 'hidden'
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
  horizonY = height * (portrait ? 0.48 : 0.55)
  span = height - horizonY
  moonR = 38 * unit
  seedState = 13122026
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
  saguaros.length = 0
  hares.length = 0
  weeds.length = 0
  bats.length = 0
  owlFlights.length = 0
  motes.length = 0
  stars.length = 0
  bushes.length = 0
  shooting.length = 0
})
</script>

<style scoped>
.saguaro-desert-moonrise {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
