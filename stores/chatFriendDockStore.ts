// stores/chatFriendDockStore.ts
//
// Serendipity's header icon: its unread badge, the messages drawer it opens
// (Serendipity, favorites, recent chats, a new-chat picker) and switching
// between favorites. Texting itself stays in chatFriendStore; this store
// opens threads through it and keeps a light badge check running while the
// icon is on screen. serendipityHeaderIcon holds whether the icon shows.
import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import { useSerendipityHeaderIconStore } from '@/stores/serendipityHeaderIcon'
import type { ChatFriendThreadSummary } from '@/stores/chatFriendStore'
import { performFetch } from '@/stores/utils'
import type { ChatPartnerCard } from '@/utils/chatFriend'
import {
  badgeText,
  dockPollDelay,
  dockSections,
  findHostPreset,
  isFullChatPage,
  moveFavorite,
  nextFavoriteId,
} from '@/utils/chatFriendDock'

const LAST_THREAD_KEY = 'kr-chat-friend-last-thread'

type UnreadCheck = {
  enabled: boolean
  unreadTotal: number
  waiting: boolean
  latestAt: string | null
}

export const useChatFriendDockStore = defineStore('chatFriendDock', () => {
  const user = useUserStore()
  const chat = useChatFriendStore()
  const icon = useSerendipityHeaderIconStore()
  const open = ref(false)
  /** The window covers the page it was opened on, without leaving it. */
  const expanded = ref(false)
  const pane = ref<'home' | 'new'>('home')
  const path = ref('/')
  const started = ref(false)
  const unreadTotal = ref(0)
  const lastThreadId = ref<number | null>(null)
  const pageListRequests = ref(0)
  let contextGeneration = 0
  let waiting = false
  let signature = ''
  let pollTimer: ReturnType<typeof setTimeout> | null = null

  const onFullPage = computed(() => isFullChatPage(path.value))
  const visible = computed(
    () => chat.allowed && icon.shown && !onFullPage.value,
  )
  const sections = computed(() => dockSections(chat.threads))
  const hostPreset = computed(() => findHostPreset(chat.presets))
  const favoriteIds = computed(() =>
    sections.value.favorites.map((row) => row.id),
  )
  const view = computed(() => (chat.active ? 'thread' : pane.value))
  const buttonPartner = computed<ChatPartnerCard | null>(() => {
    if (chat.active) return chat.active.partner
    const last = chat.threads.find((row) => row.id === lastThreadId.value)
    return last?.partner ?? sections.value.host?.partner ?? null
  })
  const badge = computed(() => badgeText(unreadTotal.value))

  watch(
    () => chat.active?.thread.id,
    (id) => {
      if (!open.value || !id) return
      pane.value = 'home'
      rememberThread(id)
    },
  )

  function readLastThread() {
    if (!import.meta.client) return
    const stored = Number(
      localStorage.getItem(LAST_THREAD_KEY + ':' + user.user?.id),
    )
    lastThreadId.value =
      Number.isSafeInteger(stored) && stored > 0 ? stored : null
  }

  function rememberThread(id: number) {
    lastThreadId.value = id
    if (import.meta.client && user.user?.id)
      localStorage.setItem(LAST_THREAD_KEY + ':' + user.user.id, String(id))
  }

  function stopPolling() {
    if (pollTimer) clearTimeout(pollTimer)
    pollTimer = null
  }

  function schedulePoll() {
    stopPolling()
    if (!import.meta.client || !started.value) return
    const hidden = document.visibilityState === 'hidden'
    pollTimer = setTimeout(
      () => {
        void checkUnread()
      },
      dockPollDelay(waiting, hidden),
    )
  }

  async function checkUnread() {
    const account = user.user?.id
    const generation = contextGeneration
    if (!chat.allowed || !account) return
    const response = await performFetch<UnreadCheck>(
      '/api/chat-threads/unread',
      { cache: 'no-store' },
    )
    if (
      generation !== contextGeneration ||
      account !== user.user?.id ||
      !chat.allowed ||
      !started.value
    )
      return
    if (response.success && response.data) {
      chat.enabled = response.data.enabled
      unreadTotal.value = response.data.unreadTotal
      waiting = response.data.waiting
      const next =
        response.data.unreadTotal + '|' + (response.data.latestAt ?? '')
      if (next !== signature) {
        signature = next
        if (open.value || chat.threads.length) await chat.fetchThreads()
      }
    }
    if (generation === contextGeneration) schedulePoll()
  }

  async function start() {
    if (started.value || !chat.allowed) return
    started.value = true
    readLastThread()
    const generation = contextGeneration
    await chat.fetchControl()
    if (generation === contextGeneration) await checkUnread()
  }

  function stop() {
    started.value = false
    stopPolling()
  }

  function setPath(next: string) {
    path.value = next
    if (!visible.value && open.value) close()
  }

  async function openDrawer() {
    open.value = true
    pane.value = 'home'
    await Promise.all([
      chat.fetchThreads(),
      chat.presets.length ? Promise.resolve() : chat.fetchPartners(''),
    ])
  }

  function close() {
    open.value = false
    pane.value = 'home'
    if (chat.active) chat.closeThread()
  }

  async function toggle() {
    if (onFullPage.value) pageListRequests.value++
    else if (open.value) close()
    else await openDrawer()
  }

  async function openThread(id: number) {
    pane.value = 'home'
    const generation = contextGeneration
    await chat.openThread(id)
    if (generation !== contextGeneration) return
    if (chat.active?.thread.id === id && !chat.error) rememberThread(id)
    unreadTotal.value = chat.threads.reduce(
      (sum, row) => sum + row.unreadCount,
      0,
    )
  }

  async function openSummary(row: ChatFriendThreadSummary) {
    await openThread(row.id)
  }

  async function openPartner(card: ChatPartnerCard) {
    pane.value = 'home'
    const generation = contextGeneration
    await chat.openPartner(card)
    if (
      generation === contextGeneration &&
      chat.active?.partner.key === card.key &&
      !chat.error
    )
      rememberThread(chat.active.thread.id)
  }

  function back() {
    chat.closeThread()
    pane.value = 'home'
  }

  function showPicker() {
    if (chat.active) chat.closeThread()
    pane.value = 'new'
    if (!chat.presets.length && !chat.loadingPartners)
      void chat.fetchPartners('')
  }

  async function cycleFavorite() {
    if (onFullPage.value) {
      pageListRequests.value++
      return
    }
    const current = chat.active?.thread.id ?? lastThreadId.value
    const next = nextFavoriteId(favoriteIds.value, current)
    if (next === null) {
      await openDrawer()
      return
    }
    open.value = true
    await openThread(next)
  }

  async function reorderFavorite(id: number, step: -1 | 1) {
    const order = moveFavorite(favoriteIds.value, id, step)
    if (!order) return
    const before = chat.threads.map((row) => ({
      id: row.id,
      favoriteOrder: row.favoriteOrder,
    }))
    order.forEach((threadId, index) => {
      const row = chat.threads.find((item) => item.id === threadId)
      if (row) row.favoriteOrder = index + 1
    })
    const response = await performFetch<{ order: number[] }>(
      '/api/chat-threads/favorites',
      { method: 'PATCH', body: JSON.stringify({ order }) },
    )
    if (!response.success) {
      for (const saved of before) {
        const row = chat.threads.find((item) => item.id === saved.id)
        if (row) row.favoriteOrder = saved.favoriteOrder
      }
      chat.error = response.message || 'Could not reorder pinned chats.'
      await chat.fetchThreads()
    }
  }

  watch(
    () => [
      user.user?.id,
      chat.allowed,
      user.isAdmin,
      user.showMature,
      user.isMaturityRestricted,
    ],
    () => {
      contextGeneration++
      close()
      stop()
      unreadTotal.value = 0
      lastThreadId.value = null
      signature = ''
      waiting = false
      if (import.meta.client && chat.allowed) void start()
    },
    { flush: 'sync' },
  )

  return {
    open,
    expanded,
    pane,
    view,
    started,
    visible,
    onFullPage,
    sections,
    hostPreset,
    favoriteIds,
    buttonPartner,
    badge,
    unreadTotal,
    lastThreadId,
    pageListRequests,
    start,
    stop,
    setPath,
    checkUnread,
    openDrawer,
    close,
    toggle,
    openThread,
    openSummary,
    openPartner,
    back,
    showPicker,
    cycleFavorite,
    reorderFavorite,
  }
})
