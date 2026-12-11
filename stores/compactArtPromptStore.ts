import { defineStore } from 'pinia'
import { performFetch } from '@/stores/utils'
import {
  normalizeCompactArtPrompt,
  type CompactArtEntityType,
} from '@/utils/compactArtPrompt'

export const useCompactArtPromptStore = defineStore(
  'compactArtPromptStore',
  () => {
    async function save(
      type: CompactArtEntityType,
      id: number,
      value: string | null,
    ): Promise<string | null> {
      const compactArtPrompt = normalizeCompactArtPrompt(value)
      const response = await performFetch<{
        id: number
        compactArtPrompt: string | null
      }>(`/api/art/entities/${type}/${id}/compact-prompt`, {
        method: 'PATCH',
        body: JSON.stringify({ compactArtPrompt }),
      })
      if (!response.success || !response.data || response.data.id !== id) {
        throw new Error(response.message || 'Visual prompt could not be saved.')
      }
      return normalizeCompactArtPrompt(response.data.compactArtPrompt)
    }

    return { save }
  },
)
