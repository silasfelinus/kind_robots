<template>
  <div
    v-if="game.match"
    class="flex min-h-0 flex-1 flex-col"
    data-testid="superfamous-match-reveal"
  >
    <div class="relative min-h-0 flex-1">
      <div class="kr-scroll @container h-full overflow-y-auto p-2">
        <div class="flex min-h-full items-center justify-center">
          <ul
            class="sf-mat grid w-full grid-cols-3 gap-2 p-2 @min-[34rem]:grid-cols-[repeat(var(--mid),minmax(0,11.5rem))] @min-[34rem]:justify-center @min-[34rem]:gap-3 @min-[34rem]:p-3 @min-[56rem]:w-auto @min-[56rem]:max-w-full @min-[56rem]:grid-cols-[repeat(var(--cols),minmax(0,15rem))]"
            :style="matStyle(results.length)"
          >
            <li
              v-for="entry in results"
              :key="entry.card.id"
              class="min-w-0"
              :data-testid="'superfamous-result-' + entry.card.id"
            >
              <superfamous-match-card
                :card="entry.card"
                :quiet="entry.quiet"
                settled
                :need="entry.need"
              >
                <template #stamp>
                  <span
                    v-if="entry.winner"
                    class="sf-medal"
                    :style="entry.winner.tone"
                  >
                    <img
                      v-if="entry.winner.art"
                      :src="entry.winner.art"
                      alt=""
                    />
                  </span>
                  <span class="sf-stamp" :class="{ 'is-bad': entry.bad }">
                    {{ entry.stamp }}
                  </span>
                  <span v-if="entry.score" class="sf-tally">
                    {{ entry.score }}
                  </span>
                </template>
                <span
                  v-for="line in entry.lines"
                  :key="line.seat"
                  class="sf-tally"
                  :class="{ 'is-won': line.won, 'is-out': line.showing.out }"
                  :style="line.tone"
                  :title="line.name"
                >
                  <span class="sf-chip"></span>
                  {{ line.showing.total }}
                </span>
              </superfamous-match-card>
            </li>
          </ul>
        </div>
      </div>

      <div
        v-if="choice"
        class="absolute inset-0 z-10 grid place-items-center bg-[#0c061a]/85 p-2"
        data-testid="superfamous-choice"
        :data-choice="choice.key"
      >
        <div class="sf-panel w-full max-w-3xl p-3" :style="choice.tone">
          <p class="flex items-center gap-2">
            <span class="sf-medal w-9">
              <img v-if="choice.art" :src="choice.art" alt="" />
            </span>
            <span class="min-w-0">
              <span class="sf-caps block">{{ choice.who }} won</span>
              <span class="sf-display sf-gilt sf-t-lg block truncate">
                {{ choice.card }}
              </span>
            </span>
          </p>
          <KrChoiceHand
            class="mt-2"
            :choices="choice.options"
            :question="choice.title"
            :deal-key="choice.key"
            :animate="!store.settings.reducedMotion"
            testid-prefix="superfamous-option"
            @play="(picked) => game.choose(0, picked.id)"
          />
        </div>
      </div>
    </div>

    <footer class="sf-tray @container shrink-0 px-2 py-1.5">
      <div
        class="grid items-stretch gap-1.5 @min-[56rem]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto]"
      >
        <div class="sf-well min-w-0 px-2 py-1.5" aria-live="polite">
          <template v-if="looked">
            <p class="sf-caps truncate">
              {{ looked.stamp }}
              <template v-if="looked.score">· {{ looked.score }}</template>
            </p>
            <h3 class="sf-display sf-t-md truncate">{{ looked.card.title }}</h3>
            <ul class="sf-t-xs">
              <li
                v-for="line in looked.lines"
                :key="line.seat"
                class="flex flex-wrap items-center gap-x-1.5"
                :class="{ 'opacity-50': line.showing.out }"
                :style="line.tone"
              >
                <span class="sf-chip"></span>
                <span class="font-bold" :class="{ 'text-primary': line.won }">
                  {{ line.name }}
                </span>
                <span class="sf-dim">{{ line.parts }}</span>
                <span v-if="line.showing.dice.length" class="flex gap-0.5">
                  <span
                    v-for="(die, at) in line.showing.dice"
                    :key="at"
                    class="sf-die"
                    :class="{ 'is-low': at !== line.best }"
                  >
                    {{ die }}
                  </span>
                </span>
                <span class="sf-count">= {{ line.showing.total }}</span>
              </li>
            </ul>
            <p v-if="!looked.lines.length" class="sf-dim sf-t-xs">
              Nobody bid here.
            </p>
            <p
              v-for="note in looked.notes"
              :key="note"
              class="sf-t-xs text-accent"
            >
              {{ note }}
            </p>
          </template>
          <template v-else>
            <p class="sf-caps">Round {{ game.match.round }}</p>
            <h3 class="sf-display sf-t-md">The reveal</h3>
            <p class="sf-dim sf-t-xs">
              Every bid is face up. Pick up a card to see how its showdown went.
            </p>
          </template>
        </div>
        <superfamous-match-news :lines="game.match.news" />
        <div class="flex items-center justify-end">
          <button
            type="button"
            class="sf-marquee"
            :disabled="game.match.pending.length > 0"
            data-testid="superfamous-next"
            @click="game.next()"
          >
            {{ last ? 'Final edition' : 'Next round' }}
          </button>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { KrHandChoice } from '~/components/narrative/kr-choice-hand.vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { sfAttributeLabel } from '~/utils/superfamous/effects'
