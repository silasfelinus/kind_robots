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
  ATLAS_LAYERS,
  type AtlasLayerId,
} from '~/utils/timelineOfEverything/events'
import { mapFor } from '~/utils/timelineOfEverything/maps'
import type { AtlasProjection } from '~/utils/timelineOfEverything/projection'
import {
  chapterAt,
  clampMoment,
  clampSpan,
  spanAround,
} from '~/utils/timelineOfEverything/time'

const SAVED_KEY = 'timeline-of-everything:saved'
const VIEW_KEY = 'timeline-of-everything:view'
const DWELL_MS = 7000

export type AtlasFocus = 'story' | 'pacific' | 'africa' | 'americas' | 'asia'
export type AtlasPanel = 'search' | 'layers' | 'view' | 'saved'

type SavedView = {
  projection: AtlasProjection | 'auto'
  southUp: boolean
  focus: AtlasFocus
}

export const useTimelineOfEverythingStore = defineStore(
  'timelineOfEverything',
  () => {
    const hidden = ref<AtlasLayerId[]>([])
    const saved = ref<string[]>([])
    const query = ref('')
    const panel = ref<AtlasPanel | null>(null)
    const playing = ref(false)
    const selectedId = ref<string | null>(null)
    const moment = ref(0)
    const span = ref(1000)
    const view = ref<SavedView>({
      projection: 'auto',
      southUp: false,
      focus: 'story',
    })
    let timer: ReturnType<typeof setTimeout> | null = null
    let ready = false

    const events = computed(() =>
      ATLAS_EVENTS.filter((event) => !hidden.value.includes(event.layer)),
    )
    const selected = computed(
      () => ATLAS_EVENTS.find((event) => event.id === selectedId.value) ?? null,
    )
    const chapter = computed(() => chapterAt(moment.value))
    const map = computed(() => mapFor(moment.value))
    const previous = computed(() => {
      const at = selected.value?.moment ?? moment.value
      return events.value.filter((event) => event.moment < at).at(-1) ?? null
    })
    const next = computed(() => {
      const at = selected.value?.moment ?? moment.value
      return events.value.find((event) => event.moment > at) ?? null
    })
    const nearby = computed(() =>
      events.value.filter(
        (event) => Math.abs(event.moment - moment.value) <= span.value / 2,
      ),
    )
    const pinned = computed(() =>
      nearby.value.filter(
        (event) => mapFor(event.moment)?.id === map.value?.id,
      ),
    )
    const savedEvents = computed(() =>
      ATLAS_EVENTS.filter((event) => saved.value.includes(event.id)),
    )
    const found = computed(() => {
      const words = query.value.trim().toLowerCase()
      if (!words) return ATLAS_EVENTS
      return ATLAS_EVENTS.filter((event) =>
        [
          event.title,
          event.place,
          event.when,
          event.text,
          chapterAt(event.moment).name,
          ATLAS_LAYERS.find((layer) => layer.id === event.layer)?.name ?? '',
        ]
          .join(' ')
          .toLowerCase()
          .includes(words),
      )
    })

    function initialize() {
      if (ready) return
      ready = true
      saved.value = safeParseArray<string>(safeGetLocalStorage(SAVED_KEY))
      view.value = {
        ...view.value,
        ...safeParseObject<Partial<SavedView>>(
          safeGetLocalStorage(VIEW_KEY),
          {},
        ),
      }
      select('great-dying')
    }

    function select(id: string) {
      const event = ATLAS_EVENTS.find((entry) => entry.id === id)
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
      const close = events.value.find(
        (event) => Math.abs(event.moment - moment.value) < span.value * 0.012,
      )
      selectedId.value = close?.id ?? null
    }

    function zoom(factor: number) {
      span.value = clampSpan(span.value * factor)
    }

    function step(direction: 1 | -1) {
      const target = direction === 1 ? next.value : previous.value
      if (target) select(target.id)
      return Boolean(target)
    }

    function queueNext() {
      timer = setTimeout(() => {
        if (step(1)) queueNext()
        else stop()
      }, DWELL_MS)
    }

    function play() {
      if (!next.value && ATLAS_EVENTS[0]) select(ATLAS_EVENTS[0].id)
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

    function setView(change: Partial<SavedView>) {
      view.value = { ...view.value, ...change }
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
      step,
      play,
      stop,
      toggleSaved,
      toggleLayer,
      setView,
      togglePanel,
    }
  },
)
