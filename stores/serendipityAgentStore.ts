import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  createAgentBatch,
  validateAgentReceipt,
  type AgentBatch,
  type AgentDraft,
  type AgentReceipt,
} from '@/utils/serendipitySubmission'

type AgentOrder = {
  id: number
  title: string
  priority: 'HIGH' | 'NORMAL' | 'LOW'
  dueDate: string | null
  projectId: number | null
  destination?: 'conductor' | null
}

type AgentRun = {
  state: 'STARTED' | 'UNCONFIRMED' | 'DONE' | 'FAILED'
  startedAt: string
  stoppedAt: string | null
}

type AgentQueue = {
  userId: number
  kind: 'agent' | 'human'
  count: number
  dispatchEnabled?: boolean
  todos: AgentOrder[]
  activeRuns?: { id: number; title: string; run: AgentRun | null }[]
  recentDone?: {
    id: number
    title: string
    updatedAt: string | null
    run?: AgentRun | null
  }[]
}

export const useSerendipityAgentStore = defineStore('serendipityAgent', () => {
  const user = useUserStore()
  const queue = ref<AgentQueue | null>(null)
  const loading = ref(false)
  const error = ref('')
  const humanQueue = ref<AgentQueue | null>(null)
  const humanLoading = ref(false)
  const humanError = ref('')
  let generation = 0
  let readGeneration = 0
  let humanReadGeneration = 0
  const pending = ref<AgentBatch | null>(null)
  const submitting = ref(false)
  const receipt = ref<AgentReceipt | null>(null)
  const submissionError = ref('')
  let pendingOwner: number | null = null

  function clear() {
    generation++
    readGeneration++
    humanReadGeneration++
    pending.value = null
    pendingOwner = null
    receipt.value = null
    submitting.value = false
    submissionError.value = ''
    queue.value = null
    loading.value = false
    error.value = ''
    humanQueue.value = null
    humanLoading.value = false
    humanError.value = ''
  }

  async function refresh() {
    const readSession = ++readGeneration
    queue.value = null
    loading.value = false
    error.value = ''
    const accountId = user.user?.id
    if (!user.isLoggedIn || !accountId || !(user.isAdmin || user.isFamily))
      return
    const session = generation
    loading.value = true
    try {
      const response = await performFetch<AgentQueue>(
        '/api/serendipity/todos',
        {
          cache: 'no-store',
          redirect: 'error',
        },
      )
      if (
        session !== generation ||
        readSession !== readGeneration ||
        user.user?.id !== accountId ||
        !user.isLoggedIn ||
        !(user.isAdmin || user.isFamily)
      )
        return
      const data = response.data
      if (
        !response.success ||
        !data ||
        data.userId !== accountId ||
        data.kind !== 'agent' ||
        !Number.isSafeInteger(data.count) ||
        data.count < 0 ||
        !Array.isArray(data.todos) ||
        data.todos.length > 20 ||
        (data.activeRuns !== undefined &&
          (!Array.isArray(data.activeRuns) || data.activeRuns.length > 5)) ||
        (data.recentDone !== undefined &&
          (!Array.isArray(data.recentDone) || data.recentDone.length > 5))
      ) {
        throw new Error('Agent queue unavailable.')
      }
      queue.value = data
    } catch {
      if (session === generation && readSession === readGeneration)
        error.value = 'Could not load your agent work queue.'
    } finally {
      if (session === generation && readSession === readGeneration)
        loading.value = false
    }
  }

  async function refreshHuman() {
    const request = ++humanReadGeneration
    const account = user.user?.id
    humanQueue.value = null
    humanError.value = ''
    humanLoading.value = false
    if (!user.isLoggedIn || !account || !(user.isAdmin || user.isFamily)) return
    const session = generation
    const current = () =>
      session === generation &&
      request === humanReadGeneration &&
      user.user?.id === account &&
      user.isLoggedIn &&
      (user.isAdmin || user.isFamily)
    humanLoading.value = true
    try {
      const response = await performFetch<AgentQueue>(
        '/api/serendipity/todos?kind=human',
        {
          cache: 'no-store',
          redirect: 'error',
        },
      )
      if (!current()) return
      const data = response.data
      if (
        !response.success ||
        data?.userId !== account ||
        data.kind !== 'human' ||
        !Number.isSafeInteger(data.count) ||
        data.count < 0 ||
        !Array.isArray(data.todos) ||
        data.todos.length > 20
      )
        throw new Error('Human queue unavailable.')
      humanQueue.value = data
    } catch {
      if (current()) humanError.value = 'Could not load your human tasks.'
    } finally {
      if (current()) humanLoading.value = false
    }
  }

  async function submit(drafts: AgentDraft[]) {
    if (submitting.value) return false
    const accountId = user.user?.id
    if (!user.isLoggedIn || !accountId || !(user.isAdmin || user.isFamily))
      return false
    if (pending.value && pendingOwner !== accountId) {
      clear()
      return false
    }
    if (!pending.value) {
      if (
        queue.value?.userId !== accountId ||
        queue.value.dispatchEnabled !== true
      ) {
        submissionError.value = 'Agent dispatch is not enabled on this server.'
        return false
      }
      try {
        pending.value = createAgentBatch(crypto.randomUUID(), drafts)
        pendingOwner = accountId
        receipt.value = null
      } catch (error) {
        submissionError.value =
          error instanceof Error ? error.message : 'Invalid work orders.'
        return false
      }
    }
    const batch = pending.value
    if (!batch) return false
    const session = generation
    submitting.value = true
    submissionError.value = ''
    try {
      const response = await performFetch<AgentReceipt>(
        '/api/serendipity/todos',
        {
          method: 'POST',
          body: JSON.stringify(batch),
          cache: 'no-store',
          redirect: 'error',
        },
        1,
      )
      if (
        session !== generation ||
        user.user?.id !== accountId ||
        !user.isLoggedIn ||
        !(user.isAdmin || user.isFamily)
      )
        return false
      const verified = response.success
        ? validateAgentReceipt(response.data, accountId, batch)
        : null
      if (!verified) {
        submissionError.value =
          'Submission not confirmed. Retry this exact batch to recover its receipt; do not create a new request.'
        return false
      }
      receipt.value = verified
      pending.value = null
      pendingOwner = null
      void refresh()
      return true
    } catch {
      if (session === generation)
        submissionError.value =
          'Submission not confirmed. Retry the same batch.'
      return false
    } finally {
      if (session === generation) submitting.value = false
    }
  }

  return {
    queue,
    loading,
    error,
    refresh,
    humanQueue,
    humanLoading,
    humanError,
    refreshHuman,
    clear,
    pending,
    submitting,
    receipt,
    submissionError,
    submit,
  }
})
