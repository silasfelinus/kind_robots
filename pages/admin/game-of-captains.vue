<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="space-couch-deck-admin"
  >
    <header-page-bar>
      <strong class="truncate">SPACE COUCH · EXPEDITION DECK</strong>
      <NuxtLink to="/play/game-of-captains" class="btn btn-ghost btn-xs"
        >Front end</NuxtLink
      >
    </header-page-bar>
    <p v-if="!user.isAdmin" class="p-4" role="status">
      Administrator access required.
    </p>
    <template v-else>
      <div class="flex shrink-0 flex-wrap items-center gap-2 p-2">
        <label class="text-xs"
          >Deck
          <select v-model="deck" class="select select-sm">
            <option value="all">All decks</option>
            <option v-for="name in decks" :key="name" :value="name">
              {{ name }}
            </option>
          </select>
        </label>
        <label class="text-xs"
          >Review
          <select v-model="filter" class="select select-sm">
            <option value="all">All cards</option>
            <option value="unreviewed">Unreviewed</option>
            <option value="reviewed">Reviewed</option>
            <option value="missing">Missing artwork</option>
          </select>
        </label>
        <input
          v-model="search"
          type="search"
          class="input input-sm w-40"
          placeholder="Find a card"
          aria-label="Find a card"
        />
        <button
          type="button"
          class="btn btn-sm"
          :disabled="loadingCandidates"
          @click="loadCandidates"
        >
          {{
            loadingCandidates ? 'Loading renders…' : 'Refresh render candidates'
          }}
        </button>
        <span v-if="candidateError" class="text-error text-xs" role="status">{{
          candidateError
        }}</span>
        <span class="text-xs"
          >{{ reviewedCount }}/{{ cards.length }} reviewed on this device ·
          {{ filtered.length }} shown</span
        >
      </div>
      <section
        class="kr-scroll grid min-h-0 flex-1 content-start grid-cols-1 gap-2 overflow-y-auto p-2 md:grid-cols-[minmax(10rem,1fr)_minmax(0,2fr)]"
      >
        <label class="flex flex-col gap-1 text-xs md:hidden">
          Card
          <select v-model="selectedId" class="select select-sm w-full">
            <option :value="null">Select a card</option>
            <option v-for="card in filtered" :key="card.id" :value="card.id">
              {{ card.name }}
            </option>
          </select>
        </label>
        <div class="hidden md:block" aria-label="Cards">
          <button
            v-for="card in filtered"
            :key="card.id"
            type="button"
            class="mb-1 flex w-full items-center gap-2 rounded-lg border p-1 text-left text-xs"
            :class="
              selectedId === card.id
                ? 'border-primary bg-primary/10'
                : 'border-base-300'
            "
            :aria-pressed="selectedId === card.id"
            @click="selectedId = card.id"
          >
            <img
              v-if="art(card)"
              :src="art(card)!"
              alt=""
              class="h-12 w-12 shrink-0 rounded object-cover"
            />
            <span
              v-else
              class="grid h-12 w-12 shrink-0 place-items-center bg-base-200"
              >No art</span
            >
            <span class="min-w-0 flex-1">
              <b class="block">{{ card.name }}</b>
              {{ card.deck }} · {{ card.rarity }}
            </span>
            <span v-if="reviewed[card.id]" class="text-success">✓</span>
          </button>
        </div>
        <div
          class="min-w-0 rounded-xl border border-base-300 p-3 md:sticky md:top-0 md:self-start"
        >
          <template v-if="selected">
            <div class="flex flex-wrap gap-3">
              <img
                v-if="art(selected)"
                :src="art(selected)!"
                :alt="selected.name"
                class="max-h-64 w-full rounded-lg object-contain md:w-2/5"
              />
              <div
                v-else
                class="grid min-h-24 w-full place-items-center rounded-lg bg-base-200 md:w-2/5"
              >
                Artwork not available
              </div>
              <div class="min-w-0 flex-1 space-y-1">
                <h2 class="text-xl font-bold">{{ selected.name }}</h2>
                <p>{{ selected.rules }}</p>
                <p class="italic text-sm">{{ selected.flavor }}</p>
                <p class="text-xs">
                  {{ selected.provenance }} · {{ selected.art.kind }}
                </p>
                <template v-if="selected.art.kind === 'needed'">
                  <p class="text-xs">{{ selected.art.prompt }}</p>
                  <p
                    v-if="candidates[selected.art.key]"
                    class="text-xs"
                    role="status"
                  >
                    Private candidate · Job #{{
                      candidates[selected.art.key]?.jobId
                    }}
                    · {{ candidates[selected.art.key]?.status }}
                    <template v-if="candidates[selected.art.key]?.artImageId">
                      · ArtImage #{{
                        candidates[selected.art.key]?.artImageId
                      }}</template
                    >
                    · Not approved for gameplay
                  </p>
                </template>
              </div>
            </div>
            <div class="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                class="btn btn-sm"
                @click="toggleReviewed(selected.id)"
              >
                {{
                  reviewed[selected.id] ? 'Mark unreviewed' : 'Mark reviewed'
                }}
              </button>
              <button type="button" class="btn btn-sm" @click="nextCard">
                Next unreviewed
              </button>
            </div>
          </template>
          <p v-else class="text-sm">
            Select a card to inspect its rules and art.
          </p>
          <form class="mt-3 flex flex-col gap-2" @submit.prevent="submit">
            <label class="text-sm font-bold"
              >Conductor note
              <select v-model="kind" class="select select-sm">
                <option value="card">Card feedback</option>
                <option value="art">Art request</option>
                <option value="general">General feedback</option>
              </select>
            </label>
            <textarea
              v-model="note"
              :maxlength="EXPEDITION_REVIEW_LIMIT"
              class="textarea textarea-bordered w-full"
              rows="4"
              placeholder="What should the agents change?"
            />
            <button
              type="submit"
              class="btn btn-primary btn-sm"
              :disabled="
                sending || !note.trim() || (kind !== 'general' && !selected)
              "
            >
              {{ sending ? 'Sending…' : 'Send to Conductor' }}
            </button>
            <p v-if="receipt" role="status" class="text-success">
              Queued · Todo #{{ receipt }}
            </p>
            <p v-if="error" role="alert" class="text-error">{{ error }}</p>
          </form>
        </div>
      </section>
    </template>
  </main>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { useGameOfCaptainsStore } from '~/stores/gameOfCaptainsStore'
