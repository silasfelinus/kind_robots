<template>
  <component
    :is="count === undefined ? 'span' : 'button'"
    v-if="source"
    :type="count === undefined ? undefined : 'button'"
    class="bog-stack"
    :aria-label="count === undefined ? undefined : label"
    :aria-hidden="count === undefined || undefined"
  >
    <span class="bog-stack-cards" :style="{ '--bog-back': `url(${source})` }">
      <span v-for="card in depth" :key="card" class="bog-stack-card" />
    </span>
    <b v-if="count !== undefined" class="bog-stack-count bog-letters">{{
      count
    }}</b>
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { bogArt } from '~/utils/bogWitch/art'

const props = defineProps<{
  back: 'bog' | 'market'
  label?: string
  count?: number
}>()
const source = computed(() => bogArt(`back/${props.back}`))
const depth = computed(() => Math.min(4, Math.ceil((props.count ?? 60) / 15)))
</script>

<style scoped>
.bog-stack {
  position: relative;
  display: inline-block;
  height: var(--bog-stack, 3.4rem);
  flex: none;
  aspect-ratio: 5 / 7;
}
button.bog-stack {
  cursor: pointer;
}
button.bog-stack:hover .bog-stack-card:last-child {
  translate: -4% -8%;
  rotate: -3deg;
}
button.bog-stack:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 3px;
}
.bog-stack-cards,
.bog-stack-card {
  position: absolute;
  inset: 0;
}
.bog-stack-card {
  border-radius: 7%;
  background: var(--bog-back) center / 100% 100% #3a3a24;
  box-shadow:
    0 0 0 1px #2b1d16,
    1px 2px 3px rgb(20 14 8 / 0.55);
  transition:
    translate 160ms ease,
    rotate 160ms ease;
}
.bog-stack-card:nth-last-child(2) {
  translate: 4% 3%;
  rotate: 2deg;
}
.bog-stack-card:nth-last-child(3) {
  translate: -3% 4%;
  rotate: -3deg;
}
.bog-stack-card:nth-last-child(4) {
  translate: 6% 6%;
  rotate: 4deg;
}
.bog-stack-count {
  position: absolute;
  right: -0.5em;
  bottom: -0.35em;
  min-width: 1.7em;
  padding: 0.05em 0.35em;
  border: 1.5px solid #2b1d16;
  border-radius: 48% 52% 46% 54% / 54% 46% 52% 48%;
  background: #f4ecd8;
  color: #2b1d16;
  line-height: 1.3;
  text-align: center;
}
@media (prefers-reduced-motion: reduce) {
  .bog-stack-card {
    transition: none;
  }
}
</style>
