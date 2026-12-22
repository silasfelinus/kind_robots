<template>
  <div class="kr-scroll min-h-0 flex-1" data-testid="chat-friend-drawer-list">
    <nuxt-link
      v-if="user.isAdmin"
      :to="CHAT_DOCK_FULL_PAGE"
      class="btn btn-primary btn-sm mb-2 w-full"
      @click="dock.close()"
    >
      <icon name="kind-icon:expand" class="size-4" />
      Serendipity command center
    </nuxt-link>
    <button
      v-if="!dock.sections.host && dock.hostPreset"
      type="button"
      class="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-base-200"
      data-testid="chat-friend-drawer-host"
      @click="dock.openPartner(dock.hostPreset)"
    >
      <chat-friend-avatar
        :src="dock.hostPreset.imagePath"
        :name="dock.hostPreset.name"
        size="sm"
      />
      <span class="min-w-0 flex-1">
        <span class="block truncate font-bold">
          {{ dock.hostPreset.name }}
        </span>
        <span class="block truncate text-xs text-base-content/60">
          {{ dock.hostPreset.label || 'Your host' }}
        </span>
      </span>
    </button>

    <ul class="flex flex-col gap-1">
      <li v-if="dock.sections.host">
        <chat-friend-dock-row :row="dock.sections.host" />
      </li>
    </ul>

    <template v-if="dock.sections.favorites.length">
      <h3
        class="px-2 pt-2 pb-1 text-xs font-bold uppercase tracking-[.16em] text-base-content/60"
      >
        Favorites
      </h3>
      <ul class="flex flex-col gap-1">
        <li
          v-for="(row, index) in dock.sections.favorites"
          :key="row.id"
          class="flex items-center gap-1"
        >
          <chat-friend-dock-row :row="row" class="min-w-0 flex-1" />
          <span v-if="dock.sections.favorites.length > 1" class="flex flex-col">
            <button
              type="button"
              class="btn btn-ghost btn-xs btn-square"
              :disabled="index === 0"
              :aria-label="`Move ${row.partner.name} up`"
              @click="dock.reorderFavorite(row.id, -1)"
            >
              <icon name="kind-icon:chevron-up" class="size-3" />
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-xs btn-square"
              :disabled="index === dock.sections.favorites.length - 1"
              :aria-label="`Move ${row.partner.name} down`"
              @click="dock.reorderFavorite(row.id, 1)"
            >
              <icon name="kind-icon:chevron-down" class="size-3" />
            </button>
          </span>
        </li>
      </ul>
    </template>

    <template v-if="dock.sections.recent.length">
      <h3
        class="px-2 pt-2 pb-1 text-xs font-bold uppercase tracking-[.16em] text-base-content/60"
      >
        Recent
      </h3>
      <ul class="flex flex-col gap-1">
        <li v-for="row in dock.sections.recent" :key="row.id">
          <chat-friend-dock-row :row="row" />
        </li>
      </ul>
    </template>

    <template v-if="older.length">
      <button
        type="button"
        class="btn btn-ghost btn-sm mt-2 w-full"
        :aria-expanded="showOlder"
        @click="showOlder = !showOlder"
      >
        {{ showOlder ? 'Hide older conversations' : 'All conversations' }}
      </button>
      <ul v-if="showOlder" class="flex flex-col gap-1">
        <li v-for="row in older" :key="row.id">
          <chat-friend-dock-row :row="row" />
        </li>
      </ul>
    </template>
    <p v-if="chat.threadListError" role="alert" class="p-2 text-sm text-error">
      {{ chat.threadListError }}
    </p>
    <div
      v-if="!chat.threads.length && !chat.threadListLoading"
      class="flex flex-col items-center gap-2 p-6 text-center text-sm text-base-content/60"
    >
      <p>No chats yet.</p>
      <button
        type="button"
        class="btn btn-primary btn-sm"
        @click="dock.showPicker()"
      >
        <icon name="kind-icon:add" class="size-4" />
        Start a chat
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { CHAT_DOCK_FULL_PAGE, olderDockThreads } from '@/utils/chatFriendDock'
import { useChatFriendDockStore } from '@/stores/chatFriendDockStore'
import { useChatFriendStore } from '@/stores/chatFriendStore'

const dock = useChatFriendDockStore()
const chat = useChatFriendStore()
const user = useUserStore()
const showOlder = ref(false)
const older = computed(() => olderDockThreads(chat.threads))
</script>
