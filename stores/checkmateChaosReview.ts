import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { performFetch } from '~/stores/utils'
import type {
  ReviewReceipt,
  ReviewReceipts,
} from '~/utils/checkmateChaos/adminReview'

export const useCheckmateChaosReviewStore = defineStore(
  'checkmateChaosReview',
  () => {
    const user = useUserStore()
    const receipts = ref<ReviewReceipts>({})
    const busy = ref(false)
    const loaded = ref(false)
    const error = ref('')
    let generation = 0
    watch(
      () => [user.authenticatedUserId, user.isAdmin],
      () => {
        generation++
        receipts.value = {}
        busy.value = false
        loaded.value = false
        error.value = ''
      },
      { flush: 'sync' },
    )
    async function load() {
      if (!user.isAdmin || busy.value) return
      const current = generation
      busy.value = true
      error.value = ''
      try {
        const result = await performFetch<ReviewReceipts>(
          '/api/checkmate-chaos/admin-review',
          { cache: 'no-store' },
        )
        if (current !== generation) return
        if (!result.success || !result.data)
          throw Error(result.message || 'Review status unavailable.')
        receipts.value = result.data
        loaded.value = true
      } catch (reason) {
        if (current === generation)
          error.value =
            reason instanceof Error
              ? reason.message
              : 'Review status unavailable.'
      } finally {
        if (current === generation) busy.value = false
      }
    }
    async function submit(cardId: string | null, note: string) {
      if (!user.isAdmin || busy.value || !loaded.value || !note.trim())
        return null
      const current = generation
      busy.value = true
      error.value = ''
      try {
        const result = await performFetch<ReviewReceipt>(
          '/api/checkmate-chaos/admin-review',
          { method: 'POST', body: JSON.stringify({ cardId, note }) },
        )
        if (current !== generation) return null
        if (!result.success || !result.data?.id)
          throw Error(result.message || 'Review not confirmed.')
        receipts.value[cardId ?? 'general'] = result.data
        return result.data
      } catch (reason) {
        if (current === generation)
          error.value =
            reason instanceof Error ? reason.message : 'Review not confirmed.'
        return null
      } finally {
        if (current === generation) busy.value = false
      }
    }
    return { receipts, busy, loaded, error, load, submit }
  },
)
