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
      <p class="text-sm">
        Sent orders are not shown as started until a Worker reports it.
      </p>
      <template v-if="tracked.length">
        <h3 class="text-sm font-semibold">Worker reports</h3>
        <ul class="space-y-2 text-sm">
          <li v-for="row in tracked" :key="row.id">
            <span class="break-words">{{ row.title }}</span>
            <span class="badge badge-ghost badge-sm ms-2">{{
              runLabel(row.run?.state)
            }}</span>
            <time
              v-if="row.run"
              class="block text-xs opacity-75"
              :datetime="row.run.stoppedAt ?? row.run.startedAt"
              >{{ updatedLabel(row.run.stoppedAt ?? row.run.startedAt) }}</time
            >
          </li>
        </ul>
      </template>
      <ul v-if="untracked.length" class="space-y-2 text-sm">
        <li v-for="row in untracked" :key="row.id">
          <span class="break-words">{{ row.title }}</span>
          <span class="badge badge-ghost badge-sm ms-2">{{
            row.destination === 'conductor' ? 'Sent to Conductor' : 'Open'
          }}</span>
        </li>
      </ul>
      <template v-if="agents.queue.recentDone?.length">
        <h3 class="text-sm font-semibold">Marked done</h3>
        <ul class="space-y-2 text-sm">
          <li v-for="row in agents.queue.recentDone" :key="row.id">
            <span class="break-words">{{ row.title }}</span>
            <time
              v-if="row.run?.stoppedAt"
              class="block text-xs opacity-75"
              :datetime="row.run.stoppedAt"
              >Worker finished {{ updatedLabel(row.run.stoppedAt) }}</time
            >
            <time
              v-else-if="row.updatedAt && updatedLabel(row.updatedAt)"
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
import { computed } from 'vue'
import { useSerendipityAgentStore } from '@/stores/serendipityAgentStore'

defineEmits<{ assign: [] }>()

const agents = useSerendipityAgentStore()
const tracked = computed(() =>
  (agents.queue?.activeRuns ?? []).filter((row) => row.run),
)
const untracked = computed(() => {
  const ids = new Set(tracked.value.map((row) => row.id))
  return (agents.queue?.todos ?? [])
    .filter((row) => !ids.has(row.id))
    .slice(0, 5)
})
function runLabel(state?: string) {
  if (state === 'STARTED') return 'Worker started'
  if (state === 'DONE') return 'Worker finished earlier'
  if (state === 'FAILED') return 'Worker reported failure'
  return 'No finish reported'
}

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
