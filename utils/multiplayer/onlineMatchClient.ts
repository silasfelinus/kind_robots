import { onScopeDispose, ref, shallowRef, watch, type Ref } from 'vue'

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
  deckSelection?: { kind: 'starter' | 'saved'; id: string } | null
  decksReady?: boolean
  drawOffer?: { seatId: string; revision: number } | null
}
export interface OnlineRecapEntry {
  revision: number
  seatId: string
  outcome: {
    kind: string
    cardId?: string
    success?: boolean
    revealedCardId?: string
    renown?: number
  } | null
}
export interface OnlineMatchView<B, C> extends OnlineMatchSummary {
  presence?: { seatId: string; recent: boolean }[]
  recap?: OnlineRecapEntry[]
  recapOmitted?: number
  board: B | null
  legalActions: C[]
  result: unknown
}
type Friend = { id: number; username: string; avatarImage?: string | null }
export type OnlineMatchRequest =
  | {
      action: 'offer-draw' | 'accept-draw' | 'decline-draw'
      id: string
      expectedStorageRevision: number
    }
  | { action: 'create'; game: string; opponents: (number | 'cpu')[] }
  | {
      action: 'select-deck'
      id: string
      selection: { kind: 'starter' | 'saved'; id: string }
    }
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
export function createOnlineMatchClient<B, C>(
  game: string,
  account: Readonly<Ref<number | null>>,
  initializeAccount: () => Promise<unknown>,
  request: <T>(url: string, body?: OnlineMatchRequest) => Promise<T>,
  options: { live?: Readonly<Ref<boolean>> } = {},
) {
  const current = shallowRef<OnlineMatchView<B, C> | null>(null)
  const inbox = ref<OnlineMatchSummary[]>([])
  const friends = ref<Friend[]>([])
  const recap = ref<OnlineRecapEntry[]>([])
  const recapOmitted = ref(0)
  function dismissRecap() {
    recap.value = []
    recapOmitted.value = 0
  }
  function adopt(next: OnlineMatchView<B, C>) {
    const prior = current.value
    if (prior?.id !== next.id) dismissRecap()
    const since = prior?.id === next.id ? prior.revision : 0
    const entries = (next.recap ?? []).filter((entry) => entry.revision > since)
    if (entries.length) {
      const combined = [...recap.value, ...entries]
      recap.value = combined.slice(-12)
      recapOmitted.value +=
        Math.max(0, combined.length - 12) +
        Math.max(0, next.revision - since - entries.length)
    }
    current.value =
      next.presence === undefined &&
      prior?.id === next.id &&
      next.status === 'playing'
        ? { ...next, presence: prior.presence }
        : next
  }
  const error = ref('')
  const busy = ref(false)
  const connection = ref<'checking' | 'connected' | 'reconnecting'>('checking')
  let generation = 0
  let timer: ReturnType<typeof setInterval> | null = null
  let pollToken: symbol | null = null
  let friendsFor: number | null = null
  let initialized = false
  let disposed = false
  let pending: Extract<OnlineMatchRequest, { action: 'command' }> | null = null
  function same(id: number, epoch: number) {
    return !disposed && account.value === id && generation === epoch
  }
  function clear() {
    generation++
    current.value = null
    dismissRecap()
    inbox.value = []
    friends.value = []
    friendsFor = null
    pollToken = null
    pending = null
    busy.value = false
    error.value = ''
    connection.value = 'checking'
  }
  watch(
    account,
    () => {
      clear()
      if (initialized) void refresh()
    },
    { flush: 'sync' },
  )
  async function refresh() {
    const id = account.value
    if (id === null || busy.value || pollToken || disposed) return
    const epoch = generation
    const token = Symbol()
    pollToken = token
    try {
      if (friendsFor !== id) {
        try {
          const rows = await request<Friend[]>(path + '/friends')
          if (!same(id, epoch)) return
          friends.value = rows
          friendsFor = id
        } catch (cause) {
          if (!same(id, epoch)) return
          error.value =
            cause instanceof Error ? cause.message : 'Unable to load friends.'
        }
      }
      const selected = current.value
      if (selected) {
        const next = await request<OnlineMatchView<B, C>>(
          path +
            '?id=' +
            encodeURIComponent(selected.id) +
            '&since=' +
            selected.revision +
            (options.live?.value ? '&live=1' : ''),
        )
        if (
          same(id, epoch) &&
          current.value?.id === selected.id &&
          next.game === game &&
          next.storageRevision >= current.value.storageRevision
        ) {
          adopt(next)
          connection.value = 'connected'
          // Do not erase an uncertain command's error before the caller
          // can retry it; successful polling still restores connectivity.
          if (!pending) error.value = ''
        }
      } else {
        const rows = await request<OnlineMatchSummary[]>(path)
        if (same(id, epoch)) {
          inbox.value = rows.filter((row) => row.game === game)
          connection.value = 'connected'
        }
      }
    } catch (cause) {
      if (same(id, epoch)) {
        connection.value = 'reconnecting'
        error.value =
          cause instanceof Error ? cause.message : 'Unable to refresh matches.'
      }
    } finally {
      if (pollToken === token) pollToken = null
    }
  }
  function restartPolling() {
    if (timer) clearInterval(timer)
    if (!initialized || disposed) return
    timer = setInterval(
      () => {
        void refresh()
      },
      options.live?.value ? 1500 : 6000,
    )
  }
  if (options.live)
    watch(options.live, () => {
      restartPolling()
      void refresh()
    })
  function onReturn() {
    if (options.live?.value && initialized && !disposed) void refresh()
  }
  async function initialize() {
    await initializeAccount()
    if (disposed) return
    if (!initialized && options.live && typeof window !== 'undefined') {
      window.addEventListener('online', onReturn)
      window.addEventListener('focus', onReturn)
    }
    initialized = true
    restartPolling()
    await refresh()
  }
  async function open(id: string) {
    const owner = account.value
    if (owner === null || busy.value) return
    const epoch = ++generation
    pollToken = null
    busy.value = true
    error.value = ''
    try {
      const next = await request<OnlineMatchView<B, C>>(
        path +
          '?id=' +
          encodeURIComponent(id) +
          (options.live?.value ? '&live=1' : ''),
      )
      if (same(owner, epoch) && next.game === game) {
        adopt(next)
        connection.value = 'connected'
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
  async function send(body: OnlineMatchRequest) {
    const owner = account.value
    if (owner === null || busy.value) return false
    const epoch = ++generation
    pollToken = null
    busy.value = true
    error.value = ''
    try {
      const next = await request<OnlineMatchView<B, C>>(path, body)
      if (!same(owner, epoch) || next.game !== game) return false
      adopt(next)
      connection.value = 'connected'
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
  function draw(action: 'offer-draw' | 'accept-draw' | 'decline-draw') {
    if (!current.value) return Promise.resolve(false)
    return send({
      action,
      id: current.value.id,
      expectedStorageRevision: current.value.storageRevision,
    })
  }
  function selectDeck(selection: { kind: 'starter' | 'saved'; id: string }) {
    if (!current.value) return Promise.resolve(false)
    return send({ action: 'select-deck', id: current.value.id, selection })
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
    pollToken = null
    current.value = null
    dismissRecap()
    pending = null
    error.value = ''
    void refresh()
  }
  onScopeDispose(() => {
    disposed = true
    clear()
    if (timer) clearInterval(timer)
    if (options.live && typeof window !== 'undefined') {
      window.removeEventListener('online', onReturn)
      window.removeEventListener('focus', onReturn)
    }
  })
  return {
    account,
    current,
    inbox,
    friends,
    recap,
    recapOmitted,
    dismissRecap,
    error,
    busy,
    connection,
    initialize,
    refresh,
    open,
    create,
    lifecycle,
    draw,
    selectDeck,
    command,
    close,
  }
}
