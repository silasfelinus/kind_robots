// The art queue's time estimate, shared by the queue page and Serendipity's
// portrait so both always show the same numbers.
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { performFetch } from '@/stores/utils'
import type { ArtQueueEstimate } from '@/utils/artQueueEstimate'

const POLL_MS = 30_000
const READING_POLL_MS = 5_000

export const useArtQueueEstimateStore = defineStore(
  'art-queue-estimate',
  () => {
    const estimate = ref<ArtQueueEstimate | null>(null)
    const readAt = ref(new Date())
    const unavailable = ref(false)
    let viewers = 0
    let request = 0
    let timer: ReturnType<typeof setTimeout> | undefined

    function next() {
      clearTimeout(timer)
      if (!viewers) return
      timer = setTimeout(
        () => void (document.hidden ? next() : refresh()),
        estimate.value?.reading ? READING_POLL_MS : POLL_MS,
      )
    }

    async function refresh() {
      if (!viewers) return
      const own = ++request
      const res = await performFetch<ArtQueueEstimate>(
        '/api/art/queue/estimate',
        { method: 'GET', cache: 'no-store' },
        1,
        20_000,
      )
      if (own !== request) return
      unavailable.value = !res.success || !res.data
      estimate.value = res.success && res.data ? res.data : null
      readAt.value = new Date()
      next()
    }

    function visible() {
      if (!document.hidden) void refresh()
    }

    function watchQueue() {
      if (++viewers > 1) return
      document.addEventListener('visibilitychange', visible)
      void refresh()
    }

    function unwatchQueue() {
      if (--viewers > 0) return
      viewers = 0
      request++
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', visible)
      estimate.value = null
      unavailable.value = false
    }

    return {
      estimate,
      readAt,
      unavailable,
      refresh,
      watchQueue,
      unwatchQueue,
    }
  },
)
