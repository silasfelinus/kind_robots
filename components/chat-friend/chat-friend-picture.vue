<template>
  <div class="max-w-[85%] pb-1" data-testid="chat-friend-picture">
    <button
      v-if="source"
      type="button"
      class="block cursor-zoom-in overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      aria-label="Open the picture full size"
      data-testid="chat-friend-picture-open"
      @click="enlarge"
    >
      <img :src="source" :alt="alt" class="max-h-72 w-auto max-w-full" />
    </button>
    <p
      v-else
      class="rounded-2xl bg-base-300/70 px-3 py-2 text-xs text-base-content/70"
    >
      {{ failed ? 'This picture cannot be shown now.' : 'Loading a picture…' }}
    </p>
    <dialog
      v-if="source"
      ref="viewer"
      class="m-0 size-full max-h-none max-w-none bg-black/90 p-0"
      aria-label="Picture, full size"
      data-testid="chat-friend-picture-viewer"
      @click="viewer?.close()"
    >
      <img :src="large ?? source" :alt="alt" class="size-full object-contain" />
      <button
        type="button"
        class="btn btn-circle absolute right-3 top-3"
        aria-label="Close the picture"
      >
        <icon name="kind-icon:x" class="size-5" />
      </button>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useChatFriendStore } from '@/stores/chatFriendStore'

const props = defineProps<{
  threadId: number
  messageId: number
  drawn?: string
}>()

const chat = useChatFriendStore()
const source = ref<string | null>(null)
const large = ref<string | null>(null)
const failed = ref(false)
const viewer = ref<HTMLDialogElement | null>(null)

const alt = computed(() =>
  props.drawn
    ? `A picture she drew: ${props.drawn}`
    : 'The screenshot sent with this message',
)

async function enlarge() {
  viewer.value?.showModal()
  if (props.drawn && !large.value)
    large.value = await chat.loadPicture(props.threadId, props.messageId, true)
}

onMounted(async () => {
  source.value = await chat.loadPicture(props.threadId, props.messageId)
  failed.value = !source.value
})
</script>
