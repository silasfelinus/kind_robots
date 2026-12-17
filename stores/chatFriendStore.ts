// stores/chatFriendStore.ts
//
// Chat Friend texting (chat-friend phase 1): threads with preset bots and
// Characters, sending texts, and following each reply's real receipt
// (Delivered, Read, typing) by polling the open thread. On the Serendipity
// page it also browses Characters, bots and narrators to add, saves fresh
// partners people design, and queues the art request for a fresh avatar.
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  CHAT_FRIEND_MAX_TEXT,
  type ChatPartnerCard,
  type PartnerActivity,
} from '@/utils/chatFriend'
import {
  freshAvatarPrompt,
  type ChatCompanionMode,
  type ChatPartnerSource,
  type FreshPartnerInput,
} from '@/utils/chatFriendPartners'

export type ChatFriendMessage = {
  id: number
  createdAt: string
  sender: 'USER' | 'PARTNER' | 'SYSTEM'
  kind: string
  content: string
  expression: string | null
  status: string
  error: string | null
  pending?: boolean
}

export type ChatFriendThreadSummary = {
  id: number
  partner: ChatPartnerCard
  isFavorite: boolean
  favoriteOrder: number | null
  unreadCount: number
  lastMessageAt: string | null
  lastMessage: ChatFriendMessage | null
  activity: PartnerActivity
}

type PartnerShelves = {
  presets: ChatPartnerCard[]
  bots: ChatPartnerCard[]
  narrators: ChatPartnerCard[]
  characters: ChatPartnerCard[]
}

type ThreadDetail = {
  enabled: boolean
  thread: { id: number; isFavorite: boolean; favoriteOrder: number | null }
  partner: ChatPartnerCard
  expressionArt: Record<string, string>
  messages: ChatFriendMessage[]
  activity: PartnerActivity
  awayLine: string | null
  canEditAwayLines: boolean
  awayLines: string[]
  canDrawAvatar?: boolean
  avatarLook?: string
  calls?: {
    voice: string
    protectArt: boolean
    liveCallId: number | null
    lineBusy: boolean
  }
}

const FAST_POLL_MS = 2500
const SLOW_POLL_MS = 9000

