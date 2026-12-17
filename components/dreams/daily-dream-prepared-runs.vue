<template>
  <section
    class="rounded-xl border border-base-300 bg-base-200/60 p-2 space-y-2"
    data-testid="dream-studio-prepared-runs"
  >
    <div class="flex items-center justify-between gap-2">
      <div>
        <h3 class="font-bold text-sm">Saved recipe runs</h3>
        <p class="text-xs opacity-70">
          Preparation freezes sources and models. It does not start generation.
        </p>
      </div>
      <button
        type="button"
        class="btn btn-ghost btn-xs"
        :disabled="busy"
        @click="loadRuns(true)"
      >
        Refresh
      </button>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="btn btn-primary btn-sm"
        :disabled="!recipe || !available || busy"
        @click="prepare"
      >
        {{
          preparing
            ? 'Preparing…'
            : prepared
              ? 'Prepare another run'
              : 'Prepare run'
        }}
      </button>
      <span v-if="prepared" class="text-xs text-success"
        >Run #{{ prepared }} saved. No jobs submitted.</span
      >
    </div>
    <p v-if="error" class="text-error text-xs" role="alert">{{ error }}</p>
    <p v-if="!rows.length && available" class="text-xs opacity-70">
      No saved runs yet.
    </p>
    <div
      v-for="row in rows"
      :key="row.id"
      class="rounded-lg bg-base-100 border border-base-300 p-2 space-y-1"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <strong class="text-xs"
          >#{{ row.id }} ·
          {{
            row.operations
              .map((operation) => operation.replaceAll('-', ' '))
              .join(' → ')
          }}</strong
        >
        <span
          class="badge badge-sm"
          :class="row.status === 'PREPARED' ? 'badge-outline' : 'badge-ghost'"
          >{{ row.status.replaceAll('_', ' ').toLowerCase() }}</span
        >
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <p class="opacity-70">
          {{ row.sourceCount }} frozen sources · up to
          {{ row.maxArtifacts }} artifacts ·
          {{ row.isPublic ? 'Public' : 'Private'
          }}{{ row.isMature ? ' · Mature' : '' }}
        </p>
        <button
          v-if="row.status === 'PREPARED'"
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="busy"
          @click="cancel(row)"
        >
          Cancel preparation
        </button>
      </div>
      <p class="text-xs opacity-60">
        {{ new Date(row.createdAt).toLocaleString() }}
      </p>
    </div>
    <button
      v-if="nextBefore !== null"
      type="button"
      class="btn btn-ghost btn-sm w-full"
      :disabled="busy"
      @click="loadRuns(false)"
    >
      Older runs
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import type { DailyDreamRecipeChain } from '@/utils/dailyDreamRecipeChain'
import {
  mergeDailyDreamPreparedRuns,
  summarizeDailyDreamPreparedRun,
  type DailyDreamPreparedRunPage,
  type DailyDreamPreparedRunSummary,
} from '@/utils/dailyDreamPreparedRuns'

const props = defineProps<{
  recipe: DailyDreamRecipeChain | null
  isPublic: boolean
  isMature: boolean
}>()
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
let planEpoch = 0
const allowed = computed(
  () => user.isLoggedIn && (user.isFamily || user.isAdmin),
)
const accountKey = computed(() =>
  [user.userId, user.showMature, user.isFamily, user.isAdmin].join(':'),
)
function resetPlan() {
  planEpoch++
  retryKey = null
  prepared.value = null
}
watch(() => [props.recipe, props.isPublic, props.isMature], resetPlan, {
  flush: 'sync',
})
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
  return cause instanceof Error ? cause.message : 'Recipe run request failed.'
}
async function loadRuns(reset: boolean) {
  if (!allowed.value || busy.value || (!reset && nextBefore.value === null))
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
async function prepare() {
  if (!allowed.value || !available.value || !props.recipe || busy.value) return
  const epoch = ownerEpoch
  const currentPlan = planEpoch
  retryKey ??= crypto.randomUUID()
  const requestKey = retryKey
  const recipe = props.recipe
  const isPublic = props.isPublic
  const isMature = props.isMature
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
  if (!allowed.value || busy.value || row.status !== 'PREPARED') return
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
    void loadRuns(true)
  },
  { flush: 'sync' },
)
onMounted(() => {
  void loadRuns(true)
})
onBeforeUnmount(resetOwner)
</script>
