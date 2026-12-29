<template>
  <div class="min-w-0">
    <div class="flex items-center gap-1">
      <button
        type="button"
        class="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-2 text-left hover:bg-base-200"
        :data-testid="`chat-friend-drawer-thread-${row.id}`"
        @click="dock.openSummary(row)"
      >
        <chat-friend-avatar
          :src="row.partner.imagePath"
          :name="row.partner.name"
          :companion="row.partner.companion"
          size="sm"
        />
        <span class="min-w-0 flex-1">
          <span class="flex items-center gap-1">
            <icon
              v-if="row.isFavorite"
              name="kind-icon:star"
              class="size-3 text-warning"
            />
            <span class="truncate font-bold">{{
              row.title || row.partner.name
            }}</span>
          </span>
          <span
            v-if="row.title || row.project"
            class="block truncate text-xs text-base-content/60"
          >
            {{ row.title ? row.partner.name : '' }}
            {{ row.title && row.project ? ' · ' : '' }}
            {{ row.project?.title }}
          </span>
          <span
            class="block truncate text-xs"
            :class="
              row.activity === 'typing'
                ? 'text-primary'
                : 'text-base-content/60'
            "
          >
            {{ preview }}
          </span>
        </span>
        <span v-if="row.unreadCount" class="badge badge-secondary badge-sm">
          {{ row.unreadCount }}
        </span>
      </button>
      <button
        type="button"
        class="grid size-9 shrink-0 place-items-center rounded-full text-base-content/50 hover:bg-error/15 hover:text-error"
        :aria-label="'Delete the chat ' + label"
        title="Delete chat"
        :aria-expanded="deleting"
        :data-testid="`chat-friend-drawer-delete-${row.id}`"
        @click="deleting = !deleting"
      >
        <icon name="kind-icon:trash" class="size-4" />
      </button>
    </div>
    <chat-friend-delete-thread
      v-if="deleting"
      class="my-1"
      :thread-id="row.id"
      :label="label"
      :partner-name="row.partner.name"
      @close="deleting = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useChatFriendDockStore } from '@/stores/chatFriendDockStore'
import type { ChatFriendThreadSummary } from '@/stores/chatFriendStore'
import {
  CHAT_DRIFT_KIND,
  visitLine,
  visitorName,
} from '@/utils/chatFriendEncounter'

const props = defineProps<{ row: ChatFriendThreadSummary }>()
const dock = useChatFriendDockStore()
const deleting = ref(false)
const label = computed(() => props.row.title || props.row.partner.name)

const preview = computed(() => {
  if (props.row.activity === 'typing')
    return `${props.row.partner.name} is typing…`
  const last = props.row.lastMessage
  if (!last) return props.row.partner.label || 'Say hi'
  if (last.sender === 'SYSTEM' && last.kind === CHAT_DRIFT_KIND)
    return visitLine(visitorName(last.content))
  return (last.sender === 'USER' ? 'You: ' : '') + last.content
})
</script>
