<template>
  <section
    v-if="clock"
    ref="panel"
    aria-label="Chaos rules"
    class="shrink-0 space-y-1 rounded-2xl border border-primary/50 bg-base-200 p-2 text-xs"
    data-testid="chaos-rule-clock"
  >
    <div class="flex items-center justify-between gap-2">
      <p class="font-bold">
        {{ sideName(clock.owner) }} gets the next
        {{ board.stacking ? 'power' : 'chaos rule' }}
        <span class="font-normal">{{ countdown }}</span>
      </p>
      <span class="flex shrink-0 gap-1" aria-hidden="true">
        <span
          v-for="pip in clock.every"
          :key="pip"
          class="h-2.5 w-2.5 rounded-full border border-primary"
          :class="{ 'bg-primary': pip <= clock.every - clock.left }"
        />
      </span>
    </div>
    <CheckmateChaosPowerRack
      v-if="board.stacking"
      :board="board"
      :source="source"
      :piece="piece"
    />
    <TransitionGroup
      v-else
      tag="ul"
      name="chaos-rule"
      class="grid grid-cols-2 gap-1"
      aria-live="polite"
    >
      <li
        v-for="rule in rules"
        :key="rule.id"
        class="min-w-0 rounded-lg border-l-4 bg-base-300 px-2 py-1 leading-tight"
        :class="rule.owner === 1 ? 'border-base-content' : 'border-primary'"
        :data-testid="'chaos-rule-' + (rule.owner === 1 ? 'white' : 'black')"
      >
        <strong>{{ sideName(rule.owner) }} · {{ rule.title }}</strong>
        <span class="block">{{ rule.text }}</span>
      </li>
    </TransitionGroup>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  chaosRuleView,
  type ChaosCountdown,
} from '~/utils/checkmateChaos/chaosClock'
import CheckmateChaosPowerRack from './checkmate-chaos-power-rack.vue'
import type { Color } from '~/utils/checkmateChaos/effectSlots'
import type { VariantState } from '~/utils/checkmateChaos/variantTurns'

const props = withDefaults(
  defineProps<{
    clock?: ChaosCountdown
    board: Pick<VariantState, 'slots' | 'ply' | 'stacking'>
    piece?: string
    source?: (path: string) => string
  }>(),
  { clock: undefined, piece: '.', source: (path: string) => path },
)
const panel = ref<HTMLElement | null>(null)
watch(
  () => props.clock?.left,
  () => panel.value?.scrollIntoView({ block: 'nearest' }),
  { flush: 'post' },
)
const sideName = (side: Color) => (side === 1 ? 'White' : 'Black')
const countdown = computed(() =>
  props.clock?.left === 1
    ? 'after this move'
    : 'in ' + props.clock?.left + ' moves',
)
const rules = computed(() =>
  props.board.slots
    .filter((slot) => slot.source === 'chaos')
    .sort((a, b) => b.owner - a.owner)
    .map((slot) => ({
      id: slot.instanceId,
      owner: slot.owner,
      ...chaosRuleView(slot),
    })),
)
</script>

<style scoped>
.chaos-rule-enter-active {
  transition:
    transform 0.35s ease-out,
    opacity 0.35s ease-out;
}
.chaos-rule-enter-from {
  opacity: 0;
  transform: scale(1.08);
}
.chaos-rule-leave-active {
  display: none;
}
@media (prefers-reduced-motion: reduce) {
  .chaos-rule-enter-active {
    transition: none;
  }
}
</style>
