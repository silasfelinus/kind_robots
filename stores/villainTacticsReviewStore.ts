import { defineStore } from 'pinia'
import { computed, reactive, ref } from 'vue'
import { performFetch } from '~/stores/utils'
import {
  parseReviewedIds,
  type VtReviewLevel,
  type VtReviewSubject,
} from '~/utils/villainTactics/review'

interface ReviewDraft {
  note: string
  submitting: boolean
  error: string
  receipt: number | null
}

export const useVillainTacticsReviewStore = defineStore(
  'villainTacticsReview',
  () => {
    const drafts = reactive<Record<string, ReviewDraft>>({})
    const reviewedIds = ref<string[]>([])
    const reviewed = computed(() => new Set(reviewedIds.value))
    const storageWarning = ref('')
    let storageKey = ''

    function loadChecklist(userId: number | null) {
      storageKey =
        userId === null ? '' : 'villain-tactics:bible-reviewed:v1:' + userId
      reviewedIds.value = []
      storageWarning.value = ''
      if (!import.meta.client || !storageKey) return
      try {
        reviewedIds.value = parseReviewedIds(localStorage.getItem(storageKey))
      } catch {
        storageWarning.value =
          'Device storage unavailable. Checks last only for this visit.'
      }
    }

    function toggleReviewed(id: string, done: boolean) {
      if (!storageKey) return
      const next = new Set(reviewedIds.value)
      if (done) next.add(id)
      else next.delete(id)
      reviewedIds.value = [...next]
      if (!import.meta.client) return
      try {
        localStorage.setItem(storageKey, JSON.stringify(reviewedIds.value))
        storageWarning.value = ''
      } catch {
        storageWarning.value =
          'Could not save checks to this device. Keep this page open to retain them.'
      }
    }

    function key(
      subject: VtReviewSubject,
      id: string | null,
      level: VtReviewLevel,
    ) {
      return subject + ':' + (id ?? 'general') + ':' + level
    }

    function draft(
      subject: VtReviewSubject,
      id: string | null,
      level: VtReviewLevel,
    ): ReviewDraft {
      const entry = key(subject, id, level)
      drafts[entry] ??= {
        note: '',
        submitting: false,
        error: '',
        receipt: null,
      }
      return drafts[entry]!
    }

    async function submit(
      subject: VtReviewSubject,
      id: string | null,
      level: VtReviewLevel,
    ) {
      const entry = draft(subject, id, level)
      if (entry.submitting || !entry.note.trim()) return
      entry.submitting = true
      entry.error = ''
      entry.receipt = null
      try {
        const result = await performFetch<{ id: number }>(
          '/api/villain-tactics/admin-review',
          {
            method: 'POST',
            body: JSON.stringify({
              subject,
              id,
              level,
              note: entry.note.trim(),
            }),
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

    return {
      drafts,
      draft,
      submit,
      reviewed,
      storageWarning,
      loadChecklist,
      toggleReviewed,
    }
  },
)
