import { defineStore } from 'pinia'
import { ref } from 'vue'

const STORAGE_KEY = 'kr-slime-city-app-session'

export const useSlimeCityInstallStore = defineStore('slimeCityInstall', () => {
  const active = ref(false)

  function hydrate(): void {
    if (!import.meta.client) return
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === '1') active.value = true
    } catch {
      // Storage may be unavailable; keep the in-memory session state.
    }
  }

  function activate(): void {
    active.value = true
    if (!import.meta.client) return
    try {
      sessionStorage.setItem(STORAGE_KEY, '1')
    } catch {
      // The current tab remains active even if storage is unavailable.
    }
  }

  return { active, hydrate, activate }
})
