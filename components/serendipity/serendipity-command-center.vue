<template>
  <section
    class="kr-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-2 sm:p-3"
    aria-label="Serendipity command center"
  >
    <div class="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
      <section
        class="space-y-3 rounded-2xl border border-base-300 bg-base-100 p-3"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-bold">Conversations</h2>
          <button
            class="btn btn-outline btn-sm"
            type="button"
            @click="$emit('new-chat')"
          >
            New conversation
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
            query.trim()
              ? 'No matching conversations.'
              : 'No conversations in this companion mode yet.'
          }}
        </p>
        <ul v-else class="grid gap-2 sm:grid-cols-2">
          <li v-for="thread in visibleThreads" :key="thread.id" class="min-w-0">
            <button
              class="flex min-h-14 w-full items-center gap-2 rounded-xl border border-base-300 bg-base-200 p-2 text-left hover:border-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
              type="button"
              :disabled="threadOpening"
              :aria-label="'Open conversation with ' + thread.partner.name"
              @click="$emit('open-thread', thread.id)"
            >
              <chat-friend-avatar
                :src="thread.partner.imagePath"
                :name="thread.partner.name"
                size="sm"
              />
              <span class="min-w-0 flex-1 truncate font-semibold">{{
                thread.partner.name
              }}</span>
              <span
                v-if="thread.unreadCount"
                class="badge badge-primary badge-sm"
              >
                {{ thread.unreadCount }} unread
              </span>
            </button>
          </li>
        </ul>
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
      <section
        class="space-y-2 rounded-2xl border border-base-300 bg-base-100 p-3"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-bold">Agent work</h2>
          <button
            class="btn btn-primary btn-sm"
            type="button"
            @click="$emit('assign-agent')"
          >
            Assign to an agent
          </button>
        </div>
        <p v-if="agents.loading" class="text-sm" role="status">
          Loading agent work…
        </p>
        <p v-else-if="agents.error" class="text-sm text-error" role="alert">
          {{ agents.error }}
        </p>
        <template v-else-if="agents.queue">
          <p class="text-sm">{{ agents.queue.count }} open orders</p>
          <ul class="space-y-1 text-sm">
            <li
              v-for="row in agents.queue.todos.slice(0, 5)"
              :key="row.id"
              class="break-words"
            >
              {{ row.title }}
            </li>
          </ul>
        </template>
        <p v-else class="text-sm">Agent work has not loaded.</p>
      </section>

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
import { computed, ref, watch } from 'vue'
import { useSerendipityAgentStore } from '@/stores/serendipityAgentStore'
import { useConductorStore } from '@/stores/conductorStore'
import type { ChatFriendThreadSummary } from '@/stores/chatFriendStore'
import { activeCommandCenterProjects } from '@/utils/serendipityCommandCenter'

const props = defineProps<{
  threads: ChatFriendThreadSummary[]
  threadLoading: boolean
  threadOpening: boolean
  threadError: string
  isAdmin: boolean
}>()
defineEmits<{
  'open-thread': [id: number]
  'new-chat': []
  'assign-agent': []
  'plan-project': []
}>()

const agents = useSerendipityAgentStore()
const conductor = useConductorStore()
const query = ref('')
const threadLimit = ref(12)
const filteredThreads = computed(() => {
  const name = query.value.trim().toLowerCase()
  return name
    ? props.threads.filter((thread) =>
        thread.partner.name.toLowerCase().includes(name),
      )
    : props.threads
})
const visibleThreads = computed(() =>
  filteredThreads.value.slice(0, threadLimit.value),
)
watch(query, () => {
  threadLimit.value = 12
})
const projectCards = computed(() =>
  props.isAdmin && conductor.data?.projection?.status === 'ready'
    ? activeCommandCenterProjects(conductor.data.projects)
    : [],
)
</script>
