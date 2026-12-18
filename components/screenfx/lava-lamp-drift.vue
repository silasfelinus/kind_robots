<template>
  <canvas ref="canvasRef" class="lava-lamp-drift" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useCanvasEffect } from '~/utils/screenfx/canvasEffect'

const canvasRef = ref<HTMLCanvasElement | null>(null)

const LOOP_SECONDS = 48
const BLOBS = 9
const WARMTH_COOLDOWN_MS = 2500
const WARMTH_DECAY_PER_SEC = 0.4
const TWO_PI = Math.PI * 2

let context: CanvasRenderingContext2D | null = null
let width = 1
let height = 1
let warmth = 0
let lastWarmthTs = 0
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
  if (now - lastWarmthTs < WARMTH_COOLDOWN_MS) return
  lastWarmthTs = now
  warmth = 1
}

// Each blob rides a smooth closed vertical cycle (a whole number of laps per
// loop), so the lamp repeats exactly every LOOP_SECONDS. Heat raises the wax.
function drawBlob(index: number, phase: number): void {
  if (!context) return
  const laps = 1 + (index % 2)
  const offset = hash(index + 7) * TWO_PI
  const lift = 0.5 - 0.5 * Math.cos(phase * laps + offset)
  const sway = Math.sin(phase * (1 + (index % 3)) + offset * 2)
  const x = width * (0.5 + 0.17 * sway + 0.08 * (hash(index + 40) - 0.5))
  const y = height * (0.86 - 0.72 * lift)
  const squash = 1 + 0.18 * Math.sin(phase * laps + offset + 1.2)
  const radius = Math.min(width, height) * (0.07 + 0.06 * hash(index + 90))
  const near =
    pointerX >= 0
      ? Math.max(0, 1 - Math.hypot(pointerX - x, pointerY - y) / (width * 0.25))
      : 0
  const glow = Math.min(1, 0.55 + near * 0.35 + warmth * 0.3)
  const hue = 330 - 55 * lift + warmth * 20
  const rx = radius * (1 + warmth * 0.2)
  context.save()
  context.translate(x, y)
  context.scale(1 / squash, squash)
  const grad = context.createRadialGradient(0, 0, 0, 0, 0, rx * 1.9)
  grad.addColorStop(0, `hsla(${hue}, 95%, 62%, ${glow})`)
  grad.addColorStop(0.5, `hsla(${hue + 15}, 90%, 52%, ${glow * 0.55})`)
  grad.addColorStop(1, `hsla(${hue + 30}, 90%, 45%, 0)`)
  context.fillStyle = grad
  context.beginPath()
  context.arc(0, 0, rx * 1.9, 0, TWO_PI)
  context.fill()
  context.restore()
}

function drawScene(seconds: number): void {
  if (!context) return
  const phase = (seconds / LOOP_SECONDS) * TWO_PI

  const back = context.createLinearGradient(0, 0, 0, height)
  back.addColorStop(0, '#1a0b2e')
  back.addColorStop(1, '#2b0f2a')
  context.fillStyle = back
  context.fillRect(0, 0, width, height)

  // Pool of wax glowing at the heated base.
  const base = context.createRadialGradient(
    width / 2,
    height,
    0,
    width / 2,
    height,
    height * 0.5,
  )
  base.addColorStop(0, `rgba(255, 120, 60, ${0.45 + warmth * 0.3})`)
  base.addColorStop(1, 'rgba(255, 120, 60, 0)')
  context.fillStyle = base
  context.fillRect(0, height * 0.5, width, height * 0.5)

  context.globalCompositeOperation = 'lighter'
  for (let i = 0; i < BLOBS; i += 1) drawBlob(i, phase)
  context.globalCompositeOperation = 'source-over'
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
    warmth = Math.max(0, warmth - WARMTH_DECAY_PER_SEC * dt)
    drawScene(timestamp / 1000)
  },
  still() {
    drawScene(10)
  },
  motionChange() {
    warmth = 0
    pointerX = -1
    pointerY = -1
  },
  pointerMove: handlePointerMove,
  pointerDown: handlePointerDown,
})
</script>

<style scoped>
.lava-lamp-drift {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
