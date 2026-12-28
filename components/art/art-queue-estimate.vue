<!-- /components/art/art-queue-estimate.vue -->
<template>
  <dl
    v-if="compact && lines.length"
    class="w-fit max-w-full rounded-lg bg-base-100/90 px-2 py-0.5 text-xs leading-4"
    data-testid="art-queue-estimate-compact"
  >
    <div
      v-for="(line, index) in lines"
      :key="line.label"
      class="flex min-w-0 gap-1.5"
      :class="
        index ? '[@media(max-height:650px)_and_(max-width:767px)]:hidden' : ''
      "
    >
      <dt class="shrink-0 font-bold">{{ line.label }}</dt>
      <dd class="truncate">{{ line.text }}</dd>
    </div>
  </dl>

  <details
    v-else-if="!compact"
    class="dropdown max-w-full basis-full lg:basis-auto"
    data-testid="art-queue-estimate"
  >
    <summary
      class="flex min-h-9 w-fit max-w-full cursor-pointer list-none flex-wrap items-center gap-x-3 rounded-2xl border border-base-300 px-2.5 py-1 text-xs [&::-webkit-details-marker]:hidden"
      title="How this is worked out"
    >
      <span v-if="!lines.length">{{ emptyText }}</span>
      <span v-for="line in lines" :key="line.label">
        <strong>{{ line.label }}</strong> {{ line.text }}
      </span>
      <span class="text-base-content/60" aria-hidden="true">▾</span>
    </summary>
    <div
      class="dropdown-content z-50 mt-1 grid w-[min(26rem,calc(100vw-2rem))] gap-1.5 rounded-2xl border border-base-300 bg-base-100 p-3 text-xs shadow-xl"
    >
      <p v-for="note in notes" :key="note">{{ note }}</p>
    </div>
  </details>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { useArtQueueEstimateStore } from '@/stores/artQueueEstimateStore'
import {
  artTimeLabel,
  artTimeLeftLabel,
  type ArtQueueStop,
  type ArtTimeLeft,
} from '@/utils/artQueueEstimate'

defineProps<{ compact?: boolean }>()

const store = useArtQueueEstimateStore()

onMounted(() => store.watchQueue())
onBeforeUnmount(() => store.unwatchQueue())

const STOPPED: Record<ArtQueueStop, string> = {
  'queue-paused': 'The queue is paused',
  call: 'A voice call has art paused',
  'chat-hold': 'Art is paused for chat',
  'art-delay': 'Art is waiting for chat',
  offline: 'The drawing computer has not asked for work in ten minutes',
}

const emptyText = computed(() => {
  if (store.unavailable) return 'Time left unavailable'
  return store.estimate ? 'Nothing left to draw' : 'Working out the time left…'
})

function text(left: ArtTimeLeft) {
  const estimate = store.estimate!
  if (left.seconds === null && estimate.reading) return 'reading past jobs…'
  return artTimeLeftLabel(left, estimate.stopped, store.readAt)
}

const lines = computed(() => {
  const estimate = store.estimate
  if (!estimate?.all.jobs) return []
  return [
    ...(estimate.batch
      ? [{ label: 'Latest batch', text: text(estimate.batch) }]
      : []),
    { label: 'Everything', text: text(estimate.all) },
  ]
})

function jobs(count: number) {
  return `${count} ${count === 1 ? 'job' : 'jobs'}`
}

const notes = computed(() => {
  const estimate = store.estimate
  if (!estimate) return [emptyText.value]
  const { all, batch, check, notDrawable, stopped } = estimate
  return [
    ...(batch
      ? [
          `Latest batch: ${jobs(batch.jobs)}${batch.name ? ` for ${batch.name}` : ''}, the ones queued last. ${batch.ahead ? `${jobs(batch.ahead)} will be drawn before it is done.` : 'Nothing else is drawn before it is done.'}`,
        ]
      : []),
    `Everything: ${jobs(all.jobs)} drawing or waiting.`,
    'Each job counts as long as finished jobs with the same model and size took. New jobs with a higher priority push these times back.',
    ...(stopped
      ? [
          `${STOPPED[stopped]}, so this shows drawing time only. A finish time comes back when art goes on.`,
        ]
      : ['Chats and pauses along the way make it later.']),
    ...(all.unknown
      ? [
          `${jobs(all.unknown)} not counted: too few finished jobs of that kind to go by.`,
        ]
      : []),
    ...(notDrawable
      ? [`${jobs(notDrawable)} left out: they can't be drawn right now.`]
      : []),
    check
      ? `Tried on the last ${check.jobs} finished jobs: guessed ${artTimeLabel(check.guessed)}, took ${artTimeLabel(check.took)}.`
      : 'Not enough finished jobs yet to check these times against.',
  ]
})
</script>
