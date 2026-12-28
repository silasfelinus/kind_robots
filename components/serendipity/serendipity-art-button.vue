<template>
  <div class="grid max-w-56 justify-items-start gap-1">
    <button
      type="button"
      class="flex min-h-11 max-w-full items-center gap-2 rounded-lg border bg-base-100 px-3 py-1 text-left"
      :class="stopped ? 'border-warning' : 'border-base-300'"
      :disabled="art.busy || !art.status"
      :title="title"
      data-testid="serendipity-art-button"
      @click="art.toggle()"
    >
      <Icon
        :name="stopped ? 'kind-icon:play' : 'kind-icon:pause'"
        class="size-4 shrink-0"
        aria-hidden="true"
      />
      <span class="grid min-w-0">
        <span class="text-sm font-bold">
          {{ stopped ? 'Resume art' : 'Pause art' }}
        </span>
        <span
          class="truncate text-xs"
          role="status"
          data-testid="serendipity-art-state"
          >{{ line }}</span
        >
      </span>
    </button>
    <p
      v-if="art.error"
      class="rounded-lg bg-base-100 px-2 py-1 text-xs text-error"
      role="alert"
    >
      {{ art.error }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSerendipityArtStatusStore } from '@/stores/serendipityArtStatusStore'

const art = useSerendipityArtStatusStore()

const stopped = computed(() => !!art.status?.paused || !!art.status?.held)

const title = computed(() => {
  if (art.status?.paused)
    return 'The art queue is paused, which stops chat too. Resume both.'
  return art.status?.held
    ? 'Let art go on now'
    : 'Finish the current picture, then keep the graphics card for chat for up to an hour'
})

function clock(value: string) {
  return new Date(value).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}

const line = computed(() => {
  if (art.busy) return 'Updating…'
  const queue = art.status
  if (!queue) return art.unavailable ? 'Status unavailable' : 'Checking…'
  if (queue.paused) return 'Paused, chat too'
  if (queue.held && queue.running) return 'Finishing a picture'
  if (queue.held)
    return queue.heldUntil ? `Paused until ${clock(queue.heldUntil)}` : 'Paused'
  if (queue.running) return `Drawing · ${queue.pending} waiting`
  if (queue.delayUntil) return `Chat first until ${clock(queue.delayUntil)}`
  return queue.pending ? `${queue.pending} waiting` : 'Nothing to draw'
})
</script>
