<template>
  <component
    :is="full ? 'article' : 'button'"
    :type="full ? undefined : 'button'"
    class="bog-card"
    :class="{ 'bog-card-full': full, 'bog-card-dim': dim }"
    :data-category="card.category"
    :data-card="card.id"
    :data-ready="ready || undefined"
    :style="frame"
  >
    <span class="bog-card-band">
      <span>{{ CATEGORY_LABEL[card.category] }}</span>
      <span v-if="ready" class="bog-card-ready">{{
        playing ? 'Can play' : 'Can claim'
      }}</span>
      <span v-else-if="dim" class="bog-card-unavailable">Cannot claim</span>
    </span>
    <span class="bog-card-art">
      <BogWitchPicture
        :asset="`card/${card.id}`"
        :label="full ? card.name : ''"
      >
        Picture to come
      </BogWitchPicture>
    </span>
    <span class="bog-card-name">{{ card.name }}</span>
    <BogWitchCost :cost="card.cost" :compact="!full" class="bog-card-cost" />
    <span class="bog-card-text">{{ cardText(card) }}</span>
    <span v-if="full && card.category === 'hex'" class="bog-card-text">
      Playing any hex also gains you {{ RULES.hexRenown }} Renown.
    </span>
    <span v-if="full" class="bog-card-flavor">{{ card.flavor }}</span>
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { bogArt } from '~/utils/bogWitch/art'
import { cardOf, cardText, CATEGORY_LABEL } from '~/utils/bogWitch/cards'
import { RULES } from '~/utils/bogWitch/engine'

const props = defineProps<{
  id: string
  full?: boolean
  ready?: boolean
  playing?: boolean
  dim?: boolean
}>()
const card = computed(() => cardOf(props.id))
const frame = computed(() => {
  const source = props.full && bogArt(`frame/${card.value.category}`)
  return source ? { '--bog-frame': `url(${source})` } : undefined
})
</script>

<style scoped>
.bog-card {
  --color-base-100: #f9f2df;
  --color-base-200: oklch(91% 0.034 86);
  --color-base-300: oklch(80% 0.04 80);
  --color-base-content: oklch(27% 0.035 50);
  --color-primary: oklch(47% 0.12 130);
  --color-secondary: oklch(43% 0.13 312);
  --color-accent: oklch(46% 0.075 190);
  --color-warning: oklch(52% 0.115 62);
  --color-success: oklch(45% 0.1 135);
  --color-error: oklch(47% 0.14 32);
  --tint: var(--color-accent);
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  align-items: stretch;
  gap: 0.28em;
  overflow: hidden;
  padding: 0 0 0.45em;
  border: 2px solid color-mix(in oklab, var(--tint) 50%, var(--color-base-300));
  border-radius: 0.7em;
  background: var(--color-base-100);
  color: var(--color-base-content);
  font-size: var(--bog-card-type, 0.8rem);
  line-height: 1.25;
  text-align: left;
}
.bog-card[data-category='potion'] {
  --tint: var(--color-secondary);
}
.bog-card[data-category='hex'] {
  --tint: var(--color-warning);
}
button.bog-card {
  cursor: pointer;
  transition:
    translate 140ms ease,
    border-color 140ms ease;
}
button.bog-card:hover {
  translate: 0 -2px;
  border-color: var(--tint);
}
button.bog-card:focus-visible {
  outline: 3px solid var(--color-primary);
  outline-offset: 1px;
}
.bog-card[data-ready] {
  border-color: var(--color-primary);
}
.bog-card-dim {
  border-style: dashed;
}
.bog-card-unavailable {
  font-weight: 600;
}
.bog-card-band {
  display: flex;
  justify-content: space-between;
  gap: 0.4em;
  padding: 0.12em 0.6em;
  background: color-mix(in oklab, var(--tint) 30%, var(--color-base-100));
  font-size: 0.82em;
  font-weight: 700;
  letter-spacing: 0.04em;
}
.bog-card-ready {
  color: var(--color-primary);
}
.bog-card-art {
  container: bog-art / size;
  flex: 1 1 0;
  min-height: 0;
  overflow: hidden;
}
/* A wide, short space shows the whole picture instead of a slice of it. */
@container bog-art (min-aspect-ratio: 5/4) {
  .bog-card-art :deep(img) {
    object-fit: contain;
  }
}
@container bog-art (max-height: 2.4rem) {
  .bog-card-art > * {
    visibility: hidden;
  }
}
.bog-card-name {
  padding: 0 calc(0.6em / 1.12);
  font-size: 1.12em;
  font-weight: 800;
  line-height: 1.12;
  text-wrap: balance;
}
.bog-card-cost {
  padding: 0 calc(0.6em / 0.94);
  font-size: 0.94em;
}
.bog-card-text {
  padding: 0 0.6em;
}
.bog-card-flavor {
  padding: 0 0.6em;
  font-style: italic;
  opacity: 0.75;
}
.bog-card-full {
  --bog-card-type: 1rem;
  position: relative;
  gap: 0.5em;
  padding: 2.5em 2.1em 2.7em;
  border-color: transparent;
}
.bog-card-full::after {
  position: absolute;
  inset: 0;
  border: 3.4em solid transparent;
  border-image: var(--bog-frame) 200 stretch;
  content: '';
  pointer-events: none;
}
.bog-card-full .bog-card-art {
  flex: none;
  height: min(15rem, 32cqh);
}
@container bog (max-width: 460px) {
  .bog-card:not(.bog-card-full) {
    gap: 0.2em;
    line-height: 1.18;
  }
  .bog-card:not(.bog-card-full) > :not(.bog-card-band, .bog-card-art) {
    padding-inline: 0.45em;
  }
}
@media (prefers-reduced-motion: reduce) {
  button.bog-card {
    transition: none;
  }
  button.bog-card:hover {
    translate: none;
  }
}
</style>
