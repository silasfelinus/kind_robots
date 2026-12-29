<template>
  <span class="flex flex-wrap gap-[0.3em]">
    <span class="sr-only">Costs {{ words }}</span>
    <template v-if="needs.length > 0">
      <BogWitchIngredient
        v-for="need in needs"
        :key="need.kind"
        :kind="need.kind"
        :count="need.count"
        aria-hidden="true"
      />
    </template>
    <span
      v-else
      class="rounded-[0.4em] border border-base-content/35 bg-base-100 px-[0.45em] py-[0.1em] leading-tight"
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

const props = defineProps<{ cost: Cost }>()
const words = computed(() => costText(props.cost))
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
