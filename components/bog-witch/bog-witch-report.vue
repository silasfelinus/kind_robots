<template>
  <BogWitchSheet
    v-if="store.report"
    paper
    :title="title"
    wide
    keep-open
    data-testid="bog-report"
  >
    <ol class="grid gap-2 sm:grid-cols-2">
      <li
        v-for="account in ranked"
        :key="account.seat"
        class="bog-account p-2 text-[0.95rem]"
        :class="{ 'bog-account-won': isWinner(account.seat) }"
      >
        <p class="flex items-baseline justify-between gap-2 text-base">
          <b class="bog-letters truncate text-lg"
            ><BogWitchIcon
              v-if="isWinner(account.seat)"
              name="crown"
              class="mr-1 inline-block align-middle"
            />{{ store.names[account.seat]
            }}<span v-if="isWinner(account.seat)"> — winner</span></b
          >
          <span class="shrink-0">
            <b>{{ account.total }}</b> Renown
          </span>
        </p>
        <p class="leading-snug opacity-80">
          {{
            account.burst && account.harvest === null
              ? 'Bogburst. Lost the lot.'
              : `Kept ${account.harvest ?? 0} ingredient${account.harvest === 1 ? '' : 's'}.`
          }}
          <template v-if="account.claimed.length > 0">
            Claimed {{ account.claimed.map(nameOf).join(' and ') }}.
          </template>
        </p>
        <p v-if="account.hexed" class="leading-snug text-warning">
          {{ store.names[account.hexed.by] }} played
          {{ nameOf(account.hexed.card) }} here{{
            account.hexed.blocked ? ', and it bounced off' : ''
          }}.
        </p>
        <ul class="mt-1">
          <li
            v-for="line in account.lines"
            :key="line.label"
            class="flex justify-between gap-2"
          >
            <span class="truncate">{{ line.label }}</span>
            <span class="shrink-0 font-bold">{{
              line.amount > 0 ? `+${line.amount}` : line.amount
            }}</span>
          </li>
        </ul>
      </li>
    </ol>
    <template #actions>
      <template v-if="store.report.final">
        <button
          type="button"
          class="bog-sign bog-sign-moss flex-1"
          data-testid="bog-again"
          @click="$emit('again')"
        >
          Another round
        </button>
        <button
          type="button"
          class="bog-sign bog-sign-wood flex-1"
          @click="$emit('home')"
        >
          Front page
        </button>
      </template>
      <button
        v-else
        type="button"
        class="bog-sign bog-sign-moss flex-1"
        data-testid="bog-onward"
        @click="store.onward()"
      >
        {{
          store.match?.night === store.match?.rules.nights
            ? 'On to the Great Bog Sabbath'
            : `On to night ${store.match?.night}`
        }}
      </button>
    </template>
  </BogWitchSheet>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBogWitchStore } from '~/stores/bogWitchStore'
import { cardOf } from '~/utils/bogWitch/cards'

defineEmits<{ again: []; home: [] }>()
const store = useBogWitchStore()
const nameOf = (id: string) => cardOf(id).name
const winners = computed(() => store.match?.winners ?? [])
const isWinner = (seat: number) =>
  Boolean(store.report?.final) && winners.value.includes(seat)
const ranked = computed(() =>
  [...(store.report?.accounts ?? [])].sort((a, b) => b.total - a.total),
)
const title = computed(() => {
  if (!store.report) return ''
  if (!store.report.final)
    return store.match?.night === store.match?.rules.nights
      ? 'The Sabbath is next. Everything brewed counts double.'
      : `Night ${store.report.night} is over`
  if (winners.value.length > 1)
    return `${winners.value.map((seat) => store.names[seat]).join(' and ')} share the crown`
  return winners.value[0] === 0
    ? 'You are Her Most Moist Majesty'
    : `${store.names[winners.value[0] ?? 0]} is Her Most Moist Majesty`
})
</script>

<style scoped>
.bog-account {
  border-bottom: 1.5px dashed
    color-mix(in oklab, var(--color-base-content) 40%, transparent);
}
.bog-account-won {
  background: color-mix(in oklab, var(--color-warning) 18%, transparent);
}
</style>
