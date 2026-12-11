<template>
  <div class="delve-table" data-testid="dh-v6-table">
    <section class="table-zone dungeon-zone" data-testid="dh-dungeon-piles">
      <h3>Dungeon · defeat with attack / explore with guard</h3>
      <div class="pile-row">
        <button
          v-for="(pile, index) in dungeon"
          :key="index"
          type="button"
          class="table-card"
          :disabled="disabled || !pile.id || !legal(pile.type, pile.id)"
          :aria-label="pile.name + ' · ' + pile.detail"
          @click="pile.id && send(pile.type, pile.id)"
        >
          <img v-if="pile.art" :src="pile.art" alt="" />
          <span class="pile-count">{{ pile.count }} left</span>
          <span class="plate"
            ><strong>{{ pile.name }}</strong
            ><small>{{ pile.detail }}</small></span
          >
        </button>
      </div>
    </section>
    <section class="table-zone merchant-zone" data-testid="dh-market-row">
      <h3>
        Merchant · buy with gold
        <small v-if="board.merchantPriority" data-testid="dh-merchant-priority">
          ·
          {{
            board.merchantPriority === board.actor
              ? 'Your first pick'
              : 'Trailing crew has first pick'
          }}
        </small>
        <small v-if="board.own?.pursuitSupply" data-testid="dh-pursuit-supply">
          · Catch-up supplies: +2 gold, +2 guard
        </small>
      </h3>
      <div class="merchant-row">
        <button
          v-for="item in board.market"
          :key="item.id"
          type="button"
          class="table-card"
          :disabled="disabled || !legal('buy', item.id)"
          :aria-label="'Buy ' + name(item.id) + ' · ' + item.cost + ' gold'"
          :title="name(item.id) + ' · ' + details(item.id, 1, item.renownBonus)"
          @click="send('buy', item.id)"
        >
          <img :src="image(item.id, 1)" alt="" />
          <span class="pile-count">{{ item.cost }}g</span>
          <span class="plate"
            ><strong>{{ name(item.id) }}</strong
            ><small
              >{{ item.stock === null ? 'Basic ∞' : item.stock + ' left'
              }}<template v-if="item.renownBonus">
                ·
                {{ (v6Card(item.id)?.renown ?? 0) + item.renownBonus }}
                renown</template
              ></small
            ></span
          >
        </button>
      </div>
    </section>
    <section class="table-zone hand-zone">
      <header class="hand-heading">
        <h3>Your hand · {{ board.own?.collection.length ?? 0 }}/15 cards</h3>
        <span
          >Draw {{ board.own?.drawCount ?? 0 }} · Discard
          {{ board.own?.discardCount ?? 0 }}</span
        >
      </header>
      <div
        class="hand-row"
        data-testid="dh-hand-row"
        :style="{
          '--cards': Math.max(1, Math.min(8, board.own?.hand.length ?? 0)),
        }"
      >
        <button
          v-for="card in board.own?.hand ?? []"
          :key="card.id"
          type="button"
          class="table-card hand-card"
          :class="{
            selected: selected === card.id,
            playable: legal('play', card.id),
          }"
          :aria-label="name(card.family, card.tier)"
          :aria-pressed="selected === card.id"
          @click="selected = card.id"
        >
          <img :src="image(card.family, card.tier)" alt="" />
          <span class="plate"
            ><strong>{{ name(card.family, card.tier) }}</strong
            ><small>{{
              details(card.family, card.tier, card.renownBonus)
            }}</small></span
          >
        </button>
        <p v-if="!board.own?.hand.length">No cards in hand.</p>
      </div>
      <div class="action-strip" data-testid="dh-v6-actions">
        <template v-if="board.own?.magicOffer.length">
          <strong>Choose a magic reward</strong>
          <div class="magic-reward-row" data-testid="dh-magic-rewards">
            <button
              v-for="id in board.own.magicOffer"
              :key="id"
              type="button"
              :disabled="disabled || !legal('magic', id)"
              :title="details(id, 1)"
              @click="send('magic', id)"
            >
              {{ name(id) }} ·
              {{ board.own.magicPrice ? board.own.magicPrice + 'g' : 'Free' }}
              <small>{{ details(id, 1) }}</small>
            </button>
          </div>
          <button
            type="button"
            :disabled="disabled || !legal('decline-magic')"
            @click="send('decline-magic')"
          >
            Decline
          </button>
        </template>
        <template v-if="chosen">
          <span class="selection-label">{{
            name(chosen.family, chosen.tier)
          }}</span>
          <button
            v-if="legal('play', chosen.id)"
            type="button"
            :disabled="disabled"
            @click="send('play', chosen.id)"
          >
            Play
          </button>
          <button
            v-if="legal('burn', chosen.id)"
            type="button"
            :disabled="disabled"
            @click="send('burn', chosen.id)"
          >
            Burn +{{ v6Card(chosen.family)?.burnGold }}g
          </button>
          <button
            v-if="legal('trash', chosen.id)"
            type="button"
            :disabled="disabled"
            @click="send('trash', chosen.id)"
          >
            {{
              board.own?.freeTrash || board.own?.trashGoldCost === 0
                ? 'Free trash'
                : 'Trash 1g'
            }}
          </button>
          <button
            v-if="legal('spell-trash', chosen.id)"
            type="button"
            :disabled="disabled"
            @click="send('spell-trash', chosen.id)"
          >
            Spell trash
          </button>
          <button
            v-if="legal('evolve', chosen.id)"
            type="button"
            :disabled="disabled"
            @click="send('evolve', chosen.id)"
          >
            Upgrade
          </button>
          <button type="button" @click="emit('inspect', chosen.family)">
            Card details
          </button>
        </template>
        <label v-if="manageCards.length" class="upgrade-label">
          {{ fullDeck ? 'Manage deck' : 'Upgrade deck' }}
          <select v-model="upgrade" data-testid="dh-deck-manage">
            <option value="">Choose card</option>
            <option v-for="card in manageCards" :key="card.id" :value="card.id">
              {{ name(card.family, card.tier) }}
            </option>
          </select>
        </label>
        <button
          v-if="upgrade && legal('evolve', upgrade)"
          type="button"
          :disabled="disabled"
          @click="send('evolve', upgrade)"
        >
          Upgrade selected
        </button>
        <button
          v-if="fullDeck && upgrade && legal('trash', upgrade)"
          type="button"
          :disabled="disabled"
          @click="send('trash', upgrade)"
        >
          {{
            board.own?.freeTrash || board.own?.trashGoldCost === 0
              ? 'Free trash selected'
              : 'Trash selected 1g'
          }}
        </button>
        <label v-if="wildcardMoves.length" class="upgrade-label">
          Wildcard
          <select v-model="wildcardMove" data-testid="dh-wildcard-choice">
            <option value="">Choose trick</option>
            <option
              v-for="move in wildcardMoves"
              :key="move.type + ':' + move.id"
              :value="move.type + ':' + move.id"
            >
              {{
                move.type === 'claim-monster'
                  ? 'Claim ' +
                    (board.monsters.find((enemy) => enemy.id === move.id)
                      ?.name ?? move.id)
                  : 'Steal 1g from crew ' +
                    (board.players.findIndex(
                      (player) => player.id === move.id,
                    ) +
                      1)
              }}
            </option>
          </select>
        </label>
        <button
          v-if="chosenWildcard"
          type="button"
          :disabled="disabled"
          @click="send(chosenWildcard.type, chosenWildcard.id)"
        >
          Use trick
        </button>
        <button
          class="end-turn"
          type="button"
          :disabled="disabled || !legal('end')"
          @click="send('end')"
        >
          End turn
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type {
  DelveCommand,
  competitiveRulesFor,
} from '~/utils/deepheart/deckbuilding/competitiveDelve'
import type { CardTier } from '~/utils/deepheart/deckbuilding/deckEngine'
import {
  V6_PLAYABLE_FAMILIES,
  v6Card,
} from '~/utils/deepheart/deckbuilding/v6Crew'
import { v6SpecialText } from '~/utils/deepheart/deckbuilding/v6Catalog'
import { deepheartArtSrc as art } from '~/utils/deepheart/renderedArt'
import { trophyRenown } from '~/utils/deepheart/deckbuilding/delveCatalog'

