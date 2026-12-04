<template>
  <superfamous-box
    v-if="game.match"
    :title="'Round ' + game.match.round + ': the reveal'"
    tone="accent"
    data-testid="superfamous-match-reveal"
  >
    <div class="@container">
      <ul v-if="choices.length" class="mb-2 grid gap-2">
        <li
          v-for="choice in choices"
          :key="choice.key"
          class="min-w-0 border border-accent p-1.5"
          data-testid="superfamous-choice"
        >
          <KrChoiceHand
            :choices="choice.options"
            :question="choice.title"
            :deal-key="choice.key"
            :animate="!store.settings.reducedMotion"
            testid-prefix="superfamous-option"
            @play="(picked) => game.choose(choice.index, picked.id)"
          />
        </li>
      </ul>

      <ul class="grid gap-2 @min-[48rem]:grid-cols-2">
        <li
          v-for="entry in results"
          :key="entry.card.id"
          class="min-w-0 border border-base-300 p-1.5"
          :data-testid="'superfamous-result-' + entry.card.id"
        >
          <p class="flex flex-wrap items-center gap-1">
            <span class="badge badge-neutral badge-xs">{{ entry.kind }}</span>
            <span class="font-black">{{ entry.card.title }}</span>
          </p>
          <p v-if="!entry.lines.length" class="opacity-70">Nobody bid here.</p>
          <ul>
            <li
              v-for="line in entry.lines"
              :key="line.name"
              :class="{
                'font-bold text-success': line.won,
                'line-through opacity-60': line.out,
              }"
            >
              {{ line.name }}: {{ line.total }}
              <span class="font-normal opacity-70">({{ line.parts }})</span>
            </li>
          </ul>
          <p v-if="entry.outcome" class="font-bold">{{ entry.outcome }}</p>
          <p v-for="note in entry.notes" :key="note" class="opacity-80">
            {{ note }}
          </p>
        </li>
      </ul>

      <ul v-if="game.match.news.length" class="mt-2 list-disc pl-5">
        <li v-for="(line, index) in game.match.news" :key="index + line">
          {{ line }}
        </li>
      </ul>

      <button
        type="button"
        class="btn mt-2 btn-sm btn-accent"
        :disabled="game.match.pending.length > 0"
        data-testid="superfamous-next"
        @click="game.next()"
      >
        {{ last ? 'See the final standings' : 'Next round' }}
      </button>
    </div>
  </superfamous-box>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { KrHandChoice } from '~/components/narrative/kr-choice-hand.vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import type { SfAttributeId } from '~/utils/superfamous/deck'
import { sfAttributeLabel } from '~/utils/superfamous/effects'
import { SF_ROUNDS, sfCard } from '~/utils/superfamous/match'
import {
  SF_CARD_KIND_NAMES,
  sfRoleFace,
  sfSeatPlayer,
  sfShowingParts,
} from '~/utils/superfamous/matchView'
import { sfQuest } from '~/utils/superfamous/quests'

const ATTRIBUTE_ICONS: Record<SfAttributeId, string> = {
  strength: '💪',
  psychic: '🔮',
  magic: '✨',
  intellect: '🧠',
  agility: '🤸',
  rizz: '😎',
}

const game = useSuperfamousMatchStore()
const store = useSuperfamousStore()
const last = computed(() => (game.match?.round ?? 0) >= SF_ROUNDS)

const results = computed(() => {
  const match = game.match
  if (!match) return []
  return match.results.map((result) => {
    const card = sfCard(match, result.card)
    const name = (seat: number) => match.seats[seat]?.name ?? ''
    const tagged = (seat: number) => {
      const player = sfSeatPlayer(match, seat)
      return name(seat) + (player ? ' (' + player.toLowerCase() + ')' : '')
    }
    const shared = result.need !== null
    let outcome = ''
    if (result.winner !== null) outcome = name(result.winner) + ' takes it.'
    else if (shared && result.success)
      outcome = 'Biggest share: ' + result.runnersUp.map(name).join(' and ')
    return {
      card,
      kind: SF_CARD_KIND_NAMES[card.kind],
      outcome,
      notes: result.notes,
      lines: result.showings.map((showing) => ({
        name: tagged(showing.seat),
        total: showing.total,
        parts: sfShowingParts(showing),
        won: result.winner === showing.seat,
        out: showing.out,
      })),
    }
  })
})

const choices = computed(() => {
  const match = game.match
  if (!match) return []
  return match.pending.map((pending, index) => {
    const seat = match.seats[pending.seat]
    const card = sfCard(match, pending.card)
    const who = seat?.name ?? ''
    const key = [match.round, pending.seat, pending.card, pending.kind].join(
      ':',
    )
    let options: KrHandChoice[] = []
    let title = ''
    if (pending.kind === 'resolution') {
      const quest = sfQuest(pending.card.slice('quest:'.length))
      title = who + ' won ' + card.title + '. How does it end?'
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
      title = who + ' won ' + card.title + '. Raise which attribute?'
      options = pending.options.map((attribute) => {
        const level = seat?.attributes[attribute] ?? 0
        return {
          id: attribute,
          label: sfAttributeLabel(attribute),
          chip: 'Level ' + level + ' to ' + (level + 1),
          icon: ATTRIBUTE_ICONS[attribute],
        }
      })
    } else {
      title = who + ' won ' + card.title + '. Keep one of these three.'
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
    return { index, key, title, options }
  })
})
</script>
