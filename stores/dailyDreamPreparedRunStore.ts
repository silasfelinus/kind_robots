import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import { createDailyDreamPreparedRunState } from './helpers/dailyDreamPreparedRunState'

export const useDailyDreamPreparedRunStore = defineStore(
  'dailyDreamPreparedRunStore',
  () => createDailyDreamPreparedRunState(useUserStore(), performFetch),
)
