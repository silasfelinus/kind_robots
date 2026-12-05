// /stores/artSlotStore.ts
//
// Admin art-slot chooser state (pages/admin/art-slots.vue): every render made
// for one place an image is used, which one is in use, verdicts, and the
// same-picture cleanup. The review queue walks only the slots that still need
// a choice, one at a time. Server side: server/utils/artSlots.ts.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { handleError, performFetch } from '@/stores/utils'
import { resolveArtImageSource } from '@/utils/artImageSource'

export type ArtSlotCandidate = {
  id: number
  artImageId: number
  artJobId: number | null
  source: string
  sourceRef: string | null
  seed: number | null
  checkpoint: string | null
  verdict: string
  note: string | null
  isActive: boolean
  isMature: boolean
  thumbnailUrl: string | null
  imageUrl: string | null
}

export type ArtSlot = {
  id: number
  slotKey: string
  projectSlug: string | null
  label: string | null
  selectedArtImageId: number | null
  reviewState?: string
  candidates: ArtSlotCandidate[]
}

export type ArtReviewCounts = {
  remaining: number
  chosen: number
  nothingToChoose: number
}

export type ArtReviewProject = { projectSlug: string; remaining: number }

type ReviewPage = {
  counts: ArtReviewCounts
  projects: ArtReviewProject[]
  slots: ArtSlot[]
  nextAfter: string | null
}

const REVIEW_PAGE_SIZE = 20
const REVIEW_LOOKAHEAD = 5

type SlotPage = {
  slots: ArtSlot[]
  page: number
  pageCount: number
  totalCount: number
}

type DedupeResult = {
  apply: boolean
  removed: number
  slots: Array<{ groups: Array<{ removeArtImageIds: number[] }> }>
}

