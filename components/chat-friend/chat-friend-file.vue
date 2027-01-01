<template>
  <div class="max-w-[85%] pb-1" data-testid="chat-friend-file">
    <div
      class="flex items-center gap-2 rounded-2xl bg-base-300/70 py-1 pl-3 pr-1"
    >
      <icon name="kind-icon:document" class="size-6 shrink-0" />
      <div class="min-w-0">
        <p class="truncate text-sm font-semibold" :title="file.name">
          {{ file.hidden ? 'A file' : file.name }}
        </p>
        <p class="text-xs text-base-content/90">{{ line }}</p>
      </div>
      <button
        v-if="!file.hidden"
        type="button"
        class="btn btn-ghost min-h-11 min-w-11 shrink-0"
        :aria-label="'Download ' + file.name"
        title="Download"
        :disabled="saving"
        data-testid="chat-friend-file-download"
        @click="download"
      >
        <icon name="kind-icon:download" class="size-5" />
      </button>
    </div>
    <p v-if="problem" role="alert" class="kr-says-error px-2 pt-1 text-xs">
      {{ problem }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import { chatFileSize, type ChatFileCard } from '@/utils/chatFile'

const props = defineProps<{
  file: ChatFileCard
  threadId: number
  messageId: number
}>()

const chat = useChatFriendStore()
const saving = ref(false)
const problem = ref('')

const line = computed(() => {
  if (props.file.hidden) return 'Hidden while mature content is off'
  if (saving.value) return 'Downloading…'
  return `${chatFileSize(props.file.sizeBytes)}, saved but not read`
})

async function download() {
  saving.value = true
  problem.value = await chat.downloadFile(props.threadId, props.messageId)
  saving.value = false
}
</script>
