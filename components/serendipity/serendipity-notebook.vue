<template>
  <section
    class="space-y-3 rounded-2xl border border-base-300 bg-base-100 p-3"
    aria-labelledby="serendipity-notebook-title"
    data-testid="serendipity-notebook"
  >
    <h2 id="serendipity-notebook-title" class="text-lg font-bold">Notebook</h2>
    <form class="space-y-2" @submit.prevent="notebook.save()">
      <label class="sr-only" for="serendipity-note">New note</label>
      <textarea
        id="serendipity-note"
        v-model="notebook.draft"
        class="textarea textarea-bordered min-h-24 w-full text-base"
        :maxlength="NOTE_BODY_LIMIT"
        :disabled="notebook.saving"
        placeholder="Write anything, one thought or ten. Serendipity sorts it out."
        @keydown.enter.meta.prevent="notebook.save()"
        @keydown.enter.ctrl.prevent="notebook.save()"
      />
      <div class="flex flex-wrap items-center justify-between gap-2">
        <label class="flex min-h-11 items-center gap-2 text-sm">
          <input
            v-model="notebook.allowDelegate"
            type="checkbox"
            class="checkbox checkbox-sm"
            :disabled="notebook.saving"
          />
          Send agent work and repairs from this note without asking me
        </label>
        <button
          type="submit"
          class="btn btn-primary min-h-11"
          :disabled="notebook.saving || !notebook.draft.trim()"
        >
          {{ notebook.saving ? 'Saving…' : 'Add note' }}
        </button>
      </div>
      <p
        v-if="
          notebook.allowDelegate && notebook.loaded && !notebook.agentDispatch
        "
        class="text-sm"
      >
        Handing work to agents is switched off on this server, so those items
        will wait here.
      </p>
    </form>
    <p v-if="notebook.error" class="text-sm text-error" role="alert">
      {{ notebook.error }}
    </p>
    <p v-if="notebook.problem && anyPlanning" class="text-sm" role="status">
      {{ notebook.problem }}
    </p>
    <p v-if="!notebook.loaded && !notebook.error" class="text-sm" role="status">
      Opening your notebook…
    </p>
    <ul
      v-if="notebook.notes.length"
      class="kr-scroll max-h-[32rem] space-y-2 overflow-y-auto"
    >
      <li
        v-for="note in notebook.notes"
        :key="note.id"
        class="rounded-xl border border-base-300 bg-base-200 px-3 py-1"
        data-testid="serendipity-note"
      >
        <details :open="opened(note)" @toggle="remember(note.id, $event)">
          <summary
            class="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-2"
          >
            <span class="min-w-0 flex-1 truncate font-semibold">{{
              note.body
            }}</span>
            <span class="badge" :class="badge(note)">{{ progress(note) }}</span>
          </summary>
          <p class="whitespace-pre-wrap break-words py-2 text-sm">
            {{ note.body }}
          </p>
          <button
            v-if="notebook.sourceAllowed && note.sourceThreadId"
            type="button"
            class="btn btn-ghost min-h-11"
            @click="openSource(note)"
          >
            Open original conversation
          </button>
          <p v-if="note.planError" class="text-sm" role="status">
            {{ note.planError }}
          </p>
          <ul class="divide-y divide-base-300">
            <li
              v-for="action in note.actions"
              :key="action.id"
              class="space-y-1 py-2 text-sm"
              data-testid="serendipity-note-action"
            >
              <div class="flex flex-wrap items-start gap-2">
                <span class="min-w-0 flex-1 break-words font-semibold">{{
                  action.title
                }}</span>
                <span
                  class="badge badge-sm"
                  :class="STATES[action.status].tone"
                >
                  {{ stateLabel(action) }}
                </span>
              </div>
              <template v-if="action.result">
                <p class="break-words">{{ action.result.summary }}</p>
                <ul
                  v-if="action.result.lines?.length"
                  class="list-disc space-y-0.5 ps-5"
                >
                  <li
                    v-for="(line, index) in action.result.lines"
                    :key="index"
                    class="break-words"
                  >
                    {{ line }}
                  </li>
                </ul>
                <p
                  v-if="action.result.text"
                  class="whitespace-pre-wrap break-words rounded-lg bg-base-100 p-2"
                >
                  {{ action.result.text }}
                </p>
                <p
                  v-if="action.result.links?.length"
                  class="flex flex-wrap gap-x-3 gap-y-1"
                >
                  <NuxtLink
                    v-for="link in action.result.links"
                    :key="link.url"
                    :to="link.url"
                    class="link"
                    :target="link.url.startsWith('/') ? undefined : '_blank'"
                    rel="noopener noreferrer"
                    >{{ link.label }}</NuxtLink
                  >
                </p>
                <p v-if="action.result.checkedAt" class="text-xs opacity-75">
                  Checked {{ momentLabel(action.result.checkedAt) }}
                </p>
              </template>
              <p v-if="action.question" class="break-words">
                {{ action.question }}
              </p>
              <p v-if="action.detail" class="break-words">
                {{ action.detail }}
              </p>
              <form
                v-if="
                  answering === action.id || action.status === 'NEEDS_ANSWER'
                "
                class="flex flex-wrap gap-2"
                @submit.prevent="answer(action.id)"
              >
                <label class="sr-only" :for="'note-answer-' + action.id"
                  >Your answer</label
                >
                <input
                  :id="'note-answer-' + action.id"
                  v-model="answers[action.id]"
                  class="input input-bordered min-h-11 min-w-0 flex-1"
                  :maxlength="NOTE_ANSWER_LIMIT"
                  placeholder="Tell her what you meant"
                />
                <button
                  type="submit"
                  class="btn btn-primary min-h-11"
                  :disabled="
                    notebook.busyAction !== null || !answers[action.id]?.trim()
                  "
                >
                  Answer
                </button>
              </form>
              <div
                v-if="NOTE_ACTION_WAITING.includes(action.status)"
                class="flex flex-wrap gap-2"
              >
                <button
                  v-if="action.status === 'NEEDS_OK'"
                  type="button"
                  class="btn btn-primary min-h-11"
                  :disabled="notebook.busyAction !== null"
                  @click="notebook.act(action.id, { action: 'approve' })"
                >
                  Send to agents
                </button>
                <button
                  v-if="canRetry(action)"
                  type="button"
                  class="btn btn-outline min-h-11"
                  :disabled="notebook.busyAction !== null"
                  @click="notebook.act(action.id, { action: 'retry' })"
                >
                  Try again
                </button>
                <button
                  v-if="action.status === 'BLOCKED' && answering !== action.id"
                  type="button"
                  class="btn btn-ghost min-h-11"
                  @click="answering = action.id"
                >
                  I meant something else
                </button>
                <button
                  type="button"
                  class="btn btn-ghost min-h-11"
                  :disabled="notebook.busyAction !== null"
                  @click="notebook.act(action.id, { action: 'skip' })"
                >
                  Set aside
                </button>
              </div>
            </li>
          </ul>
          <div class="flex flex-wrap items-center gap-2 pt-1">
            <button
              v-if="note.status === 'STUCK'"
              type="button"
              class="btn btn-outline min-h-11"
              @click="notebook.changeNote(note.id, 'retry')"
            >
              Try again
            </button>
            <button
              type="button"
              class="btn btn-ghost min-h-11"
              @click="notebook.changeNote(note.id, 'archive')"
            >
              Clear from notebook
            </button>
            <span class="text-xs opacity-75">{{
              momentLabel(note.createdAt)
            }}</span>
          </div>
        </details>
      </li>
    </ul>
    <button
      v-if="notebook.more"
      type="button"
      class="btn btn-ghost min-h-11"
      @click="notebook.load(notebook.notes.at(-1)?.id)"
    >
      Show older notes
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  useSerendipityNotebookStore,
  type NotebookAction,
  type NotebookNote,
} from '@/stores/serendipityNotebookStore'
import {
  NOTE_ACTION_WAITING,
  NOTE_ANSWER_LIMIT,
  NOTE_BODY_LIMIT,
  noteCounts,
  type NoteActionStatus,
} from '@/utils/serendipityNotebook'
import { momentLabel } from '@/utils/momentLabel'

