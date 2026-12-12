import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ResolvedTab } from '@/stores/helpers/channelContent'

const storageKey = 'kr-game-header-pins-v1'

function isGameRoute(route: string): boolean {
  return (
    /^\/play\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(route) ||
    route === '/brainstorm' ||
    route === '/button'
  )
}

export function isGameShortcutTab(
  tab: Pick<ResolvedTab, 'channelKey' | 'navigation' | 'route'>,
): boolean {
  return (
    tab.navigation &&
    isGameRoute(tab.route) &&
    (tab.channelKey === 'arcade' ||
      tab.route === '/brainstorm' ||
      tab.route === '/button')
  )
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
        const migrated = { ...saved } as Record<string, unknown>
        if (migrated['/play/checkmate-chaos'] === undefined)
          migrated['/play/checkmate-chaos'] = migrated['/admin/checkmate-chaos']
        preferences.value = Object.fromEntries(
          Object.entries(migrated).filter(
            (entry): entry is [string, boolean] =>
              isGameRoute(entry[0]) && typeof entry[1] === 'boolean',
          ),
        )
      }
    } catch {
      // Corrupt or blocked storage: fall back to default pins.
    }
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
      window.localStorage.setItem(storageKey, JSON.stringify(preferences.value))
    } catch {
      // Private mode or full storage: the pin still applies for this visit.
    }
  }

  return { preferences, hydrated, hydrate, isPinned, setPinned }
})