type Board = ReturnType<ReturnType<typeof competitiveRulesFor>['playerView']>
const props = defineProps<{
  board: Board
  commands: DelveCommand[]
  disabled: boolean
}>()
const emit = defineEmits<{
  command: [command: DelveCommand]
  inspect: [family: string]
}>()
const selected = ref<string | null>(null)
const upgrade = ref('')
const wildcardMove = ref('')
const wildcardMoves = computed(() =>
  props.commands.flatMap((move) =>
    move.type === 'claim-monster' || move.type === 'steal-gold' ? [move] : [],
  ),
)
const chosenWildcard = computed(() =>
  wildcardMoves.value.find(
    (move) => move.type + ':' + move.id === wildcardMove.value,
  ),
)
watch(chosenWildcard, (move) => {
  if (!move) wildcardMove.value = ''
})
const chosen = computed(() =>
  props.board.own?.hand.find((card) => card.id === selected.value),
)
watch(chosen, (card) => {
  if (!card) selected.value = null
})
const fullDeck = computed(() => (props.board.own?.collection.length ?? 0) >= 15)
const manageCards = computed(
  () =>
    props.board.own?.collection.filter(
      (card) =>
        legal('evolve', card.id) || (fullDeck.value && legal('trash', card.id)),
    ) ?? [],
)
watch(manageCards, (cards) => {
  if (!cards.some((card) => card.id === upgrade.value)) upgrade.value = ''
})
function legal(type: DelveCommand['type'], id?: string) {
  return props.commands.some(
    (command) =>
      command.type === type &&
      (id === undefined
        ? !('id' in command)
        : 'id' in command && command.id === id),
  )
}
function send(type: DelveCommand['type'], id?: string) {
  const command = props.commands.find(
    (command) =>
      command.type === type &&
      (id === undefined
        ? !('id' in command)
        : 'id' in command && command.id === id),
  )
  if (command && !props.disabled) emit('command', command)
}
const face = (id: string, tier: CardTier) =>
  V6_PLAYABLE_FAMILIES.find((family) => family.id === id)?.tiers[tier - 1]
