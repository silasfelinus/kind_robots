// /stores/textJobStore.ts
//
// Admin text lane (text-generation/t-018): local-only TextJobs next to the
// ArtJob queue. Enqueue against verified language-model Resources, watch
// status, read results and errors, cancel, pause/resume the lane and see the
// GPU status the shared scheduler (t-017) reports. The Text Manager (t-022)
// adds a shared composer draft, checkpoint choice, prompt reuse and a
// tracked "last queued" job.
import { defineStore } from 'pinia'
import { computed, reactive, toRefs } from 'vue'
import { performFetch } from '@/stores/utils'
import { textJobWindow } from '~/utils/textJobDue'

export type TextJobStatus =
  'PENDING' | 'CLAIMED' | 'DONE' | 'FAILED' | 'CANCELLED'

export const TEXT_JOB_STATUS_FILTERS: TextJobStatus[] = [
  'PENDING',
  'DONE',
  'FAILED',
  'CANCELLED',
]

export type TextJobView = {
  id: number
  userId?: number
  createdAt: string
  status: TextJobStatus
  provider: string
  model: string
  priority: number
  deadlineAt: string | null
  missedPendingDeadline?: boolean
  notBefore?: string | null
  attempts: number
  maxAttempts: number
  nextAttemptAt: string | null
  leaseOwner: string | null
  heartbeatAt: string | null
  cancelRequestedAt: string | null
  result: {
    text?: string
    finishReason?: string | null
    usage?: { promptTokens?: number | null; completionTokens?: number | null }
    durationMs?: number | null
  } | null
  error: string | null
  finishedAt: string | null
  provenance?: {
    workerId?: string
    model?: string
    attempt?: number
  } | null
  request?: TextJobRequestSummary | null
  canRestart?: boolean
}

export type TextJobRequestSummary = {
  system: string | null
  prompt: string
  format: 'text' | 'json'
  maxTokens: number
  temperature: number | null
}

export type TextModelChoice = {
  resourceId: number
  provider: 'ollama' | 'comfy'
  model: string
  label: string
  quantization: string
  sizeBytes: number
  served: boolean
  isMature?: boolean
}

export type TextWorkerView = {
  workerId: string
  lastSeenAt: string
  live: boolean
  models: string[]
  gpu: {
    state: 'art' | 'text' | 'hold' | 'quarantined'
    reason: string | null
    batchModel: string | null
  } | null
}

export type TextLaneStatus = {
  lane: { paused: boolean; pausedBy: string | null; note: string | null }
  artPaused: boolean
  counts: Record<TextJobStatus, number>
  oldestPending: { id: number; ageSeconds: number } | null
  workers: TextWorkerView[]
}

export type TextJobDraft = {
  provider: 'ollama' | 'comfy'
  model: string
  prompt: string
  system: string
  format: 'text' | 'json'
  maxTokens: number
  priority: number
  dueMinutes: number
  temperature?: number | null
  startInMinutes?: number
}

export type TextComposerDraft = Omit<
  TextJobDraft,
  'provider' | 'model' | 'temperature' | 'startInMinutes'
> & {
  temperature: number | null
  startInMinutes: number
}

export function emptyTextComposerDraft(): TextComposerDraft {
  return {
    prompt: '',
    system: '',
    format: 'text',
    maxTokens: 512,
    priority: 0,
    dueMinutes: 60,
    temperature: null,
    startInMinutes: 0,
  }
}

export function textModelKey(model: { provider: string; model: string }) {
  return `${model.provider}:${model.model}`
}

export type TextScheduleRecurrence =
  | { kind: 'daily'; time: string }
  | { kind: 'weekly'; time: string; days: number[] }

export type TextScheduleTemplateView = {
  system: string | null
  prompt: string
  format: 'text' | 'json'
  maxTokens: number
  temperature: number | null
  priority: number
}

export type TextScheduleView = {
  id: number
  name: string
  enabled: boolean
  valid: boolean
  recurrence: TextScheduleRecurrence | null
  recurrenceLabel: string
  missedPolicy: 'skip' | 'latest'
  dueMinutes: number
  provider: 'ollama' | 'comfy'
  model: string
  template: TextScheduleTemplateView | null
  nextRunAt: string
  lastOccurrenceAt: string | null
  lastJobId: number | null
  todoProjectId: number | null
  todoAutoCreate: boolean
  runs: Array<{
    id: number
    occurrenceAt: string
    outcome: 'ENQUEUED' | 'SKIPPED_MISSED' | 'SKIPPED_BACKLOG' | 'FAILED'
    jobId: number | null
    detail: string | null
  }>
}

export type TextScheduleDraft = {
  name: string
  enabled: boolean
  recurrence: TextScheduleRecurrence
  missedPolicy: 'skip' | 'latest'
  dueMinutes: number
  provider: 'ollama' | 'comfy'
  model: string
  template: TextScheduleTemplateView
  todoProjectId: number | null
  todoAutoCreate: boolean
}

