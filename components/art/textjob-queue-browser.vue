<!-- /components/art/textjob-queue-browser.vue -->
<!--
  Admin text lane (text-generation/t-018): local-only TextJobs next to the
  ArtJob queue. Same hydration-safe admin gate as artjob-queue-browser.
  `managed` (the Text Manager, t-022) drops the embedded composer and
  schedules, which that page shows itself, and offers Reuse on each job.
-->
<template>
  <section class="kr-surface gap-0" data-testid="textjob-queue-browser">
    <div
      v-if="!hasMounted"
      class="flex min-h-0 flex-1 items-center justify-center p-6"
      aria-busy="true"
    >
      <span class="kr-loading-primary-md" />
    </div>

    <div
      v-else-if="!userStore.isAdmin"
      class="flex h-full min-h-0 flex-1 items-center justify-center rounded-2xl border border-warning/40 bg-warning/10 p-6 text-center text-warning"
    >
      The text queue is admin-only.
    </div>

    <div v-else class="grid kr-scroll content-start gap-2 p-2">
      <!-- Status filters, lane pause and GPU status -->
      <div
        class="flex flex-wrap items-center gap-1 rounded-2xl border border-base-300 bg-base-100 p-1.5 shadow-sm"
      >
        <button
          v-for="filter in TEXT_JOB_STATUS_FILTERS"
          :key="filter"
          type="button"
          class="btn btn-ghost btn-sm h-9 min-h-9 gap-1.5 rounded-full border border-base-300 px-3.5 text-xs font-semibold"
          :class="
            textJobStore.statusFilter === filter
              ? 'border-primary bg-primary/10 text-primary'
              : 'text-base-content/55'
          "
          :aria-pressed="textJobStore.statusFilter === filter"
          :title="`Show ${filter} text jobs`"
          @click="textJobStore.setStatusFilter(filter)"
        >
          <span>{{ filter }}</span>
          <span class="font-black text-base-content">{{
            textJobStore.status?.counts?.[filter] ?? 0
          }}</span>
          <span
            v-if="
              textJobStore.statusFilter === filter && textJobStore.loadingJobs
            "
            class="kr-spinner-xs"
          />
        </button>

        <span
          v-if="textJobStore.status?.oldestPending"
          class="inline-flex h-6 items-center rounded-full px-1.5 text-[10px] text-warning"
          :title="`Oldest pending text job #${textJobStore.status.oldestPending.id}`"
        >
          #{{ textJobStore.status.oldestPending.id }} ·
          {{ formatAge(textJobStore.status.oldestPending.ageSeconds) }}
        </span>

        <div class="ml-auto flex flex-wrap items-center justify-end gap-1">
          <span
            class="inline-flex h-7 items-center gap-1.5 rounded-full border border-base-300 px-2.5 text-[11px]"
            data-testid="text-gpu-status"
            :title="gpuTitle"
          >
            <span class="h-2 w-2 rounded-full" :class="gpuDotClass" />
            <span class="font-semibold">GPU</span>
            <span>{{ gpuLabel }}</span>
          </span>
          <span
            v-if="textJobStore.status?.artPaused"
            class="inline-flex h-7 items-center rounded-full border border-warning/40 px-2.5 text-[11px] font-semibold text-warning"
            title="The art queue is paused; the scheduler holds text too."
          >
            art paused
          </span>
          <button
            type="button"
            class="btn btn-xs h-7 min-h-7 rounded-full px-3"
            :class="lanePaused ? 'btn-warning' : 'btn-outline'"
            :disabled="textJobStore.togglingPause"
            data-testid="text-lane-pause"
            @click="toggleLane"
          >
            {{ lanePaused ? 'Resume text lane' : 'Pause text lane' }}
          </button>
        </div>
      </div>

      <div
        v-if="textJobStore.error"
        class="kr-note kr-note-error flex items-center justify-between gap-2 text-xs"
        role="alert"
      >
        <span>{{ textJobStore.error }}</span>
        <button
          type="button"
          class="kr-btn-outline-xs"
          @click="textJobStore.error = null"
        >
          Dismiss
        </button>
      </div>

      <!-- Enqueue -->
      <details
        v-if="!managed"
        ref="composer"
        class="rounded-2xl border border-base-300 bg-base-100 p-3 shadow-sm"
        :open="composerOpen"
        @toggle="composerOpen = ($event.target as HTMLDetailsElement).open"
      >
        <summary class="cursor-pointer text-sm font-semibold">
          {{
            restartSource
              ? `Restart text job #${restartSource}`
              : 'New local text job'
          }}
        </summary>
        <form
          class="@container mt-3 grid gap-2"
          data-testid="text-job-form"
          @submit.prevent="submit"
        >
          <p v-if="restartSource" class="text-xs" role="status">
            Review the request and its new deadline. Queuing makes a new job and
            keeps the original.
          </p>
          <div class="grid gap-2 @md:grid-cols-2">
            <label class="form-control">
              <span class="label-text text-xs"
                >Model (verified local Resources)</span
              >
              <select
                v-model="draftModelKey"
                class="select select-bordered select-sm rounded-xl"
                required
              >
                <option value="" disabled>Choose a model</option>
                <option
                  v-for="model in textJobStore.models"
                  :key="`${model.provider}:${model.model}`"
                  :value="`${model.provider}:${model.model}`"
                  :disabled="!model.served"
                >
                  {{ model.label }} · {{ model.quantization }}
                  {{ model.served ? '' : '(not served by the live scheduler)' }}
                </option>
              </select>
            </label>
            <label class="form-control">
              <span class="label-text text-xs">Due</span>
              <select
                v-model.number="draft.dueMinutes"
                class="select select-bordered select-sm rounded-xl"
              >
                <option
                  v-for="preset in TEXT_JOB_DUE_PRESETS"
                  :key="preset.minutes"
                  :value="preset.minutes"
                >
                  {{ preset.label }}
                </option>
              </select>
            </label>
          </div>
          <label class="form-control">
            <span class="label-text text-xs">System (optional)</span>
            <input
              v-model="draft.system"
              type="text"
              maxlength="4000"
              class="input input-bordered input-sm rounded-xl"
            />
          </label>
          <label class="form-control">
            <span class="label-text text-xs">Prompt</span>
            <textarea
              v-model="draft.prompt"
              rows="4"
              maxlength="20000"
              required
              class="textarea textarea-bordered rounded-xl text-sm"
            />
          </label>
          <div class="grid gap-2 @md:grid-cols-3">
            <label class="form-control">
              <span class="label-text text-xs">Output</span>
              <select
                v-model="draft.format"
                class="select select-bordered select-sm rounded-xl"
              >
                <option value="text">Text</option>
                <option value="json">JSON</option>
              </select>
            </label>
            <label class="form-control">
              <span class="label-text text-xs"
                >Max tokens (≤ {{ TEXT_JOB_CONSOLE_MAX_TOKENS }})</span
              >
              <input
                v-model.number="draft.maxTokens"
                type="number"
                min="1"
                :max="TEXT_JOB_CONSOLE_MAX_TOKENS"
                class="input input-bordered input-sm rounded-xl"
              />
            </label>
            <label class="form-control">
              <span class="label-text text-xs">Priority (−100 to 100)</span>
              <input
                v-model.number="draft.priority"
                type="number"
                min="-100"
                max="100"
                class="input input-bordered input-sm rounded-xl"
              />
            </label>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-[11px] text-base-content/55">
              Runs only on the local GPU when the shared scheduler is enabled;
              no cloud fallback.
            </p>
            <button
              type="submit"
              class="btn btn-primary btn-sm rounded-xl"
              :disabled="!canSubmit"
            >
              <span v-if="textJobStore.submitting" class="kr-spinner-xs" />
              {{ restartSource ? 'Queue new attempt' : 'Queue text job' }}
            </button>
          </div>
        </form>
      </details>

      <textjob-schedules v-if="!managed" />

      <div
        v-if="!claimedJobs.length"
        class="flex items-center gap-2 rounded-2xl border border-base-300 bg-base-200/40 px-3 py-2 text-xs font-semibold text-base-content/60"
        data-testid="text-now-generating"
      >
        <span
          class="h-2 w-2 rounded-full"
          :class="lanePaused ? 'bg-warning' : 'bg-base-content/30'"
        />
        {{
          lanePaused
            ? 'Text lane paused, nothing generating'
            : 'Nothing generating right now'
        }}
      </div>
      <div
        v-if="
          textJobStore.statusFilter === 'FAILED' &&
          (failedJobIds.length || closedMessage)
        "
        class="flex flex-wrap items-center justify-between gap-2 text-xs"
      >
        <span role="status">{{ closedMessage }}</span>
        <button
          v-if="failedJobIds.length"
          type="button"
          class="btn btn-outline btn-error btn-sm rounded-2xl"
          data-testid="text-jobs-close-failed"
          :disabled="textJobStore.closingFailed"
          @click="closeFailed"
        >
          <span v-if="textJobStore.closingFailed" class="kr-spinner-xs" />
          {{ closeFailedLabel }}
        </button>
      </div>
      <div
        v-if="textJobStore.statusFilter === 'FAILED' && hiddenFailures.size"
        class="flex flex-wrap items-center justify-between gap-2 text-xs"
      >
        <span>{{ hiddenFailures.size }} hidden in this view</span>
        <button
          type="button"
          class="kr-btn-outline-xs"
          @click="hiddenFailures.clear()"
        >
          Show hidden failures
        </button>
      </div>
      <p
        v-if="!listedJobs.length && !textJobStore.loadingJobs"
        class="rounded-2xl border border-dashed border-base-300 bg-base-100 p-6 text-center text-sm text-base-content/60"
      >
        No visible {{ textJobStore.statusFilter }} text jobs.
      </p>
      <article
        v-for="job in displayedJobs"
        :key="job.id"
        class="grid gap-1.5 rounded-2xl border p-3 text-xs shadow-sm"
        :class="
          job.status === 'CLAIMED'
            ? 'border-info/40 bg-info/5'
            : 'border-base-300 bg-base-100'
        "
        :data-testid="`text-job-${job.id}`"
      >
        <p
          v-if="job.status === 'CLAIMED'"
          class="flex items-center gap-2 font-semibold"
        >
          <span class="h-2 w-2 animate-pulse rounded-full bg-info" />
          Now generating
        </p>
        <header class="flex flex-wrap items-center gap-2">
          <strong class="text-sm">#{{ job.id }}</strong>
          <span
            class="badge badge-sm"
            :class="
              job.missedPendingDeadline
                ? 'badge-warning'
                : statusBadge(job.status)
            "
            :title="
              job.missedPendingDeadline
                ? 'No longer eligible. Waiting for the worker to record the timeout.'
                : undefined
            "
          >
            {{ job.missedPendingDeadline ? 'Deadline passed' : job.status }}
          </span>
          <span class="font-mono">{{ job.provider }}/{{ job.model }}</span>
          <span class="text-base-content/55">priority {{ job.priority }}</span>
          <span
            v-if="
              job.status === 'PENDING' &&
              job.deadlineAt &&
              !job.missedPendingDeadline
            "
            :class="dueClass(job)"
            title="A cut-off, not an estimate: an unclaimed job cannot start after its deadline."
          >
            {{ dueLabel(job) }}
          </span>
          <span class="text-base-content/55">
            attempt {{ job.attempts }}/{{ job.maxAttempts }}
          </span>
          <span
            v-if="job.leaseOwner && job.status === 'CLAIMED'"
            class="text-info"
          >
            on {{ job.leaseOwner }}
          </span>
          <button
            v-if="job.status === 'PENDING' || job.status === 'CLAIMED'"
            type="button"
            class="btn btn-outline btn-error btn-sm ml-auto"
            :data-testid="`text-job-cancel-${job.id}`"
            :disabled="!!job.cancelRequestedAt || cancelling.has(job.id)"
            @click="cancelJob(job.id)"
          >
            {{
              job.cancelRequestedAt || cancelling.has(job.id)
                ? 'Cancelling…'
                : 'Cancel job'
            }}
          </button>
          <div
            v-if="job.status === 'FAILED' || job.status === 'CANCELLED'"
            class="ml-auto flex flex-wrap items-center gap-2"
          >
            <button
              v-if="!managed && canRestart(job)"
              type="button"
              class="btn btn-outline btn-sm"
              :data-testid="`text-job-restart-${job.id}`"
              :disabled="textJobStore.submitting"
              @click="prepareRestart(job)"
            >
              Restart…
            </button>
            <NuxtLink
              v-else-if="!managed && job.status === 'FAILED'"
              to="/admin/text-manager?view=queue"
              class="kr-btn-outline-xs"
            >
              Review in Text Manager
            </NuxtLink>
            <button
              v-if="job.status === 'FAILED'"
              type="button"
              class="kr-btn-outline-xs"
              title="Hide from this view without deleting the job"
              @click="hiddenFailures.add(job.id)"
            >
              Hide
            </button>
          </div>
        </header>
        <div
          v-if="managed && job.request"
          class="flex items-start gap-2 rounded-xl bg-base-200/40 p-2"
        >
          <p
            class="line-clamp-2 min-w-0 flex-1 whitespace-pre-wrap break-words text-base-content/75"
            :title="job.request.prompt"
          >
            {{ job.request.prompt }}
          </p>
          <button
            type="button"
            class="kr-btn-outline-xs shrink-0"
            :data-testid="`text-job-reuse-${job.id}`"
            @click="reuse(job)"
          >
            Reuse
          </button>
        </div>
        <p v-if="job.error" class="text-error">{{ job.error }}</p>
        <details v-if="job.result?.text" class="rounded-xl bg-base-200/60 p-2">
          <summary class="cursor-pointer font-semibold">
            Result
            <span class="font-normal text-base-content/55">
              {{ resultMeta(job) }}
            </span>
          </summary>
          <pre
            class="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px]"
            >{{ job.result.text }}</pre>
          <button
            type="button"
            class="kr-btn-outline-xs mt-1"
            @click="copyResult(job)"
          >
            {{ copiedId === job.id ? 'Copied' : 'Copy result' }}
          </button>
          <textjob-todo-handoff v-if="job.status === 'DONE'" :job-id="job.id" />
        </details>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from 'vue'
