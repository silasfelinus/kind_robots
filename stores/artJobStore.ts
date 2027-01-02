// /stores/artJobStore.ts
import { defineStore } from 'pinia'
import { computed, reactive, toRefs } from 'vue'
import type { ArtImage, ArtJob, Prisma } from '~/prisma/generated/prisma/client'
import { performFetch } from '@/stores/utils'
import type { GalleryMaturityFilter } from '@/stores/artCollectionBrowseStore'
import { resolveArtImageSource } from '~/utils/artImageSource'
import type { ArtImageSource } from '~/utils/artImageSource'
import {
  artJobImageVersion,
  artJobPublicImageSrc,
  staleOverwriteImageIds,
} from '~/utils/artJobFields'

import {
  normalizeQueueLayout,
  normalizeQueuePanelSize,
  type QueuePanel,
  type QueuePanelSize,
  type QueuePanelSizeState,
  type QueuePanelState,
} from '~/utils/artQueueLayout'
import type { ChatArtDelay } from '~/utils/chatArtDelay'

export type ArtJobStatus =
  'PENDING' | 'RUNNING' | 'DONE' | 'FAILED' | 'CANCELLED'

export type ArtJobRetryMode = 'NEW_OUTPUT' | 'OVERWRITE'

export type ArtCallHold = {
  protectArt: { protected: boolean; by: string | null; at: string | null }
  chat?: { held: boolean; by: string | null; until: string | null }
  delay?: ChatArtDelay
  call: {
    id: number
    status: string
    createdAt: string
    connectedAt: string | null
    caller: string
  } | null
  canProtect: boolean
}

export type ArtJobOverrides = {
  promptString?: string | null
  negativePrompt?: string | null
  width?: number | null
  height?: number | null
  steps?: number | null
  cfg?: number | null
  guidance?: number | null
  denoise?: number | null
  seed?: number | null
  sampler?: string | null
  scheduler?: string | null
  checkpoint?: string | null
  // Repoint the selected style LoRA (server skips required/base LoRAs). Lets the
  // editor fix a job whose stored lora_name no longer matches ComfyUI's list.
  loraName?: string | null
  loraStrength?: number | null
}

export type ArtFeedbackSource = 'CURATOR' | 'HUMAN'
export type ArtFeedbackVerdict = 'PROMOTE' | 'REVISE' | 'REJECT'

export type ArtJobFeedback = Prisma.JsonObject & {
  source: ArtFeedbackSource
  verdict: ArtFeedbackVerdict
  score: number | null
  summary: string | null
  reasons: string[]
  tags: string[]
  rubricKey: string | null
  createdAt: string
  userId: number | null
}

export type ArtJobCuration = Prisma.JsonObject & {
  curator?: ArtJobFeedback
  human?: ArtJobFeedback
  history?: ArtJobFeedback[]
}

export type ArtJobRetry = Prisma.JsonObject & {
  mode?: ArtJobRetryMode
  sourceJobId?: number | null
  rootJobId?: number | null
  targetArtImageId?: number | null
  archivedArtImageId?: number | null
  refreshSeed?: boolean
  requestedAt?: string
  completedAt?: string
}

export type ArtJobPayload = Prisma.JsonObject & {
  curation?: ArtJobCuration
  retry?: ArtJobRetry
}

export type ArtJobRecord = ArtJob & {
  payload: ArtJobPayload
}

export type SubmitArtFeedbackInput = {
  source: ArtFeedbackSource
  verdict: ArtFeedbackVerdict
  score?: number | null
  summary?: string | null
  reasons?: string[]
  tags?: string[]
  rubricKey?: string | null
}

export type BulkReenqueueResult = {
  requestedCount: number
  queuedCount: number
  failedCount: number
  sourceJobIds: number[]
  queuedSourceJobIds: number[]
  failedSourceJobIds: number[]
  createdJobIds: number[]
  refreshSeed: boolean
}

