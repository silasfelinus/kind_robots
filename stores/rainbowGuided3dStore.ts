import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  GUIDED3D_SAVE_KEY,
  emptyGuided3dSave,
  parseGuided3dSave,
  type Guided3dSave,
} from '~/utils/arcade/games/rainbowGuided3d/save'
import {
  DEFAULT_COMFORT,
  type Guided3dComfort,
} from '~/utils/arcade/games/rainbowGuided3d/types'

const COMFORT_KEY = `${GUIDED3D_SAVE_KEY}-comfort`

export const useRainbowGuided3dStore = defineStore('rainbowGuided3d', () => {
  const save = ref<Guided3dSave>(emptyGuided3dSave())
  const comfort = ref<Guided3dComfort>({ ...DEFAULT_COMFORT })

  function readJson(key: string): unknown {
    if (typeof localStorage === 'undefined') return null
    try {
      const raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }

  function writeJson(key: string, value: unknown) {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(key, JSON.stringify(value))
  }

  function load() {
    save.value = parseGuided3dSave(readJson(GUIDED3D_SAVE_KEY))
    const stored = readJson(COMFORT_KEY)
    if (stored && typeof stored === 'object') {
      comfort.value = { ...DEFAULT_COMFORT, ...(stored as Guided3dComfort) }
    }
  }

  function persistSave(next: Guided3dSave) {
    save.value = parseGuided3dSave(next)
    writeJson(GUIDED3D_SAVE_KEY, save.value)
  }

  function persistComfort(next: Guided3dComfort) {
    comfort.value = { ...DEFAULT_COMFORT, ...next }
    writeJson(COMFORT_KEY, comfort.value)
  }

  return { save, comfort, load, persistSave, persistComfort }
})