import { useUserStore } from '@/stores/userStore'
import {
  TEXT_JOB_STATUS_FILTERS,
  useTextJobStore,
  type TextJobStatus,
  type TextJobView,
} from '@/stores/textJobStore'
import {
  TEXT_JOB_CONSOLE_MAX_TOKENS,
  TEXT_JOB_DUE_PRESETS,
} from '~/utils/textJobDue'

const props = defineProps<{ managed?: boolean }>()
const emit = defineEmits<{ reuse: [id: number] }>()
const userStore = useUserStore()
const textJobStore = useTextJobStore()
const managed = computed(() => props.managed)
const hasMounted = ref(false)
const composerOpen = ref(false)
const composer = ref<HTMLDetailsElement | null>(null)
const restartSource = ref<number | null>(null)
const cancelling = reactive(new Set<number>())
const hiddenFailures = reactive(new Set<number>())
const closedMessage = ref('')
const copiedId = ref<number | null>(null)
const draftModelKey = ref('')
const draft = reactive({
  prompt: '',
  system: '',
  format: 'text' as 'text' | 'json',
  maxTokens: 512,
  priority: 0,
  dueMinutes: 60,
  temperature: null as number | null,
})
watch(
  () => [userStore.user?.id, userStore.isAdmin] as const,
  () => {
    hiddenFailures.clear()
    closedMessage.value = ''
    cancelling.clear()
    restartSource.value = null
    composerOpen.value = false
    draft.prompt = ''
    draft.system = ''
    draft.temperature = null
  },
  { flush: 'sync' },
)
let timer: ReturnType<typeof setInterval> | null = null
let copyTimer: ReturnType<typeof setTimeout> | null = null
let unmounted = false

