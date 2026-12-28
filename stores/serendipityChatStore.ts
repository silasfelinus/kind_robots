import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  observeChatTiming,
  interruptChatTiming,
  observeAutomaticSpeechStart,
  startChatTiming,
  type ChatTiming,
  type ChatTimingStage,
} from '@/utils/serendipityChatTiming'
import type { SerendipityChatMode } from '@/utils/serendipityChatPreset'
import {
  chatFailureLine,
  chatReceiptAccessible,
  chatPollDelay,
  chatReceiptGone,
  chatReceiptReadPath,
  isChatWait,
  SERENDIPITY_CHAT_WAIT_MS,
  type AcceptedChatReceipt,
  type ChatWait,
} from '@/utils/serendipityChatReceipt'

type EarlierQuickTurn = {
  id: number
  mode: SerendipityChatMode
  createdAt: string
  status: string
  message: string
  reply: string | null
}

type Models = Partial<Record<SerendipityChatMode, string | null>>
type ChatRequest = {
  mode: SerendipityChatMode
  message: string
  requestId: string
}
type ChatJob = {
  id: number
  userId: number
  provider: string
  model: string
  status: string
  missedPendingDeadline?: boolean
  result?: { text?: unknown } | null
  error?: string | null
  preview?: unknown
}

export const useSerendipityChatStore = defineStore('serendipityChat', () => {
  const user = useUserStore()
  const allowed = computed(
    () => user.isLoggedIn && (user.isAdmin || user.isFamily),
  )
  const canUseMature = computed(
    () => allowed.value && user.showMature && !user.isMaturityRestricted,
  )
  const mode = ref<SerendipityChatMode>('standard')
  const models = ref<Models>({})
  const quickHistory = ref<EarlierQuickTurn[]>([])
  const quickHistoryBefore = ref<number | null>(null)
  const quickHistoryLoading = ref(false)
  const quickHistoryError = ref('')
  let historyGeneration = 0

  const activeModel = computed(() => models.value[mode.value] ?? null)
  const loading = ref(false)
  const busy = ref(false)
  const pending = ref<ChatRequest | null>(null)
  const accepted = ref<AcceptedChatReceipt | null>(null)
  const reply = ref('')
  const preview = ref('')
  const phase = ref<
    'idle' | 'sending' | 'delivered' | 'seen' | 'typing' | 'replied'
  >('idle')
  const replyId = ref<number | null>(null)
  const status = ref('')
  const error = ref('')
  const timing = ref<ChatTiming | null>(null)
  const waitingOn = ref<ChatWait | null>(null)
  const waitedMs = ref(0)
  let generation = 0

  function preference(value?: SerendipityChatMode): SerendipityChatMode {
    const accountId = user.user?.id
    if (!accountId || !canUseMature.value || !import.meta.client)
      return 'standard'
    try {
      const key = 'serendipity:chat-mode:' + accountId
      if (value) window.localStorage.setItem(key, value)
      return window.localStorage.getItem(key) === 'mature'
        ? 'mature'
        : 'standard'
    } catch {
      return value ?? 'standard'
    }
  }

  function clear() {
    generation++
    mode.value = 'standard'
    models.value = {}
    loading.value = false
    busy.value = false
    pending.value = null
    accepted.value = null
    reply.value = ''
    preview.value = ''
    phase.value = 'idle'
    replyId.value = null
    status.value = ''
    error.value = ''
    timing.value = null
    waitingOn.value = null
    waitedMs.value = 0
  }

  function current(
    turn: number,
    accountId: number,
    requested?: SerendipityChatMode,
  ) {
    return (
      turn === generation &&
      user.user?.id === accountId &&
      allowed.value &&
      (requested !== 'mature' || canUseMature.value)
    )
  }

  async function refresh() {
    clear()
    const accountId = user.user?.id
    if (!accountId || !allowed.value) return
    mode.value = preference()
    const turn = generation
    loading.value = true
    try {
      const response = await performFetch<{
        userId: number
        models: Models
        active?: Omit<AcceptedChatReceipt, 'accountId'> | null
      }>('/api/serendipity/chat', { cache: 'no-store', redirect: 'error' })
      if (!current(turn, accountId)) return
      if (
        !response.success ||
        response.data?.userId !== accountId ||
        !response.data.models
      )
        throw new Error('Chat models unavailable.')
      models.value = {
        standard: response.data.models.standard ?? null,
        ...(canUseMature.value
          ? { mature: response.data.models.mature ?? null }
          : {}),
      }
      if (!canUseMature.value) mode.value = 'standard'
      const active = response.data.active
      if (
        active &&
        Number.isSafeInteger(active.jobId) &&
        active.jobId > 0 &&
        typeof active.message === 'string' &&
        (active.mode === 'standard' ||
          (active.mode === 'mature' && canUseMature.value))
      ) {
        mode.value = active.mode
        accepted.value = { ...active, accountId }
      }
    } catch {
      if (current(turn, accountId)) error.value = 'Could not load chat models.'
    } finally {
      if (current(turn, accountId)) loading.value = false
    }
  }

  function selectMode(next: SerendipityChatMode) {
    if (
      busy.value ||
      pending.value ||
      accepted.value ||
      !allowed.value ||
      (next === 'mature' && !canUseMature.value)
    )
      return
    mode.value = next
    preference(next)
    reply.value = ''
    preview.value = ''
    phase.value = 'idle'
    replyId.value = null
    error.value = ''
    status.value = ''
    timing.value = null
  }

  function matches(
    job: ChatJob | undefined,
    accountId: number,
    model: string,
    id?: number,
  ): job is ChatJob {
    return (
      !!job &&
      Number.isSafeInteger(job.id) &&
      job.id > 0 &&
      (id === undefined || job.id === id) &&
      job.userId === accountId &&
      job.provider === 'ollama' &&
      job.model === model
    )
  }

  function observeTiming(jobId: number, stage: ChatTimingStage) {
    if (!timing.value || !allowed.value) return
    timing.value = observeChatTiming(
      timing.value,
      jobId,
      stage,
      performance.now(),
    )
  }

  function recordSpeechStart(jobId: number, automatic: boolean) {
    if (
      !timing.value ||
      !allowed.value ||
      replyId.value !== jobId ||
      (mode.value === 'mature' && !canUseMature.value)
    )
      return
    timing.value = observeAutomaticSpeechStart(
      timing.value,
      jobId,
      performance.now(),
      automatic,
    )
  }

  async function submit(text = '') {
    const accountId = user.user?.id
    const receipt = accepted.value
    const model = receipt?.model ?? activeModel.value
    const requestedMode = receipt?.mode ?? mode.value
    if (
      !accountId ||
      !allowed.value ||
      !model ||
      busy.value ||
      loading.value ||
      (requestedMode === 'mature' && !canUseMature.value) ||
      (receipt &&
        !chatReceiptAccessible(receipt, accountId, canUseMature.value))
    )
      return false
    if (!receipt && !pending.value) {
      const message = text.trim()
      if (!message || message.length > 2000) return false
      pending.value = {
        mode: requestedMode,
        message,
        requestId: crypto.randomUUID(),
      }
      timing.value = startChatTiming(pending.value.requestId, performance.now())
    } else if (timing.value) {
      timing.value = interruptChatTiming(timing.value)
    }
    const batch = pending.value
    const turn = ++generation
    const isCurrent = () => current(turn, accountId, requestedMode)
    busy.value = true
    reply.value = ''
    preview.value = ''
    phase.value = receipt ? 'delivered' : 'sending'
    replyId.value = null
    error.value = ''
    status.value = receipt
      ? 'Recovering accepted reply…'
      : 'Submitting private chat turn…'
    try {
      let active = receipt
      let job: ChatJob | undefined
      if (!active) {
        if (!batch) return false
        const response = await performFetch<{ job: ChatJob }>(
          '/api/serendipity/chat',
          {
            method: 'POST',
            body: JSON.stringify(batch),
            cache: 'no-store',
            redirect: 'error',
          },
          1,
        )
        if (!isCurrent()) return false
        if (
          !response.success ||
          !matches(response.data?.job, accountId, model)
        ) {
          error.value =
            response.status && response.status >= 400 && response.status < 500
              ? response.message || 'Chat request rejected.'
              : 'Submission not confirmed. Retry the same request to recover its receipt.'
          return false
        }
        job = response.data.job
        active = {
          jobId: job.id,
          accountId,
          model,
          mode: batch.mode,
          message: batch.message,
        }
        accepted.value = active
        observeTiming(job.id, 'receipt')
        pending.value = null
      }
      const path = chatReceiptReadPath(active)
      const followingSince = Date.now()
      const deadline = followingSince + SERENDIPITY_CHAT_WAIT_MS + 15_000
      while (isCurrent()) {
        if (job?.status === 'PENDING' && job.missedPendingDeadline) {
          accepted.value = null
          status.value = ''
          error.value = chatFailureLine('deadline')
          return false
        }
        if (job?.status === 'CLAIMED') {
          observeTiming(job.id, 'workerObserved')
          preview.value =
            typeof job.preview === 'string' && job.preview.length <= 8192
              ? job.preview
              : ''
          phase.value = typeof job.preview === 'string' ? 'typing' : 'seen'
        } else if (job?.status === 'PENDING') {
          preview.value = ''
          phase.value = 'delivered'
        }
        if (job?.status === 'DONE') {
          accepted.value = null
          if (typeof job.result?.text !== 'string' || !job.result.text.trim()) {
            error.value =
              'The model got stuck thinking and never answered. Send it again.'
            return false
          }
          observeTiming(job.id, 'text')
          reply.value = job.result.text
          replyId.value = job.id
          phase.value = 'replied'
          status.value = 'Reply received.'
          return true
        }
        if (job && job.status !== 'PENDING' && job.status !== 'CLAIMED') {
          accepted.value = null
          error.value =
            job.status === 'CANCELLED'
              ? 'That message was cancelled.'
              : chatFailureLine(job.error)
          return false
        }
        status.value =
          job?.status === 'CLAIMED'
            ? phase.value === 'typing'
              ? 'Generating reply…'
              : 'Worker picked up your text.'
            : job
              ? 'Waiting for local text worker…'
              : 'Recovering accepted reply…'
        if (Date.now() >= deadline) {
          error.value =
            'Reply wait expired. Resume the original receipt without resubmitting.'
          return false
        }
        waitedMs.value = Date.now() - followingSince
        const delay = chatPollDelay(job?.status, waitedMs.value)
        if (job) await new Promise((resolve) => setTimeout(resolve, delay))
        if (!isCurrent()) return false
        const next = await performFetch<{
          job: ChatJob
          waitingOn?: unknown
        }>(path, {
          cache: 'no-store',
          redirect: 'error',
        })
        if (!isCurrent()) return false
        if (!next.success) {
          if (chatReceiptGone(next.status)) {
            accepted.value = null
            error.value = 'Chat receipt is no longer accessible.'
            return false
          }
          if (next.status === 401) {
            error.value =
              'Session unavailable. The accepted receipt has been retained.'
            return false
          }
          await new Promise((resolve) => setTimeout(resolve, 1100))
          continue
        }
        if (!matches(next.data?.job, accountId, active.model, active.jobId)) {
          error.value = 'Chat receipt did not match the submitted job.'
          return false
        }
        job = next.data.job
        waitingOn.value = isChatWait(next.data.waitingOn)
          ? next.data.waitingOn
          : null
      }
      return false
    } catch {
      if (isCurrent())
        error.value = accepted.value
          ? 'Reply delivery unavailable. Resume the accepted receipt.'
          : 'Submission unconfirmed. Retry the same request.'
      return false
    } finally {
      if (isCurrent()) {
        busy.value = false
        preview.value = ''
        waitingOn.value = null
        waitedMs.value = 0
        if (phase.value === 'typing') phase.value = 'seen'
      }
    }
  }

  function stopFollowing() {
    if (timing.value) timing.value = interruptChatTiming(timing.value)
    generation++
    busy.value = false
    preview.value = ''
    waitingOn.value = null
    waitedMs.value = 0
    if (phase.value === 'typing') phase.value = 'seen'
    status.value = accepted.value
      ? 'Stopped following. Resume the same receipt when ready.'
      : 'Stopped following. An unconfirmed request can be retried safely.'
  }

  async function cancelAccepted() {
    const receipt = accepted.value
    const accountId = user.user?.id
    if (!receipt || !accountId || receipt.accountId !== accountId) return false
    stopFollowing()
    const turn = generation
    const response = await performFetch<{ job: ChatJob }>(
      '/api/text-jobs/' + receipt.jobId + '/cancel',
      { method: 'POST', cache: 'no-store', redirect: 'error' },
      1,
    )
    if (turn !== generation || accepted.value !== receipt) return false
    if (!response.success && !chatReceiptGone(response.status)) {
      error.value = 'Could not cancel that message. Try again.'
      return false
    }
    accepted.value = null
    phase.value = 'idle'
    timing.value = null
    error.value = ''
    status.value = 'Message cancelled.'
    return true
  }

  function discardPending() {
    if (busy.value || accepted.value) return
    pending.value = null
    preview.value = ''
    phase.value = 'idle'
    timing.value = null
    error.value = ''
    status.value =
      'Unconfirmed request discarded locally; check the queue before repeating.'
  }

  function resetQuickHistory() {
    historyGeneration++
    quickHistory.value = []
    quickHistoryBefore.value = null
    quickHistoryLoading.value = false
    quickHistoryError.value = ''
  }

  async function loadQuickHistory(reset = true) {
    if (reset) resetQuickHistory()
    const account = user.user?.id
    const before = quickHistoryBefore.value
    if (
      !account ||
      !allowed.value ||
      quickHistoryLoading.value ||
      (!reset && !before)
    )
      return
    const generation = ++historyGeneration
    const currentHistory = () =>
      generation === historyGeneration &&
      account === user.user?.id &&
      allowed.value
    quickHistoryLoading.value = true
    quickHistoryError.value = ''
    try {
      const response = await performFetch<{
        turns: EarlierQuickTurn[]
        nextBefore: number | null
      }>(
        '/api/serendipity/chat/history' + (before ? '?before=' + before : ''),
        { cache: 'no-store', redirect: 'error' },
      )
      if (!currentHistory()) return
      if (!response.success || !Array.isArray(response.data?.turns)) {
        quickHistoryError.value = 'Could not load earlier quick messages.'
        return
      }
      const seen = new Set(quickHistory.value.map((turn) => turn.id))
      quickHistory.value = [
        ...quickHistory.value,
        ...response.data.turns.filter(
          (turn) =>
            !seen.has(turn.id) &&
            (turn.mode === 'standard' ||
              (turn.mode === 'mature' && canUseMature.value)),
        ),
      ]
      quickHistoryBefore.value = response.data.nextBefore
    } catch {
      if (currentHistory())
        quickHistoryError.value = 'Could not load earlier quick messages.'
    } finally {
      if (currentHistory()) quickHistoryLoading.value = false
    }
  }

  watch(
    () => [user.user?.id, allowed.value, canUseMature.value],
    () => {
      clear()
      resetQuickHistory()
    },
    {
      flush: 'sync',
    },
  )

  return {
    mode,
    canUseMature,
    models,
    activeModel,
    loading,
    busy,
    pending,
    accepted,
    reply,
    preview,
    phase,
    replyId,
    status,
    error,
    timing,
    waitingOn,
    waitedMs,
    recordSpeechStart,
    refresh,
    clear,
    selectMode,
    submit,
    stopFollowing,
    cancelAccepted,
    discardPending,
    quickHistory,
    quickHistoryBefore,
    quickHistoryLoading,
    quickHistoryError,
    loadQuickHistory,
  }
})
