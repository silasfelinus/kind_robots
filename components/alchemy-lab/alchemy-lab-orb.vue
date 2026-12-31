<template>
  <span
    class="lab-orb"
    :class="{ 'lab-orb-locked': locked }"
    :style="orb"
    aria-hidden="true"
  >
    <img v-if="painting" :src="painting" alt="" loading="lazy" />
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { paintingOf } from '~/utils/alchemyLab'
import { lookOf } from '~/utils/alchemyLab/looks'

const props = defineProps<{ id: string; locked?: boolean }>()
const painting = computed(() => (props.locked ? null : paintingOf(props.id)))
const orb = computed(() => {
  if (props.locked) return {}
  const { bright, deep } = lookOf(props.id)
  return { '--bright': bright, '--deep': deep }
})
</script>

<style scoped>
.lab-orb {
  --bright: #4b4658;
  --deep: #17131f;
  position: relative;
  display: inline-block;
  flex: none;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 50%;
  background:
    radial-gradient(circle at 32% 26%, #ffffffd9 0 5%, transparent 13%),
    radial-gradient(
      circle at 42% 38%,
      var(--bright) 8%,
      color-mix(in oklab, var(--bright) 45%, var(--deep)) 48%,
      var(--deep) 88%
    );
  box-shadow:
    inset 0 0 0 1px #ffffff38,
    inset -2px -4px 9px #0009,
    0 2px 5px #0008;
}
.lab-orb-locked {
  opacity: 0.6;
}
.lab-orb img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.lab-orb:has(img)::after {
  position: absolute;
  inset: 0;
  content: '';
  border-radius: 50%;
  background: radial-gradient(
    circle at 32% 26%,
    #ffffff66 0 3%,
    transparent 13%
  );
  box-shadow: inset 0 0 8px #000a;
}
</style>
