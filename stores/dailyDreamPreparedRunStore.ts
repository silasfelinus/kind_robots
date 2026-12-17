import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import type { DailyDreamRecipeChain } from '@/utils/dailyDreamRecipeChain'
import {
  mergeDailyDreamPreparedRuns,
  summarizeDailyDreamPreparedRun,
  type DailyDreamPreparedRunPage,
  type DailyDreamPreparedRunSummary,
} from '@/utils/dailyDreamPreparedRuns'

export const useDailyDreamPreparedRunStore = defineStore(
  'dailyDreamPreparedRunStore',
  () => {
    const user = useUserStore()
    const rows = ref<DailyDreamPreparedRunSummary[]>([])
    const nextBefore = ref<number | null>(null)
    const available = ref(false)
    const loading = ref(false)
    const preparing = ref(false)
    const cancelling = ref(false)
    const busy = computed(
      () => loading.value || preparing.value || cancelling.value,
    )
    const error = ref('')
    const prepared = ref<number | null>(null)
    let retryKey: string | null = null
    let ownerEpoch = 0
    let active = false
    let planEpoch = 0
    const allowed = computed(
      () => user.isLoggedIn && (user.isFamily || user.isAdmin),
    )
    const accountKey = computed(() =>
      [
        user.userId,
        user.isLoggedIn,
        user.showMature,
        user.isFamily,
        user.isAdmin,
      ].join(':'),
    )
    function resetPlan() {
      planEpoch++
      retryKey = null
      prepared.value = null
    }
    function resetOwner() {
      ownerEpoch++
      rows.value = []
      available.value = false
      nextBefore.value = null
      error.value = ''
      loading.value = false
      preparing.value = false
      cancelling.value = false
      resetPlan()
    }
    function message(cause: unknown) {
      return cause instanceof Error
        ? cause.message
        : 'Recipe run request failed.'
    }
    async function loadRuns(reset: boolean) {
      if (
        !active ||
        !allowed.value ||
        busy.value ||
        (!reset && nextBefore.value === null)
      )
        return
      const epoch = ownerEpoch
      loading.value = true
      error.value = ''
      try {
        const before = reset ? '' : '?before=' + nextBefore.value
        const result = await performFetch<DailyDreamPreparedRunPage>(
          '/api/daily-dream-studio/recipe-runs' + before,
          { cache: 'no-store' },
        )
        if (epoch !== ownerEpoch) return
        if (!result.success || !Array.isArray(result.data?.items))
          throw new Error(result.message || 'Saved runs unavailable.')
        rows.value = mergeDailyDreamPreparedRuns(
          reset ? [] : rows.value,
          result.data.items,
        )
        nextBefore.value = result.data.nextBefore
        available.value = true
      } catch (cause) {
        if (epoch === ownerEpoch) {
          error.value = message(cause)
          if (reset) available.value = false
        }
      } finally {
        if (epoch === ownerEpoch) loading.value = false
      }
    }
    async function prepare(input: {
      recipe: DailyDreamRecipeChain | null
      isPublic: boolean
      isMature: boolean
    }) {
      if (
        !active ||
        !allowed.value ||
        !available.value ||
        !input.recipe ||
        busy.value
      )
        return
      const epoch = ownerEpoch
      const currentPlan = planEpoch
      retryKey ??= crypto.randomUUID()
      const requestKey = retryKey
      const recipe = input.recipe
      const isPublic = input.isPublic
      const isMature = input.isMature
      preparing.value = true
      error.value = ''
      try {
        const result = await performFetch<unknown>(
          '/api/daily-dream-studio/recipe-runs',
          {
            method: 'POST',
            cache: 'no-store',
            body: JSON.stringify({ requestKey, recipe, isPublic, isMature }),
          },
          1,
          30000,
        )
        if (epoch !== ownerEpoch) return
        if (!result.success)
          throw new Error(result.message || 'Preparation failed.')
        const receipt = summarizeDailyDreamPreparedRun(result.data)
        rows.value = mergeDailyDreamPreparedRuns(rows.value, [receipt])
        if (currentPlan === planEpoch) {
          prepared.value = receipt.id
          retryKey = null
        }
      } catch (cause) {
        // An ambiguous transport failure leaves the same request key available
        // for retry; a changed plan starts a new key instead of changing intent.
        if (epoch === ownerEpoch) error.value = message(cause)
      } finally {
        if (epoch === ownerEpoch) preparing.value = false
      }
    }
    async function cancel(row: DailyDreamPreparedRunSummary) {
      if (!active || !allowed.value || busy.value || row.status !== 'PREPARED')
        return
      const epoch = ownerEpoch
      cancelling.value = true
      error.value = ''
      try {
        const result = await performFetch<unknown>(
          '/api/daily-dream-studio/recipe-runs/' + row.id + '/cancel',
          {
            method: 'POST',
            cache: 'no-store',
            body: JSON.stringify({ revision: row.revision }),
          },
        )
        if (epoch !== ownerEpoch) return
        if (!result.success)
          throw new Error(
            result.message || 'Cancellation failed. Refresh the saved run.',
          )
        rows.value = mergeDailyDreamPreparedRuns(rows.value, [
          summarizeDailyDreamPreparedRun(result.data),
        ])
        if (prepared.value === row.id) prepared.value = null
      } catch (cause) {
        if (epoch === ownerEpoch) error.value = message(cause)
      } finally {
        if (epoch === ownerEpoch) cancelling.value = false
      }
    }
    watch(
      accountKey,
      () => {
        resetOwner()
        if (active) void loadRuns(true)
      },
      { flush: 'sync' },
    )
    function activate() {
      active = true
      resetOwner()
      void loadRuns(true)
    }
    function deactivate() {
      active = false
      resetOwner()
    }
    return {
      rows,
      nextBefore,
      available,
      preparing,
      busy,
      error,
      prepared,
      activate,
      deactivate,
      resetPlan,
      loadRuns,
      prepare,
      cancel,
    }
  },
)
