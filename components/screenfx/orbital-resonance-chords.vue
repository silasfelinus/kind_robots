<template>
  <canvas ref="canvasRef" class="orbital-resonance-chords" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useCanvasEffect } from '~/utils/screenfx/canvasEffect'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// Six moons circle a small sun in whole-number resonance (1:2:3:4:5:6 laps per
// loop). Chords join neighbouring moons, so the web of lines reforms into the
// same figure every loop. Positions are closed-form in the loop clock.
const LOOP_SECONDS = 48
const MOONS = 6
const TRAIL_STEPS = 14
const TRAIL_SPAN = 0.9
const SPEED_BOOST_MAX = 3
const BOOST_COOLDOWN_MS = 3000
const BOOST_DECAY_PER_SEC = 0.6
const TWO_PI = Math.PI * 2

let context: CanvasRenderingContext2D | null = null
let clock = 0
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

function moonPosition(
  n: number,
  loopPos: number,
  radius: number,
): { x: number; y: number } {
  const orbit = radius * (0.3 + (n / (MOONS - 1)) * 0.7)
  const angle = TWO_PI * (n + 1) * loopPos + n * 1.1
  return {
    x: width / 2 + Math.cos(angle) * orbit,
    y: height / 2 + Math.sin(angle) * orbit,
  }
}

function drawScene(seconds: number): void {
  if (!context) return
  const bg = context.createRadialGradient(
    width / 2,
    height / 2,
    0,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.7,
  )
  bg.addColorStop(0, '#16213e')
  bg.addColorStop(1, '#070b18')
  context.fillStyle = bg
  context.fillRect(0, 0, width, height)

  const radius = Math.min(width, height) * 0.44
  const loopPos =
    (((seconds % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS) / LOOP_SECONDS

  context.lineWidth = 1
  context.strokeStyle = 'rgba(160, 190, 255, 0.08)'
  for (let n = 0; n < MOONS; n += 1) {
    context.beginPath()
    context.arc(
      width / 2,
      height / 2,
      radius * (0.3 + (n / (MOONS - 1)) * 0.7),
      0,
      TWO_PI,
    )
    context.stroke()
  }

  // Chords from earlier instants fade out behind the current one.
  for (let s = TRAIL_STEPS; s >= 0; s -= 1) {
    const past = loopPos - (s / TRAIL_STEPS) * (TRAIL_SPAN / LOOP_SECONDS) * 4
    const alpha = (1 - s / (TRAIL_STEPS + 1)) * (s === 0 ? 0.55 : 0.18)
    context.strokeStyle = `rgba(120, 220, 255, ${alpha})`
    context.beginPath()
    for (let n = 0; n < MOONS; n += 1) {
      const p = moonPosition(n, past, radius)
      if (n === 0) context.moveTo(p.x, p.y)
      else context.lineTo(p.x, p.y)
    }
    context.stroke()
  }

  for (let n = 0; n < MOONS; n += 1) {
    const p = moonPosition(n, loopPos, radius)
    let glow = 0
    if (pointerX >= 0) {
      glow = Math.max(
        0,
        1 - Math.hypot(p.x - pointerX, p.y - pointerY) / (radius * 0.5),
      )
    }
    const hue = 190 + n * 28
    context.fillStyle = `hsl(${hue}, 80%, ${62 + glow * 20}%)`
    context.beginPath()
    context.arc(p.x, p.y, 4 + n * 0.6 + glow * 4, 0, TWO_PI)
    context.fill()
  }

  context.fillStyle = '#ffd36b'
  context.beginPath()
  context.arc(width / 2, height / 2, radius * 0.06, 0, TWO_PI)
  context.fill()
}

const canvasFx = useCanvasEffect(canvasRef, {
  context: (value) => {
    context = value
  },
  resize(canvasWidth, canvasHeight) {
    width = canvasWidth
    height = canvasHeight
  },
  frame(dt) {
    boost = Math.max(0, boost - BOOST_DECAY_PER_SEC * dt)
    clock += dt * (1 + boost * (SPEED_BOOST_MAX - 1))
    drawScene(clock)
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
.orbital-resonance-chords {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
