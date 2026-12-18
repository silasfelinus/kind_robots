<template>
  <canvas ref="canvasRef" class="domino-spiral-cascade" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useCanvasEffect } from '~/utils/screenfx/canvasEffect'

const canvasRef = ref<HTMLCanvasElement | null>(null)

const LOOP_SECONDS = 24
const DOMINOES = 120
const TURNS = 3.2
const FALL_SECONDS = 1.1
const TIP_WAVE_SECONDS = 10
const RISE_START_SECONDS = 15
const RISE_WAVE_SECONDS = 4
const BOOST_COOLDOWN_MS = 3000
const BOOST_DECAY_PER_SEC = 0.5
const TWO_PI = Math.PI * 2
const COLORS = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5']

let context: CanvasRenderingContext2D | null = null
let width = 1
let height = 1
let boost = 0
let lastBoostTs = 0
let pointerX = -1
let pointerY = -1

function handlePointerMove(event: PointerEvent): void {
  if (canvasFx.reducedMotion) return
  const point = canvasFx.point(event)
  pointerX = point ? point.x : -1
  pointerY = point ? point.y : -1
}

function handlePointerDown(event: PointerEvent): void {
  if (canvasFx.reducedMotion) return
  if (!canvasFx.point(event)) return
  const now = performance.now()
  if (now - lastBoostTs < BOOST_COOLDOWN_MS) return
  lastBoostTs = now
  boost = 1
}

// Closed form of the topple wave: domino i tips when the wave front reaches it
// (staggered over TIP_WAVE_SECONDS), lies flat, then stands back up in a second
// staggered wave, finishing well before the loop wraps so there is no hard cut.
function fallAmount(i: number, seconds: number): number {
  const local = ((seconds % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS
  const order = i / DOMINOES
  const down = Math.max(
    0,
    Math.min(1, (local - order * TIP_WAVE_SECONDS) / FALL_SECONDS),
  )
  const up = Math.max(
    0,
    Math.min(
      1,
      (local - RISE_START_SECONDS - order * RISE_WAVE_SECONDS) / FALL_SECONDS,
    ),
  )
  // Ease-in: a domino accelerates as it tips.
  return down * down * (1 - up)
}

function spiralPoint(i: number): { x: number; y: number; a: number } {
  const u = (i + 1) / DOMINOES
  const maxR = Math.min(width, height) * 0.44
  const r = maxR * (0.12 + 0.88 * u)
  const a = u * TURNS * TWO_PI
  return {
    x: width / 2 + Math.cos(a) * r,
    y: height / 2 + Math.sin(a) * r * 0.85,
    a,
  }
}

function drawBackdrop(): void {
  if (!context) return
  const bg = context.createRadialGradient(
    width / 2,
    height / 2,
    0,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.7,
  )
  bg.addColorStop(0, '#f6efe0')
  bg.addColorStop(1, '#cdb894')
  context.fillStyle = bg
  context.fillRect(0, 0, width, height)
}

function drawDomino(i: number, fall: number, glow: number): void {
  if (!context) return
  const { x, y, a } = spiralPoint(i)
  const size = Math.max(6, Math.min(width, height) * 0.03)
  const w = size * 0.55
  const h = size * 1.5
  // The domino tips along the spiral tangent; its apparent height shrinks.
  const tangent = a + Math.PI / 2
  const shown = Math.max(0.12, Math.cos(fall * (Math.PI / 2)))
  const lean = Math.sin(fall * (Math.PI / 2))
  context.save()
  context.translate(
    x + Math.cos(tangent) * lean * h * 0.5,
    y + Math.sin(tangent) * lean * h * 0.5,
  )
  context.rotate(a)
  context.fillStyle = 'rgba(60, 40, 20, 0.22)'
  context.fillRect(-w / 2, -h * shown * 0.5 + h * 0.18, w, h * shown)
  context.fillStyle = COLORS[i % COLORS.length] ?? '#ef476f'
  context.fillRect(-w / 2, -h * shown * 0.5, w, h * shown)
  context.fillStyle = `rgba(255, 255, 255, ${0.85 - fall * 0.4})`
  context.fillRect(-w / 2, -1, w, 2)
  if (glow > 0) {
    context.strokeStyle = `rgba(255, 255, 255, ${glow * 0.9})`
    context.lineWidth = 2
    context.strokeRect(-w / 2, -h * shown * 0.5, w, h * shown)
  }
  context.restore()
}

function drawScene(seconds: number): void {
  drawBackdrop()
  const boosted = seconds + boost * 4
  for (let i = 0; i < DOMINOES; i += 1) {
    let glow = 0
    if (pointerX >= 0) {
      const { x, y } = spiralPoint(i)
      glow = Math.max(
        0,
        1 -
          Math.hypot(x - pointerX, y - pointerY) /
            (Math.min(width, height) * 0.18),
      )
    }
    drawDomino(i, fallAmount(i, boosted), glow)
  }
}

const canvasFx = useCanvasEffect(canvasRef, {
  context: (value) => {
    context = value
  },
  resize(canvasWidth, canvasHeight) {
    width = canvasWidth
    height = canvasHeight
  },
  frame(dt, timestamp) {
    boost = Math.max(0, boost - BOOST_DECAY_PER_SEC * dt)
    drawScene(timestamp / 1000)
  },
  still() {
    drawScene(0)
  },
  motionChange() {
    boost = 0
    pointerX = -1
    pointerY = -1
  },
  pointerMove: handlePointerMove,
  pointerDown: handlePointerDown,
})
</script>

<style scoped>
.domino-spiral-cascade {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
