<template>
  <section
    class="kr-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-2 sm:p-3"
    aria-label="Serendipity command center"
  >
    <serendipity-notebook @open-thread="$emit('open-thread', $event)" />
    <div class="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
      <section
        class="space-y-3 rounded-2xl border border-base-300 bg-base-100 p-3"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-bold">Conversations</h2>
          <button
            class="btn btn-outline min-h-11"
            type="button"
            :disabled="scopeClosed"
            @click="newConversation"
          >
            New conversation
          </button>
        </div>
        <label
          v-if="
            isAdmin &&
            (projectOptions.length ||
              threads.some((thread) => thread.projectLinked))
          "
          class="flex flex-col gap-1 text-sm"
        >
          Project
          <select
            ref="projectChooser"
            v-model="projectFilter"
            class="select select-bordered min-h-11 w-full"
          >
            <option value="">All conversations</option>
            <option value="standalone:">Independent</option>
            <option
              v-for="project in filterOptions"
              :key="project.slug"
              :value="project.slug"
            >
              {{ project.name }}
            </option>
          </select>
        </label>
        <div
          v-if="threads.some(isVoiceNote)"
          class="flex gap-2"
          role="group"
          aria-label="Which conversations to show"
        >
          <button
            v-for="choice in noteChoices"
            :key="choice.label"
            type="button"
            class="btn btn-sm min-h-11"
            :class="notesOnly === choice.notes ? 'btn-primary' : 'btn-outline'"
            :aria-pressed="notesOnly === choice.notes"
            @click="notesOnly = choice.notes"
          >
            <icon
              v-if="choice.notes"
              name="kind-icon:microphone"
              class="size-4"
            />
            {{ choice.label }}
          </button>
        </div>
        <label v-if="threads.length > 5" class="text-sm">
          <span class="sr-only">Find an owned conversation</span>
          <input
            v-model="query"
            class="kr-input-sm w-full"
            type="search"
            placeholder="Find a conversation"
          />
        </label>
        <p v-if="threadLoading" class="text-sm" role="status">
          Loading conversations…
        </p>
        <p
          v-else-if="threadError && !threads.length"
          class="text-sm text-error"
          role="alert"
        >
          {{ threadError }}
        </p>
        <p v-else-if="!visibleThreads.length" class="text-sm">
          {{
            query.trim() || projectFilter || notesOnly
              ? 'No matching conversations.'
              : 'No conversations in this companion mode yet.'
          }}
        </p>
        <ul v-else class="grid gap-2 sm:grid-cols-2">
          <li
            v-for="thread in visibleThreads"
            :key="thread.id"
            class="flex min-w-0 items-center gap-1 rounded-xl border border-base-300 bg-base-200 p-2"
          >
            <button
              class="flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-xl p-1 text-left hover:bg-base-300 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
              type="button"
              :disabled="threadOpening"
              :aria-label="
                thread.title
                  ? 'Open ' + thread.title
                  : 'Open conversation with ' + thread.partner.name
              "
              @click="$emit('open-thread', thread.id)"
            >
              <chat-friend-avatar
                :src="thread.partner.imagePath"
                :name="thread.partner.name"
                :companion="thread.partner.companion"
                size="sm"
              />
              <span class="min-w-0 flex-1">
                <span class="block truncate font-semibold">{{
                  thread.title || thread.partner.name
                }}</span>
                <span
                  v-if="isVoiceNote(thread)"
                  class="flex items-center gap-1 truncate text-xs"
                  data-testid="serendipity-voice-note"
                >
                  <icon
                    name="kind-icon:microphone"
                    class="size-3 shrink-0"
                    aria-hidden="true"
                  />
                  Voice note · {{ thread.partner.name }} ·
                  {{ momentLabel(thread.createdAt) }}
                </span>
                <span v-else-if="thread.title" class="block truncate text-xs">{{
                  thread.partner.name
                }}</span>
                <span
                  v-if="isAdmin && thread.projectLinked"
                  class="block truncate text-xs"
                >
                  {{ thread.project?.title || 'Project unavailable' }}
                </span>
              </span>
              <span
                v-if="thread.unreadCount"
                class="badge badge-primary badge-sm"
              >
                {{ thread.unreadCount }} unread
              </span>
            </button>
            <button
              type="button"
              class="btn btn-ghost min-h-11 min-w-11 shrink-0 px-2"
              :aria-label="
                'Edit ' +
                (thread.title || thread.partner.name + ' conversation')
              "
              :disabled="savingThread"
              @click="editThread(thread)"
            >
              Edit
            </button>
          </li>
        </ul>
        <form
          v-if="editing"
          class="grid gap-2 rounded-xl border border-base-300 p-3"
          @submit.prevent="saveThread"
        >
          <h3 class="font-bold">Edit conversation</h3>
          <label class="grid gap-1 text-sm">
            Name
            <input
              ref="editTitleInput"
              v-model="draftTitle"
              class="input input-bordered min-h-11 w-full"
              :maxlength="CHAT_THREAD_TITLE_LIMIT"
              placeholder="Keep current name"
            />
          </label>
          <label v-if="isAdmin" class="grid gap-1 text-sm">
            Project
            <select
              v-model="draftProject"
              class="select select-bordered min-h-11 w-full"
            >
              <option value="keep:">Keep current project</option>
              <option value="">Independent</option>
              <option
                v-for="project in projectOptions"
                :key="project.slug"
                :value="project.slug"
              >
                {{ project.name }}
              </option>
            </select>
          </label>
          <p v-if="editError" class="text-sm text-error" role="alert">
            {{ editError }}
          </p>
          <div class="flex flex-wrap gap-2">
            <button
              type="submit"
              class="btn btn-primary min-h-11"
              :disabled="savingThread"
            >
              Save
            </button>
            <button
              type="button"
              class="btn btn-ghost min-h-11"
              :disabled="savingThread"
              @click="editing = null"
            >
              Cancel
            </button>
          </div>
        </form>
        <button
          v-if="filteredThreads.length > threadLimit"
          class="btn btn-ghost btn-sm"
          type="button"
          @click="threadLimit += 12"
        >
          Show more conversations
        </button>
        <p
          v-if="threadError && threads.length"
          class="text-sm text-error"
          role="alert"
        >
          {{ threadError }}
        </p>
      </section>

      <section
        v-if="isAdmin"
        class="space-y-3 rounded-2xl border border-base-300 bg-base-100 p-3"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-bold">Conductor Projects</h2>
          <NuxtLink class="btn btn-outline btn-sm" to="/conductor"
            >Open Conductor</NuxtLink
          >
        </div>
        <p v-if="conductor.pending" class="text-sm" role="status">
          Reading the project snapshot…
        </p>
        <p
          v-else-if="conductor.data?.projection?.status !== 'ready'"
          class="text-sm"
        >
          The project snapshot is unavailable.
        </p>
        <p v-else-if="!projectCards.length" class="text-sm">
          No active projects in the current snapshot.
        </p>
        <ul v-else class="space-y-2">
          <li
            v-for="project in projectCards"
            :key="project.slug"
            class="rounded-xl border border-base-300 p-2"
          >
            <NuxtLink
              class="link font-semibold"
              :to="{ path: '/conductor', query: { project: project.slug } }"
            >
              {{ project.name }}
            </NuxtLink>
            <div class="flex flex-wrap gap-1">
              <button
                type="button"
                class="btn btn-ghost min-h-11"
                @click="focusProject(project.slug)"
              >
                Conversations
              </button>
              <button
                type="button"
                class="btn btn-ghost min-h-11"
                @click="
                  $emit('new-chat', { slug: project.slug, name: project.name })
                "
              >
                New thread
              </button>
            </div>
            <ul v-if="project.tasks.length" class="mt-1 space-y-1 text-sm">
              <li
                v-for="task in project.tasks"
                :key="task.id"
                class="break-words"
              >
                {{ task.title }}
                <span class="badge badge-ghost badge-xs">{{
                  task.status === 'review' ? 'In review' : 'Claimed'
                }}</span>
              </li>
            </ul>
          </li>
        </ul>
        <button
          class="btn btn-ghost btn-sm"
          type="button"
          @click="$emit('plan-project')"
        >
          Prepare a project proposal
        </button>
      </section>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <serendipity-agent-work-status @assign="$emit('assign-agent')" />

      <section
        class="space-y-2 rounded-2xl border border-base-300 bg-base-100 p-3"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-bold">Human tasks</h2>
          <NuxtLink
            v-if="isAdmin"
            class="btn btn-outline btn-sm"
            to="/conductor?view=human-tasks"
            >Manage human tasks</NuxtLink
          >
          <NuxtLink v-else class="btn btn-outline btn-sm" to="/"
            >Open Home</NuxtLink
          >
        </div>
        <p v-if="agents.humanLoading" class="text-sm" role="status">
          Loading human tasks…
        </p>
        <p
          v-else-if="agents.humanError"
          class="text-sm text-error"
          role="alert"
        >
          {{ agents.humanError }}
        </p>
        <template v-else-if="agents.humanQueue">
          <p class="text-sm">
            {{ agents.humanQueue.count }} open tasks for you
          </p>
          <ul class="space-y-1 text-sm">
            <li
              v-for="row in agents.humanQueue.todos.slice(0, 5)"
              :key="row.id"
              class="break-words"
            >
              {{ row.title }}
            </li>
          </ul>
        </template>
        <p v-else class="text-sm">Human tasks have not loaded.</p>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useSerendipityAgentStore } from '@/stores/serendipityAgentStore'