const lanePaused = computed(() => !!textJobStore.status?.lane?.paused)
const claimedJobs = computed(() => textJobStore.claimedJobs)
const listedJobs = computed(() => {
  const pinned = new Set(claimedJobs.value.map((job) => job.id))
  return textJobStore.jobs.filter(
    (job) =>
      !pinned.has(job.id) &&
      !(job.status === 'FAILED' && hiddenFailures.has(job.id)),
  )
})
const failedJobIds = computed(() =>
  textJobStore.jobs
    .filter((job) => job.status === 'FAILED')
    .map((job) => job.id),
)
const closeFailedLabel = computed(() => {
  const listed = failedJobIds.value.length
  const total = textJobStore.status?.counts?.FAILED ?? listed
  return total > listed
    ? `Close the newest ${listed} of ${total} failed jobs`
    : `Close all ${listed} failed jobs`
})
const displayedJobs = computed(() => [
  ...claimedJobs.value,
  ...listedJobs.value,
])
const worker = computed(() => textJobStore.liveWorkers[0] ?? null)

const gpuLabel = computed(() => {
  if (!worker.value) return 'no text worker'
  const gpu = worker.value.gpu
  if (!gpu) return 'worker online'
  if (gpu.state === 'text') return `text · ${gpu.batchModel ?? 'batch'}`
  return gpu.state
})
const gpuTitle = computed(() => {
  if (!worker.value) {
    return 'No local text worker has polled in the last 2 minutes (the shared scheduler is off or offline).'
  }
  const gpu = worker.value.gpu
  return `${worker.value.workerId}${gpu?.reason ? ` — ${gpu.reason}` : ''}`
})
const gpuDotClass = computed(() => {
  const state = worker.value?.gpu?.state
  if (!worker.value) return 'bg-base-content/30'
  if (state === 'quarantined') return 'bg-error'
  if (state === 'hold') return 'bg-warning'
  if (state === 'text') return 'bg-info'
  return 'bg-success'
})

