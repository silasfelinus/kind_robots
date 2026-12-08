<!--
  SLIME CITY CARD REVIEW. Silas, 2026-12-08 PT: "Default should be show
  unconfirmed only. We don't want this scroll junk. It should be a single
  screen, with the menu filter options in the header." One card per screen,
  sized to fit without scrolling: its three evolutions on the left, its notes
  on the right. The filters, progress and general notes live in the page bar.
  Clearing a card is the whole decision (one click): it moves on to the next
  card. Arrow keys or the side buttons step through the selection.
-->
<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col gap-2 overflow-hidden p-3"
    data-layout="console-fixed"
  >
    <header-page-bar console-theme="slime-city">
      <div class="review-bar" data-testid="slime-review-bar">
        <NuxtLink to="/play/slime-city" class="btn btn-sm btn-ghost">
          ‹ Slime City
        </NuxtLink>
        <strong class="whitespace-nowrap">Card review</strong>
        <template v-if="isAdmin">
          <select
            v-model="faction"
            class="select select-bordered select-sm"
            aria-label="Faction"
            data-testid="slime-review-faction"
          >
            <option value="all">All factions</option>
            <option v-for="team in TEAMS" :key="team.id" :value="team.id">
              {{ team.name }}
            </option>
            <option value="mercenary">Mercenaries</option>
          </select>
          <select
            v-model="kind"
            class="select select-bordered select-sm"
            aria-label="Card type"
          >
            <option value="all">All types</option>
            <option value="creature">Fighters</option>
            <option value="spell">Spells</option>
            <option value="trap">Traps</option>
            <option value="equipment">Gear</option>
          </select>
          <select
            v-model="level"
            class="select select-bordered select-sm"
            aria-label="Evolution"
          >
            <option value="all">All three levels</option>
            <option :value="1">Level 1</option>
            <option :value="2">Level 2</option>
            <option :value="3">Level 3</option>
          </select>
          <select
            v-model="status"
            class="select select-bordered select-sm"
            aria-label="Review status"
            data-testid="slime-review-status"
          >
            <option value="uncleared">Uncleared only</option>
            <option value="cleared">Cleared only</option>
            <option value="all">All cards</option>
          </select>
          <span
            class="review-progress"
            aria-live="polite"
            :title="
              filteredCleared +
              ' / ' +
              matching.length +
              ' cleared in this selection'
            "
          >
            <progress
              class="progress progress-success w-20"
              :value="review.clearedCards.size"
              :max="CARDS.length"
              aria-label="Overall card review progress"
            />
            <b>{{ review.clearedCards.size }} / {{ CARDS.length }}</b>
          </span>
          <button
            type="button"
            class="btn btn-sm btn-ghost"
            :aria-expanded="generalOpen"
            @click="generalOpen = !generalOpen"
          >
            General notes
          </button>
        </template>
        <NuxtLink
          to="/admin/slime-city-radio"
          class="btn btn-sm btn-ghost"
          data-testid="slime-admin-radio-link"
        >
          Radio review
        </NuxtLink>
      </div>
    </header-page-bar>

    <template v-if="isAdmin">
      <p v-if="review.storageWarning" class="text-xs text-warning" role="alert">
        {{ review.storageWarning }}
      </p>
      <div
        v-if="generalOpen"
        class="review-general"
        role="dialog"
        aria-label="General notes"
      >
        <SlimeCityReviewNote
          :card-id="null"
          level="all"
          label="General Slime City feedback"
        />
        <button
          type="button"
          class="btn btn-sm btn-ghost self-end"
          @click="generalOpen = false"
        >
          Close
        </button>
      </div>

      <section
        v-if="card"
        :key="card.id"
        class="review-stage"
        data-testid="slime-review-card"
      >
        <div class="review-title">
          <span class="review-count">
            {{ index + 1 }} / {{ filtered.length }}
          </span>
          <h2 class="truncate font-bold">{{ card.name }}</h2>
          <span class="truncate text-xs opacity-70">
            {{ factionName(card.team) }} · {{ card.kind }} · {{ card.id }}
          </span>
          <label
            class="ml-auto flex cursor-pointer items-center gap-2 text-sm font-bold"
          >
            <input
              type="checkbox"
              class="checkbox checkbox-success"
              :checked="review.clearedCards.has(card.id)"
              :aria-label="'Cleared: ' + card.name + ' (all evolutions)'"
              data-testid="slime-review-cleared"
              @change="
                setCleared(card.id, ($event.target as HTMLInputElement).checked)
              "
            />
            Cleared
          </label>
        </div>
        <button
          type="button"
          class="review-step review-prev"
          aria-label="Previous card"
          :disabled="index === 0"
          @click="step(-1)"
        >
          ‹
        </button>
        <div class="review-cards">
          <SlimeCityCardEvolutions
            class="review-evolutions"
            :card-id="card.id"
            :level="level === 'all' ? undefined : level"
          />
        </div>
        <button
          type="button"
          class="review-step review-next"
          aria-label="Next card"
          :disabled="index >= filtered.length - 1"
          @click="step(1)"
        >
          ›
        </button>
        <SlimeCityReviewNote
          class="review-notes"
          :card-id="card.id"
          :level="level"
          :label="
            level === 'all'
              ? 'Card notes · all evolutions'
              : 'Card notes · level ' + level
          "
        />
      </section>
      <p v-else class="review-empty" role="status">
        {{
          status === 'uncleared' && matching.length
            ? 'All matching cards cleared!'
            : 'No cards match these filters.'
        }}
      </p>
    </template>
    <p v-else-if="!userStore.initialized" role="status">Checking access…</p>
    <p v-else role="alert">Admin access required.</p>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { useSlimeCityAdminReviewStore } from '~/stores/slimeCityAdminReview'
