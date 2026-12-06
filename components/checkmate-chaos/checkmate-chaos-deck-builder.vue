<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-2 p-2"
    data-testid="chaos-deck-builder"
  >
    <div
      v-if="!collection.snapshot"
      class="grid flex-1 place-content-center gap-2 text-center"
    >
      <p>{{ collection.message || 'Load your collection to build a deck.' }}</p>
      <button
        v-if="collection.pending"
        type="button"
        class="btn btn-sm"
        :disabled="collection.busy"
        @click="collection.retry()"
      >
        Recover transaction
      </button>
      <button
        v-else
        type="button"
        class="btn btn-sm"
        :disabled="collection.busy"
        @click="collection.load()"
      >
        Load collection
      </button>
    </div>
    <template v-else>
      <div class="flex shrink-0 flex-wrap items-center gap-2">
        <select
          aria-label="Saved deck"
          class="select select-bordered select-sm"
          :value="collection.editingId ?? ''"
          :disabled="locked"
          @change="chooseSaved"
        >
          <option value="">New deck</option>
          <option
            v-for="id in Object.keys(collection.snapshot.decks)"
            :key="id"
            :value="id"
          >
            {{ id }}
          </option>
        </select>
        <input
          v-model="collection.draftId"
          aria-label="Deck name"
          placeholder="Deck-name"
          maxlength="80"
          class="input input-bordered input-sm min-w-0"
          :disabled="locked"
        />
        <span class="badge badge-outline"
          >{{ collection.draftCards.length }}/{{ CHAOS_DECK_SIZE }} cards</span
        >
        <span class="badge badge-outline"
          >{{ points }}/{{ CHAOS_DECK_POINTS }} points</span
        >
        <button
          type="button"
          class="btn btn-primary btn-sm"
          :disabled="!collection.canSaveDeck"
          @click="collection.saveDraft()"
        >
          Save deck
        </button>
        <button
          v-if="collection.editingId"
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="locked"
          @click="confirmDelete = collection.editingId"
        >
          Remove preset
        </button>
      </div>
      <div
        v-if="confirmDelete"
        class="flex shrink-0 flex-wrap items-center gap-2"
        role="alert"
      >
        Remove {{ confirmDelete }}? Your cards stay in your collection.
        <button
          type="button"
          class="btn btn-warning btn-xs"
          :disabled="locked"
          @click="removePreset"
        >
          Remove
        </button>
        <button type="button" class="btn btn-xs" @click="confirmDelete = null">
          Cancel
        </button>
      </div>
      <p class="text-xs opacity-70">
        Use letters, numbers, hyphens or underscores for deck names. Up to
        {{ CHAOS_COPY_LIMIT }} copies per card.
      </p>
      <div class="flex shrink-0 flex-wrap items-center gap-2" role="status">
        <span>{{ collection.message }}</span>
        <button
          v-if="collection.pending"
          type="button"
          class="btn btn-warning btn-xs"
          :disabled="collection.busy"
          @click="collection.retry()"
        >
          Recover transaction
        </button>
      </div>
      <div
        class="kr-scroll grid min-h-0 flex-1 grid-cols-[minmax(0,2fr)_minmax(0,1fr)] content-start gap-2 overflow-y-auto"
      >
        <div class="flex min-h-0 flex-col gap-2">
          <input
            v-model="search"
            aria-label="Search owned cards"
            placeholder="Search owned cards"
            class="input input-bordered input-sm w-full"
          />
          <div
            class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,8rem),1fr))] content-start gap-2"
          >
            <button
              v-for="card in available"
              :key="card.id"
              type="button"
              class="overflow-hidden rounded-xl border border-base-content/20 bg-base-200 text-left disabled:opacity-60"
              :disabled="!collection.canAdd(card.id)"
              @click="collection.addCard(card.id)"
            >
              <div class="relative aspect-[2/3] bg-base-300">
                <img
                  v-if="!failedArt.has(card.id)"
                  :src="card.artPath"
                  alt=""
                  loading="lazy"
                  class="h-full w-full object-cover"
                  @error="failedArt.add(card.id)"
                />
                <span
                  v-else
                  class="absolute inset-0 grid place-items-center text-xs"
                  >Art pending</span
                >
              </div>
              <span class="block p-2 text-xs">
                <strong class="block">{{ card.title }}</strong>
                {{ card.points }} pts · {{ card.rarity }} ·
                {{ count(card.id) }}/{{
                  Math.min(collection.owned(card.id), CHAOS_COPY_LIMIT)
                }}
                <span class="block">{{ card.rules }}</span>
              </span>
            </button>
          </div>
        </div>
        <div class="flex self-start flex-col gap-2 rounded-xl bg-base-200 p-2">
          <p class="font-bold">Your deck</p>
          <div class="space-y-1">
            <button
              v-for="(id, index) in collection.draftCards"
              :key="index + ':' + id"
              type="button"
              class="btn btn-sm h-auto min-h-10 w-full justify-between whitespace-normal text-left"
              :disabled="locked"
              :aria-label="'Remove ' + cardById(id)?.title"
              @click="collection.removeCard(index)"
            >
              <span>{{ cardById(id)?.title }}</span
              ><span>−</span>
            </button>
            <p v-if="!collection.draftCards.length" class="text-sm opacity-70">
              Choose owned cards to begin.
            </p>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useCheckmateChaosCollectionStore } from '~/stores/checkmateChaosCollection'
import { COLLECTION_CARDS } from '~/utils/checkmateChaos/collection'
import {
  cardById,
  deckCost,
  COPY_LIMIT as CHAOS_COPY_LIMIT,
  DECK_POINTS as CHAOS_DECK_POINTS,
  DECK_SIZE as CHAOS_DECK_SIZE,
} from '~/utils/checkmateChaos/cards'
import { deckCopyCount } from '~/utils/checkmateChaos/deckBuilder'

const collection = useCheckmateChaosCollectionStore()
const search = ref('')
const confirmDelete = ref<string | null>(null)
const failedArt = reactive(new Set<string>())
const locked = computed(() => collection.busy || Boolean(collection.pending))
const points = computed(() => deckCost(collection.draftCards) ?? 0)
const count = (id: string) => deckCopyCount(collection.draftCards, id)
const available = computed(() =>
  COLLECTION_CARDS.filter(
    (card) =>
      collection.owned(card.id) > 0 &&
      (card.title + ' ' + card.rules)
        .toLowerCase()
        .includes(search.value.toLowerCase()),
  ),
)

function chooseSaved(event: Event) {
  confirmDelete.value = null
  const id = (event.target as HTMLSelectElement).value
  if (id) collection.editDeck(id)
  else collection.resetDraft()
}

async function removePreset() {
  const id = confirmDelete.value
  confirmDelete.value = null
  if (id) await collection.deleteDeck(id)
}
watch(
  () => collection.editingId,
  () => {
    confirmDelete.value = null
  },
)
onMounted(() => collection.load())
</script>
