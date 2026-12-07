import { computed, ref, shallowRef, watch } from 'vue'
import {
  onlineMatchQuery,
  selectOnlineCommand,
  summarizeOnlineMatch,
  type OnlineCommand,
  type OnlineGame,
  type OnlineMatchFriend,
  type OnlineMatchSummary,
  type OnlineMatchView,
} from '../../utils/multiplayer/onlineClient'

const ENDPOINT = '/api/online-matches'

export type OnlineMatchTransport = <T>(
  url: string,
  options?: RequestInit,
) => Promise<{ success: boolean; data?: T; status?: number }>

export function createOnlineMatchSession(
  ownerId: () => number | null | undefined,
  performFetch: OnlineMatchTransport,
) {
  const signedIn = computed(() => !!ownerId())
  const matches = shallowRef<OnlineMatchSummary[]>([])
  const friends = shallowRef<OnlineMatchFriend[]>([])
  const selected = shallowRef<OnlineMatchView | null>(null)
  const pending = shallowRef<OnlineCommand | null>(null)
  const busy = ref(false)
  const notice = ref('')
  let epoch = 0

  watch(
    ownerId,
    () => {
      epoch++
      matches.value = []
      friends.value = []
      selected.value = null
      pending.value = null
      busy.value = false
      notice.value = ''
    },
    { flush: 'sync' },
  )

  async function run(work: (current: () => boolean) => Promise<void>) {
    const owner = ownerId()
    if (!owner || busy.value) return
    const ticket = ++epoch
    const current = () => ticket === epoch && owner === ownerId()
    busy.value = true
    notice.value = ''
    try {
      await work(current)
    } catch {
      if (current()) notice.value = 'Connection interrupted. Refresh to resume.'
    } finally {
      if (current()) busy.value = false
    }
  }

  function apply(view: OnlineMatchView) {
    selected.value = view
    matches.value = [
      summarizeOnlineMatch(view),
      ...matches.value.filter((match) => match.id !== view.id),
    ]
  }

  async function refreshInbox() {
    await run(async (current) => {
      const result = await performFetch<OnlineMatchSummary[]>(ENDPOINT)
      if (!current()) return
      if (!result.success || !Array.isArray(result.data))
        throw new Error('Inbox unavailable')
      matches.value = result.data
    })
  }

  async function refreshFriends() {
    await run(async (current) => {
      const result = await performFetch<OnlineMatchFriend[]>(
        ENDPOINT + '/friends',
      )
      if (!current()) return
      if (!result.success || !Array.isArray(result.data))
        throw new Error('Friends unavailable')
      friends.value = result.data
    })
  }

  async function open(id: string, since?: number) {
    if (pending.value && pending.value.id !== id) {
      notice.value = 'Resolve the pending action in its match first.'
      return
    }
    await run(async (current) => {
      const previous = selected.value
      const cursor = since ?? (previous?.id === id ? previous.revision : 0)
      if (previous?.id !== id) selected.value = null
      const result = await performFetch<OnlineMatchView>(
        ENDPOINT + onlineMatchQuery(id, cursor),
      )
      if (!current()) return
      if (!result.success || !result.data || result.data.id !== id) {
        if (result.status === 403 || result.status === 404) {
          selected.value = null
          matches.value = matches.value.filter((match) => match.id !== id)
          if (pending.value?.id === id) pending.value = null
        }
        throw new Error('Match unavailable')
      }
      apply(result.data)
      if (pending.value?.id === id) pending.value = null
    })
  }

  async function mutate(
    body: Record<string, unknown>,
    command?: OnlineCommand,
  ) {
    await run(async (current) => {
      if (command) pending.value = command
      const result = await performFetch<OnlineMatchView>(ENDPOINT, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      if (!current()) return
      if (result.success && result.data?.id) {
        apply(result.data)
        pending.value = null
        return
      }
      const status = result.status ?? 500
      if (status !== 408 && status < 500) {
        pending.value = null
        if (
          (status === 403 || status === 404) &&
          selected.value?.id === body.id
        ) {
          selected.value = null
          matches.value = matches.value.filter((match) => match.id !== body.id)
        }
        notice.value = 'Action unavailable. Refresh the match before playing.'
      } else {
        notice.value = command
          ? 'Connection interrupted. Retry the same action or refresh.'
          : 'Request uncertain. Refresh the inbox before trying again.'
      }
    })
  }

  function create(game: OnlineGame, opponents: (number | 'cpu')[]) {
    if (pending.value) return
    return mutate({ action: 'create', game, opponents })
  }

  function lobbyAction(
    action: 'accept' | 'start' | 'resign' | 'rematch',
    id: string,
  ) {
    if (pending.value) return
    return mutate({ action, id })
  }

  function play(choice: number, revision: number) {
    if (!selected.value || pending.value || busy.value || !signedIn.value)
      return
    const command = selectOnlineCommand(
      selected.value,
      revision,
      choice,
      crypto.randomUUID(),
    )
    if (command) return mutate({ ...command }, command)
    notice.value = 'The turn changed. Refresh before playing.'
  }

  function retryCommand() {
    const command = pending.value
    if (command) return mutate({ ...command }, command)
  }

  return {
    signedIn,
    matches,
    friends,
    selected,
    pending,
    busy,
    notice,
    refreshInbox,
    refreshFriends,
    open,
    create,
    lobbyAction,
    play,
    retryCommand,
  }
}
