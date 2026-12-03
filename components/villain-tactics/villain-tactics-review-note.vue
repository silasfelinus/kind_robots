<template>
  <form
    class="flex min-w-0 flex-col gap-1.5"
    @submit.prevent="review.submit(subject, id, level)"
  >
    <label :for="fieldId" class="text-xs font-bold">{{ label }}</label>
    <textarea
      :id="fieldId"
      v-model="entry.note"
      class="textarea textarea-bordered textarea-sm w-full"
      rows="2"
      :maxlength="VT_REVIEW_NOTE_LIMIT"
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
import { useVillainTacticsReviewStore } from '~/stores/villainTacticsReviewStore'
import {
  VT_REVIEW_NOTE_LIMIT,
  type VtReviewLevel,
  type VtReviewSubject,
} from '~/utils/villainTactics/review'

const props = defineProps<{
  subject: VtReviewSubject
  id: string | null
  level: VtReviewLevel
  label: string
}>()
const review = useVillainTacticsReviewStore()
const fieldId = computed(
  () => `vt-review-${props.subject}-${props.id ?? 'general'}-${props.level}`,
)
const entry = computed(() => review.draft(props.subject, props.id, props.level))
</script>