const canSubmit = computed(
  () =>
    !textJobStore.submitting &&
    draftModelKey.value !== '' &&
    draft.prompt.trim().length > 0 &&
    Number.isInteger(draft.maxTokens) &&
    draft.maxTokens >= 1 &&
    draft.maxTokens <= TEXT_JOB_CONSOLE_MAX_TOKENS &&
    Number.isInteger(draft.priority) &&
    draft.priority >= -100 &&
    draft.priority <= 100,
)

async function submit() {
  if (!canSubmit.value) return
  const choice = textJobStore.models.find(
    (m) => `${m.provider}:${m.model}` === draftModelKey.value,
  )
  if (!choice || !choice.served) return
  const ownerId = userStore.user?.id
  const id = await textJobStore.enqueue({
    provider: choice.provider,
    model: choice.model,
    prompt: draft.prompt,
    system: draft.system,
    format: draft.format,
    maxTokens: draft.maxTokens,
    priority: draft.priority,
    dueMinutes: draft.dueMinutes,
    temperature: draft.temperature,
  })
  if (id !== null && ownerId === userStore.user?.id && userStore.isAdmin) {
    restartSource.value = null
    draft.temperature = null
    draft.prompt = ''
    if (textJobStore.statusFilter !== 'PENDING') {
      await textJobStore.setStatusFilter('PENDING')
    }
  }
}