const name = (id: string, tier: CardTier = 1) => face(id, tier)?.name ?? id
const image = (id: string, tier: CardTier) =>
  art(face(id, tier)?.artKey ?? 'deckbuilding/cards/player-back')
function details(id: string, tier: CardTier, renownBonus = 0) {
  const definition = v6Card(id)
  return [
    ...(face(id, tier)?.effects.map(
      (effect) => '+' + effect.amount + ' ' + effect.resource,
    ) ?? []),
    v6SpecialText(definition),
    definition?.magic?.effect.replaceAll('-', ' '),
    definition?.renown
      ? definition.renown + renownBonus + ' renown'
      : trophyRenown(id)
        ? trophyRenown(id) + renownBonus + ' renown'
        : '',
  ]
    .filter(Boolean)
    .join(' · ')
}
const dungeon = computed(() =>
  (props.board.dungeonFronts ?? []).map((pile) => {
    const enemy = props.board.monsters.find((enemy) => enemy.id === pile.id)
    const room = props.board.rooms.find((room) => room.id === pile.id)
    return {
      ...pile,
      type: enemy ? ('fight' as const) : ('room' as const),
      name: enemy?.name ?? room?.name ?? 'Cleared',
      detail: enemy
        ? enemy.hp +
          ' attack' +
          (enemy.guardPerMissingAttack
            ? ' (or ' +
              enemy.guardPerMissingAttack +
              ' guard per missing attack)'
            : '') +
          ' · ' +
          enemy.renown +
          ' renown' +
          (enemy.claimedBy
            ? enemy.claimedBy === props.board.actor
              ? ' · your claim'
              : ' · claimed (+2)'
            : '')
        : room
          ? room.guard +
            ' guard' +
            ('goldPerMissingGuard' in room && room.goldPerMissingGuard
              ? ' (or ' + room.goldPerMissingGuard + 'g per missing guard)'
              : '') +
            ' · ' +
            ('effect' in room ? room.effect.replaceAll('-', ' ') : 'explore')
          : 'Empty pile',
      art: enemy
        ? (art('enemy:' + enemy.id) ?? art('boss-plate:' + enemy.id))
        : room && 'artKey' in room
          ? art(room.artKey)
          : undefined,
    }
  }),
)
</script>

