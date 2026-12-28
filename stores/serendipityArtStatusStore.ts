import { defineStore } from 'pinia'
import { ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { isChatWait, type ChatWait } from '@/utils/serendipityChatReceipt'
import { useUserStore } from '@/stores/userStore'

type ArtStatus = {
  paused: boolean
  held: boolean
  heldUntil: string | null
  /** When the art delay after a companion's text ends, while one runs. */
  delayUntil: string | null
  running: number
  pending: number
  /** Why the home computer can't answer chat right now, if it can't. */
  chatProblem: ChatWait | null
}
type Counts = { queueDepth?: Partial<Record<'PENDING' | 'RUNNING', number>> }

export const useSerendipityArtStatusStore = defineStore(
  'serendipity-art-status',
  () => {
    const user = useUserStore()
    const status = ref<ArtStatus | null>(null)
    const busy = ref(false)
    const unavailable = ref(false)
    const error = ref('')
    const ready = ref(false)
    let generation = 0
    let reader = 0
    let timer: ReturnType<typeof setInterval> | undefined
    let account: number | null = null
    let waiting = false
    let idleSince: number | null = null
    let reading = false

    function active(id: number | null) {
      return (
        id !== null &&
        account === id &&
        user.isAdmin &&
        user.isLoggedIn &&
        user.user?.id === id
      )
    }

    function resetReading() {
      reader++
      status.value = null
      ready.value = false
      idleSince = null
      reading = false
    }

    async function refresh() {
      const id = account
      if (!active(id) || document.hidden || busy.value || reading) return
      reading = true
      const read = ++reader
      const options = { method: 'GET', cache: 'no-store' } as const
      const [control, hold, stats] = await Promise.all([
        performFetch<{ paused: boolean }>('/api/art/queue/control', options),
        performFetch<{
          held: boolean
          until?: string | null
          delayUntil?: string | null
          chatProblem?: unknown
        }>('/api/serendipity/art-hold', options),
        performFetch<Counts>('/api/art/queue/stats?summary=true', options),
      ])
      if (!active(id) || read !== reader || document.hidden) return
      reading = false
      const depth = stats.data?.queueDepth
      const paused = control.data?.paused
      const held = hold.data?.held
      const running = depth?.RUNNING ?? 0
      const pending = depth?.PENDING ?? 0
      if (
        !control.success ||
        !hold.success ||
        typeof held !== 'boolean' ||
        !stats.success ||
        !depth ||
        typeof depth !== 'object' ||
        typeof paused !== 'boolean' ||
        !Number.isSafeInteger(running) ||
        running < 0 ||
        !Number.isSafeInteger(pending) ||
        pending < 0
      ) {
        resetReading()
        unavailable.value = true
        return
      }
      unavailable.value = false
      const problem = hold.data?.chatProblem
      const chatProblem = isChatWait(problem) ? problem : null
      status.value = {
        paused,
        held,
        heldUntil: hold.data?.until ?? null,
        delayUntil: hold.data?.delayUntil ?? null,
        running,
        pending,
        chatProblem,
      }
      if (!held) waiting = false
      const now = Date.now()
      if (held && !paused && running === 0 && !chatProblem) idleSince ??= now
      else idleSince = null
      ready.value = waiting && idleSince !== null && now - idleSince >= 10_000
    }

    // Chat runs on the same GPU between pictures, and the queue's own pause
    // stops chat too, so this holds new art instead of pausing the queue.
    async function toggle() {
      const id = account
      const current = status.value
      if (!active(id) || !current || busy.value || document.hidden) return
      const operation = generation
      const resumeQueue = current.paused
      const held = !current.paused && !current.held
      busy.value = true
      error.value = ''
      resetReading()
      waiting = false
      try {
        if (resumeQueue) {
          const resumed = await performFetch<{ paused: boolean }>(
            '/api/art/queue/control',
            { method: 'POST', body: JSON.stringify({ paused: false }) },
          )
          if (!active(id) || generation !== operation) return
          if (!resumed.success || resumed.data?.paused !== false) {
            error.value =
              'Queue change not confirmed. Check the status before trying again.'
            return
          }
          if (!current.held) return
        }
        const result = await performFetch<{ held: boolean }>(
          '/api/serendipity/art-hold',
          { method: 'POST', body: JSON.stringify({ held }) },
        )
        if (!active(id) || generation !== operation) return
        if (!result.success || result.data?.held !== held) {
          error.value =
            result.status === 409 && result.message
              ? result.message
              : 'Queue change not confirmed. Check the status before trying again.'
          return
        }
        waiting = held
      } finally {
        if (active(id) && generation === operation) {
          busy.value = false
          void refresh()
        }
      }
    }

    function visibilityChanged() {
      if (document.hidden) resetReading()
      else void refresh()
    }

    function stop() {
      generation++
      account = null
      waiting = false
      resetReading()
      busy.value = false
      unavailable.value = false
      error.value = ''
      if (timer !== undefined) clearInterval(timer)
      timer = undefined
      if (typeof document !== 'undefined')
        document.removeEventListener('visibilitychange', visibilityChanged)
    }

    function start() {
      const id = user.user?.id
      if (
        typeof document === 'undefined' ||
        !user.isLoggedIn ||
        !user.isAdmin ||
        !id
      ) {
        stop()
        return
      }
      if (id === account) return
      stop()
      account = id
      document.addEventListener('visibilitychange', visibilityChanged)
      timer = setInterval(() => void refresh(), 12000)
      void refresh()
    }

    return { status, busy, unavailable, error, ready, start, stop, toggle }
  },
)
