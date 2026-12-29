<template>
  <span
    class="relative grid shrink-0 place-items-center overflow-hidden rounded-2xl border border-base-content/10 bg-base-300"
    :class="sizeClass"
  >
    <img
      v-if="src && !broken"
      :src="src"
      :alt="name"
      class="size-full object-cover"
      loading="lazy"
      @error="broken = true"
    />
    <img
      v-else-if="portrait"
      :src="portrait"
      :alt="name"
      class="absolute h-auto max-w-none"
      :style="faceStyle"
      data-testid="chat-friend-avatar-portrait"
    />
    <span v-else class="text-lg font-black text-base-content/60">
      {{ initial }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSerendipityStageArtStore } from '@/stores/serendipityStageArtStore'
import { companionFaceStyle } from '@/utils/chatFriendPartners'
import type { Companion } from '@/utils/voiceNote'

const props = defineProps<{
  src: string | null
  name: string
  size?: 'sm' | 'md' | 'lg'
  companion?: Companion
}>()

const stageArt = useSerendipityStageArtStore()
const broken = ref(false)
watch(
  () => props.src,
  () => {
    broken.value = false
  },
)

const wanted = computed(() =>
  props.companion && (!props.src || broken.value) ? props.companion : null,
)
const portrait = computed(() =>
  wanted.value ? stageArt.portrait(wanted.value) : null,
)
const faceStyle = computed(() =>
  wanted.value ? companionFaceStyle(wanted.value) : undefined,
)
watch(
  [wanted, portrait],
  ([companion, image]) => {
    if (companion && !image) void stageArt.ensurePortrait(companion)
  },
  { immediate: true },
)

const initial = computed(() => props.name.trim().charAt(0).toUpperCase() || '?')
const sizeClass = computed(() =>
  props.size === 'lg'
    ? 'size-full aspect-square'
    : props.size === 'sm'
      ? 'size-10'
      : 'size-14',
)
</script>
