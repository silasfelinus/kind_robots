<template>
  <div class="kr-panel-flat flex flex-col gap-2 p-3">
    <label class="flex items-center justify-between gap-3">
      <span class="font-bold">Plays at startup</span>
      <input
        type="checkbox"
        class="toggle toggle-success toggle-sm"
        :checked="enabled"
        :disabled="store.saving || blocksInput"
        :aria-label="`Use ${label} at startup`"
        @change="toggle"
      />
    </label>
    <p class="kr-text-dim-xs leading-relaxed">
      {{
        blocksInput
          ? 'Captures input, so it never plays at startup.'
          : enabled
            ? 'In the startup screensaver pool for every visitor.'
            : 'Out of the startup pool. It still plays from Screen FX.'
      }}
    </p>
    <textarea
      v-model="comment"
      class="textarea textarea-bordered textarea-sm min-h-16 rounded-xl"
      maxlength="4000"
      placeholder="Comment on this screensaver"
      :aria-label="`Comment on ${label}`"
    />
    <div class="flex items-center justify-between gap-2">
      <NuxtLink
        to="/admin/startup-manager?view=screensavers"
        class="kr-text-dim-xs link"
      >
        Startup Manager
      </NuxtLink>
      <button
        v-if="commentChanged"
        type="button"
        class="btn btn-primary btn-xs rounded-xl"
        :disabled="store.saving"
        @click="saveComment"
      >
        Save comment
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useStartupManagerStore } from '@/stores/startupManagerStore'

const props = defineProps<{
  effectId: string
  label: string
  blocksInput?: boolean
}>()

const store = useStartupManagerStore()
const comment = ref('')

const enabled = computed(() => store.startupEnabled(props.effectId))
const savedComment = computed(
  () => store.screenFxSetting(props.effectId)?.comment ?? '',
)
const commentChanged = computed(
  () => comment.value.trim() !== savedComment.value,
)

watch(
  savedComment,
  (value) => {
    comment.value = value
  },
  { immediate: true },
)

watch(
  () => props.effectId,
  () => {
    comment.value = savedComment.value
  },
)

async function toggle(event: Event): Promise<void> {
  const target = event.target as HTMLInputElement
  const saved = await store.saveScreenFx(props.effectId, {
    startupEnabled: target.checked,
  })
  if (!saved) target.checked = !target.checked
}

async function saveComment(): Promise<void> {
  await store.saveScreenFx(props.effectId, { comment: comment.value })
}
</script>
