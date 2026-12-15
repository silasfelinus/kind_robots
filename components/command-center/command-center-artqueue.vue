<template>
  <div class="flex min-h-0 flex-1 flex-col gap-2" data-testid="cc-artqueue">
    <p v-if="!summary && store.artQueueLoading" role="status" class="text-sm">
      Loading the ArtQueue…
    </p>
    <p
      v-else-if="!summary && store.artQueueError"
      role="alert"
      class="text-sm text-error"
    >
      {{ store.artQueueError }}
    </p>
    <template v-else-if="summary">
      <div class="grid shrink-0 grid-cols-4 gap-1.5">
        <div
          v-for="tile in tiles"
          :key="tile.label"
          class="rounded-xl border border-base-content/10 bg-base-200 px-2 py-1.5"
          :class="tile.tone"
        >
          <div class="text-[0.65rem] font-bold tracking-wide uppercase">
            {{ tile.label }}
          </div>
          <div class="text-lg leading-tight font-black tabular-nums">
            {{ tile.value }}
          </div>
        </div>
      </div>
      <div class="flex shrink-0 flex-wrap gap-1.5 text-xs">
        <span v-if="summary.paused" class="badge badge-sm badge-warning">
          Queue paused
        </span>
        <span class="badge badge-sm badge-ghost">
          {{ summary.window.done }} done · {{ summary.window.failed }} failed in
          {{ summary.windowHours }}h
        </span>
        <span class="badge badge-sm badge-ghost">
          Median render
          {{ formatDuration(summary.window.medianRenderSeconds) }}
        </span>
        <span class="badge badge-sm badge-ghost">
          Median wait {{ formatDuration(summary.window.medianWaitSeconds) }}
        </span>
        <span
          v-if="summary.oldestPendingSeconds !== null"
          class="badge badge-sm badge-ghost"
        >
          Oldest pending {{ formatDuration(summary.oldestPendingSeconds) }}
        </span>
      </div>
      <div class="kr-scroll min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
        <section aria-label="Active renders">
          <h3 class="mb-1 text-xs font-bold tracking-wide uppercase opacity-70">
            Active renders
          </h3>
          <p v-if="!summary.active.length" class="text-sm opacity-70">
            Nothing is rendering right now.
          </p>
          <ul v-else class="space-y-1">
            <li
              v-for="job in activeJobs"
              :key="job.id"
              class="flex items-center gap-2 rounded-lg bg-base-200 px-2 py-1 text-sm"
            >
              <span class="font-mono text-xs">#{{ job.id }}</span>
              <span class="truncate">{{ job.projectSlug || job.engine }}</span>
              <span class="flex-1" />
              <span
                class="tabular-nums"
                :class="job.stale ? 'font-bold text-warning' : ''"
              >
                {{ formatDuration(job.elapsedSeconds) }}
              </span>
              <span v-if="job.stale" class="badge badge-xs badge-warning">
                stale claim
              </span>
            </li>
          </ul>
        </section>
        <section v-if="detailed" aria-label="Recent failures">
          <h3 class="mb-1 text-xs font-bold tracking-wide uppercase opacity-70">
            Recent failures
          </h3>
          <p v-if="!summary.recentFailures.length" class="text-sm opacity-70">
            No failed jobs.
          </p>
          <ul v-else class="space-y-1">
            <li
              v-for="job in summary.recentFailures"
              :key="job.id"
              class="rounded-lg bg-base-200 px-2 py-1 text-sm"
            >
              <div class="flex items-center gap-2">
                <span class="font-mono text-xs">#{{ job.id }}</span>
                <span class="truncate">{{
                  job.projectSlug || job.engine
                }}</span>
                <span class="flex-1" />
                <span class="text-xs opacity-70">
                  {{ job.attempts }} attempts
                </span>
              </div>
              <p v-if="job.error" class="line-clamp-2 text-xs opacity-80">
                {{ job.error }}
              </p>
            </li>
          </ul>
        </section>
      </div>
      <div class="flex shrink-0 justify-end">
        <nuxt-link to="/artjob" class="btn btn-outline btn-xs">
          Open full queue
        </nuxt-link>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useCommandCenterStore } from '@/stores/commandCenterStore'

const props = defineProps<{ detailed: boolean }>()
const store = useCommandCenterStore()
const summary = computed(() => store.artQueue)

const activeJobs = computed(() =>
  props.detailed
    ? (summary.value?.active ?? [])
    : (summary.value?.active ?? []).slice(0, 3),
)

const tiles = computed(() => {
  const counts = summary.value?.counts
  if (!counts) return []
  return [
    { label: 'Pending', value: counts.PENDING, tone: '' },
    { label: 'Running', value: counts.RUNNING, tone: 'text-primary' },
    {
      label: 'Failed',
      value: counts.FAILED,
      tone: counts.FAILED ? 'text-error' : '',
    },
    { label: 'Done', value: counts.DONE, tone: '' },
  ]
})

function formatDuration(value: number | null): string {
  if (value === null) return '—'
  if (value < 60) return `${Math.round(value)}s`
  if (value < 3600)
    return `${Math.floor(value / 60)}m ${Math.round(value % 60)}s`
  const hours = Math.floor(value / 3600)
  if (hours < 48) return `${hours}h ${Math.floor((value % 3600) / 60)}m`
  return `${Math.floor(hours / 24)}d`
}
</script>
