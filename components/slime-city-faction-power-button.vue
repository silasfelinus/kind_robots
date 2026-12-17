<template>
  <button
    type="button"
    class="sc-faction-button"
    :class="{ charged, spent }"
    :title="description"
    :aria-label="description"
    aria-haspopup="dialog"
    data-testid="slime-faction-power-button"
    @click="emit('open')"
  >
    <span aria-hidden="true">{{ power.symbol }}</span>
    <small>{{ spent ? 'USED' : charged ? 'CHARGED' : 'POWER' }}</small>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  clashOvercharged,
  clashPowerSpent,
  type ClashState,
} from '~/utils/slimeCity/clash'
import { factionPower } from '~/utils/slimeCity/factionPowers'
import type { Side } from '~/utils/slimeCity/prototypes'

const props = defineProps<{ game: ClashState; side: Side }>()
const emit = defineEmits<{ open: [] }>()
const team = computed(() => props.game.teams[props.side])
const power = computed(() => factionPower(team.value))
const spent = computed(() =>
  clashPowerSpent(props.game, props.side, team.value),
)
const charged = computed(
  () => !spent.value && clashOvercharged(props.game, props.side),
)
const description = computed(
  () =>
    power.value.name +
    ': ' +
    (spent.value
      ? 'already used'
      : charged.value
        ? 'OVERCHARGED'
        : 'faction power') +
    '. Inspect and activate.',
)
</script>

<style scoped>
.sc-faction-button {
  display: grid;
  place-content: center;
  flex: 0 0 auto;
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0.15rem 0.25rem;
  border: 1px solid #a6df78;
  border-radius: 0.45rem;
  color: #e6ffac;
  background: #152c24;
  line-height: 1;
  cursor: pointer;
}
.sc-faction-button span {
  font-size: 1.3rem;
}
.sc-faction-button small {
  font-size: 0.48rem;
  font-weight: 900;
}
.sc-faction-button.charged {
  color: #fff7b0;
  border-color: #f8ed6a;
  background: #5b471a;
  box-shadow: 0 0 0.7rem #e5f85e;
  animation: faction-charge 1.3s ease-in-out infinite alternate;
}
.sc-faction-button.spent {
  opacity: 0.55;
}
@keyframes faction-charge {
  to {
    box-shadow:
      0 0 1.1rem #d9ff5a,
      inset 0 0 0.6rem #fff19b;
  }
}
@media (prefers-reduced-motion: reduce) {
  .sc-faction-button.charged {
    animation: none;
  }
}
</style>
