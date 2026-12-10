<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-3 p-3"
    data-testid="chaos-collection"
  >
    <div class="flex shrink-0 flex-wrap items-center gap-2">
      <button
        type="button"
        class="btn btn-sm"
        :class="{ 'btn-primary': pane === 'collection' }"
        @click="pane = 'collection'"
      >
        Collection
      </button>
      <button
        type="button"
        class="btn btn-sm"
        :class="{ 'btn-primary': pane === 'packs' }"
        @click="pane = 'packs'"
      >
        Packs
      </button>
      <button
        type="button"
        class="btn btn-sm"
        :class="{ 'btn-primary': pane === 'achievements' }"
        @click="pane = 'achievements'"
      >
        Achievements
      </button>
      <button
        type="button"
        class="btn btn-sm"
        :class="{ 'btn-primary': pane === 'quests' }"
        @click="pane = 'quests'"
      >
        Quests
      </button>
      <span v-if="collection.snapshot" class="badge badge-lg badge-outline"
        >{{ collection.coins }} coins</span
      >
      <span v-if="collection.snapshot" class="text-xs opacity-70"
        >{{ distinct }} / {{ COLLECTION_CARDS.length }} collected</span
      >
      <button
        type="button"
        class="btn btn-ghost btn-xs ml-auto"
        :disabled="collection.busy || Boolean(collection.pending)"
        @click="refreshCollection"
      >
        Refresh
      </button>
    </div>
    <div
      v-if="collection.message || collection.pending"
      class="flex shrink-0 flex-wrap items-center gap-2 text-sm"
      role="status"
    >
      <span>{{ collection.message }}</span>
      <button
        v-if="collection.pending"
        type="button"
        class="btn btn-sm btn-warning"
        :disabled="collection.busy"
        @click="collection.retry()"
      >
        Recover transaction
      </button>
    </div>
    <div
      v-if="pane === 'achievements'"
      class="kr-scroll min-h-0 flex-1 overflow-y-auto"
      data-testid="chaos-achievements"
    >
      <p class="mb-2 text-sm" role="status">
        {{ collection.snapshot?.claimedAwards.length ?? 0 }} /
        {{ COLLECTION_AWARDS.length }} claimed
      </p>
      <div
        class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-3"
      >
        <article
          v-for="award in COLLECTION_AWARDS"
          :key="award.id"
          class="flex flex-col gap-2 rounded-xl border border-base-content/20 bg-base-200 p-3"
          :data-testid="'chaos-award-' + award.id"
        >
          <div class="flex items-center gap-2">
            <img
              v-if="
                artSource(
                  '/images/checkmate-chaos/achievements/' + award.id + '.webp',
                )
              "
              :src="
                artSource(
                  '/images/checkmate-chaos/achievements/' + award.id + '.webp',
                )
              "
              alt=""
              class="h-14 w-14 rounded-lg object-cover"
              @error="markFailed($event)"
            />
            <span v-else aria-hidden="true" class="text-2xl">{{
              ['♙', '♞', '♛'][award.tier - 1]
            }}</span>
            <h2 class="font-bold">{{ award.title }}</h2>
          </div>
          <p class="text-sm">{{ award.description }}</p>
          <button
            type="button"
            class="btn btn-sm mt-auto"
            :class="{ 'btn-primary': canClaim(award.id) }"
            :disabled="locked || !canClaim(award.id)"
            @click="
              collection.submit({ kind: 'claim-award', awardId: award.id })
            "
          >
            {{
              collection.snapshot?.claimedAwards.includes(award.id)
                ? 'Claimed'
                : '+' + award.coins + ' coins'
            }}
          </button>
        </article>
      </div>
    </div>
    <div
      v-else-if="pane === 'quests'"
      class="flex min-h-0 flex-1 flex-col gap-2"
      data-testid="chaos-quests"
    >
      <div class="flex shrink-0 flex-wrap gap-2">
        <button
          v-for="cadence in cadences"
          :key="cadence"
          type="button"
          class="btn btn-sm capitalize"
          :class="{ 'btn-primary': questCadence === cadence }"
          :aria-pressed="questCadence === cadence"
          @click="questCadence = cadence"
        >
          {{ cadence }}
        </button>
      </div>
      <p class="text-xs opacity-70">
        Daily quests reset at midnight Pacific; weekly quests reset Monday.
        Progress counts verified collection transactions and completed online
        battles.
      </p>
      <div
        class="kr-scroll grid min-h-0 flex-1 content-start gap-2 overflow-y-auto"
      >
        <article
          v-for="row in visibleQuests"
          :key="row.quest.id"
          :data-testid="'chaos-quest-' + row.quest.id"
          class="rounded-xl border border-base-content/20 bg-base-200 p-3"
        >
          <div class="flex items-start justify-between gap-2">
            <div>
              <h2 class="font-bold">{{ row.quest.title }}</h2>
              <p class="text-sm">{{ row.quest.description }}</p>
            </div>
            <button
              type="button"
              class="btn btn-sm"
              :class="{ 'btn-primary': row.complete && !row.claimed }"
              :disabled="locked || !row.complete || row.claimed"
              @click="
                collection.submit({
                  kind: 'claim-quest',
                  questId: row.quest.id,
                  period: row.period,
                })
              "
            >
              {{ row.claimed ? 'Claimed' : '+' + row.coins + ' coins' }}
            </button>
          </div>
          <progress
            class="progress progress-primary w-full"
            :value="row.progress"
            :max="row.quest.target"
            :aria-label="row.quest.title + ' progress'"
          />
          <p class="text-xs">{{ row.progress }} / {{ row.quest.target }}</p>
        </article>
        <p v-if="!visibleQuests.length" class="text-sm">
          Sign in and load your collection to see quests.
        </p>
      </div>
    </div>
    <template v-else-if="pane === 'collection'">
      <div class="flex shrink-0 flex-wrap items-center gap-2">
        <input
          v-model="search"
          aria-label="Find cards"
          placeholder="Find a card"
          class="input input-bordered input-sm min-w-0"
        />
        <select
          v-model="rarity"
          aria-label="Filter rarity"
          class="select select-bordered select-sm"
        >
          <option value="">All rarities</option>
          <option v-for="tier in tiers" :key="tier" :value="tier">
            {{ tier }}
          </option>
        </select>
        <select
          v-model="ownership"
          aria-label="Filter ownership"
          class="select select-bordered select-sm"
          :disabled="!collection.snapshot"
        >
          <option value="all">All cards</option>
          <option value="owned">Owned</option>
          <option value="missing">Unowned</option>
          <option value="duplicates">Sellable duplicates</option>
        </select>
        <span class="text-xs">{{ filtered.length }} shown</span>
      </div>
      <div
        class="kr-scroll grid min-h-0 flex-1 grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] content-start gap-3 overflow-y-auto"
      >
        <article
          v-for="card in filtered"
          :key="card.id"
          class="overflow-hidden rounded-xl border border-base-content/20 bg-base-200"
        >
          <div class="relative aspect-[2/3] bg-base-300">
            <img
              v-if="artSource(card.artPath)"
              :key="artSource(card.artPath)"
              :src="artSource(card.artPath)"
              alt=""
              loading="lazy"
              class="h-full w-full object-cover"
              @error="markFailed($event)"
            />
            <span
              v-else
              class="absolute inset-0 grid place-items-center text-xs opacity-70"
              >Art pending</span
            >
            <span
              v-if="collection.snapshot"
              class="badge absolute right-1 top-1"
              >{{ collection.owned(card.id) }} owned</span
            >
          </div>
          <div class="space-y-1 p-2">
            <p class="font-bold">{{ card.title }}</p>
            <p class="text-xs capitalize" :class="rarityClass(card.rarity)">
              {{ card.rarity }} · {{ card.points }} pts
            </p>
            <p class="text-xs">{{ card.rules }}</p>
            <button
              v-if="collection.sellable(card.id) > 0"
              type="button"
              class="btn btn-outline btn-xs w-full"
              :disabled="locked"
              @click="
                collection.submit({ kind: 'sell', cardId: card.id, count: 1 })
              "
            >
              Sell 1 · +{{ card.sellValue }} coins
            </button>
          </div>
        </article>
      </div>
    </template>
    <div v-else class="kr-scroll min-h-0 flex-1 overflow-y-auto">
      <div
        class="mx-auto flex max-w-4xl flex-wrap items-center justify-center gap-5 p-3"
      >
        <div
          class="relative aspect-[2/3] w-36 overflow-hidden rounded-2xl bg-base-300 sm:w-48"
        >
          <img
            v-if="artSource(packPath)"
            :key="artSource(packPath)"
            :src="artSource(packPath)"
            alt="Checkmate Chaos booster"
            class="h-full w-full object-cover"
            @error="markFailed($event)"
          />
          <div
            v-else
            class="grid h-full place-content-center gap-1 text-center"
          >
            <span class="text-5xl">♞</span
            ><span class="font-bold">Booster</span>
          </div>
        </div>
        <div class="flex flex-col gap-3">
          <p class="text-xl font-bold">{{ PACK_SIZE }} collectible cards</p>
          <p class="text-sm">Per-card odds · duplicates possible</p>
          <div
            v-for="tier in tiers"
            :key="tier"
            class="flex justify-between gap-6 text-sm capitalize"
          >
            <span :class="rarityClass(tier)">{{ tier }}</span>
            <span>{{ RARITY_WEIGHTS[tier] }}%</span>
          </div>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="locked || collection.coins < PACK_PRICE"
            @click="collection.submit({ kind: 'open' })"
          >
            Open booster · {{ PACK_PRICE }} coins
          </button>
          <p
            v-if="collection.snapshot && collection.coins < PACK_PRICE"
            class="text-xs opacity-70"
          >
            Not enough coins.
          </p>
        </div>
      </div>
      <div
        v-if="collection.revealed.length"
        class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3 p-2"
        data-testid="chaos-booster-reveal"
        aria-label="Booster results"
      >
        <article
          v-for="(id, index) in collection.revealed"
          :key="index + ':' + id"
          class="overflow-hidden rounded-xl border border-base-content/20 bg-base-200"
        >
          <div class="relative aspect-[2/3] bg-base-300">
            <img
              v-if="artSource(byId.get(id)?.artPath)"
              :key="artSource(byId.get(id)?.artPath)"
              :src="artSource(byId.get(id)?.artPath)"
              alt=""
              class="h-full w-full object-cover"
              @error="markFailed($event)"
            />
            <span
              v-else
              class="absolute inset-0 grid place-items-center text-xs opacity-70"
              >Art pending</span
            >
          </div>
          <p class="p-2 text-center text-sm font-bold">
            {{ byId.get(id)?.title }}
          </p>
          <p
            v-if="collection.revealedNew[index] !== undefined"
            class="text-center text-xs"
          >
            <span
              class="badge badge-sm"
              :class="
                collection.revealedNew[index]
                  ? 'badge-success'
                  : 'badge-outline'
              "
            >
              {{ collection.revealedNew[index] ? 'New card' : 'Duplicate' }}
            </span>
          </p>
          <p
            class="pb-2 text-center text-xs capitalize"
            :class="rarityClass(byId.get(id)?.rarity)"
          >
            {{ byId.get(id)?.rarity }}
          </p>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useCheckmateChaosArtStore } from '~/stores/checkmateChaosArt'
