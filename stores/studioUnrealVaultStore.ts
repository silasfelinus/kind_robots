import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'

type Candidate = { id: string; title: string; triangles: number }

export const useStudioUnrealVaultStore = defineStore(
  'studioUnrealVault',
  () => {
    const user = useUserStore()
    const items = ref<Candidate[]>([])
    const cursor = ref<string | null>(null)
    const error = ref('')
    const loading = ref(false)
    let pending: AbortController | undefined
    let browsing = false

    function clear() {
      browsing = false
      pending?.abort()
      pending = undefined
      items.value = []
      cursor.value = null
      error.value = ''
      loading.value = false
    }

    watch(
      [() => user.user?.id, () => user.isAdmin],
      () => {
        const reload = browsing
        clear()
        if (reload) void load()
      },
      { flush: 'sync' },
    )

    async function load(append = false) {
      browsing = true
      const token = user.token || user.user?.token
      if (
        !token ||
        !user.user?.id ||
        !user.isAdmin ||
        pending ||
        (append && !cursor.value)
      )
        return
      const controller = new AbortController()
      pending = controller
      loading.value = true
      error.value = ''
      try {
        const suffix = append
          ? `?cursor=${encodeURIComponent(cursor.value!)}`
          : ''
        const response = await fetch(
          `/api/art/meshes/studio-imports/candidates${suffix}`,
          {
            headers: { Authorization: `Bearer ${token}` },
            credentials: 'same-origin',
            cache: 'no-store',
            redirect: 'error',
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(30_000),
            ]),
          },
        )
        if (response.status === 503) throw new Error('storage')
        if (!response.ok) throw new Error('request')
        const { success, data } = await response.json()
        if (!success || !Array.isArray(data?.items)) throw new Error('response')
        if (pending !== controller) return
        items.value = append ? [...items.value, ...data.items] : data.items
        cursor.value = data.nextCursor
      } catch (reason) {
        if (pending !== controller) return
        items.value = []
        cursor.value = null
        error.value =
          reason instanceof Error && reason.message === 'storage'
            ? 'Unreal delivery is unavailable in Studio. The PC Vault may still be available in Holodeck.'
            : 'Could not read prepared models. Refresh Vault to retry.'
      } finally {
        if (pending === controller) {
          pending = undefined
          loading.value = false
        }
      }
    }

    return { items, cursor, error, loading, clear, load }
  },
)
