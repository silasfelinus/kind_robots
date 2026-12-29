<template>
  <label class="sc-human-deck">
    <span class="sc-human-deck-label">YOUR MATCH DECK</span>
    <select
      class="select w-full"
      aria-label="Your match deck"
      data-testid="slime-human-deck-select"
      :value="choice?.id ?? ''"
      :disabled="!choice || pvp.sending"
      @change="pickDeck"
    >
      <option v-if="!choice" value="">No playable decks yet</option>
      <optgroup v-if="saved.length" label="Your saved decks">
        <option v-for="deck in saved" :key="deck.id" :value="deck.id">
          {{ deck.label }}
        </option>
      </optgroup>
      <optgroup v-if="starters.length" label="Starter decks">
        <option v-for="deck in starters" :key="deck.id" :value="deck.id">
          {{ deck.label }}
        </option>
      </optgroup>
    </select>
  </label>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSlimeCityStore } from '~/stores/slimeCity'
import { useSlimeCityPvpStore } from '~/stores/slimeCityPvp'
import type { TeamId } from '~/utils/slimeCity/prototypes'

const props = defineProps<{ preferredTeam?: TeamId }>()
const lab = useSlimeCityStore()
const pvp = useSlimeCityPvpStore()
const saved = computed(() =>
  lab.matchDeckOptions.filter((deck) => !deck.starter),
)
const starters = computed(() =>
  lab.matchDeckOptions.filter((deck) => deck.starter),
)
const choice = computed(() =>
  lab.matchDeck(pvp.matchDeckKey, props.preferredTeam),
)
function pickDeck(event: Event) {
  const key = (event.target as HTMLSelectElement).value
  if (lab.matchDeckOptions.some((option) => option.id === key))
    pvp.matchDeckKey = key
}
</script>

<style scoped>
.sc-human-deck {
  display: grid;
  align-content: center;
  gap: 0.28rem;
  min-width: 0;
  padding: 0.45rem 0.65rem;
  border: 1px solid #cf92ff;
  border-radius: 0.75rem;
  background: linear-gradient(120deg, #432052, #251733);
}
.sc-human-deck-label {
  color: #f4d7ff;
  font-weight: 900;
  letter-spacing: 0.11em;
  font-size: 0.72rem;
}
.sc-human-deck select {
  min-height: 44px;
  min-width: 0;
  border-color: #cf92ff;
  background-color: #180f25;
  color: #fff;
  font-size: 0.95rem;
  font-weight: 750;
}
.sc-human-deck select:focus-visible {
  outline: 2px solid #fff0ae;
  outline-offset: 2px;
}
</style>
