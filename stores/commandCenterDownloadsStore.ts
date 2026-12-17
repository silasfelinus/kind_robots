import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import { arrQueueFailure, type ArrQueueSummary } from '@/utils/arrQueueSummary'
import {
  kapowarrFailure,
  type KapowarrSummary,
} from '@/utils/kapowarrQueueSummary'
import { downloadsHealth } from '@/utils/commandCenterDownloads'

export const useCommandCenterDownloadsStore = defineStore(
  'commandCenterDownloads',
  () => {
    const user = useUserStore()
    const sonarr = ref<ArrQueueSummary | null>(null)
    const radarr = ref<ArrQueueSummary | null>(null)
    const kapowarr = ref<KapowarrSummary | null>(null)
    const arrLoading = ref(false)
    const kapowarrLoading = ref(false)
    const page = ref(1)
    const now = ref(Date.now())
    const health = computed(() =>
      downloadsHealth([sonarr.value, radarr.value, kapowarr.value], now.value),
    )
    let epoch = 0
    let timer: ReturnType<typeof setInterval> | null = null

    function clear() {
      epoch++
      if (timer) clearInterval(timer)
      timer = null
      sonarr.value = null
      radarr.value = null
      kapowarr.value = null
      arrLoading.value = false
      kapowarrLoading.value = false
      page.value = 1
    }

    function active() {
      const account = user.userId
      const revision = epoch
      return () =>
        user.isAdmin &&
        account !== null &&
        user.userId === account &&
        revision === epoch
    }

    async function refreshArr() {
      if (!user.isAdmin || arrLoading.value) return
      const current = active()
      arrLoading.value = true
      const fail = (state: 'unauthorized' | 'unavailable') => {
        sonarr.value = arrQueueFailure('sonarr', state)
        radarr.value = arrQueueFailure('radarr', state)
      }
      try {
        const result = await performFetch<{
          sonarr: ArrQueueSummary
          radarr: ArrQueueSummary
        }>(
          '/api/serendipity/arr-queues',
          { method: 'GET', cache: 'no-store', redirect: 'error' },
          1,
          25_000,
        )
        if (!current()) return
        if (!result.success || !result.data) {
          fail(
            result.status === 401 || result.status === 403
              ? 'unauthorized'
              : 'unavailable',
          )
          return
        }
        sonarr.value =
          result.data.sonarr?.service === 'sonarr'
            ? result.data.sonarr
            : arrQueueFailure('sonarr', 'unavailable')
        radarr.value =
          result.data.radarr?.service === 'radarr'
            ? result.data.radarr
            : arrQueueFailure('radarr', 'unavailable')
      } catch {
        if (current()) fail('unavailable')
      } finally {
        if (current()) {
          arrLoading.value = false
          now.value = Date.now()
        }
      }
    }

    async function refreshKapowarr(next = page.value) {
      if (
        !user.isAdmin ||
        kapowarrLoading.value ||
        !Number.isSafeInteger(next) ||
        next < 1 ||
        next > 20
      )
        return
      const current = active()
      page.value = next
      kapowarrLoading.value = true
      try {
        const result = await performFetch<KapowarrSummary>(
          '/api/serendipity/kapowarr?page=' + next,
          { method: 'GET', cache: 'no-store', redirect: 'error' },
          1,
          15_000,
        )
        if (!current()) return
        kapowarr.value =
          result.success && result.data?.page === next
            ? result.data
            : kapowarrFailure(
                result.status === 401 || result.status === 403
                  ? 'unauthorized'
                  : 'unavailable',
                next,
              )
      } catch {
        if (current()) kapowarr.value = kapowarrFailure('unavailable', next)
      } finally {
        if (current()) {
          kapowarrLoading.value = false
          now.value = Date.now()
        }
      }
    }

    function refresh() {
      void refreshArr()
      void refreshKapowarr()
    }

    function start() {
      if (!import.meta.client || !user.isAdmin || timer) return
      refresh()
      timer = setInterval(() => {
        now.value = Date.now()
        if (!document.hidden) refresh()
      }, 30_000)
    }

    watch(() => [user.isAdmin, user.userId], clear, { flush: 'sync' })
    return {
      sonarr,
      radarr,
      kapowarr,
      arrLoading,
      kapowarrLoading,
      page,
      now,
      health,
      start,
      clear,
      refresh,
      refreshKapowarr,
    }
  },
)
