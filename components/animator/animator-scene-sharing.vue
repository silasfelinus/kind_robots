<template>
  <section
    v-if="saved.current"
    class="flex flex-col gap-2"
    aria-label="Who can open this scene"
  >
    <h3 class="text-sm font-semibold">Who can open it</h3>
    <div class="grid grid-cols-3 gap-1" role="group">
      <button
        v-for="option in OPTIONS"
        :key="option.id"
        type="button"
        class="btn btn-sm"
        :class="option.id === visibility ? 'btn-primary' : 'btn-outline'"
        :aria-pressed="option.id === visibility"
        :disabled="
          saved.busy ||
          option.id === visibility ||
          (option.id !== 'PRIVATE' && !shareable)
        "
        @click="pending = option.id"
      >
        {{ option.label }}
      </button>
    </div>

    <p v-if="saved.dirty" class="text-sm">Save your changes before sharing.</p>
    <p v-else-if="saved.current.blockers.length" role="status" class="text-sm">
      {{ blockedReason }}
    </p>
    <p v-if="saved.current.share && !saved.current.share.live" role="alert">
      Nobody else can open it right now, because something in the shared copy is
      no longer public.
    </p>
    <p
      v-else-if="saved.current.share && saved.current.share.outdated"
      class="text-sm"
    >
      Others still see the copy you shared earlier.
      <button
        type="button"
        class="btn btn-outline btn-xs"
        :disabled="saved.busy || !shareable"
        @click="pending = visibility"
      >
        Share this version
      </button>
    </p>

    <div
      v-if="pending"
      role="alertdialog"
      aria-label="Confirm who can open it"
      class="flex flex-col gap-2 rounded-xl border border-warning p-3"
    >
      <p class="text-sm">{{ QUESTIONS[pending] }}</p>
      <div class="flex gap-2">
        <button
          type="button"
          class="btn btn-warning btn-sm"
          @click="confirmPending"
        >
          Continue
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          @click="pending = null"
        >
          Cancel
        </button>
      </div>
    </div>

    <share-manager
      v-if="saved.current.share?.visibility === 'SHARED'"
      :key="saved.current.share.id"
      subject-type="ANIMATOR_SCENE"
      :subject-id="saved.current.share.id"
      view-only
    />
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  useAnimatorSavedSceneStore,
  type SceneVisibility,
} from '@/stores/animatorSavedSceneStore'

const OPTIONS: { id: SceneVisibility; label: string }[] = [
  { id: 'PRIVATE', label: 'Only me' },
  { id: 'SHARED', label: 'People I pick' },
  { id: 'PUBLIC', label: 'Everyone' },
]
const QUESTIONS: Record<SceneVisibility, string> = {
  PRIVATE: 'Make it private? Everyone you shared it with loses it.',
  SHARED: 'Share a copy of this version with the people you pick?',
  PUBLIC: 'Let anyone with its address open a copy of this version?',
}
const REASONS = {
  private: 'one of your models is private',
  mature: 'one of your models is mature',
  unavailable: 'one of its models is no longer available',
}

const saved = useAnimatorSavedSceneStore()
const pending = ref<SceneVisibility | null>(null)

const visibility = computed<SceneVisibility>(
  () => saved.current?.share?.visibility ?? 'PRIVATE',
)
const shareable = computed(
  () => !saved.dirty && saved.current?.blockers.length === 0,
)
const blockedReason = computed(() => {
  const reasons = saved.current?.blockers.map((block) => REASONS[block.reason])
  return `It can't be shared: ${[...new Set(reasons)].join(', and ')}.`
})

watch(
  () => saved.current,
  () => {
    pending.value = null
  },
)

function confirmPending() {
  const next = pending.value
  pending.value = null
  if (next) void saved.setVisibility(next)
}
</script>
