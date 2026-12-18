<template>
  <canvas ref="canvasRef" class="paper-lantern-rise" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useCanvasEffect } from '~/utils/screenfx/canvasEffect'

const canvasRef = ref<HTMLCanvasElement | null>(null)

const LOOP_SECONDS = 60
const LANTERNS = 18
const BOOST_COOLDOWN_MS = 3000
const BOOST_DECAY_PER_SEC = 0.5
const TWO_PI = Math.PI * 2

let context: CanvasRenderingContext2D | null = null
let width = 1
let height = 1
let boost = 0
let lastBoostTs = 0
let pointerX = -1
let pointerY = -1

function fract(value: number): number {
  return value - Math.floor(value)
}

function hash(n: number): number {
  return fract(Math.sin(n * 127.1) * 43758.5453)
}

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

// Each lantern rises through the screen a whole number of times per loop, so
// the sky repeats exactly every LOOP_SECONDS. Position is a pure function of time.
function drawLantern(index: number, seconds: number): void {
  if (!context) return
  const rises = 1 + (index % 2)
  const progress = fract((seconds / LOOP_SECONDS) * rises + hash(index + 3))
  const sway = Math.sin(
    (seconds / LOOP_SECONDS) * TWO_PI * (2 + (index % 3)) +
      hash(index) * TWO_PI,
  )
  const x = width * (0.05 + 0.9 * hash(index + 20)) + sway * width * 0.025
  const lift = Math.min(1, progress + boost * 0.05)
  const y = height * (1.08 - 1.2 * lift)
  const size = Math.min(width, height) * (0.025 + 0.02 * hash(index + 60))
  const near =
    pointerX >= 0
      ? Math.max(0, 1 - Math.hypot(pointerX - x, pointerY - y) / (width * 0.2))
      : 0
  const fade = Math.min(1, progress * 6, (1 - progress) * 4)
  const flicker = 0.85 + 0.15 * Math.sin(seconds * 5 + index * 2.3)
  const glow = Math.min(1, (0.6 + near * 0.4) * flicker) * fade
  context.save()
  context.translate(x, y)
  context.rotate(sway * 0.06)
  const halo = context.createRadialGradient(
    0,
    0,
    0,
    0,
    0,
    size * (3 + near * 2),
  )
  halo.addColorStop(0, `rgba(255, 170, 70, ${glow * 0.45})`)
  halo.addColorStop(1, 'rgba(255, 170, 70, 0)')
  context.fillStyle = halo
  context.beginPath()
  context.arc(0, 0, size * (3 + near * 2), 0, TWO_PI)
  context.fill()
  context.fillStyle = `rgba(255, ${190 + Math.round(40 * flicker)}, 110, ${glow})`
  context.beginPath()
  context.moveTo(-size * 0.7, size)
  context.lineTo(-size, -size * 0.2)
  context.quadraticCurveTo(0, -size * 1.5, size, -size * 0.2)
  context.lineTo(size * 0.7, size)
  context.closePath()
  context.fill()
  context.strokeStyle = `rgba(120, 50, 20, ${glow * 0.6})`
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(-size * 0.35, size)
  context.lineTo(-size * 0.4, -size * 0.6)
  context.moveTo(size * 0.35, size)
  context.lineTo(size * 0.4, -size * 0.6)
  context.stroke()
  context.restore()
}

function drawScene(seconds: number): void {
  if (!context) return
  const sky = context.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, '#0b1030')
  sky.addColorStop(0.7, '#2a2358')
  sky.addColorStop(1, '#5a3a62')
  context.fillStyle = sky
  context.fillRect(0, 0, width, height)

  // Distant stars, fixed positions.
  context.fillStyle = 'rgba(255, 255, 255, 0.7)'
  for (let i = 0; i < 40; i += 1) {
    context.fillRect(
      hash(i + 100) * width,
      hash(i + 200) * height * 0.6,
      1.2,
      1.2,
    )
  }

  // Dark shoreline with a faint lantern reflection.
  context.fillStyle = '#10142e'
  context.beginPath()
  context.moveTo(0, height)
  for (let i = 0; i <= 24; i += 1) {
    const x = (i / 24) * width
    context.lineTo(x, height * (0.92 + 0.02 * Math.sin(i * 0.9 + 2)))
  }
  context.lineTo(width, height)
  context.closePath()
  context.fill()

  for (let i = 0; i < LANTERNS; i += 1) drawLantern(i, seconds)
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
    drawScene(12)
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
.paper-lantern-rise {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
