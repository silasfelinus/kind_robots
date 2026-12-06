import { defineStore } from 'pinia'
import { ref } from 'vue'

const STORAGE_KEY = 'kr-slime-city-app-session'

export const useSlimeCityInstallStore = defineStore('slimeCityInstall', () => {
  const active = ref(false)
  const native = ref(false)
  const online = ref(true)
  const foreground = ref(true)
  const resumeCount = ref(0)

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

  function enterNativeApp(): void {
    native.value = true
    activate()
  }

  function setOnline(value: boolean): void {
    online.value = value
  }

  function setForeground(value: boolean): void {
    if (value && !foreground.value) resumeCount.value += 1
    foreground.value = value
  }

  return {
    active,
    native,
    online,
    foreground,
    resumeCount,
    hydrate,
    activate,
    enterNativeApp,
    setOnline,
    setForeground,
  }
})
