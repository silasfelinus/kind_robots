<template>
  <section
    class="flex h-full min-h-0 flex-col gap-2 rounded-2xl border border-base-content/10 bg-base-200/50 p-2"
    aria-label="Chats"
  >
    <div class="join w-full" role="tablist" aria-label="Chat lists">
      <button
        type="button"
        role="tab"
        class="btn join-item btn-sm flex-1"
        :class="pane === 'chats' ? 'btn-primary' : 'btn-ghost'"
        :aria-selected="pane === 'chats'"
        data-testid="chat-friend-pane-chats"
        @click="pane = 'chats'"
      >
        <icon name="kind-icon:chat" class="size-4" />
        Chats
        <span v-if="chat.unreadTotal" class="badge badge-secondary badge-sm">
          {{ chat.unreadTotal }}
        </span>
      </button>
      <button
        type="button"
        role="tab"
        class="btn join-item btn-sm flex-1"
        :class="pane === 'new' ? 'btn-primary' : 'btn-ghost'"
        :aria-selected="pane === 'new'"
        data-testid="chat-friend-pane-new"
        @click="pane = 'new'"
      >
        <icon name="kind-icon:add" class="size-4" />
        New chat
      </button>
    </div>

    <div v-if="pane === 'chats'" class="kr-scroll min-h-0 flex-1">
      <p
        v-if="!chat.sortedThreads.length"
        class="p-4 text-center text-sm text-base-content/60"
      >
        No chats yet. Pick someone under New chat.
      </p>
      <ul v-else class="flex flex-col gap-1">
        <li v-for="row in chat.sortedThreads" :key="row.id">
          <button
            type="button"
            class="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-base-300"
            :class="chat.active?.thread.id === row.id ? 'bg-base-300' : ''"
            :data-testid="`chat-friend-thread-${row.id}`"
            @click="chat.openThread(row.id)"
          >
            <chat-friend-avatar
              :src="row.partner.imagePath"
              :name="row.partner.name"
              size="sm"
            />
            <span class="min-w-0 flex-1">
              <span class="flex items-center gap-1">
                <icon
                  v-if="row.isFavorite"
                  name="kind-icon:star"
                  class="size-3 text-warning"
                />
                <span class="truncate font-bold">{{ row.partner.name }}</span>
              </span>
              <span class="block truncate text-xs text-base-content/60">
                {{ preview(row) }}
              </span>
            </span>
            <span
              v-if="row.unreadCount"
              class="badge badge-secondary badge-sm"
              >{{ row.unreadCount }}</span
            >
          </button>
        </li>
      </ul>
    </div>

    <div v-else class="flex min-h-0 flex-1 flex-col gap-2">
      <label class="input input-sm input-bordered flex items-center gap-2">
        <icon name="kind-icon:search" class="size-4 opacity-60" />
        <input
          v-model="search"
          type="search"
          class="grow"
          placeholder="Find a Character"
          aria-label="Find a Character"
          @input="onSearch"
        />
      </label>
      <div class="kr-scroll min-h-0 flex-1">
        <template v-if="!search.trim() && chat.presets.length">
          <h3
            class="px-1 pb-1 text-xs font-bold uppercase tracking-[.16em] text-base-content/60"
          >
            Presets
          </h3>
          <div class="grid grid-cols-3 gap-2 pb-3">
            <button
              v-for="card in chat.presets"
              :key="card.key"
              type="button"
              class="flex flex-col items-center gap-1 rounded-2xl p-1 hover:bg-base-300"
              :data-testid="`chat-friend-partner-${card.key}`"
              @click="pick(card)"
            >
              <chat-friend-avatar
                :src="card.imagePath"
                :name="card.name"
                size="lg"
              />
              <span class="w-full truncate text-center text-xs font-bold">
                {{ card.name }}
              </span>
            </button>
          </div>
        </template>
        <h3
          class="px-1 pb-1 text-xs font-bold uppercase tracking-[.16em] text-base-content/60"
        >
          Characters
        </h3>
        <p
          v-if="!chat.characters.length && !chat.loadingPartners"
          class="p-3 text-sm text-base-content/60"
        >
          No Characters match.
        </p>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="card in chat.characters"
            :key="card.key"
            type="button"
            class="flex flex-col items-center gap-1 rounded-2xl p-1 hover:bg-base-300"
            :data-testid="`chat-friend-partner-${card.key}`"
            @click="pick(card)"
          >
            <chat-friend-avatar
              :src="card.imagePath"
              :name="card.name"
              size="lg"
            />
            <span class="w-full truncate text-center text-xs font-bold">
              {{ card.name }}
            </span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import type { ChatFriendThreadSummary } from '@/stores/chatFriendStore'
import type { ChatPartnerCard } from '@/utils/chatFriend'

const chat = useChatFriendStore()
const pane = ref<'chats' | 'new'>(chat.sortedThreads.length ? 'chats' : 'new')
const search = ref('')
let searchTimer: ReturnType<typeof setTimeout> | null = null

function onSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    void chat.fetchPartners(search.value)
  }, 300)
}

async function pick(card: ChatPartnerCard) {
  await chat.openPartner(card)
  pane.value = 'chats'
}

function preview(row: ChatFriendThreadSummary) {
  if (row.activity === 'typing') return 'typing…'
  const last = row.lastMessage
  if (!last) return row.partner.label || 'Say hi'
  return (last.sender === 'USER' ? 'You: ' : '') + last.content
}
</script>
