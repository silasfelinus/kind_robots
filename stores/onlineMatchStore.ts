import { defineStore } from 'pinia'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import { createOnlineMatchSession } from './helpers/onlineMatchSession'

export const useOnlineMatchStore = defineStore('onlineMatch', () => {
  const user = useUserStore()
  return createOnlineMatchSession(() => user.authenticatedUserId, performFetch)
})
