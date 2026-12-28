// stores/serendipityFoldersStore.ts
//
// The folders Ferngrotto offers and which of them are open to Serendipity and
// her companions (serendipity/t-067). A folder counts as open only once the
// computer has confirmed it, so after a choice this looks again until it has.
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type { FolderHostView, FolderView } from '@/utils/serendipityFolders'

const CONFIRM_MS = 1000
const CONFIRM_TRIES = 15

type Answer = { userId: number; hosts: FolderHostView[] }

export const useSerendipityFoldersStore = defineStore(
  'serendipityFolders',
  () => {
    const user = useUserStore()
    const hosts = ref<FolderHostView[]>([])
    const loaded = ref(false)
    const loading = ref(false)
    const saving = ref('')
    const error = ref('')
    let generation = 0
    let timer: ReturnType<typeof setTimeout> | undefined

    const account = computed(() =>
      user.isLoggedIn && user.isAdmin && user.user?.id ? user.user.id : null,
    )
    const folders = computed(() => hosts.value.flatMap((host) => host.folders))
    const open = computed(() =>
      folders.value.filter((folder) => folder.state === 'open'),
    )

    function stop() {
      if (timer) clearTimeout(timer)
      timer = undefined
    }

    function reset() {
      generation++
      stop()
      hosts.value = []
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
        ? { hosts: response.data.hosts, message: '' }
        : { hosts: null, message: response.message ?? '' }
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
      loaded.value = true
    }

    function watchConfirmation(tries = CONFIRM_TRIES) {
      stop()
      if (
        !tries ||
        !folders.value.some((folder) => folder.state === 'confirming')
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

    async function choose(
      host: FolderHostView,
      folder: FolderView,
      choice: { enabled: boolean; except: string[] },
    ) {
      if (saving.value) return false
      stop()
      saving.value = folder.id
      error.value = ''
      const answer = await ask({
        host: host.key,
        folder: folder.id,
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
      folders,
      open,
      loaded,
      loading,
      saving,
      error,
      show,
      load,
      stop,
      choose,
      copy,
    }
  },
)
