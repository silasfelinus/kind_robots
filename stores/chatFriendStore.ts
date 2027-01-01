// stores/chatFriendStore.ts
//
// Chat Friend texting (chat-friend phase 1): threads with preset bots and
// Characters, sending texts, and following each reply's real receipt
// (Delivered, Read, typing) by polling the open thread. On the Serendipity
// page it also browses Characters, bots and narrators to add, saves fresh
// partners people design, and queues the art request for a fresh avatar.
// Serendipity encounters: deal a chance encounter or a crossover, pass on
// one for the next ("Next"), keep one, and let someone new drop by a chat
// without leaving it.
import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { sameCommandCenterVisit } from '@/utils/serendipityCommandCenter'
import { performFetch } from '@/stores/utils'
import {
  CHAT_FRIEND_MAX_TEXT,
  withPendingChatMessages,
  type ChatPartnerCard,
  type PartnerActivity,
} from '@/utils/chatFriend'
import {
  freshAvatarPrompt,
  type ChatCompanionMode,
  type ChatPartnerSource,
  type FreshPartnerInput,
} from '@/utils/chatFriendPartners'
import {
  CHAT_PICTURE_ONLY_TEXT,
  type ChatPictureInput,
} from '@/utils/chatPicture'
import { CHAT_FILE_ONLY_TEXT, type ChatFileCard } from '@/utils/chatFile'
import type { ChatChoices } from '@/utils/chatChoices'
import type { ChatDrawing } from '@/utils/chatDrawing'
import type { ChatResponder } from '@/utils/chatResponder'
import type { ChatReplyControlsPatch } from '@/utils/chatReplyControls'
import type { ChatReaction } from '@/utils/chatReactions'
import type { ChatReplyDetails } from '@/utils/chatReplyDetails'
import type {
  ChatScene,
  EncounterKind,
  SceneGuest,
} from '@/utils/chatFriendEncounter'

export type ChatFriendMessage = {
  id: number
  createdAt: string
  sender: 'USER' | 'PARTNER' | 'SYSTEM'
  kind: string
  content: string
  expression: string | null
  status: string
  error: string | null
  speaker?: string | null
  linkThreadId?: number | null
  /** The other side's emoji on this text (utils/chatReactions.ts). */
  reaction?: string | null
  /** The answers to tap when this text asks something (utils/chatChoices.ts). */
  choices?: ChatChoices | null
  /** Set when a screenshot was sent along or a companion drew a picture, with
   * what it is of. loadPicture fetches it. */
  picture?: { isMature: boolean; drawn?: string } | null
  /** The file sent along with this text. downloadFile gets it. */
  file?: ChatFileCard | null
  /** How far a picture is that this text of hers promised. */
  drawing?: ChatDrawing
  pending?: boolean
  sendReceipt?: string | null
}

type ChatThreadProject = { slug: string; title: string }

const FILE_TIMEOUT_MS = 180_000

function fileForm(
  content: string,
  requestId: string,
  { file, isMature }: { file: File; isMature: boolean },
) {
  const form = new FormData()
  form.set('content', content)
  form.set('requestId', requestId)
  form.set('isMature', String(isMature))
  form.set('file', file, file.name)
  return form
}

export type ChatFriendThreadSummary = {
  id: number
  title?: string | null
  project?: ChatThreadProject | null
  projectLinked?: boolean
  createdAt?: string
  partner: ChatPartnerCard
  isFavorite: boolean
  favoriteOrder: number | null
  unreadCount: number
  lastMessageAt: string | null
  lastMessage: ChatFriendMessage | null
  activity: PartnerActivity
  origin?: string
  originLabel?: string
  sceneLine?: string | null
}

type PartnerShelves = {
  presets: ChatPartnerCard[]
  bots: ChatPartnerCard[]
  narrators: ChatPartnerCard[]
  characters: ChatPartnerCard[]
  page: number
  hasNext: boolean
}

