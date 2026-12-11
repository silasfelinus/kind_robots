<template>
  <button
    v-if="mounted && availableRoute"
    type="button"
    class="min-h-11"
    :aria-pressed="pinned"
    data-testid="game-header-pin"
    @click="pins.setPinned(availableRoute, !pinned)"
  >
    DASHBOARD ICON · {{ pinned ? 'ON' : 'OFF' }}
  </button>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useChannelContentStore } from '@/stores/channelContentStore'
import {
  isGameShortcutTab,
  useGameHeaderPinsStore,
} from '@/stores/gameHeaderPins'
import { useSlimeCityPvpStore } from '@/stores/slimeCityPvp'

const props = defineProps<{ gameRoute?: string; defaultPinned?: boolean }>()
const route = useRoute()
const channels = useChannelContentStore()
const pins = useGameHeaderPinsStore()
const pvp = useSlimeCityPvpStore()
const mounted = ref(false)
const availableRoute = computed(() => {
  const path = props.gameRoute ?? route.path
  const tab = channels.visibleChannels
    .flatMap((channel) => channel.tabs)
    .find((tab) => tab.route === path && isGameShortcutTab(tab))
  return tab?.route ?? ''
})
const pinned = computed(() =>
  pins.isPinned(
    availableRoute.value,
    props.defaultPinned ??
      (availableRoute.value === '/play/slime-city' && pvp.pendingTurns > 0),
  ),
)

onMounted(() => {
  pins.hydrate()
  mounted.value = true
})
</script>
