<template>
  <p
    class="mt-1 flex max-w-[85%] items-center gap-2 px-2 text-xs"
    :class="drawing.state === 'failed' ? 'text-error' : 'text-base-content/70'"
    role="status"
    data-testid="chat-friend-drawing"
  >
    <span
      v-if="drawing.state === 'drawing'"
      class="loading loading-spinner loading-xs shrink-0"
      aria-hidden="true"
    />
    <icon
      v-else
      :name="
        drawing.state === 'failed' ? 'kind-icon:warning' : 'kind-icon:clock'
      "
      class="size-4 shrink-0"
    />
    <span>{{ drawing.line }}</span>
  </p>
</template>

<script setup lang="ts">
import type { ChatDrawing } from '@/utils/chatDrawing'

defineProps<{ drawing: ChatDrawing }>()
</script>
