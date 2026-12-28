import { computed, onScopeDispose, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import type {
  WorkRunView,
  WorkStepsResponse,
} from '@/utils/serendipityWorkSteps'

type WorkScope = { userId: number; threadId: number } | null
const active = (run: WorkRunView | null) =>
  run?.state === 'planning' || run?.state === 'active'

/** Fresh server copies only; an in-flight response is scoped to the exact
 * account, role/partner eligibility and thread that created its request. */
export function useCompanionWorkSteps(scope: () => WorkScope) {
  const run = ref<WorkRunView | null>(null)
  const saving = ref(false)
  const error = ref('')
  const working = computed(() => active(run.value))
  let epoch = 0
  let revision = 0
  let poll: ReturnType<typeof setTimeout> | undefined
  let retry: { requestId: string; content: string } | null = null

  const key = () => {
    const value = scope()
    return value ? value.userId + ':' + value.threadId : ''
  }
  function fence() {
    const at = epoch
    const who = key()
    return () => at === epoch && who !== '' && key() === who
  }
  function reset() {
    epoch++
    clearTimeout(poll)
    retry = null
    run.value = null
    saving.value = false
    error.value = ''
  }
  const url = (threadId: number) =>
    '/api/chat-threads/' + threadId + '/work-steps'
  async function load() {
    const target = scope()
    if (!target) return
    const isCurrent = fence()
    const requestRevision = ++revision
    const response = await performFetch<WorkStepsResponse>(
      url(target.threadId),
      { cache: 'no-store', redirect: 'error' },
    )
    if (!isCurrent() || requestRevision !== revision || saving.value) return
    if (
      !response.success ||
      response.data?.userId !== target.userId ||
      response.data.threadId !== target.threadId
    ) {
      // A failed refresh must never keep a now-private receipt visible.
      run.value = null
      return
    }
    run.value = response.data.run
    if (working.value) poll = setTimeout(() => void load(), 5_000)
  }
  async function start(content: string) {
    const target = scope()
    if (!target || saving.value || !content.trim()) return false
    if (!retry || retry.content !== content)
      retry = { content, requestId: crypto.randomUUID() }
    const isCurrent = fence()
    const requestRevision = ++revision
    clearTimeout(poll)
    saving.value = true
    error.value = ''
    try {
      const response = await performFetch<WorkStepsResponse>(
        url(target.threadId),
        {
          method: 'POST',
          body: JSON.stringify(retry),
          cache: 'no-store',
          redirect: 'error',
        },
      )
      if (!isCurrent() || requestRevision !== revision) return false
      if (
        !response.success ||
        response.data?.userId !== target.userId ||
        response.data.threadId !== target.threadId ||
        !response.data.run
      ) {
        error.value =
          typeof response.message === 'string'
            ? response.message
            : 'Could not start the work request.'
        if (working.value) poll = setTimeout(() => void load(), 5_000)
        return false
      }
      retry = null
      run.value = response.data.run
      if (working.value) poll = setTimeout(() => void load(), 5_000)
      return true
    } finally {
      if (isCurrent()) saving.value = false
    }
  }
  watch(
    key,
    () => {
      reset()
      if (typeof window !== 'undefined' && scope()) void load()
    },
    { immediate: true, flush: 'sync' },
  )
  onScopeDispose(reset)
  return { run, saving, working, error, start }
}
