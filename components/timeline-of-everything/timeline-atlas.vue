<template>
  <section
    ref="root"
    class="atlas"
    :style="{ '--era': store.chapter.color }"
    data-testid="timeline-atlas"
    aria-label="A Timeline of Everything"
  >
    <div
      class="atlas-stage"
      :class="{ 'has-map': store.map, 'has-entry': store.selected }"
    >
      <div v-if="!store.map" class="atlas-scene">
        <Transition name="atlas-fade">
          <img
            v-if="
              scene?.image &&
              !scene.picture &&
              !lostScenes.includes(scene.id) &&
              scene.image !== store.selected?.image
            "
            :key="scene.id"
            :src="scene.image"
            :alt="scene.alt"
            @error="lostScenes.push(scene.id)"
          />
        </Transition>
        <atlas-stamp v-if="scene?.fake" class="atlas-scene-stamp" />
      </div>

      <header class="atlas-headline">
        <button
          type="button"
          class="atlas-date"
          :aria-label="`${label.value} ${label.unit}. Jump to a date or era`"
          @click="store.togglePanel('search')"
        >
          <strong>{{ label.value }}</strong> {{ label.unit }}
        </button>
        <p class="atlas-chapter">
          <b>{{ store.chapter.name }}</b>
          <button type="button" @click="store.togglePanel('view')">
            {{ provenance }}
          </button>
          <button
            v-if="store.view.fakeNews && !store.tour"
            type="button"
            class="atlas-fake-on"
            @click="store.togglePanel('layers')"
          >
            Fake news is on
          </button>
          <button
            v-if="store.collection"
            type="button"
            @click="store.leavePlaylist()"
          >
            Only your saved events. Show all
          </button>
          <button
            v-else-if="store.tour"
            type="button"
            @click="store.leavePlaylist()"
          >
            Tour stop {{ Math.max(1, store.tourStop) }} of
            {{ store.tourStops.length.toLocaleString('en-US') }}. Leave
          </button>
          <button
            v-else-if="store.filterCount"
            type="button"
            @click="store.togglePanel('layers')"
          >
            {{ store.events.length.toLocaleString('en-US') }} events shown
          </button>
        </p>
      </header>

      <button
        v-if="store.map"
        type="button"
        class="atlas-compass"
        :aria-label="`${store.view.southUp ? 'South' : 'North'} up. Turn the map over`"
        @click="store.setView({ southUp: !store.view.southUp })"
      >
        <span :class="{ 'is-turned': store.view.southUp }">
          <Icon name="kind-icon:compass" class="size-6" />
        </span>
        {{ store.view.southUp ? 'South up' : 'North up' }}
      </button>

      <div class="atlas-world">
        <atlas-map
          v-if="store.map && target"
          :map="store.map"
          :moment="store.moment"
          :target="target"
          :events="store.pinned"
          :selected="store.selected"
          @select="choose"
          @zoom="store.setView({ zoom: store.view.zoom * $event })"
          @center="centerMap"
        />
      </div>

      <Transition name="atlas-fade">
        <p v-if="store.opening" class="atlas-opening" role="status">
          <small>{{ chapterDates(store.opening) }}</small>
          <strong>{{ store.opening.name }}</strong>
        </p>
      </Transition>

      <div class="atlas-story" aria-live="polite">
        <Transition name="atlas-card" mode="out-in">
          <atlas-event-card
            v-if="store.selected"
            :key="store.selected.id"
            :event="store.selected"
            :saved="store.saved.includes(store.selected.id)"
            :address="address"
            @save="store.toggleSaved(store.selected.id)"
            @report="store.report(store.selected.id)"
          />
          <p v-else-if="!store.events.length" class="atlas-quiet">
            <span>No event fits these choices.</span>
            <button type="button" @click="store.clearFilters()">
              Show everything
            </button>
          </p>
          <p v-else class="atlas-quiet">
            <span>{{
              store.moment >= PRESENT
                ? 'You are here.'
                : 'Nothing marked here yet.'
            }}</span>
            <button v-if="closest" type="button" @click="choose(closest.id)">
              Go to {{ atlasEventName(closest) }}
            </button>
          </p>
        </Transition>
      </div>

      <Transition name="atlas-fade">
        <atlas-panel
          v-if="store.panel"
          :panel="store.panel"
          :projection="projection"
          class="atlas-sheet"
        />
      </Transition>
    </div>

    <atlas-time-deck />
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useGameSaveStore } from '~/stores/gameSaveStore'
import {
  useTimelineOfEverythingStore,
  type AtlasFocus,
} from '~/stores/timelineOfEverythingStore'
import { safeParseArray } from '~/stores/helpers/safeStorage'
import { ATLAS_EVENTS } from '~/utils/timelineOfEverything/events'
import { atlasEventName } from '~/utils/timelineOfEverything/fakeNews'
import type {
  AtlasProjection,
  AtlasView,
} from '~/utils/timelineOfEverything/projection'
import { ATLAS_SAVED_KEY } from '~/utils/timelineOfEverything/savedKey'
import {
  formatMoment,
  PRESENT,
  type Chapter,
} from '~/utils/timelineOfEverything/time'