export type TextTodoPlanItem = {
  title: string
  description: string | null
  priority: 'LOW' | 'NORMAL' | 'HIGH'
  dueDate: string | null
  duplicate: null | 'existing' | 'batch'
}

export type TextTodoReceiptView = {
  id: number
  jobId: number
  projectId: number
  mode: 'MANUAL' | 'AUTO'
  outcome: 'CREATED' | 'FAILED'
  todoIds: number[]
  duplicateCount: number
  detail: string | null
  createdAt: string
}

export type TextTodoResponse = {
  mode: 'preview' | 'create'
  project: { id: number; title: string }
  replayed: boolean
  receipt: TextTodoReceiptView | null
  items: TextTodoPlanItem[]
}

export const useTextJobStore = defineStore('textJobStore', () => {
  const state = reactive({
    jobs: [] as TextJobView[],
    claimedJobs: [] as TextJobView[],
    statusFilter: 'PENDING' as TextJobStatus,
    status: null as TextLaneStatus | null,
    models: [] as TextModelChoice[],
    schedules: [] as TextScheduleView[],
    savingSchedule: false,
    loadingJobs: false,
    submitting: false,
    togglingPause: false,
    closingFailed: false,
    error: null as string | null,
    composer: emptyTextComposerDraft(),
    selectedModelKey: '',
    lastQueuedJob: null as TextJobView | null,
  })

  const selectedModel = computed(
    () =>
      state.models.find(
        (model) => textModelKey(model) === state.selectedModelKey,
      ) ?? null,
  )

  const liveWorkers = computed(
    () => state.status?.workers.filter((worker) => worker.live) ?? [],
  )
  const servedModels = computed(() => state.models.filter((m) => m.served))

  async function fetchClaimedJobs() {
    const res = await performFetch<{ jobs: TextJobView[] }>(
      '/api/text-jobs?status=CLAIMED&limit=10',
      { method: 'GET' },
    )
    if (res.success && res.data) state.claimedJobs = res.data.jobs
  }

  async function fetchJobs(options: { quiet?: boolean } = {}) {
    if (!options.quiet) state.loadingJobs = true
    try {
      const res = await performFetch<{ jobs: TextJobView[] }>(
        `/api/text-jobs?status=${state.statusFilter}&limit=50`,
        { method: 'GET' },
      )
      if (res.success && res.data) state.jobs = res.data.jobs
      else if (!options.quiet)
        state.error = res.message || 'Failed to load TextJobs.'
    } finally {
      state.loadingJobs = false
    }
  }

  async function fetchStatus() {
    const res = await performFetch<TextLaneStatus>('/api/text-jobs/status', {
      method: 'GET',
    })
    if (res.success && res.data) state.status = res.data
  }

  async function fetchModels() {
    const res = await performFetch<{ models: TextModelChoice[] }>(
      '/api/text-jobs/models',
      { method: 'GET' },
    )
    if (res.success && res.data) state.models = res.data.models
    else state.error = res.message || 'Failed to load verified text models.'
  }

  async function refresh(options: { quiet?: boolean } = {}) {
    await Promise.all([fetchJobs(options), fetchClaimedJobs(), fetchStatus()])
  }

  async function setStatusFilter(status: TextJobStatus) {
    state.statusFilter = status
    await fetchJobs()
  }

  async function enqueue(draft: TextJobDraft): Promise<number | null> {
    if (state.submitting) return null
    state.submitting = true
    state.error = null
    try {
      let window: ReturnType<typeof textJobWindow>
      try {
        window = textJobWindow(
          draft.startInMinutes ?? 0,
          draft.dueMinutes,
          new Date(),
        )
      } catch (error) {
        state.error = (error as Error).message
        return null
      }
      const res = await performFetch<{ job: TextJobView; created: boolean }>(
        '/api/text-jobs',
        {
          method: 'POST',
          body: JSON.stringify({
            provider: draft.provider,
            model: draft.model,
            prompt: draft.prompt,
            ...(draft.system.trim() ? { system: draft.system } : {}),
            format: draft.format,
            maxTokens: draft.maxTokens,
            priority: draft.priority,
            deadlineAt: window.deadlineAt.toISOString(),
            ...(window.notBefore
              ? { notBefore: window.notBefore.toISOString() }
              : {}),
            ...(typeof draft.temperature === 'number'
              ? { temperature: draft.temperature }
              : {}),
          }),
        },
      )
      if (res.success && res.data) {
        state.lastQueuedJob = res.data.job
        await refresh({ quiet: true })
        return res.data.job.id
      }
      state.error = res.message || 'Failed to enqueue TextJob.'
      return null
    } finally {
      state.submitting = false
    }
  }

  async function cancel(id: number) {
    const res = await performFetch<{ job: TextJobView }>(
      `/api/text-jobs/${id}/cancel`,
      { method: 'POST' },
    )
    if (!res.success) state.error = res.message || 'Failed to cancel TextJob.'
    await refresh({ quiet: true })
  }

  async function closeFailed(jobIds: number[]): Promise<string | null> {
    if (state.closingFailed || !jobIds.length) return null
    state.closingFailed = true
    state.error = null
    try {
      const res = await performFetch<{
        cancelledCount: number
        skippedCount: number
      }>('/api/text-jobs/cancel-failed', {
        method: 'POST',
        body: JSON.stringify({ jobIds }),
      })
      await refresh({ quiet: true })
      if (res.success) return res.message || 'Closed the failed text jobs.'
      state.error = res.message || 'Failed to close failed text jobs.'
      return null
    } finally {
      state.closingFailed = false
    }
  }

  async function setLanePaused(paused: boolean, note?: string) {
    if (state.togglingPause) return
    state.togglingPause = true
    try {
      const res = await performFetch('/api/text-jobs/control', {
        method: 'POST',
        body: JSON.stringify({ paused, ...(note ? { note } : {}) }),
      })
      if (!res.success)
        state.error = res.message || 'Failed to update the text lane.'
      await fetchStatus()
    } finally {
      state.togglingPause = false
    }
  }

  async function fetchSchedules() {
    const res = await performFetch<{ schedules: TextScheduleView[] }>(
      '/api/text-schedules',
      { method: 'GET' },
    )
    if (res.success && res.data) state.schedules = res.data.schedules
  }

  async function saveSchedule(
    draft: Partial<TextScheduleDraft>,
    id?: number,
  ): Promise<boolean> {
    if (state.savingSchedule) return false
    state.savingSchedule = true
    state.error = null
    try {
      const res = await performFetch<{ schedule: TextScheduleView }>(
        id ? `/api/text-schedules/${id}` : '/api/text-schedules',
        { method: id ? 'PATCH' : 'POST', body: JSON.stringify(draft) },
      )
      if (!res.success) {
        state.error = res.message || 'Failed to save the schedule.'
        return false
      }
      await fetchSchedules()
      return true
    } finally {
      state.savingSchedule = false
    }
  }

  function selectModel(key: string) {
    const model = state.models.find((choice) => textModelKey(choice) === key)
    if (model?.served) state.selectedModelKey = key
  }

  function ensureModelSelection() {
    if (selectedModel.value?.served) return
    const first = state.models.find((model) => model.served)
    state.selectedModelKey = first ? textModelKey(first) : ''
  }

  /** Text Manager: queue the shared composer draft on the chosen checkpoint. */
  async function queueComposer(): Promise<number | null> {
    const model = selectedModel.value
    if (!model?.served) {
      state.error = 'Choose a checkpoint the local scheduler serves.'
      return null
    }
    const id = await enqueue({
      ...state.composer,
      provider: model.provider,
      model: model.model,
    })
    if (id !== null) state.composer.prompt = ''
    return id
  }

  /** Loads a past job's request and checkpoint back into the composer. */
  function reuseJob(job: TextJobView) {
    if (!job.request) return false
    state.composer = {
      ...state.composer,
      prompt: job.request.prompt,
      system: job.request.system ?? '',
      format: job.request.format,
      maxTokens: job.request.maxTokens,
      temperature: job.request.temperature,
      priority: job.priority,
    }
    selectModel(textModelKey(job))
    return true
  }

  function resetComposer() {
    state.composer = emptyTextComposerDraft()
  }

  async function refreshLastQueued() {
    const id = state.lastQueuedJob?.id
    if (!id) return
    const res = await performFetch<{ job: TextJobView }>(
      `/api/text-jobs/${id}`,
      { method: 'GET' },
    )
    if (res.success && res.data) state.lastQueuedJob = res.data.job
  }

  /** t-020: preview (default) or apply a DONE JSON job's Todos. */
  async function applyTodos(
    jobId: number,
    projectId: number,
    mode: 'preview' | 'create',
  ): Promise<{ data: TextTodoResponse | null; error: string | null }> {
    const res = await performFetch<TextTodoResponse>(
      `/api/text-jobs/${jobId}/todos`,
      { method: 'POST', body: JSON.stringify({ projectId, mode }) },
    )
    if (res.success && res.data) return { data: res.data, error: null }
    return { data: null, error: res.message || 'Could not apply Todos.' }
  }

  return {
    ...toRefs(state),
    selectedModel,
    selectModel,
    ensureModelSelection,
    queueComposer,
    reuseJob,
    resetComposer,
    refreshLastQueued,
    applyTodos,
    fetchSchedules,
    saveSchedule,
    liveWorkers,
    servedModels,
    fetchJobs,
    fetchStatus,
    fetchModels,
    refresh,
    setStatusFilter,
    enqueue,
    cancel,
    closeFailed,
    setLanePaused,
  }
})
