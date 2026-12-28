<template>
  <aside
    class="atlas-panel"
    :aria-label="TITLES[panel]"
    @keydown.esc="store.panel = null"
  >
    <header>
      <h2>{{ TITLES[panel] }}</h2>
      <button type="button" aria-label="Close" @click="store.panel = null">
        <Icon name="kind-icon:close" class="size-5" />
      </button>
    </header>

    <input
      v-if="panel === 'search'"
      v-model="store.query"
      type="search"
      aria-label="Search events, places and eras"
      placeholder="Try Peru, gold or Mesozoic"
    />

    <div class="kr-scroll atlas-panel-body">
      <template v-if="panel === 'search'">
        <h3>Jump through time</h3>
        <form class="flex gap-2" @submit.prevent="jumpDate">
          <input
            v-model="dateInput"
            aria-label="Date, BCE, CE or years ago"
            placeholder="3000 BCE or 66 million years ago"
            class="input input-bordered input-sm min-w-0 flex-1"
          />
          <button type="submit" class="btn btn-sm">Go</button>
        </form>
        <p v-if="dateError" role="alert">{{ dateError }}</p>
        <select
          aria-label="Jump to an era"
          class="select select-bordered w-full"
          @change="jumpEra"
        >
          <option value="">Choose an era</option>
          <option v-for="era in CHAPTERS" :key="era.id" :value="era.id">
            {{ era.name }}
          </option>
        </select>
        <div class="atlas-choices">
          <button type="button" @click="jumpBoundary('start')">
            <strong>Beginning</strong>
          </button>
          <button type="button" @click="jumpBoundary('end')">
            <strong>Today</strong>
          </button>
          <button type="button" @click="store.stepTime(-1)">
            <strong>Step back by time</strong>
          </button>
          <button type="button" @click="store.stepTime(1)">
            <strong>Step forward by time</strong>
          </button>
        </div>
        <h3>Playback speed</h3>
        <div class="atlas-choices">
          <button
            v-for="rate in SPEEDS"
            :key="rate"
            type="button"
            :aria-pressed="store.speed === rate"
            @click="store.setSpeed(rate)"
          >
            <strong>{{ rate }}×</strong>
          </button>
        </div>
        <h3>Events</h3>
      </template>

      <template v-if="panel === 'search' || panel === 'saved'">
        <atlas-event-list v-if="list.length" :events="list" @open="open" />
        <p v-else-if="panel === 'saved'">
          Nothing saved yet. Press Save on an event and it waits for you here.
        </p>
        <p v-else>
          No event matches that. Try a place, an era or a kind of event.
        </p>
      </template>

      <template v-else-if="panel === 'layers'">
        <ul class="atlas-layers">
          <li v-for="layer in ATLAS_LAYERS" :key="layer.id">
            <button
              type="button"
              :aria-pressed="!store.hidden.includes(layer.id)"
              @click="store.toggleLayer(layer.id)"
            >
              <Icon :name="layer.icon" class="size-6" />
              {{ layer.name }}
            </button>
          </li>
        </ul>
        <button
          type="button"
          role="switch"
          class="atlas-fake-switch"
          :aria-checked="store.view.fakeNews"
          @click="store.toggleFakeNews()"
        >
          <Icon :name="FAKE_LAYER.icon" class="size-8 shrink-0" />
          <span class="atlas-fake-words">
            <strong>{{ FAKE_LAYER.name }}</strong>
            <small>{{ FAKE_EVENTS.length }} things that never happened</small>
          </span>
          <i aria-hidden="true" />
        </button>
        <atlas-event-list
          v-if="store.view.fakeNews"
          :events="FAKE_EVENTS"
          @open="open"
        />
      </template>

      <template v-else>
        <h3>Shape</h3>
        <div class="atlas-choices">
          <button
            v-for="shape in SHAPES"
            :key="shape.id"
            type="button"
            :aria-pressed="projection === shape.id"
            @click="store.setView({ projection: shape.id })"
          >
            <span class="atlas-shape" :class="`is-${shape.id}`" />
            <strong>{{ shape.name }}</strong>
            <small>{{ shape.note }}</small>
          </button>
        </div>
        <h3>Which way is up</h3>
        <div class="atlas-choices">
          <button
            v-for="up in UPS"
            :key="up.name"
            type="button"
            :aria-pressed="store.view.southUp === up.southUp"
            @click="store.setView({ southUp: up.southUp })"
          >
            <strong>{{ up.name }}</strong>
          </button>
        </div>
        <h3>In the middle</h3>
        <div class="atlas-choices">
          <button
            v-for="focus in FOCUSES"
            :key="focus.id"
            type="button"
            :aria-pressed="store.view.focus === focus.id"
            @click="store.setView({ focus: focus.id })"
          >
            <strong>{{ focus.name }}</strong>
          </button>
        </div>
        <template v-if="store.map">
          <h3>Map zoom</h3>
          <div class="atlas-choices">
            <button
              type="button"
              aria-label="Zoom map out"
              @click="store.setView({ zoom: store.view.zoom / 1.4 })"
            >
              −
            </button>
            <button
              type="button"
              aria-label="Zoom map in"
              @click="store.setView({ zoom: store.view.zoom * 1.4 })"
            >
              +
            </button>
            <button type="button" @click="store.setView({ zoom: 1 })">
              Reset
            </button>
          </div>
          <h3>This map</h3>
          <p>{{ mapCaption(store.map, store.moment) }}</p>
          <p class="atlas-credit">{{ store.map.credit }}</p>
        </template>
      </template>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  useTimelineOfEverythingStore,
  type AtlasFocus,
  type AtlasPanel,
} from '~/stores/timelineOfEverythingStore'
import { ATLAS_LAYERS } from '~/utils/timelineOfEverything/events'
import { FAKE_EVENTS, FAKE_LAYER } from '~/utils/timelineOfEverything/fakeNews'
import { mapCaption } from '~/utils/timelineOfEverything/maps'
import type { AtlasProjection } from '~/utils/timelineOfEverything/projection'
import { CHAPTERS, parseAtlasMoment } from '~/utils/timelineOfEverything/time'

