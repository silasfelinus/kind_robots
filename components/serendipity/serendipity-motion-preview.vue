<template>
  <details class="kr-panel-tint-compact" @toggle="toggle">
    <summary class="cursor-pointer text-xs font-semibold">
      Motion candidates (admin)
    </summary>
    <div
      class="mt-2 flex flex-col gap-2"
      data-testid="serendipity-motion-preview"
    >
      <p class="text-xs opacity-70">
        Original animation pilots. Preview only; not approved for live playback.
      </p>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="candidate in candidates"
          :key="candidate.slot"
          type="button"
          class="btn btn-outline btn-sm"
          :aria-pressed="motion.selected === candidate.slot"
          :disabled="motion.loading"
          @click="motion.load(candidate.slot)"
        >
          {{ candidate.label }}
        </button>
      </div>
      <img
        v-if="motion.preview"
        :src="motion.preview"
        alt="Unreviewed companion animation candidate"
        class="max-h-80 w-full rounded-xl object-contain"
      />
      <p v-if="motion.loading || motion.message" class="text-xs" role="status">
        {{ motion.loading ? 'Loading original animation…' : motion.message }}
      </p>
      <button
        v-if="motion.selected"
        class="btn btn-ghost btn-sm self-start"
        type="button"
        @click="motion.clear()"
      >
        Stop preview
      </button>
    </div>
  </details>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityMotionPreviewStore } from '@/stores/serendipityMotionPreviewStore'
import {
  COMPANION_MOTION_PILOTS,
  type CompanionMotionPilot,
} from '@/utils/serendipityMotionPilot'

const user = useUserStore()
const motion = useSerendipityMotionPreviewStore()
const candidates = computed(() =>
  (Object.keys(COMPANION_MOTION_PILOTS) as CompanionMotionPilot[])
    .filter(
      (slot) =>
        user.isAdmin &&
        (!COMPANION_MOTION_PILOTS[slot].mature ||
          (user.showMature && !user.isMaturityRestricted)),
    )
    .map((slot) => ({ slot, label: COMPANION_MOTION_PILOTS[slot].label })),
)

function toggle(event: Event) {
  if (!(event.target as HTMLDetailsElement).open) motion.clear()
}

function hidden() {
  if (document.hidden) motion.clear()
}

onMounted(() => document.addEventListener('visibilitychange', hidden))
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', hidden)
  motion.clear()
})
</script>
