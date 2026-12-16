<template>
  <button
    type="button"
    class="btn btn-sm btn-square"
    :class="buttonClass"
    :aria-pressed="wake.wanted"
    :aria-label="label"
    :title="label"
    data-testid="chat-friend-wake-button"
    @click="wake.toggle()"
  >
    <span
      v-if="wake.state === 'starting'"
      class="loading loading-spinner loading-xs"
    />
    <icon v-else name="kind-icon:microphone" class="size-4" />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useChatFriendWakeStore } from '@/stores/chatFriendWakeStore'

const wake = useChatFriendWakeStore()

const label = computed(() =>
  wake.wanted
    ? 'Stop listening for “hey Serendipity”'
    : 'Listen for “hey Serendipity”',
)

const buttonClass = computed(() => {
  if (wake.armedVia) return 'btn-secondary animate-pulse'
  if (wake.state === 'listening') return 'btn-primary'
  if (wake.wanted) return 'btn-outline btn-primary'
  return 'btn-ghost opacity-70'
})
</script>