import { CARDS, TEAMS, type Card } from '~/utils/slimeCity/prototypes'
import {
  filterReviewStatus,
  reviewCards,
  type ReviewFaction,
  type ReviewKind,
  type ReviewLevel,
  type ReviewStatus,
} from '~/utils/slimeCity/adminReview'

const userStore = useUserStore()
const review = useSlimeCityAdminReviewStore()
const faction = ref<ReviewFaction>('all')
const kind = ref<ReviewKind>('all')
const level = ref<ReviewLevel>('all')
const status = ref<ReviewStatus>('uncleared')
const index = ref(0)
const generalOpen = ref(false)
const isAdmin = computed(
  () => userStore.initialized && userStore.isLoggedIn && userStore.isAdmin,
)
const matching = computed(() => reviewCards(faction.value, kind.value))
const filteredCleared = computed(
  () =>
    matching.value.filter((entry) => review.clearedCards.has(entry.id)).length,
)
const filtered = computed(() =>
  filterReviewStatus(matching.value, review.clearedCards, status.value),
)
const card = computed(() => filtered.value[index.value] ?? null)
const adminId = computed(() =>
  userStore.isLoggedIn && userStore.isAdmin
    ? (userStore.user?.id ?? null)
    : null,
)

function step(delta: number) {
  index.value = Math.max(
    0,
    Math.min(filtered.value.length - 1, index.value + delta),
  )
}
/**
 * One click is the whole decision. Under "Uncleared only" the cleared card
 * drops out of the selection, so the same index already shows the next one;
 * elsewhere a clear steps forward.
 */
function setCleared(cardId: string, cleared: boolean) {
  review.toggleCleared(cardId, cleared)
  if (cleared && status.value === 'all') step(1)
}
function onKey(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (
    target?.closest(
      'textarea, select, [contenteditable], input:not([type="checkbox"])',
    )
  )
    return
  if (event.key === 'ArrowRight') step(1)
  else if (event.key === 'ArrowLeft') step(-1)
}

watch([faction, kind, level, status], () => {
  index.value = 0
})
watch(
  () => filtered.value.length,
  (count) => {
    if (index.value > count - 1) index.value = Math.max(0, count - 1)
  },
)
watch(adminId, (id) => {
  review.clear()
  review.loadChecklist(id)
})
onMounted(async () => {
  window.addEventListener('keydown', onKey)
  await userStore.initialize()
  review.loadChecklist(adminId.value)
})
onUnmounted(() => {
  window.removeEventListener('keydown', onKey)
  review.clear()
  review.loadChecklist(null)
})

function factionName(team: Card['team']) {
  return TEAMS.find((entry) => entry.id === team)?.name ?? 'Mercenaries'
}
</script>

<style scoped>
.review-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
}
.review-bar .select {
  width: auto;
  max-width: 11rem;
}
.review-progress {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8rem;
  white-space: nowrap;
}
.review-general {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  padding: 0.75rem;
  border-radius: 1rem;
  background: var(--color-base-200);
}
/*
  The stage fills what is left of the screen and never scrolls: the card row
  is a size container, and the evolutions take their height from it.
*/
.review-stage {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-rows: auto minmax(0, 1fr) auto;
  grid-template-areas:
    'title title title'
    'prev cards next'
    'notes notes notes';
  gap: 0.5rem;
  padding: 0.6rem 0.75rem 0.75rem;
  border-radius: 1rem;
  background: var(--color-base-200);
}
.review-title {
  grid-area: title;
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  min-width: 0;
}
.review-count {
  flex: none;
  font-size: 0.8rem;
  font-weight: 800;
  opacity: 0.75;
  font-variant-numeric: tabular-nums;
}
.review-cards {
  grid-area: cards;
  min-height: 0;
  min-width: 0;
  display: flex;
  align-items: center;
  container-type: size;
}
.review-evolutions {
  --evo-w: 100cqw;
  --evo-h: calc(100cqh - 1.2rem);
  --evo-min: 6rem;
  --evo-max: 30rem;
  margin-inline: auto;
}
.review-step {
  align-self: center;
  width: 2.5rem;
  height: 4.5rem;
  border-radius: 0.75rem;
  background: #04141ab3;
  color: #c5ff59;
  font-size: 2rem;
  font-weight: 900;
  line-height: 1;
}
.review-step:disabled {
  opacity: 0.25;
}
.review-prev {
  grid-area: prev;
}
.review-next {
  grid-area: next;
}
.review-notes {
  grid-area: notes;
}
.review-notes :deep(textarea) {
  min-height: 3.5rem;
}
.review-empty {
  flex: 1;
  display: grid;
  place-items: center;
  font-weight: 700;
}
@media (min-width: 1000px) {
  .review-stage {
    grid-template-columns: auto minmax(0, 1fr) auto minmax(14rem, 18rem);
    grid-template-rows: auto minmax(0, 1fr);
    grid-template-areas:
      'title title title title'
      'prev cards next notes';
  }
  .review-notes {
    align-self: start;
  }
}
</style>