const props = defineProps<{ panel: AtlasPanel; projection: AtlasProjection }>()

const TITLES: Record<AtlasPanel, string> = {
  search: 'Find an event',
  layers: 'What to show',
  view: 'The map',
  saved: 'Saved events',
}
const SHAPES: { id: AtlasProjection; name: string; note: string }[] = [
  { id: 'equal-earth', name: 'Equal Earth', note: 'Land at its true size' },
  { id: 'globe', name: 'Globe', note: 'One side at a time' },
]
const UPS = [
  { name: 'North', southUp: false },
  { name: 'South', southUp: true },
]
const FOCUSES: { id: AtlasFocus; name: string }[] = [
  { id: 'story', name: 'The event' },
  { id: 'pacific', name: 'Pacific' },
  { id: 'africa', name: 'Africa' },
  { id: 'americas', name: 'Americas' },
  { id: 'asia', name: 'Asia' },
  { id: 'europe', name: 'Europe' },
  { id: 'oceania', name: 'Oceania' },
  { id: 'antarctica', name: 'Antarctica' },
]

const store = useTimelineOfEverythingStore()
const SPEEDS = [0.5, 1, 2, 4]
const dateInput = ref('')
const dateError = ref('')
const list = computed(() =>
  props.panel === 'saved' ? store.savedEvents : store.found,
)

function jumpDate() {
  const moment = parseAtlasMoment(dateInput.value)
  if (moment === null) {
    dateError.value = 'Enter a date between the Big Bang and today.'
    return
  }
  store.jumpTo(moment)
  store.panel = null
}

function jumpEra(event: Event) {
  const id = (event.target as HTMLSelectElement).value
  if (!id) return
  store.jumpEra(id)
  store.panel = null
}

function jumpBoundary(boundary: 'start' | 'end') {
  if (boundary === 'start') store.jumpStart()
  else store.jumpEnd()
  store.panel = null
}

