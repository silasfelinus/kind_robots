import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  loadMemoryDisplay,
  memoryDisplayClasses,
  sanitizeMemoryDisplay,
  saveMemoryDisplay,
  type MemoryDisplaySettings,
} from '~/utils/memoryDungeon/displaySettings'

export const useMemoryDisplayStore = defineStore('memoryDisplay', () => {
  const display = ref<MemoryDisplaySettings>(loadMemoryDisplay(null))
  const classes = computed(() => memoryDisplayClasses(display.value))
  let hydrated = false

  function browserStorage(): Storage | null {
    try {
      return typeof window === 'undefined' ? null : window.localStorage
    } catch {
      return null
    }
  }

  function hydrate(): void {
    if (hydrated || !import.meta.client) return
    hydrated = true
    display.value = loadMemoryDisplay(browserStorage())
  }

  function update(change: Partial<MemoryDisplaySettings>): void {
    hydrate()
    display.value = sanitizeMemoryDisplay({ ...display.value, ...change })
    saveMemoryDisplay(browserStorage(), display.value)
  }

  return { display, classes, hydrate, update }
})
