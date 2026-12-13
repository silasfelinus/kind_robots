import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type { DreamWithRelations } from '@/stores/dreamStore'

export const useHolodeckStore = defineStore('holodeck', () => {
  const userStore = useUserStore()
  const locations = ref<DreamWithRelations[]>([])
  const selectedId = ref<number | null>(null)
  const roomName = ref('')
  const search = ref('')
  const loading = ref(false)
  const error = ref('')
  let requestVersion = 0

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
  }

  function clear() {
    requestVersion++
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
      if (first) selectLocation(first.id)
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
    selected,
    selectedId,
    roomName,
    search,
    filtered,
    loading,
    error,
    selectLocation,
    refresh,
    clear,
  }
})
