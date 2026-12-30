<template>
  <div ref="frame" class="atlas-map relative h-full w-full">
    <canvas
      ref="canvas"
      class="absolute inset-0 h-full w-full touch-none"
      :class="dragging ? 'cursor-grabbing' : 'cursor-grab'"
      role="img"
      :aria-label="description"
      @pointerdown="startDrag"
      @pointermove="drag"
      @pointerup="endDrag"
      @pointercancel="endDrag"
      @wheel.prevent="zoomMap"
    />
    <canvas
      ref="boundaryCanvas"
      class="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
    <div
      class="atlas-boundary-key"
      :data-boundary-year="year"
      :data-boundary-count="politicalLines.length"
    >
      {{ boundaryMessage }}
      <a
        v-if="politicalLines.length"
        :href="BOUNDARY_SOURCE"
        target="_blank"
        rel="noopener noreferrer"
      >
        {{ BOUNDARY_CREDIT }}
      </a>
    </div>
    <p
      v-if="failed"
      class="absolute inset-x-6 top-1/2 -translate-y-1/2 text-center text-sm"
      role="status"
    >
      {{ failed }}
    </p>
    <svg
      v-if="routePath"
      class="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <path :d="routePath" class="atlas-route-shadow" />
      <path :d="routePath" class="atlas-route" />
    </svg>
    <button
      v-for="pin in pins"
      :key="pin.event.id"
      type="button"
      class="atlas-pin"
      :class="{ 'is-selected': pin.selected, 'is-fake': pin.event.fake }"
      :style="{
        left: `${pin.x}px`,
        top: `${pin.y}px`,
        '--size': 1 + Math.min(0.6, Math.log2(1 + pin.more) * 0.15),
      }"
      :tabindex="pins.length > TAB_PINS && !pin.selected ? -1 : undefined"
      :aria-label="pinLabel(pin)"
      :aria-current="pin.selected ? 'true' : undefined"
      @click="emit('select', pin.event.id)"
    >
      <span class="atlas-pin-mark" />
    </button>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue'
import type { AtlasEvent } from '~/utils/timelineOfEverything/events'
import { atlasEventName } from '~/utils/timelineOfEverything/fakeNews'
import {
  createAtlasRenderer,
  type AtlasRenderer,
} from '~/utils/timelineOfEverything/mapRenderer'
import { createSoftwareAtlasRenderer } from '~/utils/timelineOfEverything/mapSoftwareRenderer'
import {
  activeBoundaries,
  BOUNDARY_CREDIT,
  BOUNDARY_LAST,
  BOUNDARY_SOURCE,
  boundaryShard,
  boundaryYear,
  drawBoundaries,
  loadBoundaryShard,
  type BoundaryRow,
} from '~/utils/timelineOfEverything/boundaries'
import type { AtlasMap } from '~/utils/timelineOfEverything/maps'
import {
  greatCircle,
  mapScale,
  projectPoint,
  shortestTurn,
  spreadPins,
  type AtlasView,
} from '~/utils/timelineOfEverything/projection'

const props = defineProps<{
  map: AtlasMap
  moment: number
  target: AtlasView
  events: AtlasEvent[]
  selected: AtlasEvent | null
}>()
const emit = defineEmits<{
  select: [id: string]
  zoom: [factor: number]
  center: [point: [number, number]]
}>()

const TURN_MS = 1100
const FADE_MS = 700
const PIN_GAP_PX = 16
const TAB_PINS = 12

const frame = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const boundaryCanvas = ref<HTMLCanvasElement | null>(null)
const year = computed(() => boundaryYear(props.moment))
const shard = computed(() => boundaryShard(year.value))
const boundaryRows = shallowRef<BoundaryRow[]>([])
const politicalLines = computed(() =>
  activeBoundaries(boundaryRows.value, year.value),
)
const boundaryState = ref<'waiting' | 'loaded' | 'failed'>('waiting')
const boundaryMessage = computed(() => {
  if (year.value > BOUNDARY_LAST)
    return 'No borders for this date · data ends in 2024'
  if (shard.value === null) return 'No sourced borders for this date'
  if (boundaryState.value === 'waiting') return 'Loading historical borders…'
  if (boundaryState.value === 'failed') return 'Historical borders did not load'
  if (!politicalLines.value.length) return 'No sourced borders for this date'
  return 'Approximate historical borders'
})
let pendingBoundaries: AbortController | null = null
let mounted = false
const boundaryCache = new Map<number, BoundaryRow[]>()
const width = ref(0)
const height = ref(0)
const view = ref<AtlasView>({ ...props.target })
const dragging = ref(false)
const failed = ref('')

