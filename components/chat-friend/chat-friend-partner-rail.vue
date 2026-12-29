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
      v-for="deal in deals"
      :key="deal.kind"
      type="button"
      class="flex w-16 shrink-0 flex-col items-center gap-1 rounded-2xl bg-base-100/90 p-1"
      :disabled="!chat.enabled || !!chat.dealing"
      :title="deal.title"
      :data-testid="`chat-friend-rail-${deal.kind}`"
      @click="emit('encounter', deal.kind)"
    >
      <span
        class="grid size-12 place-items-center rounded-2xl border border-accent/40 bg-accent/10"
      >
        <span
          v-if="chat.dealing === deal.kind"
          class="loading loading-spinner loading-sm"
        />
        <icon v-else :name="deal.icon" class="size-6 text-accent" />
      </span>
      <span class="text-[0.65rem] font-bold">{{ deal.label }}</span>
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
          :companion="row.partner.companion"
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
import type { EncounterKind } from '@/utils/chatFriendEncounter'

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
  encounter: [kind: EncounterKind]
}>()

const chat = useChatFriendStore()

const deals = [
  {
    kind: 'chance',
    label: 'Chance',
    icon: 'kind-icon:dice',
    title: 'Meet someone new in a random scene',
  },
  {
    kind: 'crossover',
    label: 'Crossover',
    icon: 'kind-icon:people',
    title: 'Two strangers meet in a scene, with you as the third voice',
  },
] as const

const rows = computed(() =>
  chat.sortedThreads.filter((row) => partnerFitsMode(row.partner, props.mode)),
)
</script>
