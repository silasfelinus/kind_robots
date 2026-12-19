<template>
  <button
    v-if="wake.wanted"
    type="button"
    class="btn btn-sm btn-square"
    :class="wake.conversationMode ? 'btn-secondary' : 'btn-ghost opacity-70'"
    :aria-pressed="wake.conversationMode"
    :aria-label="label"
    :title="label"
    data-testid="chat-friend-conversation-mode"
    @click="wake.toggleConversationMode()"
  >
    <icon name="kind-icon:chat" class="size-4" />
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useChatFriendWakeStore } from '@/stores/chatFriendWakeStore'

const wake = useChatFriendWakeStore()

const label = computed(() =>
  wake.conversationMode
    ? 'Conversation mode on: keep talking after “hey Serendipity”'
    : 'Conversation mode off: each phrase sends one text',
)
</script>
