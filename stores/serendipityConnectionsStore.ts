// stores/serendipityConnectionsStore.ts
//
// Serendipity's service connections (serendipity/t-069): the read-only tools
// this account may use, a real check for each, and what is missing. Settings
// are only ever reported as present or missing.
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityMediaStore } from '@/stores/serendipityMediaStore'
import {
  TOOL_HEALTH_STALE_MS,
  type ToolConnection,
} from '@/utils/serendipityToolHealth'
import {
  connectionsFrom,
  connectionsReport,
  type Connection,
} from '@/utils/serendipityConnections'

const CHECKS_AT_ONCE = 4

export const useSerendipityConnectionsStore = defineStore(
  'serendipityConnections',
  () => {
    const user = useUserStore()
    const media = useSerendipityMediaStore()
    const tools = ref<ToolConnection[]>([])
    const loading = ref(false)
    const loaded = ref(false)
    const error = ref('')
    const checking = ref<string[]>([])
    const failed = ref<string[]>([])
    const mediaCheckedAt = ref<string | null>(null)
    let generation = 0

    const account = computed(() =>
      user.isLoggedIn && (user.isAdmin || user.isFamily) && user.user?.id
        ? `${user.user.id}:${user.isAdmin ? 'admin' : 'family'}`
        : null,
    )

    /** The media library answers this browser, not the site's server. */
    const library = computed<Connection | null>(() =>
      media.available
        ? {
            label: 'Media library',
            icon: 'kind-icon:folder',
            state: media.loaded
              ? 'working'
              : media.error
                ? 'failing'
                : 'unchecked',
            explanation: media.loaded
              ? ''
              : media.error
                ? 'The library on Ferngrotto didn’t answer this browser. The computer may be off, or this account may not be allowed in.'
                : '',
            uses: ['find and play your music, films, pictures and books.'],
            asks: ['Find music Fireflies'],
            tools: [],
            missing: [],
            settings: [],
            steps: [],
            checkedAt: mediaCheckedAt.value,
            lastSuccessfulAt: media.loaded ? mediaCheckedAt.value : null,
            checking: media.loading,
          }
        : null,
    )
    const connections = computed(() => {
      const services = connectionsFrom(tools.value)
      if (!library.value || !tools.value.length) return services
      return library.value.state === 'working'
        ? [...services, library.value]
        : [library.value, ...services]
    })
    const working = computed(
      () => connections.value.filter(({ state }) => state === 'working').length,
    )
    const busy = computed(() => loading.value || checking.value.length > 0)

    function reset() {
      generation++
      tools.value = []
      loading.value = false
      loaded.value = false
      error.value = ''
      checking.value = []
      failed.value = []
      mediaCheckedAt.value = null
    }

    function turn() {
      const mine = generation
      const who = account.value
      const id = user.user?.id
      return {
        id,
        current: () => mine === generation && !!who && account.value === who,
      }
    }

    async function load() {
      if (loading.value || !account.value) return
      const { id, current } = turn()
      loading.value = true
      error.value = ''
      const response = await performFetch<{
        userId: number
        tools: ToolConnection[]
      }>('/api/serendipity/tools', { cache: 'no-store', redirect: 'error' }, 1)
      if (!current()) return
      loading.value = false
      const found = response.data
      if (!response.success || !found || found.userId !== id) {
        error.value = 'I couldn’t load the connections. Try again.'
        return
      }
      tools.value = found.tools
      loaded.value = true
    }

    async function checkTool(name: string) {
      if (checking.value.includes(name)) return
      const { id, current } = turn()
      checking.value = [...checking.value, name]
      failed.value = failed.value.filter((entry) => entry !== name)
      const response = await performFetch<{
        userId: number
        tool: ToolConnection
      }>(
        `/api/serendipity/tools/${encodeURIComponent(name)}/check`,
        { method: 'POST', cache: 'no-store', redirect: 'error' },
        1,
      )
      if (!current()) return
      checking.value = checking.value.filter((entry) => entry !== name)
      const tool = response.data?.tool
      if (!response.success || response.data?.userId !== id || !tool) {
        failed.value = [...failed.value, name]
        return
      }
      tools.value = tools.value.map((entry) =>
        entry.name === name ? tool : entry,
      )
    }

    async function checkLibrary() {
      if (!media.available || media.loading) return
      const { current } = turn()
      if (!media.loaded) await media.loadLibraries()
      if (current()) mediaCheckedAt.value = new Date().toISOString()
    }

    async function checkMany(names: readonly string[]) {
      const { current } = turn()
      const waiting = [...names]
      await Promise.all(
        Array.from({ length: CHECKS_AT_ONCE }, async () => {
          while (current()) {
            const name = waiting.shift()
            if (!name) return
            await checkTool(name)
          }
        }),
      )
    }

    async function check(connection: Connection) {
      if (connection.tools.length) await checkMany(connection.tools)
      else await checkLibrary()
    }

    async function checkAll() {
      if (busy.value) return
      await Promise.all([
        checkMany(tools.value.map(({ name }) => name)),
        checkLibrary(),
      ])
    }

    /** Loads the list, then looks at everything not seen in the last few
     * minutes, so what the page says is what is true now. */
    async function open() {
      await load()
      if (!loaded.value) return
      const old = tools.value.filter(
        (tool) =>
          tool.configured !== false &&
          (!tool.checkedAt ||
            Date.now() - Date.parse(tool.checkedAt) >= TOOL_HEALTH_STALE_MS),
      )
      await Promise.all([
        checkMany(old.map(({ name }) => name)),
        mediaCheckedAt.value ? undefined : checkLibrary(),
      ])
    }

    function report() {
      return connectionsReport(
        connections.value,
        new Date().toLocaleString([], {
          dateStyle: 'medium',
          timeStyle: 'short',
        }),
      )
    }

    async function copyReport() {
      try {
        await navigator.clipboard.writeText(report())
        return true
      } catch {
        return false
      }
    }

    watch(account, reset, { flush: 'sync' })

    return {
      connections,
      working,
      loading,
      loaded,
      error,
      checking,
      failed,
      busy,
      load,
      open,
      check,
      checkAll,
      report,
      copyReport,
    }
  },
)
