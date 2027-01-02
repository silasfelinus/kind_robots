<template>
  <div
    class="relative size-full overflow-hidden"
    role="img"
    :aria-label="portrait.character.name + ', ' + portrait.now.toLowerCase()"
    data-testid="living-portrait-player"
  >
    <img
      v-if="portrait.pictures['still:front']"
      :src="portrait.pictures['still:front']"
      alt=""
      class="absolute inset-0 size-full object-cover object-[center_27%]"
    />
    <video
      v-for="layer in 2"
      :key="layer"
      :ref="(element) => hold(layer - 1, element)"
      class="living-portrait-layer absolute inset-0 size-full object-cover object-[center_27%]"
      :class="front === layer - 1 ? 'living-portrait-front' : ''"
      muted
      playsinline
      preload="auto"
      disablepictureinpicture
      tabindex="-1"
      @ended="ended(layer - 1)"
      @error="failed(layer - 1)"
    />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useLivingPortraitStore } from '@/stores/livingPortraitStore'

const portrait = useLivingPortraitStore()
const layers: (HTMLVideoElement | null)[] = [null, null]
const clips: (string | null)[] = [null, null]
const front = ref<number | null>(null)
let idle = true
let waiting = false
let quiet = false

function hold(index: number, element: unknown) {
  layers[index] = element instanceof HTMLVideoElement ? element : null
}

function back() {
  return front.value === 0 ? 1 : 0
}

async function show() {
  const index = back()
  const video = layers[index]
  if (!video || !clips[index] || waiting) return
  waiting = true
  const source = video.src
  try {
    await video.play()
  } catch {
    idle = true
    return
  } finally {
    waiting = false
  }
  if (video.src !== source) {
    idle = true
    return void show()
  }
  idle = false
  front.value = index
  clips[1 - index] = null
  portrait.started()
}

function ended(index: number) {
  if (index !== front.value) return
  idle = true
  if (!quiet) void show()
}

function failed(index: number) {
  const clip = clips[index]
  if (!clip) return
  clips[index] = null
  if (index === front.value) idle = true
  portrait.markBroken(clip)
}

function load() {
  const cue = portrait.cue
  const index = back()
  const video = layers[index]
  if (!video || !cue) return
  clips[index] = cue.clip
  video.src = cue.url
  video.load()
  if (idle && !quiet) void show()
}

function settle() {
  quiet =
    document.hidden ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const video = front.value === null ? null : layers[front.value]
  if (quiet) video?.pause()
  else if (video && !video.ended) void video.play().catch(() => (idle = true))
  else if (idle) void show()
}

watch(() => portrait.cue, load, { flush: 'post' })
onMounted(() => {
  document.addEventListener('visibilitychange', settle)
  settle()
  portrait.restart()
})
onBeforeUnmount(() => document.removeEventListener('visibilitychange', settle))
</script>

<style scoped>
.living-portrait-layer {
  opacity: 0;
  transition: opacity 90ms linear 90ms;
}
.living-portrait-front {
  z-index: 1;
  opacity: 1;
  transition-delay: 0ms;
}
</style>
