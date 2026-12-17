import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'

type Notice = {
  id: number
  title: string
  body: string | null
  type: 'ADMIN' | 'SYSTEM'
  isRead: boolean
  createdAt: string
}

export const useOperationsInboxStore = defineStore('operationsInbox', () => {
  const user = useUserStore()
  const items = ref<Notice[]>([])
  const unread = ref<number | null>(null)
  const loading = ref(false)
  const action = ref<number | null>(null)
  const error = ref('')
  let epoch = 0

  function clear() {
    epoch++
    items.value = []
    unread.value = null
    loading.value = false
    action.value = null
    error.value = ''
  }
  function currentScope() {
    const owner = user.userId
    const revision = epoch
    return () =>
      user.isAdmin &&
      owner !== null &&
      user.userId === owner &&
      epoch === revision
  }
  async function refresh() {
    if (!user.isAdmin || loading.value) return
    const current = currentScope()
    loading.value = true
    try {
      const receipt = await performFetch<{
        userId: number
        items: Notice[]
        unreadCount: number
      }>(
        '/api/serendipity/inbox',
        { method: 'GET', cache: 'no-store', redirect: 'error' },
        1,
        15000,
      )
      if (!current()) return
      if (
        !receipt.success ||
        receipt.data?.userId !== user.userId ||
        !Array.isArray(receipt.data.items) ||
        !Number.isSafeInteger(receipt.data.unreadCount) ||
        receipt.data.unreadCount < 0
      )
        throw Error('Unavailable')
      items.value = receipt.data.items
      unread.value = receipt.data.unreadCount
      error.value = ''
    } catch {
      if (current()) {
        items.value = []
        unread.value = null
        error.value = 'Inbox unavailable.'
      }
    } finally {
      if (current()) loading.value = false
    }
  }
  async function markRead(id: number) {
    if (
      !user.isAdmin ||
      action.value !== null ||
      loading.value ||
      !items.value.some((item) => item.id === id && !item.isRead)
    )
      return
    const current = currentScope()
    action.value = id
    try {
      const receipt = await performFetch(
        '/api/notifications/' + id + '/read',
        { method: 'POST' },
        1,
        15000,
      )
      if (!current()) return
      if (!receipt.success) throw Error('Not confirmed')
      await refresh()
    } catch {
      if (current())
        error.value =
          'Read acknowledgement not confirmed. Refresh before trying again.'
    } finally {
      if (current()) action.value = null
    }
  }
  const health = computed(() =>
    error.value
      ? ('error' as const)
      : unread.value === null
        ? ('unknown' as const)
        : unread.value > 0
          ? ('live' as const)
          : ('empty' as const),
  )
  watch(() => [user.isAdmin, user.userId], clear, { flush: 'sync' })
  return {
    items,
    unread,
    loading,
    action,
    error,
    health,
    refresh,
    markRead,
    clear,
  }
})