import { performFetch } from '~/stores/utils'
import type { ExpeditionCandidate } from '~/utils/gameOfCaptains/multiplayer/expeditionArtCandidates'
import {
  EXPEDITION_REVIEW_DECK,
  EXPEDITION_REVIEW_LIMIT,
} from '~/utils/gameOfCaptains/multiplayer/expeditionReview'

const user = useUserStore()
const classic = useGameOfCaptainsStore()
const cards = EXPEDITION_REVIEW_DECK
const decks = [...new Set(cards.map((card) => card.deck))]
const deck = ref('all')
const filter = ref('all')
const search = ref('')
const selectedId = ref<string | null>(null)
const reviewed = ref<Record<string, true>>({})
const kind = ref<'card' | 'art' | 'general'>('card')
const drafts = ref<Record<string, string>>({})
const sending = ref(false)
const receipt = ref<number | null>(null)
const error = ref('')
const candidates = ref<Record<string, ExpeditionCandidate>>({})
const loadingCandidates = ref(false)
const candidateError = ref('')
let candidateEpoch = 0
async function loadCandidates() {
  if (!user.isAdmin || loadingCandidates.value) return
  const epoch = ++candidateEpoch
  loadingCandidates.value = true
  candidateError.value = ''
  try {
    const response = await performFetch<Record<string, ExpeditionCandidate>>(
      '/api/game-of-captains/admin-art-candidates',
    )
    if (epoch !== candidateEpoch || !user.isAdmin) return
    if (response.success && response.data) candidates.value = response.data
    else candidateError.value = 'Could not load render candidates.'
  } catch {
    if (epoch === candidateEpoch)
      candidateError.value = 'Could not load render candidates.'
  } finally {
    if (epoch === candidateEpoch) loadingCandidates.value = false
  }
}
const storageKey = computed(
  () => 'space-couch-expedition-review-v1:' + user.userId,
)
const reviewedCount = computed(
  () => cards.filter((card) => reviewed.value[card.id]).length,
)
type Card = (typeof cards)[number]
function art(card: Card): string | null {
  if (card.art.kind === 'shipped') return card.art.url
  if (card.art.kind === 'existing-slot')
    return (
      classic.onboardingArt[card.art.key] ||
      classic.alienArtwork[card.art.key] ||
      null
    )
  return user.isAdmin ? (candidates.value[card.art.key]?.src ?? null) : null
}
const filtered = computed(() =>
  cards.filter(
    (card) =>
      (deck.value === 'all' || card.deck === deck.value) &&
      (filter.value !== 'reviewed' || reviewed.value[card.id]) &&
      (filter.value !== 'unreviewed' || !reviewed.value[card.id]) &&
      (filter.value !== 'missing' || card.art.kind === 'needed') &&
      (card.name + ' ' + card.id)
        .toLowerCase()
        .includes(search.value.trim().toLowerCase()),
  ),
)
const selected = computed(() =>
  cards.find((card) => card.id === selectedId.value),
)
const draftKey = computed(
  () =>
    kind.value +
    ':' +
    (kind.value === 'general' ? 'general' : selectedId.value),
)
const note = computed({
  get: () => drafts.value[draftKey.value] ?? '',
  set: (value: string) => {
    drafts.value[draftKey.value] = value
  },
})
watch(
  () => [user.isAdmin, user.userId],
  () => {
    candidateEpoch++
    candidates.value = {}
    candidateError.value = ''
    loadingCandidates.value = false
    reviewed.value = {}
    drafts.value = {}
    selectedId.value = null
    receipt.value = null
    error.value = ''
    if (!user.isAdmin || !import.meta.client) return
    try {
      const raw: unknown = JSON.parse(
        localStorage.getItem(storageKey.value) || '[]',
      )
      if (Array.isArray(raw))
        for (const card of cards)
          if (raw.includes(card.id)) reviewed.value[card.id] = true
    } catch {
      reviewed.value = {}
    }
    void classic.loadOnboardingArt()
    void classic.loadAlienArtwork()
    void loadCandidates()
  },
  { immediate: true },
)
function toggleReviewed(id: string) {
  if (!user.isAdmin) return
  if (reviewed.value[id])
    reviewed.value = Object.fromEntries(
      Object.entries(reviewed.value).filter(([cardId]) => cardId !== id),
    ) as Record<string, true>
  else reviewed.value[id] = true
  try {
    localStorage.setItem(
      storageKey.value,
      JSON.stringify(Object.keys(reviewed.value)),
    )
  } catch {
    error.value = 'Review progress could not be saved on this device.'
  }
}
function nextCard() {
  const pending = filtered.value.filter((card) => !reviewed.value[card.id])
  const current = pending.findIndex((card) => card.id === selectedId.value)
  selectedId.value = pending[(current + 1) % pending.length]?.id ?? null
}
async function submit() {
  if (!user.isAdmin || sending.value || !note.value.trim()) return
  const target = kind.value === 'general' ? null : selectedId.value
  if (kind.value !== 'general' && !target) return
  const key = draftKey.value
  const submitted = note.value.trim()
  const account = user.userId
  sending.value = true
  receipt.value = null
  error.value = ''
  try {
    const response = await performFetch<{ id: number }>(
      '/api/game-of-captains/admin-review',
      {
        method: 'POST',
        body: JSON.stringify({
          kind: kind.value,
          cardId: target,
          note:
            kind.value === 'art' &&
            selected.value?.art.kind === 'needed' &&
            candidates.value[selected.value.art.key]?.artImageId
              ? submitted +
                '\n\nCandidate ArtImage #' +
                candidates.value[selected.value.art.key]?.artImageId +
                ' · Job #' +
                candidates.value[selected.value.art.key]?.jobId
              : submitted,
        }),
      },
    )
    if (!user.isAdmin || user.userId !== account) return
    if (!response.success || !response.data?.id) {
      error.value = response.message || 'Could not queue review.'
      return
    }
    receipt.value = response.data.id
    if (drafts.value[key]?.trim() === submitted)
      drafts.value = Object.fromEntries(
        Object.entries(drafts.value).filter(([entryKey]) => entryKey !== key),
      )
  } catch {
    error.value = 'Could not queue review.'
  } finally {
    sending.value = false
  }
}
</script>
