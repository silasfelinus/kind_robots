// /stores/rewardFacetStore.ts
import { defineOwnerFacetStore } from '@/stores/helpers/ownerFacetStore'

export const useRewardFacetStore = defineOwnerFacetStore({
  storeId: 'rewardFacetStore',
  label: 'Reward',
  path: 'rewards',
  linked: false,
})
