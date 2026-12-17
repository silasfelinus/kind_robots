import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import { plexFailure, type PlexSummary } from '@/utils/plexSummary'
import {
  ART_QUEUE_POLL_MS,
  HABITATS,
  defaultDeviceLayout,
  habitatHealth,
  plexHabitatHealth,
  layoutDevice,
  normalizeDeviceLayouts,
  type ArtQueueSummary,
  type HabitatHealth,
  type HabitatKey,
  type HabitatLayout,
  type DeviceLayouts,
  type LayoutDevice,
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
  const device = ref<LayoutDevice>('desktop')
  const layouts = ref<DeviceLayouts>(normalizeDeviceLayouts(null)!)
  const layout = computed(() => layouts.value[device.value])
  const focusedKey = ref<HabitatKey | null>(null)
  const artQueue = ref<ArtQueueSummary | null>(null)
  const artQueueError = ref('')
  const artQueueLoading = ref(false)
  const plex = ref<PlexSummary | null>(null)
  const plexLoading = ref(false)
  let plexVersion = 0
  const now = ref(Date.now())
  const layoutError = ref('')
  let pollTimer: ReturnType<typeof setInterval> | null = null
  let requestVersion = 0
  let layoutVersion = 0
  const editedDevices = new Set<LayoutDevice>()
  let saveTimer: ReturnType<typeof setTimeout> | null = null
  const pending = new Map<LayoutDevice, HabitatLayout[]>()
  let saveActor: number | null = null
  let saveChain: Promise<void> = Promise.resolve()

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
    if (key === 'plex') return plexHabitatHealth(plex.value, now.value)
    const def = HABITATS.find((habitat) => habitat.key === key)!
    return habitatHealth(def, artQueue.value, artQueueError.value, now.value)
  }

  async function loadLayout() {
    if (!userStore.isAdmin) return
    const version = ++layoutVersion
    const actor = userStore.userId
    await saveChain.catch(() => {})
    if (version !== layoutVersion || userStore.userId !== actor) return
    const res = await performFetch<{ layout: unknown; layouts?: unknown }>(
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
    const raw = res.data?.layouts
    if (raw === null) {
      layoutError.value = 'Saved layout cannot be read safely.'
      return
    }
    const saved = normalizeDeviceLayouts(
      raw && typeof raw === 'object'
        ? { version: 1, ...raw }
        : res.data?.layout,
    )
    if (!saved) {
      layoutError.value = 'Saved layout cannot be read safely.'
      return
    }
    for (const key of ['phone', 'tablet', 'desktop'] as const) {
      if (!editedDevices.has(key)) layouts.value[key] = saved[key]
    }
  }

  function saveLayout() {
    const actor = saveActor
    const changes = [...pending.entries()]
    pending.clear()
    saveActor = null
    if (!userStore.isAdmin || actor === null || userStore.userId !== actor)
      return
    saveChain = saveChain
      .catch(() => {})
      .then(async () => {
        let failure = ''
        for (const [key, value] of changes) {
          if (!userStore.isAdmin || userStore.userId !== actor) return
          const res = await performFetch(
            '/api/users/me/command-center-layout',
            {
              method: 'PATCH',
              body: JSON.stringify({ device: key, layout: value }),
            },
            1,
            15_000,
          )
          if (userStore.userId !== actor) return
          if (!res.success) failure = res.message || 'Layout not saved.'
        }
        if (userStore.userId === actor && userStore.isAdmin)
          layoutError.value = failure
      })
  }

  function cancelSave() {
    if (saveTimer) clearTimeout(saveTimer)
    saveTimer = null
  }

  function edited() {
    editedDevices.add(device.value)
    saveActor = userStore.userId
    pending.set(
      device.value,
      layout.value.map((item) => ({ ...item })),
    )
    cancelSave()
    if (!import.meta.client) return
    saveTimer = setTimeout(() => {
      saveTimer = null
      saveLayout()
    }, LAYOUT_SAVE_DELAY_MS)
  }

  function flushSave() {
    if (!saveTimer) return
    cancelSave()
    saveLayout()
  }

  function updateDevice(width: number) {
    const next = layoutDevice(width)
    if (device.value === next) return
    device.value = next
    if (focusedKey.value && entry(focusedKey.value).hidden) {
      focusedKey.value = null
    }
  }

  function moveHabitat(key: HabitatKey, direction: -1 | 1) {
    const index = layout.value.findIndex((item) => item.key === key)
    const next = index + direction
    if (index < 0 || next < 0 || next >= layout.value.length) return
    const [item] = layout.value.splice(index, 1)
    if (!item) return
    layout.value.splice(next, 0, item)
    edited()
  }

  function focus(key: HabitatKey) {
    const item = entry(key)
    focusedKey.value = key
    if (item.hidden) {
      item.hidden = false
      edited()
    }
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
    layouts.value[device.value] = defaultDeviceLayout(device.value)
    focusedKey.value = null
    edited()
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

  async function refreshPlex() {
    if (!userStore.isAdmin || plexLoading.value) return
    const version = ++plexVersion
    const actor = userStore.userId
    const current = () =>
      version === plexVersion && userStore.isAdmin && userStore.userId === actor
    plexLoading.value = true
    try {
      const res = await performFetch<PlexSummary>(
        '/api/serendipity/plex',
        { method: 'GET', cache: 'no-store', redirect: 'error' },
        1,
        10_000,
      )
      if (!current()) return
      if (res.success && res.data) plex.value = res.data
      else
        plex.value = plexFailure(
          res.status === 401 || res.status === 403
            ? 'unauthorized'
            : 'unavailable',
          null,
        )
    } catch {
      if (current()) plex.value = plexFailure('unavailable', null)
    } finally {
      if (current()) {
        plexLoading.value = false
        now.value = Date.now()
      }
    }
  }

  function refreshHabitats() {
    void refreshArtQueue()
    void refreshPlex()
  }

  function startPolling() {
    if (!import.meta.client || pollTimer) return
    void loadLayout()
    refreshHabitats()
    pollTimer = setInterval(() => {
      now.value = Date.now()
      if (document.hidden) return
      refreshHabitats()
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
    plexVersion++
    plex.value = null
    plexLoading.value = false
    layoutVersion++
    editedDevices.clear()
    pending.clear()
    layouts.value = normalizeDeviceLayouts(null)!
    layoutError.value = ''
    artQueue.value = null
    artQueueError.value = ''
    artQueueLoading.value = false
    focusedKey.value = null
  }

  return {
    layout,
    device,
    updateDevice,
    moveHabitat,
    habitats,
    visible,
    hidden,
    focused,
    focusedKey,
    artQueue,
    artQueueError,
    artQueueLoading,
    plex,
    plexLoading,
    refreshPlex,
    refreshHabitats,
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
