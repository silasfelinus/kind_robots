import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type { DreamWithRelations } from '@/stores/dreamStore'
import { renderableArtPath } from '@/utils/artImageSrc'
import { readHolodeckCatalog, type HolodeckCatalogMeta } from '@/utils/holodeck/locationCatalog'
import {
  getProjectPlacement,
  placementLiveUrl,
} from '@/utils/projectPlacements'

const IDENTITY_ART = { threshold: 289466, picker: 289467 } as const
type IdentitySlot = keyof typeof IDENTITY_ART

export const useHolodeckStore = defineStore('holodeck', () => {
  const userStore = useUserStore()
  const locations = ref<DreamWithRelations[]>([])
  const selectedId = ref<number | null>(null)
  const roomName = ref('')
  const search = ref('')
  const loading = ref(false)
  const error = ref('')
  const identityArt = ref<Record<IdentitySlot, string>>({
    threshold: '',
    picker: '',
  })
  const showThreshold = ref(true)
  const projectReceipt = ref<
    'checking' | 'verified' | 'mismatch' | 'unavailable'
  >('unavailable')
  let loadedActor: number | null = null
  const ownedUrls = new Set<string>()
  let requestVersion = 0

  function currentRequest(version: number, actor: number) {
    return (
      version === requestVersion &&
      userStore.isAdmin &&
      userStore.userId === actor
    )
  }

  async function verifyProjectPresentation(version: number, actor: number) {
    projectReceipt.value = 'checking'
    try {
      const result = await performFetch<{
        conductorSlug: string | null
        channelKey: string | null
        tabKey: string | null
        liveUrl: string | null
        isActive: boolean
      }>('/api/projects/holodeck', { cache: 'no-store' })
      if (!currentRequest(version, actor)) return
      if (!result.success || !result.data) {
        projectReceipt.value = 'unavailable'
        return
      }
      const project = result.data
      const expected = getProjectPlacement('holodeck')
      projectReceipt.value =
        expected &&
        project.conductorSlug === 'holodeck' &&
        project.isActive === true &&
        project.channelKey === expected.channelKey &&
        project.tabKey === expected.tabKey &&
        project.liveUrl === placementLiveUrl(expected)
          ? 'verified'
          : 'mismatch'
    } catch {
      if (currentRequest(version, actor)) projectReceipt.value = 'unavailable'
    }
  }

  async function loadIdentityArt(version: number, actor: number) {
    await Promise.all(
      (Object.keys(IDENTITY_ART) as IdentitySlot[]).map(async (slot) => {
        try {
          const id = IDENTITY_ART[slot]
          const result = await performFetch<{
            id: number
            isMature: boolean
            imagePath?: string | null
          }>(`/api/art/image/${id}?includeMature=false`)
          if (
            !currentRequest(version, actor) ||
            !result.success ||
            result.data?.id !== id ||
            result.data.isMature !== false
          ) {
            return
          }
          const path = renderableArtPath(result.data.imagePath)
          if (path.startsWith('/api/art/image/archive/')) {
            identityArt.value[slot] = path
            return
          }
          const token = userStore.token || userStore.user?.token
          if (!token) return
          const response = await fetch(`/api/art/images/${id}/file`, {
            headers: { Authorization: `Bearer ${token}` },
            cache: 'no-store',
            signal: AbortSignal.timeout(15000),
          })
          if (
            !response.ok ||
            !/^image\/(png|jpeg|webp)(;|$)/i.test(
              response.headers.get('content-type') || '',
            )
          ) {
            return
          }
          const blob = await response.blob()
          if (!currentRequest(version, actor) || !blob.size) return
          const url = URL.createObjectURL(blob)
          ownedUrls.add(url)
          identityArt.value[slot] = url
        } catch {
          // Art is optional to catalog access; the stage keeps its fallback.
        }
      }),
    )
  }

  const selected = computed(
    () => locations.value.find((item) => item.id === selectedId.value) ?? null,
  )
  const filtered = computed(() => {
    const query = search.value.trim().toLowerCase()
    return locations.value.filter((item) =>
      [item.title, item.description ?? ''].some((value) =>
        value.toLowerCase().includes(query),
      ),
    )
  })

  function selectLocation(id: number) {
    const location = locations.value.find((item) => item.id === id)
    if (!userStore.isAdmin || !location) return
    selectedId.value = id
    roomName.value = location.title
    showThreshold.value = false
  }

  function returnToThreshold() {
    if (!userStore.isAdmin) return
    showThreshold.value = true
  }

  function clear() {
    requestVersion++
    loadedActor = null
    projectReceipt.value = 'unavailable'
    for (const url of ownedUrls) URL.revokeObjectURL(url)
    ownedUrls.clear()
    identityArt.value = { threshold: '', picker: '' }
    showThreshold.value = true
    locations.value = []
    selectedId.value = null
    roomName.value = ''
    search.value = ''
    error.value = ''
    loading.value = false
  }

  async function refresh() {
    const actor = userStore.userId
    // Refresh is not a new draft. Only preserve a same-identity selection,
    // and only restore it if the fresh authorized catalog still contains it.
    const previous =
      actor !== null && loadedActor === actor && userStore.isAdmin
        ? {
            id: selectedId.value,
            name: roomName.value,
            query: search.value,
            threshold: showThreshold.value,
          }
        : null
    clear()
    if (!userStore.isAdmin || actor === null) return
    const token = userStore.token || userStore.user?.token
    if (!token) {
      error.value = 'Signed-in administrator required.'
      return
    }
    loadedActor = actor
    const version = requestVersion
    loading.value = true
    void loadIdentityArt(version, actor)
    void verifyProjectPresentation(version, actor)
    try {
      const result = await performFetch<DreamWithRelations[], HolodeckCatalogMeta>(
        '/api/dreams?holodeckCatalog=true',
        {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${token}` },
        },
      )
      if (
        version !== requestVersion ||
        !userStore.isAdmin ||
        userStore.userId !== actor
      ) {
        return
      }
      locations.value = readHolodeckCatalog(result, actor)
      const retained = previous
        ? locations.value.find((item) => item.id === previous.id)
        : undefined
      if (retained && previous) {
        selectedId.value = retained.id
        roomName.value = previous.name
        search.value = previous.query
        showThreshold.value = previous.threshold
      } else {
        const first = locations.value[0]
        if (first) {
          selectLocation(first.id)
          showThreshold.value = true
        }
      }
    } catch {
      if (version === requestVersion) {
        error.value = 'Location catalog unavailable.'
      }
    } finally {
      if (version === requestVersion) loading.value = false
    }
  }

  return {
    locations,
    identityArt,
    projectReceipt,
    showThreshold,
    selected,
    selectedId,
    roomName,
    search,
    filtered,
    loading,
    error,
    selectLocation,
    returnToThreshold,
    refresh,
    clear,
  }
})
