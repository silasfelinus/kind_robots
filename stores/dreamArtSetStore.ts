import { defineStore } from 'pinia'
import { performFetch } from '@/stores/utils'
import type {
  DreamArtSetPage,
  DreamArtSetCheckpoint,
  DreamArtSetPreview,
  DreamArtSetStatus,
} from '@/utils/dreamArtSetUi'
import type { DreamArtSetInput } from '@/utils/dreamArtSet'

export const useDreamArtSetStore = defineStore('dreamArtSetStore', () => {
  const endpoint = '/api/daily-dream-studio/art-sets'
  async function request<T>(
    path: string,
    options: RequestInit = {},
  ): Promise<T> {
    const result = await performFetch<T>(
      path,
      { ...options, cache: 'no-store' },
      1,
      30000,
    )
    if (!result.success || !result.data)
      throw new Error(result.message || 'Art Set request failed.')
    return result.data
  }
  function list(before = 0) {
    return request<DreamArtSetPage>(endpoint + '?before=' + before)
  }
  function create(input: DreamArtSetInput) {
    return request<{ id: number; existing: boolean }>(endpoint, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  }
  function preview(id: number, chunk: number) {
    return request<DreamArtSetPreview>(
      endpoint + '/' + id + '/preview?chunk=' + chunk,
    )
  }
  function status(id: number) {
    return request<DreamArtSetStatus>(endpoint + '/' + id)
  }
  function dispatch(id: number, ordinal: number, retryJobId?: number) {
    return request<{ jobId: number; status: string }>('/api/art/enqueue', {
      method: 'POST',
      body: JSON.stringify({
        dreamArtSetId: id,
        ordinal,
        ...(retryJobId === undefined ? {} : { retryJobId }),
      }),
    })
  }
  function checkpoints(isPublic: boolean, isMature: boolean, after = 0) {
    return request<{
      items: DreamArtSetCheckpoint[]
      nextAfter: number | null
    }>(
      endpoint +
        '/checkpoints?public=' +
        isPublic +
        '&mature=' +
        isMature +
        '&after=' +
        after,
    )
  }
  function cancel(id: number, ordinal: number, jobId: number) {
    return request<{ jobId: number }>(endpoint + '/' + id + '/cancel', {
      method: 'POST',
      body: JSON.stringify({ ordinal, jobId }),
    })
  }
  function attach(
    id: number,
    targetType: string,
    targetId: number,
    ordinals: number[],
  ) {
    return request<{ artImageIds: number[] }>(endpoint + '/' + id + '/attach', {
      method: 'POST',
      body: JSON.stringify({ targetType, targetId, ordinals }),
    })
  }
  function targets(id: number, type: string, search: string, after = 0) {
    const query = new URLSearchParams({ type, search, after: String(after) })
    return request<{
      items: { id: number; label: string }[]
      nextAfter: number | null
    }>(endpoint + '/' + id + '/targets?' + query)
  }
  return {
    list,
    create,
    preview,
    status,
    dispatch,
    checkpoints,
    cancel,
    attach,
    targets,
  }
})
