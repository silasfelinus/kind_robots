<template>
  <section
    v-if="battle"
    class="flex h-full min-h-0 flex-col gap-2 p-2"
    data-testid="villain-tactics-board"
  >
    <villain-tactics-leader-bar :state="battle.sides.rival" side="rival" />

    <div
      class="relative grid min-h-0 flex-1 grid-cols-5 gap-1 rounded-2xl bg-base-300/60 p-1"
    >
      <div
        v-for="lane in lanes"
        :key="lane"
        class="flex min-h-0 flex-col gap-1"
      >
        <div
          class="flex min-h-0 flex-1 items-start justify-center rounded-xl border border-dashed border-error/30 bg-error/5 p-0.5"
        >
          <villain-tactics-unit
            v-if="battle.sides.rival.lanes[lane]"
            :unit="battle.sides.rival.lanes[lane]!"
            :struck="struckLanes.rival.has(lane)"
          />
        </div>
        <button
          type="button"
          class="flex min-h-0 flex-1 items-end justify-center rounded-xl border-2 p-0.5 transition"
          :class="
            store.selectedCard !== null && store.yourTurn
              ? 'border-accent bg-accent/10 hover:bg-accent/20'
              : 'border-dashed border-primary/30 bg-primary/5'
          "
          :aria-label="`Play into lane ${lane + 1}`"
          :disabled="store.selectedCard === null || !store.yourTurn"
          data-testid="villain-tactics-lane"
          @click="store.playToLane(lane)"
        >
          <villain-tactics-unit
            v-if="battle.sides.player.lanes[lane]"
            :unit="battle.sides.player.lanes[lane]!"
            :struck="struckLanes.player.has(lane)"
          />
        </button>
      </div>

      <div
        v-if="battle.winner"
        class="absolute inset-0 grid place-items-center rounded-2xl bg-base-300/85 p-4 text-center"
        role="status"
      >
        <div class="max-w-sm space-y-3">
          <img
            v-if="winnerArt"
            :src="winnerArt"
            alt=""
            class="mx-auto aspect-square w-36 rounded-2xl object-cover object-top shadow-xl"
          />
          <p class="text-3xl font-black">{{ resultTitle }}</p>
          <p class="text-sm opacity-80">{{ resultLine }}</p>
          <div class="flex justify-center gap-2">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              @click="rematch"
            >
              Rematch
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              @click="store.open('versus')"
            >
              New matchup
            </button>
          </div>
        </div>
      </div>
    </div>

    <villain-tactics-leader-bar :state="battle.sides.player" side="player" />

    <div class="flex flex-wrap items-center gap-2 text-xs">
      <span class="badge badge-sm">Round {{ battle.round }}</span>
      <span
        class="badge badge-sm"
        :class="store.yourTurn ? 'badge-accent' : ''"
      >
        {{ turnLabel }}
      </span>
      <span
        class="order-last min-w-0 basis-full truncate opacity-75 sm:order-none sm:flex-1 sm:basis-auto"
        aria-live="polite"
      >
        {{ store.message || lastLog }}
      </span>
      <button
        type="button"
        class="btn btn-primary btn-sm ml-auto"
        :disabled="!store.yourTurn"
        data-testid="villain-tactics-end-turn"
        @click="store.endTurn()"
      >
        Strike &amp; end turn
      </button>
    </div>

    <div
      class="kr-scroll grid h-44 shrink-0 auto-cols-[7.5rem] grid-flow-col gap-2 overflow-x-auto pb-1 pt-2 sm:h-52 sm:auto-cols-[9rem]"
      aria-label="Your hand"
    >
      <villain-tactics-card
        v-for="(id, index) in battle.sides.player.hand"
        :key="`${id}-${index}`"
        :card="battle.cards[id]!"
        :level="vtLevel(battle, 'player', id)"
        :selected="store.selectedCard === index"
        :disabled="!store.yourTurn"
        @click="store.selectCard(index)"
      />
      <p
        v-if="!battle.sides.player.hand.length"
        class="self-center text-sm opacity-60"
      >
        {{ store.cpuThinking ? 'Your rival is moving…' : 'Hand spent.' }}
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useVillainTacticsStore } from '~/stores/villainTacticsStore'
import { vtLevel, VT_LANES } from '~/utils/villainTactics/battle'

const store = useVillainTacticsStore()
const battle = computed(() => store.battle)
const lanes = Array.from({ length: VT_LANES }, (_, i) => i)

const struckLanes = computed(() => {
  const hits = { player: new Set<number>(), rival: new Set<number>() }
  for (const strike of battle.value?.strikes ?? [])
    hits[strike.side === 'player' ? 'rival' : 'player'].add(strike.lane)
  return hits
})

const turnLabel = computed(() => {
  if (!battle.value) return ''
  if (store.cpuThinking || battle.value.turn === 'rival') return 'Rival turn'
  return `Your turn · ${battle.value.playsLeft} play${battle.value.playsLeft === 1 ? '' : 's'}`
})

const lastLog = computed(() => {
  const log = battle.value?.log ?? []
  return log[log.length - 1] ?? 'Pick a card, then a lane.'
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
  if (!battle.value) return ''
  const you = battle.value.sides.player.lead.alias
  const them = battle.value.sides.rival.lead.alias
  if (battle.value.winner === 'player')
    return `${you} and ${battle.value.sides.player.partner.alias} carry the day over ${them}.`
  if (battle.value.winner === 'rival')
    return `${them} wins this round. Every villain is a hero in their own story.`
  return 'Both corners are still standing when the bell rings.'
})

function rematch() {
  if (store.matchup) store.startBattle(store.matchup)
}
</script>