import { useConductorStore } from '@/stores/conductorStore'
import {
  useChatFriendStore,
  type ChatFriendThreadSummary,
} from '@/stores/chatFriendStore'
import {
  activeCommandCenterProjects,
  commandCenterProjects,
} from '@/utils/serendipityCommandCenter'
import {
  CHAT_THREAD_TITLE_LIMIT,
  parseChatThreadTitle,
} from '@/utils/chatThreadProject'
import { VOICE_NOTE_ORIGIN } from '@/utils/voiceNote'
import { momentLabel } from '@/utils/momentLabel'

const props = defineProps<{
  threads: ChatFriendThreadSummary[]
  threadLoading: boolean
  threadOpening: boolean
  threadError: string
  isAdmin: boolean
  editThreadId?: number | null
}>()
const emit = defineEmits<{
  'open-thread': [id: number]
  'new-chat': [project: { slug: string; name: string } | null]
  'assign-agent': []
  'plan-project': []
}>()

const agents = useSerendipityAgentStore()
const conductor = useConductorStore()
const friend = useChatFriendStore()
const query = ref('')
const projectFilter = ref('')
const projectChooser = ref<HTMLSelectElement | null>(null)
const editTitleInput = ref<HTMLInputElement | null>(null)
const threadLimit = ref(12)
const notesOnly = ref(false)
const noteChoices = [
  { notes: false, label: 'All' },
  { notes: true, label: 'Voice notes' },
] as const
const isVoiceNote = (thread: ChatFriendThreadSummary) =>
  thread.origin === VOICE_NOTE_ORIGIN
