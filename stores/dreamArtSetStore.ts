import { defineStore } from 'pinia'
import { performFetch } from '@/stores/utils'
import type {
  DreamArtSetPage,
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
  return { list, create, preview, status, dispatch }
})
