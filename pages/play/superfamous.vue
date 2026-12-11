<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    :class="{ contrast: store.settings.highContrast }"
    :style="{ fontSize: textScale + 'rem', fontFamily: profileFont }"
    :data-reduced-motion="store.settings.reducedMotion"
    :data-sf-skin="store.settings.skin"
    :data-sf-reading="store.settings.readingPace"
    data-layout="console-fixed"
    data-testid="superfamous"
    aria-label="Superfamous"
    @pointerdown.capture="sound.unlock()"
    @keydown.capture="sound.unlock()"
  >
    <header-page-bar>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <Icon name="kind-icon:star" class="size-4 text-primary" />
        <span class="truncate">SUPERFAMOUS</span>
        <span v-if="current" class="badge badge-ghost badge-sm truncate">
          {{ current.title }}
        </span>
        <button
          v-if="store.screen === 'title' && ready && !saveConflict"
          type="button"
          class="btn btn-ghost btn-xs ml-auto shrink-0"
          data-testid="superfamous-chat-toggle"
          :aria-expanded="chatOpen"
          @click="chatOpen = !chatOpen"
        >
          {{ chatOpen ? 'Title' : 'The Last Call' }}
        </button>
        <button
          v-if="store.screen === 'versus' || store.screen === 'legacy'"
          type="button"
          class="btn btn-ghost btn-xs"
          aria-label="Game settings"
          @click="store.open('settings')"
        >
          Settings
        </button>
        <button
          v-if="store.screen !== 'title'"
          type="button"
          class="btn btn-ghost btn-xs ml-auto"
          data-testid="superfamous-back"
          @click="store.open('title')"
        >
          Title
        </button>
      </div>
    </header-page-bar>
    <div class="min-h-0 flex-1">
      <div v-if="!ready" class="grid h-full place-items-center">
        Loading saved progress…
      </div>
      <kr-save-panel v-else-if="saveConflict" game="superfamous" />
      <section
        v-else-if="store.screen === 'title' && chatOpen"
        class="flex h-full min-h-0 flex-col overflow-hidden p-2 sm:p-3"
        aria-label="The Last Call group chat"
      >
        <kr-group-chat room="superfamous" />
      </section>
      <superfamous-title v-else-if="store.screen === 'title'" />
      <superfamous-deck v-else-if="store.screen === 'deck'" />
      <superfamous-settings v-else-if="store.screen === 'settings'" />
      <superfamous-versus
        v-else-if="store.screen === 'versus'"
        key="versus"
        :match-id="matchId"
      />
      <superfamous-versus
        v-else-if="store.screen === 'legacy'"
        key="legacy"
        legacy
      />
      <div
        v-else-if="store.screen === 'quests'"
        class="kr-scroll h-full min-h-0 overflow-y-auto p-3"
      >
        <kr-quest-board game="superfamous" />
      </div>
      <div
        v-else-if="store.screen === 'achievements'"
        class="kr-scroll h-full min-h-0 overflow-y-auto p-3"
      >
        <GameAchievementStrip game="superfamous" layout="icons" />
      </div>
      <superfamous-scrapbook v-else-if="store.screen === 'scrapbook'" />
      <superfamous-plan v-else />
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, provide, ref, watch } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { useGameSaveStore } from '~/stores/gameSaveStore'
import { useQuestStore } from '~/stores/questStore'
import { useUserStore } from '~/stores/userStore'
import { SF_MENU, SF_TEXT_SCALE } from '~/utils/superfamous/frontEnd'
import { SF_AUDIO_KEY, SuperfamousSound } from '~/utils/superfamous/sound'

const store = useSuperfamousStore()
const quests = useQuestStore()
const route = useRoute()
const matchId = computed(() =>
  typeof route.query.match === 'string' &&
  /^[a-z0-9-]{36}$/i.test(route.query.match)
    ? route.query.match
    : undefined,
)
watch(matchId, (id) => {
  if (id) store.open('versus')
})
const sound = new SuperfamousSound()
provide(SF_AUDIO_KEY, sound)
function syncAudio() {
  sound.configure(store.settings, document.visibilityState === 'hidden')
}
watch(
  () => [store.settings.music, store.settings.effects],
  () => {
    if (import.meta.client) syncAudio()
  },
)
const gameSaves = useGameSaveStore()
const classic = useSuperfamousMatchStore()
const ready = ref(false)
const chatOpen = ref(false)
const saveConflict = computed(
  () => gameSaves.statusFor('superfamous').phase === 'conflict',
)
let alive = true
const artStore = useSuperfamousArtStore()
const userStore = useUserStore()
const current = computed(() =>
  SF_MENU.find((entry) => entry.id === store.screen),
)
const textScale = computed(() => SF_TEXT_SCALE[store.settings.textSize])
const profileFont = 'Verdana, Geneva, Tahoma, sans-serif'
watch(
  () => userStore.token || userStore.user?.token || '',
  () => {
    artStore.load()
    if (store.screen === 'versus' || store.screen === 'legacy')
      artStore.load('board')
  },
)
watch(
  () => store.screen,
  (screen) => {
    if (screen !== 'title') chatOpen.value = false
    sound.setMood(
      screen === 'versus' || screen === 'legacy' ? 'table' : 'title',
    )
    if (screen === 'versus' || screen === 'legacy') artStore.load('board')
  },
)
onMounted(async () => {
  document.addEventListener('visibilitychange', syncAudio)
  syncAudio()
  await gameSaves.prepare('superfamous')
  if (!alive) return
  store.load(true)
  quests.load('superfamous')
  if (matchId.value) store.open('versus')
  syncAudio()
  sound.setMood(
    store.screen === 'versus' || store.screen === 'legacy' ? 'table' : 'title',
  )
  classic.load(true)
  ready.value = true
  gameSaves.watch('superfamous')
  artStore.load()
  if (store.screen === 'versus' || store.screen === 'legacy')
    artStore.load('board')
})
onUnmounted(() => {
  alive = false
  document.removeEventListener('visibilitychange', syncAudio)
  sound.dispose()
  gameSaves.unwatch('superfamous')
  artStore.clear()
  void gameSaves.autosave('superfamous')
})
useHead({ title: 'Superfamous' })
</script>
