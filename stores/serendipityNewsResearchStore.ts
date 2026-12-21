import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  parseNewsResearchQuery,
  type NewsResearchResponse,
} from '@/utils/serendipityNewsResearch'

export const useSerendipityNewsResearchStore = defineStore(
  'serendipityNewsResearch',
  () => {
    const user = useUserStore()
    const allowed = computed(
      () => user.isLoggedIn && (user.isAdmin || user.isFamily),
    )
    const result = ref<NewsResearchResponse | null>(null)
    const error = ref('')
    const pending = ref(false)
    let generation = 0

    function reset() {
      generation++
      result.value = null
      error.value = ''
      pending.value = false
    }

    async function search(query: string) {
      const accountId = user.user?.id
      if (!allowed.value || !accountId || pending.value) return
      reset()
      if (!parseNewsResearchQuery(query)) {
        error.value = 'Use 1–10 words in a search phrase.'
        return
      }
      const turn = generation
      const current = () =>
        turn === generation && user.user?.id === accountId && allowed.value
      pending.value = true
      try {
        const response = await performFetch<NewsResearchResponse>(
          '/api/serendipity/news-research',
          {
            method: 'POST',
            body: JSON.stringify({ query }),
            cache: 'no-store',
            redirect: 'error',
          },
          1,
          4_000,
        )
        if (!current()) return
        if (response.success && response.data) result.value = response.data
        else error.value = 'Can’t search cached news right now.'
      } catch {
        if (current()) error.value = 'Can’t search cached news right now.'
      } finally {
        if (current()) pending.value = false
      }
    }

    watch(() => [user.user?.id, allowed.value], reset, { flush: 'sync' })
    return { result, error, pending, search, reset }
  },
)
