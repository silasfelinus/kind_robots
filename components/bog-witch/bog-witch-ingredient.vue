<template>
  <span class="bog-ingredient" :data-kind="kind">
    <img v-if="source" :src="source" alt="" class="bog-ingredient-art" />
    <span class="bog-ingredient-count">{{ count }}</span>
    <span class="bog-ingredient-name">{{ name }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { bogArt } from '~/utils/bogWitch/art'
import { INGREDIENT_NAME } from '~/utils/bogWitch/cards'
import type { BogCard } from '~/utils/bogWitch/types'

const props = defineProps<{ kind: BogCard; count: number }>()
const source = computed(() => bogArt(`ingredient/${props.kind}`))
const name = computed(() => {
  const words =
    props.kind === 'curse' ? ['curse', 'curses'] : INGREDIENT_NAME[props.kind]
  return words[props.count === 1 ? 0 : 1]
})
</script>

<style scoped>
.bog-ingredient {
  --tint: var(--color-base-content);
  display: inline-flex;
  align-items: baseline;
  gap: 0.3em;
  padding: 0.1em 0.45em;
  border-radius: 0.4em;
  border: 1px solid color-mix(in oklch, var(--tint) 55%, transparent);
  background: color-mix(in oklch, var(--tint) 16%, var(--color-base-100));
  color: color-mix(in oklch, var(--tint) 45%, var(--color-base-content));
  line-height: 1.25;
  white-space: nowrap;
}
.bog-ingredient[data-kind='mushroom'] {
  --tint: var(--color-error);
}
.bog-ingredient[data-kind='toad'] {
  --tint: var(--color-warning);
}
.bog-ingredient[data-kind='bogweed'] {
  --tint: var(--color-success);
}
.bog-ingredient[data-kind='wisp'] {
  --tint: var(--color-accent);
}
.bog-ingredient[data-kind='curse'] {
  --tint: var(--color-secondary);
}
.bog-ingredient-count {
  font-weight: 800;
}
.bog-ingredient-art {
  width: 1.4em;
  height: 1.4em;
  align-self: center;
  object-fit: contain;
}
</style>
