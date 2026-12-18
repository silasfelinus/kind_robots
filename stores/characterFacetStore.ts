// /stores/characterFacetStore.ts
import { defineOwnerFacetStore } from '@/stores/helpers/ownerFacetStore'

export const useCharacterFacetStore = defineOwnerFacetStore({
  storeId: 'characterFacetStore',
  label: 'Character',
  path: 'characters',
  linked: true,
})