import { useCheckmateChaosCollectionStore } from '~/stores/checkmateChaosCollection'
import {
  COLLECTION_CARDS,
  PACK_PRICE,
  PACK_SIZE,
  RARITY_WEIGHTS,
  type Rarity,
} from '~/utils/checkmateChaos/collection'

import {
  COLLECTION_AWARDS,
  collectionAwardEligible,
  type CollectionAwardId,
} from '~/utils/checkmateChaos/collectionAwards'

const collection = useCheckmateChaosCollectionStore()
function canClaim(id: CollectionAwardId) {
  const snapshot = collection.snapshot
  return Boolean(
    snapshot &&
    !snapshot.claimedAwards.includes(id) &&
    collectionAwardEligible(snapshot.state, id, snapshot.decks),
  )
}
const props = defineProps<{
  initialPane?: 'collection' | 'packs' | 'achievements' | 'quests'
}>()
const pane = ref(props.initialPane ?? 'collection')
const cadences = ['daily', 'weekly', 'evergreen'] as const
const questCadence = ref<(typeof cadences)[number]>('daily')
const visibleQuests = computed(() =>
  (collection.snapshot?.quests ?? []).filter(
    (row) => row.cadence === questCadence.value,
  ),
)
watch(
  () => collection.revealRequestId,
  (id) => {
    if (id) pane.value = 'packs'
  },
)
const search = ref('')
const rarity = ref('')
const ownership = ref('all')
const failedArt = reactive(new Set<string>())
const art = useCheckmateChaosArtStore()
const packPath = '/images/checkmate-chaos/booster-pack.webp'

