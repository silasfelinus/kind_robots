import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type { DreamWithRelations } from '@/stores/dreamStore'
import { renderableArtPath } from '@/utils/artImageSrc'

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
  const ownedUrls = new Set<string>()
  let requestVersion = 0

  function currentRequest(version: number, actor: number) {
    return (
      version === requestVersion &&
      userStore.isAdmin &&
      userStore.userId === actor
    )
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
    clear()
    if (!userStore.isAdmin || actor === null) return
    const version = requestVersion
    loading.value = true
    void loadIdentityArt(version, actor)
    try {
      const result = await performFetch<DreamWithRelations[]>(
        '/api/dreams?dreamType=LOCATION&includeMature=false',
      )
      if (
        version !== requestVersion ||
        !userStore.isAdmin ||
        userStore.userId !== actor
      ) {
        return
      }
      if (!result.success || !Array.isArray(result.data)) {
        error.value = result.message || 'Location catalog unavailable.'
        return
      }
      locations.value = result.data.filter(
        (item) =>
          item.dreamType === 'LOCATION' && item.isActive && !item.isMature,
      )
      const first = locations.value[0]
      if (first) {
        selectLocation(first.id)
        showThreshold.value = true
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
