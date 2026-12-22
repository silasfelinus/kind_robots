<template>
  <details
    class="text-xs rounded border border-base-content/20 p-1"
    data-testid="chaos-move-history"
  >
    <summary class="cursor-pointer font-bold">
      Move history · {{ moves.length }}
    </summary>
    <p v-if="!moves.length" class="opacity-70">No committed moves yet.</p>
    <ol
      v-else
      class="kr-scroll max-h-32 overflow-y-auto space-y-1"
      aria-label="Committed moves"
    >
      <li v-for="move in reversed" :key="move.ply">
        <span class="font-semibold"
          >{{ move.ply }}. {{ move.side === 1 ? 'White' : 'Black' }}</span
        >
        {{ move.notation }}
        <span v-if="move.cardId">
          · {{ cardById(move.cardId)?.title ?? move.cardId }}</span
        >
        <span v-if="move.pawnSquare"> · Pawn at {{ move.pawnSquare }}</span>
        <span v-if="move.chaosRule" class="block font-semibold text-primary">
          Chaos rule for {{ move.chaosRule.owner === 1 ? 'White' : 'Black' }}:
          {{ chaosRuleView(move.chaosRule).title }}
        </span>
        <span v-for="power in move.powers" :key="power.cardId" class="block">
          {{ slotTitle(power.cardId) }} at {{ power.squares.join(', ') }}
        </span>
      </li>
    </ol>
  </details>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { PublicMove } from '~/utils/checkmateChaos/publicMoveLog'
import { chaosRuleView } from '~/utils/checkmateChaos/chaosClock'
import { cardById } from '~/utils/checkmateChaos/cards'
import { slotTitle } from '~/utils/checkmateChaos/effectSlots'
const props = withDefaults(defineProps<{ moves?: readonly PublicMove[] }>(), {
  moves: () => [],
})
const reversed = computed(() => [...props.moves].reverse())
</script>