const CENTERS: Record<Exclude<AtlasFocus, 'story'>, [number, number]> = {
  pacific: [170, -8],
  africa: [20, 4],
  americas: [-80, 5],
  asia: [95, 22],
  europe: [20, 49],
  oceania: [150, -25],
  antarctica: [0, -78],
}
const SMALL = 640
const SAVE = 'timeline-of-everything'
const LINK_KEYS = ['event', 'at', 'in', 'era', 'hide', 'kind']

const store = useTimelineOfEverythingStore()
const saves = useGameSaveStore()
const route = useRoute()
const router = useRouter()
const root = ref<HTMLElement | null>(null)
const width = ref(0)
const lostScenes = ref<string[]>([])
const resting = ref<[number, number]>([150, 0])
let observer: ResizeObserver | null = null
let written = ''
let addressTimer: ReturnType<typeof setTimeout> | null = null

const label = computed(() => formatMoment(store.moment))
const projection = computed<AtlasProjection>(() => {
  if (store.view.projection !== 'auto') return store.view.projection
  return width.value < SMALL ? 'globe' : 'equal-earth'
})
const target = computed<AtlasView | null>(() => {
  if (!width.value) return null
  const [lon, lat] =
    store.view.focus === 'story' ? resting.value : CENTERS[store.view.focus]
  return {
    projection: projection.value,
    lon,
    lat,
    zoom: Math.min(4, store.view.zoom * store.cueZoom),
    southUp: store.view.southUp,
  }
})
const scene = computed(() => {
  if (store.selected?.record?.place.body === 'moon') return store.selected
  if (store.selected?.scene && store.selected.image && !store.selected.picture)
    return store.selected
  if (store.chapter.id === 'cosmos')
    return (
      ATLAS_EVENTS.find((event) => event.id === 'toe-recombination') ?? null
    )
  return (
    ATLAS_EVENTS.filter(
      (event) =>
        event.scene &&
        event.image &&
        !event.picture &&
        event.moment <= store.moment &&
        event.record?.place.body !== 'moon',
    ).at(-1) ?? null
  )
})
const closest = computed(() => {
  const { previous, next, moment } = store
  if (!previous || !next) return previous ?? next
  return moment - previous.moment < next.moment - moment ? previous : next
})
const provenance = computed(() => {
  const { map, moment } = store
  if (store.selected?.record?.place.body === 'moon')
    return 'Moon · lunar map not yet attached'
  if (!map && scene.value?.fake) return 'Made-up scene · no map, no facts'
  if (!map)
    return scene.value?.image
      ? 'Illustration · no sourced map'
      : 'No sourced map for this date'
  if (map.id === 'ice-age') return 'Sea drawn 125 m lower'
  if (map.kind === 'surveyed')
    return moment < -5000 ? "Today's coast, reference only" : 'Surveyed coast'
  const at = formatMoment(map.moment)
  return `Nearest model snapshot · ${at.value} ${at.unit}`
})

const address = computed(
  () => router.resolve({ path: route.path, query: store.link }).href,
)

function chapterDates({ from, to }: Chapter) {
  const [start, end] = [from, to].map((moment) => formatMoment(moment))
  const until = to === PRESENT ? 'today' : `${end!.value} ${end!.unit}`
  return `${start!.value} ${start!.unit} to ${until}`
}

function writeAddress() {
  const rest = Object.fromEntries(
    Object.entries(route.query).filter(([name]) => !LINK_KEYS.includes(name)),
  )
  const query = { ...rest, ...store.link }
  written = router.resolve({ query }).fullPath
  void router.replace({ query })
}

async function openSearch() {
  store.panel = 'search'
  await nextTick()
  root.value?.querySelector<HTMLElement>('input[type=search]')?.focus()
}

async function syncSaved() {
  await saves.prepare(SAVE)
  const { phase, remote } = saves.statusFor(SAVE)
  store.readSaved()
  if (phase === 'conflict' && remote) {
    store.writeSaved([
      ...safeParseArray<string>(remote.data[ATLAS_SAVED_KEY] ?? null),
      ...store.saved,
    ])
    await saves.resolve(SAVE, 'device')
  }
  saves.watch(SAVE)
}

function centerMap(point: [number, number]) {
  resting.value = point
  store.setView({ focus: 'story' })
}

function choose(id: string) {
  store.stop()
  store.select(id)
}