export const useArtSlotStore = defineStore('artSlotStore', () => {
  const slots = ref<ArtSlot[]>([])
  const page = ref(1)
  const pageCount = ref(1)
  const totalCount = ref(0)
  const projectSlug = ref('')
  const prefix = ref('')
  const multipleOnly = ref(true)
  const isLoading = ref(false)
  const isSaving = ref(false)
  const isDeduping = ref(false)
  const errorMessage = ref('')
  const notice = ref('')
  const dedupePlan = ref<null | { count: number; slots: number }>(null)
  const reviewQueue = ref<ArtSlot[]>([])
  const reviewIndex = ref(0)
  const reviewCounts = ref<ArtReviewCounts>({
    remaining: 0,
    chosen: 0,
    nothingToChoose: 0,
  })
  const reviewProjects = ref<ArtReviewProject[]>([])
  const reviewNextAfter = ref<string | null>(null)
  const reviewStarted = ref(false)
  const isReviewLoading = ref(false)
  const pendingPicks = ref(0)
  const pickedSlotIds = ref<number[]>([])
  let reviewRun = 0

  const reviewSlot = computed(
    () => reviewQueue.value[reviewIndex.value] ?? null,
  )
  const upcomingReviewSlot = computed(
    () => reviewQueue.value[reviewIndex.value + 1] ?? null,
  )
  const reviewFinished = computed(
    () =>
      reviewStarted.value &&
      !isReviewLoading.value &&
      !reviewSlot.value &&
      !reviewNextAfter.value,
  )
  const skippedCount = computed(
    () =>
      reviewQueue.value
        .slice(0, reviewIndex.value)
        .filter((slot) => !pickedSlotIds.value.includes(slot.id)).length,
  )

  function query(): string {
    const params = new URLSearchParams({
      page: String(page.value),
      pageSize: '24',
    })
    if (projectSlug.value) params.set('projectSlug', projectSlug.value)
    if (prefix.value) params.set('prefix', prefix.value)
    if (multipleOnly.value) params.set('multiple', '1')
    return params.toString()
  }

  async function load(): Promise<void> {
    isLoading.value = true
    errorMessage.value = ''
    try {
      const res = await performFetch<SlotPage>(`/api/art/slots?${query()}`)
      if (!res.success || !res.data)
        throw new Error(res.message || 'Could not load the art slots.')
      slots.value = res.data.slots
      page.value = res.data.page
      pageCount.value = res.data.pageCount
      totalCount.value = res.data.totalCount
    } catch (error) {
      errorMessage.value =
        error instanceof Error ? error.message : 'Could not load art slots.'
      handleError(error, 'loading art slots')
    } finally {
      isLoading.value = false
    }
  }

  async function search(): Promise<void> {
    page.value = 1
    dedupePlan.value = null
    notice.value = ''
    await load()
  }

  async function goTo(next: number): Promise<void> {
    page.value = Math.min(Math.max(next, 1), pageCount.value)
    await load()
  }

  function markChosen(slot: ArtSlot, candidate: ArtSlotCandidate): void {
    for (const other of slot.candidates)
      if (other.verdict === 'liked') other.verdict = 'none'
    slot.selectedArtImageId = candidate.artImageId
    candidate.verdict = 'liked'
  }

  async function choose(
    slot: ArtSlot,
    candidate: ArtSlotCandidate,
  ): Promise<boolean> {
    isSaving.value = true
    errorMessage.value = ''
    try {
      const res = await performFetch(`/api/art/slots/${slot.id}/select`, {
        method: 'POST',
        body: JSON.stringify({
          artImageId: candidate.artImageId,
          approve: true,
        }),
      })
      if (!res.success)
        throw new Error(res.message || 'Could not choose that image.')
      markChosen(slot, candidate)
      return true
    } catch (error) {
      errorMessage.value =
        error instanceof Error ? error.message : 'Could not choose that image.'
      handleError(error, 'choosing slot art')
      return false
    } finally {
      isSaving.value = false
    }
  }

  async function fetchReviewPage(after: string | null): Promise<void> {
    const params = new URLSearchParams({ limit: String(REVIEW_PAGE_SIZE) })
    if (projectSlug.value) params.set('projectSlug', projectSlug.value)
    if (prefix.value) params.set('prefix', prefix.value)
    if (after) params.set('after', after)
    const run = reviewRun
    isReviewLoading.value = true
    try {
      const res = await performFetch<ReviewPage>(
        `/api/art/slots/review?${params.toString()}`,
      )
      if (run !== reviewRun) return
      if (!res.success || !res.data)
        throw new Error(res.message || 'Could not load the review queue.')
      const known = reviewQueue.value.map((slot) => slot.id)
      reviewQueue.value = [
        ...reviewQueue.value,
        ...res.data.slots.filter((slot) => !known.includes(slot.id)),
      ]
      reviewCounts.value = res.data.counts
      reviewProjects.value = res.data.projects
      reviewNextAfter.value = res.data.nextAfter
      reviewStarted.value = true
    } catch (error) {
      if (run !== reviewRun) return
      errorMessage.value =
        error instanceof Error ? error.message : 'Could not load the queue.'
      handleError(error, 'loading the art review queue')
    } finally {
      if (run === reviewRun) isReviewLoading.value = false
    }
  }

  async function startReview(): Promise<void> {
    reviewRun += 1
    reviewQueue.value = []
    reviewIndex.value = 0
    reviewNextAfter.value = null
    pickedSlotIds.value = []
    errorMessage.value = ''
    notice.value = ''
    await fetchReviewPage(null)
  }

  async function extendReview(): Promise<void> {
    if (isReviewLoading.value || !reviewNextAfter.value) return
    await fetchReviewPage(reviewNextAfter.value)
  }

  function stepReview(delta: number): void {
    reviewIndex.value = Math.min(
      Math.max(reviewIndex.value + delta, 0),
      reviewQueue.value.length,
    )
    if (reviewQueue.value.length - reviewIndex.value <= REVIEW_LOOKAHEAD)
      void extendReview()
  }

  async function pick(
    slot: ArtSlot,
    candidate: ArtSlotCandidate,
  ): Promise<boolean> {
    errorMessage.value = ''
    if (reviewSlot.value?.id === slot.id) stepReview(1)
    pendingPicks.value += 1
    try {
      const res = await performFetch(`/api/art/slots/${slot.id}/select`, {
        method: 'POST',
        body: JSON.stringify({
          artImageId: candidate.artImageId,
          approve: true,
        }),
      })
      if (!res.success)
        throw new Error(res.message || 'Could not choose that image.')
      markChosen(slot, candidate)
      if (!pickedSlotIds.value.includes(slot.id)) {
        pickedSlotIds.value = [...pickedSlotIds.value, slot.id]
        reviewCounts.value = {
          ...reviewCounts.value,
          remaining: Math.max(0, reviewCounts.value.remaining - 1),
          chosen: reviewCounts.value.chosen + 1,
        }
      }
      return true
    } catch (error) {
      errorMessage.value =
        error instanceof Error ? error.message : 'Could not choose that image.'
      handleError(error, 'choosing slot art in review')
      const position = reviewQueue.value.findIndex(
        (entry) => entry.id === slot.id,
      )
      if (position >= 0) reviewIndex.value = position
      return false
    } finally {
      pendingPicks.value -= 1
    }
  }

  async function setVerdict(
    candidate: ArtSlotCandidate,
    verdict: string,
  ): Promise<boolean> {
    isSaving.value = true
    errorMessage.value = ''
    try {
      const res = await performFetch(
        `/api/art/slots/candidates/${candidate.id}`,
        { method: 'PATCH', body: JSON.stringify({ verdict }) },
      )
      if (!res.success)
        throw new Error(res.message || 'Could not save the verdict.')
      candidate.verdict = verdict
      return true
    } catch (error) {
      errorMessage.value =
        error instanceof Error ? error.message : 'Could not save the verdict.'
      handleError(error, 'saving a candidate verdict')
      return false
    } finally {
      isSaving.value = false
    }
  }

  async function dedupe(apply: boolean): Promise<void> {
    if (!projectSlug.value) return
    isDeduping.value = true
    errorMessage.value = ''
    notice.value = ''
    try {
      const res = await performFetch<DedupeResult>(
        '/api/art/slots/dedupe',
        {
          method: 'POST',
          body: JSON.stringify({ projectSlug: projectSlug.value, apply }),
        },
        1,
        60000,
      )
      if (!res.success || !res.data)
        throw new Error(res.message || 'Could not check for duplicates.')
      if (apply) {
        dedupePlan.value = null
        notice.value = `${res.data.removed} duplicate render(s) moved to the Recycle Bin.`
        await load()
        return
      }
      const count = res.data.slots.reduce(
        (sum, slot) =>
          sum +
          slot.groups.reduce(
            (n, group) => n + group.removeArtImageIds.length,
            0,
          ),
        0,
      )
      dedupePlan.value = { count, slots: res.data.slots.length }
    } catch (error) {
      errorMessage.value =
        error instanceof Error ? error.message : 'Could not check duplicates.'
      handleError(error, 'deduping art slots')
    } finally {
      isDeduping.value = false
    }
  }

  async function registerSpaceCouchAliens(): Promise<void> {
    isSaving.value = true
    errorMessage.value = ''
    notice.value = ''
    try {
      const res = await performFetch<{
        expected: number
        registered: number
        pending: number
      }>('/api/game-of-captains/alien-art/sync', { method: 'POST' })
      if (!res.success || !res.data)
        throw new Error(res.message || 'Could not register the alien renders.')
      projectSlug.value = 'game-of-captains'
      prefix.value = 'game-of-captains/aliens/'
      multipleOnly.value = false
      page.value = 1
      await load()
      notice.value =
        `${res.data.registered} of ${res.data.expected} alien redos available for visual review; ` +
        `${res.data.pending} not yet verified. Nothing was approved or published.`
    } catch (error) {
      errorMessage.value =
        error instanceof Error ? error.message : 'Could not register art.'
      handleError(error, 'registering Space Couch alien redos')
    } finally {
      isSaving.value = false
    }
  }

  async function fullImageSrc(artImageId: number): Promise<string> {
    const res = await performFetch<Parameters<typeof resolveArtImageSource>[0]>(
      `/api/art/image/${artImageId}?includeImageData=true&showMature=true`,
    )
    return res.success && res.data ? resolveArtImageSource(res.data).src : ''
  }

  return {
    slots,
    page,
    pageCount,
    totalCount,
    projectSlug,
    prefix,
    multipleOnly,
    isLoading,
    isSaving,
    isDeduping,
    errorMessage,
    notice,
    dedupePlan,
    reviewSlot,
    upcomingReviewSlot,
    reviewIndex,
    reviewCounts,
    reviewProjects,
    reviewStarted,
    reviewFinished,
    isReviewLoading,
    pendingPicks,
    skippedCount,
    load,
    search,
    goTo,
    choose,
    startReview,
    stepReview,
    pick,
    setVerdict,
    dedupe,
    registerSpaceCouchAliens,
    fullImageSrc,
  }
})
