import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { performFetch } from '~/stores/utils'

export const useCheckmateChaosArtStore = defineStore(
  'checkmate-chaos-preview-art',
  () => {
    const user = useUserStore()
    const sources = ref<Record<string, string>>({})
    const busy = ref(false)
    let generation = 0
    let loadedAt = 0

    watch(
      () => [user.authenticatedUserId, user.isAdmin],
      () => {
        generation++
        sources.value = {}
        loadedAt = 0
        busy.value = false
      },
      { flush: 'sync' },
    )

    async function load(force = false) {
      if (!import.meta.client || !user.isAdmin || busy.value) return
      if (!force && loadedAt && Date.now() - loadedAt < 4 * 60 * 60 * 1000)
        return
      const current = generation
      busy.value = true
      try {
        const response = await performFetch<Record<string, string>>(
          '/api/checkmate-chaos/preview-art',
          { cache: 'no-store' },
        )
        if (current !== generation || !user.isAdmin) return
        if (response.success && response.data) {
          sources.value = response.data
          loadedAt = Date.now()
        }
      } finally {
        if (current === generation) busy.value = false
      }
    }

    function source(path: string) {
      return user.isAdmin ? (sources.value[path] ?? path) : path
    }

    return { sources, busy, load, source }
  },
)