function artSource(path?: string) {
  if (!path) return undefined
  const source = art.source(path)
  if (!failedArt.has(source)) return source
  return source !== path && !failedArt.has(path) ? path : undefined
}

function markFailed(event: Event) {
  const source = (event.target as HTMLImageElement).getAttribute('src')
  if (source) failedArt.add(source)
}

function refreshCollection() {
  failedArt.clear()
  void art.load(true)
  void collection.load()
}
const tiers = Object.keys(RARITY_WEIGHTS) as Rarity[]
const byId = new Map(COLLECTION_CARDS.map((card) => [card.id, card]))
const distinct = computed(
  () => COLLECTION_CARDS.filter((card) => collection.owned(card.id) > 0).length,
)
const locked = computed(
  () => collection.busy || Boolean(collection.pending) || !collection.snapshot,
)
const filtered = computed(() =>
  COLLECTION_CARDS.filter(
    (card) =>
      (!rarity.value || card.rarity === rarity.value) &&
      (card.title + ' ' + card.rules)
        .toLowerCase()
        .includes(search.value.toLowerCase()) &&
      (!collection.snapshot ||
        ownership.value === 'all' ||
        (ownership.value === 'owned' && collection.owned(card.id) > 0) ||
        (ownership.value === 'missing' && collection.owned(card.id) === 0) ||
        (ownership.value === 'duplicates' && collection.sellable(card.id) > 0)),
  ),
)
function rarityClass(tier?: Rarity) {
  return {
    'text-success': tier === 'uncommon',
    'text-info': tier === 'rare',
    'text-secondary': tier === 'epic',
  }
}
onMounted(() => {
  void art.load()
  void collection.load()
})
</script>
