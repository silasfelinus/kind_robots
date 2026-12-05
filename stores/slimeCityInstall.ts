import { defineStore } from 'pinia'
import { ref } from 'vue'

const STORAGE_KEY = 'kr-slime-city-app-session'

export const useSlimeCityInstallStore = defineStore('slimeCityInstall', () => {
  const active = ref(false)

  function hydrate(): void {
    if (!import.meta.client) return
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === '1') active.value = true
    } catch {}
  }

  function activate(): void {
    active.value = true
    if (!import.meta.client) return
    try {
      sessionStorage.setItem(STORAGE_KEY, '1')
    } catch {}
  }

  return { active, hydrate, activate }
})
