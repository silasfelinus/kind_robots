<template>
  <div
    ref="root"
    class="flex flex-col gap-2 rounded-2xl border border-error/50 bg-base-100 p-3 text-sm"
    role="alertdialog"
    :aria-label="'Delete ' + label"
    data-testid="chat-friend-delete-thread"
    @keydown.esc.stop="emit('close')"
  >
    <p class="font-bold break-words">Delete “{{ label }}”?</p>
    <p class="text-xs text-base-content/90">
      Every text and screenshot in this chat goes, and so does what
      {{ partnerName }} learned from it. Pictures drawn for you stay in your own
      art. You can’t undo this.
    </p>
    <p v-if="failure" role="alert" class="kr-says-error text-xs">
      {{ failure }}
    </p>
    <div class="flex flex-wrap justify-end gap-2">
      <button
        ref="keep"
        type="button"
        class="btn btn-ghost btn-sm min-h-11"
        :disabled="chat.deleting"
        @click="emit('close')"
      >
        Keep it
      </button>
      <button
        type="button"
        class="btn btn-error btn-sm min-h-11"
        :disabled="chat.deleting"
        data-testid="chat-friend-delete-thread-confirm"
        @click="remove"
      >
        {{ chat.deleting ? 'Deleting…' : 'Delete chat' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useChatFriendStore } from '@/stores/chatFriendStore'

const props = defineProps<{
  threadId: number
  label: string
  partnerName: string
}>()
const emit = defineEmits<{ close: [] }>()

const chat = useChatFriendStore()
const root = ref<HTMLElement | null>(null)
const keep = ref<HTMLButtonElement | null>(null)
const failure = ref('')

onMounted(() => {
  root.value?.scrollIntoView({ block: 'nearest' })
  keep.value?.focus()
})

async function remove() {
  failure.value = ''
  try {
    if (await chat.deleteThread(props.threadId)) emit('close')
    else failure.value = chat.error || 'Could not delete this chat. Try again.'
  } catch {
    failure.value = 'Could not delete this chat. Try again.'
  }
}
</script>
