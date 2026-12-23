<template>
  <form class="mt-auto space-y-2" @submit.prevent="store.sendReview(target)">
    <textarea
      v-model="draft.note"
      class="textarea w-full text-sm"
      rows="2"
      :maxlength="BHOP_REVIEW_LIMIT"
      placeholder="What should change?"
      :aria-label="`Note about ${target}`"
    />
    <div class="flex items-center gap-2">
      <button
        type="submit"
        class="btn btn-secondary btn-sm"
        :disabled="draft.sending || !draft.note.trim()"
      >
        Send note
      </button>
      <span v-if="draft.error" class="text-xs text-error" role="alert">
        {{ draft.error }}
      </span>
      <span v-else-if="draft.receipt" class="text-xs" role="status">
        Sent as todo {{ draft.receipt }}
      </span>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBhopRingStore } from '~/stores/bhopRingStore'
import { BHOP_REVIEW_LIMIT } from '~/utils/bhopRing/review'

const props = defineProps<{ target: string }>()
const store = useBhopRingStore()
const draft = computed(() => store.review(props.target))
</script>
