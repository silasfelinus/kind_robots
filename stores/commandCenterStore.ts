import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import {
  ART_QUEUE_POLL_MS,
  HABITATS,
  defaultLayout,
  habitatHealth,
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

export const useCommandCenterStore = defineStore('commandCenter', () => {
  const userStore = useUserStore()
  const layout = ref<HabitatLayout[]>(defaultLayout())
  const focusedKey = ref<HabitatKey | null>(null)
  const artQueue = ref<ArtQueueSummary | null>(null)
  const artQueueError = ref('')
  const artQueueLoading = ref(false)
  const now = ref(Date.now())
  let pollTimer: ReturnType<typeof setInterval> | null = null
  let requestVersion = 0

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

  function focus(key: HabitatKey) {
    const item = entry(key)
    item.hidden = false
    item.minimized = false
    focusedKey.value = key
  }

  function unfocus() {
    focusedKey.value = null
  }

  function toggleSize(key: HabitatKey) {
    const item = entry(key)
    item.minimized = false
    item.size = item.size === 'expanded' ? 'compact' : 'expanded'
  }

  function toggleMinimized(key: HabitatKey) {
    const item = entry(key)
    item.minimized = !item.minimized
  }

  function hide(key: HabitatKey) {
    entry(key).hidden = true
    if (focusedKey.value === key) focusedKey.value = null
  }

  function restore(key: HabitatKey) {
    const item = entry(key)
    item.hidden = false
    item.minimized = false
  }

  function resetLayout() {
    layout.value = defaultLayout()
    focusedKey.value = null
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
    requestVersion++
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
    now,
    health,
    focus,
    unfocus,
    toggleSize,
    toggleMinimized,
    hide,
    restore,
    resetLayout,
    refreshArtQueue,
    startPolling,
    stopPolling,
    clear,
  }
})
