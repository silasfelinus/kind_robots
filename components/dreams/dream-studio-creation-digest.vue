<template>
  <section class="space-y-2" data-testid="dream-studio-creation-digest">
    <div class="flex flex-wrap items-center gap-1">
      <button
        type="button"
        class="btn btn-ghost btn-sm btn-circle"
        aria-label="Previous day"
        :disabled="busy"
        @click="day = addPacificDays(day, -1)"
      >
        <Icon name="kind-icon:chevron-left" class="size-4" />
      </button>
      <label class="font-serif text-lg font-black">
        <span class="sr-only">Pacific date</span>
        <input
          v-model="day"
          type="date"
          :max="today"
          min="2000-01-01"
          class="w-36 bg-transparent"
          :disabled="busy"
        />
      </label>
      <button
        type="button"
        class="btn btn-ghost btn-sm btn-circle"
        aria-label="Next day"
        :disabled="busy || day >= today"
        @click="day = addPacificDays(day, 1)"
      >
        <Icon name="kind-icon:chevron-right" class="size-4" />
      </button>
      <span class="flex-1" />
      <button
        v-for="option in ['catalog', 'art-set'] as const"
        :key="option"
        type="button"
        class="rounded-full px-3 py-1 text-sm font-semibold"
        :class="
          kind === option
            ? 'bg-primary text-primary-content'
            : 'hover:bg-base-200'
        "
        :aria-pressed="kind === option"
        :disabled="busy"
        @click="kind = option"
      >
        {{ option === 'catalog' ? 'Creations' : 'My Art Sets' }}
      </button>
    </div>
    <p v-if="error" role="alert" class="text-sm text-error">{{ error }}</p>
    <div class="flex gap-3 overflow-x-auto overscroll-x-contain pb-2">
      <article
        v-for="card in cards"
        :key="card.key"
        class="relative aspect-3/4 w-36 shrink-0 overflow-hidden rounded-2xl bg-neutral text-neutral-content shadow sm:w-44"
      >
        <img
          :src="card.artUrl"
          :alt="card.title"
          loading="lazy"
          class="absolute inset-0 size-full object-cover"
        />
        <div
          class="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-transparent"
        />
        <div class="absolute inset-x-0 bottom-0 p-2">
          <p class="text-[10px] font-bold uppercase tracking-widest opacity-80">
            {{ 'entityId' in card ? card.kind : 'Art Set' }}
            <span v-if="card.isMature" class="text-warning"> · Mature</span>
            <span v-if="!card.isPublic"> · Private</span>
          </p>
          <h3 class="line-clamp-2 font-serif text-sm font-black leading-tight">
            {{ card.title }}
          </h3>
          <p v-if="'by' in card && card.by" class="text-[11px] opacity-80">
            by {{ card.by }}
          </p>
        </div>
        <button
          v-if="user.isAdmin && 'entityId' in card"
          type="button"
          class="kr-studio-add-to-game absolute right-1.5 top-1.5 flex items-center gap-1 rounded-full bg-primary px-2 py-1 text-[11px] font-black text-primary-content shadow-lg"
          aria-haspopup="dialog"
          :aria-label="'Add ' + card.title + ' to a game'"
          @click="gameCard = card"
        >
          <Icon name="kind-icon:plus" class="size-3.5" />
          Game
        </button>
      </article>
      <div
        v-if="!busy && !cards.length && !error"
        class="grid h-40 flex-1 place-items-center rounded-2xl border border-dashed border-base-300 text-sm opacity-60"
      >
        Nothing finished on this day.
      </div>
      <div
        v-if="busy && !cards.length"
        class="h-40 w-36 shrink-0 animate-pulse rounded-2xl bg-base-300 sm:w-44"
      />
      <button
        v-if="nextBefore !== null"
        type="button"
        class="grid w-24 shrink-0 place-items-center rounded-2xl border border-dashed border-base-300 text-sm font-semibold"
        :disabled="busy"
        @click="load(nextBefore)"
      >
        More
      </button>
    </div>
    <kr-add-to-game
      v-if="gameCard"
      :entity-type="gameCard.entityType"
      :entity-id="gameCard.entityId"
      :subject-name="gameCard.title"
      :subject-art="gameCard.artUrl"
      @close="gameCard = null"
    />
  </section>
</template>

<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import { addPacificDays, pacificDayKey } from '@/utils/dailyDreamQueue'
import {
  mergeStudioCompletionPage,
  type StudioCompletionCard,
  type StudioArtSetCompletionCard,
  type StudioCompletionPage,
} from '@/utils/dailyDreamCompletionFeed'

type Card = StudioCompletionCard | StudioArtSetCompletionCard
const user = useUserStore()
const today = pacificDayKey(new Date())
const day = ref(addPacificDays(today, -1))
const kind = ref<'catalog' | 'art-set'>('catalog')
const cards = ref<Card[]>([])
// The finished creation whose Add to a game picker is open (admins only).
const gameCard = ref<StudioCompletionCard | null>(null)
const nextBefore = ref<number | null>(null)
const busy = ref(false)
const error = ref('')
let epoch = 0
let mounted = false
// The digest opens on yesterday; if that day is empty, show today instead.
let openedOnToday = false
function reset() {
  epoch++
  gameCard.value = null
  cards.value = []
  nextBefore.value = null
  busy.value = false
  error.value = ''
}
async function load(before = 0) {
  if (
    busy.value ||
    !day.value ||
    !user.isLoggedIn ||
    (!user.isFamily && !user.isAdmin)
  )
    return
  if (!before) reset()
  const current = epoch
  busy.value = true
  try {
    const query = new URLSearchParams({
      day: day.value,
      kind: kind.value,
      before: String(before),
    })
    const response = await performFetch<StudioCompletionPage<Card>>(
      '/api/daily-dream-studio/completions?' + query,
      { cache: 'no-store' },
    )
    if (current !== epoch) return
    if (!response.success || !response.data || response.data.day !== day.value)
      throw new Error(response.message || 'Unable to load creations.')
    const visible = response.data.items.filter(
      (card) => !card.isMature || user.showMature,
    )
    cards.value = mergeStudioCompletionPage(before ? cards.value : [], visible)
    nextBefore.value = response.data.nextBefore
    if (
      !before &&
      !visible.length &&
      !openedOnToday &&
      day.value === addPacificDays(today, -1)
    ) {
      openedOnToday = true
      day.value = today
    }
  } catch (reason) {
    if (current === epoch)
      error.value =
        reason instanceof Error ? reason.message : 'Unable to load creations.'
  } finally {
    if (current === epoch) busy.value = false
  }
}
watch(
  [
    day,
    kind,
    () =>
      [
        user.userId,
        user.isLoggedIn,
        user.isFamily,
        user.isAdmin,
        user.showMature,
      ].join(':'),
  ],
  () => {
    reset()
    if (mounted) void load()
  },
  { flush: 'sync' },
)
onMounted(() => {
  mounted = true
  void load()
})
onBeforeUnmount(() => {
  mounted = false
  reset()
})
</script>

<style scoped>
.kr-studio-add-to-game:hover,
.kr-studio-add-to-game:focus-visible {
  transform: scale(1.06);
}
</style>
