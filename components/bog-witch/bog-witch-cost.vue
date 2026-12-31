<template>
  <span class="bog-cost flex flex-wrap gap-[0.3em]" :data-compact="compact">
    <span class="bog-cost-words sr-only">Costs {{ words }}</span>
    <template v-if="needs.length > 0">
      <BogWitchIngredient
        v-for="need in needs"
        :key="need.kind"
        :kind="need.kind"
        :count="need.count"
        class="bog-cost-chip"
        aria-hidden="true"
      />
    </template>
    <span
      v-else
      class="bog-cost-chip rounded-[0.4em] border border-base-content/35 bg-base-100 px-[0.45em] py-[0.1em] leading-tight"
      aria-hidden="true"
    >
      {{ short }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { costText } from '~/utils/bogWitch/cards'
import type { Cost } from '~/utils/bogWitch/types'
import { INGREDIENTS } from '~/utils/bogWitch/types'

const props = defineProps<{ cost: Cost; compact?: boolean }>()
const words = computed(() => costText(props.cost).replace(/^Any/, 'any'))
const needs = computed(() =>
  INGREDIENTS.flatMap((kind) => {
    const count = props.cost.needs?.[kind] ?? 0
    return count > 0 ? [{ kind, count }] : []
  }),
)
const short = computed(() => {
  if (props.cost.different) return `${props.cost.different} different`
  if (props.cost.same) return `${props.cost.same} the same`
  return `any ${props.cost.any ?? 0}`
})
</script>

<style scoped>
/* Between phone and desktop the picture needs the room that the names take. */
@container bog (min-width: 461px) and (max-width: 899px) {
  .bog-cost[data-compact='true'] :deep(.bog-ingredient-name) {
    display: none;
  }
}
@container bog (max-width: 460px) {
  .bog-cost[data-compact='true'] .bog-cost-chip {
    display: none;
  }
  .bog-cost[data-compact='true'] .bog-cost-words {
    position: static;
    width: auto;
    height: auto;
    margin: 0;
    overflow: visible;
    clip-path: none;
    white-space: normal;
    font-weight: 700;
    line-height: 1.2;
  }
}
</style>
