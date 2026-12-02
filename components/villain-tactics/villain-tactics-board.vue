<template>
  <section
    v-if="battle"
    class="vt-board @container flex h-full min-h-0 flex-col gap-2 p-2"
    data-testid="villain-tactics-board"
  >
    <villain-tactics-leader-bar
      :state="battle.sides.rival"
      side="rival"
      :target="battle.target"
    />

    <div class="grid min-h-0 flex-1 grid-cols-3 gap-1.5 @min-[40rem]:gap-2">
      <villain-tactics-quest
        v-for="(quest, index) in shownQuests"
        :key="quest.id"
        :quest="quest"
        :index="index"
        :cards="battle.cards"
        :assigned="assignedTo(index)"
        :armed="store.selectedCard !== null && store.canPlan"
        :result="store.revealing ? (battle.results[index] ?? null) : null"
        @assign="store.assignToQuest"
        @unassign="store.selectCard"
      />
    </div>

    <villain-tactics-leader-bar
      :state="battle.sides.player"
      side="player"
      :target="battle.target"
    />

    <div class="flex flex-wrap items-center gap-2 text-xs">
      <span class="badge badge-sm">
        Round {{ battle.round }}/{{ battle.maxRounds }}
      </span>
      <span v-if="store.canPlan" class="badge badge-sm badge-warning">
        {{ store.actionsLeft }} action{{ store.actionsLeft === 1 ? '' : 's' }}
        left
      </span>
      <span
        class="order-last min-w-0 basis-full truncate opacity-75 @min-[40rem]:order-none @min-[40rem]:flex-1 @min-[40rem]:basis-auto"
        aria-live="polite"
      >
        {{ store.message || hint }}
      </span>
      <button
        v-if="store.revealing && !battle.winner"
        type="button"
        class="btn btn-warning btn-sm ml-auto"
        data-testid="villain-tactics-next-round"
        @click="store.closeReveal()"
      >
        Next round
      </button>
      <button
        v-else-if="!battle.winner"
        type="button"
        class="btn btn-warning btn-sm ml-auto"
        :disabled="!store.canPlan"
        data-testid="villain-tactics-lock-in"
        @click="store.lockIn()"
      >
        Lock in &amp; reveal
      </button>
    </div>

    <div
      v-if="battle.winner"
      class="vt-result flex flex-wrap items-center gap-3 rounded-2xl p-3"
      role="status"
    >
      <img
        v-if="winnerArt"
        :src="winnerArt"
        alt=""
        class="size-16 rounded-xl object-cover object-top"
      />
      <div class="min-w-0 flex-1">
        <p class="font-serif text-2xl font-black">{{ resultTitle }}</p>
        <p class="text-sm opacity-80">{{ resultLine }}</p>
      </div>
      <template v-if="store.battleMode === 'graduation'">
        <button
          type="button"
          class="btn btn-warning btn-sm"
          data-testid="villain-tactics-continue-run"
          @click="store.finishRunFight()"
        >
          Continue
        </button>
      </template>
      <template v-else>
        <button type="button" class="btn btn-warning btn-sm" @click="rematch">
          Rematch
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          @click="store.open('versus')"
        >
          New matchup
        </button>
      </template>
    </div>

    <div
      v-else
      class="kr-scroll grid h-44 shrink-0 auto-cols-[7.5rem] grid-flow-col gap-2 overflow-x-auto pb-1 pt-2 @min-[40rem]:h-52 @min-[40rem]:auto-cols-[9rem]"
      aria-label="Your hand"
    >
      <villain-tactics-card
        v-for="entry in battle.sides.player.hand"
        :key="entry.uid"
        :card="battle.cards[entry.cardId]!"
        :level="entry.level"
        :power="vtPower(battle, 'player', entry)"
        :selected="store.selectedCard === entry.uid || isPlanned(entry.uid)"
        :team-ready="teamReady(entry.cardId)"
        :disabled="!store.canPlan"
        @click="store.selectCard(entry.uid)"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useVillainTacticsStore } from '~/stores/villainTacticsStore'
import { vtPower } from '~/utils/villainTactics/battle'
import type { VtInstance } from '~/utils/villainTactics/types'

const store = useVillainTacticsStore()
const battle = computed(() => store.battle)

const shownQuests = computed(() => {
  const current = battle.value
  if (!current) return []
  if (store.revealing && current.results.length)
    return current.results.map((result) => result.quest)
  return current.quests
})

function assignedTo(index: number): VtInstance[] {
  const current = battle.value
  if (!current) return []
  return store.plan
    .filter((entry) => entry.quest === index)
    .map((entry) =>
      current.sides.player.hand.find((card) => card.uid === entry.uid),
    )
    .filter((entry): entry is VtInstance => !!entry)
}

function teamReady(cardId: string) {
  const current = battle.value
  const teamUp = current?.cards[cardId]?.teamUp
  if (!current || !teamUp) return false
  return current.sides.player.hand.some((entry) =>
    teamUp.partners.includes(entry.cardId),
  )
}

function isPlanned(uid: number) {
  return store.plan.some((entry) => entry.uid === uid)
}

const hint = computed(() => {
  if (!battle.value) return ''
  if (store.revealing) return 'Both plans revealed.'
  if (store.selectedCard !== null) return 'Now tap a quest.'
  return 'Tap a card, then a quest. Raids beat schemes, guards beat raids.'
})

const resultTitle = computed(() => {
  const winner = battle.value?.winner
  if (winner === 'player') return 'Victory'
  if (winner === 'rival') return 'Defeat'
  return 'Draw'
})

const winnerArt = computed(() => {
  const winner = battle.value?.winner
  if (!battle.value || !winner || winner === 'draw') return null
  return battle.value.sides[winner].lead.art
})

const resultLine = computed(() => {
  const current = battle.value
  if (!current) return ''
  const you = current.sides.player
  const them = current.sides.rival
  if (current.winner === 'player')
    return `${you.lead.alias} and ${you.partner.alias} finish with ${you.renown} renown to ${them.renown}.`
  if (current.winner === 'rival')
    return `${them.lead.alias} takes the city's attention, ${them.renown} to ${you.renown}. Every villain is a hero in their own story.`
  return `Dead even at ${you.renown} renown.`
})

function rematch() {
  if (store.matchup) store.startBattle(store.matchup)
}
</script>

<style scoped>
.vt-result {
  border: 2px solid var(--color-warning);
  background: color-mix(
    in oklab,
    var(--color-warning) 12%,
    var(--color-base-100)
  );
}
</style>