const editing = ref<ChatFriendThreadSummary | null>(null)
const draftTitle = ref('')
const draftProject = ref('keep:')
const savingThread = ref(false)
const editError = ref('')
const projects = computed(() =>
  props.isAdmin && conductor.data?.projection?.status === 'ready'
    ? conductor.data.projects
    : [],
)
const projectOptions = computed(() => commandCenterProjects(projects.value))
const projectCards = computed(() => activeCommandCenterProjects(projects.value))
const scopeClosed = computed(
  () =>
    !!projectFilter.value &&
    projectFilter.value !== 'standalone:' &&
    !projectOptions.value.some(({ slug }) => slug === projectFilter.value),
)
const filterOptions = computed(() => {
  const options = new Map(
    projectOptions.value.map(({ slug, name }) => [slug, { slug, name }]),
  )
  for (const thread of props.threads) {
    if (thread.project && !options.has(thread.project.slug)) {
      options.set(thread.project.slug, {
        slug: thread.project.slug,
        name: thread.project.title,
      })
    }
  }
  return [...options.values()]
})
const filteredThreads = computed(() => {
  const name = query.value.trim().toLowerCase()
  const scope = props.isAdmin ? projectFilter.value : ''
  return props.threads.filter((thread) => {
    if (notesOnly.value && !isVoiceNote(thread)) return false
    if (scope === 'standalone:' && thread.projectLinked) return false
    if (scope && scope !== 'standalone:' && thread.project?.slug !== scope)
      return false
    return (
      !name ||
      [thread.title, thread.partner.name, thread.project?.title].some((value) =>
        value?.toLowerCase().includes(name),
      )
    )
  })
})
const visibleThreads = computed(() =>
  filteredThreads.value.slice(0, threadLimit.value),
)
watch([query, projectFilter, notesOnly], () => {
  threadLimit.value = 12
})
watch(
  () => props.isAdmin,
  () => {
    projectFilter.value = ''
    editing.value = null
  },
)

function focusProject(slug: string) {
  projectFilter.value = slug
  query.value = ''
  void nextTick(() => projectChooser.value?.focus())
}

function newConversation() {
  const selected = projectOptions.value.find(
    (project) => project.slug === projectFilter.value,
  )
  emit(
    'new-chat',
    selected ? { slug: selected.slug, name: selected.name } : null,
  )
}

function editThread(thread: ChatFriendThreadSummary) {
  editing.value = thread
  draftTitle.value = thread.title ?? ''
  draftProject.value = 'keep:'
  editError.value = ''
  void nextTick(() => editTitleInput.value?.focus())
}

let handledEditThread: number | null = null
watch(
  () => [props.editThreadId, props.threads] as const,
  ([id, threads]) => {
    if (!id || handledEditThread === id) return
    const thread = threads.find((item) => item.id === id)
    if (thread) {
      handledEditThread = id
      editThread(thread)
    }
  },
  { immediate: true },
)

async function saveThread() {
  const target = editing.value
  if (!target || savingThread.value) return
  const title = draftTitle.value.trim()
    ? parseChatThreadTitle(draftTitle.value)
    : undefined
  if (title === null) {
    editError.value = 'Enter a valid conversation name.'
    return
  }
  const projectSlug =
    props.isAdmin && draftProject.value !== 'keep:'
      ? draftProject.value || null
      : undefined
  if (title === undefined && projectSlug === undefined) {
    editing.value = null
    return
  }
  editError.value = ''
  savingThread.value = true
  try {
    const saved = await friend.updateThreadMetadata(target.id, {
      title,
      projectSlug,
    })
    if (editing.value?.id !== target.id) return
    if (saved) editing.value = null
    else editError.value = friend.error || 'Could not update the conversation.'
  } finally {
    savingThread.value = false
  }
}
</script>
