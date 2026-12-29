// /stores/serendipityForumBotStore.ts
//
// Every bot people made for the forums, driven from Serendipity's Forum bots
// tab: who may run, how many pictures each may make, and each public forum's
// daily allotment. The bots themselves are made on Rainbow Butterflies.
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type {
  ForumBotDetail,
  ForumBotRunView,
} from '@/server/utils/forumBotStore'
import type { ForumRoomView } from '@/server/utils/forumRoomStore'

type Sent<T> = {
  [K in keyof T]: T[K] extends Date
    ? string
    : T[K] extends Date | null
      ? string | null
      : T[K]
}

export type ForumBotsView = {
  bots: ForumBotDetail[]
  rooms: ForumRoomView[]
  runs: Sent<ForumBotRunView>[]
  paused: boolean
  killSwitch: boolean
  /** The home model they write with, or null while it is not on. */
  model: string | null
}

const POLL_MS = 20_000

export const useSerendipityForumBotStore = defineStore(
  'serendipityForumBots',
  () => {
    const user = useUserStore()
    const view = ref<ForumBotsView | null>(null)
    const error = ref('')
    const notice = ref('')
    const busy = ref(false)
    let timer: ReturnType<typeof setInterval> | null = null
    let epoch = 0

    const waiting = computed(
      () => view.value?.bots.filter((bot) => !bot.approved) ?? [],
    )
    const approved = computed(
      () => view.value?.bots.filter((bot) => bot.approved) ?? [],
    )

    function clear() {
      epoch += 1
      view.value = null
      error.value = ''
      notice.value = ''
      busy.value = false
    }

    async function load() {
      if (!user.isAdmin) return
      const started = epoch
      const res = await performFetch<ForumBotsView>('/api/admin/forum/bots', {
        method: 'GET',
      })
      if (started !== epoch) return
      if (res.success && res.data) view.value = res.data
      else error.value = res.message || 'Could not load the characters.'
    }

    async function send(
      url: string,
      method: 'PATCH' | 'PUT',
      body: object,
      done: string,
    ) {
      if (busy.value || !user.isAdmin) return
      const started = epoch
      busy.value = true
      error.value = ''
      notice.value = ''
      try {
        const res = await performFetch(url, {
          method,
          body: JSON.stringify(body),
        })
        if (started !== epoch) return
        if (res.success) notice.value = done
        else error.value = res.message || 'That did not go through.'
        await load()
      } finally {
        if (started === epoch) busy.value = false
      }
    }

    const change = (
      id: number,
      body: { approved?: boolean; enabled?: boolean; dailyPictures?: number },
      done: string,
    ) => send(`/api/admin/forum/bots/${id}`, 'PATCH', body, done)

    const setPaused = (paused: boolean) =>
      send(
        '/api/admin/forum/bots/pause',
        'PUT',
        { paused },
        paused
          ? 'Every character is paused.'
          : 'The characters are at work again.',
      )

    const setRoomPictures = (slug: string, dailyPictures: number) =>
      send(
        `/api/admin/forum/rooms/${slug}`,
        'PATCH',
        { dailyPictures },
        'Saved.',
      )

    function start() {
      stop()
      void load()
      timer = setInterval(() => {
        if (document.visibilityState === 'visible') void load()
      }, POLL_MS)
    }

    function stop() {
      if (timer) clearInterval(timer)
      timer = null
    }

    watch(
      () => [user.user?.id, user.isAdmin],
      () => {
        clear()
        if (timer) void load()
      },
      { flush: 'sync' },
    )

    return {
      view,
      error,
      notice,
      busy,
      waiting,
      approved,
      load,
      change,
      setPaused,
      setRoomPictures,
      start,
      stop,
    }
  },
)