const emit = defineEmits<{ 'open-thread': [id: number] }>()

const notebook = useSerendipityNotebookStore()
function openSource(note: NotebookNote) {
  if (notebook.sourceAllowed && note.sourceThreadId)
    emit('open-thread', note.sourceThreadId)
}

const answers = reactive<Record<number, string>>({})
const answering = ref<number | null>(null)
const toggled = reactive<Record<number, boolean>>({})

const STATES: Record<NoteActionStatus, { label: string; tone: string }> = {
  QUEUED: { label: 'Next up', tone: 'badge-ghost' },
  RUNNING: { label: 'Working on it', tone: 'badge-info' },
  SENT: { label: 'With agents', tone: 'badge-info' },
  NEEDS_OK: { label: 'Needs your OK', tone: 'badge-warning' },
  NEEDS_ANSWER: { label: 'Needs an answer', tone: 'badge-warning' },
  BLOCKED: { label: 'Needs access', tone: 'badge-warning' },
  DONE: { label: 'Done', tone: 'badge-success' },
  FAILED: { label: 'Didn’t work', tone: 'badge-error' },
  SKIPPED: { label: 'Set aside', tone: 'badge-ghost' },
}

const anyPlanning = computed(() =>
  notebook.notes.some(
    (note) =>
      note.status === 'PLANNING' ||
      note.actions.some(
        ({ kind, status }) => kind === 'WRITE' && status === 'RUNNING',
      ),
  ),
)

function stateLabel(action: NotebookAction) {
  if (action.kind === 'KEEP' && action.status === 'DONE') return 'Kept'
  return STATES[action.status].label
}

function progress(note: NotebookNote) {
  if (note.status === 'STUCK') return 'Couldn’t sort this'
  const { done, working, waiting, total } = noteCounts(note.actions)
  if (note.status === 'PLANNING') return total ? 'Still sorting' : 'Sorting'
  if (waiting) return `${waiting} need${waiting === 1 ? 's' : ''} you`
  return working ? `${done} of ${total} done` : 'All done'
}

function badge(note: NotebookNote) {
  if (note.status === 'SETTLED') return 'badge-success'
  return note.status !== 'PLANNING' && noteCounts(note.actions).waiting
    ? 'badge-warning'
    : 'badge-info'
}

function opened(note: NotebookNote) {
  return (
    toggled[note.id] ??
    (note.id === notebook.notes[0]?.id || noteCounts(note.actions).waiting > 0)
  )
}

function remember(id: number, event: Event) {
  toggled[id] = (event.target as HTMLDetailsElement).open
}

const canRetry = (action: NotebookAction) =>
  action.kind !== 'ACCESS' &&
  (action.status === 'BLOCKED' || action.status === 'FAILED')

async function answer(id: number) {
  const text = answers[id]?.trim()
  if (!text) return
  if (await notebook.act(id, { action: 'answer', answer: text })) {
    answers[id] = ''
    answering.value = null
  }
}

onMounted(notebook.watchNotebook)
onBeforeUnmount(notebook.stopWatching)
</script>