let renderer: AtlasRenderer | null = null
let observer: ResizeObserver | null = null
let shown = props.map
let coming = props.map
let blend = 1
let frameId = 0
let turn: { from: AtlasView; started: number } | null = null
let fadeStarted = 0
let dragFrom: { x: number; y: number; view: AtlasView } | null = null

const pinLabel = ({ event, more }: { event: AtlasEvent; more: number }) =>
  `${atlasEventName(event)}, ${event.when}${more ? `, and ${more} more here` : ''}`
const description = computed(
  () => `World map. ${props.map.caption} ${boundaryMessage.value}`,
)

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

const place = (lon: number, lat: number) =>
  projectPoint(view.value, width.value, height.value, lon, lat)

const pins = computed(() => {
  if (!width.value) return []
  const all = props.events.flatMap((event) => {
    if (!event.at) return []
    const point = place(...event.at)
    if (!point.visible) return []
    return [{ event, ...point, selected: event.id === props.selected?.id }]
  })
  return spreadPins(all, PIN_GAP_PX)
})

const routePath = computed(() => {
  const stops = props.selected?.route
  if (!stops || !width.value) return ''
  const points = stops
    .slice(1)
    .flatMap((stop, index) => greatCircle(stops[index]!, stop))
  let path = ''
  let last: { x: number; y: number } | null = null
  for (const [lon, lat] of points) {
    const point = place(lon, lat)
    const broken =
      !last || !point.visible || Math.abs(point.x - last.x) > width.value / 3
    if (point.visible)
      path += `${broken ? 'M' : 'L'}${point.x.toFixed(1)} ${point.y.toFixed(1)}`
    last = point.visible ? point : null
  }
  return path
})

function render(now: number) {
  frameId = 0
  let busy = false
  if (turn) {
    const t = Math.min(1, (now - turn.started) / TURN_MS)
    const k = ease(t)
    const { from } = turn
    view.value = {
      ...props.target,
      lon: from.lon + shortestTurn(from.lon, props.target.lon) * k,
      lat: from.lat + (props.target.lat - from.lat) * k,
      zoom:
        (from.zoom ?? 1) + ((props.target.zoom ?? 1) - (from.zoom ?? 1)) * k,
    }
    if (t < 1) busy = true
    else turn = null
  }
  if (fadeStarted) {
    blend = Math.min(1, (now - fadeStarted) / FADE_MS)
    if (blend < 1) busy = true
    else {
      shown = coming
      fadeStarted = 0
    }
  }
  renderer?.draw(
    view.value,
    shown,
    coming,
    fadeStarted ? blend : 1,
    busy || dragging.value,
  )
  if (boundaryCanvas.value)
    drawBoundaries(
      boundaryCanvas.value,
      politicalLines.value,
      view.value,
      width.value,
      height.value,
    )
  if (busy) requestRender()
}

function requestRender() {
  if (!frameId) frameId = requestAnimationFrame(render)
}

async function changeMap(map: AtlasMap) {
  if (!renderer) return
  try {
    await renderer.load(map)
    failed.value = ''
  } catch {
    failed.value = 'This map did not load. The events still work.'
    return
  }
  if (map !== props.map || map === coming) return requestRender()
  shown = coming
  coming = map
  fadeStarted = calm() ? 0 : performance.now()
  if (!fadeStarted) shown = map
  requestRender()
}

function resize() {
  if (!frame.value || !canvas.value) return
  const box = frame.value.getBoundingClientRect()
  const density = Math.min(window.devicePixelRatio || 1, 2)
  width.value = box.width
  height.value = box.height
  canvas.value.width = Math.max(1, Math.round(box.width * density))
  canvas.value.height = Math.max(1, Math.round(box.height * density))
  if (boundaryCanvas.value) {
    boundaryCanvas.value.width = canvas.value.width
    boundaryCanvas.value.height = canvas.value.height
  }
  requestRender()
}

async function changeBoundaries(next: number | null) {
  pendingBoundaries?.abort()
  const controller = (pendingBoundaries = new AbortController())
  boundaryRows.value = []
  boundaryState.value = 'waiting'
  requestRender()
  if (next === null) return
  try {
    const rows =
      boundaryCache.get(next) ??
      (await loadBoundaryShard(next, controller.signal))
    if (controller.signal.aborted || next !== shard.value) return
    boundaryCache.delete(next)
    boundaryCache.set(next, rows)
    if (boundaryCache.size > 3)
      boundaryCache.delete(boundaryCache.keys().next().value!)
    boundaryRows.value = rows
    boundaryState.value = 'loaded'
  } catch {
    if (!controller.signal.aborted) boundaryState.value = 'failed'
  }
  requestRender()
}
watch(shard, (next) => {
  if (mounted) void changeBoundaries(next)
})
watch(year, () => {
  if (mounted) requestRender()
})

