// /stores/fifteenSecondsStore.ts
//
// Serendipity's "15 Seconds" tab: the limits on film making, the film being
// made, the finished ones, and forum ideas waiting for a director.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type { FilmIdea, FilmSettings, FilmStatus } from '~/utils/fifteenSeconds'

export type DeskFilm = {
  id: number
  status: FilmStatus
  isPublic: boolean
  title: string
  logline: string | null
  director: string
  author: string | null
  idea: string
  error: string | null
  createdAt: string
  finishedAt: string | null
  videoPath: string
  widePath: string | null
  posterPath: string | null
  threadUrl: string | null
  ideaUrl: string | null
  shots: Array<{ picture: string; motion: string }>
  stillIds: Array<number | null>
  progress: { label: string; done: number; total: number }
}

type FilmDesk = {
  settings: FilmSettings
  /** Why a film cannot start now, or null when one can. */
  room: string | null
  open: DeskFilm[]
  films: DeskFilm[]
  ideas: FilmIdea[]
  directors: Array<{ id: number; name: string }>
}

const POLL_MS = 15_000

export const useFifteenSecondsStore = defineStore('fifteenSeconds', () => {
  const user = useUserStore()
  const desk = ref<FilmDesk | null>(null)
  const error = ref('')
  const notice = ref('')
  const busy = ref(false)
  let timer: ReturnType<typeof setInterval> | null = null

  const making = computed(() => desk.value?.open[0] ?? null)
  const finished = computed(
    () => desk.value?.films.filter((film) => film.status === 'DONE') ?? [],
  )
  const stopped = computed(
    () => desk.value?.films.filter((film) => film.status !== 'DONE') ?? [],
  )

  async function load() {
    if (!user.isAdmin) return
    const res = await performFetch<FilmDesk>('/api/fifteen-seconds')
    if (!res.success || !res.data) {
      error.value = res.message || 'Could not open the film desk.'
      return
    }
    desk.value = res.data
  }

  async function send(
    url: string,
    method: 'POST' | 'PATCH',
    body: object,
    done: string,
  ): Promise<boolean> {
    if (busy.value || !user.isAdmin) return false
    busy.value = true
    error.value = ''
    notice.value = ''
    try {
      const res = await performFetch(url, {
        method,
        body: JSON.stringify(body),
      })
      if (!res.success) {
        error.value = res.message || 'That did not go through.'
        return false
      }
      await load()
      notice.value = done
      return true
    } finally {
      busy.value = false
    }
  }

  function saveSettings(change: Partial<FilmSettings>) {
    return send('/api/fifteen-seconds/settings', 'POST', change, 'Saved.')
  }

  /** Without a director the house one takes it. */
  function make(
    from: { idea: string } | { ideaChatId: number | null },
    directorId: number | null,
  ) {
    return send(
      '/api/fifteen-seconds/films',
      'POST',
      { ...from, directorId },
      'The director is writing the shots.',
    )
  }

  function change(id: number, action: 'stop' | 'show' | 'hide') {
    const done = {
      stop: 'Stopped.',
      show: 'Back on the public shelf.',
      hide: 'Only you can see it now.',
    }[action]
    return send(`/api/fifteen-seconds/films/${id}`, 'PATCH', { action }, done)
  }

  function start() {
    void load()
    timer ??= setInterval(() => void load(), POLL_MS)
  }

  function stop() {
    if (timer) clearInterval(timer)
    timer = null
  }

  return {
    desk,
    error,
    notice,
    busy,
    making,
    finished,
    stopped,
    load,
    saveSettings,
    make,
    change,
    start,
    stop,
  }
})