async function cancelJob(id: number) {
  if (cancelling.has(id)) return
  cancelling.add(id)
  try {
    await textJobStore.cancel(id)
  } finally {
    cancelling.delete(id)
  }
}

async function closeFailed() {
  const ids = failedJobIds.value
  if (!ids.length || textJobStore.closingFailed) return
  if (
    !window.confirm(
      `Close ${ids.length} failed text jobs? They move to CANCELLED and keep their details.`,
    )
  )
    return
  closedMessage.value = ''
  closedMessage.value = (await textJobStore.closeFailed(ids)) ?? ''
}

function canRestart(job: TextJobView) {
  return (
    userStore.isAdmin &&
    job.userId === userStore.user?.id &&
    job.canRestart === true &&
    !!job.request
  )
}

async function prepareRestart(job: TextJobView) {
  if (!canRestart(job) || !job.request || textJobStore.submitting) return
  const { prompt, system, format, maxTokens, temperature } = job.request
  Object.assign(draft, {
    prompt,
    system: system ?? '',
    format,
    maxTokens,
    temperature,
    priority: job.priority,
    dueMinutes: 60,
  })
  draftModelKey.value = `${job.provider}:${job.model}`
  restartSource.value = job.id
  composerOpen.value = true
  await nextTick()
  composer.value?.scrollIntoView({ block: 'nearest' })
  composer.value?.querySelector('select')?.focus({ preventScroll: true })
}

