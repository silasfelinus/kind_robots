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

  return {
    byEntity,
    loading,
    appearancesFor,
    cardsFor,
    isLoaded,
    fetchForEntity,
  }
})