export const useChatFriendStore = defineStore('chatFriend', () => {
  const user = useUserStore()
  const allowed = computed(
    () => user.isLoggedIn && (user.isAdmin || user.isFamily),
  )
  const enabled = ref(false)
  const canSwitch = ref(false)
  const threads = ref<ChatFriendThreadSummary[]>([])
  const presets = ref<ChatPartnerCard[]>([])
  const characters = ref<ChatPartnerCard[]>([])
  const partnerSearch = ref('')
  const browseSource = ref<ChatPartnerSource>('character')
  const browseSearch = ref('')
  const browseResults = ref<ChatPartnerCard[]>([])
  const browsing = ref(false)
  const savingFresh = ref(false)
  const avatarBusy = ref(false)
  const avatarNotice = ref('')
  let browseGeneration = 0
  const active = ref<ThreadDetail | null>(null)
  const pendingTexts = ref<ChatFriendMessage[]>([])
  const loading = ref(false)
  const loadingPartners = ref(false)
  const sending = ref(false)
  const error = ref('')
  const notice = ref('')
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let openGeneration = 0

  const unreadTotal = computed(() =>
    threads.value.reduce((sum, row) => sum + row.unreadCount, 0),
  )
  const sortedThreads = computed(() =>
    [...threads.value].sort((a, b) => {
      if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1
      if (a.isFavorite && b.isFavorite)
        return (a.favoriteOrder ?? 0) - (b.favoriteOrder ?? 0)
      return (
        new Date(b.lastMessageAt ?? 0).getTime() -
        new Date(a.lastMessageAt ?? 0).getTime()
      )
    }),
  )
  const activeMessages = computed(() => [
    ...(active.value?.messages ?? []),
    ...pendingTexts.value,
  ])
  const activeExpression = computed(() => {
    const art = active.value?.expressionArt ?? {}
    const last = [...(active.value?.messages ?? [])]
      .reverse()
      .find((row) => row.sender === 'PARTNER' && row.expression)
    const wanted =
      active.value?.activity === 'typing' ? 'THINKING' : last?.expression
    return (
      (wanted && art[wanted]) ||
      art.NEUTRAL ||
      active.value?.partner.imagePath ||
      null
    )
  })
  const lastUserTextId = computed(() => {
    const rows = active.value?.messages ?? []
    for (let i = rows.length - 1; i >= 0; i--) {
      if (rows[i]!.sender === 'USER') return rows[i]!.id
    }
    return null
  })
  const canRetry = computed(() => {
    const rows = active.value?.messages ?? []
    const last = rows[rows.length - 1]
    return !!last && last.sender === 'USER' && last.status === 'FAILED'
  })

  async function fetchControl() {
    if (!allowed.value) return
    const response = await performFetch<{
      enabled: boolean
      canSwitch: boolean
    }>('/api/chat-threads/control', { cache: 'no-store' })
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not reach Chat Friend.'
      return
    }
    enabled.value = response.data.enabled
    canSwitch.value = response.data.canSwitch
  }

  async function setEnabled(next: boolean) {
    if (!canSwitch.value) return
    const response = await performFetch<{ enabled: boolean }>(
      '/api/chat-threads/control',
      { method: 'POST', body: JSON.stringify({ enabled: next }) },
    )
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not change the switch.'
      return
    }
    enabled.value = response.data.enabled
    if (active.value) active.value.enabled = response.data.enabled
  }

  async function fetchThreads() {
    if (!allowed.value) return
    const response = await performFetch<{
      enabled: boolean
      threads: ChatFriendThreadSummary[]
    }>('/api/chat-threads', { cache: 'no-store' })
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not load chats.'
      return
    }
    enabled.value = response.data.enabled
    threads.value = response.data.threads
  }

  async function fetchPartners(search = partnerSearch.value) {
    if (!allowed.value) return
    partnerSearch.value = search
    loadingPartners.value = true
    try {
      const query = search.trim()
        ? '?q=' + encodeURIComponent(search.trim())
        : ''
      const response = await performFetch<{
        presets: ChatPartnerCard[]
        characters: ChatPartnerCard[]
      }>('/api/chat-threads/partners' + query, { cache: 'no-store' })
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not load chat partners.'
        return
      }
      if (search !== partnerSearch.value) return
      if (!search.trim()) presets.value = response.data.presets
      characters.value = response.data.characters
    } finally {
      loadingPartners.value = false
    }
  }

  async function browsePartners(
    source: ChatPartnerSource,
    search: string,
    mode: ChatCompanionMode,
  ) {
    if (!allowed.value) return
    const generation = ++browseGeneration
    browseSource.value = source
    browseSearch.value = search
    browsing.value = true
    try {
      const params = new URLSearchParams({ source, mode })
      if (search.trim()) params.set('q', search.trim())
      const response = await performFetch<PartnerShelves>(
        '/api/chat-threads/partners?' + params.toString(),
        { cache: 'no-store' },
      )
      if (generation !== browseGeneration) return
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not load chat partners.'
        return
      }
      const shelf =
        source === 'bot'
          ? 'bots'
          : source === 'narrator'
            ? 'narrators'
            : 'characters'
      browseResults.value = response.data[shelf]
    } finally {
      if (generation === browseGeneration) browsing.value = false
    }
  }

  async function requestAvatar(
    botId: number,
    look: string,
    name: string,
    isMature: boolean,
  ): Promise<boolean> {
    if (avatarBusy.value || !look.trim()) return false
    avatarBusy.value = true
    avatarNotice.value = ''
    try {
      const response = await performFetch<{ jobId: number; status: string }>(
        '/api/art/enqueue',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            promptString: freshAvatarPrompt(look, name),
            isMature,
            entityArt: {
              entityType: 'bot',
              entityId: botId,
              field: 'avatarImage',
              preserveOriginal: false,
              mode: 'recreate',
            },
          }),
        },
      )
      if (!response.success || !response.data?.jobId) {
        error.value =
          response.message || 'The avatar art request did not go through.'
        return false
      }
      avatarNotice.value = `Avatar queued as ArtJob ${response.data.jobId}. It shows up here when the picture is done.`
      return true
    } finally {
      avatarBusy.value = false
    }
  }

  async function createFreshPartner(
    input: FreshPartnerInput,
    drawAvatar: boolean,
  ): Promise<boolean> {
    if (savingFresh.value) return false
    savingFresh.value = true
    error.value = ''
    avatarNotice.value = ''
    try {
      const response = await performFetch<{ partner: ChatPartnerCard }>(
        '/api/chat-threads/partners',
        { method: 'POST', body: JSON.stringify(input) },
      )
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not save the new partner.'
        return false
      }
      const card = response.data.partner
      await openPartner(card)
      if (drawAvatar && input.look)
        await requestAvatar(card.id, input.look, card.name, card.isMature)
      return true
    } finally {
      savingFresh.value = false
    }
  }

  async function redrawActiveAvatar(): Promise<boolean> {
    const thread = active.value
    if (!thread?.canDrawAvatar || !thread.avatarLook) return false
    return requestAvatar(
      thread.partner.id,
      thread.avatarLook,
      thread.partner.name,
      thread.partner.isMature,
    )
  }

  async function initialize() {
    if (!allowed.value) return
    loading.value = true
    error.value = ''
    try {
      await Promise.all([fetchControl(), fetchThreads(), fetchPartners('')])
    } finally {
      loading.value = false
    }
  }

  function stopPolling() {
    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
  }

  function schedulePoll() {
    stopPolling()
    if (!import.meta.client || !active.value) return
    const waiting =
      active.value.activity !== 'idle' || pendingTexts.value.length > 0
    pollTimer = setTimeout(
      () => {
        void refreshActive()
      },
      waiting ? FAST_POLL_MS : SLOW_POLL_MS,
    )
  }

  function mergeSummary(detail: ThreadDetail) {
    const row = threads.value.find((item) => item.id === detail.thread.id)
    const last = detail.messages[detail.messages.length - 1] ?? null
    const summary: ChatFriendThreadSummary = {
      id: detail.thread.id,
      partner: detail.partner,
      isFavorite: detail.thread.isFavorite,
      favoriteOrder: detail.thread.favoriteOrder,
      unreadCount: 0,
      lastMessageAt: last?.createdAt ?? row?.lastMessageAt ?? null,
      lastMessage: last,
      activity: detail.activity,
    }
    if (row) Object.assign(row, summary)
    else threads.value.unshift(summary)
  }

  async function loadThread(id: number, generation: number) {
    const response = await performFetch<ThreadDetail>(
      '/api/chat-threads/' + id,
      { cache: 'no-store' },
    )
    if (generation !== openGeneration) return false
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not load the chat.'
      return false
    }
    active.value = response.data
    enabled.value = response.data.enabled
    mergeSummary(response.data)
    return true
  }

  async function openThread(id: number) {
    const generation = ++openGeneration
    stopPolling()
    pendingTexts.value = []
    error.value = ''
    notice.value = ''
    const ok = await loadThread(id, generation)
    if (ok) schedulePoll()
  }

  async function refreshActive() {
    if (!active.value) return
    const generation = openGeneration
    await loadThread(active.value.thread.id, generation)
    if (generation === openGeneration) schedulePoll()
  }

  async function openPartner(partner: ChatPartnerCard) {
    error.value = ''
    const response = await performFetch<{ threadId: number }>(
      '/api/chat-threads',
      {
        method: 'POST',
        body: JSON.stringify({
          partnerKind: partner.kind,
          partnerId: partner.id,
        }),
      },
    )
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not open the chat.'
      return
    }
    await openThread(response.data.threadId)
  }

  function closeThread() {
    openGeneration++
    stopPolling()
    active.value = null
    pendingTexts.value = []
    avatarNotice.value = ''
  }

  async function send(text: string) {
    const thread = active.value
    const content = text.trim()
    if (!thread || !content || sending.value || !enabled.value) return false
    if (content.length > CHAT_FRIEND_MAX_TEXT) {
      error.value = 'Texts must be under 1,200 characters.'
      return false
    }
    const requestId = crypto.randomUUID()
    const placeholder: ChatFriendMessage = {
      id: -Date.now(),
      createdAt: new Date().toISOString(),
      sender: 'USER',
      kind: 'TEXT',
      content,
      expression: null,
      status: 'SENDING',
      error: null,
      pending: true,
    }
    pendingTexts.value = [...pendingTexts.value, placeholder]
    sending.value = true
    error.value = ''
    notice.value = ''
    try {
      const body = JSON.stringify({ content, requestId })
      const response = await performFetch<{
        message: ChatFriendMessage
        issue: string | null
      }>(
        `/api/chat-threads/${thread.thread.id}/messages`,
        { method: 'POST', body },
        2,
      )
      pendingTexts.value = pendingTexts.value.filter(
        (row) => row !== placeholder,
      )
      if (!response.success || !response.data) {
        error.value = response.message || 'The text did not send.'
        return false
      }
      if (response.data.issue === 'no-model')
        notice.value = 'No local text model is ready, so no reply is coming.'
      await refreshActive()
      return true
    } finally {
      sending.value = false
    }
  }

  async function retry() {
    const thread = active.value
    if (!thread || !canRetry.value) return
    const response = await performFetch<{ queued: boolean; issue: string }>(
      `/api/chat-threads/${thread.thread.id}/retry`,
      { method: 'POST' },
    )
    if (!response.success) {
      error.value = response.message || 'Could not retry.'
      return
    }
    await refreshActive()
  }

  async function toggleFavorite(id: number) {
    const row = threads.value.find((item) => item.id === id)
    const next = !(row?.isFavorite ?? active.value?.thread.isFavorite)
    const response = await performFetch<{
      id: number
      isFavorite: boolean
      favoriteOrder: number | null
    }>('/api/chat-threads/' + id, {
      method: 'PATCH',
      body: JSON.stringify({ isFavorite: next }),
    })
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not pin the chat.'
      return
    }
    if (row) {
      row.isFavorite = response.data.isFavorite
      row.favoriteOrder = response.data.favoriteOrder
    }
    if (active.value?.thread.id === id) {
      active.value.thread.isFavorite = response.data.isFavorite
      active.value.thread.favoriteOrder = response.data.favoriteOrder
    }
  }

  async function saveAwayLines(lines: string[]): Promise<boolean> {
    const thread = active.value
    if (!thread?.canEditAwayLines) return false
    const response = await performFetch<{ awayLines: string[] }>(
      `/api/chat-threads/${thread.thread.id}/away-lines`,
      { method: 'PATCH', body: JSON.stringify({ lines }) },
    )
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not save the away lines.'
      return false
    }
    if (active.value?.thread.id === thread.thread.id)
      active.value.awayLines = response.data.awayLines
    return true
  }

  return {
    allowed,
    enabled,
    canSwitch,
    threads,
    sortedThreads,
    presets,
    characters,
    partnerSearch,
    browseSource,
    browseSearch,
    browseResults,
    browsing,
    savingFresh,
    avatarBusy,
    avatarNotice,
    active,
    activeMessages,
    activeExpression,
    lastUserTextId,
    canRetry,
    unreadTotal,
    loading,
    loadingPartners,
    sending,
    error,
    notice,
    initialize,
    fetchControl,
    setEnabled,
    fetchThreads,
    fetchPartners,
    browsePartners,
    createFreshPartner,
    requestAvatar,
    redrawActiveAvatar,
    openThread,
    openPartner,
    closeThread,
    refreshActive,
    send,
    retry,
    toggleFavorite,
    saveAwayLines,
    stopPolling,
  }
})
