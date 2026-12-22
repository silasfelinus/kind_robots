<template>
  <div
    v-if="dock.visible"
    class="pointer-events-none fixed z-25 flex flex-col items-end"
    :style="anchor"
    data-testid="chat-friend-dock"
    @keydown.esc="dock.close()"
  >
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-4 opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="translate-y-4 opacity-0"
    >
      <section
        v-if="dock.open"
        class="pointer-events-auto fixed inset-x-2 bottom-2 flex h-[78dvh] min-h-0 flex-col gap-2 rounded-2xl border border-base-content/10 bg-base-100 p-2 shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:bottom-full sm:mb-2 sm:h-[min(36rem,72dvh)] sm:w-[23rem]"
        role="dialog"
        aria-label="Messages"
        data-testid="chat-friend-drawer"
      >
        <header class="flex items-center gap-1 px-1">
          <button
            v-if="dock.view === 'new'"
            type="button"
            class="btn btn-ghost btn-sm btn-square"
            aria-label="Back to messages"
            @click="dock.back()"
          >
            <icon name="kind-icon:back" class="size-4" />
          </button>
          <p class="min-w-0 flex-1 truncate font-black">
            {{ dock.view === 'new' ? 'New chat' : 'Messages' }}
          </p>
          <span
            v-if="dock.badge && dock.view === 'home'"
            class="badge badge-secondary badge-sm"
          >
            {{ dock.badge }} new
          </span>
          <chat-friend-wake-button />
          <chat-friend-conversation-toggle />
          <button
            v-if="dock.view === 'home'"
            type="button"
            class="btn btn-ghost btn-sm btn-square"
            aria-label="New chat"
            data-testid="chat-friend-drawer-new"
            @click="dock.showPicker()"
          >
            <icon name="kind-icon:add" class="size-4" />
          </button>
          <nuxt-link
            v-if="userStore.isAdmin"
            :to="fullPageLink"
            class="btn btn-ghost btn-sm btn-square"
            aria-label="Open in Serendipity"
            title="Open in Serendipity"
            data-testid="chat-friend-drawer-full-page"
            @click="dock.close()"
          >
            <icon name="kind-icon:expand" class="size-4" />
          </nuxt-link>
          <button
            type="button"
            class="btn btn-ghost btn-sm btn-square"
            aria-label="Close messages"
            data-testid="chat-friend-drawer-close"
            @click="dock.close()"
          >
            <icon name="kind-icon:close" class="size-4" />
          </button>
        </header>
        <chat-friend-wake-status />
        <p
          v-if="chat.error"
          class="rounded-2xl border border-error/50 px-3 py-1 text-xs text-error"
        >
          {{ chat.error }}
        </p>
        <div class="@container flex min-h-0 flex-1 flex-col">
          <chat-friend-conversation
            v-if="dock.view === 'thread'"
            class="min-h-0 flex-1"
            :mode="chat.active?.partner.isMature ? 'mature' : 'standard'"
          />
          <chat-friend-dock-picker v-else-if="dock.view === 'new'" />
          <chat-friend-dock-list v-else />
        </div>
      </section>
    </Transition>

    <button
      type="button"
      class="pointer-events-auto relative flex max-w-[13rem] items-center gap-2 rounded-full border border-base-content/15 bg-base-100/95 p-1 pr-3 shadow-xl backdrop-blur transition hover:bg-base-200 sm:max-w-[16rem]"
      :class="dock.open ? 'max-sm:hidden' : ''"
      :aria-label="buttonLabel"
      :aria-expanded="dock.open"
      data-testid="chat-friend-button"
      @pointerdown="pressStart"
      @pointerup="pressEnd"
      @pointerleave="pressCancel"
      @pointercancel="pressCancel"
      @contextmenu.prevent
      @click="onClick"
    >
      <span class="size-10 shrink-0 overflow-hidden rounded-full">
        <chat-friend-avatar
          v-if="dock.buttonPartner"
          :src="dock.buttonPartner.imagePath"
          :name="dock.buttonPartner.name"
          size="sm"
        />
        <span
          v-else
          class="grid size-10 place-items-center rounded-full bg-primary text-primary-content"
        >
          <icon name="kind-icon:chat" class="size-5" />
        </span>
      </span>
      <span class="min-w-0 truncate text-left text-sm font-bold">
        {{ wake.action || dock.caption }}
      </span>
      <span
        v-if="wake.listening"
        class="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full"
        :class="
          wake.armedVia
            ? 'animate-pulse bg-secondary text-secondary-content'
            : 'bg-primary text-primary-content'
        "
        data-testid="chat-friend-wake-dot"
      >
        <icon name="kind-icon:microphone" class="size-3" />
      </span>
      <span
        v-if="dock.badge"
        class="badge badge-secondary badge-sm absolute -top-1 -left-1"
        data-testid="chat-friend-badge"
      >
        {{ dock.badge }}
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import type { CSSProperties } from 'vue'
import { useRoute } from 'vue-router'
import { useChatFriendDockStore } from '@/stores/chatFriendDockStore'
import { useChatFriendStore } from '@/stores/chatFriendStore'
import { useChatFriendWakeStore } from '@/stores/chatFriendWakeStore'
import { useUserStore } from '@/stores/userStore'
import {
  CHAT_DOCK_FULL_PAGE,
  CHAT_DOCK_LONG_PRESS_MS,
} from '@/utils/chatFriendDock'

const userStore = useUserStore()
const dock = useChatFriendDockStore()
const chat = useChatFriendStore()
const wake = useChatFriendWakeStore()
const route = useRoute()

const fullPageLink = computed(() => ({
  path: CHAT_DOCK_FULL_PAGE,
  query: chat.active ? { chat: String(chat.active.thread.id) } : {},
}))

const anchor: CSSProperties = {
  right: 'calc(var(--sheet-w, 0px) + 0.75rem)',
  bottom: 'calc(var(--footer-h, 0px) + 0.75rem)',
}

const buttonLabel = computed(() => {
  const base = dock.open ? 'Close messages' : 'Open messages'
  const unread = dock.badge ? `${base}, ${dock.badge} unread` : base
  return wake.listening ? unread + ', listening for hey Serendipity' : unread
})

let pressTimer: ReturnType<typeof setTimeout> | null = null
let longPressed = false

function pressStart() {
  longPressed = false
  pressCancel()
  pressTimer = setTimeout(() => {
    longPressed = true
    pressTimer = null
    void dock.cycleFavorite()
  }, CHAT_DOCK_LONG_PRESS_MS)
}

function pressCancel() {
  if (pressTimer) clearTimeout(pressTimer)
  pressTimer = null
}

function pressEnd() {
  pressCancel()
}

function onClick() {
  if (longPressed) {
    longPressed = false
    return
  }
  void dock.toggle()
}

watch(
  () => route.path,
  (path) => dock.setPath(path),
  { immediate: true },
)

function onVisibility() {
  if (document.visibilityState === 'visible') void dock.checkUnread()
}

onMounted(() => {
  document.addEventListener('visibilitychange', onVisibility)
  void dock.start().then(() => wake.init())
})

onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', onVisibility)
  pressCancel()
  dock.stop()
})
</script>
