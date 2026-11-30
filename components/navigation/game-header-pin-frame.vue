<template>
  <span hidden />
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useChannelContentStore } from '@/stores/channelContentStore'
import {
  isGameShortcutTab,
  useGameHeaderPinsStore,
} from '@/stores/gameHeaderPins'

const props = defineProps<{
  frame: HTMLIFrameElement | null
  gameRoute: string
}>()
const channels = useChannelContentStore()
const pins = useGameHeaderPinsStore()
const available = computed(() =>
  channels.visibleChannels.some((channel) =>
    channel.tabs.some(
      (tab) => tab.route === props.gameRoute && isGameShortcutTab(tab),
    ),
  ),
)
const pinned = computed(() => pins.isPinned(props.gameRoute))

function send(): void {
  props.frame?.contentWindow?.postMessage(
    {
      type: 'kr:game-pin-state',
      available: available.value,
      pinned: pinned.value,
    },
    window.location.origin,
  )
}

function receive(event: MessageEvent): void {
  if (
    event.origin !== window.location.origin ||
    !props.frame?.contentWindow ||
    event.source !== props.frame.contentWindow
  ) {
    return
  }
  if (event.data?.type === 'kr:game-pin-request') {
    send()
  } else if (
    event.data?.type === 'kr:game-pin-set' &&
    available.value &&
    typeof event.data.pinned === 'boolean'
  ) {
    pins.setPinned(props.gameRoute, event.data.pinned)
    send()
  }
}

onMounted(() => {
  pins.hydrate()
  window.addEventListener('message', receive)
  send()
})
onBeforeUnmount(() => window.removeEventListener('message', receive))
watch([available, pinned], send)
</script>
