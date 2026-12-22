<template>
  <section
    v-if="board.scenario || !board.stacking"
    aria-label="Active effects"
    class="space-y-1 text-xs"
    data-testid="chaos-effect-lanes"
  >
    <p v-if="board.scenario" class="rounded border border-primary/50 p-1">
      <strong>Scenario:</strong> {{ scenarioLabel }}
    </p>
    <div v-if="!board.stacking" class="grid grid-cols-2 gap-1">
      <section
        v-for="seat in seats"
        :key="seat"
        :aria-label="seat === 1 ? 'White effects' : 'Black effects'"
        class="min-w-0 rounded border border-base-content/20 p-1"
      >
        <p class="font-bold">
          {{ seat === 1 ? whiteLabel : blackLabel }}
          <span class="opacity-70">
            · {{ owned(seat).length }}/{{ ACTIVE_LIMIT }}</span
          >
        </p>
        <p v-if="!owned(seat).length" class="opacity-70">No active cards</p>
        <div v-for="slot in owned(seat)" :key="slot.instanceId" class="mt-1">
          <p class="font-semibold">{{ cardById(slot.cardId)?.title }}</p>
          <p>
            {{
              slot.expiresPly === null
                ? 'Continuous'
                : Math.max(0, slot.expiresPly - board.ply) + ' half-moves'
            }}
          </p>
          <p>{{ cardById(slot.cardId)?.rules }}</p>
        </div>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  ACTIVE_LIMIT,
  playedEffects,
  type Color,
} from '~/utils/checkmateChaos/effectSlots'
import { cardById } from '~/utils/checkmateChaos/cards'
import type { VariantState } from '~/utils/checkmateChaos/variantTurns'

const props = withDefaults(
  defineProps<{
    board: Pick<VariantState, 'slots' | 'scenario' | 'ply' | 'stacking'>
    whiteLabel?: string
    blackLabel?: string
  }>(),
  {
    whiteLabel: 'White',
    blackLabel: 'Black',
  },
)
const seats = [1, -1] as const
const owned = (seat: Color) => playedEffects(props.board.slots, seat)
const scenarioLabel = computed(() =>
  props.board.scenario === 'alternate-destination'
    ? 'Alternate destination square colors.'
    : 'Place a pawn after each move.',
)
</script>
