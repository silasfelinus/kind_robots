<template>
  <section
    v-if="game.match"
    class="kr-scroll @container min-h-0 flex-1 overflow-y-auto p-2 @min-[40rem]:p-4"
    data-testid="superfamous-match-end"
  >
    <div class="sf-paper mx-auto max-w-4xl px-3 py-2 @min-[40rem]:px-5">
      <p class="sf-masthead sf-t-xl pb-1">The Daily Fame</p>
      <p class="sf-newsline sf-t-xs border-t-0 py-1 text-center uppercase">
        Final edition · Round {{ game.match.round }} · Doom
        {{ game.match.doom }}
      </p>
      <h2
        class="sf-headline sf-t-2xl border-y-2 border-[#1b1410] py-2 text-center"
        data-testid="superfamous-verdict"
      >
        {{ headline }}
      </h2>
      <p class="sf-newsline sf-t-md border-t-0 py-2 text-center">
        {{ subhead }}
      </p>

      <ol
        class="grid grid-cols-1 gap-3 pt-1 @min-[30rem]:grid-cols-2 @min-[52rem]:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
        :style="{ '--cols': table.length }"
      >
        <li
          v-for="entry in table"
          :key="entry.key"
          class="flex min-w-0 items-center gap-3 @min-[52rem]:flex-col @min-[52rem]:text-center"
          :style="entry.tone"
        >
          <span class="relative shrink-0">
            <span
              class="sf-medal w-16 @min-[52rem]:w-24"
              :class="{ 'is-villain': entry.villain }"
            >
              <img v-if="entry.art" :src="entry.art" alt="" />
            </span>
            <span
              class="sf-place sf-t-md absolute -top-1 -left-1"
              :class="{ 'is-first': entry.rank === 1 }"
            >
              {{ entry.rank }}
            </span>
          </span>
          <div class="min-w-0">
            <p class="sf-headline sf-t-lg">{{ entry.name }}</p>
            <p v-if="entry.player" class="sf-t-xs font-bold uppercase">
              {{ entry.player }}
            </p>
            <p class="sf-newsline sf-t-sm border-t-0">{{ entry.line }}</p>
            <p class="sf-newsline sf-t-xs border-t-0 opacity-80">
              {{ entry.record }}
            </p>
            <p
              v-if="entry.awards.length"
              class="mt-1 flex flex-wrap gap-1 @min-[52rem]:justify-center"
            >
              <span
                v-for="award in entry.awards"
                :key="award"
                class="sf-rosette"
              >
                {{ award }}
              </span>
            </p>
          </div>
        </li>
      </ol>

      <ul
        class="sf-newsline sf-t-xs mt-3 grid gap-x-4 gap-y-0.5 pt-2 @min-[40rem]:grid-cols-2"
      >
        <li v-for="award in awards" :key="award.name">
          <span class="font-bold">{{ award.name }}:</span>
          {{ award.text }}, {{ award.renown }} Renown.
        </li>
      </ul>
    </div>
    <p class="mt-4 text-center">
      <button
        type="button"
        class="sf-marquee"
        data-testid="superfamous-again"
        @click="game.start()"
      >
        Play again
      </button>
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { sfNpc, sfPortrait } from '~/utils/superfamous/deck'
import { SF_AWARDS } from '~/utils/superfamous/match'
import { sfCount, sfSeatFace } from '~/utils/superfamous/matchView'

const game = useSuperfamousMatchStore()
const awards = Object.values(SF_AWARDS)
const villain = computed(() => {
  const signature = game.match?.villain
  return {
    name: signature ? sfNpc(signature).villainAlias : 'The villain',
    art: signature ? sfPortrait(signature, 'villain') : null,
  }
})
const table = computed(() => {
  const match = game.match
  if (!match) return []
  const behind = match.stopped ? 0 : 1
  const rows = game.standings.flatMap((entry) => {
    const seat = match.seats[entry.seat]
    const face = sfSeatFace(match, entry.seat)
    if (!seat || !face) return []
    return [
      {
        key: 'seat-' + entry.seat,
        rank: entry.place + behind,
        name: face.name,
        player: face.player,
        art: face.art,
        tone: face.tone,
        villain: false,
        line:
          entry.renown + ' Renown · ' + face.formName + ' · ' + face.tierName,
        record:
          sfCount(seat.headlines, 'quest', 'quests') +
          ' won · ' +
          sfCount(
            Object.values(seat.roles).filter(Boolean).length,
            'top friend',
            'top friends',
          ),
        awards: seat.awards,
      },
    ]
  })
  if (match.stopped) return rows
  return [
    {
      key: 'villain',
      rank: 1,
      name: villain.value.name,
      player: '',
      art: villain.value.art,
      tone: {},
      villain: true,
      line: 'Grand Villain · won the city',
      record: 'Nobody stopped the Final Confrontation.',
      awards: [],
    },
    ...rows,
  ]
})
const best = computed(() => table.value.find((entry) => !entry.villain))
const headline = computed(() =>
  game.match?.stopped
    ? villain.value.name + ' stopped'
    : villain.value.name + ' wins the city',
)
const subhead = computed(() => {
  if (!best.value) return ''
  return game.match?.stopped
    ? best.value.name + ' is the most famous hero in the city.'
    : villain.value.name +
        ' tops the standings. ' +
        best.value.name +
        ' is the best of the rest.'
})
</script>
