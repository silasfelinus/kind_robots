import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import {
  ART_QUEUE_POLL_MS,
  HABITATS,
  defaultLayout,
  habitatHealth,
  normalizeLayout,
  type ArtQueueSummary,
  type HabitatHealth,
  type HabitatKey,
  type HabitatLayout,
} from '@/utils/commandCenterHabitats'

export type {
  ArtQueueActiveJob,
  ArtQueueFailure,
  ArtQueueSummary,
  HabitatDef,
  HabitatHealth,
  HabitatKey,
  HabitatLayout,
  HabitatSize,
} from '@/utils/commandCenterHabitats'

const LAYOUT_SAVE_DELAY_MS = 800

export const useCommandCenterStore = defineStore('commandCenter', () => {
  const userStore = useUserStore()
  const layout = ref<HabitatLayout[]>(defaultLayout())
  const focusedKey = ref<HabitatKey | null>(null)
  const artQueue = ref<ArtQueueSummary | null>(null)
  const artQueueError = ref('')
  const artQueueLoading = ref(false)
  const now = ref(Date.now())
  const layoutError = ref('')
  let pollTimer: ReturnType<typeof setInterval> | null = null
  let requestVersion = 0
  let layoutVersion = 0
  let layoutEdited = false
  let saveTimer: ReturnType<typeof setTimeout> | null = null
  let saveActor: number | null = null

  const habitats = computed(() =>
    layout.value.map((entry) => ({
      ...entry,
      def: HABITATS.find((habitat) => habitat.key === entry.key)!,
    })),
  )
  const visible = computed(() => habitats.value.filter((h) => !h.hidden))
  const hidden = computed(() => habitats.value.filter((h) => h.hidden))
  const focused = computed(
    () => visible.value.find((h) => h.key === focusedKey.value) ?? null,
  )

  function entry(key: HabitatKey) {
    return layout.value.find((item) => item.key === key)!
  }

  function health(key: HabitatKey): HabitatHealth {
    const def = HABITATS.find((habitat) => habitat.key === key)!
    return habitatHealth(def, artQueue.value, artQueueError.value, now.value)
  }

  async function loadLayout() {
    if (!userStore.isAdmin) return
    const version = ++layoutVersion
    const actor = userStore.userId
    const res = await performFetch<{ layout: unknown }>(
      '/api/users/me/command-center-layout',
      { method: 'GET' },
      1,
      15_000,
    )
    if (version !== layoutVersion || userStore.userId !== actor) return
    if (!res.success) {
      layoutError.value = res.message || 'Saved layout unavailable.'
      return
    }
    layoutError.value = ''
    if (layoutEdited) return
    const saved = normalizeLayout(res.data?.layout)
    if (saved) layout.value = saved
  }

  async function saveLayout(reset = false) {
    const actor = saveActor
    saveActor = null
    if (!userStore.isAdmin || actor === null || userStore.userId !== actor)
      return
    const res = await performFetch(
      '/api/users/me/command-center-layout',
      {
        method: 'PATCH',
        body: JSON.stringify({ layout: reset ? null : layout.value }),
      },
      1,
      15_000,
    )
    if (userStore.userId !== actor) return
    layoutError.value = res.success ? '' : res.message || 'Layout not saved.'
  }

  function cancelSave() {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = null
  }

  function edited(reset = false) {
    layoutEdited = true
    layoutVersion++
    saveActor = userStore.userId
    cancelSave()
    if (!import.meta.client) return
    if (reset) {
      void saveLayout(true)
      return
    }
    saveTimer = setTimeout(() => {
      saveTimer = null
      void saveLayout()
    }, LAYOUT_SAVE_DELAY_MS)
  }

  function flushSave() {
    if (!saveTimer) return
    cancelSave()
    void saveLayout()
  }

  function focus(key: HabitatKey) {
    const item = entry(key)
    const changed = item.hidden || item.minimized
    item.hidden = false
    item.minimized = false
    focusedKey.value = key
    if (changed) edited()
  }

  function unfocus() {
    focusedKey.value = null
  }

  function toggleSize(key: HabitatKey) {
    const item = entry(key)
    item.minimized = false
    item.size = item.size === 'expanded' ? 'compact' : 'expanded'
    edited()
  }

  function toggleMinimized(key: HabitatKey) {
    const item = entry(key)
    item.minimized = !item.minimized
    edited()
  }

  function hide(key: HabitatKey) {
    entry(key).hidden = true
    if (focusedKey.value === key) focusedKey.value = null
    edited()
  }

  function restore(key: HabitatKey) {
    const item = entry(key)
    item.hidden = false
    item.minimized = false
    edited()
  }

  function resetLayout() {
    layout.value = defaultLayout()
    focusedKey.value = null
    edited(true)
  }

  async function refreshArtQueue() {
    if (!userStore.isAdmin) return
    const version = ++requestVersion
    const actor = userStore.userId
    artQueueLoading.value = true
    try {
      const res = await performFetch<ArtQueueSummary>(
        '/api/art/queue/command-summary?window=24',
        { method: 'GET' },
        1,
        20_000,
      )
      if (version !== requestVersion || userStore.userId !== actor) return
      if (res.success && res.data) {
        artQueue.value = res.data
        artQueueError.value = ''
      } else {
        artQueueError.value = res.message || 'ArtQueue summary unavailable.'
      }
    } finally {
      if (version === requestVersion) artQueueLoading.value = false
      now.value = Date.now()
    }
  }

  function startPolling() {
    if (!import.meta.client || pollTimer) return
    void loadLayout()
    void refreshArtQueue()
    pollTimer = setInterval(() => {
      now.value = Date.now()
      if (document.hidden) return
      void refreshArtQueue()
    }, ART_QUEUE_POLL_MS)
  }

  function stopPolling() {
    if (pollTimer) clearInterval(pollTimer)
    pollTimer = null
  }

  function clear() {
    stopPolling()
    flushSave()
    requestVersion++
    layoutVersion++
    layoutEdited = false
    layout.value = defaultLayout()
    layoutError.value = ''
    artQueue.value = null
    artQueueError.value = ''
    artQueueLoading.value = false
    focusedKey.value = null
  }

  return {
    layout,
    habitats,
    visible,
    hidden,
    focused,
    focusedKey,
    artQueue,
    artQueueError,
    artQueueLoading,
    layoutError,
    now,
    health,
    focus,
    unfocus,
    toggleSize,
    toggleMinimized,
    hide,
    restore,
    resetLayout,
    loadLayout,
    refreshArtQueue,
    startPolling,
    stopPolling,
    clear,
  }
})
