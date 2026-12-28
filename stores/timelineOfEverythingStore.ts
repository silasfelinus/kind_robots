import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  safeGetLocalStorage,
  safeParseArray,
  safeParseObject,
  safeSetLocalStorage,
} from '~/stores/helpers/safeStorage'
import {
  ATLAS_EVENTS,
  type AtlasLayerId,
} from '~/utils/timelineOfEverything/events'
import {
  migrateAtlasBookmarks,
  neighboringAtlasEvent,
  nearestAtlasEvent,
} from '~/utils/timelineOfEverything/eventAdapter'
import { layerFor, withFakeEvents } from '~/utils/timelineOfEverything/fakeNews'
import { mapFor } from '~/utils/timelineOfEverything/maps'
import type { AtlasProjection } from '~/utils/timelineOfEverything/projection'
import {
  BIG_BANG,
  PRESENT,
  CHAPTERS,
  chapterAt,
  clampMoment,
  clampSpan,
  spanAround,
  niceStep,
} from '~/utils/timelineOfEverything/time'

const SAVED_KEY = 'timeline-of-everything:saved'
const VIEW_KEY = 'timeline-of-everything:view'
const DWELL_MS = 7000
const EVENTS_WITH_FAKES = withFakeEvents(ATLAS_EVENTS)

export type AtlasFocus =
  | 'story'
  | 'pacific'
  | 'africa'
  | 'americas'
  | 'asia'
  | 'europe'
  | 'oceania'
  | 'antarctica'
export type AtlasPanel = 'search' | 'layers' | 'view' | 'saved'

type SavedView = {
  projection: AtlasProjection | 'auto'
  southUp: boolean
  focus: AtlasFocus
  zoom: number
  fakeNews: boolean
}

