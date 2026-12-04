<template>
  <section
    v-if="game.match"
    class="@container border border-primary bg-base-100 text-xs"
    data-testid="superfamous-match-seats"
  >
    <p
      class="flex flex-wrap items-center gap-x-3 gap-y-0.5 bg-primary px-2 py-1 font-bold text-primary-content"
    >
      <span v-if="game.match.round">
        Round {{ game.match.round }} of {{ rounds }}
      </span>
      <span v-else>Choosing who to be</span>
      <span data-testid="superfamous-doom">Doom {{ game.match.doom }}</span>
      <span v-if="villain" class="min-w-0 truncate">
        Grand Villain: {{ villain.villainAlias }}
      </span>
    </p>
    <ul
      class="grid grid-cols-1 gap-1 p-1.5 @min-[28rem]:grid-cols-2 @min-[28rem]:gap-2 @min-[60rem]:grid-cols-4"
    >
      <li
        v-for="(seat, index) in seats"
        :key="index"
        class="min-w-0 border p-1"
        :class="
          index === game.activeIndex ? 'border-accent' : 'border-base-300'
        "
        :data-testid="'superfamous-seat-' + index"
      >
        <button
          type="button"
          class="flex w-full min-w-0 items-center gap-2 text-left"
          :aria-label="'Details for ' + seat.name"
          @click="peek = peek === index ? -1 : index"
        >
          <span
            class="block shrink-0 overflow-hidden bg-base-300"
            :class="seat.open ? 'size-12' : 'size-8 @min-[28rem]:size-12'"
          >
            <img
              v-if="seat.art"
              :src="seat.art"
              alt=""
              class="size-full object-cover object-top"
            />
          </span>
          <span class="min-w-0 flex-1">
            <span class="flex min-w-0 items-center gap-1">
              <span class="truncate font-black">{{ seat.name }}</span>
              <span
                v-if="seat.player"
                class="badge shrink-0 badge-xs badge-accent"
              >
                {{ seat.player }}
              </span>
              <span
                v-if="seat.sealed"
                class="badge shrink-0 badge-xs badge-success"
              >
                Bid sealed
              </span>
            </span>
            <span class="block truncate">
              <span class="font-bold text-error">{{ seat.renown }}</span>
              fans · {{ seat.form }} · {{ seat.tier }}
            </span>
          </span>
          <span
            class="shrink-0 opacity-60 @min-[28rem]:hidden"
            aria-hidden="true"
          >
            {{ seat.open ? '▴' : '▾' }}
          </span>
        </button>
        <div
          class="mt-1 flex-col gap-0.5"
          :class="seat.open ? 'flex' : 'hidden @min-[28rem]:flex'"
        >
          <p class="opacity-80">
            Plot Armor {{ seat.armor }} · Credits {{ seat.credits }}
            <template v-if="seat.grudges">
              · Grudges {{ seat.grudges }}
            </template>
          </p>
          <p v-if="seat.levels.length" class="flex flex-wrap gap-1">
            <span
              v-for="level in seat.levels"
              :key="level.id"
              class="badge badge-ghost badge-xs"
            >
              {{ level.name }} {{ level.level }}
            </span>
          </p>
          <ul
            class="flex flex-wrap gap-x-2 gap-y-0.5 text-[0.65rem]"
            aria-label="Top Friends"
          >
            <li
              v-for="face in seat.roles"
              :key="face.role"
              class="flex min-w-0 items-center gap-1"
              :title="face.signature ? face.effect : face.label + ': open'"
            >
              <span
                v-if="face.signature"
                class="block size-5 shrink-0 overflow-hidden border bg-base-300"
                :class="face.strong ? 'border-accent' : 'border-base-300'"
              >
                <img
                  v-if="face.art"
                  :src="face.art"
                  alt=""
                  class="size-full object-cover object-top"
                />
              </span>
              <span class="min-w-0 truncate">
                <span class="opacity-70">{{ face.label }}:</span>
                {{ face.signature ? face.name : 'open' }}
                <span v-if="face.signature" class="font-bold text-accent">
                  · Lv {{ face.level }}
                </span>
              </span>
            </li>
          </ul>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { sfNpc } from '~/utils/superfamous/deck'
import { SF_ROUNDS, sfTier } from '~/utils/superfamous/match'
import {
  SF_TIER_NAMES,
  sfSeatArt,
  sfSeatForm,
  sfSeatLevels,
  sfSeatPlayer,
  sfSeatRoles,
} from '~/utils/superfamous/matchView'

const game = useSuperfamousMatchStore()
const rounds = SF_ROUNDS
const peek = ref(-1)
const villain = computed(() =>
  game.match?.villain ? sfNpc(game.match.villain) : null,
)
const seats = computed(() => {
  const match = game.match
  if (!match) return []
  const lead =
    game.activeIndex >= 0
      ? game.activeIndex
      : match.seats.findIndex((seat) => seat.kind === 'human')
  return match.seats.map((seat, index) => {
    const player = sfSeatPlayer(match, index)
    return {
      name: seat.name,
      player: player === seat.name ? '' : player,
      art: sfSeatArt(seat),
      renown: seat.renown,
      form: sfSeatForm(seat),
      tier: SF_TIER_NAMES[sfTier(seat.morality)],
      armor: seat.armor,
      credits: seat.credits,
      grudges: seat.grudges,
      levels: sfSeatLevels(seat),
      roles: sfSeatRoles(seat),
      sealed: match.phase === 'bid' && Boolean(seat.bid),
      open: index === lead || index === peek.value,
    }
  })
})
</script>