function key(event: KeyboardEvent) {
  const on = event.target as HTMLElement
  if (
    event.defaultPrevented ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    on.closest('input, select, textarea, button, a, [role=slider]')
  )
    return
  if (event.key === 'ArrowLeft') store.step(-1)
  else if (event.key === 'ArrowRight') store.step(1)
  else if (event.key === ' ' && store.playing) store.stop()
  else if (event.key === ' ') store.play()
  else if (event.key === 'Home') store.jumpStart()
  else if (event.key === 'End') store.jumpEnd()
  else if (event.key === 'Escape') store.panel = null
  else if (event.key === '/') void openSearch()
  else if (event.key === 's' && store.selected)
    store.toggleSaved(store.selected.id)
  else return
  event.preventDefault()
}

watch(
  () => store.selected,
  (event) => {
    if (event?.at) resting.value = event.at
  },
  { immediate: true },
)
watch(
  () => (store.playing ? store.next?.image : undefined),
  (src) => {
    if (src) Object.assign(new Image(), { referrerPolicy: 'no-referrer', src })
  },
)
watch(
  () => store.link,
  () => {
    if (addressTimer) clearTimeout(addressTimer)
    addressTimer = setTimeout(writeAddress, 400)
  },
)
watch(
  () => route.fullPath,
  (path) => {
    if (path === written || !LINK_KEYS.some((name) => name in route.query))
      return
    store.stop()
    store.follow(route.query)
  },
)

onMounted(() => {
  store.initialize(route.query)
  void syncSaved()
  observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = entry.contentRect.width
  })
  if (root.value) observer.observe(root.value)
  window.addEventListener('keydown', key)
})
onBeforeUnmount(() => {
  store.stop()
  if (addressTimer) clearTimeout(addressTimer)
  saves.unwatch(SAVE)
  void saves.autosave(SAVE)
  observer?.disconnect()
  window.removeEventListener('keydown', key)
})
</script>

<style scoped>
@font-face {
  font-family: Besley;
  font-display: swap;
  font-weight: 400 900;
  src: url('/timeline-of-everything/fonts/besley.woff2') format('woff2');
}
.atlas {
  container: atlas / size;
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  border-radius: 1rem;
  background: var(--color-base-200);
  color: var(--color-base-content);
}
.atlas-stage {
  position: relative;
  display: grid;
  min-height: 0;
  flex: 1;
  padding: 1rem;
  background: radial-gradient(
    ellipse 70% 80% at 40% 55%,
    color-mix(in oklab, var(--era) 26%, var(--color-base-200)),
    var(--color-base-200)
  );
  gap: 1rem;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto minmax(4.5rem, 1fr) auto;
  grid-template-areas:
    'headline'
    'world'
    'story';
}
.atlas-stage.has-entry {
  grid-template-rows: auto minmax(0, auto) minmax(4.5rem, 1fr);
  grid-template-areas:
    'headline'
    'story'
    'world';
}
.atlas-headline {
  position: relative;
  z-index: 2;
  display: grid;
  justify-items: start;
  grid-area: headline;
}
.atlas-date {
  font-family: Besley, Georgia, serif;
  text-align: left;
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1;
}
.atlas-date strong {
  font-size: 4rem;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.atlas-opening {
  position: absolute;
  z-index: 4;
  inset: 0;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 0.6rem;
  padding: 1rem;
  background: color-mix(in oklab, var(--era) 30%, rgb(16 15 30));
  color: #fff4d2;
  text-align: center;
}
.atlas-opening strong {
  font-family: Besley, Georgia, serif;
  font-size: clamp(2.2rem, 8cqw, 5rem);
  font-weight: 800;
  line-height: 1.05;
}
.atlas-opening small {
  font-size: 1rem;
}
.atlas-chapter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.2rem 0.6rem;
  margin-top: 0.45rem;
  font-size: 0.8125rem;
}
.atlas-chapter b {
  padding: 0.05rem 0.5rem;
  border-radius: 999px;
  background: var(--era);
  color: #1a1410;
  font-weight: 700;
}
.atlas-headline button {
  text-decoration: underline;
  text-decoration-color: color-mix(in oklab, currentColor 40%, transparent);
  text-underline-offset: 0.2em;
}
.atlas-headline .atlas-date {
  text-decoration: none;
}
.atlas-headline .atlas-fake-on {
  padding: 0.05rem 0.5rem;
  border-radius: 999px;
  background: #c2155f;
  color: #fff7d1;
  font-weight: 700;
  text-decoration: none;
}
.atlas-scene-stamp {
  position: absolute;
  top: 1.6rem;
  right: 1.6rem;
  z-index: 1;
  font-size: 1.75rem;
}
.atlas-compass {
  position: absolute;
  top: 1rem;
  right: 1rem;
  z-index: 3;
  display: flex;
  min-height: 2.75rem;
  align-items: center;
  gap: 0.45rem;
  padding: 0 0.9rem 0 0.6rem;
  border-radius: 999px;
  background: rgb(16 15 30 / 0.6);
  font-size: 0.8125rem;
  font-weight: 600;
}
.atlas-compass span {
  display: grid;
  transition: rotate 500ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.atlas-compass .is-turned {
  rotate: 180deg;
}
.atlas-world {
  grid-area: world;
  min-width: 0;
  min-height: 0;
}
.atlas-story {
  position: relative;
  z-index: 2;
  display: grid;
  min-height: 0;
  grid-area: story;
  max-height: 65cqh;
}
.atlas-quiet {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 1rem;
  padding: 0.5rem 1rem;
  border-radius: 1rem;
  background: var(--color-base-100);
}
.atlas-quiet button {
  min-height: 2.75rem;
  color: var(--color-primary);
  font-weight: 700;
  text-align: left;
}
.atlas-scene {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 45% 45%,
    color-mix(in oklab, var(--era) 60%, #0c0a18),
    #0c0a18 75%
  );
}
.atlas-scene img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.atlas-scene::after {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    rgb(12 10 24 / 0.72),
    transparent 32%,
    transparent 70%,
    rgb(12 10 24 / 0.5)
  );
  content: '';
}
.atlas-sheet {
  position: absolute;
  bottom: 1rem;
  left: 1rem;
  z-index: 5;
  width: 23rem;
  max-height: calc(100% - 2rem);
}
.atlas button:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 2px;
}

