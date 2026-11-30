import { defineStore } from 'pinia'
import { ref } from 'vue'

const storageKey = 'kr-game-header-pins-v1'

function isGameRoute(route: string): boolean {
  return /^\/play\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(route)
}

export const useGameHeaderPinsStore = defineStore('gameHeaderPins', () => {
  const preferences = ref<Record<string, boolean>>({})
  const hydrated = ref(false)

  function hydrate(): void {
    if (hydrated.value || typeof window === 'undefined') return
    try {
      const saved: unknown = JSON.parse(
        window.localStorage.getItem(storageKey) ?? '{}',
      )
      if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
        preferences.value = Object.fromEntries(
          Object.entries(saved).filter(
            ([route, value]) =>
              isGameRoute(route) && typeof value === 'boolean',
          ),
        )
      }
    } catch {}
    hydrated.value = true
  }

  function isPinned(route: string, fallback = false): boolean {
    if (!isGameRoute(route)) return false
    return preferences.value[route] ?? fallback
  }

  function setPinned(route: string, pinned: boolean): void {
    if (!isGameRoute(route)) return
    hydrate()
    preferences.value = { ...preferences.value, [route]: pinned }
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify(preferences.value),
      )
    } catch {}
  }

  return { preferences, hydrated, hydrate, isPinned, setPinned }
})
