<template>
  <section class="atlas-deck" aria-label="Time controls">
    <nav class="atlas-tools" aria-label="Atlas menus">
      <button
        v-for="tool in TOOLS"
        :key="tool.id"
        type="button"
        :aria-expanded="store.panel === tool.id"
        @click="store.togglePanel(tool.id)"
      >
        <Icon :name="tool.icon" class="size-5" />
        <i
          v-if="tool.id === 'layers' && store.filterCount"
          class="atlas-tool-on"
          :aria-label="`${store.filterCount} choices on`"
          >{{ store.filterCount }}</i
        >
        <span>{{ tool.name }}</span>
      </button>
    </nav>

    <div class="atlas-time">
      <div class="atlas-neighbours">
        <button type="button" :disabled="!store.previous" @click="stepBy(-1)">
          <template v-if="store.previous">
            <span class="truncate">{{ atlasEventName(store.previous) }}</span>
            <small>{{ gapTo(store.previous.moment) }}</small>
          </template>
          <span v-else>Nothing came before this</span>
        </button>
        <button type="button" :disabled="!store.next" @click="stepBy(1)">
          <template v-if="store.next">
            <span class="truncate">{{ atlasEventName(store.next) }}</span>
            <small>{{ gapTo(store.next.moment) }}</small>
          </template>
          <span v-else>You are here</span>
        </button>
      </div>

      <div
        ref="ruler"
        class="atlas-ruler"
        @pointerdown="startScrub"
        @pointermove="scrub"
        @pointerup="endScrub"
        @pointercancel="endScrub"
        @wheel.prevent="wheel"
        @keydown="key"
      >
        <div
          class="atlas-slider"
          role="slider"
          tabindex="0"
          aria-label="Time"
          :aria-valuetext="`${label.value} ${label.unit}`"
          :aria-valuenow="Math.round(overviewFraction(store.moment) * 1000)"
          aria-valuemin="0"
          aria-valuemax="1000"
        />
        <span
          v-for="tick in ticks"
          :key="tick.moment"
          class="atlas-tick"
          :style="{ left: `${50 + tick.offset * 100}%` }"
          >{{ tick.label }}</span
        >
        <span
          v-for="bar in bars"
          :key="`span-${bar.id}`"
          class="atlas-span"
          :class="{ 'is-selected': bar.chosen }"
          :style="{ left: `${bar.left}%`, width: `${bar.width}%` }"
          aria-hidden="true"
        />
        <button
          v-for="mark in marks"
          :key="mark.event.id"
          type="button"
          class="atlas-mark"
          :class="{
            'is-selected': mark.selected,
            'is-dot': mark.dot,
            'is-fake': mark.event.fake,
          }"
          :style="{ left: `${mark.left}%` }"
          :aria-label="`${atlasEventName(mark.event)}, ${mark.event.when}`"
          @click="chooseMark(mark.event.id)"
        >
          <atlas-picture
            v-if="!mark.dot && mark.event.image"
            :src="mark.event.thumb ?? mark.event.image"
            alt=""
            class="pointer-events-none"
          />
        </button>
        <span
          v-for="mark in marks.filter((entry) => entry.more)"
          :key="`more-${mark.event.id}`"
          class="atlas-more"
          :style="{ left: `${mark.left}%` }"
          >+{{ mark.more }}</span
        >
        <span class="atlas-playhead" aria-hidden="true" />
        <button
          type="button"
          class="atlas-zoom left-1"
          aria-label="Show more time"
          @pointerdown.stop
          @click="store.zoom(2.5)"
        >
          −
        </button>
        <button
          type="button"
          class="atlas-zoom right-1"
          aria-label="Look closer at this time"
          @pointerdown.stop
          @click="store.zoom(0.4)"
        >
          +
        </button>
      </div>

      <div
        ref="core"
        class="atlas-core"
        aria-hidden="true"
        @pointerdown="startCore"
        @pointermove="moveCore"
        @pointerup="endCore"
        @pointercancel="endCore"
      >
        <span
          v-for="chapter in CHAPTERS"
          :key="chapter.id"
          :class="{ 'is-current': chapter.id === store.chapter.id }"
          :style="{ '--band': chapter.color }"
          ><b>{{ chapter.name }}</b></span
        >
        <i :style="{ left: `${overviewFraction(store.moment) * 100}%` }" />
      </div>
    </div>

    <div class="atlas-transport">
      <button
        type="button"
        aria-label="Earlier event"
        :disabled="!store.previous"
        @click="stepBy(-1)"
      >
        <Icon name="kind-icon:skip-previous" class="size-6" />
      </button>
      <button
        type="button"
        class="is-play"
        :aria-label="store.playing ? 'Pause' : 'Play through time'"
        @click="store.playing ? store.stop() : store.play()"
      >
        <Icon
          :name="store.playing ? 'kind-icon:pause' : 'kind-icon:play'"
          class="size-7"
        />
      </button>
      <button
        type="button"
        aria-label="Later event"
        :disabled="!store.next"
        @click="stepBy(1)"
      >
        <Icon name="kind-icon:skip-next" class="size-6" />
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  useTimelineOfEverythingStore,
  type AtlasPanel,
} from '~/stores/timelineOfEverythingStore'
import type { AtlasEvent } from '~/utils/timelineOfEverything/events'
import { atlasEventName } from '~/utils/timelineOfEverything/fakeNews'
import {
  CHAPTERS,
  formatGap,
  formatMoment,
  momentAtOverview,
  overviewFraction,
  ticksFor,
} from '~/utils/timelineOfEverything/time'

