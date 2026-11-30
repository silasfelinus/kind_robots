import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { performFetch } from '~/stores/utils'
import {
  parseClearedCards,
  setCardCleared,
  type ReviewLevel,
} from '~/utils/slimeCity/adminReview'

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

    const clearedIds = ref<string[]>([])
    const clearedCards = computed(() => new Set(clearedIds.value))
    const storageWarning = ref('')
    let storageKey = ''

    function loadChecklist(userId: number | null) {
      storageKey =
        userId === null ? '' : 'slime-city:review-cleared:v1:' + userId
      clearedIds.value = []
      storageWarning.value = ''
      if (!import.meta.client || !storageKey) return
      try {
        clearedIds.value = parseClearedCards(localStorage.getItem(storageKey))
      } catch {
        storageWarning.value =
          'Device storage unavailable. Checks last only for this visit.'
      }
    }

    function toggleCleared(cardId: string, cleared: boolean) {
      if (!storageKey) return
      clearedIds.value = setCardCleared(clearedIds.value, cardId, cleared)
      if (!import.meta.client) return
      try {
        localStorage.setItem(storageKey, JSON.stringify(clearedIds.value))
        storageWarning.value = ''
      } catch {
        storageWarning.value =
          'Could not save checks to this device. Keep this page open to retain them.'
      }
    }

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
      for (const key of Object.keys(drafts)) Reflect.deleteProperty(drafts, key)
    }

    return {
      drafts,
      draft,
      submit,
      clear,
      clearedCards,
      storageWarning,
      loadChecklist,
      toggleCleared,
    }
  },
)