<style scoped>
.delve-table {
  flex: 1;
  display: grid;
  grid-template-rows: minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.3fr);
  min-height: 0;
  min-width: 0;
  gap: 0.3rem;
  width: 100%;
  text-align: left;
}
.table-zone {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  min-height: 0;
  min-width: 0;
  gap: 0.15rem;
}
.table-zone h3 {
  font-size: clamp(0.65rem, 1.6cqw, 0.9rem);
  font-weight: 700;
  color: #ffe1a3;
}
.pile-row,
.merchant-row,
.hand-row {
  display: grid;
  min-height: 0;
  min-width: 0;
  gap: 0.2rem;
  justify-items: center;
}
.pile-row {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.merchant-row {
  grid-template-columns: repeat(7, minmax(0, 1fr));
}
.hand-row {
  grid-template-columns: repeat(var(--cards), minmax(0, 1fr));
  grid-auto-rows: minmax(0, 1fr);
}
.table-card {
  position: relative;
  width: 100%;
  max-width: 11rem;
  height: 100%;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  background: #31212d;
  border: 1px solid #95734d;
  border-radius: 0.25rem;
  text-align: center;
}
.table-card:disabled {
  cursor: default;
  border-color: #5f4b40;
}
.table-card:disabled img {
  opacity: 0.65;
}
.table-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 28%;
}
.plate {
  position: absolute;
  inset: auto 0 0;
  display: grid;
  background: #170f1ce8;
  padding: 0.12rem;
  line-height: 1.12;
  font-size: clamp(0.54rem, 1.25cqw, 0.76rem);
  overflow-wrap: anywhere;
}
.plate small {
  font-size: inherit;
  opacity: 0.9;
}
.pile-count {
  position: absolute;
  top: 0;
  right: 0;
  padding: 0.1rem 0.2rem;
  background: #170f1ce8;
  font-size: clamp(0.55rem, 1.3cqw, 0.8rem);
}
.hand-zone {
  grid-template-rows: auto minmax(0, 1fr) auto;
}
.hand-heading {
  display: flex;
  justify-content: space-between;
  gap: 0.3rem;
  align-items: center;
  font-size: clamp(0.6rem, 1.4cqw, 0.85rem);
}
.hand-card.playable {
  border-color: #eed094;
}
.hand-card.selected {
  outline: 2px solid #ffdf93;
  outline-offset: -2px;
}
.action-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.2rem;
  font-size: clamp(0.63rem, 1.4cqw, 0.85rem);
}
.action-strip button,
.action-strip select {
  background: #30232e;
  border: 1px solid #95734d;
  color: #fff3d6;
  border-radius: 0.25rem;
  padding: 0.25rem 0.4rem;
}
.magic-reward-row {
  display: flex;
  flex: 1 1 100%;
  gap: 0.25rem;
}
.magic-reward-row button {
  flex: 1;
  min-width: 0;
}
.magic-reward-row small {
  display: block;
  font-size: 0.85em;
}
.action-strip button:disabled {
  opacity: 0.45;
}
.action-strip .end-turn {
  margin-left: auto;
  background: #6d4b24;
  font-weight: 700;
}
.upgrade-label {
  display: flex;
  gap: 0.2rem;
  align-items: center;
}
.upgrade-label select {
  max-width: 9rem;
}
@container (max-width: 520px) {
  .merchant-row {
    grid-template-columns: repeat(7, minmax(0, 1fr));
  }
  .merchant-row .plate small {
    display: none;
  }
  .hand-row {
    grid-template-columns: repeat(min(5, var(--cards)), minmax(0, 1fr));
  }
  .hand-card .plate small {
    display: none;
  }
}
</style>
