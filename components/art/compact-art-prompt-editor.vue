<template>
  <details class="mt-3 rounded-xl border border-base-300 bg-base-200/40 p-3">
    <summary class="cursor-pointer text-sm font-semibold">
      Reusable visual identity
      <span class="ml-2 text-xs font-normal text-base-content/60">
        {{ value ? 'Saved' : 'Not set' }}
      </span>
    </summary>
    <form class="mt-3 grid gap-2" @submit.prevent="save">
      <label class="grid gap-1 text-xs font-semibold">
        Compact visual prompt
        <textarea
          v-model="draft"
          class="textarea textarea-bordered w-full resize-y"
          rows="3"
          :disabled="saving"
          placeholder="Silver fox, violet scarf, weathered leather armor"
        />
      </label>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span
          class="text-xs text-base-content/60"
          :class="{ 'text-error': length > COMPACT_ART_PROMPT_MAX }"
        >
          {{ length }} / {{ COMPACT_ART_PROMPT_MAX }} characters
        </span>
        <div class="flex gap-2">
          <button
            type="button"
            class="btn btn-ghost btn-xs"
            :disabled="saving || !dirty"
            @click="reset"
          >
            Reset
          </button>
          <button
            type="submit"
            class="btn btn-primary btn-xs"
            :disabled="saving || !dirty || length > COMPACT_ART_PROMPT_MAX"
          >
            {{ saving ? 'Saving…' : 'Save identity' }}
          </button>
        </div>
      </div>
      <p class="text-xs text-base-content/60">
        Use identifying visual traits, not scene directions. Leave blank to
        clear. Your full artwork prompt stays intact.
      </p>
      <p v-if="message" role="status" class="text-xs" :class="messageClass">
        {{ message }}
      </p>
    </form>
  </details>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useCompactArtPromptStore } from '@/stores/compactArtPromptStore'
import {
  COMPACT_ART_PROMPT_MAX,
  type CompactArtEntityType,
} from '@/utils/compactArtPrompt'

const props = defineProps<{
  entityType: CompactArtEntityType
  entityId: number
  value: string | null
}>()
const emit = defineEmits<{ saved: [value: string | null] }>()
const store = useCompactArtPromptStore()
const draft = ref(props.value ?? '')
const saving = ref(false)
const message = ref('')
const failed = ref(false)
const length = computed(
  () => [...draft.value.replace(/\s+/g, ' ').trim()].length,
)
const dirty = computed(() => draft.value !== (props.value ?? ''))
const messageClass = computed(() =>
  failed.value ? 'text-error' : 'text-success',
)

watch(
  () => props.value,
  (next, previous) => {
    if (draft.value === (previous ?? '')) draft.value = next ?? ''
  },
)

function reset() {
  draft.value = props.value ?? ''
  message.value = ''
}

async function save() {
  if (saving.value || !dirty.value || length.value > COMPACT_ART_PROMPT_MAX) {
    return
  }
  saving.value = true
  message.value = ''
  failed.value = false
  try {
    const value = await store.save(
      props.entityType,
      props.entityId,
      draft.value,
    )
    draft.value = value ?? ''
    emit('saved', value)
    message.value = 'Visual identity saved.'
  } catch (error) {
    failed.value = true
    message.value =
      error instanceof Error ? error.message : 'Could not save visual identity.'
  } finally {
    saving.value = false
  }
}
</script>
