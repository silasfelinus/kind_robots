import { computed, ref, watch } from 'vue'
import type { DailyDreamRecipeChain } from '../../utils/dailyDreamRecipeChain'
import {
  mergeDailyDreamPreparedRuns,
  dailyDreamRunCanRetry,
  dailyDreamRunViewState,
  readDailyDreamAdvanceReceipt,
  type DailyDreamAdvanceState,
  summarizeDailyDreamPreparedRun,
  type DailyDreamPreparedRunPage,
  type DailyDreamPreparedRunSummary,
} from '../../utils/dailyDreamPreparedRuns'

type RunAccount = {
  userId: unknown
  isLoggedIn: boolean
  showMature: boolean
  isFamily: boolean
  isAdmin: boolean
}
type FetchRun = <T>(
  url: string,
  options?: RequestInit,
  retries?: number,
  timeout?: number,
) => Promise<{ success: boolean; data?: T; message?: string }>

// Per-store request lifecycle with an injectable transport for regression tests.
export function createDailyDreamPreparedRunState(
  user: RunAccount,
  performFetch: FetchRun,
) {
  const rows = ref<DailyDreamPreparedRunSummary[]>([])
  const nextBefore = ref<number | null>(null)
  const available = ref(false)
  const loading = ref(false)
  const preparing = ref(false)
  const cancelling = ref(false)
  const advancing = ref(false)
  const observed = ref<
    Record<number, { revision: number; state: DailyDreamAdvanceState }>
  >({})
  const busy = computed(
    () =>
      loading.value || preparing.value || cancelling.value || advancing.value,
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
    advancing.value = false
    observed.value = {}
    resetPlan()
  }
  function message(cause: unknown) {
    return cause instanceof Error ? cause.message : 'Recipe run request failed.'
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
      // Refreshed rows replace prior action observations, including same-revision
      // worker changes (a job may finish without a ledger revision change).
      if (reset) observed.value = {}
      else {
        const refreshedIds = new Set(result.data.items.map((item) => item.id))
        observed.value = Object.fromEntries(
          Object.entries(observed.value).filter(
            ([id]) => !refreshedIds.has(Number(id)),
          ),
        )
      }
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
      if (epoch === ownerEpoch && currentPlan === planEpoch)
        error.value = message(cause)
    } finally {
      if (epoch === ownerEpoch) preparing.value = false
    }
  }
  async function advance(row: DailyDreamPreparedRunSummary, retry = false) {
    if (
      !active ||
      !allowed.value ||
      busy.value ||
      !(
        row.sheetExecutable ||
        row.meshExecutable ||
        (row.materializeExecutable && !retry)
      ) ||
      !['PREPARED', 'ACTIVE'].includes(row.status) ||
      (retry && !dailyDreamRunCanRetry(row, observed.value[row.id])) ||
      !rows.value.some(
        (current) => current.id === row.id && current.revision === row.revision,
      )
    )
      return
    const epoch = ownerEpoch
    advancing.value = true
    error.value = ''
    try {
      const result = await performFetch<unknown>(
        '/api/daily-dream-studio/recipe-runs/' +
          row.id +
          (retry ? '/retry' : '/advance'),
        {
          method: 'POST',
          cache: 'no-store',
          body: JSON.stringify({ revision: row.revision }),
        },
        1,
        30000,
      )
      if (epoch !== ownerEpoch) return
      if (!result.success)
        throw new Error(
          result.message ||
            (retry
              ? 'Retry failed. Refresh the saved run.'
              : 'Advance failed. Refresh the saved run.'),
        )
      const receipt = readDailyDreamAdvanceReceipt(result.data, row)
      rows.value = mergeDailyDreamPreparedRuns(rows.value, [receipt.run])
      observed.value = {
        ...observed.value,
        [row.id]: { revision: receipt.run.revision, state: receipt.state },
      }
    } catch (cause) {
      if (epoch === ownerEpoch) error.value = message(cause)
    } finally {
      if (epoch === ownerEpoch) advancing.value = false
    }
  }
  async function cancel(row: DailyDreamPreparedRunSummary) {
    if (
      !active ||
      !allowed.value ||
      busy.value ||
      !(
        row.status === 'PREPARED' ||
        (row.status === 'ACTIVE' &&
          (row.sheetExecutable ||
            row.materializeExecutable ||
            row.meshExecutable))
      )
    )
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
    return loadRuns(true)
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
    advancing,
    observed,
    busy,
    error,
    prepared,
    activate,
    deactivate,
    resetPlan,
    loadRuns,
    prepare,
    viewState: (row: DailyDreamPreparedRunSummary) =>
      dailyDreamRunViewState(row, observed.value[row.id]),
    canRetry: (row: DailyDreamPreparedRunSummary) =>
      dailyDreamRunCanRetry(row, observed.value[row.id]),
    advance,
    cancel,
  }
}
