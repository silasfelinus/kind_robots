import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'

type AgentOrder = {
  id: number
  title: string
  priority: 'HIGH' | 'NORMAL' | 'LOW'
  dueDate: string | null
  projectId: number | null
}

type AgentQueue = {
  userId: number
  count: number
  todos: AgentOrder[]
}

export const useSerendipityAgentStore = defineStore('serendipityAgent', () => {
  const user = useUserStore()
  const queue = ref<AgentQueue | null>(null)
  const loading = ref(false)
  const error = ref('')
  let generation = 0

  function clear() {
    generation++
    queue.value = null
    loading.value = false
    error.value = ''
  }

  async function refresh() {
    clear()
    const accountId = user.user?.id
    if (!user.isLoggedIn || !accountId || !(user.isAdmin || user.isFamily))
      return
    const session = generation
    loading.value = true
    try {
      const response = await performFetch<AgentQueue>(
        '/api/serendipity/todos',
        {
          cache: 'no-store',
          redirect: 'error',
        },
      )
      if (
        session !== generation ||
        user.user?.id !== accountId ||
        !user.isLoggedIn ||
        !(user.isAdmin || user.isFamily)
      )
        return
      const data = response.data
      if (
        !response.success ||
        !data ||
        data.userId !== accountId ||
        !Number.isSafeInteger(data.count) ||
        data.count < 0 ||
        !Array.isArray(data.todos) ||
        data.todos.length > 20
      ) {
        throw new Error('Agent queue unavailable.')
      }
      queue.value = data
    } catch {
      if (session === generation)
        error.value = 'Could not load your agent work queue.'
    } finally {
      if (session === generation) loading.value = false
    }
  }

  return { queue, loading, error, refresh, clear }
})
