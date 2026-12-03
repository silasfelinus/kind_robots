<template>
  <section
    class="sc-duel-decks"
    :class="{ 'is-cpu': cpu }"
    :aria-label="cpu ? 'Choose CPU deck' : 'Choose duel deck'"
  >
    <b v-if="!cpu">{{ shared ? 'YOUR MATCH DECK' : 'YOUR DUEL DECK' }}</b>
    <p
      v-if="lab.factionLocked(team)"
      class="sc-duel-locked"
      data-testid="slime-duel-deck-locked"
    >
      🔒 {{ lab.deckLocked(team) }}
    </p>
    <label v-else class="sc-duel-option">
      Deck
      <select
        v-model="deckId"
        class="select w-full"
        :data-testid="(cpu ? 'slime-cpu' : 'slime-duel') + '-deck-select'"
      >
        <option value="starter">{{ starterName }} starter</option>
        <option v-for="deck in decks" :key="deck.id" :value="deck.id">
          {{ deck.name }}
        </option>
      </select>
    </label>
    <NuxtLink
      v-if="!decks.length && !lab.factionLocked(team)"
      to="/play/slime-city"
      class="link sc-duel-hint"
    >
      Open cards and build your own deck in Collection
    </NuxtLink>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useSlimeCityStore } from '~/stores/slimeCity'
import type { ClashRewardSetup } from '~/utils/slimeCity/clashRewards'
import type { TeamId } from '~/utils/slimeCity/prototypes'

const props = defineProps<{
  team: TeamId
  cpu?: boolean
  shared?: boolean
  modelValue: ClashRewardSetup | null
}>()
const emit = defineEmits<{
  'update:modelValue': [setup: ClashRewardSetup | null]
}>()
const lab = useSlimeCityStore()
/**
 * One deck system (Silas, 2026-12-01 PT, slime-city/t-104): one deck list,
 * no format tabs. The crew's free starter, then every legal saved deck the
 * crew leads, with or without a second faction.
 */
const starterName = computed(
  () => lab.teams.find((team) => team.id === props.team)?.name ?? 'Crew',
)
const decks = computed(() =>
  lab.library.filter(
    (deck) =>
      deck.general === props.team &&
      !lab.deckLocked(deck.general, deck.ally) &&
      lab.libraryDeckReady(deck.id) &&
      deck.cards.every((id) => lab.isCardUnlocked(id, deck.general)),
  ),
)
const deckId = ref('starter')
watch(
  [decks, () => lab.libraryId],
  ([available, selected]) => {
    if (available.some((deck) => deck.id === deckId.value)) return
    deckId.value =
      available.find((deck) => deck.id === selected)?.id ?? 'starter'
  },
  { immediate: true },
)
const setup = computed(
  () =>
    (deckId.value !== 'starter' &&
      lab.duelDeck(props.team, 'alliance', deckId.value)) ||
    lab.duelDeck(props.team, 'faction-classic'),
)
watch(setup, (value) => emit('update:modelValue', value), { immediate: true })
</script>

<style scoped>
.sc-duel-decks {
  display: grid;
  gap: 0.4rem;
  padding: 0.55rem;
  border: 1px solid #586e68;
  border-radius: 0.6rem;
  background: #112933;
  font-size: 0.8rem;
}
.sc-duel-decks.is-cpu {
  padding: 0;
  border: 0;
  background: transparent;
}
.sc-duel-option {
  display: grid;
  gap: 0.2rem;
}
.sc-duel-locked {
  margin: 0;
  color: #ffd56b;
  font-weight: 800;
}
.sc-duel-hint {
  margin: 0;
  color: #c6dcd4;
}
</style>
