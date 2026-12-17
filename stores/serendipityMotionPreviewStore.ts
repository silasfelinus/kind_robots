import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import {
  companionMotionPilot,
  MOTION_PREVIEW_MAX_BYTES,
  type CompanionMotionPilot,
} from '@/utils/serendipityMotionPilot'

export const useSerendipityMotionPreviewStore = defineStore(
  'serendipityMotionPreview',
  () => {
    const user = useUserStore()
    const preview = ref('')
    const selected = ref<CompanionMotionPilot | null>(null)
    const loading = ref(false)
    const message = ref('')
    let generation = 0
    let controller: AbortController | null = null

    function allowed(slot: CompanionMotionPilot) {
      const pilot = companionMotionPilot(slot)
      return (
        !!pilot &&
        user.isLoggedIn &&
        user.isAdmin &&
        (!pilot.mature || (user.showMature && !user.isMaturityRestricted))
      )
    }

    function clear() {
      generation++
      controller?.abort()
      controller = null
      if (preview.value) URL.revokeObjectURL(preview.value)
      preview.value = ''
      selected.value = null
      message.value = ''
      loading.value = false
    }

    async function load(slot: CompanionMotionPilot) {
      clear()
      const token = user.token || user.user?.token
      const account = user.user?.id
      if (
        !import.meta.client ||
        !token ||
        !account ||
        !allowed(slot) ||
        document.hidden
      )
        return
      const turn = generation
      const abort = new AbortController()
      controller = abort
      selected.value = slot
      loading.value = true
      const current = () =>
        turn === generation &&
        account === user.user?.id &&
        token === (user.token || user.user?.token) &&
        allowed(slot) &&
        !document.hidden
      let url = ''
      try {
        const response = await fetch(
          '/api/serendipity/motion-preview/' + slot,
          {
            headers: { Authorization: 'Bearer ' + token },
            cache: 'no-store',
            redirect: 'error',
            signal: abort.signal,
          },
        )
        if (!current()) return
        if (
          !response.ok ||
          response.headers.get('content-type')?.split(';')[0] !== 'image/webp'
        )
          throw new Error('Unavailable')
        const reader = response.body?.getReader()
        if (!reader) throw new Error('Missing media')
        const chunks: Uint8Array<ArrayBuffer>[] = []
        let total = 0
        try {
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            total += value.byteLength
            if (!current() || total > MOTION_PREVIEW_MAX_BYTES)
              throw new Error('Invalid media')
            chunks.push(new Uint8Array(value))
          }
        } finally {
          await reader.cancel().catch(() => {})
          reader.releaseLock()
        }
        if (!current() || !total) return
        url = URL.createObjectURL(new Blob(chunks, { type: 'image/webp' }))
        const image = new Image()
        image.src = url
        await image.decode()
        if (!current()) return
        preview.value = url
        url = ''
        message.value = 'Candidate only · not approved for automatic playback.'
      } catch {
        if (current())
          message.value = 'Original animation unavailable or invalid.'
      } finally {
        if (url) URL.revokeObjectURL(url)
        if (turn === generation) {
          loading.value = false
          controller = null
        }
      }
    }

    watch(
      () => [
        user.user?.id,
        user.token || user.user?.token,
        user.isLoggedIn,
        user.isAdmin,
        user.showMature,
        user.isMaturityRestricted,
      ],
      clear,
      { flush: 'sync' },
    )

    return { preview, selected, loading, message, load, clear }
  },
)
