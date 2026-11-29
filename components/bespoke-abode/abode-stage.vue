<template>
  <div
    ref="host"
    class="abode-stage"
    :class="{ 'is-interactive': interactive, 'is-placing': !!abode.placing }"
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
  </div>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'
import type { AbodeRoom } from '~/utils/bespokeAbode/save'
import {
  drawRoom,
  fitView,
  pickItem,
  preloadAbodeArt,
  screenToWorld,
  tileAt,
  type AbodeGhost,
  type AbodeView,
} from '~/utils/bespokeAbode/render'

const props = defineProps<{ room: AbodeRoom; interactive?: boolean }>()

const abode = useBespokeAbodeStore()
const host = ref<HTMLDivElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const hoverTile = ref<{ x: number; y: number } | null>(null)
const drag = ref<{
  uid: string
  item: string
  facing: 0 | 1
  offsetX: number
  offsetY: number
  startX: number
  startY: number
  moved: boolean
} | null>(null)

let view: AbodeView = { scale: 1, offsetX: 0, offsetY: 0 }
let frameId = 0
let observer: ResizeObserver | null = null
let cssWidth = 0
let cssHeight = 0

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

const ghost = computed<AbodeGhost | null>(() => {
  if (!props.interactive) return null
  if (drag.value?.moved && hoverTile.value) {
    const origin = abode.ghostOrigin(
      drag.value.item,
      hoverTile.value.x - drag.value.offsetX,
      hoverTile.value.y - drag.value.offsetY,
      drag.value.facing,
    )
    return {
      item: drag.value.item,
      x: origin.x,
      y: origin.y,
      facing: drag.value.facing,
      valid: abode.fits(
        drag.value.item,
        origin.x,
        origin.y,
        drag.value.facing,
        drag.value.uid,
      ),
    }
  }
  if (abode.placing && hoverTile.value) {
    const origin = abode.ghostOrigin(
      abode.placing,
      hoverTile.value.x,
      hoverTile.value.y,
      abode.placingFacing,
    )
    return {
      item: abode.placing,
      x: origin.x,
      y: origin.y,
      facing: abode.placingFacing,
      valid: abode.fits(
        abode.placing,
        origin.x,
        origin.y,
        abode.placingFacing,
        null,
      ),
    }
  }
  return null
})

function draw(time: number) {
  const cv = canvas.value
  const ctx = cv?.getContext('2d')
  if (cv && ctx) {
    const dpr = cv.width / cssWidth
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, cssWidth, cssHeight)
    const padding = props.interactive ? 0.04 : 0.06
    view = fitView(cssWidth, cssHeight, props.room, padding)
    const draggingUid = drag.value?.moved ? drag.value.uid : null
    const room = draggingUid
      ? {
          ...props.room,
          items: props.room.items.filter((item) => item.uid !== draggingUid),
        }
      : props.room
    drawRoom(ctx, view, {
      room,
      selected: props.interactive ? abode.selectedUid : null,
      ghost: ghost.value,
      hoverTile: hoverTile.value,
      showGrid: props.interactive && abode.settings.showGrid,
      time: abode.settings.reducedMotion ? 0 : time,
      reducedMotion: abode.settings.reducedMotion,
      dragging: draggingUid,
      colorSafe: abode.settings.colorSafe,
    })
  }
  frameId = requestAnimationFrame(draw)
}

function local(event: PointerEvent) {
  const rect = canvas.value!.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top }
}

function onPointerDown(event: PointerEvent) {
  if (!props.interactive) return
  canvas.value?.focus({ preventScroll: true })
  const point = local(event)
  const tile = tileAt(view, props.room, point.x, point.y)
  hoverTile.value = tile ? { x: tile.x, y: tile.y } : null
  if (abode.placing) {
    if (event.pointerType !== 'mouse' && !tile) return
    if (tile) {
      const origin = abode.ghostOrigin(
        abode.placing,
        tile.x,
        tile.y,
        abode.placingFacing,
      )
      abode.placeAt(origin.x, origin.y)
    }
    return
  }
  const world = screenToWorld(view, point.x, point.y)
  const uid = pickItem(props.room, world.x, world.y)
  abode.select(uid)
  if (!uid) return
  const placed = props.room.items.find((item) => item.uid === uid)!
  canvas.value?.setPointerCapture(event.pointerId)
  drag.value = {
    uid,
    item: placed.item,
    facing: placed.facing,
    offsetX: tile ? tile.x - placed.x : 0,
    offsetY: tile ? tile.y - placed.y : 0,
    startX: point.x,
    startY: point.y,
    moved: false,
  }
}

function onPointerMove(event: PointerEvent) {
  if (!props.interactive) return
  const point = local(event)
  const tile = tileAt(view, props.room, point.x, point.y)
  if (tile) hoverTile.value = { x: tile.x, y: tile.y }
  else if (!drag.value) hoverTile.value = null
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
  drag.value = null
  if (canvas.value?.hasPointerCapture(event.pointerId))
    canvas.value.releasePointerCapture(event.pointerId)
  if (!current?.moved || !hoverTile.value) return
  const origin = abode.ghostOrigin(
    current.item,
    hoverTile.value.x - current.offsetX,
    hoverTile.value.y - current.offsetY,
    current.facing,
  )
  abode.moveItem(current.uid, origin.x, origin.y)
}

function onPointerLeave() {
  if (!drag.value) hoverTile.value = null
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
</style>
