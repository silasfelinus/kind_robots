import { defineStore } from 'pinia'
import { performFetch } from '@/stores/utils'
import type {
  ArtRandomObjectType,
  FixedArtReferencePage,
} from '@/utils/artRandomOptions'

export const useArtFixedReferenceStore = defineStore(
  'artFixedReferenceStore',
  () => {
    async function search(
      type: ArtRandomObjectType,
      term: string,
      after = 0,
      scope: 'public' | 'visible' | 'figure' = 'public',
      showMature = false,
    ): Promise<FixedArtReferencePage> {
      const query = new URLSearchParams({
        type,
        search: term,
        after: String(after),
        scope,
        showMature: String(showMature),
      })
      const result = await performFetch<FixedArtReferencePage>(
        `/api/art/fixed-references?${query}`,
        { cache: 'no-store' },
      )
      if (!result.success || !result.data) {
        throw new Error(result.message || 'Could not load references.')
      }
      return result.data
    }

    return { search }
  },
)
