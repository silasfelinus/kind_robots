import { computed } from 'vue'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import {
  createOnlineMatchClient,
  type OnlineMatchRequest,
} from '~/utils/multiplayer/onlineMatchClient'

export type {
  OnlineMatchSummary,
  OnlineMatchView,
} from '~/utils/multiplayer/onlineMatchClient'

export function useOnlineGameMatch<B, C>(game: string) {
  const user = useUserStore()
  const account = computed(() => user.authenticatedUserId)
  async function request<T>(
    url: string,
    body?: OnlineMatchRequest,
  ): Promise<T> {
    const result = await performFetch<T>(
      url,
      body ? { method: 'POST', body: JSON.stringify(body) } : {},
      1,
    )
    if (!result.success || !result.data)
      throw new Error(result.message || 'Match service unavailable.')
    return result.data
  }
  return createOnlineMatchClient<B, C>(
    game,
    account,
    () => user.initialize(),
    request,
  )
}
