<template>
  <Teleport :to="fullscreenTarget || 'body'">
    <a
      v-if="show"
      :href="HOLODECK_GAME_RETURN"
      class="holodeck-game-return btn btn-sm btn-neutral shadow-lg"
      :class="{ 'holodeck-game-return-fullscreen': fullscreenTarget }"
      @click="goBack"
    >
      <span aria-hidden="true">←</span>
      Back to Holodeck
    </a>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { useRoute } from 'vue-router'
import {
  canReturnToHolodeckHistory,
  HOLODECK_GAME_RETURN,
  showHolodeckGameReturn,
} from '@/utils/holodeckGameReturn'

const route = useRoute()
const show = computed(() =>
  showHolodeckGameReturn(route.path, route.query.from),
)
const fullscreenTarget = shallowRef<Element | null>(null)
const syncFullscreen = () => {
  fullscreenTarget.value = document.fullscreenElement
}

function goBack(event: MouseEvent) {
  if (
    event.button === 0 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey &&
    canReturnToHolodeckHistory(
      document.referrer,
      history.state?.back,
      history.length,
    )
  ) {
    event.preventDefault()
    history.back()
  }
}

onMounted(() => {
  document.addEventListener('fullscreenchange', syncFullscreen)
  syncFullscreen()
})
onBeforeUnmount(() =>
  document.removeEventListener('fullscreenchange', syncFullscreen),
)
</script>

<style scoped>
.holodeck-game-return {
  position: fixed;
  z-index: 70;
  top: calc(env(safe-area-inset-top, 0px) + 3.75rem);
  right: calc(env(safe-area-inset-right, 0px) + 0.75rem);
}
.holodeck-game-return-fullscreen {
  top: calc(env(safe-area-inset-top, 0px) + 0.75rem);
}
</style>
