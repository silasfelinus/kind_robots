<template>
  <nav
    class="kr-scroll flex shrink-0 items-end gap-2 overflow-x-auto px-3 pb-4"
    aria-label="Chat partners"
    data-testid="chat-friend-partner-rail"
  >
    <button
      type="button"
      class="flex w-16 shrink-0 flex-col items-center gap-1 rounded-2xl bg-base-100/90 p-1"
      :class="!chat.active && !adding ? 'ring-2 ring-primary' : ''"
      :aria-pressed="!chat.active && !adding"
      data-testid="chat-friend-rail-companion"
      @click="emit('companion')"
    >
      <span class="block size-12">
        <chat-friend-avatar
          :src="companionPortrait"
          :name="companionName"
          size="lg"
        />
      </span>
      <span class="w-full truncate text-center text-[0.65rem] font-bold">
        {{ companionName.split(' ')[0] }}
      </span>
    </button>
    <button
      v-for="row in rows"
      :key="row.id"
      type="button"
      class="relative flex w-16 shrink-0 flex-col items-center gap-1 rounded-2xl bg-base-100/90 p-1"
      :class="chat.active?.thread.id === row.id ? 'ring-2 ring-primary' : ''"
      :aria-pressed="chat.active?.thread.id === row.id"
      :data-testid="`chat-friend-rail-thread-${row.id}`"
      @click="emit('open', row.id)"
    >
      <span class="block size-12">
        <chat-friend-avatar
          :src="row.partner.imagePath"
          :name="row.partner.name"
          size="lg"
        />
      </span>
      <span class="flex w-full items-center justify-center gap-0.5">
        <icon
          v-if="row.isFavorite"
          name="kind-icon:star"
          class="size-3 shrink-0 text-warning"
        />
        <span class="truncate text-[0.65rem] font-bold">{{
          row.partner.name
        }}</span>
      </span>
      <span
        v-if="row.unreadCount"
        class="badge badge-secondary badge-xs absolute -top-1 -right-1"
        >{{ row.unreadCount }}</span
      >
      <span
        v-else-if="row.activity === 'typing'"
        class="badge badge-ghost badge-xs absolute -top-1 -right-1"
        >…</span
      >
    </button>
    <button
      type="button"
      class="flex w-16 shrink-0 flex-col items-center gap-1 rounded-2xl bg-base-100/90 p-1"
      :class="adding ? 'ring-2 ring-primary' : ''"
      :aria-pressed="adding"
      data-testid="chat-friend-rail-add"
      @click="emit('add')"
    >
      <span
        class="grid size-12 place-items-center rounded-2xl border border-dashed border-base-content/30"
      >
        <icon name="kind-icon:add" class="size-5" />
      </span>
      <span class="text-[0.65rem] font-bold">Add</span>
    </button>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import {
  partnerFitsMode,
  type ChatCompanionMode,
} from '@/utils/chatFriendPartners'

const props = defineProps<{
  mode: ChatCompanionMode
  companionName: string
  companionPortrait: string | null
  adding: boolean
}>()

const emit = defineEmits<{
  companion: []
  open: [id: number]
  add: []
}>()

const chat = useChatFriendStore()

const rows = computed(() =>
  chat.sortedThreads.filter((row) => partnerFitsMode(row.partner, props.mode)),
)
</script>
