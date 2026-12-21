// /stores/serendipityAmiPostStore.ts
//
// AMI's automatic forum posts, driven from Serendipity's AMI posts tab: the
// one place the schedule, forums, reading budget and on/off switch are
// edited. The server runner reads the same saved row at every slot.
import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'

export type AmiPostSettings = {
  agentProfileId: number
  model: string
  slotMinutes: number
  dailyCap: number
  readTokens: number
  postBoards: string[]
  readBoards: string[]
}

export type AmiPostConfig = AmiPostSettings & {
  id: number
  enabled: boolean
  nextRunAt: string | null
}

export type AmiPostRun = {
  id: number
  createdAt: string
  kind: string
  outcome: string
  topic: string | null
  channel: string | null
  model: string | null
  title: string | null
  body: string | null
  detail: string | null
  why: string | null
  readThreads: Array<{
    key: string
    id: number
    title: string
    channel: string
    replies: number
    url: string
  }>
  readTokens: number | null
  sourceChatId: number | null
  promptTokens: number | null
  completionTokens: number | null
  durationMs: number | null
  url: string | null
}

export type AmiPostBoard = {
  slug: string
  label: string
  description: string
  readOnly: boolean
}

export type AmiPostView = {
  killSwitch: boolean
  defaults: Omit<AmiPostSettings, 'agentProfileId'>
  topics: Array<{ key: string; label: string }>
  boards: AmiPostBoard[]
  profiles: Array<{
    id: number
    name: string
    avatarImage: string | null
    channels: string[]
  }>
  config: AmiPostConfig | null
  postedLast24h: number
  liveWorkers: number
  liveModels: string[]
  runs: AmiPostRun[]
}

const POLL_MS = 20_000

function settingsOf(source: AmiPostSettings): AmiPostSettings {
  return {
    agentProfileId: source.agentProfileId,
    model: source.model,
    slotMinutes: source.slotMinutes,
    dailyCap: source.dailyCap,
    readTokens: source.readTokens,
    postBoards: [...source.postBoards].sort(),
    readBoards: [...source.readBoards].sort(),
  }
}

export const useSerendipityAmiPostStore = defineStore(
  'serendipityAmiPosts',
  () => {
    const user = useUserStore()
    const view = ref<AmiPostView | null>(null)
    const error = ref('')
    const notice = ref('')
    const busy = ref(false)
    const draft = reactive<AmiPostSettings>({
      agentProfileId: 0,
      model: '',
      slotMinutes: 120,
      dailyCap: 12,
      readTokens: 1000,
      postBoards: [],
      readBoards: [],
    })
    let timer: ReturnType<typeof setInterval> | null = null
    let epoch = 0

    const saved = computed<AmiPostSettings | null>(() => {
      const current = view.value
      if (!current) return null
      if (current.config) return settingsOf(current.config)
      const ami = current.profiles.find((p) => /\bami(\b|_)/i.test(p.name))
      return settingsOf({
        ...current.defaults,
        agentProfileId: (ami ?? current.profiles[0])?.id ?? 0,
      })
    })
    const dirty = computed(
      () =>
        saved.value !== null &&
        JSON.stringify(settingsOf(draft)) !== JSON.stringify(saved.value),
    )
    const isOn = computed(() => Boolean(view.value?.config?.enabled))
    const profile = computed(() =>
      view.value?.profiles.find((p) => p.id === draft.agentProfileId),
    )
    const modelLive = computed(() =>
      Boolean(view.value?.liveModels.includes(draft.model)),
    )

    function reset() {
      if (saved.value) Object.assign(draft, settingsOf(saved.value))
      notice.value = ''
      error.value = ''
    }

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
      const res = await performFetch<AmiPostView>('/api/agent-autopost', {
        method: 'GET',
      })
      if (started !== epoch) return
      if (!res.success || !res.data) {
        error.value = res.message || 'Could not load AMI’s posting settings.'
        return
      }
      const keepEdits = dirty.value
      view.value = res.data
      if (!keepEdits && saved.value) {
        Object.assign(draft, settingsOf(saved.value))
      }
    }

    async function send(url: string, body: object | null, done: string) {
      if (busy.value || !user.isAdmin) return false
      const started = epoch
      busy.value = true
      error.value = ''
      notice.value = ''
      try {
        const res = await performFetch(url, {
          method: 'POST',
          ...(body ? { body: JSON.stringify(body) } : {}),
        })
        if (started !== epoch) return false
        if (!res.success) {
          error.value = res.message || 'That did not go through.'
          return false
        }
        await load()
        notice.value = done
        return true
      } finally {
        if (started === epoch) busy.value = false
      }
    }

    async function save() {
      const sent = settingsOf(draft)
      if (await send('/api/agent-autopost', sent, 'Saved.')) {
        if (saved.value) Object.assign(draft, settingsOf(saved.value))
      }
    }

    function setEnabled(enabled: boolean) {
      return send(
        '/api/agent-autopost',
        { enabled },
        enabled ? 'AMI is posting.' : 'AMI has stopped posting.',
      )
    }

    function sample() {
      return send(
        '/api/agent-autopost/sample',
        null,
        'Sample asked for. It shows up in the diary and is never posted.',
      )
    }

    function toggleBoard(kind: 'postBoards' | 'readBoards', slug: string) {
      draft[kind] = draft[kind].includes(slug)
        ? draft[kind].filter((entry) => entry !== slug)
        : [...draft[kind], slug]
    }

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
      () => [user.userId, user.isAdmin],
      () => {
        clear()
        if (timer) void load()
      },
    )

    return {
      view,
      draft,
      error,
      notice,
      busy,
      dirty,
      isOn,
      profile,
      modelLive,
      load,
      save,
      reset,
      setEnabled,
      sample,
      toggleBoard,
      start,
      stop,
    }
  },
)
