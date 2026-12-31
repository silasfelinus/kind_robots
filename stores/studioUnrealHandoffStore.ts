import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { makeStudioUnrealHandoff } from './helpers/studioUnrealHandoff'

export const useStudioUnrealHandoffStore = defineStore(
  'studioUnrealHandoff',
  () => makeStudioUnrealHandoff(useUserStore()),
)
