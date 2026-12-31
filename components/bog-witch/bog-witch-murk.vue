<template>
  <p class="mb-3 leading-snug">
    Everything drawn is played face up, so any witch may count what is left.
  </p>
  <ul class="bog-murk" :style="{ '--bog-frame': `url(${frame})` }">
    <li
      v-for="kind in BOG_KINDS"
      :key="kind"
      class="bog-murk-card bog-ink"
      :data-gone="left[kind] === 0 || undefined"
    >
      <span class="bog-murk-art">
        <BogWitchPicture :asset="`ingredient/${kind}`" />
      </span>
      <b class="bog-letters">{{ name(kind) }}</b>
      <span>{{ left[kind] }} of {{ BOG[kind] }}</span>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { bogArt } from '~/utils/bogWitch/art'
import { INGREDIENT_NAME } from '~/utils/bogWitch/cards'
import { BOG, BOG_KINDS } from '~/utils/bogWitch/engine'
import type { BogCard, BogCount } from '~/utils/bogWitch/types'

defineProps<{ left: BogCount }>()
const frame = computed(() => bogArt('frame/ingredient'))
const name = (kind: BogCard) =>
  kind === 'curse' ? 'curses' : INGREDIENT_NAME[kind][1]
</script>

<style scoped>
.bog-murk {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.6rem;
}
.bog-murk-card {
  position: relative;
  display: flex;
  aspect-ratio: 5 / 7;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 1.5rem 1rem;
  border-radius: 0.6rem;
  background: var(--color-base-100);
  line-height: 1.2;
  text-align: center;
}
.bog-murk-card::after {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: var(--bog-frame) center / 100% 100% no-repeat;
  content: '';
}
.bog-murk-art {
  width: min(4.2rem, 90%);
  aspect-ratio: 1;
}
.bog-murk-card[data-gone] .bog-murk-art {
  opacity: 0.35;
}
</style>
