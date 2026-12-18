<template>
  <canvas ref="canvasRef" class="glowworm-grotto" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useCanvasEffect } from '~/utils/screenfx/canvasEffect'

const canvasRef = ref<HTMLCanvasElement | null>(null)

const LOOP_SECONDS = 60
const WORMS = 70
const BOOST_COOLDOWN_MS = 3000
const BOOST_DECAY_PER_SEC = 0.4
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

// Each worm's glow is a pure function of time with a whole number of pulses per
// loop, so a travelling pulse wave sweeps the ceiling and repeats exactly.
function drawWorm(index: number, seconds: number): void {
  if (!context) return
  const x = width * (0.03 + 0.94 * hash(index + 11))
  const top = height * (0.06 + 0.1 * Math.sin((x / width) * 5 + 1) ** 2)
  const length = height * (0.08 + 0.22 * hash(index + 41))
  const phase = (seconds / LOOP_SECONDS) * TWO_PI * 3 - (x / width) * TWO_PI
  const pulse = 0.5 + 0.5 * Math.sin(phase + hash(index) * 0.8)
  const near =
    pointerX >= 0
      ? Math.max(
          0,
          1 -
            Math.hypot(pointerX - x, pointerY - (top + length)) /
              (width * 0.18),
        )
      : 0
  const glow = Math.min(1, 0.25 + pulse * 0.55 + near * 0.4 + boost * 0.3)
  const sway = Math.sin(seconds * 0.5 + index) * 3
  context.strokeStyle = `rgba(150, 255, 220, ${0.25 + glow * 0.2})`
  context.lineWidth = 1
  context.beginPath()
  context.moveTo(x, top)
  context.quadraticCurveTo(
    x + sway,
    top + length * 0.5,
    x + sway * 1.5,
    top + length,
  )
  context.stroke()
  const radius = 2 + glow * 3
  const halo = context.createRadialGradient(
    x + sway * 1.5,
    top + length,
    0,
    x + sway * 1.5,
    top + length,
    radius * 5,
  )
  halo.addColorStop(0, `rgba(140, 255, 210, ${glow * 0.8})`)
  halo.addColorStop(1, 'rgba(140, 255, 210, 0)')
  context.fillStyle = halo
  context.beginPath()
  context.arc(x + sway * 1.5, top + length, radius * 5, 0, TWO_PI)
  context.fill()
}

function drawScene(seconds: number): void {
  if (!context) return
  const cave = context.createLinearGradient(0, 0, 0, height)
  cave.addColorStop(0, '#04090f')
  cave.addColorStop(1, '#0a2230')
  context.fillStyle = cave
  context.fillRect(0, 0, width, height)

  // Rock ceiling edge.
  context.fillStyle = '#02050a'
  context.beginPath()
  context.moveTo(0, 0)
  for (let i = 0; i <= 24; i += 1) {
    const x = (i / 24) * width
    context.lineTo(x, height * (0.06 + 0.1 * Math.sin((i / 24) * 5 + 1) ** 2))
  }
  context.lineTo(width, 0)
  context.closePath()
  context.fill()

  // Still water at the bottom reflecting the glow faintly.
  context.fillStyle = 'rgba(80, 200, 190, 0.05)'
  context.fillRect(0, height * 0.88, width, height * 0.12)

  for (let i = 0; i < WORMS; i += 1) drawWorm(i, seconds)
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
.glowworm-grotto {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
