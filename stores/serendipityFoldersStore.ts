// stores/serendipityFoldersStore.ts
//
// What Serendipity and her companions may do with the files on Ferngrotto and
// Alexandria (serendipity/t-067). A choice counts only once the computer has
// confirmed it, so after one this looks again until it has.
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type { FolderHostView, FolderSpot } from '@/utils/serendipityFolders'

const CONFIRM_MS = 1000
const CONFIRM_TRIES = 15

type Answer = {
  userId: number
  hosts: FolderHostView[]
  elsewhere?: string | null
}
type Browsed = {
  userId: number
  spot: FolderSpot
  state: string
  folders?: string[]
  why?: string
}
export type FolderChoice =
  | { do: 'read'; place: string; enabled: boolean; except: string[] }
  | { do: 'give' | 'open'; spot: FolderSpot }
  | { do: 'end'; id: string }

export const useSerendipityFoldersStore = defineStore(
  'serendipityFolders',
  () => {
    const user = useUserStore()
    const hosts = ref<FolderHostView[]>([])
    const elsewhere = ref('')
    const loaded = ref(false)
    const loading = ref(false)
    const saving = ref('')
    const error = ref('')
    let generation = 0
    let timer: ReturnType<typeof setTimeout> | undefined

    const account = computed(() =>
      user.isLoggedIn && user.isAdmin && user.user?.id ? user.user.id : null,
    )
    const places = computed(() => hosts.value.flatMap((host) => host.places))
    const full = computed(() => hosts.value.flatMap((host) => host.full))

    function stop() {
      if (timer) clearTimeout(timer)
      timer = undefined
    }

    function reset() {
      generation++
      stop()
      hosts.value = []
      elsewhere.value = ''
      loaded.value = false
      loading.value = false
      saving.value = ''
      error.value = ''
    }

    async function ask(body?: object) {
      const mine = generation
      const who = account.value
      if (!who) return null
      const response = await performFetch<Answer>(
        '/api/serendipity/folders',
        {
          cache: 'no-store',
          redirect: 'error',
          ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
        },
        1,
      )
      if (mine !== generation || account.value !== who) return null
      return response.success && response.data?.userId === who
        ? {
            hosts: response.data.hosts,
            elsewhere: response.data.elsewhere ?? '',
            message: '',
          }
        : { hosts: null, elsewhere: '', message: response.message ?? '' }
    }

    async function load() {
      if (loading.value || !account.value) return
      loading.value = true
      const answer = await ask()
      if (!answer) return
      loading.value = false
      if (!answer.hosts) {
        error.value = 'I couldn’t load the folders. Try again.'
        return
      }
      error.value = ''
      hosts.value = answer.hosts
      elsewhere.value = answer.elsewhere
      loaded.value = true
    }

    function watchConfirmation(tries = CONFIRM_TRIES) {
      stop()
      if (
        !tries ||
        ![...places.value, ...full.value].some(
          ({ state }) => state === 'confirming',
        )
      )
        return
      timer = setTimeout(async () => {
        await load()
        watchConfirmation(tries - 1)
      }, CONFIRM_MS)
    }

    async function show() {
      await load()
      watchConfirmation()
    }

    async function choose(host: FolderHostView, choice: FolderChoice) {
      if (saving.value) return false
      stop()
      saving.value =
        choice.do === 'read'
          ? choice.place
          : choice.do === 'end'
            ? choice.id
            : choice.do
      error.value = ''
      const answer = await ask({
        host: host.key,
        revision: host.revision,
        ...choice,
      })
      if (!answer) return false
      saving.value = ''
      if (!answer.hosts) {
        await load()
        error.value = answer.message || 'That choice wasn’t saved. Try again.'
        return false
      }
      hosts.value = answer.hosts
      watchConfirmation()
      return true
    }

    /** The folders inside one folder, as they are on the computer now. */
    async function browse(host: FolderHostView, spot: FolderSpot) {
      const mine = generation
      const who = account.value
      if (!who) return null
      const response = await performFetch<Browsed>(
        '/api/serendipity/folders/browse',
        {
          method: 'POST',
          cache: 'no-store',
          redirect: 'error',
          body: JSON.stringify({ host: host.key, spot }),
        },
        1,
      )
      if (mine !== generation || account.value !== who) return null
      const data = response.success ? response.data : null
      return data?.userId === who && data.state === 'ok'
        ? { folders: data.folders ?? [], why: data.why ?? '' }
        : null
    }

    async function copy(text: string) {
      try {
        await navigator.clipboard.writeText(text)
        return true
      } catch {
        return false
      }
    }

    watch(account, reset, { flush: 'sync' })

    return {
      hosts,
      elsewhere,
      places,
      full,
      loaded,
      loading,
      saving,
      error,
      show,
      load,
      stop,
      choose,
      browse,
      copy,
    }
  },
)
