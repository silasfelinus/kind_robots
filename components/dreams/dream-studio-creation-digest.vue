<template>
  <section class="space-y-3 rounded-xl border border-base-300 bg-base-200 p-3">
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="font-serif text-2xl font-bold">Creation digest</h2>
        <p class="text-sm opacity-70">
          Your delivered creations by Pacific date. Reading the archive never
          starts generation.
        </p>
      </div>
      <button
        type="button"
        class="btn btn-sm btn-outline"
        :disabled="busy"
        @click="load()"
      >
        Refresh
      </button>
    </header>
    <div class="flex flex-wrap items-center gap-2">
      <label class="flex items-center gap-2 text-sm font-semibold"
        >Pacific date
        <input
          v-model="day"
          type="date"
          :max="today"
          min="2000-01-01"
          class="input input-bordered input-sm"
          :disabled="busy"
      /></label>
      <button
        type="button"
        class="btn btn-sm btn-ghost"
        :disabled="busy"
        @click="day = addPacificDays(today, -1)"
      >
        Previous day
      </button>
      <button
        type="button"
        class="btn btn-sm btn-ghost"
        :disabled="busy"
        @click="day = today"
      >
        Today
      </button>
      <button
        v-for="option in ['catalog', 'art-set'] as const"
        :key="option"
        type="button"
        class="btn btn-sm"
        :class="kind === option ? 'btn-primary' : 'btn-outline'"
        :aria-pressed="kind === option"
        :disabled="busy"
        @click="kind = option"
      >
        {{ option === 'catalog' ? 'Resources' : 'Art Sets' }}
      </button>
    </div>
    <p v-if="error" role="alert" class="text-sm text-error">{{ error }}</p>
    <p v-if="busy" role="status" class="text-sm opacity-70">
      Loading receipts…
    </p>
    <p
      v-if="!busy && !cards.length && nextBefore === null && !error"
      class="text-sm opacity-70"
    >
      No delivered creations found for this date.
    </p>
    <div
      class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3"
    >
      <article
        v-for="card in cards"
        :key="card.key"
        class="overflow-hidden rounded-lg border border-base-300 bg-base-100"
      >
        <img
          :src="card.artUrl"
          :alt="card.title"
          loading="lazy"
          class="aspect-square w-full object-cover"
        />
        <div class="space-y-1 p-3">
          <h3 class="font-serif font-bold">{{ card.title }}</h3>
          <p v-if="'entityId' in card" class="text-xs opacity-70">
            {{ card.kind }} #{{ card.entityId }} · Request #{{ card.requestId }}
          </p>
          <p v-else class="text-xs opacity-70">
            Art Set #{{ card.setId }} · Image {{ card.ordinal }}
          </p>
          <p class="text-xs opacity-70">
            Artwork #{{ card.artImageId }} ·
            {{ card.isPublic ? 'Public' : 'Private' }}
          </p>
          <a
            :href="card.artUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="link text-sm"
            >View delivered artwork</a
          >
        </div>
      </article>
    </div>
    <button
      v-if="nextBefore !== null"
      type="button"
      class="btn btn-sm btn-outline"
      :disabled="busy"
      @click="load(nextBefore)"
    >
      Load more receipts
    </button>
    <p
      v-if="!busy && !cards.length && nextBefore !== null"
      class="text-xs opacity-70"
    >
      No matching receipts in this page. Older receipts may still match the
      chosen date.
    </p>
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
const nextBefore = ref<number | null>(null)
const busy = ref(false)
const error = ref('')
let epoch = 0
let mounted = false
function reset() {
  epoch++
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
