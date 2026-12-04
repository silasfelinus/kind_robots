<template>
  <section
    v-if="game.match"
    class="@container shrink-0"
    data-testid="superfamous-match-seats"
  >
    <div class="sf-rail">
      <p class="flex items-center gap-2">
        <span class="sf-caps">{{
          game.match.round ? 'Round' : 'The deal'
        }}</span>
        <span
          v-if="game.match.round"
          class="sf-track"
          role="img"
          :aria-label="'Round ' + game.match.round + ' of ' + rounds"
        >
          <span
            v-for="n in rounds"
            :key="n"
            class="sf-pip"
            :class="{
              'is-on': n <= game.match.round,
              'is-now': n === game.match.round,
            }"
          ></span>
        </span>
      </p>
      <p class="flex items-center gap-2" data-testid="superfamous-doom">
        <span class="sf-caps">Doom</span>
        <span class="sf-count">{{ game.match.doom }}</span>
        <span class="sf-track hidden @min-[34rem]:flex" aria-hidden="true">
          <span
            v-for="n in doomPips"
            :key="n"
            class="sf-doom"
            :class="{ 'is-on': n <= game.match.doom }"
          ></span>
        </span>
      </p>
      <p v-if="villain" class="flex min-w-0 items-center gap-2">
        <span class="sf-medal is-villain w-7">
          <img v-if="villain.art" :src="villain.art" alt="" />
        </span>
        <span class="hidden min-w-0 @min-[34rem]:block">
          <span class="sf-caps block">Grand Villain</span>
          <span class="sf-display sf-t-sm block truncate">
            {{ villain.name }}
          </span>
        </span>
      </p>
      <button
        type="button"
        class="sf-ghost ml-auto"
        data-testid="superfamous-leave"
        @click="game.abandon()"
      >
        Leave
      </button>
    </div>

    <ul
      class="grid gap-1.5 px-2 pt-1.5"
      :style="{
        gridTemplateColumns: 'repeat(' + seats.length + ', minmax(0, 1fr))',
      }"
    >
      <li
        v-for="seat in seats"
        :key="seat.index"
        class="sf-seat @container min-w-0"
        :class="{ 'is-turn': seat.index === game.activeIndex }"
        :style="seat.tone"
        :data-testid="'superfamous-seat-' + seat.index"
      >
        <button
          type="button"
          class="flex w-full min-w-0 items-center gap-2 p-1 text-left @min-[12rem]:p-1.5"
          :aria-expanded="peek === seat.index"
          :aria-label="'Details for ' + seat.name"
          @click="peek = peek === seat.index ? -1 : seat.index"
        >
          <span class="relative shrink-0">
            <span class="sf-medal w-9 @min-[12rem]:w-12">
              <img v-if="seat.art" :src="seat.art" alt="" />
            </span>
            <span
              v-if="seat.sealed"
              class="sf-rosette absolute -right-1 -bottom-1"
              title="Bid sealed"
            >
              <span class="sr-only">Bid sealed</span>
            </span>
          </span>
          <span class="min-w-0 flex-1 overflow-hidden">
            <span class="flex min-w-0 items-baseline gap-1.5">
              <span class="sf-display sf-t-sm truncate">{{ seat.name }}</span>
              <span v-if="seat.player" class="sf-caps shrink-0">
                {{ seat.player }}
              </span>
            </span>
            <span class="flex min-w-0 items-center gap-2">
              <span
                class="sf-fame sf-t-md"
                :aria-label="seat.renown + ' Renown'"
              >
                {{ seat.renown }}
              </span>
              <span
                class="sf-tier hidden truncate @min-[12rem]:inline"
                :class="'is-' + seat.tier"
              >
                {{ seat.tierName }}
              </span>
            </span>
          </span>
          <span
            class="hidden shrink-0 items-center gap-2 @min-[17rem]:flex"
            aria-hidden="true"
          >
            <span class="flex items-center gap-1">
              <span class="sf-shield"></span>
              <span class="sf-count">{{ seat.armor }}</span>
            </span>
            <span class="flex items-center gap-1">
              <span class="sf-coin">¢</span>
              <span class="sf-count">{{ seat.credits }}</span>
            </span>
            <span class="hidden items-center gap-1 @min-[23rem]:flex">
              <span
                v-for="face in seat.roles"
                :key="face.role"
                class="sf-medal w-6"
                :class="
                  face.signature ? (face.strong ? 'is-strong' : '') : 'is-open'
                "
              >
                <img v-if="face.art" :src="face.art" alt="" />
              </span>
            </span>
          </span>
        </button>
      </li>
    </ul>

    <div
      v-if="open"
      class="sf-panel sf-t-xs mx-2 mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 px-2 py-1.5"
      :style="open.tone"
      data-testid="superfamous-seat-details"
    >
      <p class="flex min-w-0 flex-wrap items-baseline gap-x-2">
        <span class="sf-display sf-t-sm">{{ open.name }}</span>
        <span class="sf-dim">
          {{ open.formName }} ·
          <span class="sf-tier" :class="'is-' + open.tier">
            {{ open.tierName }}
          </span>
        </span>
      </p>
      <p class="flex items-center gap-3">
        <span class="flex items-center gap-1">
          <span class="sf-shield"></span>
          {{ open.armor }} Plot Armor
        </span>
        <span class="flex items-center gap-1">
          <span class="sf-coin">¢</span>
          {{ open.credits }} Credits
        </span>
        <span v-if="open.grudges">{{ grudges }}</span>
      </p>
      <p v-if="open.levels.length" class="flex flex-wrap items-center gap-2">
        <span
          v-for="level in open.levels"
          :key="level.id"
          class="flex items-center gap-1"
        >
          <span class="sf-gem" :data-attribute="level.id">
            <span aria-hidden="true">{{ icons[level.id] }}</span>
          </span>
          {{ level.name }} {{ level.level }}
        </span>
      </p>
      <ul class="flex flex-wrap gap-x-3 gap-y-1" aria-label="Top Friends">
        <li
          v-for="face in open.roles"
          :key="face.role"
          class="flex min-w-0 items-center gap-1.5"
          :title="face.signature ? face.effect : ''"
        >
          <span
            class="sf-medal w-6"
            :class="
              face.signature ? (face.strong ? 'is-strong' : '') : 'is-open'
            "
          >
            <img v-if="face.art" :src="face.art" alt="" />
          </span>
          <span class="min-w-0 truncate">
            <span class="sf-caps">{{ face.label }}</span>
            {{ face.signature ? face.name : 'open' }}
            <span v-if="face.signature"> · Lv {{ face.level }}</span>
          </span>
        </li>
      </ul>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSuperfamousMatchStore } from '~/stores/superfamousMatchStore'
import { sfNpc, sfPortrait } from '~/utils/superfamous/deck'
import { SF_ROUNDS } from '~/utils/superfamous/match'
import {
  SF_ATTRIBUTE_ICONS,
  sfCount,
  sfSeatFace,
  type SfSeatFace,
} from '~/utils/superfamous/matchView'

const game = useSuperfamousMatchStore()
const rounds = SF_ROUNDS
const icons = SF_ATTRIBUTE_ICONS
const peek = ref(-1)
const doomPips = computed(() => Math.max(10, game.match?.doom ?? 0))
const villain = computed(() => {
  const signature = game.match?.villain
  if (!signature) return null
  return {
    name: sfNpc(signature).villainAlias,
    art: sfPortrait(signature, 'villain'),
  }
})
const seats = computed(() => {
  const match = game.match
  if (!match) return []
  return match.seats
    .map((_, index) => sfSeatFace(match, index))
    .filter((seat): seat is SfSeatFace => seat !== null)
})
const open = computed(
  () => seats.value.find((seat) => seat.index === peek.value) ?? null,
)
const grudges = computed(() =>
  sfCount(open.value?.grudges ?? 0, 'Grudge', 'Grudges'),
)
</script>