.atlas-fade-enter-active,
.atlas-fade-leave-active {
  transition: opacity 260ms ease-out;
}
.atlas-fade-enter-from,
.atlas-fade-leave-to {
  opacity: 0;
}
.atlas-card-enter-active {
  transition:
    opacity 240ms ease-out,
    translate 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.atlas-card-leave-active {
  transition: opacity 120ms ease-in;
}
.atlas-card-enter-from {
  opacity: 0;
  translate: 0 0.75rem;
}
.atlas-card-leave-to {
  opacity: 0;
}

@container atlas (max-width: 639px) {
  .atlas-stage {
    padding: 0.6rem;
    gap: 0.35rem;
  }
  .atlas-date {
    font-size: 1rem;
  }
  .atlas-date strong {
    font-size: 2.4rem;
  }
  .atlas-chapter {
    margin-top: 0.25rem;
    font-size: 0.75rem;
  }
  .atlas-scene-stamp {
    top: 6.5rem;
    right: 1rem;
    font-size: 1.25rem;
  }
  .atlas-compass {
    top: 0.5rem;
    right: 0.5rem;
    width: 2.75rem;
    justify-content: center;
    padding: 0;
    font-size: 0;
    gap: 0;
  }
  .atlas-sheet {
    inset: 0.5rem;
    width: auto;
    max-height: none;
  }
}
@container atlas (orientation: landscape) and (min-width: 560px) {
  .atlas-stage.has-entry {
    --map-inset: 1rem;
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    grid-template-areas:
      'story headline'
      'story world';
  }
  .atlas-story {
    align-items: stretch;
    max-height: none;
  }
  .atlas-stage:not(.has-entry) {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr) auto;
    grid-template-areas:
      'headline'
      'world'
      'story';
  }
  .atlas-stage.has-map .atlas-headline {
    padding-inline-end: 3.25rem;
  }
  .atlas-date strong {
    font-size: clamp(1.8rem, 4.5cqw, 4rem);
  }
  .atlas-compass {
    right: var(--map-inset, 1rem);
    width: 2.75rem;
    justify-content: center;
    gap: 0;
    padding: 0;
    font-size: 0;
  }
  .atlas-scene-stamp {
    right: 1.6rem;
  }
  .atlas-sheet {
    right: 1rem;
    left: auto;
    width: min(23rem, calc(100% - 2rem));
  }
}
@container atlas (orientation: landscape) and (min-width: 560px) and (min-height: 480px) {
  .atlas-story {
    align-items: center;
  }
}
@container atlas (orientation: landscape) and (max-height: 479px) and (min-width: 560px) {
  .atlas-stage,
  .atlas-stage.has-entry {
    --map-inset: 0.5rem;
    gap: 0.5rem;
    padding: 0.5rem;
  }
  .atlas-date {
    font-size: 1rem;
  }
  .atlas-date strong {
    font-size: 1.9rem;
  }
  .atlas-chapter {
    margin-top: 0.25rem;
  }
  .atlas-scene-stamp {
    top: 4.5rem;
    right: 1rem;
    font-size: 1.25rem;
  }
  .atlas-sheet {
    right: 0.5rem;
    bottom: 0.5rem;
    max-height: calc(100% - 1rem);
  }
}
@media (prefers-reduced-motion: reduce) {
  .atlas * {
    transition-duration: 1ms !important;
  }
}
</style>
