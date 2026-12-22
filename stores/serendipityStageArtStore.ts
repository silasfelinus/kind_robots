import { ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import {
  SERENDIPITY_STAGE_SLOTS,
  type SerendipityStageSlot,
} from '@/utils/serendipityStageArt'

export const useSerendipityStageArtStore = defineStore(
  'serendipityStageArt',
  () => {
    const user = useUserStore()
    const images = ref<Partial<Record<SerendipityStageSlot, string>>>({})
    const loading = ref(false)
    let generation = 0
    let controller: AbortController | null = null
    const urls = new Set<string>()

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
      images.value = {}
      loading.value = false
    }

    async function load(
      slots: readonly SerendipityStageSlot[] = SERENDIPITY_STAGE_SLOTS,
    ) {
      clear()
      const actor = user.user?.id
      const token = user.token || user.user?.token
      if (!import.meta.client || !actor || !token || !allowed()) return
      const version = generation
      const abort = new AbortController()
      controller = abort
      loading.value = true
      const current = () =>
        version === generation && user.user?.id === actor && allowed()
      try {
        for (const slot of slots) {
          if (!current()) return
          if (slot === 'sabrina' && !mature()) continue
          try {
            const response = await fetch(
              '/api/serendipity/companion-art/' + slot,
              {
                headers: { Authorization: 'Bearer ' + token },
                cache: 'no-store',
                redirect: 'error',
                signal: abort.signal,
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
        if (current()) loading.value = false
      }
    }

    return { images, loading, load, clear }
  },
)