export type QueueStats = {
  windowHours: number
  since: string
  queueDepth: Record<string, number>
  windowThroughput: Record<string, number>
  oldestPending:
    | (Pick<ArtJob, 'id' | 'engine' | 'projectSlug'> & {
        createdAt: string
        ageSeconds: number
      })
    | null
  staleRunningCount: number
  staleRunning: Array<
    Pick<ArtJob, 'id' | 'engine' | 'attempts' | 'claimedBy' | 'projectSlug'> & {
      claimedAt: string | null
    }
  >
  recentFailed: Array<
    Pick<ArtJob, 'id' | 'engine' | 'attempts' | 'error' | 'projectSlug'> & {
      updatedAt: string | null
    }
  >
  imagesCreatedInWindow: number
  imagesByServer: Array<{ serverName: string | null; count: number }>
}

export type UptimeSample = {
  checkedAt: string
  ok: boolean
  status: string
  latencyMs: number | null
  source: string
}

export type ServerUptime = {
  serverId: number
  title: string
  serverType: string
  isActive: boolean
  lastStatus: string
  lastCheckedAt: string | null
  windowHours: number
  reportSource?: 'relay' | 'all'
  sampleCount: number
  okCount: number
  uptimePct: number | null
  avgLatencyMs: number | null
  samples: UptimeSample[]
}

export type ArtJobPagination = {
  page: number
  pageSize: number
  totalCount: number
  pageCount: number
  hasPreviousPage: boolean
  hasNextPage: boolean
}

type ArtJobState = {
  stats: QueueStats | null
  uptime: ServerUptime[]
  jobs: ArtJobRecord[]
  runningJobs: ArtJobRecord[]
  queuePanels: QueuePanelState
  queuePanelSizes: QueuePanelSizeState
  trainerJobs: ArtJobRecord[]
  imageSrcById: Record<number, string>
  imageInfoById: Record<number, ArtImageSource>
  // ArtImage id -> the job updatedAt the cached bytes came from. An OVERWRITE
  // retry replaces the bytes of an EXISTING ArtImage row and deletes the freshly
  // uploaded one (see server/api/art/queue/[id]/complete.post.ts), so the id is
  // a stable key for changing content. Caching on id alone made a re-render look
  // like it never happened: the job row appeared in the queue browser with the
  // pre-overwrite thumbnail, for the rest of the session.
  imageVersionById: Record<number, string>
  loadingImageIds: number[]
  /**
   * `${id}:${version}` pairs whose fetch already failed. A failed load records
   * no version, so without this every caller that retries on falsy -- or any
   * effect that re-runs when `loadingImageIds` changes -- refetches forever.
   */
  failedImageKeys: string[]
  jobStatusFilter: ArtJobStatus | 'ALL'
  jobMaturityFilter: GalleryMaturityFilter
  focusedJobId: number | null
  jobPage: number
  jobPageSize: number
  jobTotalCount: number
  jobPageCount: number
  jobHasPreviousPage: boolean
  jobHasNextPage: boolean
  loadingStats: boolean
  loadingUptime: boolean
  loadingJobs: boolean
  loadingTrainerJobs: boolean
  retryingJobIds: number[]
  editingJobIds: number[]
  reenqueueingFailedJobs: boolean
  queuePaused: boolean
  queuePausedBy: string | null
  togglingQueuePause: boolean
  callHold: ArtCallHold | null
  updatingCallHold: boolean
  error: string | null
  windowHours: number
}

export type { QueuePanel } from '~/utils/artQueueLayout'

const DEFAULT_JOB_PAGE_SIZE = 20
const RUNNING_JOB_LIMIT = 10
const QUEUE_PANELS_STORAGE_KEY = 'kr.queuePanels'
const DEFAULT_QUEUE_LAYOUT = normalizeQueueLayout(null)
const QUEUE_BADGE_POLL_MS = 60_000
const ACTIVE_JOB_STATUSES = ['PENDING', 'RUNNING', 'FAILED'] as const
const MAX_JOB_PAGE_SIZE = 100

