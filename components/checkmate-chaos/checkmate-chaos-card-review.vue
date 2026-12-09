<template>
  <section
    v-if="user.isAdmin"
    class="@container kr-scroll min-h-0 flex-1 space-y-2 overflow-y-auto p-3"
    data-testid="chaos-card-review"
  >
    <div class="flex flex-wrap items-center gap-2">
      <label>Search <input v-model="search" class="input input-sm" /></label>
      <label
        >Review
        <select v-model="filter" class="select select-sm" aria-label="Review">
          <option value="all">All cards</option>
          <option value="pending">Unreviewed</option>
          <option value="reviewed">Reviewed</option>
        </select></label
      >
      <button type="button" class="btn btn-sm" @click="selected = null">
        General feedback
      </button>
      <button
        v-if="!review.busy"
        type="button"
        class="btn btn-sm"
        @click="review.load()"
      >
        Refresh status
      </button>
      <span>{{ reviewedCount }}/{{ COLLECTION_CARDS.length }} reviewed</span>
    </div>
    <div class="grid gap-3 @md:grid-cols-[minmax(12rem,1fr)_minmax(0,2fr)]">
      <div class="order-2 space-y-1 @md:order-1">
        <button
          v-for="card in visible"
          :key="card.id"
          type="button"
          class="btn btn-sm w-full justify-start"
          :class="selected === card.id ? 'btn-primary' : 'btn-ghost'"
          @click="selected = card.id"
        >
          {{ card.title }} {{ review.receipts[card.id] ? '✓' : '' }}
        </button>
        <p v-if="!visible.length">No matching cards.</p>
      </div>
      <div class="order-1 space-y-2 @md:order-2">
        <div v-if="active" class="flex items-start gap-3">
          <img
            v-if="!missing.has(active.id)"
            :src="art.source(active.artPath)"
            :alt="active.title"
            class="w-36 max-w-[40%] rounded object-contain"
            @error="missing.add(active.id)"
          />
          <div class="min-w-0">
            <p class="text-lg font-bold">{{ active.title }}</p>
            <p>{{ active.rules }}</p>
            <p class="text-xs">
              {{ active.points }} points · {{ active.rarity }} ·
              {{ active.timing }}
            </p>
            <p class="text-xs">
              Owned:
              {{
                collection.snapshot?.state.owned[active.id] ??
                (collection.snapshot ? 0 : 'Unknown')
              }}
              · Starter: {{ active.starterCopies }} ·
              {{ active.packEligible ? 'Pack eligible' : 'Not in packs' }}
            </p>
          </div>
        </div>
        <p v-else class="text-lg font-bold">General feedback</p>
        <p v-if="review.receipts[key]" role="status">
          Todo #{{ review.receipts[key]?.id }} ·
          {{ review.receipts[key]?.status }}
        </p>
        <label class="block" for="chaos-review-note"
          >Private note to Conductor</label
        >
        <textarea
          id="chaos-review-note"
          v-model="drafts[key]"
          :maxlength="REVIEW_LIMIT"
          rows="4"
          class="textarea w-full"
        />
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="review.loaded && !review.busy && drafts[key]?.trim()"
            type="button"
            class="btn btn-primary btn-sm"
            @click="submit"
          >
            Submit and continue
          </button>
          <button
            v-if="active && !review.busy"
            type="button"
            class="btn btn-sm"
            @click="advance"
          >
            Next card
          </button>
        </div>
        <p v-if="lastReceipt" role="status">
          Review queued · Todo #{{ lastReceipt }}
        </p>
        <p v-if="review.busy" role="status">Contacting Conductor…</p>
        <p v-if="review.error" role="alert">{{ review.error }}</p>
      </div>
    </div>
  </section>
  <p v-else>Administrator access required.</p>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { useCheckmateChaosArtStore } from '~/stores/checkmateChaosArt'
import { useCheckmateChaosCollectionStore } from '~/stores/checkmateChaosCollection'
import { useCheckmateChaosReviewStore } from '~/stores/checkmateChaosReview'
import { COLLECTION_CARDS } from '~/utils/checkmateChaos/collection'
import { REVIEW_LIMIT } from '~/utils/checkmateChaos/adminReview'

const user = useUserStore()
const art = useCheckmateChaosArtStore()
const collection = useCheckmateChaosCollectionStore()
const review = useCheckmateChaosReviewStore()
const search = ref('')
const filter = ref('all')
const selected = ref<string | null>(COLLECTION_CARDS[0]?.id ?? null)
const key = computed(() => selected.value ?? 'general')
const drafts = ref<Record<string, string>>({})
const missing = reactive(new Set<string>())
const lastReceipt = ref<number | null>(null)
const active = computed(() =>
  COLLECTION_CARDS.find((card) => card.id === selected.value),
)
const reviewedCount = computed(
  () => COLLECTION_CARDS.filter((card) => review.receipts[card.id]).length,
)
const visible = computed(() =>
  COLLECTION_CARDS.filter(
    (card) =>
      (card.title + ' ' + card.id + ' ' + card.rules)
        .toLowerCase()
        .includes(search.value.toLowerCase()) &&
      (filter.value === 'all' ||
        Boolean(review.receipts[card.id]) === (filter.value === 'reviewed')),
  ),
)
function advance() {
  const index = visible.value.findIndex((card) => card.id === selected.value)
  selected.value = visible.value[(index + 1) % visible.value.length]?.id ?? null
}
async function submit() {
  const target = selected.value
  const draftKey = key.value
  const note = drafts.value[draftKey]?.trim()
  if (!note) return
  const next =
    visible.value[visible.value.findIndex((card) => card.id === target) + 1]?.id
  const receipt = await review.submit(target, note)
  if (!receipt) return
  lastReceipt.value = receipt.id
  if (drafts.value[draftKey]?.trim() === note) {
    drafts.value = Object.fromEntries(
      Object.entries(drafts.value).filter(([id]) => id !== draftKey),
    )
  }
  if (selected.value === target && target !== null)
    selected.value =
      next ?? visible.value.find((card) => card.id !== target)?.id ?? null
}
function load() {
  if (!user.isAdmin) return
  void review.load()
  void art.load()
  void collection.load()
}
watch(
  () => [user.authenticatedUserId, user.isAdmin],
  () => {
    drafts.value = {}
    lastReceipt.value = null
    load()
  },
)
onMounted(load)
</script>
