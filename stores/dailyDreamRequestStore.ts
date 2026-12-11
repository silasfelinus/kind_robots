import { defineStore } from 'pinia'
import { performFetch } from '@/stores/utils'
import {
  normalizeDailyDreamDraft,
  type DailyDreamRequestInput,
} from '@/utils/dailyDreamRequest'

export type DailyDreamDraft = {
  id: number
  userId: number
  requestKey: string
  revision: number
  status: string
  isPublic: boolean
  isMature: boolean
  input: DailyDreamRequestInput
  createdAt: string
  updatedAt: string
}

export type DailyDreamDraftPage = {
  items: DailyDreamDraft[]
  nextBefore: number | null
}

const endpoint = '/api/daily-dream-studio/requests'

export const useDailyDreamRequestStore = defineStore(
  'dailyDreamRequestStore',
  () => {
    async function list(before?: number): Promise<DailyDreamDraftPage> {
      const result = await performFetch<DailyDreamDraftPage>(
        before ? `${endpoint}?before=${before}` : endpoint,
        { cache: 'no-store' },
      )
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Could not load drafts.')
      }
      return result.data
    }

    async function save(
      requestKey: string,
      value: unknown,
      existing?: Pick<DailyDreamDraft, 'id' | 'revision'> | null,
    ): Promise<DailyDreamDraft> {
      const draft = normalizeDailyDreamDraft(value)
      const result = await performFetch<DailyDreamDraft>(
        existing ? `${endpoint}/${existing.id}` : endpoint,
        {
          method: existing ? 'PATCH' : 'POST',
          body: JSON.stringify(
            existing
              ? { revision: existing.revision, action: 'edit', ...draft }
              : { requestKey, ...draft },
          ),
        },
      )
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Could not save draft.')
      }
      return result.data
    }

    async function cancel(draft: DailyDreamDraft): Promise<DailyDreamDraft> {
      const result = await performFetch<DailyDreamDraft>(
        `${endpoint}/${draft.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ revision: draft.revision, action: 'cancel' }),
        },
      )
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Could not cancel draft.')
      }
      return result.data
    }

    return { list, save, cancel }
  },
)