function open(id: string) {
  store.stop()
  store.select(id)
  store.panel = null
}
</script>

<style scoped>
.atlas-panel {
  display: flex;
  min-height: 0;
  flex-direction: column;
  gap: 0.7rem;
  padding: 0.9rem 1rem 1rem;
  border-radius: 1rem;
  background: var(--color-base-100);
  box-shadow: 0 1.25rem 3rem rgb(0 0 0 / 0.5);
}
header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
h2 {
  font-family: Besley, Georgia, serif;
  font-size: 1.25rem;
  font-weight: 700;
}
h3 {
  margin: 0.9rem 0 0.45rem;
  font-size: 0.875rem;
  font-weight: 700;
}
h3:first-child {
  margin-top: 0;
}
header button {
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  place-items: center;
  border-radius: 999px;
}
input {
  height: 2.75rem;
  flex-shrink: 0;
  padding: 0 0.9rem;
  border: 1px solid var(--color-base-300);
  border-radius: 0.7rem;
  background: var(--color-base-200);
  font-size: 1rem;
}
input::placeholder {
  color: color-mix(in oklab, var(--color-base-content) 65%, transparent);
}
.atlas-panel-body {
  min-height: 0;
  flex: 1;
  overflow-y: auto;
}
.atlas-panel-body > p {
  font-size: 0.9375rem;
  line-height: 1.5;
}
.atlas-credit {
  margin-top: 0.4rem;
  opacity: 0.75;
}
.atlas-layers,
.atlas-choices {
  display: grid;
  gap: 0.6rem;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
}
small {
  font-size: 0.75rem;
  opacity: 0.8;
}
.atlas-layers button,
.atlas-choices button {
  display: grid;
  width: 100%;
  min-height: 3.2rem;
  place-content: center;
  justify-items: center;
  gap: 0.2rem;
  padding: 0.6rem;
  border-radius: 0.8rem;
  background: var(--color-base-200);
  font-size: 0.875rem;
  text-align: center;
}
.atlas-layers button {
  min-height: 4.6rem;
}
[aria-pressed='true'] {
  background: var(--color-primary) !important;
  color: var(--color-primary-content);
}
[aria-pressed='true'] small {
  opacity: 0.9;
}
.atlas-layers [aria-pressed='false'] {
  opacity: 0.65;
}
.atlas-fake-switch {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 0.75rem;
  margin: 0.9rem 0;
  padding: 0.7rem 0.9rem;
  border: 2px dashed #c2155f;
  border-radius: 0.8rem;
  background: #fff7d1;
  color: #2a0d1a;
  text-align: left;
}
.atlas-fake-words {
  display: grid;
  min-width: 0;
  flex: 1;
}
.atlas-fake-switch strong {
  font-family: Besley, Georgia, serif;
  font-size: 1.0625rem;
  font-weight: 800;
  line-height: 1.2;
}
.atlas-fake-switch i {
  width: 2.9rem;
  height: 1.7rem;
  flex-shrink: 0;
  padding: 0.2rem;
  border-radius: 999px;
  background: #6d5a60;
}
.atlas-fake-switch i::before {
  display: block;
  width: 1.3rem;
  height: 1.3rem;
  border-radius: 50%;
  background: #fff;
  content: '';
  transition: translate 180ms ease-out;
}
.atlas-fake-switch[aria-checked='true'] i {
  background: #c2155f;
}
.atlas-fake-switch[aria-checked='true'] i::before {
  translate: 1.2rem 0;
}
.atlas-choices {
  grid-template-columns: repeat(auto-fit, minmax(6rem, 1fr));
}
.atlas-shape {
  height: 2.2rem;
  border: 2px solid currentColor;
}
.atlas-shape.is-globe {
  width: 2.2rem;
  border-radius: 50%;
}
.atlas-shape.is-equal-earth {
  width: 4.3rem;
  border-radius: 38% / 50%;
}
button:focus-visible,
input:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 2px;
}
</style>