type ThreadDetail = {
  enabled: boolean
  thread: {
    id: number
    title?: string | null
    project?: ChatThreadProject | null
    projectLinked?: boolean
    createdAt?: string
    isFavorite: boolean
    favoriteOrder: number | null
    origin?: string
    originLabel?: string
    scene?: ChatScene | null
    passed?: boolean
    opening?: boolean
    responder?: string | null
    replyTokens?: number | null
    replyTokensDefault?: number
  }
  partner: ChatPartnerCard
  host?: ChatPartnerCard | null
  guest?: SceneGuest | null
  voiceSubject?: { kind: 'bot' | 'character' | 'assistant'; id: string } | null
  expressionArt: Record<string, string>
  messages: ChatFriendMessage[]
  activity: PartnerActivity
  awayLine: string | null
  /** Set while the home computer itself cannot answer. */
  problem?: string | null
  previewText?: string
  canDrawAvatar?: boolean
  avatarLook?: string
  calls?: {
    available?: boolean
    voice: string
    protectArt: boolean
    liveCallId: number | null
    lineBusy: boolean
  }
}

const FAST_POLL_MS = 2000
const STREAM_POLL_MS = 1000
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
  const browsePage = ref(1)
  const browseHasNext = ref(false)
  const browsing = ref(false)
  const savingFresh = ref(false)
  const avatarBusy = ref(false)
  const avatarNotice = ref('')
  const responders = ref<ChatResponder[]>([])
  const automaticResponders = ref<{
    standard: string | null
    mature?: string | null
  } | null>(null)
  const dealing = ref<EncounterKind | null>(null)
  let browseGeneration = 0
  let partnerGeneration = 0
  let partnerOpenGeneration = 0
  const active = ref<ThreadDetail | null>(null)
  const pendingTexts = ref<ChatFriendMessage[]>([])
  const loading = ref(false)
  const loadingPartners = ref(false)
  const sending = ref(false)
  const error = ref('')
  const notice = ref('')
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let openGeneration = 0
  let threadLoadGeneration = 0
  let threadListGeneration = 0
  let threadSessionGeneration = 0
  const threadListLoading = ref(false)
  const threadListError = ref('')

  const unreadTotal = computed(() =>
    threads.value.reduce((sum, row) => sum + row.unreadCount, 0),
  )
  const sortedThreads = computed(() =>
    [...threads.value].sort((a, b) => {
      if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1
      if (a.isFavorite && b.isFavorite)
        return (a.favoriteOrder ?? 0) - (b.favoriteOrder ?? 0)
      return (
        new Date(b.lastMessageAt ?? b.createdAt ?? 0).getTime() -
        new Date(a.lastMessageAt ?? a.createdAt ?? 0).getTime()
      )
    }),
  )
  const activeMessages = computed(() =>
    withPendingChatMessages(active.value?.messages ?? [], pendingTexts.value),
  )
  const activeExpression = computed(() => {
    const art = active.value?.expressionArt ?? {}
    const last = [...(active.value?.messages ?? [])]
      .reverse()
      .find((row) => row.sender === 'PARTNER' && row.expression)
    const guest = active.value?.guest
    if (guest && last?.speaker === guest.key) return guest.imagePath
    const wanted =
      active.value?.activity === 'typing' ? 'THINKING' : last?.expression
    return (
      (wanted && art[wanted]) ||
      art.NEUTRAL ||
      active.value?.partner.imagePath ||
      null
    )
  })
  const activeSpeaker = computed(() => {
    const detail = active.value
    if (!detail?.guest) return null
    const last = [...detail.messages]
      .reverse()
      .find((row) => row.sender === 'PARTNER')
    if (last?.speaker === detail.guest.key)
      return { name: detail.guest.name, imagePath: detail.guest.imagePath }
    return {
      name: detail.host?.name ?? detail.partner.name,
      imagePath: detail.host?.imagePath ?? detail.partner.imagePath,
    }
  })
  const isEncounter = computed(() => {
    const origin = active.value?.thread.origin
    return !!origin && origin !== 'DIRECT'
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
    const account = user.user?.id
    const visit = threadSessionGeneration
    if (!allowed.value || !account) return
    const response = await performFetch<{
      enabled: boolean
      canSwitch: boolean
    }>('/api/chat-threads/control', { cache: 'no-store' })
    if (
      account !== user.user?.id ||
      visit !== threadSessionGeneration ||
      !allowed.value
    )
      return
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
    const account = user.user?.id
    if (!allowed.value || !account) return
    const request = ++threadListGeneration
    const current = () =>
      sameCommandCenterVisit(
        account,
        user.user?.id,
        request,
        threadListGeneration,
        allowed.value,
      )
    threadListLoading.value = true
    threadListError.value = ''
    try {
      const response = await performFetch<{
        enabled: boolean
        threads: ChatFriendThreadSummary[]
      }>('/api/chat-threads', { cache: 'no-store' })
      if (!current()) return
      if (!response.success || !Array.isArray(response.data?.threads)) {
        threadListError.value = response.message || 'Could not load chats.'
        return
      }
      enabled.value = response.data.enabled
      threads.value = response.data.threads
    } catch {
      if (current()) threadListError.value = 'Could not load chats.'
    } finally {
      if (current()) threadListLoading.value = false
    }
  }

  async function fetchPartners(search = partnerSearch.value) {
    const account = user.user?.id
    if (!allowed.value || !account) return
    const request = ++partnerGeneration
    const current = () =>
      request === partnerGeneration &&
      account === user.user?.id &&
      allowed.value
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
      if (!current()) return
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not load chat partners.'
        return
      }
      if (search !== partnerSearch.value) return
      if (!search.trim()) presets.value = response.data.presets
      characters.value = response.data.characters
    } finally {
      if (current()) loadingPartners.value = false
    }
  }

  function resetBrowse() {
    browseGeneration++
    browseResults.value = []
    browsePage.value = 1
    browseHasNext.value = false
    browsing.value = false
  }

  async function browsePartners(
    source: ChatPartnerSource,
    search: string,
    mode: ChatCompanionMode,
    page = 1,
  ) {
    if (!allowed.value || page < 1) return
    const changed =
      browseSource.value !== source || browseSearch.value !== search
    if (changed) resetBrowse()
    const generation = ++browseGeneration
    browseSource.value = source
    browseSearch.value = search
    browsing.value = true
    try {
      const params = new URLSearchParams({ source, mode, page: String(page) })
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
        source === 'bot' || source === 'companion' || source === 'rainbow'
          ? 'bots'
          : source === 'narrator'
            ? 'narrators'
            : 'characters'
      if (response.data.page !== page) return
      browseResults.value = [
        ...new Map(
          response.data[shelf].map((card) => [card.key, card]),
        ).values(),
      ]
      browsePage.value = response.data.page
      browseHasNext.value = response.data.hasNext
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
    const account = user.user?.id
    const visit = threadSessionGeneration
    const request = partnerOpenGeneration
    const current = () =>
      account === user.user?.id &&
      visit === threadSessionGeneration &&
      allowed.value
    if (savingFresh.value || !account || !allowed.value) return false
    savingFresh.value = true
    error.value = ''
    avatarNotice.value = ''
    try {
      const response = await performFetch<{ partner: ChatPartnerCard }>(
        '/api/chat-threads/partners',
        { method: 'POST', body: JSON.stringify(input) },
      )
      if (!current() || request !== partnerOpenGeneration) return false
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not save the new partner.'
        return false
      }
      const card = response.data.partner
      await openPartner(card)
      if (!current() || active.value?.partner.key !== card.key) return false
      if (drawAvatar && input.look)
        await requestAvatar(card.id, input.look, card.name, card.isMature)
      return true
    } finally {
      if (current()) savingFresh.value = false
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
      active.value.activity !== 'idle' ||
      pendingTexts.value.length > 0 ||
      !!active.value.thread.opening
    pollTimer = setTimeout(
      () => {
        void refreshActive()
      },
      active.value.activity === 'typing'
        ? STREAM_POLL_MS
        : waiting
          ? FAST_POLL_MS
          : SLOW_POLL_MS,
    )
  }

  function mergeSummary(detail: ThreadDetail) {
    const row = threads.value.find((item) => item.id === detail.thread.id)
    const last = detail.messages[detail.messages.length - 1] ?? null
    const summary: ChatFriendThreadSummary = {
      id: detail.thread.id,
      title: detail.thread.title ?? null,
      project: detail.thread.project ?? null,
      projectLinked: detail.thread.projectLinked === true,
      createdAt: detail.thread.createdAt ?? row?.createdAt,
      partner: detail.partner,
      isFavorite: detail.thread.isFavorite,
      favoriteOrder: detail.thread.favoriteOrder,
      unreadCount: 0,
      lastMessageAt: last?.createdAt ?? row?.lastMessageAt ?? null,
      lastMessage: last,
      activity: detail.activity,
      origin: detail.thread.origin,
      originLabel: detail.thread.originLabel,
      sceneLine: detail.thread.scene
        ? detail.thread.scene.location.title +
          ' · ' +
          detail.thread.scene.vibe.title
        : null,
    }
    if (row) Object.assign(row, summary)
    else if (!detail.thread.passed) threads.value.unshift(summary)
  }

  async function loadThread(id: number, generation: number, polling = false) {
    const load = ++threadLoadGeneration
    const response = await performFetch<ThreadDetail>(
      '/api/chat-threads/' + id,
      { cache: 'no-store' },
    )
    if (generation !== openGeneration || load !== threadLoadGeneration)
      return false
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not load the chat.'
      if (polling) schedulePoll()
      return false
    }
    active.value = response.data
    enabled.value = response.data.enabled
    mergeSummary(response.data)
    schedulePoll()
    return true
  }

  async function openThread(id: number) {
    closeThread()
    if (!allowed.value) return
    await loadThread(id, openGeneration)
  }

  async function refreshActive() {
    if (!active.value) return
    stopPolling()
    await loadThread(active.value.thread.id, openGeneration, true)
  }

  async function createNamedThread(
    partner: ChatPartnerCard,
    draft: {
      title: string | null
      projectSlug: string | null
      requestId: string
    },
  ) {
    const account = user.user?.id
    const admin = user.isAdmin
    const visit = threadSessionGeneration
    if (!account || !allowed.value || (draft.projectSlug && !admin)) return null
    const current = () =>
      sameCommandCenterVisit(
        account,
        user.user?.id,
        visit,
        threadSessionGeneration,
        allowed.value,
      )
    error.value = ''
    const response = await performFetch<{ threadId: number }>(
      '/api/chat-threads',
      {
        method: 'POST',
        body: JSON.stringify({
          partnerKind: partner.kind,
          partnerId: partner.id,
          ...draft,
        }),
      },
    )
    if (!current()) return null
    if (!response.success || !response.data?.threadId) {
      error.value = response.message || 'Could not create the conversation.'
      return null
    }
    void fetchThreads()
    return response.data.threadId
  }

  async function updateThreadMetadata(
    id: number,
    changes: { title?: string | null; projectSlug?: string | null },
  ) {
    const account = user.user?.id
    const admin = user.isAdmin
    const visit = threadSessionGeneration
    if (
      !account ||
      !allowed.value ||
      (!admin && changes.projectSlug !== undefined)
    )
      return false
    const current = () =>
      sameCommandCenterVisit(
        account,
        user.user?.id,
        visit,
        threadSessionGeneration,
        allowed.value,
      )
    error.value = ''
    const response = await performFetch<{ id: number }>(
      '/api/chat-threads/' + id + '/metadata',
      { method: 'PATCH', body: JSON.stringify(changes) },
    )
    if (!current()) return false
    if (!response.success || response.data?.id !== id) {
      error.value = response.message || 'Could not update the conversation.'
      return false
    }
    if (changes.title !== undefined && active.value?.thread.id === id)
      active.value.thread.title = changes.title
    await fetchThreads()
    return current()
  }

  async function openPartner(partner: Pick<ChatPartnerCard, 'kind' | 'id'>) {
    const account = user.user?.id
    if (!allowed.value || !account) return
    const request = ++partnerOpenGeneration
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
    if (
      request !== partnerOpenGeneration ||
      account !== user.user?.id ||
      !allowed.value
    )
      return
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not open the chat.'
      return
    }
    await openThread(response.data.threadId)
  }

  async function resolveCompanionCard(mode: ChatCompanionMode) {
    const account = user.user?.id
    const visit = threadSessionGeneration
    if (!account || !allowed.value || loading.value) return null
    const current = () =>
      sameCommandCenterVisit(
        account,
        user.user?.id,
        visit,
        threadSessionGeneration,
        allowed.value,
      )
    const companion = mode === 'mature' ? 'sabrina' : 'serendipity'
    error.value = ''
    const response = await performFetch<PartnerShelves>(
      '/api/chat-threads/partners?' +
        new URLSearchParams({ source: 'companion', mode, page: '1' }),
      { cache: 'no-store' },
    )
    if (!current()) return false
    const card = response.success
      ? response.data?.bots.find((row) => row.companion === companion)
      : null
    if (!card) {
      error.value =
        response.message || 'That companion is not available in this account.'
      return false
    }
    return card
  }

  const newRequestId = () =>
    Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('')

  let freshAttempt: { key: string; requestId: string } | null = null
  async function openFreshThread(
    card: ChatPartnerCard,
    stillWanted = () => true,
  ) {
    const account = user.user?.id
    const visit = threadSessionGeneration
    if (!account || !allowed.value || !stillWanted()) return false
    const key = [account, visit, card.kind, card.id].join(':')
    if (freshAttempt?.key !== key)
      freshAttempt = { key, requestId: newRequestId() }
    const attempt = freshAttempt
    const id = await createNamedThread(card, {
      title: null,
      projectSlug: null,
      requestId: attempt.requestId,
    })
    if (
      !id ||
      freshAttempt !== attempt ||
      !stillWanted() ||
      account !== user.user?.id ||
      visit !== threadSessionGeneration ||
      !allowed.value
    )
      return false
    await openThread(id)
    const opened = active.value?.thread.id === id && !error.value
    if (opened && freshAttempt === attempt) freshAttempt = null
    return opened
  }

  async function openCompanionThread(mode: ChatCompanionMode) {
    const card = await resolveCompanionCard(mode)
    return card ? await openFreshThread(card) : false
  }

  function closeThread() {
    partnerOpenGeneration++
    openGeneration++
    stopPolling()
    active.value = null
    pendingTexts.value = []
    sending.value = false
    error.value = ''
    notice.value = ''
    avatarNotice.value = ''
  }

  async function send(
    text: string,
    picture?: ChatPictureInput,
    file?: { file: File; isMature: boolean },
  ) {
    const thread = active.value
    const generation = openGeneration
    const content =
      text.trim() ||
      (file ? CHAT_FILE_ONLY_TEXT : picture ? CHAT_PICTURE_ONLY_TEXT : '')
    if (!thread || !content || sending.value) return false
    if (!enabled.value) {
      error.value = 'Texting is paused. Your message was not sent.'
      return false
    }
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
      sendReceipt: requestId,
    }
    pendingTexts.value = [...pendingTexts.value, placeholder]
    sending.value = true
    error.value = ''
    notice.value = ''
    try {
      const body = file
        ? fileForm(content, requestId, file)
        : JSON.stringify({
            content,
            requestId,
            ...(picture ? { picture } : {}),
          })
      const response = await performFetch<{
        message: ChatFriendMessage
        issue: string | null
      }>(
        `/api/chat-threads/${thread.thread.id}/messages`,
        { method: 'POST', body },
        2,
        file ? FILE_TIMEOUT_MS : undefined,
      )
      if (generation !== openGeneration)
        return Boolean(response.success && response.data)
      if (!response.success || !response.data) {
        error.value = response.message || 'The text did not send.'
        return false
      }
      const receipt = response.data
      const open = active.value
      if (!open || open.thread.id !== thread.thread.id) return true
      if (!open.messages.some((row) => row.id === receipt.message.id))
        open.messages.push({ ...receipt.message, sendReceipt: requestId })
      if (receipt.issue === 'no-model')
        notice.value =
          'Message saved. No local text model is ready to reply yet.'
      await refreshActive()
      return true
    } finally {
      if (generation === openGeneration) {
        pendingTexts.value = pendingTexts.value.filter(
          (row) => row.sendReceipt !== requestId,
        )
        sending.value = false
      }
    }
  }

  async function retry() {
    const thread = active.value
    const generation = openGeneration
    if (!thread || !canRetry.value) return
    const response = await performFetch<{ queued: boolean; issue: string }>(
      `/api/chat-threads/${thread.thread.id}/retry`,
      { method: 'POST' },
    )
    if (generation !== openGeneration) return
    if (!response.success) {
      error.value = response.message || 'Could not retry.'
      return
    }
    await refreshActive()
  }

  /** Leaves an emoji on a partner's text, or takes it back with null. */
  async function react(messageId: number, reaction: ChatReaction | null) {
    const thread = active.value
    const find = () =>
      active.value?.thread.id === thread?.thread.id
        ? active.value?.messages.find((row) => row.id === messageId)
        : undefined
    const row = find()
    if (!thread || row?.sender !== 'PARTNER') return false
    const before = row.reaction ?? null
    row.reaction = reaction
    const response = await performFetch<{ id: number }>(
      `/api/chat-threads/${thread.thread.id}/messages/${messageId}`,
      { method: 'PATCH', body: JSON.stringify({ reaction }) },
    )
    const now = find()
    if (response.success) {
      if (now) now.reaction = reaction
      return true
    }
    if (now) now.reaction = before
    error.value = response.message || 'Could not save the reaction.'
    return false
  }

  const deleting = ref(false)
  /** Deletes one text of the open thread for good. */
  async function deleteText(messageId: number) {
    const thread = active.value
    if (!thread || deleting.value) return false
    const id = thread.thread.id
    deleting.value = true
    error.value = ''
    try {
      const response = await performFetch<{ id: number }>(
        `/api/chat-threads/${id}/messages/${messageId}`,
        { method: 'DELETE' },
      )
      if (active.value?.thread.id !== id) return response.success
      if (!response.success) {
        error.value = response.message || 'Could not delete the text.'
        return false
      }
      active.value.messages = active.value.messages.filter(
        (row) => row.id !== messageId,
      )
      await refreshActive()
      return true
    } finally {
      deleting.value = false
    }
  }

  /** Deletes one of the viewer's threads, and everything in it, for good. */
  async function deleteThread(id: number) {
    const account = user.user?.id
    if (!account || !allowed.value || deleting.value) return false
    deleting.value = true
    error.value = ''
    try {
      const response = await performFetch<{ id: number }>(
        '/api/chat-threads/' + id,
        { method: 'DELETE' },
      )
      if (account !== user.user?.id) return false
      if (!response.success) {
        error.value = response.message || 'Could not delete the chat.'
        return false
      }
      threads.value = threads.value.filter((row) => row.id !== id)
      if (active.value?.thread.id === id) closeThread()
      void fetchThreads()
      return true
    } finally {
      deleting.value = false
    }
  }

  /** How a partner's text was written, or null when it cannot be read. */
  async function loadReplyDetails(messageId: number) {
    const thread = active.value
    if (!thread) return null
    const response = await performFetch<ChatReplyDetails>(
      `/api/chat-threads/${thread.thread.id}/messages/${messageId}`,
      { cache: 'no-store' },
    )
    return response.success ? (response.data ?? null) : null
  }

  const branching = ref(false)
  let branchAttempt: { key: string; requestId: string } | null = null
  /** Opens a new thread that carries on from a partner's text. */
  async function branchFrom(messageId: number) {
    const thread = active.value
    const account = user.user?.id
    const visit = threadSessionGeneration
    if (!thread || !account || branching.value) return false
    const id = thread.thread.id
    const key = [account, visit, id, messageId].join(':')
    if (branchAttempt?.key !== key)
      branchAttempt = { key, requestId: newRequestId() }
    branching.value = true
    error.value = ''
    try {
      const response = await performFetch<{ threadId: number }>(
        `/api/chat-threads/${id}/branch`,
        {
          method: 'POST',
          body: JSON.stringify({
            messageId,
            requestId: branchAttempt.requestId,
          }),
        },
      )
      if (
        account !== user.user?.id ||
        visit !== threadSessionGeneration ||
        active.value?.thread.id !== id
      )
        return false
      if (!response.success || !response.data?.threadId) {
        error.value = response.message || 'Could not start a thread from there.'
        return false
      }
      branchAttempt = null
      await openThread(response.data.threadId)
      return true
    } finally {
      branching.value = false
    }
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

  /** Deals a chance encounter or a crossover and opens it. passThreadId
   * passes on the encounter it replaces. Returns the new thread id. */
  async function startEncounter(
    kind: EncounterKind,
    mode: ChatCompanionMode,
    passThreadId: number | null = null,
  ): Promise<number | null> {
    if (dealing.value) return null
    dealing.value = kind
    error.value = ''
    notice.value = ''
    try {
      const response = await performFetch<{ threadId: number; name: string }>(
        '/api/chat-threads/encounter',
        {
          method: 'POST',
          body: JSON.stringify({ kind, mode, passThreadId }),
        },
      )
      if (passThreadId && response.success)
        threads.value = threads.value.filter((row) => row.id !== passThreadId)
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not deal an encounter.'
        return null
      }
      await openThread(response.data.threadId)
      return response.data.threadId
    } finally {
      dealing.value = null
    }
  }

  /** Deals the next encounter of the same kind as the open one. */
  async function nextEncounter(mode: ChatCompanionMode) {
    const detail = active.value
    if (!detail || !isEncounter.value) return null
    const kind: EncounterKind =
      detail.thread.origin === 'CROSSOVER' ? 'crossover' : 'chance'
    return startEncounter(kind, mode, detail.thread.id)
  }

  /** Keeps the open encounter by pinning it to favorites. */
  async function keepEncounter() {
    const detail = active.value
    if (!detail || detail.thread.isFavorite) return
    await toggleFavorite(detail.thread.id)
  }

  async function fetchResponders() {
    if (!allowed.value || !user.isAdmin) return false
    const account = user.user?.id
    const visit = threadSessionGeneration
    const response = await performFetch<{
      responders: ChatResponder[]
      automatic?: { standard: string | null; mature?: string | null }
    }>('/api/chat-threads/responders', { cache: 'no-store' })
    if (
      account !== user.user?.id ||
      visit !== threadSessionGeneration ||
      !user.isAdmin ||
      !response.success ||
      !response.data
    )
      return false
    responders.value = response.data.responders
    automaticResponders.value = response.data.automatic ?? null
    return true
  }

  /** Saves the file a text carries to the viewer's device. Returns what went
   * wrong, or an empty line. */
  async function downloadFile(threadId: number, messageId: number) {
    const failed = 'The file could not be downloaded.'
    const token = user.token || user.user?.token || ''
    try {
      const response = await fetch(
        `/api/chat-threads/${threadId}/files/${messageId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
          signal: AbortSignal.timeout(FILE_TIMEOUT_MS),
        },
      )
      if (!response.ok) {
        const problem = (await response.json().catch(() => null)) as {
          message?: string
        } | null
        return problem?.message || failed
      }
      const name =
        active.value?.thread.id === threadId
          ? active.value.messages.find((row) => row.id === messageId)?.file
              ?.name
          : null
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = name || 'file'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      return ''
    } catch {
      return failed
    }
  }

  /** The picture a text carries, ready for an img. */
  async function loadPicture(
    threadId: number,
    messageId: number,
    full = false,
  ) {
    const generation = openGeneration
    const account = user.user?.id
    if (!account || active.value?.thread.id !== threadId) return null
    const response = await performFetch<{ jpeg: string }>(
      `/api/chat-threads/${threadId}/pictures/${messageId}${full ? '?full=1' : ''}`,
      { cache: 'no-store' },
    )
    if (
      generation !== openGeneration ||
      account !== user.user?.id ||
      active.value?.thread.id !== threadId
    )
      return null
    return response.success && response.data
      ? 'data:image/jpeg;base64,' + response.data.jpeg
      : null
  }

  async function saveReplyControls(patch: ChatReplyControlsPatch) {
    const threadId = active.value?.thread.id
    const account = user.user?.id
    const visit = threadSessionGeneration
    if (!threadId || !account || !user.isAdmin) return false
    const response = await performFetch<{
      id: number
      responder: string | null
      replyTokens: number | null
    }>('/api/chat-threads/' + threadId + '/responder', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
    if (
      active.value?.thread.id !== threadId ||
      account !== user.user?.id ||
      !user.isAdmin ||
      visit !== threadSessionGeneration
    )
      return false
    if (!response.success || response.data?.id !== threadId) {
      error.value = response.message || 'Could not save reply settings.'
      return false
    }
    if (patch.responder !== undefined)
      active.value.thread.responder = response.data.responder
    if (patch.replyTokens !== undefined)
      active.value.thread.replyTokens = response.data.replyTokens
    return true
  }

  function setResponder(responder: string | null) {
    return saveReplyControls({ responder })
  }

  function setReplyTokens(replyTokens: number | null) {
    return saveReplyControls({ replyTokens })
  }

  watch(
    () => [
      user.user?.id,
      allowed.value,
      user.isAdmin,
      user.showMature,
      user.isMaturityRestricted,
    ],
    () => {
      threadListGeneration++
      threadSessionGeneration++
      partnerGeneration++
      loadingPartners.value = false
      savingFresh.value = false
      enabled.value = false
      canSwitch.value = false
      threadListLoading.value = false
      threadListError.value = ''
      resetBrowse()
      closeThread()
      threads.value = []
      presets.value = []
      characters.value = []
      responders.value = []
      automaticResponders.value = null
    },
    { flush: 'sync' },
  )

  return {
    allowed,
    enabled,
    canSwitch,
    threads,
    sortedThreads,
    threadListLoading,
    threadListError,
    presets,
    characters,
    partnerSearch,
    browseSource,
    browseSearch,
    browseResults,
    browsePage,
    browseHasNext,
    browsing,
    savingFresh,
    avatarBusy,
    avatarNotice,
    responders,
    automaticResponders,
    dealing,
    active,
    activeMessages,
    activeExpression,
    activeSpeaker,
    isEncounter,
    deleting,
    deleteText,
    deleteThread,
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
    resetBrowse,
    browsePartners,
    createFreshPartner,
    requestAvatar,
    redrawActiveAvatar,
    openThread,
    openPartner,
    createNamedThread,
    openCompanionThread,
    openFreshThread,
    resolveCompanionCard,
    updateThreadMetadata,
    closeThread,
    refreshActive,
    send,
    retry,
    react,
    loadReplyDetails,
    branching,
    branchFrom,
    toggleFavorite,
    startEncounter,
    nextEncounter,
    keepEncounter,
    fetchResponders,
    setResponder,
    setReplyTokens,
    loadPicture,
    downloadFile,
    stopPolling,
  }
})
