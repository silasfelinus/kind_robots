import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'

export interface OnlineMatchSummary {
  id: string
  game: string
  revision: number
  storageRevision: number
  status: 'lobby' | 'playing' | 'finished' | 'resigned'
  turn: 'invited' | 'your-turn' | 'waiting' | 'finished'
  seatId: string
  owner: boolean
  accepted: boolean
  seats: { id: string; kind: 'human' | 'cpu'; accepted: boolean }[]
  missedActions: number
  resignedSeat: string | null
}
export interface OnlineMatchView<B, C> extends OnlineMatchSummary {
  board: B | null
  legalActions: C[]
  result: unknown
}
type Friend = { id: number; username: string; avatarImage?: string | null }
type Request =
  | { action: 'create'; game: string; opponents: (number | 'cpu')[] }
  | { action: 'accept' | 'start' | 'resign' | 'rematch'; id: string }
  | {
      action: 'command'
      id: string
      expectedRevision: number
      requestId: string
      command: unknown
    }

const path = '/api/online-matches'

/** Server projections only; no local rules, RNG, or cross-account snapshots. */
export function useOnlineGameMatch<B, C>(game: string) {
  const user = useUserStore()
  const account = computed(() => user.authenticatedUserId)
  const current = shallowRef<OnlineMatchView<B, C> | null>(null)
  const inbox = ref<OnlineMatchSummary[]>([])
  const friends = ref<Friend[]>([])
  const error = ref('')
  const busy = ref(false)
  let generation = 0
  let timer: ReturnType<typeof setInterval> | null = null
  let polling = false
  let disposed = false
  let pending: Extract<Request, { action: 'command' }> | null = null
  async function request<T>(url: string, body?: Request): Promise<T> {
    const result = await performFetch<T>(
      url,
      body ? { method: 'POST', body: JSON.stringify(body) } : {},
      1,
    )
    if (!result.success || !result.data)
      throw new Error(result.message || 'Match service unavailable.')
    return result.data
  }
  function same(id: number, epoch: number) {
    return !disposed && account.value === id && generation === epoch
  }
  function clear() {
    generation++
    current.value = null
    inbox.value = []
    friends.value = []
    pending = null
    busy.value = false
    error.value = ''
  }
  watch(account, clear, { flush: 'sync' })
  async function refresh() {
    const id = account.value
    if (id === null || busy.value || polling || disposed) return
    const epoch = generation
    polling = true
    try {
      const selected = current.value
      if (selected) {
        const next = await request<OnlineMatchView<B, C>>(
          path +
            '?id=' +
            encodeURIComponent(selected.id) +
            '&since=' +
            selected.revision,
        )
        if (
          same(id, epoch) &&
          current.value?.id === selected.id &&
          next.game === game &&
          next.storageRevision >= current.value.storageRevision
        ) {
          current.value = next
        }
      } else {
        const rows = await request<OnlineMatchSummary[]>(path)
        if (same(id, epoch))
          inbox.value = rows.filter((row) => row.game === game)
      }
    } catch (cause) {
      if (same(id, epoch))
        error.value =
          cause instanceof Error ? cause.message : 'Unable to refresh matches.'
    } finally {
      polling = false
    }
  }
  async function initialize() {
    await user.initialize()
    const id = account.value
    if (id === null || disposed) return
    const epoch = generation
    try {
      const rows = await request<Friend[]>(path + '/friends')
      if (same(id, epoch)) friends.value = rows
    } catch (cause) {
      if (same(id, epoch))
        error.value =
          cause instanceof Error ? cause.message : 'Unable to load friends.'
    }
    await refresh()
    if (!disposed && !timer)
      timer = setInterval(() => {
        void refresh()
      }, 6000)
  }
  async function open(id: string) {
    const owner = account.value
    if (owner === null || busy.value) return
    const epoch = ++generation
    busy.value = true
    error.value = ''
    try {
      const next = await request<OnlineMatchView<B, C>>(
        path + '?id=' + encodeURIComponent(id),
      )
      if (same(owner, epoch) && next.game === game) {
        current.value = next
        pending = null
      }
    } catch (cause) {
      if (same(owner, epoch))
        error.value =
          cause instanceof Error ? cause.message : 'Cannot open match.'
    } finally {
      if (same(owner, epoch)) busy.value = false
    }
  }
  async function send(body: Request) {
    const owner = account.value
    if (owner === null || busy.value) return false
    const epoch = ++generation
    busy.value = true
    error.value = ''
    try {
      const next = await request<OnlineMatchView<B, C>>(path, body)
      if (!same(owner, epoch) || next.game !== game) return false
      current.value = next
      pending = null
      return true
    } catch (cause) {
      if (same(owner, epoch))
        error.value =
          cause instanceof Error
            ? cause.message
            : 'Match action could not be confirmed.'
      return false
    } finally {
      if (same(owner, epoch)) busy.value = false
    }
  }
  function create(opponents: (number | 'cpu')[]) {
    return send({ action: 'create', game, opponents })
  }
  function lifecycle(action: 'accept' | 'start' | 'resign' | 'rematch') {
    if (!current.value) return Promise.resolve(false)
    return send({ action, id: current.value.id })
  }
  async function command(value: C) {
    const snapshot = current.value
    if (!snapshot || snapshot.turn !== 'your-turn' || busy.value) return false
    // Retry an uncertain identical command with its original idempotency key.
    if (
      !pending ||
      pending.id !== snapshot.id ||
      pending.expectedRevision !== snapshot.revision ||
      JSON.stringify(pending.command) !== JSON.stringify(value)
    ) {
      pending = {
        action: 'command',
        id: snapshot.id,
        expectedRevision: snapshot.revision,
        requestId: crypto.randomUUID(),
        command: value,
      }
    }
    const ok = await send(pending)
    if (!ok) await refresh()
    return ok
  }
  function close() {
    if (busy.value) return
    generation++
    current.value = null
    pending = null
    error.value = ''
    void refresh()
  }
  onBeforeUnmount(() => {
    disposed = true
    clear()
    if (timer) clearInterval(timer)
  })
  return {
    account,
    current,
    inbox,
    friends,
    error,
    busy,
    initialize,
    refresh,
    open,
    create,
    lifecycle,
    command,
    close,
  }
}
