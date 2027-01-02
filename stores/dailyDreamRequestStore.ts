import { defineStore } from 'pinia'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type { DailyDreamImageModelChoice } from '@/utils/dailyDreamImageModel'
import type { DailyDreamPitchIngredientLabels } from '@/utils/dailyDreamRecipeComposer'
import { loadDreamReferenceArt } from '@/utils/dailyDreamReferenceArt'
import type {
  StudioArtSetCompletionCard,
  StudioCompletionCard,
  StudioCompletionPage,
} from '@/utils/dailyDreamCompletionFeed'
import type { DailyDreamSharedPage } from '@/utils/dailyDreamShared'
import type {
  DreamPitchReaction,
  DreamPitchReactionSummary,
} from '@/utils/dailyDreamPitchReactions'
import {
  normalizeDailyDreamDraft,
  type DailyDreamReferenceKind,
  type DailyDreamReferencePage,
  type DailyDreamRequestInput,
} from '@/utils/dailyDreamRequest'

export type DailyDreamPitchRow = {
  id: number
  outputId: number
  round: number
  ordinal: number
  provider: string
  title: string
  body: string
  createdAt: string
}

export type DailyDreamOutputRow = {
  id: number
  outputKey: string
  kind: string
  status: string
  revision: number
  pitchRound: number
  selectedPitchId: number | null
  selectionComment: string | null
  attempts: number
  lastError: string | null
  entityType: string | null
  entityId: number | null
  Pitches: DailyDreamPitchRow[]
}

export type DailyDreamDraft = {
  id: number
  userId: number
  requestKey: string
  revision: number
  status: string
  isPublic: boolean
  isMature: boolean
  input: DailyDreamRequestInput
  submittedAt: string | null
  provider?: 'agent' | 'local'
  queuePosition?: number
  attempts?: number
  lastError?: string | null
  nextAttemptAt?: string | null
  providerState?: string | null
  createdAt: string
  updatedAt: string
  Outputs?: DailyDreamOutputRow[]
  schedule?: DailyDreamSchedule | null
}

