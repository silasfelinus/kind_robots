<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col gap-2 overflow-hidden"
    data-testid="dh-deck-review"
  >
    <header-page-bar console-theme="deepheart">
      <div class="flex min-w-0 flex-1 items-center gap-2 px-2">
        <NuxtLink to="/play/deepheart" class="btn btn-ghost btn-xs"
          >← Delve</NuxtLink
        >
        <strong class="truncate">Deepheart · Deck review</strong>
      </div>
    </header-page-bar>
    <p v-if="!user.isAdmin" class="p-4">Administrator access required.</p>
    <section
      v-else
      class="kr-scroll min-h-0 flex-1 space-y-3 p-3"
      aria-label="Card review"
    >
      <div class="flex flex-wrap items-center gap-2">
        <label class="flex items-center gap-2">
          Card type
          <select v-model="kind" class="select select-sm">
            <option value="">All types</option>
            <option v-for="type in kinds" :key="type" :value="type">
              {{ type }}
            </option>
          </select>
        </label>
        <label class="flex items-center gap-2">
          Review
          <select v-model="filter" class="select select-sm">
            <option value="all">All cards</option>
            <option value="pending">Not sent this visit</option>
            <option value="sent">Sent this visit</option>
          </select>
        </label>
        <button class="btn btn-sm" @click="selected = null">
          General feedback
        </button>
        <span class="text-sm"
          >{{ Object.keys(receipts).length }} reviewed this visit</span
        >
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="family in visible"
          :key="family.id"
          class="btn btn-sm"
          :class="selected === family.id ? 'btn-primary' : 'btn-outline'"
          @click="selected = family.id"
        >
          {{ family.tiers[0].name }} {{ receipts[family.id] ? '✓' : '' }}
        </button>
      </div>
      <template v-if="active">
        <h2 class="text-lg font-bold">
          {{ active.tiers[0].name }} · {{ active.kind }} ·
          {{ active.cost }} gold
        </h2>
        <div class="grid grid-cols-3 gap-2">
          <article
            v-for="(face, index) in active.tiers"
            :key="face.artKey"
            class="min-w-0 rounded-lg border border-base-content/20 bg-base-200 p-2"
          >
            <img
              v-if="art(face.artKey)"
              :src="art(face.artKey)"
              :alt="face.name"
              class="aspect-[2/3] w-full object-contain"
            />
            <p v-else class="text-error">Missing art binding</p>
            <strong class="block break-words">{{ face.name }}</strong>
            <p class="text-xs">
              Tier {{ index + 1 }} ·
              {{
                face.effects
                  .map((effect) => effect.resource + ' +' + effect.amount)
                  .join(', ') || 'No effects'
              }}
            </p>
            <p v-if="index < 2" class="text-xs">
              Next evolution: {{ index === 0 ? 3 : 5 }} XP
            </p>
          </article>
        </div>
      </template>
      <h2 v-else class="text-lg font-bold">General deckbuilding feedback</h2>
      <form class="grid gap-2" @submit.prevent="submit">
        <label for="dh-review-note">Private note to Conductor</label>
        <textarea
          id="dh-review-note"
          v-model="drafts[key]"
          :maxlength="DECK_REVIEW_LIMIT"
          rows="3"
          class="textarea w-full"
          placeholder="Balance, art, wording, evolution..."
        />
        <div class="flex flex-wrap items-center gap-2">
          <button
            class="btn btn-primary btn-sm"
            :disabled="busy || !drafts[key]?.trim()"
          >
            Send to Conductor
          </button>
          <button
            v-if="active"
            type="button"
            class="btn btn-sm"
            :disabled="busy"
            @click="advance"
          >
            Next card
          </button>
          <span v-if="receipts[key]" role="status" class="text-success"
            >Queued · Todo #{{ receipts[key] }}</span
          >
        </div>
        <p v-if="error" role="alert" class="text-error">{{ error }}</p>
      </form>
    </section>
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { performFetch } from '~/stores/utils'
import { DELVE_FAMILIES } from '~/utils/deepheart/deckbuilding/delveCatalog'
import { DECK_REVIEW_LIMIT } from '~/utils/deepheart/deckReview'
import { deepheartArtSrc as art } from '~/utils/deepheart/renderedArt'

const user = useUserStore()
const kind = ref('')
const filter = ref('all')
const selected = ref<string | null>(DELVE_FAMILIES[0]?.id ?? null)
const drafts = ref<Record<string, string>>({})
const receipts = ref<Record<string, number>>({})
const busy = ref(false)
const error = ref('')
const kinds = [...new Set(DELVE_FAMILIES.map((family) => family.kind))]
const visible = computed(() =>
  DELVE_FAMILIES.filter(
    (family) =>
      (!kind.value || family.kind === kind.value) &&
      (filter.value === 'all' ||
        (filter.value === 'sent'
          ? !!receipts.value[family.id]
          : !receipts.value[family.id])),
  ),
)
const key = computed(() => selected.value ?? 'general')
const active = computed(() =>
  DELVE_FAMILIES.find((family) => family.id === selected.value),
)
watch(selected, () => {
  error.value = ''
})
function advance() {
  const index = visible.value.findIndex(
    (family) => family.id === selected.value,
  )
  selected.value = visible.value[(index + 1) % visible.value.length]?.id ?? null
}
async function submit() {
  const target = selected.value
  const id = key.value
  const note = drafts.value[id]?.trim()
  if (!user.isAdmin || busy.value || !note) return
  busy.value = true
  error.value = ''
  try {
    const response = await performFetch<{ id: number }>(
      '/api/deepheart/admin-review',
      {
        method: 'POST',
        body: JSON.stringify({ family: target, note }),
      },
    )
    if (!response.success || !response.data?.id)
      throw new Error(response.message || 'Unable to submit review.')
    receipts.value[id] = response.data.id
    if (drafts.value[id]?.trim() === note) drafts.value[id] = ''
  } catch (reason) {
    error.value =
      reason instanceof Error ? reason.message : 'Unable to submit review.'
  } finally {
    busy.value = false
  }
}
onMounted(() => user.initialize())
</script>
