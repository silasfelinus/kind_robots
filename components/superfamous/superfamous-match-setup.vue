<template>
  <section
    class="kr-scroll @container h-full overflow-y-auto p-3"
    data-testid="superfamous-match-setup"
  >
    <div
      class="mx-auto grid min-h-full max-w-5xl content-center items-center gap-3 @min-[48rem]:grid-cols-2 @min-[48rem]:gap-6"
    >
      <div class="sf-poster aspect-[16/10] @min-[48rem]:aspect-[4/5]">
        <img :src="poster" alt="" />
        <span class="sf-poster-scrim"></span>
        <div class="absolute inset-x-0 bottom-0 p-3 text-center">
          <p class="sf-caps">Superfamous</p>
          <h2 class="sf-display sf-gilt sf-t-2xl">Versus</h2>
          <p class="sf-t-sm">With great power comes great publicity.</p>
        </div>
      </div>

      <div class="sf-panel p-3 @min-[48rem]:p-4">
        <p class="sf-caps">Tonight's table</p>
        <ul class="mt-2 flex justify-center gap-3" aria-label="Seats">
          <li
            v-for="chair in chairs"
            :key="chair.index"
            class="w-20 text-center"
            :style="chair.tone"
          >
            <span
              class="sf-medal is-mark mx-auto w-14"
              :class="{ 'is-open': !chair.label }"
            >
              <span class="sf-display sf-t-md" aria-hidden="true">
                {{ chair.mark }}
              </span>
            </span>
            <span class="sf-caps mt-1 block truncate">
              {{ chair.label || 'Empty' }}
            </span>
          </li>
        </ul>

        <div class="mt-3 flex flex-wrap items-center gap-2">
          <span class="sf-caps w-36">Seats at the table</span>
          <div
            class="flex gap-1.5"
            role="group"
            aria-label="Seats at the table"
          >
            <button
              v-for="count in seatChoices"
              :key="count"
              type="button"
              class="sf-ghost"
              :class="{ 'is-on': game.seatCount === count }"
              :aria-pressed="game.seatCount === count"
              :data-testid="'superfamous-seats-' + count"
              @click="game.setSeats(count)"
            >
              {{ count }}
            </button>
          </div>
        </div>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <span class="sf-caps w-36">People on this device</span>
          <div
            class="flex gap-1.5"
            role="group"
            aria-label="People on this device"
          >
            <button
              v-for="count in game.seatCount"
              :key="count"
              type="button"
              class="sf-ghost"
              :class="{ 'is-on': game.humanCount === count }"
              :aria-pressed="game.humanCount === count"
              :data-testid="'superfamous-humans-' + count"
              @click="game.setHumans(count)"
            >
              {{ count }}
            </button>
          </div>
        </div>

        <p class="mt-4 text-center">
          <button
            type="button"
            class="sf-marquee"
            data-testid="superfamous-match-start"
            @click="game.start()"
          >
            Original rules match
          </button>
        </p>

        <details class="sf-well sf-t-xs mt-4 px-2 py-1.5">
          <summary class="sf-caps cursor-pointer">How it plays</summary>
          <ol class="mt-1 list-decimal space-y-0.5 pl-5">
            <li v-for="line in rules" :key="line">{{ line }}</li>
          </ol>
          <p class="sf-dim mt-1">
            These are the original local rules. Use Play / resume city board
            for the current rules or Online challenges for asynchronous play.
          </p>
        </details>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { SF_INTERIM_CARD_ART } from '~/utils/superfamous/art'
import { sfSeatTone } from '~/utils/superfamous/matchView'
import { SF_MAX_SEATS } from '~/utils/superfamous/starter'

const game = useSuperfamousMatchStore()
const poster = SF_INTERIM_CARD_ART
const seatChoices = [2, 3, 4]
const chairs = computed(() =>
  Array.from({ length: SF_MAX_SEATS }, (_, index) => {
    const human = index < game.humanCount
    const taken = index < game.seatCount
    let label = ''
    if (taken && human)
      label = game.humanCount === 1 ? 'You' : 'Player ' + (index + 1)
    else if (taken) label = 'CPU'
    return {
      index,
      label,
      mark: taken ? (human ? '★' : 'CPU') : '',
      tone: sfSeatTone(index),
    }
  }),
)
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
