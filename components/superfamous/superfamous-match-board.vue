<template>
  <div
    v-if="game.active"
    class="flex min-h-0 flex-1 flex-col"
    data-testid="superfamous-match-board"
  >
    <div class="kr-scroll @container min-h-0 flex-1 overflow-y-auto p-2">
      <div class="flex min-h-full items-center justify-center">
        <ul
          class="sf-mat grid w-full grid-cols-3 gap-2 p-2 @min-[34rem]:grid-cols-[repeat(var(--mid),minmax(0,11.5rem))] @min-[34rem]:justify-center @min-[34rem]:gap-3 @min-[34rem]:p-3 @min-[56rem]:w-auto @min-[56rem]:max-w-full @min-[56rem]:grid-cols-[repeat(var(--cols),minmax(0,15rem))]"
          :style="matStyle(game.cards.length)"
        >
          <li v-for="card in game.cards" :key="card.id" class="min-w-0">
            <superfamous-match-card :card="card">
              <template v-if="game.inspect === card.id" #stamp>
                <span class="flex justify-center gap-3">
                  <button
                    type="button"
                    class="sf-add"
                    :style="tone"
                    :disabled="!game.canPlace(card.id)"
                    :aria-label="'Bid a token on ' + card.title"
                    :data-testid="'superfamous-more-' + card.id"
                    @click="game.addTokens(card.id, 1)"
                  >
                    <span class="sf-chip"></span>
                  </button>
                  <button
                    type="button"
                    class="sf-add"
                    :disabled="!game.canShield(card.id)"
                    :aria-label="'Add Plot Armor to ' + card.title"
                    :data-testid="'superfamous-shield-' + card.id"
                    @click="game.addArmor(card.id, 1)"
                  >
                    <span class="sf-shield"></span>
                  </button>
                </span>
              </template>
              <button
                v-if="game.bid.tokens[card.id]"
                type="button"
                class="sf-held"
                :style="tone"
                :aria-label="
                  tokenCount(game.bid.tokens[card.id] ?? 0) +
                  ' on ' +
                  card.title +
                  '. Take one back.'
                "
                :data-testid="'superfamous-less-' + card.id"
                @click="game.addTokens(card.id, -1)"
              >
                <span class="sf-stack flex">
                  <span
                    v-for="n in Math.min(game.bid.tokens[card.id] ?? 0, 4)"
                    :key="n"
                    class="sf-chip"
                  ></span>
                </span>
                <span :data-testid="'superfamous-tokens-' + card.id">
                  {{ game.bid.tokens[card.id] }}
                </span>
              </button>
              <button
                v-if="game.bid.armor[card.id]"
                type="button"
                class="sf-held"
                :aria-label="
                  game.bid.armor[card.id] +
                  ' Plot Armor on ' +
                  card.title +
                  '. Take one back.'
                "
                :data-testid="'superfamous-unshield-' + card.id"
                @click="game.addArmor(card.id, -1)"
              >
                <span class="sf-shield"></span>
                <span>{{ game.bid.armor[card.id] }}</span>
              </button>
            </superfamous-match-card>
          </li>
        </ul>
      </div>
    </div>

    <footer class="sf-tray @container shrink-0 px-2 py-1.5" :style="tone">
      <div
        class="grid items-stretch gap-1.5 @min-[56rem]:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto]"
      >
        <div class="sf-well min-w-0 px-2 py-1.5" aria-live="polite">
          <template v-if="game.looked">
            <p class="sf-caps truncate">{{ lookedKind }}</p>
            <h3 class="sf-display sf-t-md truncate">{{ game.looked.title }}</h3>
            <p class="sf-dim sf-t-xs line-clamp-2">{{ game.looked.text }}</p>
            <p class="sf-t-xs">
              <span class="sf-caps">Win</span>
              {{ game.looked.reward }}
              <template v-if="game.looked.runnerUp">
                <span class="sf-caps">2nd</span>
                {{ game.looked.runnerUp }}
              </template>
            </p>
            <p v-if="brings" class="sf-t-xs font-bold text-accent">
              {{ brings }}
            </p>
          </template>
          <template v-else>
            <p class="sf-caps truncate">{{ turn }}</p>
            <h3 class="sf-display sf-t-md truncate">
              Seal your bid, {{ game.active.name }}
            </h3>
            <p class="sf-dim sf-t-xs">
              Pick up a card, then put tokens and Plot Armor on it. Nobody sees
              your bid until every bid is sealed.
            </p>
            <p class="sf-t-xs line-clamp-2">
              <span class="sf-caps">Your power</span>
              {{ power }}
            </p>
          </template>
          <p class="sf-t-xs">
            <span class="sf-caps">Rizz</span>
            {{ game.rizzLeft }} unspent · Lv 2 at 1 point, Lv 3 at 3 total
          </p>
          <p
            v-if="game.bidError"
            class="sf-t-xs font-bold text-error"
            role="alert"
          >
            {{ game.bidError }}
          </p>
        </div>

        <div
          class="sf-well flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 px-2 py-1.5"
        >
          <p
            class="flex items-center gap-1.5"
            title="Tokens you leave here work the Day Job for a Credit each."
          >
            <img
              v-if="dayJobArt"
              :src="dayJobArt"
              alt="Day Job"
              class="size-8 rounded object-cover"
            />
            <span class="sf-stack flex">
              <span
                v-for="n in Math.max(0, game.left)"
                :key="n"
                class="sf-chip"
              ></span>
            </span>
            <span class="sf-count">{{ Math.max(0, game.left) }}</span>
            <span class="sf-caps">{{ chipsLabel }}</span>
          </p>
          <p
            class="flex items-center gap-1.5"
            title="Plot Armor adds 2 to a showdown and comes back if nobody else shows up."
          >
            <span class="sf-shield"></span>
            <span class="sf-count">{{ Math.max(0, game.armorLeft) }}</span>
            <span class="sf-caps">armor</span>
          </p>
          <p class="flex items-center gap-1.5">
            <span class="sf-coin">¢</span>
            <span class="sf-count">{{ coins }}</span>
            <button
              type="button"
              class="sf-ghost"
              :disabled="coins < price"
              aria-label="Buy more Plot Armor"
              data-testid="superfamous-buy-armor"
              @click="game.buyArmor(1)"
            >
              Buy armor · {{ price }}
            </button>
            <button
              v-if="game.bid.buyArmor"
              type="button"
              class="sf-ghost"
              aria-label="Buy less Plot Armor"
              @click="game.buyArmor(-1)"
            >
              Undo {{ game.bid.buyArmor }}
            </button>
          </p>
        </div>

        <div class="flex min-w-0 items-center justify-between gap-3">
          <ul class="flex items-start gap-2" aria-label="Top Friends">
            <li
              v-for="face in roles"
              :key="face.role"
              class="w-14 text-center @min-[56rem]:w-16"
            >
              <button
                v-if="face.signature"
                type="button"
                class="sf-piece relative block w-full"
                :disabled="game.rizzLeft < 1 || face.total >= 3"
                :aria-label="'Invest Rizz in ' + face.name"
                :title="face.reinforced"
                :data-testid="'superfamous-rizz-' + face.role"
                @click="game.addRolePoint(face.role, 1)"
              >
                <span
                  class="sf-medal mx-auto w-9"
                  :class="{ 'is-strong': face.total > 0 }"
                >
                  <img v-if="face.art" :src="face.art" alt="" />
                </span>
                <span class="sf-caps"
                  >Lv {{ relationshipLevel(face.total) }}</span
                >
              </button>
              <span v-else class="sf-medal is-open mx-auto w-9"></span>
              <span class="sf-caps mt-0.5 block tracking-[0.04em]">
                {{ face.short }}
              </span>
              <span v-if="face.signature" class="sf-t-xs"
                >{{ face.total }}/3</span
              >
              <button
                v-if="face.pending"
                type="button"
                class="sf-ghost sf-t-xs"
                :aria-label="'Undo Rizz point for ' + face.name"
                @click="game.addRolePoint(face.role, -1)"
              >
                Undo
              </button>
            </li>
          </ul>
          <button
            type="button"
            class="sf-marquee"
            :disabled="Boolean(game.bidError)"
            data-testid="superfamous-seal"
            @click="game.seal()"
          >
            Seal bid
          </button>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { sfAttributeLabel } from '~/utils/superfamous/effects'
