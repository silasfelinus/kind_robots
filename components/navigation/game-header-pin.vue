<template>
  <button
    type="button"
    :aria-pressed="pinned"
    data-testid="game-header-pin"
    @click="pins.setPinned(gameRoute, !pinned)"
  >
    DASHBOARD ICON · {{ pinned ? 'ON' : 'OFF' }}
  </button>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useGameHeaderPinsStore } from '@/stores/gameHeaderPins'

const props = withDefaults(
  defineProps<{ gameRoute: string; defaultPinned?: boolean }>(),
  { defaultPinned: false },
)
const pins = useGameHeaderPinsStore()
const pinned = computed(() =>
  pins.isPinned(props.gameRoute, props.defaultPinned),
)

onMounted(() => pins.hydrate())
</script>
