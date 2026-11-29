<template>
  <div
    ref="host"
    class="abode-stage"
    :class="{
      'is-interactive': interactive && !abode.photoMode,
      'is-placing': interactive && !!abode.placing,
    }"
    data-testid="abode-stage"
  >
    <canvas
      ref="canvas"
      class="abode-canvas"
      :aria-label="interactive ? 'Room designer canvas' : 'Featured room'"
      role="img"
      tabindex="0"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointerleave="onPointerLeave"
      @pointercancel="onPointerLeave"
      @contextmenu.prevent
    />
    <div v-if="flash" class="photo-flash" />
  </div>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'
import { ABODE_ITEM_MAP } from '~/utils/bespokeAbode/catalog'
import type { AbodeRoom } from '~/utils/bespokeAbode/save'
import type { Facing } from '~/utils/bespokeAbode/iso'
import {
  drawRoom,
  fitView,
  pickItem,
  preloadAbodeArt,
  screenToWorld,
  tileAt,
  wallAt,
  type AbodeGhost,
  type AbodeView,
} from '~/utils/bespokeAbode/render'

const props = defineProps<{
  room: AbodeRoom
  interactive?: boolean
  still?: boolean
}>()

const abode = useBespokeAbodeStore()
const host = ref<HTMLDivElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const pointer = ref<{ x: number; y: number } | null>(null)
const flash = ref(false)
const drag = ref<{
  uid: string
  item: string
  facing: Facing
  offsetX: number
  offsetY: number
  startX: number
  startY: number
  moved: boolean
} | null>(null)

let view: AbodeView = { scale: 1, offsetX: 0, offsetY: 0 }
let frameId = 0
let startedAt = 0
let observer: ResizeObserver | null = null
let cssWidth = 0
let cssHeight = 0

const mountOf = (item: string) => ABODE_ITEM_MAP[item]?.mount ?? 'floor'

function resize() {
  const el = host.value
  const cv = canvas.value
  if (!el || !cv) return
  const rect = el.getBoundingClientRect()
  cssWidth = Math.max(1, rect.width)
  cssHeight = Math.max(1, rect.height)
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  cv.width = Math.round(cssWidth * dpr)
  cv.height = Math.round(cssHeight * dpr)
  cv.style.width = cssWidth + 'px'
  cv.style.height = cssHeight + 'px'
}

function ghostFor(
  item: string,
  facing: Facing,
  ignore: string | null,
  offsetX = 0,
  offsetY = 0,
): AbodeGhost | null {
  const at = pointer.value
  if (!at) return null
  if (mountOf(item) === 'wall') {
    const wall = wallAt(view, props.room, at.x, at.y)
    if (!wall) return null
    const origin = abode.wallOrigin(item, wall.along, wall.level, wall.facing)
    return {
      item,
      x: origin.x,
      y: origin.y,
      facing: wall.facing,
      valid: abode.fits(item, origin.x, origin.y, wall.facing, ignore),
    }
  }
  const tile = tileAt(view, props.room, at.x, at.y)
  if (!tile) return null
  const origin = abode.ghostOrigin(
    item,
    tile.x - offsetX,
    tile.y - offsetY,
    facing,
  )
  return {
    item,
    x: origin.x,
    y: origin.y,
    facing,
    valid: abode.fits(item, origin.x, origin.y, facing, ignore),
  }
}

const ghost = computed<AbodeGhost | null>(() => {
  if (!props.interactive || abode.photoMode) return null
  if (drag.value?.moved)
    return ghostFor(
      drag.value.item,
      drag.value.facing,
      drag.value.uid,
      drag.value.offsetX,
      drag.value.offsetY,
    )
  if (abode.placing) return ghostFor(abode.placing, abode.placingFacing, null)
  return null
})

function render(ctx: CanvasRenderingContext2D, time: number, clean = false) {
  const draggingUid = drag.value?.moved ? drag.value.uid : null
  const room = draggingUid
    ? {
        ...props.room,
        items: props.room.items.filter((item) => item.uid !== draggingUid),
      }
    : props.room
  drawRoom(ctx, view, {
    room,
    selected: props.interactive && !clean ? abode.selectedUid : null,
    ghost: clean ? null : ghost.value,
    hoverTile: null,
    showGrid:
      props.interactive &&
      !clean &&
      abode.settings.showGrid &&
      !abode.photoMode,
    time: abode.settings.reducedMotion ? 0 : time,
    reducedMotion: abode.settings.reducedMotion,
    dragging: clean ? null : draggingUid,
    colorSafe: abode.settings.colorSafe,
    pulse: props.interactive && !clean ? abode.pulse : null,
  })
}

