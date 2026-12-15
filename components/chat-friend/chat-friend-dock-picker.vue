<template>
  <div
    class="flex min-h-0 flex-1 flex-col gap-2"
    data-testid="chat-friend-drawer-picker"
  >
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
        <div class="grid grid-cols-4 gap-2 pb-3">
          <button
            v-for="card in chat.presets"
            :key="card.key"
            type="button"
            class="flex flex-col items-center gap-1 rounded-2xl p-1 hover:bg-base-200"
            @click="dock.openPartner(card)"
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
        v-if="chat.loadingPartners && !chat.characters.length"
        class="p-3 text-center"
      >
        <span class="loading loading-spinner loading-sm" />
      </p>
      <p
        v-else-if="!chat.characters.length"
        class="p-3 text-sm text-base-content/60"
      >
        No Characters match.
      </p>
      <div class="grid grid-cols-4 gap-2">
        <button
          v-for="card in chat.characters"
          :key="card.key"
          type="button"
          class="flex flex-col items-center gap-1 rounded-2xl p-1 hover:bg-base-200"
          @click="dock.openPartner(card)"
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
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { useChatFriendDockStore } from '@/stores/chatFriendDockStore'
import { useChatFriendStore } from '@/stores/chatFriendStore'

const dock = useChatFriendDockStore()
const chat = useChatFriendStore()
const search = ref(chat.partnerSearch)
let searchTimer: ReturnType<typeof setTimeout> | null = null

function onSearch() {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    void chat.fetchPartners(search.value)
  }, 300)
}

onBeforeUnmount(() => {
  if (searchTimer) clearTimeout(searchTimer)
})
</script>