import { SF_ARMOR_PRICE, sfRelationshipLevel } from '~/utils/superfamous/match'
import {
  SF_CARD_KIND_NAMES,
  sfMatStyle,
  sfSeatPower,
  sfSeatRoles,
  sfSeatTone,
  sfTokenCount,
} from '~/utils/superfamous/matchView'

const SHORT: Record<string, string> = {
  sidekick: 'Sidekick',
  love: 'Love',
  nemesis: 'Nemesis',
}

const game = useSuperfamousMatchStore()
const artStore = useSuperfamousArtStore()
const dayJobArt = computed(() => artStore.src('event-day-job'))
const relationshipLevel = sfRelationshipLevel
const price = SF_ARMOR_PRICE
const tokenCount = sfTokenCount
const matStyle = sfMatStyle
const tone = computed(() => sfSeatTone(game.activeIndex))
const turn = computed(() =>
  game.hotseat ? game.activePlayer + ', your turn' : 'Your turn',
)
const power = computed(() => (game.active ? sfSeatPower(game.active) : ''))
const coins = computed(
  () => (game.active?.credits ?? 0) - game.bid.buyArmor * price,
)
const chipsLabel = computed(() =>
  game.left === 1 ? 'token left' : 'tokens left',
)
const roles = computed(() =>
  game.active
    ? sfSeatRoles(game.active).map((face) => ({
        ...face,
        short: SHORT[face.role] ?? face.label,
        pending: game.bid.rolePoints[face.role] ?? 0,
        total: face.points + (game.bid.rolePoints[face.role] ?? 0),
      }))
    : [],
)
const lookedKind = computed(() => {
  const card = game.looked
  if (!card) return ''
  const parts = [SF_CARD_KIND_NAMES[card.kind]]
  if (card.attribute) parts.push(sfAttributeLabel(card.attribute))
  if (card.min > 1) parts.push(card.min + ' tokens to enter')
  return parts.join(' · ')
})
const brings = computed(() => {
  const card = game.looked
  const edge = card ? game.edge(card.id) : null
  if (!edge) return ''
  const parts: string[] = []
  if (edge.level) parts.push('level ' + edge.level)
  if (edge.bonus) parts.push('bonus ' + edge.bonus)
  if (edge.dice > 1) parts.push(edge.dice + ' dice')
  const line = parts.length ? 'You bring ' + parts.join(', ') + '.' : ''
  return edge.rival
    ? (line + ' Your Nemesis may be waiting here.').trim()
    : line
})
</script>
