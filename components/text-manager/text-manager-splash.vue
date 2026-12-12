<!-- /components/text-manager/text-manager-splash.vue -->
<template>
  <section
    class="tm-splash @container relative shrink-0 overflow-hidden rounded-2xl border border-base-300 bg-base-300"
    :class="compact ? 'tm-splash-compact' : ''"
    data-testid="text-manager-splash"
  >
    <img
      v-if="!artMissing"
      :src="TEXT_MANAGER_SPLASH"
      alt="A kind robot scribe sending glowing paper slips toward a shared GPU forge"
      class="absolute inset-0 h-full w-full object-cover object-[center_38%]"
      decoding="async"
      @error="artMissing = true"
    />
    <div v-else class="tm-splash-fallback absolute inset-0" aria-hidden="true">
      <Icon name="kind-icon:robot" class="tm-splash-fallback-icon" />
    </div>
    <div class="tm-splash-shade absolute inset-0" aria-hidden="true" />
    <div
      class="relative flex h-full flex-col justify-end gap-2 p-3 @lg:p-5 text-white"
    >
      <div v-if="!compact">
        <p
          class="text-[10px] font-bold uppercase tracking-[.2em] text-white/75"
        >
          Local text generation
        </p>
        <h1 class="text-2xl font-black leading-tight @lg:text-4xl">
          Text Manager
        </h1>
        <p class="hidden max-w-xl text-sm text-white/85 @lg:block">
          Queue private prompts on the home GPU, pick a checkpoint, and watch
          results land, with art and text sharing one scheduler.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <span class="tm-chip" data-testid="text-manager-worker-chip">
          <span class="h-2 w-2 rounded-full" :class="workerDot" />
          {{ workerLabel }}
        </span>
        <span class="tm-chip">
          <Icon name="kind-icon:clock" class="kr-icon-3" />
          {{ counts.PENDING }} waiting
        </span>
        <span class="tm-chip">
          <Icon name="kind-icon:bolt" class="kr-icon-3" />
          {{ counts.CLAIMED }} running
        </span>
        <span class="tm-chip">
          <Icon name="kind-icon:check" class="kr-icon-3" />
          {{ counts.DONE }} done
        </span>
        <span v-if="counts.FAILED" class="tm-chip tm-chip-warn">
          {{ counts.FAILED }} failed
        </span>
        <span v-if="lanePaused" class="tm-chip tm-chip-warn">
          Text lane paused
        </span>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useTextJobStore } from '@/stores/textJobStore'
import { TEXT_MANAGER_SPLASH } from '~/utils/textManager'

defineProps<{ compact?: boolean }>()

const textJobStore = useTextJobStore()
const artMissing = ref(false)

const counts = computed(() => ({
  PENDING: textJobStore.status?.counts?.PENDING ?? 0,
  CLAIMED: textJobStore.status?.counts?.CLAIMED ?? 0,
  DONE: textJobStore.status?.counts?.DONE ?? 0,
  FAILED: textJobStore.status?.counts?.FAILED ?? 0,
}))
const lanePaused = computed(() => !!textJobStore.status?.lane?.paused)
const worker = computed(() => textJobStore.liveWorkers[0] ?? null)
const workerLabel = computed(() => {
  if (!worker.value) return 'No text worker online'
  const gpu = worker.value.gpu
  if (gpu?.state === 'text') return `GPU writing · ${gpu.batchModel ?? ''}`
  if (gpu?.state === 'quarantined') return 'GPU quarantined'
  if (gpu?.state === 'hold') return 'GPU on hold'
  return 'GPU painting · text ready'
})
const workerDot = computed(() => {
  const state = worker.value?.gpu?.state
  if (!worker.value) return 'bg-white/40'
  if (state === 'quarantined') return 'bg-error'
  if (state === 'hold') return 'bg-warning'
  if (state === 'text') return 'bg-info'
  return 'bg-success'
})
</script>

<style scoped>
.tm-splash {
  height: clamp(7rem, 22dvh, 13rem);
  min-height: 7.5rem;
}
.tm-splash-compact {
  height: 3.25rem;
  min-height: 3.25rem;
}
.tm-splash-shade {
  background:
    linear-gradient(
      0deg,
      rgb(15 12 40 / 0.88) 0%,
      rgb(15 12 40 / 0.35) 55%,
      transparent 80%
    ),
    linear-gradient(90deg, rgb(15 12 40 / 0.35) 0%, transparent 45%);
}
.tm-splash-fallback {
  display: grid;
  place-items: center;
  background:
    radial-gradient(
      circle at 75% 40%,
      color-mix(in oklab, var(--color-accent) 55%, transparent),
      transparent 55%
    ),
    radial-gradient(
      circle at 20% 80%,
      color-mix(in oklab, var(--color-secondary) 50%, transparent),
      transparent 60%
    ),
    color-mix(in oklab, var(--color-primary) 60%, transparent);
}
.tm-splash-fallback-icon {
  width: 5rem;
  height: 5rem;
  opacity: 0.35;
  margin-left: 40%;
}
.tm-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  height: 1.6rem;
  padding-inline: 0.6rem;
  border-radius: 9999px;
  background: rgb(0 0 0 / 0.42);
  backdrop-filter: blur(4px);
  font-size: 11px;
  font-weight: 600;
}
.tm-chip-warn {
  background: color-mix(in oklab, var(--color-warning) 85%, transparent);
  color: var(--color-warning-content);
}
</style>
