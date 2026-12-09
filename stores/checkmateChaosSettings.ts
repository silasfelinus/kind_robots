import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import {
  boardStyle,
  DEFAULT_CHAOS_SETTINGS,
  parseChaosSettings,
  pieceLabel,
  settingsDeviceKey,
} from '~/utils/checkmateChaos/settings'

export const useCheckmateChaosSettingsStore = defineStore(
  'checkmate-chaos-settings',
  () => {
    const user = useUserStore()
    const preferences = ref({ ...DEFAULT_CHAOS_SETTINGS })
    const style = computed(() => boardStyle(preferences.value))
    function load() {
      preferences.value = { ...DEFAULT_CHAOS_SETTINGS }
      if (!import.meta.client) return
      try {
        const raw = localStorage.getItem(
          settingsDeviceKey(user.authenticatedUserId),
        )
        if (raw) preferences.value = parseChaosSettings(JSON.parse(raw))
      } catch {
        /* corrupt or unavailable device storage uses defaults */
      }
    }
    function save() {
      if (!import.meta.client) return
      try {
        localStorage.setItem(
          settingsDeviceKey(user.authenticatedUserId),
          JSON.stringify(preferences.value),
        )
      } catch {
        /* current settings still apply */
      }
    }
    function piece(value: string, glyphs: Record<string, string>) {
      return pieceLabel(value, glyphs, preferences.value)
    }
    watch(() => user.authenticatedUserId, load, { flush: 'sync' })
    load()
    return { preferences, style, load, save, piece }
  },
)
