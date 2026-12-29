import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import {
  SERENDIPITY_STAGE_SLOTS,
  type SerendipityStageSlot,
} from '@/utils/serendipityStageArt'
import type { Companion } from '@/utils/voiceNote'

export const useSerendipityStageArtStore = defineStore(
  'serendipityStageArt',
  () => {
    const user = useUserStore()
    const images = ref<Partial<Record<SerendipityStageSlot, string>>>({})
    const loading = ref(false)
    let generation = 0
    let controller: AbortController | null = null
    const urls = new Set<string>()
    const fetching = new Set<SerendipityStageSlot>()

    function allowed() {
      return user.isLoggedIn && (user.isAdmin || user.isFamily)
    }

    function mature() {
      return allowed() && user.showMature && !user.isMaturityRestricted
    }

    function clear() {
      generation++
      controller?.abort()
      controller = null
      for (const url of urls) URL.revokeObjectURL(url)
      urls.clear()
      fetching.clear()
      images.value = {}
      loading.value = false
    }

    async function fetchSlots(slots: readonly SerendipityStageSlot[]) {
      const actor = user.user?.id
      const token = user.token || user.user?.token
      if (!import.meta.client || !actor || !token || !allowed()) return
      const wanted = slots.filter(
        (slot) => !images.value[slot] && !fetching.has(slot),
      )
      if (!wanted.length) return
      const version = generation
      controller ??= new AbortController()
      const { signal } = controller
      for (const slot of wanted) fetching.add(slot)
      loading.value = true
      const current = () =>
        version === generation && user.user?.id === actor && allowed()
      try {
        for (const slot of wanted) {
          if (!current()) return
          if (slot === 'sabrina' && !mature()) continue
          try {
            const response = await fetch(
              '/api/serendipity/companion-art/' + slot,
              {
                headers: { Authorization: 'Bearer ' + token },
                cache: 'no-store',
                redirect: 'error',
                signal,
              },
            )
            if (
              !response.ok ||
              !response.headers.get('content-type')?.startsWith('image/webp')
            )
              continue
            const blob = await response.blob()
            if (!current() || (slot === 'sabrina' && !mature())) return
            if (!blob.size) continue
            const url = URL.createObjectURL(blob)
            urls.add(url)
            images.value = { ...images.value, [slot]: url }
          } catch {
            if (!current()) return
          }
        }
      } finally {
        if (version === generation) {
          for (const slot of wanted) fetching.delete(slot)
          loading.value = fetching.size > 0
        }
      }
    }

    async function load(
      slots: readonly SerendipityStageSlot[] = SERENDIPITY_STAGE_SLOTS,
    ) {
      clear()
      await fetchSlots(slots)
    }

    /** One sister's portrait for a chat tile, fetched the first time a tile
     * needs it. Sabrina's is only there while mature content is on. */
    function portrait(companion: Companion): string | null {
      if (companion === 'sabrina' && !mature()) return null
      return images.value[companion] ?? null
    }

    function ensurePortrait(companion: Companion) {
      return fetchSlots([companion])
    }

    watch(
      () => user.user?.id,
      () => clear(),
      { flush: 'sync' },
    )

    return { images, loading, load, clear, portrait, ensurePortrait }
  },
)
