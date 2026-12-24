<template>
  <div class="max-w-[85%] pb-1" data-testid="chat-friend-picture">
    <img
      v-if="source"
      :src="source"
      alt="The screenshot sent with this message"
      class="max-h-72 w-auto max-w-full rounded-2xl"
    />
    <p
      v-else
      class="rounded-2xl bg-base-300/70 px-3 py-2 text-xs text-base-content/70"
    >
      {{ failed ? 'This picture cannot be shown now.' : 'Loading a picture…' }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useChatFriendStore } from '@/stores/chatFriendStore'

const props = defineProps<{ threadId: number; messageId: number }>()

const chat = useChatFriendStore()
const source = ref<string | null>(null)
const failed = ref(false)

onMounted(async () => {
  source.value = await chat.loadPicture(props.threadId, props.messageId)
  failed.value = !source.value
})
</script>
