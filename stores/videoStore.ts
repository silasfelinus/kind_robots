// /stores/videoStore.ts
//
// Front-end store for the video generator page. Enqueues an image-to-video
// ArtJob (engine: 'ltx' | 'wan') via /api/video/generate, polls /api/art/queue/:id
// until the home relay renders + completes it, then resolves the finished
// ArtImage into a playable video src. Mirrors the enqueue → poll → resolve
// pattern in stores/artStore.ts, kept standalone so the video page has a small,
// focused surface.
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import {
  clearPendingVideoReceipt,
  readPendingVideoReceipt,
  savePendingVideoReceipt,
} from '@/utils/videoReceiptStorage'
import { reactive, computed, ref, watch } from 'vue'
import type { ArtImage } from '~/prisma/generated/prisma/client'
import { performFetch } from '@/stores/utils'
import { resolveArtImageSource } from '@/utils/artImageSource'
import type {
  RecentArtJobImage,
  RecentArtFilter,
} from '@/utils/recentArtImages'
import type { VideoGeneratorJobSummary } from '@/server/utils/videoGeneratorJobs'
import { artJobRetryNotice } from '@/utils/artJobRetryNotice'
import {
  privateVideoInput,
  type PrivateVideoPreset,
  type PrivateVideoRetryDraft,
} from '@/utils/serendipityVideo'
import type { LoraPick } from '@/utils/loraSelection'
import type { WanVideoMode } from '@/utils/videoModelResources'
import type {
  VideoEngine,
  VideoOutputFormat,
  VideoPresetId,
} from '@/utils/videoPresets'

export type VideoJobStatus = 'idle' | 'queued' | 'rendering' | 'done' | 'error'

export interface GenerateVideoParams {
  engine: VideoEngine
  presetId?: VideoPresetId | null
  promptString: string
  negativePrompt?: string
  firstImageBase64: string
  secondImageBase64?: string | null
  durationSeconds: number
  fps: number
  loop: boolean
  width: number
  height: number
  seed?: number | null
  loras?: LoraPick[]
  videoWanMode?: WanVideoMode
  videoCheckpointResourceId?: number | null
  videoLowCheckpointResourceId?: number | null
  outputFormat: VideoOutputFormat
  renderScale?: number | null
  latentUpscaleModel?: string | null
  refineSampler?: string | null
  refineSigmas?: string | null
  timeoutSeconds?: number | null
  isPublic?: boolean
  isMature?: boolean
  designer?: string | null
  projectSlug?: string | null
}

export type VideoStudioSettings = {
  engine: VideoEngine
  videoPresetId: VideoPresetId | ''
  outputFormat: VideoOutputFormat
  wanMode: WanVideoMode
  prompt: string
  negativePrompt: string
  isMature: boolean
  isPublic: boolean
  durationSeconds: number
  fps: number
  loop: boolean
  width: number
  height: number
  renderScale: number
  seedInput: number | string
  latentUpscaleModel: string | null
  refineSampler: string | null
  refineSigmas: string | null
  videoCheckpointResourceId: number | null
  videoLowCheckpointResourceId: number | null
  loraPicks: LoraPick[]
  recentArtFilter: RecentArtFilter
}

const SETTINGS_STORAGE_KEY = 'kindrobots.video-studio.settings.v1'

type QueuedJob = {
  id: number
  status: 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED' | 'CANCELLED'
  artImageId?: number | null
  error?: string | null
  attempts?: number | null
}

const POLL_MS = 5_000

