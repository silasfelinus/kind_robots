<template>
  <form
    class="flex min-w-0 flex-col gap-1.5"
    @submit.prevent="store.submitReview(kind, signature, role)"
  >
    <label :for="fieldId" class="text-xs font-bold">{{ label }}</label>
    <textarea
      :id="fieldId"
      v-model="entry.note"
      class="textarea textarea-bordered textarea-sm w-full"
      rows="3"
      :maxlength="SF_REVIEW_NOTE_LIMIT"
      :disabled="entry.submitting"
      placeholder="What should the agents change?"
    />
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="submit"
        class="btn btn-primary btn-xs"
        :disabled="entry.submitting || !entry.note.trim()"
      >
        {{ entry.submitting ? 'Sending…' : 'Send to Conductor' }}
      </button>
      <span v-if="entry.receipt" class="text-xs text-success" role="status">
        Queued · Todo #{{ entry.receipt }}
      </span>
    </div>
    <p v-if="entry.error" class="text-xs text-error" role="alert">
      {{ entry.error }}
    </p>
  </form>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import {
  SF_REVIEW_NOTE_LIMIT,
  type SfReviewKind,
} from '~/utils/superfamous/review'

const props = defineProps<{
  kind: SfReviewKind
  signature: string | null
  role: string | null
  label: string
  initial?: string
}>()
const store = useSuperfamousStore()
const fieldId = computed(
  () =>
    `sf-review-${props.kind}-${props.signature ?? 'general'}-${props.role ?? 'general'}`,
)
const entry = computed(() =>
  store.draft(props.kind, props.signature, props.role, props.initial ?? ''),
)
</script>
