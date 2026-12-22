// /stores/serendipityAmiPostStore.ts
//
// AMI's automatic forum posts, driven from Serendipity's AMI posts tab: the
// one place the schedule, forums, reading budget and on/off switch are
// edited. The server runner reads the same saved row at every slot.
import { defineStore } from 'pinia'
import { computed, reactive, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import type { AgentAutoPostPeopleMode } from '~/utils/agentAutoPostCast'

export type AmiPostSettings = {
  agentProfileId: number
  model: string
  slotMinutes: number
  dailyCap: number
  readTokens: number
  postBoards: string[]
  readBoards: string[]
  chatReplies: number
  chatTurns: number
  peopleMode: AgentAutoPostPeopleMode
  /** Character ids in the cast; 0 is AMI itself. */
  cast: number[]
}

export type AmiCastCard = {
  id: number
  name: string
  label: string
  imagePath: string | null
}

export type AmiCastMember = AmiCastCard & {
  isActive: boolean
  /** False once the character is private, mature or switched off. */
  available: boolean
  posts: number
  lastSpokeAt: string | null
  memories: number
}

export type AmiMemory = {
  id: number
  createdAt: string
  kind: string
  content: string
  pinned: boolean
  threadTitle: string | null
  withName: string | null
  url: string | null
}

export type AmiPostConfig = Omit<AmiPostSettings, 'cast'> & {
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
  speaker: string | null
  replyKind: string | null
  withCharacterId: number | null
}

export type AmiPostBoard = {
  slug: string
  label: string
  description: string
  readOnly: boolean
}

export type AmiPostView = {
  killSwitch: boolean
  defaults: Omit<AmiPostSettings, 'agentProfileId' | 'cast'>
  topics: Array<{ key: string; label: string }>
  boards: AmiPostBoard[]
  profiles: Array<{
    id: number
    name: string
    avatarImage: string | null
    channels: string[]
  }>
  config: AmiPostConfig | null
  cast: AmiCastMember[]
  /** Replies to a character that only Silas should answer. */
  forYou: Array<{ id: number; content: string; url: string }>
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
    chatReplies: source.chatReplies,
    chatTurns: source.chatTurns,
    peopleMode: source.peopleMode,
    cast: [...source.cast].sort((a, b) => a - b),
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
      chatReplies: 2,
      chatTurns: 4,
      peopleMode: 'answers',
      cast: [],
    })
    const added = ref<AmiCastCard[]>([])
    const found = ref<AmiCastCard[]>([])
    const searching = ref(false)
    const memoryOf = ref<number | null>(null)
    const memories = ref<AmiMemory[]>([])
    let timer: ReturnType<typeof setInterval> | null = null
    let epoch = 0

    const saved = computed<AmiPostSettings | null>(() => {
      const current = view.value
      if (!current) return null
      const cast = current.cast
        .filter((member) => member.isActive)
        .map((member) => member.id)
      if (current.config) return settingsOf({ ...current.config, cast })
      const ami = current.profiles.find((p) => /\bami(\b|_)/i.test(p.name))
      return settingsOf({
        ...current.defaults,
        cast,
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
    /** Everyone the tab can show: saved members and ones just added. */
    const cast = computed<AmiCastMember[]>(() => {
      const saved = view.value?.cast ?? []
      return saved.concat(
        added.value
          .filter((card) => !saved.some((member) => member.id === card.id))
          .map((card) => ({
            ...card,
            isActive: false,
            available: true,
            posts: 0,
            lastSpokeAt: null,
            memories: 0,
          })),
      )
    })
    const modelLive = computed(() =>
      Boolean(view.value?.liveModels.includes(draft.model)),
    )

    function reset() {
      if (saved.value) Object.assign(draft, settingsOf(saved.value))
      added.value = []
      notice.value = ''
      error.value = ''
    }

    function clear() {
      epoch += 1
      view.value = null
      added.value = []
      found.value = []
      closeMemory()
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

    async function send(
      url: string,
      body: object | null,
      done: string,
      method: 'POST' | 'PATCH' | 'DELETE' = 'POST',
    ) {
      if (busy.value || !user.isAdmin) return false
      const started = epoch
      busy.value = true
      error.value = ''
      notice.value = ''
      try {
        const res = await performFetch(url, {
          method,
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
      const { cast: chosen, ...settings } = settingsOf(draft)
      const sent = chosen.length ? { ...settings, cast: chosen } : settings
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

    function toggleCast(id: number) {
      draft.cast = draft.cast.includes(id)
        ? draft.cast.filter((entry) => entry !== id)
        : [...draft.cast, id].sort((a, b) => a - b)
    }

    async function findCharacters(query: string) {
      if (!user.isAdmin) return
      const started = epoch
      searching.value = true
      const res = await performFetch<AmiCastCard[]>(
        `/api/agent-autopost/characters?q=${encodeURIComponent(query.trim())}`,
        { method: 'GET' },
      )
      if (started !== epoch) return
      searching.value = false
      if (res.success && res.data) found.value = res.data
      else error.value = res.message || 'Could not look for characters.'
    }

    function addToCast(card: AmiCastCard) {
      if (!added.value.some((entry) => entry.id === card.id)) {
        added.value = [...added.value, card]
      }
      if (!draft.cast.includes(card.id)) toggleCast(card.id)
    }

    async function openMemory(characterId: number) {
      const started = epoch
      if (memoryOf.value !== characterId) memories.value = []
      memoryOf.value = characterId
      const res = await performFetch<AmiMemory[]>(
        `/api/agent-autopost/memory?characterId=${characterId}`,
        { method: 'GET' },
      )
      if (started !== epoch || memoryOf.value !== characterId) return
      if (res.success && res.data) memories.value = res.data
      else error.value = res.message || 'Could not load memories.'
    }

    function closeMemory() {
      memoryOf.value = null
      memories.value = []
    }

    async function changeMemory(
      path: string,
      body: object | null,
      done: string,
      method: 'POST' | 'PATCH' | 'DELETE',
    ) {
      const characterId = memoryOf.value
      if (characterId === null) return false
      const ok = await send(
        `/api/agent-autopost/memory${path}`,
        body,
        done,
        method,
      )
      if (ok) await openMemory(characterId)
      return ok
    }

    function addMemory(content: string) {
      return changeMemory(
        '',
        { characterId: memoryOf.value, content },
        'They will remember that.',
        'POST',
      )
    }

    function editMemory(
      id: number,
      patch: { content?: string; pinned?: boolean },
    ) {
      return changeMemory(`/${id}`, patch, 'Memory changed.', 'PATCH')
    }

    function forgetMemory(id: number) {
      return changeMemory(`/${id}`, null, 'Forgotten.', 'DELETE')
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
      cast,
      found,
      searching,
      memoryOf,
      memories,
      modelLive,
      load,
      save,
      reset,
      setEnabled,
      sample,
      toggleBoard,
      toggleCast,
      findCharacters,
      addToCast,
      openMemory,
      closeMemory,
      addMemory,
      editMemory,
      forgetMemory,
      start,
      stop,
    }
  },
)
