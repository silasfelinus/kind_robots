import { defineStore } from 'pinia'
import { reactive } from 'vue'
import { performFetch } from '~/stores/utils'
import type { ReviewLevel } from '~/utils/slimeCity/adminReview'

interface ReviewDraft {
  note: string
  submitting: boolean
  error: string
  receipt: number | null
}

export const useSlimeCityAdminReviewStore = defineStore(
  'slimeCityAdminReview',
  () => {
    const drafts = reactive<Record<string, ReviewDraft>>({})

    function draft(cardId: string | null, level: ReviewLevel): ReviewDraft {
      const key = cardId === null ? 'general' : cardId + ':' + level
      drafts[key] ??= {
        note: '',
        submitting: false,
        error: '',
        receipt: null,
      }
      return drafts[key]!
    }

    async function submit(cardId: string | null, level: ReviewLevel) {
      const entry = draft(cardId, level)
      if (entry.submitting || !entry.note.trim()) return
      entry.submitting = true
      entry.error = ''
      entry.receipt = null
      try {
        const result = await performFetch<{ id: number }>(
          '/api/slime-city/admin-review',
          {
            method: 'POST',
            body: JSON.stringify({ cardId, level, note: entry.note.trim() }),
          },
        )
        if (!result.success || !result.data?.id) {
          entry.error = result.message || 'Could not send review.'
          return
        }
        entry.receipt = result.data.id
        entry.note = ''
      } finally {
        entry.submitting = false
      }
    }

    function clear() {
      for (const key of Object.keys(drafts)) delete drafts[key]
    }

    return { drafts, draft, submit, clear }
  },
)
