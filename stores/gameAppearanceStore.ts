// /stores/gameAppearanceStore.ts
//
// Which Play games a resource appears in. One cached list per resource, read
// from /api/game-appearances; utils/gameAppearanceCards.ts groups the rows
// into one card per game.
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { performFetch } from '@/stores/utils'
import type { GameAppearanceEntityType } from '@/utils/gameRegistry'
import {
  gameAppearanceEntityKey as entityKey,
  groupGameAppearances,
  type GameAppearanceCard,
  type GameAppearanceRecord,
} from '@/utils/gameAppearanceCards'

export type AddToGameOutcome = 'queued' | 'already-queued' | 'already-in-game'

export type AddToGameTodo = {
  id: number
  title: string
  status: string
}

export type AddToGameResult = {
  outcome: AddToGameOutcome
  appearance: GameAppearanceRecord
  todo: AddToGameTodo | null
}

export type AddToGameRequest = {
  entityType: GameAppearanceEntityType
  entityId: number
  gameKey: string
  role: string
  note?: string
}

export type {
  GameAppearanceCard,
  GameAppearanceRecord,
  GameAppearanceRole,
} from '@/utils/gameAppearanceCards'

export const useGameAppearanceStore = defineStore('gameAppearanceStore', () => {
  const byEntity = ref<Record<string, GameAppearanceRecord[]>>({})
  const loading = ref<Record<string, boolean>>({})
  const inflight = new Map<string, Promise<GameAppearanceRecord[]>>()

  function appearancesFor(
    entityType: GameAppearanceEntityType,
    entityId: number,
  ): GameAppearanceRecord[] {
    return byEntity.value[entityKey(entityType, entityId)] ?? []
  }

  function cardsFor(
    entityType: GameAppearanceEntityType,
    entityId: number,
  ): GameAppearanceCard[] {
    return groupGameAppearances(appearancesFor(entityType, entityId))
  }

  function isLoaded(
    entityType: GameAppearanceEntityType,
    entityId: number,
  ): boolean {
    return entityKey(entityType, entityId) in byEntity.value
  }

  async function fetchForEntity(
    entityType: GameAppearanceEntityType,
    entityId: number,
    options: { force?: boolean } = {},
  ): Promise<GameAppearanceRecord[]> {
    const key = entityKey(entityType, entityId)
    if (!options.force && key in byEntity.value) {
      return byEntity.value[key] ?? []
    }
    const pending = inflight.get(key)
    if (pending) return pending

    const request = (async () => {
      loading.value = { ...loading.value, [key]: true }
      try {
        const query = new URLSearchParams({
          entityType,
          entityId: String(entityId),
        })
        const result = await performFetch<GameAppearanceRecord[]>(
          `/api/game-appearances?${query}`,
        )
        const records = result.success && result.data ? result.data : []
        byEntity.value = { ...byEntity.value, [key]: records }
        return records
      } finally {
        loading.value = { ...loading.value, [key]: false }
        inflight.delete(key)
      }
    })()

    inflight.set(key, request)
    return request
  }

  async function addToGame(
    request: AddToGameRequest,
  ): Promise<{ success: boolean; message: string; data?: AddToGameResult }> {
    const result = await performFetch<AddToGameResult>(
      '/api/game-appearances/add-to-game',
      { method: 'POST', body: JSON.stringify(request) },
    )
    if (!result.success || !result.data) {
      return {
        success: false,
        message: result.message || 'Could not add it to the game.',
      }
    }
    const appearance = result.data.appearance
    const key = entityKey(request.entityType, request.entityId)
    const current = byEntity.value[key] ?? []
    byEntity.value = {
      ...byEntity.value,
      [key]: [
        ...current.filter((record) => record.id !== appearance.id),
        appearance,
      ],
    }
    return {
      success: true,
      message: result.message || 'Queued.',
      data: result.data,
    }
  }

  return {
    byEntity,
    loading,
    addToGame,
    appearancesFor,
    cardsFor,
    isLoaded,
    fetchForEntity,
  }
})
