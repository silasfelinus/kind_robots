<template>
  <superfamous-box
    title="Versus: eight rounds of sealed bids"
    data-testid="superfamous-match-setup"
  >
    <div class="flex flex-wrap items-center gap-2">
      <span class="w-40 font-bold">Seats at the table</span>
      <div class="join" role="group" aria-label="Seats at the table">
        <button
          v-for="count in seatChoices"
          :key="count"
          type="button"
          class="btn join-item btn-xs"
          :class="game.seatCount === count ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="game.seatCount === count"
          :data-testid="'superfamous-seats-' + count"
          @click="game.setSeats(count)"
        >
          {{ count }}
        </button>
      </div>
    </div>
    <div class="mt-1 flex flex-wrap items-center gap-2">
      <span class="w-40 font-bold">Players on this device</span>
      <div class="join" role="group" aria-label="Players on this device">
        <button
          v-for="count in game.seatCount"
          :key="count"
          type="button"
          class="btn join-item btn-xs"
          :class="game.humanCount === count ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="game.humanCount === count"
          :data-testid="'superfamous-humans-' + count"
          @click="game.setHumans(count)"
        >
          {{ count }}
        </button>
      </div>
      <span class="opacity-70">
        {{ rivals }}
      </span>
    </div>
    <button
      type="button"
      class="btn mt-2 btn-sm btn-accent"
      data-testid="superfamous-match-start"
      @click="game.start()"
    >
      Deal me in
    </button>

    <h3 class="mt-3 font-bold">How it plays</h3>
    <ol class="mt-1 list-decimal space-y-0.5 pl-5">
      <li v-for="line in rules" :key="line">{{ line }}</li>
    </ol>
    <p class="mt-2 opacity-70">
      This build is one device: play the CPU, or pass it between friends. Online
      play against friends comes later.
    </p>
  </superfamous-box>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'

const game = useSuperfamousMatchStore()
const seatChoices = [2, 3, 4]
const rivals = computed(() => {
  const count = game.seatCount - game.humanCount
  if (count === 0) return 'No CPU rivals.'
  return count === 1 ? 'One CPU rival.' : count + ' CPU rivals.'
})
const rules = [
  'Pick who you are from a hand nobody else was dealt.',
  'Each round, split your tokens across the cards in secret. Leftovers work the Day Job for Credits.',
  'A card with one bidder is simply claimed. Otherwise it is a showdown: attribute, tokens, Plot Armor and a Clash die.',
  'Quests pay Renown and end the heroic or the ruthless way. A quest nobody takes raises Doom.',
  'Role draws let you draw three people and keep one as a Sidekick, Love Interest or Nemesis. Two tokens reinforce a role for good.',
  'Everyone can chip in against the scheme. Round eight is the Final Confrontation, and Doom makes it harder.',
  'Most Renown wins, unless the villain was not stopped.',
]
</script>
