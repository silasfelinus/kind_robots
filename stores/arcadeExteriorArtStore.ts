import { defineStore } from 'pinia'
import { shallowRef } from 'vue'

type PanelPair = { left: string; right: string }

export const useArcadeExteriorArtStore = defineStore(
  'arcadeExteriorArt',
  () => {
    const panels = shallowRef<PanelPair>({ left: '', right: '' })

    function clear() {
      panels.value = { left: '', right: '' }
    }

    function load(slug: string) {
      if (!/^[a-z0-9-]+$/.test(slug)) return clear()
      const base = '/api/arcade/cabinet-art/' + slug
      panels.value = { left: base + '/left', right: base + '/right' }
    }

    function unavailable(side: keyof PanelPair) {
      panels.value = { ...panels.value, [side]: '' }
    }

    return { panels, load, clear, unavailable }
  },
)
