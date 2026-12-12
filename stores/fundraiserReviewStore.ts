// /stores/fundraiserReviewStore.ts
//
// Owns the admin review queue for Rainbow Butterflies community fundraisers
// (components/user/fundraiser-review-panel.vue). Components never call APIs
// directly, per AGENTS.md -- same shape as forumModerationStore.ts.
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { performFetch, handleError } from './utils'
import type { FundraiserReviewDecision } from '@/utils/fundraiserContract'

export type FundraiserReport = {
  id: number
  reason: string
  details: string | null
  createdAt: string
  reporter: string | null
}

export type ReviewFundraiser = {
  id: number
  title: string
  summary: string
  story: string
  cause: string
  causeLabel: string
  causeEmoji: string
  beneficiary: string
  relation: string
  donationUrl: string
  platform: string
  platformLabel: string
  organizer: string | null
  status: string
  reviewNote: string | null
  submittedAt: string
  approvedAt: string | null
  hiddenAt: string | null
  userId: number
  ownerHistory: Record<string, number>
  reports: FundraiserReport[]
}

export const useFundraiserReviewStore = defineStore(
  'fundraiserReviewStore',
  () => {
    const fundraisers = ref<ReviewFundraiser[]>([])
    const view = ref<'queue' | 'live'>('queue')
    const loading = ref(false)
    const error = ref('')

    async function fetchQueue(nextView: 'queue' | 'live' = view.value) {
      view.value = nextView
      loading.value = true
      error.value = ''
      try {
        const res = await performFetch<{ fundraisers: ReviewFundraiser[] }>(
          `/api/admin/fundraisers?view=${nextView}`,
        )
        if (res.success && res.data?.fundraisers) {
          fundraisers.value = res.data.fundraisers
        } else {
          error.value = res.message || 'Failed to load fundraisers.'
        }
      } catch (err) {
        handleError(err, 'fundraiserReviewStore.fetchQueue')
        error.value = 'Failed to load fundraisers.'
      } finally {
        loading.value = false
      }
    }

    async function review(
      id: number,
      decision: FundraiserReviewDecision,
      note: string,
    ) {
      error.value = ''
      try {
        const res = await performFetch(`/api/admin/fundraisers/${id}/review`, {
          method: 'POST',
          body: JSON.stringify({ decision, note }),
        })
        if (res.success) {
          fundraisers.value = fundraisers.value.filter(
            (entry) => entry.id !== id,
          )
        } else {
          error.value = res.message || 'Failed to save the decision.'
        }
        return res
      } catch (err) {
        handleError(err, 'fundraiserReviewStore.review')
        error.value = 'Failed to save the decision.'
        return null
      }
    }

    return { fundraisers, view, loading, error, fetchQueue, review }
  },
)
