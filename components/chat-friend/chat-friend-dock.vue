<template>
  <div class="static flex shrink-0 sm:relative" data-testid="chat-friend-dock">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-4 opacity-0 sm:-translate-y-4"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="translate-y-4 opacity-0 sm:-translate-y-4"
    >
      <section
        v-if="dock.visible && dock.open"
        class="chat-friend-drawer fixed inset-x-2 bottom-2 z-40 flex h-[78dvh] min-h-0 flex-col gap-2 rounded-2xl border border-base-content/10 bg-base-100 p-2 text-base-content shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:bottom-auto sm:mt-2 sm:h-[min(36rem,72dvh)] sm:w-[23rem]"
        role="dialog"
        aria-label="Messages"
        data-testid="chat-friend-drawer"
        @keydown.stop
        @keydown.esc="dock.close()"
        @keyup.stop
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
      class="btn btn-ghost kr-header-utility rounded-xl px-1"
      :class="
        dock.open || dock.onFullPage
          ? 'border-primary bg-primary/15 text-primary'
          : ''
      "
      :title="buttonLabel"
      :aria-label="buttonLabel"
      :aria-expanded="dock.onFullPage ? undefined : dock.open"
      aria-haspopup="dialog"
      data-testid="header-serendipity"
      @pointerdown="pressStart"
      @pointerup="pressEnd"
      @pointerleave="pressCancel"
      @pointercancel="pressCancel"
      @contextmenu.prevent
      @click="onClick"
      @keydown.esc="dock.close()"
    >
      <span class="grid h-full min-w-5 grid-cols-1 place-items-center">
        <Icon
          name="kind-icon:serendipity"
          class="kr-icon-5 col-start-1 row-start-1 xl:size-6"
        />
        <span
          v-if="dock.badge"
          class="kr-badge-secondary-xs pointer-events-none z-10 col-start-1 row-start-1 -translate-y-1 self-start justify-self-end whitespace-nowrap tabular-nums"
          aria-hidden="true"
          data-testid="header-serendipity-unread"
        >
          {{ dock.badge }}
        </span>
        <span
          v-if="wake.listening"
          class="pointer-events-none z-10 col-start-1 row-start-1 mb-1 grid size-4 translate-x-1 place-items-center self-end justify-self-end rounded-full"
          :class="
            wake.armedVia
              ? 'animate-pulse bg-secondary text-secondary-content'
              : 'bg-primary text-primary-content'
          "
          data-testid="chat-friend-wake-dot"
        >
          <Icon name="kind-icon:microphone" class="size-3" />
        </span>
      </span>
    </button>
    <p
      v-if="wake.action && !dock.open"
      class="pointer-events-none absolute right-0 top-full z-40 mt-1 max-w-[min(16rem,90vw)] truncate rounded-full border border-base-content/15 bg-base-100 px-3 py-1 text-sm font-bold text-base-content shadow-xl"
      role="status"
      data-testid="chat-friend-wake-action"
    >
      {{ wake.action }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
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

const buttonLabel = computed(() => {
  const base = dock.open ? 'Close messages' : 'Serendipity and messages'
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
  if (dock.onFullPage) return
  if (dock.open) dock.close()
  dock.stop()
})
</script>

<style>
/*
 * dvh does not shrink for an iPad or iPhone keyboard, so the drawer is sized to
 * the room above it. On a phone or in landscape, typing a text hides the tools.
 */
:root[data-kr-keyboard] .chat-friend-drawer {
  position: fixed;
  top: calc(var(--kr-layout-top, 0px) + 0.5rem);
  bottom: auto;
  height: calc(var(--kr-visible-height) - 1rem);
  margin-top: 0;
}

@media (min-width: 640px) {
  :root[data-kr-keyboard='tall'] .chat-friend-drawer {
    position: absolute;
    top: 100%;
    height: min(36rem, calc(var(--kr-visible-height) - 6rem));
    margin-top: 0.5rem;
  }

  :root[data-kr-keyboard='short'] .chat-friend-drawer {
    right: 1rem;
    width: min(36rem, calc(100vw - 2rem));
  }
}

:root[data-kr-keyboard='short']
  .chat-friend-drawer
  [data-testid='chat-friend-conversation'] {
  overflow-y: auto;
}

:root[data-kr-keyboard='short']
  .chat-friend-drawer:has([data-testid='chat-friend-composer'] textarea:focus)
  :is(
    [data-testid='chat-friend-wake-status'],
    [data-testid='chat-friend-scene'],
    [data-testid='chat-friend-call-blocked'],
    [data-chat-tools]
  ) {
  display: none;
}

@media (max-width: 639.98px) {
  :root[data-kr-keyboard]
    .chat-friend-drawer:has([data-testid='chat-friend-composer'] textarea:focus)
    :is(
      [data-testid='chat-friend-wake-status'],
      [data-testid='chat-friend-scene'],
      [data-testid='chat-friend-call-blocked'],
      [data-chat-tools]
    ) {
    display: none;
  }
}
</style>
