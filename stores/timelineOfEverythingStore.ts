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
import { withFakeEvents } from '~/utils/timelineOfEverything/fakeNews'
import {
  atlasLinkQuery,
  cleanFilters,
  countFilters,
  filterAtlasEvents,
  noFilters,
  readAtlasLink,
  searchAtlasEvents,
  type AtlasFilters,
} from '~/utils/timelineOfEverything/filters'
import { ATLAS_SAVED_KEY } from '~/utils/timelineOfEverything/savedKey'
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

const VIEW_KEY = 'timeline-of-everything:view'
const FILTERS_KEY = 'timeline-of-everything:filters'
const DWELL_MS = 7000
export const SPEEDS = [0.5, 1, 2, 4]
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
export type AtlasPanel = 'search' | 'layers' | 'view' | 'saved' | 'report'

type SavedView = {
  projection: AtlasProjection | 'auto'
  southUp: boolean
  focus: AtlasFocus
  zoom: number
  fakeNews: boolean
  speed: number
}

export const useTimelineOfEverythingStore = defineStore(
  'timelineOfEverything',
  () => {
    const filters = ref<AtlasFilters>(noFilters())
    const saved = ref<string[]>([])
    const query = ref('')
    const panel = ref<AtlasPanel | null>(null)
    const reportingId = ref<string | null>(null)
    const playing = ref(false)
    const collection = ref(false)
    const selectedId = ref<string | null>(null)
    const moment = ref(0)
    const span = ref(1000)
    const view = ref<SavedView>({
      projection: 'auto',
      southUp: false,
      focus: 'story',
      zoom: 1,
      fakeNews: false,
      speed: 1,
    })
    let timer: ReturnType<typeof setTimeout> | null = null
    let ready = false

    const catalog = computed(() =>
      view.value.fakeNews ? EVENTS_WITH_FAKES : ATLAS_EVENTS,
    )
    const events = computed(() =>
      filterAtlasEvents(catalog.value, filters.value),
    )
    const filterCount = computed(() => countFilters(filters.value))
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
    const savedEvents = computed(() =>
      catalog.value.filter((event) => saved.value.includes(event.id)),
    )
    const track = computed(() =>
      collection.value ? savedEvents.value : events.value,
    )
    const previous = computed(() =>
      neighboringAtlasEvent(track.value, selectedId.value, moment.value, -1),
    )
    const next = computed(() =>
      neighboringAtlasEvent(track.value, selectedId.value, moment.value, 1),
    )
    const nearby = computed(() =>
      track.value.filter(
        (event) => Math.abs(event.moment - moment.value) <= span.value / 2,
      ),
    )
    const pinned = computed(() =>
      nearby.value.filter(
        (event) => event.at && mapFor(event.moment)?.id === map.value?.id,
      ),
    )
    const found = computed(() => searchAtlasEvents(catalog.value, query.value))
    const link = computed(() =>
      atlasLinkQuery({
        event: selected.value?.id,
        at: moment.value,
        filters: filters.value,
      }),
    )

    function readSaved() {
      saved.value = migrateAtlasBookmarks(
        safeParseArray<string>(safeGetLocalStorage(ATLAS_SAVED_KEY)),
      )
    }

    function writeSaved(ids: string[]) {
      saved.value = [...new Set(ids)]
      safeSetLocalStorage(ATLAS_SAVED_KEY, JSON.stringify(saved.value))
      if (!saved.value.length) leaveCollection()
    }

    function initialize(address: Record<string, unknown> = {}) {
      if (ready) return follow(address)
      ready = true
      readSaved()
      writeSaved(saved.value)
      filters.value = cleanFilters(
        safeParseObject<Partial<AtlasFilters>>(
          safeGetLocalStorage(FILTERS_KEY),
          {},
        ),
      )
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
      if (!SPEEDS.includes(view.value.speed)) view.value.speed = 1
      jumpStart()
      follow(address)
    }

    function follow(address: Record<string, unknown>) {
      const to = readAtlasLink(address)
      if (countFilters(to.filters)) filters.value = to.filters
      if (to.event) select(migrateAtlasBookmarks([to.event])[0]!)
      else if (to.at !== undefined) jumpTo(to.at)
    }

    function select(id: string) {
      const event = catalog.value.find((entry) => entry.id === id)
      if (!event) return
      if (!saved.value.includes(id)) leaveCollection()
      const shown = track.value.includes(event)
        ? track.value
        : [...track.value, event].sort((a, b) => a.moment - b.moment)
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
        track.value,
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
      const first = track.value[0]
      if (first && (collection.value || first.moment - BIG_BANG < 1e6))
        return select(first.id)
      selectedId.value = null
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
      if (!SPEEDS.includes(value)) return
      setView({ speed: value })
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
        else if (collection.value) stop()
        else jumpEnd()
      }, DWELL_MS / view.value.speed)
    }

    function play() {
      if (playing.value || !track.value.length) return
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

    function playCollection() {
      stop()
      if (!savedEvents.value.length) return
      collection.value = true
      jumpStart()
      play()
    }

    function leaveCollection() {
      if (!collection.value) return
      stop()
      collection.value = false
    }

    const toggled = <T>(list: T[], item: T) =>
      list.includes(item)
        ? list.filter((entry) => entry !== item)
        : [...list, item]

    function toggleSaved(id: string) {
      writeSaved(toggled(saved.value, id))
    }

    function setFilters(change: Partial<AtlasFilters>) {
      stop()
      filters.value = cleanFilters({ ...filters.value, ...change })
      safeSetLocalStorage(FILTERS_KEY, JSON.stringify(filters.value))
    }

    const toggleLayer = (id: AtlasLayerId) =>
      setFilters({ hidden: toggled(filters.value.hidden, id) })
    const toggleRegion = (region: string) =>
      setFilters({ regions: toggled(filters.value.regions, region) })
    const toggleEra = (era: string) =>
      setFilters({ eras: toggled(filters.value.eras, era) })
    const clearFilters = () => setFilters(noFilters())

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

    function report(id: string | null) {
      stop()
      reportingId.value = id
      panel.value = 'report'
    }

    function togglePanel(name: AtlasPanel) {
      panel.value = panel.value === name ? null : name
    }

    return {
      filters,
      filterCount,
      collection,
      link,
      catalog,
      saved,
      query,
      panel,
      playing,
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
      follow,
      readSaved,
      writeSaved,
      playCollection,
      leaveCollection,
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
      setFilters,
      toggleLayer,
      toggleRegion,
      toggleEra,
      clearFilters,
      toggleFakeNews,
      setView,
      togglePanel,
      reportingId,
      report,
    }
  },
)
