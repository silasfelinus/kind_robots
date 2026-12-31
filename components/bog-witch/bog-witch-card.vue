<template>
  <component
    :is="full ? 'article' : 'button'"
    :type="full ? undefined : 'button'"
    class="bog-card bog-ink bog-hand"
    :class="{ 'bog-card-full': full, 'bog-card-dim': dim }"
    :data-category="card.category"
    :data-card="card.id"
    :data-ready="ready || undefined"
    :style="frame"
  >
    <span class="bog-card-band bog-letters">
      <span>{{ CATEGORY_LABEL[card.category] }}</span>
      <span v-if="ready" class="bog-card-ready">{{
        playing ? 'Can play' : 'Can claim'
      }}</span>
      <span v-else-if="dim" class="bog-card-unavailable">Can’t claim</span>
    </span>
    <span class="bog-card-art">
      <BogWitchPicture
        :asset="`card/${card.id}`"
        :label="full ? card.name : ''"
      >
        Picture to come
      </BogWitchPicture>
    </span>
    <span class="bog-card-name bog-letters">{{ card.name }}</span>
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
import '~/assets/css/bog-witch.css'

const props = defineProps<{
  id: string
  full?: boolean
  ready?: boolean
  playing?: boolean
  dim?: boolean
}>()
const card = computed(() => cardOf(props.id))
const frame = computed(() => {
  const source = bogArt(
    `${props.full ? 'frame' : 'edge'}/${card.value.category}`,
  )
  return source ? { '--bog-frame': `url(${source})` } : undefined
})
</script>

<style scoped>
.bog-card {
  --tint: var(--color-accent);
  --bog-vine: 2.1em;
  --bog-over: 0.35em;
  position: relative;
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  align-items: stretch;
  gap: 0.28em;
  padding: 0.85em 0.5em 0.95em;
  border-radius: 1em;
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
/* The root wanders further in than the rope or the bramble. */
button.bog-card[data-category='familiar'] {
  --bog-over: 0.6em;
  padding: 1.2em 0.55em 1.25em;
  border-radius: 1.8em;
}
button.bog-card {
  clip-path: inset(-0.5em);
  cursor: pointer;
  transition: translate 140ms ease;
}
button.bog-card::after {
  position: absolute;
  inset: calc(-1 * var(--bog-over));
  border: var(--bog-vine) solid transparent;
  border-image: var(--bog-frame) 96 stretch;
  content: '';
  pointer-events: none;
}
button.bog-card:hover {
  z-index: 1;
  translate: 0 -4px;
}
button.bog-card:focus-visible {
  z-index: 1;
  outline: 3px solid #f2b04c;
  outline-offset: 0;
}
.bog-card[data-ready] {
  background: color-mix(in oklab, #e9b550 26%, var(--color-base-100));
}
.bog-card-dim {
  background: var(--color-base-200);
}
.bog-card-unavailable {
  font-weight: 600;
}
.bog-card-band {
  display: flex;
  justify-content: space-between;
  gap: 0.4em;
  padding: 0 0.7em;
  color: var(--tint);
  font-size: 0.92em;
  line-height: 1.2;
  white-space: nowrap;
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
.bog-card-art :deep(img) {
  filter: brightness(1.15) contrast(1.06);
  mix-blend-mode: multiply;
}
/* A wide, short space shows the whole picture instead of a slice of it. */
@container bog-art (min-aspect-ratio: 5/4) {
  .bog-card-art :deep(img) {
    object-fit: contain;
  }
}
@container bog-art (max-height: 1.5rem) {
  .bog-card-art > * {
    visibility: hidden;
  }
}
.bog-card-name {
  padding: 0 calc(0.6em / 1.18);
  font-size: 1.18em;
  line-height: 1.05;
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
  background: transparent;
  padding: 3.1em 2.3em 2.9em;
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
@container bog (min-width: 461px) {
  .bog-card:not(.bog-card-full) {
    font-size-adjust: 0.47;
    line-height: 1.18;
  }
}
@container bog (max-width: 460px) {
  .bog-card-full .bog-card-art {
    height: min(15rem, 25cqh);
  }
  .bog-card:not(.bog-card-full) {
    --bog-vine: 1.6em;
    --bog-over: 0.18em;
    gap: 0.2em;
    padding: 0.7em 0.3em 0.75em;
    line-height: 1.18;
  }
  button.bog-card[data-category='familiar'] {
    --bog-over: 0.32em;
    padding: 1em 0.42em 0.95em;
  }
  .bog-card:not(.bog-card-full) .bog-card-band {
    gap: 0.25em;
    padding-inline: 0.5em;
    font-size: 0.86em;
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
