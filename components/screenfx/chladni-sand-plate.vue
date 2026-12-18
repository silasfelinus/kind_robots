<template>
  <canvas ref="canvasRef" class="chladni-sand-plate" />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useCanvasEffect } from '~/utils/screenfx/canvasEffect'

const canvasRef = ref<HTMLCanvasElement | null>(null)

// Mode pairs (n, m) of a square vibrating plate; the plate rings each pair for
// HOLD seconds, then the sand slides to the next pattern over MORPH seconds.
const MODES: ReadonlyArray<readonly [number, number]> = [
  [2, 3],
  [3, 5],
  [1, 4],
  [4, 5],
  [2, 5],
  [3, 4],
]
const HOLD_SECONDS = 5
const MORPH_SECONDS = 3
const STEP_SECONDS = HOLD_SECONDS + MORPH_SECONDS
const LOOP_SECONDS = STEP_SECONDS * MODES.length
const CELL = 5
const MAX_CELLS = 24000
const BOOST_COOLDOWN_MS = 3000
const BOOST_DECAY_PER_SEC = 0.5
const PI = Math.PI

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

// Plate displacement for mode (n, m) at plate coordinates u, v in [0, 1].
function mode(n: number, m: number, u: number, v: number): number {
  return (
    Math.cos(n * PI * u) * Math.cos(m * PI * v) -
    Math.cos(m * PI * u) * Math.cos(n * PI * v)
  )
}

// Closed form of the morph: the plate holds one mode, then eases its amplitude
// across to the next, so the sand always follows a continuous field.
function plateField(seconds: number, u: number, v: number): number {
  const local = ((seconds % LOOP_SECONDS) + LOOP_SECONDS) % LOOP_SECONDS
  const step = Math.floor(local / STEP_SECONDS)
  const into = local - step * STEP_SECONDS
  const blend = Math.max(0, Math.min(1, (into - HOLD_SECONDS) / MORPH_SECONDS))
  const eased = blend * blend * (3 - 2 * blend)
  const [n1, m1] = MODES[step % MODES.length] ?? MODES[0]!
  const [n2, m2] = MODES[(step + 1) % MODES.length] ?? MODES[0]!
  return (1 - eased) * mode(n1, m1, u, v) + eased * mode(n2, m2, u, v)
}

function drawBackdrop(): void {
  if (!context) return
  const bg = context.createLinearGradient(0, 0, width, height)
  bg.addColorStop(0, '#1b1f2a')
  bg.addColorStop(1, '#2d2a26')
  context.fillStyle = bg
  context.fillRect(0, 0, width, height)
}

function drawScene(seconds: number): void {
  if (!context) return
  drawBackdrop()
  const size = Math.min(width, height) * 0.92
  const cell = Math.max(CELL, Math.ceil(Math.sqrt((size * size) / MAX_CELLS)))
  const left = (width - size) / 2
  const top = (height - size) / 2
  const count = Math.floor(size / cell)
  // Faint brass plate under the sand.
  context.fillStyle = 'rgba(176, 141, 87, 0.16)'
  context.fillRect(left, top, size, size)
  const radius = Math.min(width, height) * 0.2
  const t = seconds + boost * 3
  // Hover and click make the plate ring harder, so sand skitters off the lines.
  const jitterAmp = boost * 0.9
  for (let i = 0; i < count; i += 1) {
    for (let j = 0; j < count; j += 1) {
      const u = (i + 0.5) / count
      const v = (j + 0.5) / count
      const x = left + i * cell
      const y = top + j * cell
      const f = Math.abs(plateField(t, u, v))
      // Sand gathers where displacement is small (the nodal lines).
      let sand = 1 - Math.min(1, f / 0.35)
      if (sand <= 0.02) continue
      if (jitterAmp > 0) {
        sand *=
          1 -
          jitterAmp * 0.5 * (0.5 + 0.5 * Math.sin(t * 40 + i * 12.9 + j * 78.2))
      }
      let glow = 0
      if (pointerX >= 0) {
        glow = Math.max(0, 1 - Math.hypot(x - pointerX, y - pointerY) / radius)
      }
      const light = 62 + glow * 30
      context.fillStyle = `hsla(40, ${55 - glow * 30}%, ${light}%, ${0.25 + sand * 0.7})`
      context.fillRect(x, y, cell - 1, cell - 1)
    }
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
.chladni-sand-plate {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
</style>
