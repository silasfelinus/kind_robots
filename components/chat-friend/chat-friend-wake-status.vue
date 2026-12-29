<template>
  <div
    v-if="line || wake.canInstall"
    class="flex items-center gap-2 rounded-2xl px-3 py-1 text-xs"
    :class="tone"
    role="status"
    aria-live="polite"
    data-testid="chat-friend-wake-status"
  >
    <span class="min-w-0 flex-1 truncate">{{ line }}</span>
    <button
      v-if="wake.canInstall"
      type="button"
      class="btn btn-xs btn-primary"
      :disabled="wake.installing"
      @click="wake.installSpeech()"
    >
      <span v-if="wake.installing" class="loading loading-spinner loading-xs" />
      Install speech
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useChatFriendWakeStore } from '@/stores/chatFriendWakeStore'

const wake = useChatFriendWakeStore()

const line = computed(() => {
  if (wake.problem) return wake.problem
  if (wake.action) return wake.action
  if (wake.hearing && wake.armedVia) return '“' + wake.hearing + '”'
  return wake.hint
})

const tone = computed(() => {
  if (wake.problem) return 'border border-error/50 text-base-content'
  if (wake.action || wake.armedVia) return 'bg-secondary/15 text-base-content'
  return 'bg-base-200 text-base-content/90'
})
</script>