function draw(time: number) {
  const cv = canvas.value
  const ctx = cv?.getContext('2d')
  if (cv && ctx) {
    const dpr = cv.width / cssWidth
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cssWidth, cssHeight)
    const padding = props.interactive ? 0.04 : 0.06
    view = fitView(cssWidth, cssHeight, props.room, padding)
    render(ctx, props.still ? 0 : time)
  }
  if (!startedAt) startedAt = time
  if (!props.still || time - startedAt < 2500)
    frameId = requestAnimationFrame(draw)
}

function capture(): string | null {
  const cv = canvas.value
  if (!cv) return null
  const shot = document.createElement('canvas')
  const width = Math.min(960, cv.width)
  const height = Math.round((cv.height / cv.width) * width)
  shot.width = width
  shot.height = height
  const ctx = shot.getContext('2d')
  if (!ctx) return null
  const gradient = ctx.createRadialGradient(
    width / 2,
    height * 0.45,
    20,
    width / 2,
    height / 2,
    width * 0.7,
  )
  gradient.addColorStop(0, '#3b2552')
  gradient.addColorStop(1, '#140d1f')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
  const k = width / cssWidth
  ctx.setTransform(k, 0, 0, k, 0, 0)
  render(ctx, performance.now(), true)
  return shot.toDataURL('image/jpeg', 0.82)
}

function takePhoto() {
  const src = capture()
  if (!src) return null
  flash.value = true
  setTimeout(() => (flash.value = false), 260)
  abode.addPhoto(src)
  return src
}

defineExpose({ takePhoto })

function local(event: PointerEvent) {
  const rect = canvas.value!.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

function onPointerDown(event: PointerEvent) {
  if (!props.interactive || abode.photoMode) return
  canvas.value?.focus({ preventScroll: true })
  const point = local(event)
  pointer.value = point
  if (abode.placing) {
    const target = ghostFor(abode.placing, abode.placingFacing, null)
    if (target) abode.placeAt(target.x, target.y, target.facing)
    return
  }
  const world = screenToWorld(view, point.x, point.y)
  const uid = pickItem(props.room, world.x, world.y)
  abode.select(uid)
  if (!uid) return
  const placed = props.room.items.find((item) => item.uid === uid)!
  const tile = tileAt(view, props.room, point.x, point.y)
  const isWall = mountOf(placed.item) === 'wall'
  canvas.value?.setPointerCapture(event.pointerId)
  drag.value = {
    uid,
    item: placed.item,
    facing: placed.facing,
    offsetX: !isWall && tile ? tile.x - placed.x : 0,
    offsetY: !isWall && tile ? tile.y - placed.y : 0,
    startX: point.x,
    startY: point.y,
    moved: false,
  }
}

function onPointerMove(event: PointerEvent) {
  if (!props.interactive) return
  const point = local(event)
  pointer.value = point
  if (drag.value && !drag.value.moved) {
    const distance = Math.hypot(
      point.x - drag.value.startX,
      point.y - drag.value.startY,
    )
    if (distance > 8) drag.value.moved = true
  }
}

function onPointerUp(event: PointerEvent) {
  if (!props.interactive) return
  const current = drag.value
  const target = current?.moved ? ghost.value : null
  drag.value = null
  if (canvas.value?.hasPointerCapture(event.pointerId))
    canvas.value.releasePointerCapture(event.pointerId)
  if (!current || !target) return
  abode.moveItem(current.uid, target.x, target.y, target.facing)
}

function onPointerLeave() {
  if (!drag.value) pointer.value = null
}

onMounted(() => {
  resize()
  preloadAbodeArt(() => {})
  observer = new ResizeObserver(resize)
  if (host.value) observer.observe(host.value)
  frameId = requestAnimationFrame(draw)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frameId)
  observer?.disconnect()
})
</script>

<style scoped>
.abode-stage {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
}
.abode-canvas {
  display: block;
  touch-action: none;
  outline: none;
}
.is-interactive .abode-canvas {
  cursor: grab;
}
.is-placing .abode-canvas {
  cursor: copy;
}
.photo-flash {
  position: absolute;
  inset: 0;
  background: #fff;
  opacity: 0.85;
  pointer-events: none;
  animation: abode-flash 0.26s ease-out forwards;
}
@keyframes abode-flash {
  to {
    opacity: 0;
  }
}
</style>
