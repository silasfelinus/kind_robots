import { defineStore } from 'pinia'
import { performFetch } from '@/stores/utils'
import type {
  DailyDreamPresetCard,
  DailyDreamPresetDraft,
  DailyDreamPresetLine,
  DailyDreamPresetLineInput,
} from '@/utils/dailyDreamPresets'
import type { DailyDreamQueueOverview } from '@/utils/dailyDreamBatchEstimate'
import type { DailyDreamSchedule } from '@/stores/dailyDreamRequestStore'

const presets = '/api/daily-dream-studio/presets'
const batches = '/api/daily-dream-studio/preset-batches'
type Page = {
  starters: DailyDreamPresetCard[]
  items: DailyDreamPresetCard[]
  nextBefore: number | null
}
type LinePage = { items: DailyDreamPresetLine[]; nextBefore: number | null }
type Enqueued = {
  line: DailyDreamPresetLine
  requests: {
    id: number
    ordinal: number
    status: string
    schedule: DailyDreamSchedule | null
  }[]
}

export const useDailyDreamPresetStore = defineStore(
  'dailyDreamPresetStore',
  () => {
    async function list(before?: number) {
      const result = await performFetch<Page>(
        before ? presets + '?before=' + before : presets,
        { cache: 'no-store' },
      )
      if (!result.success || !result.data)
        throw new Error(result.message || 'Could not load presets.')
      return result.data
    }
    async function save(
      presetKey: string,
      draft: DailyDreamPresetDraft,
      revision?: number,
    ) {
      const result = await performFetch<DailyDreamPresetCard>(
        revision ? presets + '/' + encodeURIComponent(presetKey) : presets,
        {
          method: revision ? 'PATCH' : 'POST',
          body: JSON.stringify(
            revision
              ? { ...draft, action: 'edit', revision }
              : { ...draft, presetKey },
          ),
        },
      )
      if (!result.success || !result.data)
        throw new Error(result.message || 'Could not save preset.')
      return result.data
    }
    async function archive(presetKey: string, revision: number) {
      const result = await performFetch<{ archived: boolean }>(
        presets + '/' + encodeURIComponent(presetKey),
        {
          method: 'PATCH',
          body: JSON.stringify({ action: 'archive', revision }),
        },
      )
      if (!result.success || !result.data?.archived)
        throw new Error(result.message || 'Could not remove preset.')
    }
    async function prepare(line: DailyDreamPresetLineInput) {
      const result = await performFetch<DailyDreamPresetLine>(batches, {
        method: 'POST',
        body: JSON.stringify(line),
      })
      if (!result.success || !result.data)
        throw new Error(result.message || 'Could not prepare batch.')
      return result.data
    }
    async function enqueue(lineId: number) {
      const result = await performFetch<Enqueued>(
        batches + '/' + lineId + '/enqueue',
        { method: 'POST' },
      )
      if (!result.success || !result.data)
        throw new Error(result.message || 'Could not submit batch.')
      return result.data
    }
    async function overview() {
      const result = await performFetch<DailyDreamQueueOverview>(
        batches + '/overview',
        { cache: 'no-store' },
      )
      if (!result.success || !result.data)
        throw new Error(result.message || 'Queue timing unavailable.')
      return result.data
    }
    async function listLines(before?: number, batchKey?: string) {
      const params = new URLSearchParams()
      if (before) params.set('before', String(before))
      if (batchKey) params.set('batchKey', batchKey)
      const result = await performFetch<LinePage>(batches + '?' + params, {
        cache: 'no-store',
      })
      if (!result.success || !result.data)
        throw new Error(result.message || 'Could not load batches.')
      return result.data
    }
    async function submitPrepared(
      prepared: DailyDreamPresetLine[],
      shouldContinue: () => boolean,
      receive: (result: Enqueued) => void,
    ): Promise<boolean> {
      let pending = prepared.filter((line) => line.nextOrdinal !== null)
      while (pending.length && shouldContinue()) {
        const next: DailyDreamPresetLine[] = []
        for (const line of pending) {
          if (!shouldContinue()) return false
          const result = await enqueue(line.id)
          if (!shouldContinue()) return false
          receive(result)
          if (result.line.nextOrdinal !== null) {
            if (result.line.submitted <= line.submitted)
              throw new Error('Batch made no progress. Resume to retry.')
            next.push(result.line)
          }
        }
        pending = next
      }
      return !pending.length && shouldContinue()
    }
    return {
      list,
      save,
      archive,
      prepare,
      enqueue,
      listLines,
      submitPrepared,
      overview,
    }
  },
)