const TOOLS: { id: AtlasPanel; name: string; icon: string }[] = [
  { id: 'search', name: 'Search', icon: 'kind-icon:magnify' },
  { id: 'layers', name: 'Layers', icon: 'kind-icon:eye' },
  { id: 'view', name: 'Map', icon: 'kind-icon:earth' },
  { id: 'tour', name: 'Tour', icon: 'kind-icon:movie' },
  { id: 'saved', name: 'Saved', icon: 'kind-icon:star' },
]
const THUMB_PX = 46
const DOT_PX = 30
const ZOOM_PX = 62
const LETTER_PX = 7
const MAX_BARS = 24

const store = useTimelineOfEverythingStore()
const ruler = ref<HTMLElement | null>(null)
const core = ref<HTMLElement | null>(null)
const width = ref(600)
let observer: ResizeObserver | null = null
let scrubFrom: { x: number; moment: number } | null = null
let scrubbed = false
let onCore = false

const label = computed(() => formatMoment(store.moment))
const ticks = computed(() => {
  let free = -Infinity
  return ticksFor(store.moment, store.span, width.value < 480 ? 3 : 6).filter(
    ({ offset, label }) => {
      const half = (label.length * LETTER_PX) / 2
      const px = offset * width.value
      if (Math.abs(px) + half > width.value / 2 || px - half < free)
        return false
      free = px + half + LETTER_PX
      return true
    },
  )
})

const marks = computed(() => {
  type Mark = {
    event: AtlasEvent
    left: number
    px: number
    selected: boolean
    dot: boolean
    more: number
  }
  const shown: Mark[] = []
  const nearestFirst = [...store.nearby].sort(
    (a, b) =>
      Number(b.id === store.selectedId) - Number(a.id === store.selectedId) ||
      Math.abs(a.moment - store.moment) - Math.abs(b.moment - store.moment),
  )
  for (const event of nearestFirst) {
    const left = 50 + ((event.moment - store.moment) / store.span) * 100
    const px = (left / 100) * width.value
    if (px < ZOOM_PX || px > width.value - ZOOM_PX) continue
    const neighbour = shown.find((mark) => Math.abs(mark.px - px) < THUMB_PX)
    const under = shown.find((mark) => Math.abs(mark.px - px) < DOT_PX)
    if (under) {
      under.more += 1
      continue
    }
    const selected = event.id === store.selectedId
    const dot = !selected && (Boolean(neighbour) || !event.image)
    shown.push({ event, left, px, selected, dot, more: 0 })
  }
  return shown
})

