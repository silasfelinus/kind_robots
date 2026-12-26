import { defineStore } from 'pinia'
import type { ChatPartnerCard } from '@/utils/chatFriend'
import type { PartnerThreadHistoryRow } from '@/utils/chatPartnerThreadHistory'

export const useChatPartnerHistoryStore = defineStore(
  'chat-partner-history',
  () => {
    const user = useUserStore()
    const friend = useChatFriendStore()
    const partner = shallowRef<ChatPartnerCard | null>(null)
    const threads = shallowRef<PartnerThreadHistoryRow[]>([])
    const loading = ref(false)
    const nextBefore = ref<number | null>(null)
    const error = ref('')
    const requestedMore = ref(false)
    const selected = ref<number | null>(null)
    let generation = 0

    function clear() {
      generation++
      loading.value = false
      partner.value = null
      threads.value = []
      nextBefore.value = null
      error.value = ''
      requestedMore.value = false
      selected.value = null
    }

    async function load(more = false) {
      const account = user.user?.id
      const target = partner.value
      if (
        !account ||
        !friend.allowed ||
        !target ||
        loading.value ||
        (more && !nextBefore.value)
      )
        return
      const request = ++generation
      const current = () =>
        request === generation &&
        account === user.user?.id &&
        friend.allowed &&
        target === partner.value
      const query = new URLSearchParams({
        partnerKind: target.kind,
        partnerId: String(target.id),
      })
      if (more) query.set('before', String(nextBefore.value))
      requestedMore.value = more
      error.value = ''
      loading.value = true
      try {
        const response = await performFetch<{
          items: PartnerThreadHistoryRow[]
          nextBefore: number | null
        }>('/api/chat-threads/history?' + query, { cache: 'no-store' })
        if (!current()) return
        if (!response.success || !Array.isArray(response.data?.items)) {
          error.value = response.message || 'Could not load saved threads.'
          return
        }
        const { items, nextBefore: before } = response.data
        const byId = new Map(
          (more ? threads.value : []).map((row) => [row.id, row]),
        )
        for (const row of items) byId.set(row.id, row)
        threads.value = [...byId.values()]
        nextBefore.value = before
      } catch {
        if (current()) error.value = 'Could not load saved threads.'
      } finally {
        if (current()) loading.value = false
      }
    }

    function browse(card: ChatPartnerCard) {
      if (!friend.allowed) return
      clear()
      partner.value = card
      void load()
    }

    function retry() {
      return load(requestedMore.value)
    }
    watch(() => [user.user?.id, friend.allowed, user.isAdmin], clear, {
      flush: 'sync',
    })
    return {
      browse,
      clear,
      error,
      load,
      loading,
      nextBefore,
      partner,
      retry,
      selected,
      threads,
    }
  },
)