export const useTimelineOfEverythingStore = defineStore(
  'timelineOfEverything',
  () => {
    const hidden = ref<AtlasLayerId[]>([])
    const saved = ref<string[]>([])
    const query = ref('')
    const panel = ref<AtlasPanel | null>(null)
    const playing = ref(false)
    const speed = ref(1)
    const selectedId = ref<string | null>(null)
    const moment = ref(0)
    const span = ref(1000)
    const view = ref<SavedView>({
      projection: 'auto',
      southUp: false,
      focus: 'story',
      zoom: 1,
      fakeNews: false,
    })
    let timer: ReturnType<typeof setTimeout> | null = null
    let ready = false

    const catalog = computed(() =>
      view.value.fakeNews ? EVENTS_WITH_FAKES : ATLAS_EVENTS,
    )
    const events = computed(() =>
      catalog.value.filter((event) => !hidden.value.includes(event.layer)),
    )
    const selected = computed(
      () =>
        catalog.value.find((event) => event.id === selectedId.value) ?? null,
    )
    const chapter = computed(() => chapterAt(moment.value))
    const map = computed(() =>
      selected.value?.record?.place.body === 'moon'
        ? null
        : mapFor(moment.value),
    )
    const previous = computed(() =>
      neighboringAtlasEvent(events.value, selectedId.value, moment.value, -1),
    )
    const next = computed(() =>
      neighboringAtlasEvent(events.value, selectedId.value, moment.value, 1),
    )
    const nearby = computed(() =>
      events.value.filter(
        (event) => Math.abs(event.moment - moment.value) <= span.value / 2,
      ),
    )
    const pinned = computed(() =>
      nearby.value.filter(
        (event) => event.at && mapFor(event.moment)?.id === map.value?.id,
      ),
    )
    const savedEvents = computed(() =>
      catalog.value.filter((event) => saved.value.includes(event.id)),
    )
    const found = computed(() => {
      const words = query.value.trim().toLowerCase()
      if (!words) return catalog.value
      return catalog.value.filter((event) =>
        [
          event.title,
          event.place,
          event.when,
          event.text,
          event.dispute ?? '',
          ...(event.record?.regions ?? []),
          ...(event.record?.categories ?? []),
          chapterAt(event.moment).name,
          layerFor(event.layer)?.name ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(words),
      )
    })

    function initialize() {
      if (ready) return
      ready = true
      saved.value = migrateAtlasBookmarks(
        safeParseArray<string>(safeGetLocalStorage(SAVED_KEY)),
      )
      safeSetLocalStorage(SAVED_KEY, JSON.stringify(saved.value))
      view.value = {
        ...view.value,
        ...safeParseObject<Partial<SavedView>>(
          safeGetLocalStorage(VIEW_KEY),
          {},
        ),
      }
      if (!['auto', 'globe', 'equal-earth'].includes(view.value.projection))
        view.value.projection = 'auto'
      if (
        ![
          'story',
          'pacific',
          'africa',
          'americas',
          'asia',
          'europe',
          'oceania',
          'antarctica',
        ].includes(view.value.focus)
      )
        view.value.focus = 'story'
      view.value.southUp = view.value.southUp === true
      view.value.fakeNews = view.value.fakeNews === true
      view.value.zoom = Number.isFinite(view.value.zoom)
        ? Math.min(4, Math.max(1, view.value.zoom))
        : 1
      jumpStart()
    }

    function select(id: string) {
      const event = catalog.value.find((entry) => entry.id === id)
      if (!event) return
      const shown = events.value.includes(event)
        ? events.value
        : [...events.value, event].sort((a, b) => a.moment - b.moment)
      selectedId.value = id
      moment.value = event.moment
      span.value = spanAround(
        shown.map((entry) => entry.moment),
        shown.indexOf(event),
      )
    }

    function scrub(to: number) {
      stop()
      moment.value = clampMoment(to)
      const close = nearestAtlasEvent(
        events.value,
        moment.value,
        span.value * 0.012,
      )
      selectedId.value = close?.id ?? null
    }

    function zoom(factor: number) {
      span.value = clampSpan(span.value * factor)
    }

    function stepTime(direction: 1 | -1) {
      scrub(moment.value + direction * niceStep(span.value))
    }

    function jumpTo(to: number) {
      const chapter = chapterAt(to)
      span.value = clampSpan((chapter.to - chapter.from) * 0.12)
      scrub(to)
    }

    function jumpEra(id: string) {
      const era = CHAPTERS.find((chapter) => chapter.id === id)
      if (era) jumpTo(era.from)
    }

    function jumpStart() {
      stop()
      const first = events.value[0]
      if (first && first.moment - BIG_BANG < 1e6) select(first.id)
      else selectedId.value = null
      moment.value = BIG_BANG
      span.value = clampSpan((CHAPTERS[0]!.to - BIG_BANG) * 0.1)
    }

    function jumpEnd() {
      stop()
      moment.value = PRESENT
      selectedId.value = null
      span.value = clampSpan(100)
    }

    function setSpeed(value: number) {
      if (![0.5, 1, 2, 4].includes(value)) return
      speed.value = value
      if (playing.value) {
        if (timer) clearTimeout(timer)
        queueNext()
      }
    }

    function step(direction: 1 | -1) {
      const target = direction === 1 ? next.value : previous.value
      if (target) select(target.id)
      return Boolean(target)
    }

    function queueNext() {
      timer = setTimeout(() => {
        if (step(1)) queueNext()
        else jumpEnd()
      }, DWELL_MS / speed.value)
    }

    function play() {
      if (playing.value || !events.value.length) return
      if (!next.value) jumpStart()
      if (!selectedId.value) step(1)
      playing.value = true
      queueNext()
    }

    function stop() {
      if (timer) clearTimeout(timer)
      timer = null
      playing.value = false
    }

    function toggleSaved(id: string) {
      saved.value = saved.value.includes(id)
        ? saved.value.filter((entry) => entry !== id)
        : [...saved.value, id]
      safeSetLocalStorage(SAVED_KEY, JSON.stringify(saved.value))
    }

    function toggleLayer(id: AtlasLayerId) {
      hidden.value = hidden.value.includes(id)
        ? hidden.value.filter((entry) => entry !== id)
        : [...hidden.value, id]
    }

    function toggleFakeNews() {
      if (selected.value?.fake) selectedId.value = null
      setView({ fakeNews: !view.value.fakeNews })
    }

    function setView(change: Partial<SavedView>) {
      view.value = { ...view.value, ...change }
      view.value.zoom = Number.isFinite(view.value.zoom)
        ? Math.min(4, Math.max(1, view.value.zoom))
        : 1
      safeSetLocalStorage(VIEW_KEY, JSON.stringify(view.value))
    }

    function togglePanel(name: AtlasPanel) {
      panel.value = panel.value === name ? null : name
    }

    return {
      hidden,
      saved,
      query,
      panel,
      playing,
      speed,
      selectedId,
      moment,
      span,
      view,
      events,
      selected,
      chapter,
      map,
      previous,
      next,
      nearby,
      pinned,
      savedEvents,
      found,
      initialize,
      select,
      scrub,
      zoom,
      stepTime,
      jumpTo,
      jumpEra,
      jumpStart,
      jumpEnd,
      setSpeed,
      step,
      play,
      stop,
      toggleSaved,
      toggleLayer,
      toggleFakeNews,
      setView,
      togglePanel,
    }
  },
)
