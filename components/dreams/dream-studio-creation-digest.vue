<template>
  <section class="space-y-2" data-testid="dream-studio-creation-digest">
    <div class="flex flex-wrap items-center gap-1">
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
    <div
      v-if="kind === 'catalog' && archive.lastError"
      class="flex flex-wrap items-center gap-2 text-sm text-error"
      role="alert"
    >
      {{ archive.lastError }}
      <button
        type="button"
        class="btn btn-ghost btn-xs"
        :disabled="archive.loading"
        @click="archive.fetchArchive(true)"
      >
        Retry archive
      </button>
    </div>
    <section v-for="group in groups" :key="group.day" class="space-y-2">
      <h2 class="font-serif text-lg font-black">
        {{ formatDay(group.day) }}
      </h2>
      <div class="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-3">
        <article
          v-for="card in group.items"
          :key="card.key"
          class="relative aspect-3/4 overflow-hidden rounded-2xl bg-neutral text-neutral-content shadow"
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
            <p
              class="text-[10px] font-bold uppercase tracking-widest opacity-80"
            >
              {{ 'kind' in card ? card.kind : 'Art Set' }}
              <span v-if="card.isMature" class="text-warning"> · Mature</span>
              <span v-if="!card.isPublic"> · Private</span>
            </p>
            <h3
              class="line-clamp-2 font-serif text-sm font-black leading-tight"
            >
              {{ card.title }}
            </h3>
            <p v-if="'by' in card && card.by" class="text-[11px] opacity-80">
              by {{ card.by }}
            </p>
          </div>
          <button
            v-if="archiveDream(card)"
            type="button"
            class="absolute left-1.5 top-1.5 rounded-full bg-neutral/80 px-2 py-1 text-[11px] font-bold text-neutral-content"
            :aria-label="'Show dream details for ' + card.title"
            :aria-expanded="expandedKey === card.key"
            @click="expandedKey = expandedKey === card.key ? '' : card.key"
          >
            {{ expandedKey === card.key ? 'Close' : 'Explore' }}
          </button>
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
      </div>
      <div
        v-if="
          expandedDream && group.items.some((card) => card.key === expandedKey)
        "
        class="space-y-3 rounded-2xl border border-base-300 bg-base-200 p-3"
      >
        <h3 class="font-serif text-lg font-black">{{ expandedDream.title }}</h3>
        <p class="text-sm leading-relaxed">
          {{
            expandedDream.pitch ||
            expandedDream.description ||
            expandedDream.flavorText
          }}
        </p>
        <daily-digest-object-gallery :dream="expandedDream" />
      </div>
    </section>
    <p
      v-if="
        !busy &&
        !archive.loading &&
        !groups.length &&
        !error &&
        !archive.lastError &&
        !nextBefore
      "
      class="p-4 text-center text-sm opacity-70"
    >
      No completed creations yet.
    </p>
    <p v-if="busy" role="status" class="p-3 text-sm">Loading creations…</p>
    <button
      v-if="nextBefore !== null || error"
      type="button"
      class="btn btn-ghost btn-sm w-full"
      :disabled="busy"
      @click="load(nextBefore ?? 0)"
    >
      {{ error ? 'Retry' : 'Load more creations' }}
    </button>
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
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { useDailyDreamArchiveStore } from '@/stores/dailyDreamArchiveStore'
import { useDailyDreamRequestStore } from '@/stores/dailyDreamRequestStore'
import { resolveEntityArtwork } from '@/utils/artImageSrc'
import { pacificDayKey } from '@/utils/dailyDreamQueue'
import {
  groupStudioTimeline,
  mergeStudioCompletionPage,
  type StudioCompletionCard,
  type StudioArtSetCompletionCard,
} from '@/utils/dailyDreamCompletionFeed'

type Card = StudioCompletionCard | StudioArtSetCompletionCard
const user = useUserStore()
const archive = useDailyDreamArchiveStore()
const requests = useDailyDreamRequestStore()
const kind = ref<'catalog' | 'art-set'>('catalog')
const cards = ref<Card[]>([])
const expandedKey = ref('')
type LegacyCard = {
  key: string
  day: string
  kind: 'Dream'
  dreamId: number
  title: string
  artUrl: string
  isPublic: boolean
  isMature: boolean
}
type TimelineCard = Card | LegacyCard
const groups = computed(() => {
  const entries: TimelineCard[] = [...cards.value]
  if (kind.value === 'catalog') {
    for (const dream of archive.dreams) {
      if (dream.studio) continue
      const slugDate = String(dream.slug || '').match(
        /^daily-dream-(\\d{4}-\\d{2}-\\d{2})-/,
      )?.[1]
      const created = new Date(dream.createdAt)
      if (!slugDate && !Number.isFinite(created.getTime())) continue
      entries.push({
        key: 'archive:' + dream.id,
        day: slugDate || pacificDayKey(created),
        kind: 'Dream',
        dreamId: dream.id,
        title: dream.title,
        artUrl:
          resolveEntityArtwork(dream.ArtImage) ||
          resolveEntityArtwork(dream.ArtImages?.[0]) ||
          resolveEntityArtwork(dream.ArtCollection) ||
          resolveEntityArtwork(dream.ArtCollections?.[0]?.ArtImages?.[0]) ||
          resolveEntityArtwork(dream.ArtCollections?.[0]) ||
          dream.PitchSheet?.imagePath ||
          resolveEntityArtwork(dream) ||
          '/images/amilogo.webp',
        isPublic: dream.isPublic === true,
        isMature: dream.isMature === true,
      })
    }
  }
  return groupStudioTimeline(entries)
})
function archiveDream(card: TimelineCard) {
  const id =
    'dreamId' in card
      ? card.dreamId
      : 'entityId' in card && card.entityType === 'dream'
        ? card.entityId
        : null
  return id ? archive.dreams.find((dream) => dream.id === id) : undefined
}
const expandedDream = computed(() => {
  const card = groups.value
    .flatMap((group) => group.items)
    .find((item) => item.key === expandedKey.value)
  return card ? archiveDream(card) : undefined
})
function formatDay(day: string) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(day + 'T12:00:00Z'))
}
// The finished creation whose Add to a game picker is open (admins only).
const gameCard = ref<StudioCompletionCard | null>(null)
const nextBefore = ref<number | null>(null)
const busy = ref(false)
const error = ref('')
let epoch = 0
let mounted = false
function reset() {
  epoch++
  gameCard.value = null
  expandedKey.value = ''
  cards.value = []
  nextBefore.value = null
  busy.value = false
  error.value = ''
}
async function load(before = 0) {
  if (busy.value || !user.isLoggedIn || (!user.isFamily && !user.isAdmin))
    return
  if (!before) reset()
  const current = epoch
  busy.value = true
  error.value = ''
  try {
    const page = await requests.completions(kind.value, before)
    if (current !== epoch) return
    const visible = page.items.filter(
      (card) => !card.isMature || user.showMature,
    )
    cards.value = mergeStudioCompletionPage(before ? cards.value : [], visible)
    nextBefore.value = page.nextBefore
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
