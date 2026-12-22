<template>
  <section class="space-y-2 rounded-2xl border border-base-300 bg-base-100 p-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-bold">Agent work</h2>
      <div class="flex flex-wrap gap-2">
        <button
          class="btn btn-ghost btn-sm"
          type="button"
          :disabled="agents.loading"
          @click="agents.refresh()"
        >
          Refresh work
        </button>
        <button
          class="btn btn-primary btn-sm"
          type="button"
          @click="$emit('assign')"
        >
          Assign to an agent
        </button>
      </div>
    </div>
    <p v-if="agents.loading" class="text-sm" role="status">
      Loading agent work…
    </p>
    <p v-else-if="agents.error" class="text-sm text-error" role="alert">
      {{ agents.error }}
    </p>
    <template v-else-if="agents.queue">
      <h3 class="text-sm font-semibold">
        Open orders ({{ agents.queue.count }})
      </h3>
      <p class="text-sm">Conductor does not report when it starts an order.</p>
      <ul v-if="agents.queue.todos.length" class="space-y-2 text-sm">
        <li v-for="row in agents.queue.todos.slice(0, 5)" :key="row.id">
          <span class="break-words">{{ row.title }}</span>
          <span class="badge badge-ghost badge-sm ms-2">{{
            row.destination === 'conductor' ? 'Sent to Conductor' : 'Open'
          }}</span>
        </li>
      </ul>
      <template v-if="agents.queue.recentDone?.length">
        <h3 class="text-sm font-semibold">Recently marked done</h3>
        <ul class="space-y-2 text-sm">
          <li v-for="row in agents.queue.recentDone" :key="row.id">
            <span class="break-words">{{ row.title }}</span>
            <time
              v-if="row.updatedAt && updatedLabel(row.updatedAt)"
              class="block text-xs opacity-75"
              :datetime="row.updatedAt"
              >Updated {{ updatedLabel(row.updatedAt) }}</time
            >
          </li>
        </ul>
      </template>
    </template>
    <p v-else class="text-sm">Agent work has not loaded.</p>
  </section>
</template>

<script setup lang="ts">
import { useSerendipityAgentStore } from '@/stores/serendipityAgentStore'

defineEmits<{ assign: [] }>()

const agents = useSerendipityAgentStore()
const workDate = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Los_Angeles',
})

function updatedLabel(value: string) {
  const date = Date.parse(value)
  return Number.isFinite(date) ? workDate.format(date) + ' Pacific' : ''
}
</script>
