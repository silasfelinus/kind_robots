<template>
  <form
    class="flex min-w-0 flex-col gap-2"
    @submit.prevent="review.submit(cardId, level)"
  >
    <label :for="fieldId" class="text-sm font-bold">{{ label }}</label>
    <textarea
      :id="fieldId"
      v-model="entry.note"
      class="textarea textarea-bordered w-full"
      rows="3"
      :maxlength="SLIME_REVIEW_NOTE_LIMIT"
      :disabled="entry.submitting"
      placeholder="What should the agents change?"
    />
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="submit"
        class="btn btn-primary btn-sm"
        :disabled="entry.submitting || !entry.note.trim()"
      >
        {{ entry.submitting ? 'Sending…' : 'Send to Conductor' }}
      </button>
      <span v-if="entry.receipt" class="text-sm text-success" role="status">
        Queued · Todo #{{ entry.receipt }}
      </span>
    </div>
    <p v-if="entry.error" class="text-sm text-error" role="alert">
      {{ entry.error }}
    </p>
  </form>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSlimeCityAdminReviewStore } from '~/stores/slimeCityAdminReview'
import {
  SLIME_REVIEW_NOTE_LIMIT,
  type ReviewLevel,
} from '~/utils/slimeCity/adminReview'

const props = defineProps<{
  cardId: string | null
  level: ReviewLevel
  label: string
}>()
const review = useSlimeCityAdminReviewStore()
const fieldId = computed(
  () => 'slime-review-' + (props.cardId ?? 'general') + '-' + props.level,
)
const entry = computed(() => review.draft(props.cardId, props.level))
</script>