async function blobUrlToDataUrl(src: string): Promise<string> {
  const response = await fetch(src, { credentials: 'include' })
  if (!response.ok) throw new Error(`Image file returned ${response.status}.`)
  const blob = await response.blob()
  if (!blob.type.startsWith('image/')) {
    throw new Error('The stored file is not an image.')
  }
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

const IMAGE_CLIP_TYPES = new Set(['webp', 'gif'])

export function isImageClipFileType(
  fileType: string | null | undefined,
): boolean {
  return IMAGE_CLIP_TYPES.has((fileType || '').toLowerCase())
}

function artImageToVideoSrc(image: ArtImage | null | undefined): string {
  if (!image) return ''
  const fileType = (image.fileType || 'mp4').toLowerCase()
  const raw = (image.imageData || '').trim()
  const mime = isImageClipFileType(fileType)
    ? `image/${fileType}`
    : `video/${fileType === 'webm' ? 'webm' : 'mp4'}`

  if (raw) {
    if (raw.startsWith('data:')) return raw
    if (!raw.startsWith('/') && !raw.startsWith('http')) {
      return `data:${mime};base64,${raw}`
    }
  }

  const path = (image.imagePath || image.path || '').trim()
  if (!path) return ''
  if (path.startsWith('http') || path.startsWith('data:')) return path
  if (path.startsWith('/')) return path
  return `/${path}`
}

export const useVideoStore = defineStore('videoStore', () => {
  const userStore = useUserStore()
  const state = reactive({
    status: 'idle' as VideoJobStatus,
    jobId: null as number | null,
    videoSrc: '',
    fileType: '',
    artImageId: null as number | null,
    message: '',
    error: '',
    attemptError: '',
    attempts: 0,
    loop: true,
  })

  const recentArt = reactive({
    items: [] as RecentArtJobImage[],
    loading: false,
    loadingFrameId: null as number | null,
    requestId: 0,
    error: '',
  })

  const history = reactive({
    jobs: [] as VideoGeneratorJobSummary[],
    selectedJobId: null as number | null,
    loading: false,
    actionId: null as number | null,
    error: '',
    notice: '',
    page: 1,
    pageCount: 1,
    totalCount: 0,
  })

  const activeAccount = computed(() =>
    userStore.isLoggedIn ? (userStore.user?.id ?? null) : null,
  )
  const pendingReceipts = reactive(new Map<number, string>())
  const submittingAccounts = reactive(new Set<number>())
  const submissionInFlight = computed(
    () =>
      activeAccount.value !== null &&
      submittingAccounts.has(activeAccount.value),
  )
  const pendingSubmissionKey = computed(() =>
    activeAccount.value === null
      ? ''
      : (pendingReceipts.get(activeAccount.value) ?? ''),
  )
  const recoveringSubmission = ref(false)
  const submissionMissing = ref(false)
  const submissionMessage = ref('')
  let accountRevision = 0

  function restorePendingReceipt(account: number): void {
    if (!import.meta.client || pendingReceipts.has(account)) return
    try {
      const key = readPendingVideoReceipt(window.sessionStorage, account)
      if (key) pendingReceipts.set(account, key)
    } catch {
      // A submission must still pass the storage preflight below.
    }
  }

  function persistPendingReceipt(account: number, key: string): boolean {
    if (!import.meta.client) return false
    try {
      if (!savePendingVideoReceipt(window.sessionStorage, account, key)) {
        restorePendingReceipt(account)
        return false
      }
      pendingReceipts.set(account, key)
      return true
    } catch {
      return false
    }
  }

  function forgetPendingReceipt(account: number, key: string): boolean {
    if (pendingReceipts.get(account) !== key || !import.meta.client)
      return false
    try {
      if (!clearPendingVideoReceipt(window.sessionStorage, account, key))
        return false
      pendingReceipts.delete(account)
      return true
    } catch {
      return false
    }
  }

  const selectedJob = computed(
    () => history.jobs.find((job) => job.id === history.selectedJobId) ?? null,
  )
  const hasActiveJobs = computed(() =>
    history.jobs.some(
      (job) => job.status === 'PENDING' || job.status === 'RUNNING',
    ),
  )

  const isBusy = computed(
    () => state.status === 'queued' || state.status === 'rendering',
  )

  const resultIsImage = computed(() => isImageClipFileType(state.fileType))

  function loadStudioSettings(): VideoStudioSettings | null {
    if (!import.meta.client) return null
    try {
      const value = window.localStorage.getItem(SETTINGS_STORAGE_KEY)
      if (!value) return null
      const parsed: unknown = JSON.parse(value)
      return parsed && typeof parsed === 'object'
        ? (parsed as VideoStudioSettings)
        : null
    } catch {
      return null
    }
  }

  function rememberStudioSettings(settings: VideoStudioSettings): void {
    if (!import.meta.client) return
    try {
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(settings),
      )
    } catch {
      // Private browsing and storage quotas must not block creating videos.
    }
  }

  function reset(): void {
    state.status = 'idle'
    state.jobId = null
    state.videoSrc = ''
    state.fileType = ''
    state.artImageId = null
    state.message = ''
    state.error = ''
    state.attemptError = ''
    state.attempts = 0
  }

  watch(
    activeAccount,
    (account) => {
      accountRevision += 1
      reset()
      history.jobs = []
      history.selectedJobId = null
      history.loading = false
      history.actionId = null
      history.error = ''
      history.notice = ''
      history.page = 1
      history.pageCount = 1
      history.totalCount = 0
      recentArt.requestId += 1
      recentArt.items = []
      recentArt.loading = false
      recentArt.loadingFrameId = null
      recentArt.error = ''
      recoveringSubmission.value = false
      submissionMissing.value = false
      submissionMessage.value = ''
      if (account !== null) restorePendingReceipt(account)
    },
    { immediate: true, flush: 'sync' },
  )

  async function enqueue(
    params: GenerateVideoParams,
    requestKey: string,
    privateStudio: boolean,
  ) {
    const body = {
      requestKey,
      engine: params.engine,
      presetId: params.presetId ?? undefined,
      promptString: params.promptString,
      negativePrompt: params.negativePrompt ?? '',
      firstImageBase64: params.firstImageBase64,
      secondImageBase64: params.secondImageBase64 ?? undefined,
      durationSeconds: params.durationSeconds,
      fps: params.fps,
      loop: params.loop,
      width: params.width,
      height: params.height,
      seed: params.seed ?? undefined,
      loras: params.loras?.length
        ? params.loras.map((lora) => ({
            resourceId: lora.resourceId,
            strength: lora.strength,
          }))
        : undefined,
      videoWanMode: params.videoWanMode ?? undefined,
      videoCheckpointResourceId: params.videoCheckpointResourceId ?? undefined,
      videoLowCheckpointResourceId:
        params.videoLowCheckpointResourceId ?? undefined,
      outputFormat: params.outputFormat,
      renderScale: params.renderScale ?? undefined,
      latentUpscaleModel: params.latentUpscaleModel ?? undefined,
      refineSampler: params.refineSampler ?? undefined,
      refineSigmas: params.refineSigmas ?? undefined,
      timeoutSeconds: params.timeoutSeconds ?? undefined,
      isPublic: params.isPublic ?? true,
      isMature: params.isMature ?? false,
      designer: params.designer ?? undefined,
      projectSlug: params.projectSlug ?? undefined,
    }

    if (privateStudio) {
      return await performFetch<{ jobId: number; status: string }>(
        '/api/serendipity/video',
        {
          method: 'POST',
          body: JSON.stringify({
            requestKey,
            promptString: params.promptString,
            presetId: params.presetId,
            firstImageBase64: params.firstImageBase64,
            isMature: params.isMature,
          }),
        },
        1,
        60_000,
      )
    }
    return await performFetch<{ jobId: number; status: string }>(
      '/api/video/generate',
      { method: 'POST', body: JSON.stringify(body) },
      1,
      60_000,
    )
  }

  // `res.success` is false for BOTH "job not started yet" and "the status
  // fetch itself failed" (performFetch never throws -- a network blip, an
  // expired session's 401, the store-wide circuit breaker being open, or a
  // genuine 404 all collapse to the same `job: null`). Before this fix, that
  // null fell through to the same "keep polling" path as a genuine
  // PENDING/RUNNING status with no retry cap and no timeout, so a
  // *persistent* fetch failure (e.g. the user's JWT expiring mid-render)
  // looped forever every POLL_MS -- this await never resolved or rejected,
  // so generate()'s own try/catch never ran and the caller was left awaiting
  // indefinitely with nothing surfaced. Caps consecutive failed status
  // checks before giving up, mirroring the sibling fix already applied to
  // artStore.ts's waitForQueuedArtJob and modelBuilderStore.ts's
  // pollAsyncArtJob.
  const MAX_CONSECUTIVE_POLL_FAILURES = 6 // ~30s of failed status checks

  async function waitForJob(
    jobId: number,
    revision: number,
  ): Promise<QueuedJob> {
    let consecutivePollFailures = 0
    while (true) {
      if (revision !== accountRevision) throw new Error('Account changed.')
      const res = await performFetch<{ job: QueuedJob }>(
        `/api/art/queue/${jobId}`,
        { method: 'GET' },
        2,
        20_000,
      )

      if (revision !== accountRevision) throw new Error('Account changed.')
      const job = res.success ? res.data?.job : null

      if (
        job?.status === 'DONE' ||
        job?.status === 'FAILED' ||
        job?.status === 'CANCELLED'
      ) {
        return job
      }

      if (job?.status === 'RUNNING' || job?.status === 'PENDING') {
        consecutivePollFailures = 0
      } else {
        consecutivePollFailures += 1
        if (consecutivePollFailures >= MAX_CONSECUTIVE_POLL_FAILURES) {
          throw new Error(
            `Lost track of video job ${jobId} after ${consecutivePollFailures} failed status checks.`,
          )
        }
      }

      if (state.jobId === jobId) {
        const notice = artJobRetryNotice(job)
        if (notice) {
          state.attempts = notice.attempts
          state.attemptError = notice.error
        }

        if (job?.status === 'RUNNING') {
          state.status = 'rendering'
          state.message = state.attemptError
            ? `Retrying after attempt ${state.attempts} failed — rendering…`
            : 'The studio engine is rendering your clip…'
        } else if (job?.status === 'PENDING') {
          state.status = 'queued'
          state.message = state.attemptError
            ? `Attempt ${state.attempts} failed — waiting for the studio engine to retry…`
            : 'Queued — waiting for the studio engine to pick it up…'
        }
      }

      await sleep(POLL_MS)
    }
  }

  async function loadVideo(artImageId: number): Promise<void> {
    const revision = accountRevision
    const res = await performFetch<ArtImage>(
      `/api/art/image/${artImageId}?includeImageData=true`,
      { method: 'GET' },
      2,
      30_000,
    )

    if (revision !== accountRevision || state.artImageId !== artImageId) {
      return
    }
    if (!res.success || !res.data) {
      throw new Error(`Clip ${artImageId} rendered but could not be loaded.`)
    }
    if (res.data.isMature && !userStore.showMature) return

    state.videoSrc = artImageToVideoSrc(res.data)
    state.fileType = (res.data.fileType || '').toLowerCase()
  }

  async function generate(
    params: GenerateVideoParams,
    privateStudio = false,
  ): Promise<void> {
    const account = activeAccount.value
    if (account === null) return
    restorePendingReceipt(account)
    if (pendingSubmissionKey.value) return
    const revision = accountRevision
    const requestKey = privateStudio
      ? `serendipity-video:${crypto.randomUUID()}`
      : `video-generator:${crypto.randomUUID()}`
    if (!persistPendingReceipt(account, requestKey)) {
      state.status = 'error'
      state.error =
        'Cannot save a recoverable receipt in this tab. No render was submitted.'
      return
    }
    submittingAccounts.add(account)
    submissionMissing.value = false
    submissionMessage.value = 'Submitting one render request…'
    let submittedJobId: number | null = null
    reset()
    state.status = 'queued'
    state.loop = params.loop
    state.message = 'Queuing your clip…'

    try {
      const receipt = await enqueue(params, requestKey, privateStudio).finally(
        () => {
          submittingAccounts.delete(account)
        },
      )
      if (revision !== accountRevision) return
      const jobId = receipt.data?.jobId
      if (
        !receipt.success ||
        typeof jobId !== 'number' ||
        !Number.isSafeInteger(jobId) ||
        jobId <= 0
      ) {
        submissionMessage.value =
          'Submission not confirmed. Check the original receipt before generating again.'
        throw new Error(submissionMessage.value)
      }
      submissionMessage.value = forgetPendingReceipt(account, requestKey)
        ? ''
        : 'Render accepted. Receipt cleanup failed; check the original receipt before submitting again.'
      submittedJobId = jobId
      state.jobId = jobId
      history.selectedJobId = jobId
      await fetchJobs(1)
      if (revision !== accountRevision) return

      const job = await waitForJob(jobId, revision)
      if (revision !== accountRevision) return

      if (job.status !== 'DONE') {
        throw new Error(
          job.error || `Video job ${jobId} ${job.status.toLowerCase()}.`,
        )
      }

      if (
        history.selectedJobId === jobId &&
        typeof job.artImageId === 'number'
      ) {
        state.artImageId = job.artImageId
        await loadVideo(job.artImageId)
      }

      if (revision !== accountRevision) return
      if (history.selectedJobId === jobId) {
        state.status = 'done'
        state.message = 'Clip ready.'
      }
      await fetchJobs(1)
    } catch (err) {
      if (revision !== accountRevision) return
      if (submittedJobId === null || history.selectedJobId === submittedJobId) {
        state.status = 'error'
        state.error = err instanceof Error ? err.message : String(err)
        state.message = ''
      }
      await fetchJobs(1)
    }
  }

  async function generatePrivate(
    promptString: string,
    presetId: PrivateVideoPreset,
    firstImageBase64: string,
    isMature: boolean,
  ): Promise<void> {
    if (!userStore.isAdmin && !userStore.isFamily) return
    if (isMature && !userStore.showMature) return
    const input = privateVideoInput({
      requestKey: 'serendipity-video:00000000-0000-0000-0000-000000000000',
      promptString,
      presetId,
      firstImageBase64,
      isMature,
    })
    await generate(input, true)
  }

  async function loadPrivateRetryDraft(
    id: number,
  ): Promise<PrivateVideoRetryDraft | null> {
    const account = activeAccount.value
    if (
      account === null ||
      (!userStore.isAdmin && !userStore.isFamily) ||
      !history.jobs.some(
        (job) => job.id === id && ['FAILED', 'CANCELLED'].includes(job.status),
      )
    )
      return null
    const revision = accountRevision
    const res = await performFetch<PrivateVideoRetryDraft>(
      '/api/serendipity/video-retry/' + id,
      { method: 'GET', cache: 'no-store', redirect: 'error' },
      1,
      15_000,
    )
    if (
      revision !== accountRevision ||
      !userStore.isLoggedIn ||
      (!userStore.isAdmin && !userStore.isFamily) ||
      !res.success ||
      res.data?.jobId !== id ||
      typeof res.data.requiresReference !== 'boolean' ||
      (res.data.isMature &&
        (!userStore.showMature || userStore.isMaturityRestricted))
    )
      return null
    try {
      privateVideoInput({
        requestKey: 'serendipity-video:00000000-0000-0000-0000-000000000000',
        promptString: res.data.promptString,
        presetId: res.data.presetId,
        firstImageBase64: '',
        isMature: res.data.isMature,
      })
      return res.data
    } catch {
      return null
    }
  }

  async function recoverSubmission(): Promise<void> {
    const account = activeAccount.value
    const requestKey = pendingSubmissionKey.value
    if (
      account === null ||
      !requestKey ||
      recoveringSubmission.value ||
      submissionInFlight.value
    )
      return
    const revision = accountRevision
    recoveringSubmission.value = true
    submissionMissing.value = false
    try {
      const res = await performFetch<{
        jobs: { requestKey: string; jobId: number }[]
      }>(
        '/api/art/queue/lookup',
        { method: 'POST', body: JSON.stringify({ requestKeys: [requestKey] }) },
        1,
        20_000,
      )
      if (revision !== accountRevision) return
      if (!res.success || !Array.isArray(res.data?.jobs)) {
        submissionMessage.value = 'Receipt lookup unavailable. Try again.'
        return
      }
      const receipt = res.data.jobs.find(
        (job) =>
          job.requestKey === requestKey &&
          Number.isSafeInteger(job.jobId) &&
          job.jobId > 0,
      )
      if (!receipt) {
        submissionMissing.value = true
        submissionMessage.value =
          'No receipt found yet. A delayed submission could still appear.'
        return
      }
      submissionMessage.value = forgetPendingReceipt(account, requestKey)
        ? ''
        : 'Render found. Receipt cleanup failed; try checking again.'
      history.selectedJobId = receipt.jobId
      history.notice = `Recovered render #${receipt.jobId}.`
      await fetchJobs(1)
    } catch {
      if (revision === accountRevision) {
        submissionMessage.value = 'Receipt lookup unavailable. Try again.'
      }
    } finally {
      if (revision === accountRevision) recoveringSubmission.value = false
    }
  }

  function dismissPendingSubmission(): void {
    const account = activeAccount.value
    if (
      account === null ||
      !submissionMissing.value ||
      recoveringSubmission.value ||
      submissionInFlight.value
    )
      return
    if (!forgetPendingReceipt(account, pendingSubmissionKey.value)) {
      submissionMessage.value = 'Could not clear the saved receipt. Try again.'
      return
    }
    submissionMissing.value = false
    submissionMessage.value = ''
    history.notice =
      'Unresolved request dismissed. Check history for late jobs.'
  }

  async function displaySelectedJob(): Promise<void> {
    const revision = accountRevision
    const job = selectedJob.value
    if (!job) return
    state.jobId = job.id
    state.attempts = job.attempts
    state.attemptError =
      (job.status === 'PENDING' || job.status === 'RUNNING') && job.attempts > 0
        ? job.error || ''
        : ''
    state.error = job.status === 'FAILED' ? job.error || 'Render failed.' : ''
    state.status =
      job.status === 'DONE'
        ? 'done'
        : job.status === 'RUNNING'
          ? 'rendering'
          : job.status === 'PENDING'
            ? 'queued'
            : 'error'
    state.message =
      job.status === 'DONE'
        ? 'Clip ready.'
        : job.status === 'RUNNING'
          ? 'Rendering on the studio relay…'
          : job.status === 'PENDING'
            ? job.attempts > 0
              ? 'Waiting for the studio relay to retry…'
              : 'Waiting in the studio queue…'
            : job.status === 'CANCELLED'
              ? 'Render cancelled.'
              : ''
    if (job.isMature && !userStore.showMature) {
      state.artImageId = null
      state.videoSrc = ''
      state.fileType = ''
    } else if (job.artImageId && job.status === 'DONE') {
      if (state.artImageId !== job.artImageId || !state.videoSrc) {
        state.videoSrc = ''
        state.artImageId = job.artImageId
        try {
          await loadVideo(job.artImageId)
        } catch (err) {
          if (
            revision === accountRevision &&
            history.selectedJobId === job.id
          ) {
            state.error =
              err instanceof Error ? err.message : 'Unable to load saved clip.'
          }
        }
      }
    } else {
      state.artImageId = null
      state.videoSrc = ''
      state.fileType = ''
    }
  }

  async function fetchJobs(page = history.page): Promise<void> {
    if (history.loading || activeAccount.value === null) return
    restorePendingReceipt(activeAccount.value)
    const revision = accountRevision
    history.loading = true
    history.error = ''
    try {
      const res = await performFetch<{
        jobs: VideoGeneratorJobSummary[]
        page: number
        pageCount: number
        totalCount: number
      }>(`/api/video/jobs?page=${page}`, { method: 'GET' }, 1, 20_000)
      if (revision !== accountRevision) return
      if (!res.success || !res.data) {
        history.error = res.message || 'Cannot load saved video jobs.'
        return
      }
      history.jobs = res.data.jobs
      history.page = res.data.page
      history.pageCount = res.data.pageCount
      history.totalCount = res.data.totalCount
      if (!history.jobs.some((job) => job.id === history.selectedJobId)) {
        history.selectedJobId =
          history.jobs.find(
            (job) => job.status === 'RUNNING' || job.status === 'PENDING',
          )?.id ??
          history.jobs[0]?.id ??
          null
      }
      if (history.selectedJobId !== null) {
        await displaySelectedJob()
      } else {
        reset()
      }
    } catch (err) {
      if (revision === accountRevision) {
        history.error = err instanceof Error ? err.message : String(err)
      }
    } finally {
      if (revision === accountRevision) history.loading = false
    }
  }

  async function selectJob(id: number): Promise<void> {
    if (!history.jobs.some((job) => job.id === id)) return
    history.selectedJobId = id
    state.videoSrc = ''
    state.artImageId = null
    await displaySelectedJob()
  }

  async function cancelPendingVideo(id: number): Promise<boolean> {
    const selected = history.jobs.find((job) => job.id === id)
    if (
      history.actionId !== null ||
      activeAccount.value === null ||
      (!userStore.isAdmin && !userStore.isFamily) ||
      !selected ||
      selected.status !== 'PENDING' ||
      (selected.isMature &&
        (!userStore.showMature || userStore.isMaturityRestricted))
    )
      return false
    const revision = accountRevision
    history.actionId = id
    history.error = ''
    history.notice = ''
    try {
      const result = await performFetch<{ id: number }>(
        `/api/video/jobs/${id}/cancel`,
        { method: 'POST' },
        1,
        20_000,
      )
      if (revision !== accountRevision) return false
      if (!result.success || result.data?.id !== id) {
        history.error = 'Cancellation not confirmed. Refresh the render status.'
        await fetchJobs()
        return false
      }
      history.notice = `Render #${id} cancelled before claim.`
      await fetchJobs()
      return true
    } catch {
      if (revision === accountRevision) {
        history.error = 'Cancellation not confirmed. Refresh the render status.'
        await fetchJobs()
      }
      return false
    } finally {
      if (revision === accountRevision) history.actionId = null
    }
  }

  async function resubmitJob(id: number): Promise<boolean> {
    if (history.actionId !== null || activeAccount.value === null) return false
    const revision = accountRevision
    history.actionId = id
    history.error = ''
    history.notice = ''
    try {
      const res = await performFetch<{ jobId: number }>(
        `/api/video/jobs/${id}/resubmit`,
        { method: 'POST' },
        1,
        60_000,
      )
      if (revision !== accountRevision) return false
      if (!res.success || !res.data?.jobId) {
        history.error = res.message || 'Could not resubmit the saved render.'
        return false
      }
      history.selectedJobId = res.data.jobId
      history.notice = `New render #${res.data.jobId} queued using saved images and settings.`
      await fetchJobs(1)
      return true
    } catch (err) {
      if (revision === accountRevision) {
        history.error = err instanceof Error ? err.message : String(err)
      }
      return false
    } finally {
      if (revision === accountRevision) history.actionId = null
    }
  }

  async function deleteJob(id: number): Promise<boolean> {
    if (history.actionId !== null || activeAccount.value === null) return false
    const revision = accountRevision
    history.actionId = id
    history.error = ''
    history.notice = ''
    try {
      const res = await performFetch<{ id: number }>(
        `/api/video/jobs/${id}`,
        { method: 'DELETE' },
        1,
        30_000,
      )
      if (revision !== accountRevision) return false
      if (!res.success) {
        history.error = res.message || 'Could not remove the saved job.'
        return false
      }
      if (history.selectedJobId === id) history.selectedJobId = null
      history.notice =
        'History entry removed. Finished artwork remains in your gallery.'
      await fetchJobs()
      return true
    } catch (err) {
      if (revision === accountRevision) {
        history.error = err instanceof Error ? err.message : String(err)
      }
      return false
    } finally {
      if (revision === accountRevision) history.actionId = null
    }
  }

  async function fetchRecentArt(filter: RecentArtFilter): Promise<void> {
    const requestId = ++recentArt.requestId
    recentArt.loading = true
    recentArt.error = ''
    recentArt.items = []
    try {
      const res = await performFetch<RecentArtJobImage[]>(
        `/api/art/queue/recent-images?limit=24&filter=${filter}`,
        { method: 'GET' },
        1,
        20_000,
      )
      if (requestId !== recentArt.requestId) return
      if (!res.success || !Array.isArray(res.data)) {
        throw new Error(res.message || 'Recent art could not be loaded.')
      }
      recentArt.items = res.data
    } catch (err) {
      if (requestId === recentArt.requestId) {
        recentArt.error = err instanceof Error ? err.message : String(err)
      }
    } finally {
      if (requestId === recentArt.requestId) recentArt.loading = false
    }
  }

  /**
   * An ArtImage as the data URL the video lanes take for a first frame,
   * with the image's own visibility so a mature still makes a mature clip.
   * Inline bytes when the row has them, otherwise the stored file read back.
   */
  async function loadArtImageFrame(artImageId: number): Promise<{
    dataUrl: string
    isMature: boolean
    isPublic: boolean
  } | null> {
    const revision = accountRevision
    recentArt.loadingFrameId = artImageId
    recentArt.error = ''
    try {
      const res = await performFetch<ArtImage>(
        `/api/art/image/${artImageId}?includeImageData=true&showMature=true`,
        { method: 'GET' },
        2,
        30_000,
      )
      if (revision !== accountRevision) return null
      if (!res.success || !res.data) {
        throw new Error(
          res.message || `Art image ${artImageId} could not be loaded.`,
        )
      }
      const source = resolveArtImageSource(res.data)
      if (source.kind !== 'image' || !source.src) {
        throw new Error(`Art image ${artImageId} is not a still image.`)
      }
      const dataUrl = source.src.startsWith('data:image/')
        ? source.src
        : await blobUrlToDataUrl(source.src)
      if (revision !== accountRevision) return null
      if (res.data.isMature && !userStore.showMature) return null
      return {
        dataUrl,
        isMature: res.data.isMature === true,
        isPublic: res.data.isPublic !== false,
      }
    } catch (err) {
      if (revision === accountRevision) {
        recentArt.error = err instanceof Error ? err.message : String(err)
      }
      return null
    } finally {
      if (revision === accountRevision) recentArt.loadingFrameId = null
    }
  }

  return {
    state,
    recentArt,
    loadStudioSettings,
    rememberStudioSettings,
    history,
    selectedJob,
    hasActiveJobs,
    isBusy,
    resultIsImage,
    reset,
    generate,
    generatePrivate,
    loadPrivateRetryDraft,
    pendingSubmissionKey,
    submissionInFlight,
    recoveringSubmission,
    submissionMissing,
    submissionMessage,
    recoverSubmission,
    dismissPendingSubmission,
    fetchJobs,
    selectJob,
    cancelPendingVideo,
    resubmitJob,
    deleteJob,
    fetchRecentArt,
    loadArtImageFrame,
  }
})