function reuse(job: TextJobView) {
  if (textJobStore.reuseJob(job)) emit('reuse', job.id)
}

async function toggleLane() {
  await textJobStore.setLanePaused(
    !lanePaused.value,
    lanePaused.value ? undefined : 'Paused from the admin text lane',
  )
}

function formatAge(seconds: number) {
  if (seconds < 90) return `${seconds}s`
  if (seconds < 5400) return `${Math.round(seconds / 60)}m`
  if (seconds < 172800) return `${Math.round(seconds / 3600)}h`
  return `${Math.round(seconds / 86400)}d`
}

function dueLabel(job: TextJobView) {
  if (!job.deadlineAt) return ''
  const seconds = Math.ceil((Date.parse(job.deadlineAt) - Date.now()) / 1000)
  if (!Number.isFinite(seconds)) return ''
  return seconds > 0 ? `gives up in ${formatAge(seconds)}` : 'due now'
}

function dueClass(job: TextJobView) {
  if (!job.deadlineAt) return 'text-base-content/55'
  const seconds = (Date.parse(job.deadlineAt) - Date.now()) / 1000
  return seconds < 600 ? 'font-semibold text-warning' : 'text-base-content/55'
}

function statusBadge(status: TextJobStatus) {
  return {
    PENDING: 'badge-ghost',
    CLAIMED: 'badge-info',
    DONE: 'badge-success',
    FAILED: 'badge-error',
    CANCELLED: 'badge-neutral',
  }[status]
}

function resultMeta(job: TextJobView) {
  const parts: string[] = []
  const tokens = job.result?.usage?.completionTokens
  if (typeof tokens === 'number') parts.push(`${tokens} tokens`)
  if (typeof job.result?.durationMs === 'number') {
    parts.push(`${(job.result.durationMs / 1000).toFixed(1)}s`)
  }
  if (job.result?.finishReason) parts.push(job.result.finishReason)
  return parts.join(' · ')
}

async function copyResult(job: TextJobView) {
  if (!job.result?.text) return
  try {
    await navigator.clipboard.writeText(job.result.text)
    if (unmounted) return
    copiedId.value = job.id
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      if (copiedId.value === job.id) copiedId.value = null
      copyTimer = null
    }, 1500)
  } catch {
    textJobStore.error =
      'Clipboard unavailable; select the result text instead.'
  }
}

onMounted(async () => {
  hasMounted.value = true
  if (!userStore.isAdmin) return
  await Promise.all([textJobStore.refresh(), textJobStore.fetchModels()])
  if (unmounted || !userStore.isAdmin) return
  const first = textJobStore.servedModels[0]
  if (first && !draftModelKey.value)
    draftModelKey.value = `${first.provider}:${first.model}`
  timer = setInterval(() => {
    if (document.visibilityState === 'visible')
      void textJobStore.refresh({ quiet: true })
  }, 10_000)
})

onBeforeUnmount(() => {
  unmounted = true
  if (timer) {
    clearInterval(timer)
    timer = null
  }
  if (copyTimer) {
    clearTimeout(copyTimer)
    copyTimer = null
  }
})
</script>

<style scoped>
.kr-scroll {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-auto-flow: row;
}
</style>
