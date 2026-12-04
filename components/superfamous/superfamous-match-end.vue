<template>
  <superfamous-box
    v-if="game.match"
    title="The final edition"
    tone="accent"
    data-testid="superfamous-match-end"
  >
    <div class="@container">
      <p class="text-sm font-black" data-testid="superfamous-verdict">
        {{ verdict }}
      </p>
      <ol class="mt-2 grid gap-2 @min-[44rem]:grid-cols-2">
        <li
          v-for="entry in table"
          :key="entry.seat"
          class="flex min-w-0 gap-2 border p-1.5"
          :class="entry.place === 1 ? 'border-accent' : 'border-base-300'"
        >
          <span class="block size-16 shrink-0 overflow-hidden bg-base-300">
            <img
              v-if="entry.art"
              :src="entry.art"
              alt=""
              class="size-full object-cover object-top"
            />
          </span>
          <div class="min-w-0">
            <p class="font-black">
              {{ entry.rank }}. {{ entry.name }}
              <span v-if="entry.player" class="badge badge-xs badge-accent">
                {{ entry.player }}
              </span>
            </p>
            <p>
              <span class="font-bold text-error">{{ entry.renown }}</span>
              fans · {{ entry.form }} · {{ entry.tier }}
            </p>
            <p class="opacity-80">
              {{ entry.record }}
            </p>
            <p v-if="entry.awards.length" class="flex flex-wrap gap-1">
              <span
                v-for="award in entry.awards"
                :key="award"
                class="badge badge-xs badge-accent"
              >
                {{ award }}
              </span>
            </p>
          </div>
        </li>
      </ol>
      <ul class="mt-2 list-disc pl-5 opacity-80">
        <li v-for="award in awards" :key="award.name">
          {{ award.name }}: {{ award.text }}, {{ award.renown }} Renown.
        </li>
      </ul>
      <button
        type="button"
        class="btn mt-2 btn-sm btn-accent"
        data-testid="superfamous-again"
        @click="game.start()"
      >
        Play again
      </button>
    </div>
  </superfamous-box>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { sfNpc } from '~/utils/superfamous/deck'
import { SF_AWARDS, sfTier } from '~/utils/superfamous/match'
import {
  SF_TIER_NAMES,
  sfCount,
  sfSeatArt,
  sfSeatForm,
  sfSeatPlayer,
} from '~/utils/superfamous/matchView'

const game = useSuperfamousMatchStore()
const awards = Object.values(SF_AWARDS)
const villain = computed(() =>
  game.match?.villain ? sfNpc(game.match.villain).villainAlias : 'The villain',
)
const table = computed(() => {
  const match = game.match
  if (!match) return []
  const behind = match.stopped ? 0 : 1
  return game.standings.map((entry) => {
    const seat = match.seats[entry.seat]!
    return {
      seat: entry.seat,
      place: entry.place,
      rank: entry.place + behind,
      renown: entry.renown,
      name: seat.name,
      player: sfSeatPlayer(match, entry.seat),
      art: sfSeatArt(seat),
      form: sfSeatForm(seat),
      tier: SF_TIER_NAMES[sfTier(seat.morality)],
      record:
        sfCount(seat.headlines, 'quest', 'quests') +
        ' won · ' +
        sfCount(
          Object.values(seat.roles).filter(Boolean).length,
          'top friend',
          'top friends',
        ),
      awards: seat.awards,
    }
  })
})
const verdict = computed(() => {
  const best = table.value[0]
  if (!best) return ''
  return game.match?.stopped
    ? villain.value +
        ' was stopped. ' +
        best.name +
        ' is the most famous hero in the city.'
    : villain.value +
        ' won the city and tops the standings. ' +
        best.name +
        ' is the best of the rest.'
})
</script>