import { SF_ROUNDS, sfCard } from '~/utils/superfamous/match'
import {
  SF_ATTRIBUTE_ICONS,
  sfMatStyle,
  sfResultFace,
  sfRoleFace,
  sfSeatArt,
  sfSeatTone,
  sfShowingParts,
} from '~/utils/superfamous/matchView'
import { sfQuest } from '~/utils/superfamous/quests'

const game = useSuperfamousMatchStore()
const store = useSuperfamousStore()
const matStyle = sfMatStyle
const last = computed(() => (game.match?.round ?? 0) >= SF_ROUNDS)

const results = computed(() => {
  const match = game.match
  if (!match) return []
  return match.results.map((result) => {
    const face = sfResultFace(match, result)
    return {
      ...face,
      lines: face.lines.map((line) => ({
        ...line,
        parts: sfShowingParts(line.showing),
        best: line.showing.dice.indexOf(Math.max(...line.showing.dice)),
      })),
    }
  })
})

const looked = computed(() => {
  const id = game.looked?.id
  return results.value.find((entry) => entry.card.id === id) ?? null
})

const choice = computed(() => {
  const match = game.match
  const pending = match?.pending[0]
  if (!match || !pending) return null
  const seat = match.seats[pending.seat]
  const card = sfCard(match, pending.card)
  const key = [
    match.round,
    pending.seat,
    pending.card,
    pending.kind,
    match.pending.length,
  ].join(':')
  let options: KrHandChoice[] = []
  let title = ''
  if (pending.kind === 'resolution') {
    const quest = sfQuest(pending.card.slice('quest:'.length))
    title = 'How does it end?'
    options = [
      {
        id: 'heroic',
        label: 'Heroic',
        chip: 'Morality up one',
        hint: quest?.heroic ?? '',
        icon: '🕊️',
      },
      {
        id: 'ruthless',
        label: 'Ruthless',
        chip: 'Morality down one, 2 Credits',
        hint: quest?.ruthless ?? '',
        icon: '🗡️',
      },
    ]
  } else if (pending.kind === 'training') {
    title = 'Raise which attribute?'
    options = pending.options.map((attribute) => {
      const level = seat?.attributes[attribute] ?? 0
      return {
        id: attribute,
        label: sfAttributeLabel(attribute),
        chip: 'Level ' + level + ' to ' + (level + 1),
        icon: SF_ATTRIBUTE_ICONS[attribute],
      }
    })
  } else {
    title = 'Keep one of these three'
    options = pending.options.map((signature) => {
      const face = sfRoleFace(signature, pending.role)
      return {
        id: signature,
        label: face.name,
        chip: face.attribute,
        hint: face.effect,
        details: ['Reinforced: ' + face.reinforced],
        image: face.art,
        artPosition: 'top',
      }
    })
  }
  return {
    key,
    title,
    options,
    who: seat?.name ?? '',
    art: seat ? sfSeatArt(seat) : null,
    tone: sfSeatTone(pending.seat),
    card: card.title,
  }
})
</script>
