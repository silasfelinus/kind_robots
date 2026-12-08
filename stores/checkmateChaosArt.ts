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
    const matchSources = ref<Record<string, string>>({})
    const activeMatch = ref('')
    let matchGeneration = 0
    let matchLoadedAt = 0
    let matchAttemptedAt = 0
    let matchBusy = false

    function clearMatch() {
      matchGeneration++
      activeMatch.value = ''
      matchSources.value = {}
      matchLoadedAt = 0
      matchAttemptedAt = 0
      matchBusy = false
    }

    watch(
      () => [user.authenticatedUserId, user.isAdmin],
      () => {
        generation++
        sources.value = {}
        loadedAt = 0
        busy.value = false
        clearMatch()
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

    async function loadMatch(id: string) {
      if (activeMatch.value !== id) {
        clearMatch()
        activeMatch.value = id
      }
      if (
        !import.meta.client ||
        !id ||
        !user.authenticatedUserId ||
        user.authenticatedUserId === 10 ||
        matchBusy ||
        (matchLoadedAt && Date.now() - matchLoadedAt < 4 * 60 * 60 * 1000) ||
        Date.now() - matchAttemptedAt < 30_000
      )
        return
      const current = matchGeneration
      matchAttemptedAt = Date.now()
      matchBusy = true
      try {
        const response = await performFetch<Record<string, string>>(
          '/api/checkmate-chaos/match-art?id=' + encodeURIComponent(id),
          { cache: 'no-store' },
        )
        if (current !== matchGeneration) return
        if (response.success && response.data) {
          matchSources.value = response.data
          matchLoadedAt = Date.now()
        }
      } finally {
        if (current === matchGeneration) matchBusy = false
      }
    }

    function matchSource(path: string, id: string) {
      return id && activeMatch.value === id
        ? (matchSources.value[path] ?? source(path))
        : source(path)
    }

    return { sources, busy, load, source, loadMatch, matchSource, clearMatch }
  },
)