function startDrag(event: PointerEvent) {
  dragging.value = true
  turn = null
  dragFrom = { x: event.clientX, y: event.clientY, view: { ...view.value } }
  canvas.value?.setPointerCapture(event.pointerId)
}

function drag(event: PointerEvent) {
  if (!dragFrom) return
  const scale =
    mapScale(view.value.projection, width.value, height.value) *
    (view.value.zoom ?? 1)
  const perPx = (180 / Math.PI / scale) * (view.value.southUp ? -1 : 1)
  const from = dragFrom.view
  const lat = from.lat + (event.clientY - dragFrom.y) * perPx
  view.value = {
    ...from,
    lon: from.lon - (event.clientX - dragFrom.x) * perPx,
    lat: Math.min(80, Math.max(-80, lat)),
  }
  requestRender()
}

function zoomMap(event: WheelEvent) {
  emit('zoom', Math.exp(-event.deltaY * 0.002))
}

function endDrag() {
  if (
    dragFrom &&
    (dragFrom.view.lon !== view.value.lon ||
      dragFrom.view.lat !== view.value.lat)
  ) {
    emit('center', [view.value.lon, view.value.lat])
  }
  dragging.value = false
  dragFrom = null
  requestRender()
}

watch(
  () => props.target,
  (target, before) => {
    const jump =
      calm() ||
      target.projection !== before.projection ||
      target.southUp !== before.southUp ||
      (target.lon === before.lon && target.lat === before.lat)
    turn = jump ? null : { from: { ...view.value }, started: performance.now() }
    if (jump) view.value = { ...target }
    requestRender()
  },
)
watch(
  () => props.map,
  (map) => void changeMap(map),
)

onMounted(async () => {
  if (!canvas.value || !frame.value) return
  mounted = true
  void changeBoundaries(shard.value)
  renderer =
    createAtlasRenderer(canvas.value) ??
    createSoftwareAtlasRenderer(canvas.value)
  if (!renderer)
    failed.value = 'This browser cannot draw the map. The events still work.'
  observer = new ResizeObserver(resize)
  observer.observe(frame.value)
  resize()
  await changeMap(props.map)
})
onBeforeUnmount(() => {
  mounted = false
  pendingBoundaries?.abort()
  cancelAnimationFrame(frameId)
  observer?.disconnect()
  renderer?.dispose()
})
</script>

<style scoped>
.atlas-boundary-key {
  position: absolute;
  left: 0.75rem;
  bottom: 0.55rem;
  max-width: calc(100% - 1.5rem);
  padding: 0.25rem 0.5rem;
  border-radius: 0.35rem;
  color: #f9f4e5;
  background: #172521e8;
  font-size: 0.68rem;
  line-height: 1.35;
}
.atlas-boundary-key a {
  margin-left: 0.35em;
  text-decoration: underline;
}

.atlas-route,
.atlas-route-shadow {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.atlas-route {
  stroke: #ffe9b0;
  stroke-width: 2.5;
  stroke-dasharray: 1 7;
}
.atlas-route-shadow {
  stroke: rgb(20 12 8 / 0.55);
  stroke-width: 6;
}
.atlas-pin {
  position: absolute;
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  translate: -50% -50%;
  border-radius: 999px;
}
.atlas-pin-mark {
  width: calc(0.8rem * var(--size, 1));
  height: calc(0.8rem * var(--size, 1));
  border: 2px solid #20130c;
  border-radius: 999px;
  background: #ffe9b0;
  box-shadow: 0 0 0 1.5px rgb(255 233 176 / 0.55);
}
.atlas-pin.is-selected {
  z-index: 2;
}
.atlas-pin.is-selected .atlas-pin-mark {
  width: 1.15rem;
  height: 1.15rem;
  background: #e8472b;
  box-shadow:
    0 0 0 3px #ffe9b0,
    0 0 0 5px rgb(32 19 12 / 0.7);
}
.atlas-pin.is-fake .atlas-pin-mark {
  rotate: 45deg;
  border-color: #fff7d1;
  border-radius: 0.15rem;
  background: #e01a72;
}
.atlas-pin:focus-visible {
  outline: 3px solid #ffe9b0;
}
</style>
