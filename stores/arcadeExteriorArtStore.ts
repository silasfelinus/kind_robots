import { defineStore } from 'pinia'
import { shallowRef, watch } from 'vue'
import { useUserStore } from './userStore'

type SidePair = { left: number; right: number }
type PanelPair = { left: string; right: string }

/** Private cabinet art is never persisted or fetched without a signed-in user. */
export const useArcadeExteriorArtStore = defineStore(
  'arcadeExteriorArt',
  () => {
    const panels = shallowRef<PanelPair>({ left: '', right: '' })
    const user = useUserStore()
    let generation = 0
    let controller: AbortController | undefined

    function clear() {
      generation += 1
      controller?.abort()
      controller = undefined
      if (import.meta.client) {
        for (const url of Object.values(panels.value)) {
          if (url) URL.revokeObjectURL(url)
        }
      }
      panels.value = { left: '', right: '' }
    }

    watch(() => user.token, clear, { flush: 'sync' })

    async function load(slug: string) {
      clear()
      const token = user.token
      if (!import.meta.client || !token) return
      const current = generation
      controller = new AbortController()
      const options = {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
        cache: 'no-store' as const,
      }
      try {
        const response = await fetch('/api/arcade/exterior-art', options)
        if (!response.ok) return
        const result = (await response.json()) as {
          success: boolean
          data: Record<string, SidePair>
        }
        if (!result.success || !Object.hasOwn(result.data, slug)) return
        const pair = result.data[slug]
        if (!pair || pair.left === pair.right) return
        async function image(id: number) {
          try {
            if (!Number.isSafeInteger(id) || id < 1) return ''
            const file = await fetch(`/api/art/images/${id}/file`, options)
            if (
              !file.ok ||
              !file.headers.get('content-type')?.startsWith('image/')
            )
              return ''
            const blob = await file.blob()
            return current === generation ? URL.createObjectURL(blob) : ''
          } catch {
            return ''
          }
        }
        const [left, right] = await Promise.all([
          image(pair.left),
          image(pair.right),
        ])
        if (current !== generation) {
          for (const url of [left, right]) if (url) URL.revokeObjectURL(url)
          return
        }
        panels.value = { left, right }
      } catch {
        // Missing permissions or media leave the cabinet's dark fallback intact.
      }
    }

    return { panels, load, clear }
  },
)
