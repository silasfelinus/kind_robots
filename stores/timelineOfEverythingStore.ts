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
import {
  CHAPTER_MS,
  holdFor,
  tourEvents,
  TOURS,
  zoomFor,
  type TourId,
} from '~/utils/timelineOfEverything/tour'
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
  type Chapter,
} from '~/utils/timelineOfEverything/time'

const VIEW_KEY = 'timeline-of-everything:view'
const FILTERS_KEY = 'timeline-of-everything:filters'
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
export type AtlasPanel =
  'search' | 'layers' | 'view' | 'saved' | 'tour' | 'report'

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
    const playlist = ref<'saved' | TourId | null>(null)
    const opening = ref<Chapter | null>(null)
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
    const collection = computed(() => playlist.value === 'saved')
    const tour = computed(
      () => TOURS.find(({ id }) => id === playlist.value) ?? null,
    )
    const tourStops = computed(() =>
      tour.value ? tourEvents(ATLAS_EVENTS, tour.value.id) : [],
    )
    const tourStop = computed(
      () =>
        tourStops.value.findLastIndex(
          (event) =>
            event.id === selectedId.value ||
            (!selectedId.value && event.moment <= moment.value),
        ) + 1,
    )
    const cueZoom = computed(() =>
      tour.value && selected.value ? zoomFor(selected.value) : 1,
    )
    const track = computed(() => {
      if (collection.value) return savedEvents.value
      return tour.value ? tourStops.value : events.value
    })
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
      if (!saved.value.length && collection.value) leavePlaylist()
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
      if (playlist.value && !track.value.includes(event)) leavePlaylist()
      opening.value = null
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
      if (first && (playlist.value || first.moment - BIG_BANG < 1e6))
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
      const hold = opening.value
        ? CHAPTER_MS
        : selected.value
          ? holdFor(selected.value)
          : 0
      timer = setTimeout(() => {
        const coming = next.value
        const chapter = coming && chapterAt(coming.moment)
        if (!coming) finish()
        else if (tour.value && !opening.value && chapter !== shownChapter()) {
          opening.value = chapter
          queueNext()
        } else {
          select(coming.id)
          queueNext()
        }
      }, hold / view.value.speed)
    }

    const shownChapter = () =>
      selected.value && chapterAt(selected.value.moment)

    function finish() {
      if (collection.value) return stop()
      jumpEnd()
      playlist.value = null
    }

    function play() {
      if (playing.value || !track.value.length) return
      if (!next.value) jumpStart()
      if (!selectedId.value && !tour.value) step(1)
      playing.value = true
      queueNext()
    }

    function stop() {
      if (timer) clearTimeout(timer)
      timer = null
      playing.value = false
      opening.value = null
    }

    function playCollection() {
      stop()
      if (!savedEvents.value.length) return
      playlist.value = 'saved'
      jumpStart()
      play()
    }

    function playTour(id: TourId) {
      stop()
      playlist.value = id
      selectedId.value = null
      moment.value = BIG_BANG
      play()
    }

    function seekTour(stop: number) {
      const event = tourStops.value[stop - 1]
      if (!event) return
      const running = playing.value
      if (timer) clearTimeout(timer)
      select(event.id)
      if (running) queueNext()
    }

    function leavePlaylist() {
      if (!playlist.value) return
      stop()
      playlist.value = null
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
      tour,
      tourStops,
      tourStop,
      cueZoom,
      opening,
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
      track,
      nearby,
      pinned,
      savedEvents,
      found,
      initialize,
      follow,
      readSaved,
      writeSaved,
      playCollection,
      playTour,
      seekTour,
      leavePlaylist,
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
