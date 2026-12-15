import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import type { SerendipityChatMode } from '@/utils/serendipityChatPreset'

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
  result?: { text?: unknown } | null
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
  const activeModel = computed(() => models.value[mode.value] ?? null)
  const loading = ref(false)
  const busy = ref(false)
  const pending = ref<ChatRequest | null>(null)
  const reply = ref('')
  const replyId = ref<number | null>(null)
  const status = ref('')
  const error = ref('')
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
    reply.value = ''
    replyId.value = null
    status.value = ''
    error.value = ''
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
      const response = await performFetch<{ userId: number; models: Models }>(
        '/api/serendipity/chat',
        { cache: 'no-store', redirect: 'error' },
      )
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
      !allowed.value ||
      (next === 'mature' && !canUseMature.value)
    )
      return
    mode.value = next
    preference(next)
    reply.value = ''
    replyId.value = null
    error.value = ''
    status.value = ''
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

  async function submit(text = '') {
    const accountId = user.user?.id
    const model = activeModel.value
    if (
      !accountId ||
      !allowed.value ||
      !model ||
      busy.value ||
      loading.value ||
      (mode.value === 'mature' && !canUseMature.value)
    )
      return false
    if (!pending.value) {
      const message = text.trim()
      if (!message || message.length > 2000) return false
      pending.value = {
        mode: mode.value,
        message,
        requestId: crypto.randomUUID(),
      }
    }
    const batch = pending.value
    const turn = ++generation
    busy.value = true
    reply.value = ''
    replyId.value = null
    error.value = ''
    status.value = 'Submitting private chat turn…'
    try {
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
      if (!current(turn, accountId, batch.mode)) return false
      if (!response.success || !matches(response.data?.job, accountId, model)) {
        error.value =
          response.status && response.status >= 400 && response.status < 500
            ? response.message || 'Chat request rejected.'
            : 'Submission not confirmed. Retry the same request to recover its receipt.'
        return false
      }
      let job = response.data.job
      pending.value = null
      const deadline = Date.now() + 135_000
      while (current(turn, accountId, batch.mode)) {
        if (job.status === 'DONE') {
          if (typeof job.result?.text !== 'string' || !job.result.text.trim()) {
            error.value = 'Chat job returned no text.'
            return false
          }
          reply.value = job.result.text
          replyId.value = job.id
          status.value = 'Reply received.'
          return true
        }
        if (job.status !== 'PENDING' && job.status !== 'CLAIMED') {
          error.value = 'Chat job did not complete.'
          return false
        }
        status.value =
          job.status === 'CLAIMED'
            ? 'Generating reply…'
            : 'Waiting for local text worker…'
        if (Date.now() >= deadline) {
          error.value =
            'Chat receipt accepted, but reply delivery timed out. Do not resend automatically.'
          return false
        }
        await new Promise((resolve) => setTimeout(resolve, 1100))
        if (!current(turn, accountId, batch.mode)) return false
        const next = await performFetch<{ job: ChatJob }>(
          '/api/serendipity/chat?jobId=' + job.id,
          { cache: 'no-store', redirect: 'error' },
        )
        if (!current(turn, accountId, batch.mode)) return false
        if (!next.success) {
          if (
            next.status === 401 ||
            next.status === 403 ||
            next.status === 404
          ) {
            error.value = 'Chat receipt is no longer accessible.'
            return false
          }
          continue
        }
        if (!matches(next.data?.job, accountId, model, job.id)) {
          error.value = 'Chat receipt did not match the submitted job.'
          return false
        }
        job = next.data.job
      }
      return false
    } catch {
      if (current(turn, accountId, batch.mode))
        error.value = pending.value
          ? 'Submission unconfirmed. Retry the same request.'
          : 'Reply delivery unavailable.'
      return false
    } finally {
      if (current(turn, accountId, batch.mode)) busy.value = false
    }
  }

  function stopFollowing() {
    generation++
    busy.value = false
    status.value = 'Stopped following. An accepted local job may still finish.'
  }

  function discardPending() {
    if (busy.value) return
    pending.value = null
    error.value = ''
    status.value =
      'Unconfirmed request discarded locally; check the queue before repeating.'
  }

  return {
    mode,
    canUseMature,
    models,
    activeModel,
    loading,
    busy,
    pending,
    reply,
    replyId,
    status,
    error,
    refresh,
    clear,
    selectMode,
    submit,
    stopFollowing,
    discardPending,
  }
})
