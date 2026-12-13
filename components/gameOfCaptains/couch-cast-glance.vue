<template>
  <span
    class="cg"
    :class="{
      ['cg-lean cg-' + direction]: !!direction && !playing,
    }"
    :data-glance="direction ?? 'camera'"
  >
    <slot />
    <video
      v-if="playing"
      :key="playing"
      class="cg-clip"
      autoplay
      muted
      playsinline
      preload="auto"
      aria-hidden="true"
      @ended="playing = null"
      @error="playing = null"
    >
      <source
        v-for="source in castClipSources(playing)"
        :key="source.type"
        :src="source.src"
        :type="source.type"
      />
    </video>
  </span>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import type {
  CastSubject,
  GlanceDirection,
} from '~/utils/gameOfCaptains/castCredits'
import {
  castClipSources,
  castGlanceClip,
} from '~/utils/gameOfCaptains/castClips'

const props = defineProps<{
  subject: CastSubject
  direction: GlanceDirection | null
}>()

const playing = ref<string | null>(null)

watch(
  () => props.direction,
  (direction) => {
    if (direction) playing.value = castGlanceClip(props.subject, direction)
  },
)
</script>

<style scoped>
.cg {
  position: absolute;
  inset: 0;
  display: block;
  overflow: hidden;
  transform: perspective(520px) scale(1.06);
  transform-origin: 50% 35%;
  transition: transform 900ms cubic-bezier(0.35, 0.05, 0.25, 1);
}
.cg-clip {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--cg-position, center 30%);
}
.cg-left {
  transform: perspective(520px) translateX(-8%) rotateY(18deg) rotate(-1.5deg)
    scale(1.2);
}
.cg-right {
  transform: perspective(520px) translateX(8%) rotateY(-18deg) rotate(1.5deg)
    scale(1.2);
}
.cg-up {
  transform: perspective(520px) translateY(-7%) rotateX(-15deg) scale(1.2);
}
.cg-down {
  transform: perspective(520px) translateY(7%) rotateX(15deg) scale(1.2);
}
@media (prefers-reduced-motion: reduce) {
  .cg {
    transition: none;
  }
}
</style>
