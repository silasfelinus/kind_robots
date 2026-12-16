<template>
  <main class="kr-surface h-full min-h-0 overflow-hidden">
    <div class="@container flex h-full min-h-0 flex-col gap-2 p-2 md:p-4">
      <header-page-bar compact>
        <div
          class="flex min-w-0 flex-1 items-center justify-end gap-2 px-1"
          data-testid="chat-friend-bar"
        >
          <span
            class="badge badge-sm"
            :class="chat.enabled ? 'badge-success' : 'badge-ghost'"
            data-testid="chat-friend-switch-state"
          >
            {{ chat.enabled ? 'Chat on' : 'Chat resting' }}
          </span>
          <label
            v-if="chat.canSwitch"
            class="label cursor-pointer gap-2 py-0 text-sm"
          >
            <span>Switch</span>
            <input
              type="checkbox"
              class="toggle toggle-success toggle-sm"
              :checked="chat.enabled"
              aria-label="Chat Friend on or off"
              data-testid="chat-friend-switch"
              @change="toggle"
            />
          </label>
          <chat-friend-wake-button v-if="chat.allowed && chat.enabled" />
          <button
            type="button"
            class="btn btn-ghost btn-sm btn-square"
            aria-label="Refresh"
            :disabled="chat.loading"
            @click="chat.initialize()"
          >
            <span
              v-if="chat.loading"
              class="loading loading-spinner loading-xs"
            />
            <icon v-else name="kind-icon:refresh" class="size-4" />
          </button>
        </div>
      </header-page-bar>

      <div v-if="!ready" class="grid flex-1 place-items-center">
        <span class="loading loading-spinner loading-lg text-primary" />
      </div>
      <div v-else-if="!chat.allowed" class="kr-scroll min-h-0 flex-1">
        <div class="rounded-2xl border border-error/50 p-8 text-center">
          <p class="text-lg font-black">
            Family or administrator access required
          </p>
        </div>
      </div>
      <template v-else>
        <p
          v-if="chat.error"
          class="rounded-2xl border border-error/50 px-4 py-2 text-sm text-error"
        >
          {{ chat.error }}
        </p>
        <chat-friend-wake-status />
        <div
          class="grid min-h-0 flex-1 grid-cols-1 gap-2 @3xl:grid-cols-[20rem_1fr]"
        >
          <chat-friend-threads
            class="min-h-0"
            :class="chat.active ? 'hidden @3xl:flex' : 'flex'"
          />
          <chat-friend-conversation
            class="min-h-0"
            :class="chat.active ? 'flex' : 'hidden @3xl:grid'"
          />
        </div>
      </template>
    </div>
  </main>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import { useChatFriendWakeStore } from '@/stores/chatFriendWakeStore'
import { useUserStore } from '@/stores/userStore'

useHead({ title: 'Chat Friend' })

const chat = useChatFriendStore()
const wake = useChatFriendWakeStore()
const userStore = useUserStore()
const ready = ref(false)

async function toggle(event: Event) {
  await chat.setEnabled((event.target as HTMLInputElement).checked)
}

onMounted(async () => {
  await userStore.initialize()
  ready.value = true
  if (chat.allowed) {
    await chat.initialize()
    await wake.init()
  }
})

onBeforeUnmount(() => {
  chat.closeThread()
})
</script>
