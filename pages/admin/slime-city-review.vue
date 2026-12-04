<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col gap-3 overflow-hidden p-3"
  >
    <header-page-bar console-theme="slime-city">
      <div class="flex items-center gap-3">
        <NuxtLink to="/play/slime-city" class="btn btn-sm btn-ghost">
          Back to Slime City
        </NuxtLink>
        <strong>Card review · Admin</strong>
        <NuxtLink
          to="/admin/slime-city-radio"
          class="btn btn-sm btn-ghost"
          data-testid="slime-admin-radio-link"
        >
          Radio review
        </NuxtLink>
      </div>
    </header-page-bar>

    <template
      v-if="userStore.initialized && userStore.isLoggedIn && userStore.isAdmin"
    >
      <div class="kr-scroll min-h-0 flex-1 space-y-3 overflow-y-auto">
        <details class="rounded-2xl border border-base-300 bg-base-200 p-3">
          <summary class="cursor-pointer font-bold">General notes</summary>
          <div class="mt-3">
            <SlimeCityReviewNote
              :card-id="null"
              level="all"
              label="General Slime City feedback"
            />
          </div>
        </details>

        <div
          class="sticky top-0 z-10 flex flex-wrap items-end gap-2 rounded-2xl bg-base-200 p-3"
        >
          <label class="flex flex-col gap-1 text-xs font-bold">
            Faction
            <select v-model="faction" class="select select-bordered select-sm">
              <option value="all">All factions</option>
              <option v-for="team in TEAMS" :key="team.id" :value="team.id">
                {{ team.name }}
              </option>
              <option value="mercenary">Mercenaries</option>
            </select>
          </label>
          <label class="flex flex-col gap-1 text-xs font-bold">
            Card type
            <select v-model="kind" class="select select-bordered select-sm">
              <option value="all">All types</option>
              <option value="creature">Fighter</option>
              <option value="spell">Spell</option>
              <option value="trap">Trap</option>
              <option value="equipment">Gear</option>
            </select>
          </label>
          <label class="flex flex-col gap-1 text-xs font-bold">
            Evolution
            <select v-model="level" class="select select-bordered select-sm">
              <option value="all">All three</option>
              <option :value="1">Level 1</option>
              <option :value="2">Level 2</option>
              <option :value="3">Level 3</option>
            </select>
          </label>
          <label class="flex flex-col gap-1 text-xs font-bold">
            Review status
            <select v-model="status" class="select select-bordered select-sm">
              <option value="all">All cards</option>
              <option value="uncleared">Uncleared only</option>
              <option value="cleared">Cleared only</option>
            </select>
          </label>
          <div class="flex min-w-32 flex-col gap-1 text-xs" aria-live="polite">
            <strong
              >{{ review.clearedCards.size }} /
              {{ CARDS.length }} cleared</strong
            >
            <progress
              class="progress progress-success w-full"
              :value="review.clearedCards.size"
              :max="CARDS.length"
              aria-label="Overall card review progress"
            />
            <span
              >{{ filteredCleared }} / {{ matching.length }} cleared in
              selection · {{ filtered.length }} shown</span
            >
          </div>
          <p
            v-if="review.storageWarning"
            class="w-full text-xs text-warning"
            role="alert"
          >
            {{ review.storageWarning }}
          </p>
        </div>

        <p v-if="!filtered.length" class="p-4 text-sm">
          {{
            status === 'uncleared' && matching.length
              ? 'All matching cards cleared!'
              : 'No cards match these filters.'
          }}
        </p>
        <article
          v-for="card in visible"
          :key="card.id"
          class="rounded-2xl border border-base-300 bg-base-200 p-3"
          data-testid="slime-review-card"
        >
          <div class="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h2 class="font-bold">{{ card.name }}</h2>
            <span class="text-xs opacity-70">
              {{ factionName(card.team) }} · {{ card.kind }} · {{ card.id }}
            </span>
            <label
              class="flex cursor-pointer items-center gap-2 text-sm font-bold"
            >
              <input
                type="checkbox"
                class="checkbox checkbox-success"
                :checked="review.clearedCards.has(card.id)"
                :aria-label="'Cleared: ' + card.name + ' (all evolutions)'"
                @change="
                  review.toggleCleared(
                    card.id,
                    ($event.target as HTMLInputElement).checked,
                  )
                "
              />
              Cleared
            </label>
          </div>
          <div class="review-row">
            <div class="min-w-0">
              <SlimeCityCardEvolutions
                class="review-evolutions"
                :card-id="card.id"
                :level="level === 'all' ? undefined : level"
              />
            </div>
            <SlimeCityReviewNote
              :card-id="card.id"
              :level="level"
              :label="
                level === 'all'
                  ? 'Card notes · all evolutions'
                  : 'Card notes · level ' + level
              "
            />
          </div>
        </article>

        <button
          v-if="visible.length < filtered.length"
          type="button"
          class="btn btn-outline w-full"
          @click="limit += PAGE_SIZE"
        >
          Show 16 more · {{ visible.length }} of {{ filtered.length }}
        </button>
      </div>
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
const status = ref<ReviewStatus>('all')
const PAGE_SIZE = 16
const limit = ref(PAGE_SIZE)
const matching = computed(() => reviewCards(faction.value, kind.value))
const filteredCleared = computed(
  () =>
    matching.value.filter((card) => review.clearedCards.has(card.id)).length,
)
const filtered = computed(() =>
  filterReviewStatus(matching.value, review.clearedCards, status.value),
)
const visible = computed(() => filtered.value.slice(0, limit.value))
const adminId = computed(() =>
  userStore.isLoggedIn && userStore.isAdmin
    ? (userStore.user?.id ?? null)
    : null,
)

watch([faction, kind, level, status], () => {
  limit.value = PAGE_SIZE
})
watch(adminId, (id) => {
  review.clear()
  review.loadChecklist(id)
})
onMounted(async () => {
  await userStore.initialize()
  review.loadChecklist(adminId.value)
})
onUnmounted(() => {
  review.clear()
  review.loadChecklist(null)
})

function factionName(team: Card['team']) {
  return TEAMS.find((entry) => entry.id === team)?.name ?? 'Mercenaries'
}
</script>

<style scoped>
.review-row {
  display: grid;
  gap: 1rem;
  container-type: inline-size;
}
.review-evolutions {
  --evo-w: 100%;
  --evo-min: 11rem;
  --evo-max: 15rem;
  margin-inline: 0;
}
@media (min-width: 1100px) {
  .review-row {
    grid-template-columns: minmax(0, 3fr) minmax(15rem, 1fr);
  }
}
</style>