export type DailyDreamSchedule = {
  stage: 'pitch' | 'create'
  etaDay: string | null
  position: number
  providerState:
    'READY' | 'WAITING_FOR_WORKER' | 'WAITING_FOR_GPU' | 'PROVIDER_UNAVAILABLE'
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

    async function listShared(before = 0): Promise<DailyDreamSharedPage> {
      const result = await performFetch<DailyDreamSharedPage>(
        `${endpoint}/shared?before=${before}`,
        { cache: 'no-store' },
      )
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Could not load shared requests.')
      }
      return result.data
    }

    async function save(
      requestKey: string,
      value: unknown,
      existing?: Pick<DailyDreamDraft, 'id' | 'revision' | 'status'> | null,
    ): Promise<DailyDreamDraft> {
      const draft = normalizeDailyDreamDraft(value)
      const result = await performFetch<DailyDreamDraft>(
        existing ? `${endpoint}/${existing.id}` : endpoint,
        {
          method: existing ? 'PATCH' : 'POST',
          body: JSON.stringify(
            existing
              ? {
                  revision: existing.revision,
                  action: existing.status === 'DRAFT' ? 'edit' : 'edit-queued',
                  ...draft,
                }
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

    async function submit(draft: DailyDreamDraft): Promise<DailyDreamDraft> {
      const result = await performFetch<DailyDreamDraft>(
        `${endpoint}/${draft.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ revision: draft.revision, action: 'submit' }),
        },
      )
      if (!result.success || !result.data) {
        throw Object.assign(
          new Error(result.message || 'Could not submit request.'),
          { status: result.status },
        )
      }
      return result.data
    }

    async function selectPitch(
      request: Pick<DailyDreamDraft, 'id'>,
      output: Pick<DailyDreamOutputRow, 'outputKey' | 'revision'>,
      pitchId: number,
      comment?: string,
      imageModel?: DailyDreamImageModelChoice | null,
    ): Promise<DailyDreamDraft> {
      const result = await performFetch<DailyDreamDraft>(
        `${endpoint}/${request.id}/outputs/${encodeURIComponent(output.outputKey)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            revision: output.revision,
            pitchId,
            comment: comment ?? null,
            ...(imageModel === undefined ? {} : { imageModel }),
          }),
        },
      )
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Could not select pitch.')
      }
      return result.data
    }

    async function reroute(
      request: Pick<DailyDreamDraft, 'id' | 'revision'>,
      provider: 'agent' | 'local',
    ): Promise<DailyDreamDraft> {
      const result = await performFetch<DailyDreamDraft>(
        `${endpoint}/${request.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            revision: request.revision,
            action: 'reroute',
            provider,
          }),
        },
      )
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Could not change the text engine.')
      }
      return result.data
    }

    async function retry(
      request: Pick<DailyDreamDraft, 'id' | 'revision'>,
    ): Promise<DailyDreamDraft> {
      const result = await performFetch<DailyDreamDraft>(
        `${endpoint}/${request.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ revision: request.revision, action: 'retry' }),
        },
      )
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Could not retry the request.')
      }
      return result.data
    }

    async function revisePitchReview(
      request: Pick<DailyDreamDraft, 'id' | 'revision'>,
      action: 'regenerate' | 'defer',
    ): Promise<DailyDreamDraft> {
      const result = await performFetch<DailyDreamDraft>(
        `${endpoint}/${request.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ revision: request.revision, action }),
        },
      )
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Could not change pitch review.')
      }
      return result.data
    }

    async function swap(
      request: DailyDreamDraft,
      other: DailyDreamDraft,
    ): Promise<void> {
      const result = await performFetch<{ swapped: boolean }>(
        endpoint + '/' + request.id,
        {
          method: 'PATCH',
          body: JSON.stringify({
            action: 'swap',
            revision: request.revision,
            otherId: other.id,
            otherRevision: other.revision,
          }),
        },
      )
      if (!result.success || !result.data?.swapped)
        throw new Error(result.message || 'Could not reorder queue.')
    }

    async function pitchIngredients(
      requestId: number,
    ): Promise<Record<number, DailyDreamPitchIngredientLabels>> {
      const result = await performFetch<
        Record<number, DailyDreamPitchIngredientLabels>
      >(`${endpoint}/${requestId}/pitch-ingredients`, { cache: 'no-store' })
      if (!result.success || !result.data)
        throw new Error(result.message || 'Could not load recipe ingredients.')
      return result.data
    }

    async function pitchReactions(
      requestId: number,
    ): Promise<Record<number, DreamPitchReactionSummary>> {
      const result = await performFetch<
        Record<number, DreamPitchReactionSummary>
      >(`${endpoint}/${requestId}/pitch-reactions`, { cache: 'no-store' })
      if (!result.success || !result.data)
        throw new Error(result.message || 'Could not load reactions.')
      return result.data
    }

    async function reactToPitch(
      pitchId: number,
      reaction: DreamPitchReaction | null,
    ): Promise<DreamPitchReactionSummary> {
      const result = await performFetch<DreamPitchReactionSummary>(
        `/api/daily-dream-studio/pitches/${pitchId}/reaction`,
        { method: 'POST', body: JSON.stringify({ reaction }) },
      )
      if (!result.success || !result.data)
        throw new Error(result.message || 'Could not save reaction.')
      return result.data
    }

    async function references(query: {
      kind: DailyDreamReferenceKind
      search: string
      after: number
      isPublic: boolean
      isMature: boolean
    }): Promise<DailyDreamReferencePage> {
      const params = new URLSearchParams({
        kind: query.kind,
        search: query.search,
        after: String(query.after),
        isPublic: String(query.isPublic),
        isMature: String(query.isMature),
      })
      const result = await performFetch<DailyDreamReferencePage>(
        `/api/daily-dream-studio/references?${params}`,
        { cache: 'no-store' },
      )
      if (!result.success || !result.data)
        throw new Error(result.message || 'Could not load resources.')
      return result.data
    }

    async function referenceArtwork(
      urls: string[],
      signal: AbortSignal,
      receive: (url: string, blob: Blob | null) => void,
    ): Promise<void> {
      const userStore = useUserStore()
      const viewer = userStore.authenticatedUserId
      const token = userStore.token
      if (!import.meta.client || !viewer || !token) return
      await loadDreamReferenceArt(
        urls,
        signal,
        (url) =>
          fetch(url, {
            headers: { Authorization: 'Bearer ' + token },
            cache: 'no-store',
            signal,
          }),
        (url, blob) => {
          if (
            !signal.aborted &&
            viewer === userStore.authenticatedUserId &&
            token === userStore.token
          )
            receive(url, blob)
        },
      )
    }

    async function completions(kind: 'catalog' | 'art-set', before: number) {
      const params = new URLSearchParams({
        day: 'all',
        kind,
        before: String(before),
      })
      const response = await performFetch<
        StudioCompletionPage<StudioCompletionCard | StudioArtSetCompletionCard>
      >('/api/daily-dream-studio/completions?' + params, { cache: 'no-store' })
      if (!response.success || !response.data || response.data.day !== 'all')
        throw new Error(response.message || 'Unable to load creations.')
      return response.data
    }

    return {
      completions,
      pitchReactions,
      pitchIngredients,
      reactToPitch,
      references,
      referenceArtwork,
      list,
      swap,
      listShared,
      save,
      cancel,
      submit,
      selectPitch,
      reroute,
      retry,
      revisePitchReview,
    }
  },
)
