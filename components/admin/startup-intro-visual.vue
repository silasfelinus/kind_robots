<template>
  <img
    ref="imageElement"
    :key="visualSrc"
    :src="visualSrc"
    alt="Kind Robots"
    class="loading-logo"
    :class="{ 'loading-logo--ready': visualReady }"
    width="720"
    height="720"
    loading="eager"
    fetchpriority="high"
    decoding="async"
    @load="handleVisualLoad"
    @error="useLogoFallback"
  />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  STARTUP_STILL_SRC,
  getStartupAnimationSrc,
  startupStillForPath,
} from '~/utils/startupAnimations'
import { readStartupBootDeck } from '~/utils/startupManager'

type IntroVisualKind = 'logo' | 'animation'

const emit = defineEmits<{
  settled: [kind: IntroVisualKind]
}>()

const prefersReducedMotion =
  import.meta.client &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
const ANIMATION_SRC = prefersReducedMotion
  ? startupStillForPath(useRoute().path)
  : getStartupAnimationSrc()
const LOGO_SRC = STARTUP_STILL_SRC
const bootDeck = import.meta.client ? readStartupBootDeck() : null
const RETURN_SRC = prefersReducedMotion ? null : (bootDeck?.returnSrc ?? null)
const CLIP_MS = bootDeck?.durationMs ?? 2000
const MAX_CLIP_SWAPS = 40

const imageElement = ref<HTMLImageElement | null>(null)
const visualSrc = ref(ANIMATION_SRC)
const visualReady = ref(false)

let settledEmitted = false
let clipSwaps = 0
let clipTimer: ReturnType<typeof setInterval> | null = null

function stopClipSwaps(): void {
  if (!clipTimer) return
  clearInterval(clipTimer)
  clipTimer = null
}

function swapClip(): void {
  if (!RETURN_SRC || visualSrc.value === LOGO_SRC) {
    stopClipSwaps()
    return
  }
  clipSwaps += 1
  if (clipSwaps > MAX_CLIP_SWAPS) {
    stopClipSwaps()
    return
  }
  const base = clipSwaps % 2 ? RETURN_SRC : ANIMATION_SRC
  visualSrc.value = clipSwaps < 2 ? base : `${base}?cycle=${clipSwaps}`
}

function startClipSwaps(): void {
  if (!RETURN_SRC || clipTimer) return
  clipTimer = setInterval(swapClip, CLIP_MS)
}

function emitSettled(kind: IntroVisualKind): void {
  if (settledEmitted) return
  settledEmitted = true
  emit('settled', kind)
}

function handleVisualLoad(): void {
  visualReady.value = true
  emitSettled(visualSrc.value === LOGO_SRC ? 'logo' : 'animation')
  if (visualSrc.value !== LOGO_SRC) startClipSwaps()
}

function useLogoFallback(): void {
  if (visualSrc.value === LOGO_SRC) {
    emitSettled('logo')
    return
  }

  stopClipSwaps()
  visualReady.value = false
  visualSrc.value = LOGO_SRC
}

onMounted(() => {
  if (imageElement.value?.complete && imageElement.value.naturalWidth > 0) {
    handleVisualLoad()
  }
})

onBeforeUnmount(stopClipSwaps)
</script>
