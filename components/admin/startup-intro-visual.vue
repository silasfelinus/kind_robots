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
let clipTimer: ReturnType<typeof setTimeout> | null = null
let nextClip: HTMLImageElement | null = null

function stopClipSwaps(): void {
  if (nextClip) nextClip.onload = null
  if (clipTimer) clearTimeout(clipTimer)
  clipTimer = null
}

function clipSrcAt(swap: number): string {
  const base = swap % 2 ? RETURN_SRC! : ANIMATION_SRC
  return swap < 2 ? base : `${base}?cycle=${swap}`
}

function queueNextClip(): void {
  const swap = clipSwaps + 1
  if (swap > MAX_CLIP_SWAPS) return
  const startedAt = performance.now()
  nextClip = new Image()
  nextClip.onload = () => {
    const intoClip = (performance.now() - startedAt) % CLIP_MS
    clipTimer = setTimeout(() => showClip(swap), CLIP_MS - intoClip)
  }
  nextClip.src = clipSrcAt(swap)
}

function showClip(swap: number): void {
  if (visualSrc.value === LOGO_SRC) return
  clipSwaps = swap
  visualSrc.value = clipSrcAt(swap)
  queueNextClip()
}

function startClipSwaps(): void {
  if (!RETURN_SRC || nextClip) return
  queueNextClip()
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
