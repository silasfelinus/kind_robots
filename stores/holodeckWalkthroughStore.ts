import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import {
  parseWalkthroughStageResponse,
  walkthroughStageFresh,
  walkthroughStageKey,
  type WalkthroughStage,
} from '@/utils/holodeck/walkthrough'

const POLL_MS = 8000

// The owner's Holodeck test walkthrough, seen from the Serendipity page: the
// step they are on in the headset, read every few seconds while the page is
// open, so the page can show the panel and companion that step needs.
export const useHolodeckWalkthroughStore = defineStore(
  'holodeckWalkthrough',
  () => {
    const user = useUserStore()
    const stage = ref<WalkthroughStage | null>(null)
    const now = ref(Date.now())
    const polls = ref(0)
    const dismissedKey = ref('')
    let timer: ReturnType<typeof setInterval> | null = null
    let controller: AbortController | null = null
    let generation = 0

    const key = computed(() => walkthroughStageKey(stage.value))
    const fresh = computed(() => walkthroughStageFresh(stage.value, now.value))
    const following = computed(() =>
      fresh.value && key.value !== dismissedKey.value ? stage.value : null,
    )

    function owner() {
      return user.isLoggedIn && user.isAdmin
    }

    async function refresh() {
      const actor = user.user?.id
      const token = user.token || user.user?.token
      if (!import.meta.client || !actor || !token || !owner()) return
      if (controller) return
      const version = generation
      const abort = new AbortController()
      controller = abort
      const timeout = setTimeout(() => abort.abort(), 6000)
      try {
        const response = await fetch('/api/holodeck/walkthrough/stage', {
          headers: { Authorization: 'Bearer ' + token },
          cache: 'no-store',
          redirect: 'error',
          signal: abort.signal,
        })
        if (version !== generation || user.user?.id !== actor) return
        if (response.status === 401 || response.status === 403) {
          stage.value = null
          return
        }
        if (!response.ok) return
        const body = (await response.json()) as {
          success?: unknown
          data?: unknown
        }
        if (version !== generation || user.user?.id !== actor) return
        if (body.success !== true) return
        stage.value = parseWalkthroughStageResponse(body.data)
        now.value = Date.now()
        polls.value++
      } catch {
        return
      } finally {
        clearTimeout(timeout)
        if (controller === abort) controller = null
      }
    }

    function tick() {
      now.value = Date.now()
      if (document.hidden) return
      void refresh()
    }

    function wake() {
      if (!document.hidden) tick()
    }

    function stop() {
      generation++
      controller?.abort()
      controller = null
      if (timer) clearInterval(timer)
      timer = null
      if (import.meta.client)
        document.removeEventListener('visibilitychange', wake)
      stage.value = null
      dismissedKey.value = ''
    }

    function start() {
      stop()
      if (!import.meta.client || !owner()) return
      timer = setInterval(tick, POLL_MS)
      document.addEventListener('visibilitychange', wake)
      tick()
    }

    function dismiss() {
      dismissedKey.value = key.value
    }

    return { stage, key, fresh, following, polls, start, stop, dismiss }
  },
)
