<template>
  <superfamous-box
    v-if="game.active"
    :title="title"
    tone="accent"
    data-testid="superfamous-match-board"
  >
    <div class="@container">
      <p>
        <span class="font-bold">
          {{ tokenCount(game.tokens) }} this round,
          <span class="text-error">{{ Math.max(0, game.left) }}</span>
          left.
        </span>
        Leftover tokens work the Day Job for a Credit each. Plot Armor adds 2 to
        a showdown and comes back if nobody else shows up.
      </p>
      <p class="opacity-80">{{ power }}</p>

      <ul
        class="mt-2 grid grid-cols-1 gap-2 @min-[40rem]:grid-cols-2 @min-[68rem]:grid-cols-3"
      >
        <li v-for="card in game.cards" :key="card.id" class="min-w-0">
          <superfamous-match-card :card="card">
            <p v-if="brings(card.id)" class="text-primary">
              {{ brings(card.id) }}
            </p>
            <div class="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1">
              <span class="flex items-center gap-1">
                <button
                  type="button"
                  class="btn btn-square btn-xs"
                  :disabled="!game.bid.tokens[card.id]"
                  :aria-label="'Fewer tokens on ' + card.title"
                  @click="game.addTokens(card.id, -1)"
                >
                  −
                </button>
                <span
                  class="w-16 text-center font-bold"
                  :data-testid="'superfamous-tokens-' + card.id"
                >
                  {{ tokenCount(game.bid.tokens[card.id] ?? 0) }}
                </span>
                <button
                  type="button"
                  class="btn btn-square btn-xs btn-primary"
                  :disabled="
                    game.left < (game.bid.tokens[card.id] ? 1 : card.min)
                  "
                  :aria-label="'More tokens on ' + card.title"
                  :data-testid="'superfamous-more-' + card.id"
                  @click="game.addTokens(card.id, 1)"
                >
                  +
                </button>
              </span>
              <span class="flex items-center gap-1">
                <button
                  type="button"
                  class="btn btn-square btn-xs"
                  :disabled="!game.bid.armor[card.id]"
                  :aria-label="'Less Plot Armor on ' + card.title"
                  @click="game.addArmor(card.id, -1)"
                >
                  −
                </button>
                <span class="w-14 text-center">
                  {{ game.bid.armor[card.id] ?? 0 }} armor
                </span>
                <button
                  type="button"
                  class="btn btn-square btn-xs"
                  :disabled="!game.bid.tokens[card.id] || game.armorLeft < 1"
                  :aria-label="'More Plot Armor on ' + card.title"
                  @click="game.addArmor(card.id, 1)"
                >
                  +
                </button>
              </span>
            </div>
          </superfamous-match-card>
        </li>
      </ul>

      <div class="mt-2 border border-base-300 p-2">
        <p class="font-bold">
          Relationships · {{ game.rizzLeft }} unspent Rizz points
        </p>
        <p class="text-xs opacity-75">
          Invest once per Rizz point. Level 2 costs 1, level 3 costs 3 total.
          New upgrades take effect when bids resolve.
        </p>
        <div
          v-for="face in upgradeable"
          :key="face.role"
          class="mt-1 flex flex-wrap items-center gap-1"
        >
          <button
            type="button"
            class="btn btn-square btn-xs"
            :disabled="!(game.bid.rolePoints[face.role] ?? 0)"
            :aria-label="'Remove pending point from ' + face.name"
            @click="game.addRolePoint(face.role, -1)"
          >
            −
          </button>
          <span class="min-w-0 flex-1">
            {{ face.name }} · Lv
            {{
              relationshipLevel(
                face.points + (game.bid.rolePoints[face.role] ?? 0),
              )
            }}
            · {{ face.points + (game.bid.rolePoints[face.role] ?? 0) }}/3
          </span>
          <button
            type="button"
            class="btn btn-square btn-xs btn-accent"
            :disabled="
              game.rizzLeft < 1 ||
              face.points + (game.bid.rolePoints[face.role] ?? 0) >= 3
            "
            :aria-label="'Invest Rizz in ' + face.name"
            :data-testid="'superfamous-rizz-' + face.role"
            @click="game.addRolePoint(face.role, 1)"
          >
            +
          </button>
          <p class="w-full text-xs opacity-75">{{ face.reinforced }}</p>
        </div>
      </div>

      <div class="mt-2 flex flex-wrap items-center gap-2">
        <span class="flex items-center gap-1">
          <button
            type="button"
            class="btn btn-square btn-xs"
            :disabled="!game.bid.buyArmor"
            aria-label="Buy less Plot Armor"
            @click="game.buyArmor(-1)"
          >
            −
          </button>
          <span>Buy {{ game.bid.buyArmor }} Plot Armor</span>
          <button
            type="button"
            class="btn btn-square btn-xs"
            :disabled="
              (game.active.credits ?? 0) < (game.bid.buyArmor + 1) * price
            "
            aria-label="Buy more Plot Armor"
            @click="game.buyArmor(1)"
          >
            +
          </button>
          <span class="opacity-70">{{ price }} Credits each</span>
        </span>
      </div>
      <p v-if="game.bidError" class="mt-2 font-bold text-error" role="alert">
        {{ game.bidError }}
      </p>
      <button
        type="button"
        class="btn mt-2 btn-sm btn-accent"
        :disabled="Boolean(game.bidError)"
        data-testid="superfamous-seal"
        @click="game.seal()"
      >
        Seal bid
      </button>
    </div>
  </superfamous-box>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { SF_ARMOR_PRICE, sfRelationshipLevel } from '~/utils/superfamous/match'
import {
  sfSeatPower,
  sfSeatRoles,
  sfTokenCount,
} from '~/utils/superfamous/matchView'

const game = useSuperfamousMatchStore()
const relationshipLevel = sfRelationshipLevel
const price = SF_ARMOR_PRICE
const tokenCount = sfTokenCount
const title = computed(() =>
  game.active
    ? 'Seal your bid, ' +
      game.active.name +
      (game.hotseat ? ' (' + game.activePlayer + ')' : '')
    : '',
)
const power = computed(() =>
  game.active ? 'Your power: ' + sfSeatPower(game.active) : '',
)
const upgradeable = computed(() =>
  game.active
    ? sfSeatRoles(game.active).filter(
        (face) => face.signature && face.level < 3,
      )
    : [],
)

function brings(id: string): string {
  const edge = game.edge(id)
  if (!edge) return ''
  const parts: string[] = []
  if (edge.level) parts.push('level ' + edge.level)
  if (edge.bonus) parts.push('bonus ' + edge.bonus)
  if (edge.dice > 1) parts.push(edge.dice + ' dice')
  const line = parts.length ? 'You bring ' + parts.join(', ') + '.' : ''
  return edge.rival
    ? (line + ' Your Nemesis may be waiting here.').trim()
    : line
}
</script>
