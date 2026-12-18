<template>
  <canvas ref="canvasRef" class="paper-boat-regatta" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useCanvasEffect } from '~/utils/screenfx/canvasEffect'

const canvasRef = ref<HTMLCanvasElement | null>(null)

const KICK_COOLDOWN_MS = 3000
const STRIKE_DECAY_PER_SEC = 0.35
const TWO_PI = Math.PI * 2

let context: CanvasRenderingContext2D | null = null
let clock = 0
let width = 1
let height = 1
let strike = 0
let drift = 0
let lastKickTs = 0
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
  if (now - lastKickTs < KICK_COOLDOWN_MS) return
  lastKickTs = now
  strike = 1
}

// Paper boats bob along a dark stream on staggered speeds. Position is a
// closed-form function of time, so nothing per-boat is stored. Hover tilts the
// nearest boat's sail glow; a click sends a breeze that speeds them up
// briefly (rate-limited).
const BOATS = 6

function drawScene(seconds: number): void {
  if (!context) return
  const bg = context.createLinearGradient(0, 0, 0, height)
  bg.addColorStop(0, '#12202e')
  bg.addColorStop(1, '#08121a')
  context.fillStyle = bg
  context.fillRect(0, 0, width, height)

  // Gentle current lines.
  context.lineWidth = 1
  for (let l = 0; l < 7; l += 1) {
    const y = height * (0.3 + l * 0.1)
    context.strokeStyle = `rgba(140, 190, 220, ${0.06 + (l % 2) * 0.04})`
    context.beginPath()
    for (let x = 0; x <= width; x += 12) {
      const yy = y + Math.sin(x * 0.015 + seconds * 0.6 + l) * 4
      if (x === 0) context.moveTo(x, yy)
      else context.lineTo(x, yy)
    }
    context.stroke()
  }

  const unit = Math.min(width / 6, height * 0.2)
  for (let i = 0; i < BOATS; i += 1) {
    const lane = height * (0.34 + (i % 4) * 0.12)
    const speed = 0.02 + i * 0.006
    const progress =
      ((seconds * speed + drift * (1 + i * 0.1) + i * 0.19) % 1.2) - 0.1
    const x = progress * width
    const bob = Math.sin(seconds * 1.4 + i * 1.3)
    const y = lane + bob * unit * 0.05
    const tilt = Math.sin(seconds * 1.1 + i) * 0.08
    const dist = Math.hypot(x - pointerX, y - pointerY)
    const hover = pointerX >= 0 ? Math.max(0, 1 - dist / (unit * 1.3)) : 0
    const hue = (i * 53 + 20) % 360

    context.save()
    context.translate(x, y)
    context.rotate(tilt)
    // Wake rings.
    context.strokeStyle = `hsla(${hue}, 40%, 75%, 0.18)`
    context.lineWidth = 1.2
    context.beginPath()
    context.ellipse(0, unit * 0.12, unit * 0.55, unit * 0.1, 0, 0, TWO_PI)
    context.stroke()
    // Hull.
    context.fillStyle = `hsl(${hue}, 55%, ${72 + hover * 12}%)`
    context.beginPath()
    context.moveTo(-unit * 0.4, 0)
    context.lineTo(unit * 0.4, 0)
    context.lineTo(unit * 0.25, unit * 0.14)
    context.lineTo(-unit * 0.25, unit * 0.14)
    context.closePath()
    context.fill()
    // Sail.
    context.fillStyle = `hsla(${hue}, 60%, ${84 + hover * 10}%, ${0.88 + hover * 0.1})`
    context.beginPath()
    context.moveTo(0, -unit * 0.55)
    context.lineTo(unit * 0.28, -unit * 0.02)
    context.lineTo(-unit * 0.04, -unit * 0.02)
    context.closePath()
    context.fill()
    context.restore()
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
  frame(dt) {
    strike = Math.max(0, strike - STRIKE_DECAY_PER_SEC * dt)
    clock += dt
    drift += strike * 0.04 * dt
    drawScene(clock)
  },
  still() {
    drawScene(6)
  },
  motionChange() {
    strike = 0
    pointerX = -1
    pointerY = -1
  },
  pointerMove: handlePointerMove,
  pointerDown: handlePointerDown,
})
</script>

<style scoped>
.paper-boat-regatta {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
