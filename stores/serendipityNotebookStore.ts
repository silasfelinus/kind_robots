import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  parseNoteRequest,
  parseNotebookVoiceImport,
  type NoteActionCommand,
  type NoteActionKind,
  type NoteActionResult,
  type NoteActionStatus,
  type NoteStatus,
} from '@/utils/serendipityNotebook'

export type NotebookAction = {
  id: number
  kind: NoteActionKind
  tool: string | null
  title: string
  sourceText: string
  status: NoteActionStatus
  question: string | null
  detail: string | null
  result: NoteActionResult | null
  nextAttemptAt: string | null
  todoId: number | null
  finishedAt: string | null
}

export type NotebookNote = {
  id: number
  createdAt: string
  body: string
  status: NoteStatus
  allowDelegate: boolean
  planError: string | null
  sourceThreadId?: number
  actions: NotebookAction[]
}

type NotebookPage = {
  userId: number
  notes: NotebookNote[]
  more: boolean
  agentDispatch: boolean
  problem: string | null
}

const POLL_MS = 10_000

export const useSerendipityNotebookStore = defineStore(
  'serendipityNotebook',
  () => {
    const user = useUserStore()
    const allowed = computed(
      () => user.isLoggedIn && (user.isAdmin || user.isFamily),
    )
    const sourceAllowed = computed(() => allowed.value && user.isAdmin)
    const notes = ref<NotebookNote[]>([])
    const loaded = ref(false)
    const more = ref(false)
    const agentDispatch = ref(false)
    const problem = ref<string | null>(null)
    const error = ref('')
    const draft = ref('')
    const allowDelegate = ref(false)
    const saving = ref(false)
    const busyAction = ref<number | null>(null)
    let pending: {
      requestId: string
      body: string
      allowDelegate: boolean
    } | null = null
    let generation = 0
    let timer: ReturnType<typeof setInterval> | null = null

    const working = computed(() =>
      notes.value.some(
        (note) =>
          note.status === 'PLANNING' ||
          note.actions.some(({ status }) =>
            ['QUEUED', 'RUNNING', 'SENT'].includes(status),
          ),
      ),
    )

    function reset() {
      generation++
      notes.value = []
      loaded.value = false
      more.value = false
      agentDispatch.value = false
      problem.value = null
      error.value = ''
      draft.value = ''
      allowDelegate.value = false
      saving.value = false
      busyAction.value = null
      pending = null
    }

    function session() {
      const turn = generation
      const account = user.user?.id
      return {
        account,
        current: () =>
          turn === generation && allowed.value && user.user?.id === account,
      }
    }

    function place(note: NotebookNote) {
      const at = notes.value.findIndex(({ id }) => id === note.id)
      if (note.status === 'ARCHIVED')
        notes.value = notes.value.filter(({ id }) => id !== note.id)
      else if (at === -1) notes.value = [note, ...notes.value]
      else notes.value = notes.value.with(at, note)
    }

    async function load(before?: number) {
      const { account, current } = session()
      if (!allowed.value || !account) return
      const response = await performFetch<NotebookPage>(
        '/api/serendipity/notes' + (before ? `?before=${before}` : ''),
        { cache: 'no-store', redirect: 'error' },
      )
      if (!current()) return
      if (!response.success || response.data?.userId !== account) {
        error.value = 'Could not load your notebook.'
        return
      }
      const page = response.data
      error.value = ''
      const oldest = page.notes.at(-1)?.id ?? 0
      const older = notes.value.filter(({ id }) => id < oldest)
      notes.value = before
        ? [...notes.value.filter(({ id }) => id >= before), ...page.notes]
        : [...page.notes, ...older]
      if (before || !older.length) more.value = page.more
      agentDispatch.value = page.agentDispatch
      problem.value = page.problem
      loaded.value = true
    }

    async function send(
      url: string,
      method: 'POST' | 'PATCH',
      body: unknown,
      failure: string,
    ) {
      const { account, current } = session()
      if (!account) return false
      const response = await performFetch<{
        userId: number
        note: NotebookNote
      }>(
        url,
        {
          method,
          body: JSON.stringify(body),
          cache: 'no-store',
          redirect: 'error',
        },
        1,
      )
      if (!current()) return false
      if (!response.success || response.data?.userId !== account) {
        error.value = response.message || failure
        return false
      }
      error.value = ''
      place(response.data.note)
      return true
    }

    async function save() {
      if (saving.value || !allowed.value) return false
      const body = draft.value.trim()
      if (
        pending?.body !== body ||
        pending.allowDelegate !== allowDelegate.value
      )
        pending = {
          requestId: crypto.randomUUID(),
          body,
          allowDelegate: allowDelegate.value,
        }
      if (!parseNoteRequest(pending)) {
        error.value = body
          ? 'That note is too long. Split it into two.'
          : 'Write a note first.'
        return false
      }
      const { current } = session()
      saving.value = true
      try {
        const saved = await send(
          '/api/serendipity/notes',
          'POST',
          pending,
          'Your note was not saved. Try again.',
        )
        if (saved) {
          draft.value = ''
          pending = null
        }
        return saved
      } finally {
        if (current()) saving.value = false
      }
    }

    async function importVoiceNote(voiceThreadId: number) {
      if (saving.value || !allowed.value || !user.isAdmin) return false
      const body = { voiceThreadId }
      if (parseNotebookVoiceImport(body) === null) return false
      const { current } = session()
      saving.value = true
      try {
        return await send(
          '/api/serendipity/notes',
          'POST',
          body,
          'Could not add your voice note to the notebook.',
        )
      } finally {
        if (current()) saving.value = false
      }
    }

    async function act(id: number, command: NoteActionCommand) {
      if (busyAction.value !== null) return false
      const { current } = session()
      busyAction.value = id
      try {
        const saved = await send(
          `/api/serendipity/notes/actions/${id}`,
          'PATCH',
          command,
          'The change was not saved. Try again.',
        )
        if (!saved && current()) void load()
        return saved
      } finally {
        if (current()) busyAction.value = null
      }
    }

    const changeNote = (id: number, action: 'archive' | 'retry') =>
      send(
        `/api/serendipity/notes/${id}`,
        'PATCH',
        { action },
        'The change was not saved. Try again.',
      )

    function watchNotebook() {
      void load()
      timer ??= setInterval(() => {
        if (working.value && !document.hidden && !saving.value) void load()
      }, POLL_MS)
    }

    function stopWatching() {
      if (timer) clearInterval(timer)
      timer = null
    }

    watch(() => [user.user?.id, allowed.value], reset, { flush: 'sync' })
    return {
      allowed,
      sourceAllowed,
      notes,
      loaded,
      more,
      agentDispatch,
      problem,
      error,
      draft,
      allowDelegate,
      saving,
      busyAction,
      load,
      save,
      importVoiceNote,
      act,
      changeNote,
      watchNotebook,
      stopWatching,
    }
  },
)