const bars = computed(() => {
  const at = (value: number) =>
    Math.min(100, Math.max(0, 50 + ((value - store.moment) / store.span) * 100))
  return store.track
    .flatMap(({ id, moment, until }) => {
      if (until === undefined) return []
      const left = at(moment)
      const width = at(until) - left
      const chosen = id === store.selectedId
      return width > (chosen ? 0 : 0.5) ? [{ id, left, width, chosen }] : []
    })
    .sort((a, b) => Number(b.chosen) - Number(a.chosen) || b.width - a.width)
    .slice(0, MAX_BARS)
})

const gapTo = (moment: number) => {
  const gap = moment - store.moment
  if (gap === 0) return 'At the same time'
  return `${formatGap(gap)} ${gap < 0 ? 'earlier' : 'later'}`
}

function choose(id: string) {
  store.stop()
  store.select(id)
}
function chooseMark(id: string) {
  if (!scrubbed) choose(id)
}
function stepBy(direction: 1 | -1) {
  store.stop()
  store.step(direction)
}

function startScrub(event: PointerEvent) {
  scrubFrom = { x: event.clientX, moment: store.moment }
}
function scrub(event: PointerEvent) {
  if (!scrubFrom) return
  if (!event.buttons) return endScrub()
  const moved = event.clientX - scrubFrom.x
  if (!scrubbed && Math.abs(moved) < 4) return
  if (!scrubbed) ruler.value?.setPointerCapture(event.pointerId)
  scrubbed = true
  store.scrub(scrubFrom.moment - (moved / width.value) * store.span)
}
function endScrub() {
  scrubFrom = null
  window.setTimeout(() => (scrubbed = false))
}

function wheel(event: WheelEvent) {
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY))
    store.scrub(store.moment + (event.deltaX / width.value) * store.span)
  else store.zoom(Math.exp(event.deltaY * 0.002))
}

function jumpOnCore(event: PointerEvent) {
  if (!core.value) return
  const box = core.value.getBoundingClientRect()
  store.scrub(momentAtOverview((event.clientX - box.left) / box.width))
  store.span = (store.chapter.to - store.chapter.from) * 0.6
}
function startCore(event: PointerEvent) {
  onCore = true
  core.value?.setPointerCapture(event.pointerId)
  jumpOnCore(event)
}
function moveCore(event: PointerEvent) {
  if (onCore) jumpOnCore(event)
}
function endCore() {
  onCore = false
}

function key(event: KeyboardEvent) {
  const actions: Record<string, () => void> = {
    ArrowLeft: () => (event.shiftKey ? stepBy(-1) : store.stepTime(-1)),
    ArrowRight: () => (event.shiftKey ? stepBy(1) : store.stepTime(1)),
    PageUp: () => stepBy(-1),
    PageDown: () => stepBy(1),
    Home: () => store.jumpStart(),
    End: () => store.jumpEnd(),
    '+': () => store.zoom(0.4),
    '=': () => store.zoom(0.4),
    '-': () => store.zoom(2.5),
  }
  const action = actions[event.key]
  if (!action) return
  event.preventDefault()
  action()
}

onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = entry.contentRect.width
  })
  if (ruler.value) observer.observe(ruler.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<style scoped>
.atlas-deck {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: stretch;
  gap: 1rem;
  padding: 0.7rem 1rem 0.8rem;
  border-top: 2px solid color-mix(in oklab, var(--era) 70%, transparent);
  background: var(--color-base-100);
}
.atlas-tools,
.atlas-transport {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}
.atlas-tools button {
  position: relative;
  display: grid;
  width: 3.6rem;
  height: 3.4rem;
  place-content: center;
  justify-items: center;
  gap: 0.2rem;
  border-radius: 0.8rem;
  font-size: 0.75rem;
  font-weight: 600;
}
.atlas-tool-on {
  position: absolute;
  top: 0.1rem;
  right: 0.2rem;
  min-width: 1.15rem;
  padding: 0 0.25rem;
  border-radius: 999px;
  background: #e8472b;
  color: #fff;
  font-size: 0.6875rem;
  font-style: normal;
  font-weight: 700;
  text-align: center;
}
.atlas-tools button :first-child {
  filter: grayscale(1) brightness(1.5);
}
.atlas-tools button[aria-expanded='true'] :first-child {
  filter: none;
}
.atlas-tools button:hover,
.atlas-transport button:hover {
  background: var(--color-base-300);
}
.atlas-tools button[aria-expanded='true'] {
  background: var(--color-primary);
  color: var(--color-primary-content);
}
.atlas-transport button {
  display: grid;
  width: 3rem;
  height: 3rem;
  place-items: center;
  border-radius: 999px;
}
.atlas-transport .is-play {
  width: 3.6rem;
  height: 3.6rem;
  background: var(--color-primary);
  color: var(--color-primary-content);
}
.atlas-transport .is-play:hover {
  background: color-mix(in oklab, var(--color-primary) 88%, white);
}
button:disabled {
  opacity: 0.4;
}
button:focus-visible,
.atlas-slider:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 2px;
}
.atlas-slider {
  position: absolute;
  inset: 0;
  border-radius: 0.8rem;
}
.atlas-slider:focus-visible {
  outline-offset: -3px;
}
.atlas-time {
  display: grid;
  min-width: 0;
  gap: 0.35rem;
}
.atlas-neighbours {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  font-size: 0.8125rem;
}
.atlas-neighbours button {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 0.5rem;
}
.atlas-neighbours button:not(:disabled):hover > span {
  text-decoration: underline;
}
.atlas-neighbours small {
  flex-shrink: 0;
  color: color-mix(in oklab, var(--color-base-content) 72%, transparent);
  font-size: 0.75rem;
}
.atlas-ruler {
  position: relative;
  height: 4.4rem;
  overflow: hidden;
  border-radius: 0.8rem;
  background:
    repeating-linear-gradient(
      90deg,
      rgb(255 255 255 / 0.09) 0 1px,
      transparent 1px 1.6%
    ),
    linear-gradient(
      color-mix(in oklab, var(--era) 34%, var(--color-base-200)),
      color-mix(in oklab, var(--era) 16%, var(--color-base-200))
    );
  cursor: ew-resize;
  touch-action: none;
  user-select: none;
}
.atlas-tick {
  position: absolute;
  bottom: 0;
  translate: -50% 0;
  padding: 0 0.35rem 0.2rem;
  border-image: linear-gradient(currentColor, currentColor) 1;
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.atlas-tick::before {
  position: absolute;
  bottom: 1.35rem;
  left: 50%;
  width: 1px;
  height: 0.5rem;
  background: currentColor;
  content: '';
  opacity: 0.7;
}
.atlas-span {
  position: absolute;
  top: 1.3rem;
  height: 0.55rem;
  border-radius: 999px;
  background: rgb(244 233 207 / 0.45);
  pointer-events: none;
}
.atlas-span.is-selected {
  background: #e8472b;
}
.atlas-mark {
  position: absolute;
  top: 0.4rem;
  width: 2.35rem;
  height: 2.35rem;
  overflow: hidden;
  translate: -50% 0;
  border: 2px solid #f4e9cf;
  border-radius: 999px;
  background: #d8c79c;
  color: transparent;
}
.atlas-mark.is-dot {
  top: 1.15rem;
  width: 0.8rem;
  height: 0.8rem;
  background: #f4e9cf;
}
.atlas-mark.is-selected {
  z-index: 2;
  top: 0.2rem;
  width: 2.75rem;
  height: 2.75rem;
  border-color: #e8472b;
  box-shadow: 0 0 0 2px #ffe9b0;
}
.atlas-mark.is-fake {
  border-color: #e01a72;
  border-radius: 0.35rem;
  background: #fff7d1;
}
.atlas-mark.is-fake.is-dot {
  rotate: 45deg;
  border-color: #fff7d1;
  border-radius: 0.15rem;
  background: #e01a72;
}
.atlas-more {
  position: absolute;
  top: 0.15rem;
  z-index: 3;
  margin-left: 0.55rem;
  padding: 0 0.3rem;
  border-radius: 999px;
  background: #20130c;
  color: #ffe9b0;
  font-size: 0.6875rem;
  font-weight: 700;
  pointer-events: none;
}
.atlas-playhead {
  position: absolute;
  inset-block: 0 1.4rem;
  left: 50%;
  z-index: 1;
  width: 2px;
  translate: -50% 0;
  background: #ffe9b0;
  pointer-events: none;
}
.atlas-zoom {
  position: absolute;
  top: 0.55rem;
  z-index: 3;
  display: grid;
  width: 2.1rem;
  height: 2.1rem;
  place-items: center;
  border-radius: 999px;
  background: rgb(16 15 30 / 0.78);
  font-size: 1.35rem;
  line-height: 1;
}
.atlas-core {
  position: relative;
  display: grid;
  height: 1.35rem;
  cursor: pointer;
  grid-template-columns: repeat(10, minmax(0, 1fr));
  touch-action: none;
  user-select: none;
}
.atlas-core > span {
  display: grid;
  overflow: hidden;
  place-items: center;
  background: var(--band);
  color: #1a1410;
  font-size: 0.6875rem;
  white-space: nowrap;
}
.atlas-core > span:first-child {
  border-radius: 0.5rem 0 0 0.5rem;
}
.atlas-core > span:last-of-type {
  border-radius: 0 0.5rem 0.5rem 0;
}
.atlas-core b {
  font-weight: 600;
}
.atlas-core > .is-current {
  box-shadow: inset 0 0 0 2px #fff4d2;
}
.atlas-core i {
  position: absolute;
  inset-block: -0.2rem;
  width: 0.45rem;
  translate: -50% 0;
  border: 2px solid #20130c;
  border-radius: 999px;
  background: #fff4d2;
}

@container atlas (max-width: 1359px) {
  .atlas-core b {
    display: none;
  }
}
@container atlas (max-width: 1023px) {
  .atlas-deck {
    grid-template-columns: auto auto;
    justify-content: space-between;
    row-gap: 0.5rem;
  }
  .atlas-time {
    grid-column: 1 / -1;
    grid-row: 1;
  }
}
@container atlas (max-width: 639px) {
  .atlas-deck {
    gap: 0.4rem 0;
    padding: 0.5rem 0.6rem 0.4rem;
  }
  .atlas-neighbours {
    font-size: 0.75rem;
  }
  .atlas-neighbours button {
    display: grid;
    flex: 1 1 0;
    gap: 0;
    text-align: left;
  }
  .atlas-neighbours button:last-child {
    text-align: right;
  }
  .atlas-ruler {
    height: 4.1rem;
  }
  .atlas-mark.is-selected {
    width: 2.5rem;
    height: 2.5rem;
  }
  .atlas-core {
    height: 1rem;
  }
  .atlas-tools,
  .atlas-transport {
    gap: 0;
  }
  .atlas-tools button {
    width: 2.75rem;
    height: 2.75rem;
  }
  .atlas-tools button span:last-child {
    position: absolute;
    overflow: hidden;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
  }
  .atlas-transport button {
    width: 2.75rem;
    height: 2.75rem;
  }
  .atlas-transport .is-play {
    width: 3rem;
    height: 3rem;
  }
}
@container atlas (max-height: 599px) and (max-width: 639px) {
  .atlas-neighbours {
    display: none;
  }
}
@container atlas (max-height: 479px) and (min-width: 560px) {
  .atlas-deck {
    grid-template-columns: auto minmax(0, 1fr) auto;
    gap: 0.6rem;
    padding: 0.4rem 0.6rem;
  }
  .atlas-time {
    grid-column: 2;
    grid-row: 1;
  }
  .atlas-neighbours,
  .atlas-core {
    display: none;
  }
  .atlas-tools,
  .atlas-transport {
    gap: 0;
  }
  .atlas-tools button {
    width: 2.5rem;
    height: 2.75rem;
  }
  .atlas-tools button span:last-child {
    position: absolute;
    overflow: hidden;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
  }
  .atlas-transport button {
    width: 2.5rem;
    height: 2.75rem;
  }
  .atlas-transport .is-play {
    width: 2.75rem;
    height: 2.75rem;
  }
}
</style>
