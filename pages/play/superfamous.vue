<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    :class="{ contrast: store.settings.highContrast }"
    :style="{ fontSize: textScale + 'rem', fontFamily: profileFont }"
    :data-reduced-motion="store.settings.reducedMotion"
    data-layout="console-fixed"
    data-testid="superfamous"
    aria-label="Superfamous"
  >
    <header-page-bar>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <Icon name="kind-icon:star" class="size-4 text-primary" />
        <span class="truncate">SUPERFAMOUS</span>
        <span v-if="current" class="badge badge-ghost badge-sm truncate">
          {{ current.title }}
        </span>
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
      <superfamous-title v-if="store.screen === 'title'" />
      <superfamous-deck v-else-if="store.screen === 'deck'" />
      <superfamous-settings v-else-if="store.screen === 'settings'" />
      <superfamous-versus v-else-if="store.screen === 'versus'" />
      <superfamous-plan v-else />
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, watch } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { useUserStore } from '~/stores/userStore'
import { SF_MENU, SF_TEXT_SCALE } from '~/utils/superfamous/frontEnd'

const store = useSuperfamousStore()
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
    if (store.screen === 'versus') artStore.load('board')
  },
)
watch(
  () => store.screen,
  (screen) => {
    if (screen === 'versus') artStore.load('board')
  },
)
onMounted(() => {
  store.load()
  artStore.load()
  if (store.screen === 'versus') artStore.load('board')
})
onUnmounted(() => artStore.clear())
</script>
