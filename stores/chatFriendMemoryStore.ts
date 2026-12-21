// stores/chatFriendMemoryStore.ts
//
// Chat Friend memory (chat-friend phase 3): the memory panel for the open
// thread. Reads what the partner remembers, and lets the viewer add, edit,
// pin or forget memories, rename themselves, rewrite the summary, clear
// everything, and mute the partner's first texts.
import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import { closenessLabel, type ChatMemoryKind } from '@/utils/chatFriendMemory'

export type ChatFriendMemory = {
  id: number
  kind: ChatMemoryKind
  content: string
  importance: number
  pinned: boolean
  recallCount: number
  createdAt: string
  updatedAt: string
}

export type ChatFriendBond = {
  nickname: string | null
  messageCount: number
  callCount: number
  affinity: number
  summary: string | null
  digesting: boolean
  lastDigestAt: string | null
  since: string
  muteFirstTexts: boolean
}

export const useChatFriendMemoryStore = defineStore('chatFriendMemory', () => {
  const user = useUserStore()
  const open = ref(false)
  const threadId = ref<number | null>(null)
  const bond = ref<ChatFriendBond | null>(null)
  const memories = ref<ChatFriendMemory[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const error = ref('')
  let generation = 0
  let workReadGeneration = 0

  const closeness = computed(() => closenessLabel(bond.value?.affinity ?? 0))
  const openThreads = computed(() =>
    memories.value.filter((row) => row.kind === 'OPEN_THREAD'),
  )

  function reset() {
    bond.value = null
    memories.value = []
    error.value = ''
  }

  watch(
    () => [user.user?.id, user.isLoggedIn, user.isAdmin, user.isFamily],
    () => {
      workReadGeneration++
      forThread(null)
    },
    { flush: 'sync' },
  )

  function readThreadMemories(id: number) {
    return performFetch<{
      threadId: number
      bond: ChatFriendBond
      memories: ChatFriendMemory[]
    }>('/api/partner-memories?threadId=' + id, { cache: 'no-store' })
  }

  async function readWorkMemories(thread: number, accountId: number) {
    if (
      !Number.isSafeInteger(thread) ||
      thread <= 0 ||
      !user.isLoggedIn ||
      user.user?.id !== accountId ||
      !(user.isAdmin || user.isFamily)
    )
      return null
    const session = workReadGeneration
    const response = await readThreadMemories(thread)
    if (
      session !== workReadGeneration ||
      user.user?.id !== accountId ||
      !response.success ||
      response.data?.threadId !== thread ||
      !Array.isArray(response.data?.memories) ||
      response.data.memories.length > 200
    )
      return null
    return response.data.memories
  }

  async function load(id: number) {
    const current = ++generation
    loading.value = true
    error.value = ''
    try {
      const response = await readThreadMemories(id)
      if (current !== generation) return false
      if (!response.success || response.data?.threadId !== id) {
        error.value = response.message || 'Could not load the memories.'
        return false
      }
      threadId.value = response.data.threadId
      bond.value = response.data.bond
      memories.value = response.data.memories
      return true
    } finally {
      if (current === generation) loading.value = false
    }
  }

  async function show(id: number) {
    if (threadId.value !== id) reset()
    threadId.value = id
    open.value = true
    await load(id)
  }

  function hide() {
    open.value = false
  }

  function toggle(id: number) {
    if (open.value && threadId.value === id) hide()
    else void show(id)
  }

  function forThread(id: number | null) {
    if (id === threadId.value) return
    generation++
    open.value = false
    threadId.value = id
    reset()
  }

  async function add(content: string, kind: ChatMemoryKind = 'FACT') {
    if (!threadId.value || saving.value) return false
    saving.value = true
    error.value = ''
    try {
      const response = await performFetch<{ memory: ChatFriendMemory }>(
        '/api/partner-memories',
        {
          method: 'POST',
          body: JSON.stringify({ threadId: threadId.value, content, kind }),
        },
      )
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not save the memory.'
        return false
      }
      memories.value = [response.data.memory, ...memories.value]
      return true
    } finally {
      saving.value = false
    }
  }

  async function update(
    id: number,
    patch: Partial<
      Pick<ChatFriendMemory, 'content' | 'kind' | 'importance' | 'pinned'>
    >,
  ) {
    error.value = ''
    const response = await performFetch<{ memory: ChatFriendMemory }>(
      '/api/partner-memories/' + id,
      { method: 'PATCH', body: JSON.stringify(patch) },
    )
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not change the memory.'
      return false
    }
    const updated = response.data.memory
    memories.value = memories.value
      .map((row) => (row.id === id ? updated : row))
      .sort(
        (a, b) =>
          Number(b.pinned) - Number(a.pinned) ||
          b.importance - a.importance ||
          b.id - a.id,
      )
    return true
  }

  async function forget(id: number) {
    error.value = ''
    const response = await performFetch<{ id: number }>(
      '/api/partner-memories/' + id,
      { method: 'DELETE' },
    )
    if (!response.success) {
      error.value = response.message || 'Could not forget the memory.'
      return false
    }
    memories.value = memories.value.filter((row) => row.id !== id)
    return true
  }

  async function forgetAll() {
    if (!threadId.value) return false
    error.value = ''
    const response = await performFetch<{ bond: ChatFriendBond }>(
      `/api/chat-threads/${threadId.value}/memories`,
      { method: 'DELETE' },
    )
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not clear the memories.'
      return false
    }
    bond.value = response.data.bond
    memories.value = []
    return true
  }

  async function saveBond(patch: { nickname?: string; summary?: string }) {
    if (!threadId.value || saving.value) return false
    saving.value = true
    error.value = ''
    try {
      const response = await performFetch<{ bond: ChatFriendBond }>(
        `/api/chat-threads/${threadId.value}/bond`,
        { method: 'PATCH', body: JSON.stringify(patch) },
      )
      if (!response.success || !response.data) {
        error.value = response.message || 'Could not save that.'
        return false
      }
      bond.value = response.data.bond
      return true
    } finally {
      saving.value = false
    }
  }

  async function setMuteFirstTexts(muted: boolean) {
    if (!threadId.value) return false
    error.value = ''
    const response = await performFetch<{ muteFirstTexts: boolean }>(
      '/api/chat-threads/' + threadId.value,
      { method: 'PATCH', body: JSON.stringify({ muteFirstTexts: muted }) },
    )
    if (!response.success || !response.data) {
      error.value = response.message || 'Could not change that.'
      return false
    }
    if (bond.value) bond.value.muteFirstTexts = response.data.muteFirstTexts
    return true
  }

  return {
    open,
    threadId,
    bond,
    memories,
    loading,
    saving,
    error,
    closeness,
    openThreads,
    show,
    hide,
    toggle,
    forThread,
    load,
    readWorkMemories,
    add,
    update,
    forget,
    forgetAll,
    saveBond,
    setMuteFirstTexts,
  }
})