function normalizePageSize(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_JOB_PAGE_SIZE
  return Math.min(Math.max(Math.floor(value), 1), MAX_JOB_PAGE_SIZE)
}

export const useArtJobStore = defineStore('artJobStore', () => {
  const state = reactive<ArtJobState>({
    stats: null,
    uptime: [],
    jobs: [],
    runningJobs: [],
    queuePanels: { ...DEFAULT_QUEUE_LAYOUT.panels },
    queuePanelSizes: { ...DEFAULT_QUEUE_LAYOUT.sizes },
    trainerJobs: [],
    imageSrcById: {},
    imageInfoById: {},
    imageVersionById: {},
    loadingImageIds: [],
    failedImageKeys: [],
    jobStatusFilter: 'PENDING',
    jobMaturityFilter: 'all',
    focusedJobId: null,
    jobPage: 1,
    jobPageSize: DEFAULT_JOB_PAGE_SIZE,
    jobTotalCount: 0,
    jobPageCount: 1,
    jobHasPreviousPage: false,
    jobHasNextPage: false,
    loadingStats: false,
    loadingUptime: false,
    loadingJobs: false,
    loadingTrainerJobs: false,
    retryingJobIds: [],
    editingJobIds: [],
    reenqueueingFailedJobs: false,
    queuePaused: false,
    queuePausedBy: null,
    togglingQueuePause: false,
    callHold: null,
    updatingCallHold: false,
    error: null,
    windowHours: 24,
  })

  let queueBadgeTimer: ReturnType<typeof setInterval> | null = null
  let jobsGeneration = 0
  let runningJobsGeneration = 0

  const activeJobCounts = computed(() => {
    const depth = state.stats?.queueDepth ?? {}
    return {
      PENDING: depth.PENDING ?? 0,
      RUNNING: depth.RUNNING ?? 0,
      FAILED: depth.FAILED ?? 0,
    }
  })

  const activeJobCount = computed(() =>
    ACTIVE_JOB_STATUSES.reduce(
      (total, status) => total + activeJobCounts.value[status],
      0,
    ),
  )

  function cachePublicImageUrls(jobs: ArtJobRecord[]): void {
    for (const job of jobs) {
      if (typeof job.artImageId !== 'number') continue
      const src = artJobPublicImageSrc(job)
      if (!src) {
        // Re-marked mature or private since it was cached: the anonymous file
        // url is refused now, so keeping it renders a blank frame.
        const cached = state.imageSrcById[job.artImageId]
        if (cached?.startsWith(`/api/art/images/${job.artImageId}/file`)) {
          state.imageSrcById[job.artImageId] = ''
          state.imageVersionById[job.artImageId] = ''
        }
        continue
      }

      const info = resolveArtImageSource({ imagePath: src, fileType: 'webp' })
      state.imageSrcById[job.artImageId] = src
      state.imageInfoById[job.artImageId] = info
      state.imageVersionById[job.artImageId] = artJobImageVersion(job)
    }
  }

  async function fetchQueueControl(): Promise<void> {
    const res = await performFetch<{
      paused: boolean
      pausedBy: string | null
    }>('/api/art/queue/control', { method: 'GET' })
    if (res.success && res.data) {
      state.queuePaused = res.data.paused
      state.queuePausedBy = res.data.pausedBy ?? null
    }
    await fetchCallHold()
  }

  async function fetchCallHold(): Promise<void> {
    const res = await performFetch<ArtCallHold>('/api/chat-calls/hold', {
      method: 'GET',
      cache: 'no-store',
    })
    state.callHold = res.success && res.data ? res.data : null
  }

  async function setProtectArt(on: boolean): Promise<boolean> {
    if (state.updatingCallHold) return false
    state.updatingCallHold = true
    try {
      const res = await performFetch<ArtCallHold>(
        '/api/chat-calls/protect-art',
        { method: 'POST', body: JSON.stringify({ protected: on }) },
      )
      if (res.success && res.data) {
        state.callHold = res.data
        return true
      }
      state.error = res.message || 'Could not change Protect art.'
      return false
    } finally {
      state.updatingCallHold = false
    }
  }

  async function setArtDelay(minutes: number): Promise<boolean> {
    if (state.updatingCallHold) return false
    state.updatingCallHold = true
    try {
      const res = await performFetch<ArtCallHold>('/api/chat-calls/art-delay', {
        method: 'POST',
        body: JSON.stringify({ minutes }),
      })
      if (res.success && res.data) {
        state.callHold = res.data
        return true
      }
      state.error = res.message || 'Could not change the art delay.'
      return false
    } finally {
      state.updatingCallHold = false
    }
  }

  async function endVoiceCall(): Promise<boolean> {
    if (state.updatingCallHold) return false
    state.updatingCallHold = true
    try {
      const res = await performFetch<ArtCallHold>('/api/chat-calls/hold', {
        method: 'DELETE',
      })
      if (res.success && res.data) {
        state.callHold = res.data
        return true
      }
      state.error = res.message || 'Could not end the voice call.'
      return false
    } finally {
      state.updatingCallHold = false
    }
  }

  async function setQueuePaused(paused: boolean): Promise<boolean> {
    if (state.togglingQueuePause) return false
    state.togglingQueuePause = true
    try {
      const res = await performFetch<{
        paused: boolean
        pausedBy: string | null
      }>('/api/art/queue/control', {
        method: 'POST',
        body: JSON.stringify({ paused }),
      })
      if (res.success && res.data) {
        state.queuePaused = res.data.paused
        state.queuePausedBy = res.data.pausedBy ?? null
        return true
      }
      state.error = res.message || 'Failed to update queue pause state.'
      return false
    } finally {
      state.togglingQueuePause = false
    }
  }

  async function fetchStats(options: { quiet?: boolean } = {}): Promise<void> {
    if (!options.quiet) state.loadingStats = true
    try {
      const res = await performFetch<QueueStats>(
        `/api/art/queue/stats?window=${state.windowHours}&summary=true`,
        { method: 'GET' },
        1,
        30_000,
      )
      if (res.success && res.data) {
        state.stats = res.data
      } else if (!res.success && !options.quiet) {
        state.error = res.message || 'Failed to load stats.'
      }
    } finally {
      if (!options.quiet) state.loadingStats = false
    }
  }

  // Quiet: the header badge must never flash the /artjob page's loading state
  // or overwrite its error banner with a background poll's failure.
  function startQueueBadgePolling(): void {
    if (!import.meta.client || queueBadgeTimer) return
    void fetchStats({ quiet: true })
    queueBadgeTimer = setInterval(() => {
      if (document.hidden) return
      void fetchStats({ quiet: true })
    }, QUEUE_BADGE_POLL_MS)
  }

  function stopQueueBadgePolling(): void {
    if (!queueBadgeTimer) return
    clearInterval(queueBadgeTimer)
    queueBadgeTimer = null
  }

  async function fetchUptime(): Promise<void> {
    state.loadingUptime = true
    try {
      const res = await performFetch<{ servers: ServerUptime[] }>(
        `/api/server/uptime?window=${state.windowHours}`,
      )
      if (res.success && res.data) {
        state.uptime = res.data.servers
      } else if (!res.success) {
        state.error = res.message || 'Failed to load uptime.'
      }
    } finally {
      state.loadingUptime = false
    }
  }

  /**
   * Drop the cached bytes of an ArtImage an OVERWRITE retry has just replaced.
   *
   * ONLY WHEN THE BYTES ACTUALLY MOVED -- staleOverwriteImageIds holds that
   * rule and is asserted directly. This used to clear unconditionally for every
   * DONE+OVERWRITE job in the payload, and fetchJobs IS the queue's live poll,
   * so every 15 seconds each probe card on the page had its loaded image thrown
   * away and refetched. The whole visible page is OVERWRITE work (a LoRA probe
   * overwrites its resource's preview in place), so the effect was every card
   * blinking back to "Loading preview" on a timer with no new render anywhere
   * near it. Silas, 2026-09-18: "still getting artqueue elements refreshing
   * even between new artimage creations."
   *
   * This survived the watchEffect fix because it is not a loop at all: the
   * refetch is the correct response to a cache the poll had just emptied.
   */
  function completedOverwriteIds(jobs: ArtJobRecord[]): number[] {
    const ids = staleOverwriteImageIds(jobs, state.imageVersionById)

    for (const id of ids) {
      delete state.imageSrcById[id]
      state.failedImageKeys = state.failedImageKeys.filter(
        (key) => !key.startsWith(`${id}:`),
      )
      delete state.imageInfoById[id]
      // Not `delete`: the lint ratchet counts @typescript-eslint/no-dynamic-delete
      // and blocks any net increase. Clearing the version to '' is equivalent
      // here — loadJobImage only trusts the cache on an exact version match, and
      // '' never matches a real `?v=` string.
      state.imageVersionById[id] = ''
    }

    return ids
  }

  function applyPagination(pagination: ArtJobPagination): void {
    state.jobPage = pagination.page
    state.jobPageSize = pagination.pageSize
    state.jobTotalCount = pagination.totalCount
    state.jobPageCount = pagination.pageCount
    state.jobHasPreviousPage = pagination.hasPreviousPage
    state.jobHasNextPage = pagination.hasNextPage
  }

  async function fetchRunningJobs(): Promise<void> {
    const generation = ++runningJobsGeneration
    const params = new URLSearchParams({
      status: 'RUNNING',
      page: '1',
      pageSize: String(RUNNING_JOB_LIMIT),
    })
    if (state.jobMaturityFilter !== 'all')
      params.set('maturity', state.jobMaturityFilter)

    const res = await performFetch<{ jobs: ArtJobRecord[] }>(
      `/api/art/queue?${params.toString()}`,
    )
    if (generation !== runningJobsGeneration) return
    if (res.success && res.data) {
      state.runningJobs = res.data.jobs
      cachePublicImageUrls(res.data.jobs)
    }
  }

  // Read a second page without changing the queue's active filter or pager.
  async function fetchDonePage(page: number) {
    const params = new URLSearchParams({
      status: 'DONE',
      page: String(page),
      view: 'gallery',
      pageSize: '40',
    })
    if (state.jobMaturityFilter !== 'all')
      params.set('maturity', state.jobMaturityFilter)

    const res = await performFetch<{
      jobs: ArtJobRecord[]
      hasNextPage: boolean
    }>(`/api/art/queue?${params.toString()}`)
    if (!res.success || !res.data) throw new Error('Failed to load Done jobs.')
    cachePublicImageUrls(res.data.jobs)
    return res.data
  }

  function applyQueueLayout(value: unknown): void {
    const { panels, sizes } = normalizeQueueLayout(value)
    state.queuePanels = panels
    state.queuePanelSizes = sizes
  }

  function loadQueuePanels(): void {
    if (!import.meta.client) return
    try {
      const stored = localStorage.getItem(QUEUE_PANELS_STORAGE_KEY)
      applyQueueLayout(stored ? JSON.parse(stored) : null)
    } catch {
      applyQueueLayout(null)
    }
  }

  function saveQueueLayout(): void {
    if (!import.meta.client) return
    try {
      localStorage.setItem(
        QUEUE_PANELS_STORAGE_KEY,
        JSON.stringify({ ...state.queuePanels, ...state.queuePanelSizes }),
      )
    } catch {
      // Storage can be unavailable (private mode); the choice still applies.
    }
  }

  function setQueuePanelOpen(
    panel: QueuePanel,
    open: boolean,
    options: { persist?: boolean } = {},
  ): void {
    state.queuePanels = { ...state.queuePanels, [panel]: open }
    if (options.persist !== false) saveQueueLayout()
  }

  function setQueuePanelSize(key: QueuePanelSize, value: number): void {
    state.queuePanelSizes = {
      ...state.queuePanelSizes,
      [key]: normalizeQueuePanelSize(key, value),
    }
    saveQueueLayout()
  }

  function resetQueueLayout(): void {
    applyQueueLayout(null)
    saveQueueLayout()
  }

  async function fetchJobs(
    status: ArtJobStatus | 'ALL' = state.jobStatusFilter,
    page?: number,
  ): Promise<void> {
    const generation = ++jobsGeneration
    const statusChanged = status !== state.jobStatusFilter
    state.jobStatusFilter = status
    state.jobPage = statusChanged
      ? 1
      : Math.max(Math.floor(page ?? state.jobPage), 1)
    state.loadingJobs = true

    if (state.focusedJobId === null) void fetchRunningJobs()
    else {
      runningJobsGeneration += 1
      state.runningJobs = []
    }

    try {
      const params = new URLSearchParams({
        page: String(state.jobPage),
        pageSize: String(state.jobPageSize),
      })
      if (status !== 'ALL') params.set('status', status)
      if (state.jobMaturityFilter !== 'all')
        params.set('maturity', state.jobMaturityFilter)
      if (state.focusedJobId !== null)
        params.set('jobId', String(state.focusedJobId))

      const res = await performFetch<{
        jobs: ArtJobRecord[]
        pagination: ArtJobPagination
      }>(`/api/art/queue?${params.toString()}`)

      if (generation !== jobsGeneration) return

      if (res.success && res.data) {
        completedOverwriteIds(res.data.jobs)
        state.jobs = res.data.jobs
        cachePublicImageUrls(res.data.jobs)
        applyPagination(res.data.pagination)
      } else if (!res.success) {
        state.error = res.message || 'Failed to load jobs.'
      }
    } finally {
      if (generation === jobsGeneration) state.loadingJobs = false
    }
  }

  function focusJob(jobId: number | null): void {
    state.focusedJobId = jobId
  }

  async function setJobPage(page: number): Promise<void> {
    const next = Math.min(Math.max(Math.floor(page), 1), state.jobPageCount)
    if (next === state.jobPage && state.jobs.length) return
    await fetchJobs(state.jobStatusFilter, next)
  }

  async function setJobMaturityFilter(
    maturity: GalleryMaturityFilter,
  ): Promise<void> {
    if (maturity === state.jobMaturityFilter) return
    state.jobMaturityFilter = maturity
    state.jobPage = 1
    await fetchJobs(state.jobStatusFilter, 1)
  }

  async function setJobPageSize(pageSize: number): Promise<void> {
    state.jobPageSize = normalizePageSize(pageSize)
    state.jobPage = 1
    await fetchJobs(state.jobStatusFilter, 1)
  }

  async function fetchTrainerJobs(): Promise<void> {
    state.loadingTrainerJobs = true
    try {
      const res = await performFetch<{ jobs: ArtJobRecord[] }>(
        '/api/art/queue?status=DONE&limit=200',
      )
      if (res.success && res.data) {
        completedOverwriteIds(res.data.jobs)
        // Every finished render is reviewable. This used to require a CURATOR
        // verdict, which meant a vision model had to score the image before a
        // human was allowed to see it -- so removing that model would have left
        // this panel permanently empty. Art quality is a human call; the panel
        // shows finished renders and the component splits them into
        // "Needs feedback" vs "Reviewed" on the presence of a HUMAN verdict.
        state.trainerJobs = res.data.jobs.filter((job) => {
          return typeof job.artImageId === 'number'
        })
        cachePublicImageUrls(state.trainerJobs)
      } else if (!res.success) {
        state.error = res.message || 'Failed to load curated jobs.'
      }
    } finally {
      state.loadingTrainerJobs = false
    }
  }

  async function loadJobImage(
    id: number,
    version = '',
    includeMature = false,
  ): Promise<boolean> {
    if (!Number.isInteger(id) || id <= 0) return false
    // Only trust the cache when it holds the same version of this ArtImage.
    // Overwrites mutate an id's bytes in place, so an id-only check pins the
    // stale render permanently.
    if (state.imageSrcById[id] && state.imageVersionById[id] === version) {
      return true
    }
    if (state.loadingImageIds.includes(id)) return false
    // Already failed at this exact version: do not ask again. The server's
    // answer is not going to change until the job or the viewer does, and both
    // of those change `version` or clear this entry.
    const failureKey = `${id}:${version}:${includeMature ? '1' : '0'}`
    if (state.failedImageKeys.includes(failureKey)) return false

    state.loadingImageIds = [...state.loadingImageIds, id]
    try {
      const params = new URLSearchParams({ includeImageData: 'true' })
      if (includeMature) params.set('showMature', 'true')
      const res = await performFetch<ArtImage>(
        `/api/art/image/${id}?${params.toString()}`,
        { method: 'GET' },
        1,
        30_000,
      )
      if (res.success && res.data) {
        const info = resolveArtImageSource(res.data)
        state.imageInfoById[id] = info
        state.imageVersionById[id] = version
        if (info.src) state.imageSrcById[id] = info.src
        state.failedImageKeys = state.failedImageKeys.filter(
          (key) => !key.startsWith(`${id}:${version}:`),
        )
        if (info.src) return true
      }

      state.failedImageKeys = [...state.failedImageKeys, failureKey]
      if (!res.success) {
        state.error = res.message || `Failed to load ArtImage ${id}.`
      }
      return false
    } finally {
      state.loadingImageIds = state.loadingImageIds.filter(
        (imageId) => imageId !== id,
      )
    }
  }

  function replaceJob(updated: ArtJobRecord): void {
    const jobIndex = state.jobs.findIndex((job) => job.id === updated.id)
    if (jobIndex >= 0) state.jobs[jobIndex] = updated

    const runningIndex = state.runningJobs.findIndex(
      (job) => job.id === updated.id,
    )
    if (runningIndex >= 0) state.runningJobs[runningIndex] = updated

    const trainerIndex = state.trainerJobs.findIndex(
      (job) => job.id === updated.id,
    )
    if (trainerIndex >= 0) state.trainerJobs[trainerIndex] = updated
  }

  async function refreshMutationViews(): Promise<void> {
    await Promise.all([
      fetchJobs(),
      fetchStats(),
      ...(state.trainerJobs.length ? [fetchTrainerJobs()] : []),
    ])
  }

  async function submitFeedback(
    id: number,
    input: SubmitArtFeedbackInput,
  ): Promise<boolean> {
    const res = await performFetch<{ job: ArtJobRecord }>(
      `/api/art/queue/${id}/feedback`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    )

    if (res.success && res.data?.job) {
      replaceJob(res.data.job)
      return true
    }

    state.error = res.message || `Failed to save feedback for job ${id}.`
    return false
  }

  async function requeueJob(id: number): Promise<boolean> {
    const res = await performFetch(`/api/art/queue/${id}/requeue`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
    if (res.success) {
      await refreshMutationViews()
      return true
    }
    state.error = res.message || `Failed to requeue job ${id}.`
    return false
  }

  async function cancelJob(id: number): Promise<boolean> {
    const res = await performFetch(`/api/art/queue/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
    if (res.success) {
      await refreshMutationViews()
      return true
    }
    state.error = res.message || `Failed to cancel job ${id}.`
    return false
  }

  async function editJob(
    id: number,
    options: {
      refreshSeed?: boolean
      preset?: string | null
      overrides?: ArtJobOverrides | null
    },
  ): Promise<boolean> {
    if (state.editingJobIds.includes(id)) return false
    state.editingJobIds = [...state.editingJobIds, id]

    try {
      const res = await performFetch<{ job: ArtJobRecord }>(
        `/api/art/queue/${id}/edit`,
        {
          method: 'POST',
          body: JSON.stringify(options),
        },
      )

      if (res.success && res.data?.job) {
        await Promise.all([fetchJobs(), fetchStats()])
        return true
      }

      state.error = res.message || `Failed to edit job ${id}.`
      return false
    } finally {
      state.editingJobIds = state.editingJobIds.filter((jobId) => jobId !== id)
    }
  }

  async function reenqueueJob(
    id: number,
    mode: ArtJobRetryMode = 'NEW_OUTPUT',
    options?: {
      refreshSeed?: boolean
      preset?: string | null
      overrides?: ArtJobOverrides | null
    },
  ): Promise<number | null> {
    if (state.retryingJobIds.includes(id)) return null
    state.retryingJobIds = [...state.retryingJobIds, id]

    try {
      const res = await performFetch<{
        job: ArtJobRecord
        mode: ArtJobRetryMode
        targetArtImageId: number | null
      }>(`/api/art/queue/${id}/reenqueue`, {
        method: 'POST',
        body: JSON.stringify({
          mode,
          refreshSeed: options?.refreshSeed ?? true,
          ...(options?.preset ? { preset: options.preset } : {}),
          ...(options?.overrides ? { overrides: options.overrides } : {}),
        }),
      })

      if (res.success && res.data?.job) {
        await refreshMutationViews()
        return res.data.job.id
      }

      state.error = res.message || `Failed to re-enqueue job ${id}.`
      return null
    } finally {
      state.retryingJobIds = state.retryingJobIds.filter(
        (jobId) => jobId !== id,
      )
    }
  }

  async function reenqueueFailedJobs(): Promise<BulkReenqueueResult | null> {
    if (state.reenqueueingFailedJobs) return null
    state.reenqueueingFailedJobs = true
    state.error = null

    try {
      const res = await performFetch<BulkReenqueueResult>(
        '/api/art/queue/reenqueue-failed',
        {
          method: 'POST',
          body: JSON.stringify({ refreshSeed: true }),
        },
      )

      if (res.success && res.data) {
        await refreshMutationViews()
        return res.data
      }

      state.error = res.message || 'Failed to re-enqueue failed jobs.'
      return null
    } finally {
      state.reenqueueingFailedJobs = false
    }
  }

  async function refreshAll(): Promise<void> {
    state.error = null
    await Promise.all([
      fetchStats(),
      fetchUptime(),
      fetchJobs(),
      fetchQueueControl(),
    ])
  }

  function setWindow(hours: number): void {
    state.windowHours = hours
  }

  return {
    ...toRefs(state),
    activeJobCounts,
    activeJobCount,
    cachePublicImageUrls,
    fetchStats,
    startQueueBadgePolling,
    stopQueueBadgePolling,
    fetchUptime,
    fetchJobs,
    fetchDonePage,
    fetchRunningJobs,
    loadQueuePanels,
    setQueuePanelOpen,
    setQueuePanelSize,
    resetQueueLayout,
    focusJob,
    setJobPage,
    setJobPageSize,
    setJobMaturityFilter,
    fetchTrainerJobs,
    loadJobImage,
    submitFeedback,
    requeueJob,
    cancelJob,
    editJob,
    reenqueueJob,
    reenqueueFailedJobs,
    fetchQueueControl,
    fetchCallHold,
    setProtectArt,
    setArtDelay,
    endVoiceCall,
    setQueuePaused,
    refreshAll,
    setWindow,
  }
})
