<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-3 p-3"
    data-testid="chaos-scrapbook"
  >
    <div class="flex shrink-0 flex-wrap gap-2">
      <button
        v-for="tab in tabs"
        :key="tab"
        type="button"
        class="btn btn-sm capitalize"
        :class="{ 'btn-primary': pane === tab }"
        :aria-pressed="pane === tab"
        @click="pane = tab"
      >
        {{ tab }}
      </button>
    </div>
    <div
      v-if="pane === 'cards'"
      class="kr-scroll min-h-0 flex-1 overflow-y-auto"
    >
      <p class="mb-2 text-sm">
        {{ owned.length }} / {{ COLLECTION_CARDS.length }} cards owned
      </p>
      <p v-if="!collection.snapshot" role="status">
        {{ collection.message || 'Loading collection…' }}
      </p>
      <div
        class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,8rem),1fr))] gap-2"
      >
        <article
          v-for="card in owned"
          :key="card.id"
          class="overflow-hidden rounded-lg border border-base-content/20 bg-base-200"
        >
          <img
            v-if="source(card.artPath)"
            :src="source(card.artPath)"
            alt=""
            loading="lazy"
            class="aspect-[2/3] w-full object-cover"
            @error="failed.add(source(card.artPath) || '')"
          />
          <div
            v-else
            class="grid aspect-[2/3] place-items-center bg-base-300 text-sm"
          >
            Art pending
          </div>
          <p class="p-2 text-sm font-bold">{{ card.title }}</p>
          <p class="px-2 pb-2 text-xs capitalize">
            {{ card.rarity }} · {{ collection.owned(card.id) }} owned
          </p>
        </article>
      </div>
    </div>
    <div
      v-else-if="pane === 'skins'"
      class="kr-scroll min-h-0 flex-1 overflow-y-auto"
    >
      <p class="mb-2 text-sm">
        All four board skins are available from Settings.
      </p>
      <div
        class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3"
      >
        <article
          v-for="(skin, key) in BOARD_SKINS"
          :key="key"
          class="rounded-xl bg-base-200 p-3"
        >
          <div
            class="grid aspect-square grid-cols-4 overflow-hidden rounded border"
            :style="{ borderColor: skin.edge }"
          >
            <div
              v-for="square in 16"
              :key="square"
              class="grid place-items-center text-2xl"
              :style="{
                backgroundColor:
                  (((square - 1) % 4) + Math.floor((square - 1) / 4)) % 2
                    ? skin.dark
                    : skin.light,
                color: skin.ink,
              }"
            >
              {{ square === 6 ? '♞' : square === 11 ? '♛' : '' }}
            </div>
          </div>
          <p class="mt-2 capitalize font-bold">{{ key }}</p>
        </article>
      </div>
    </div>
    <div
      v-else-if="pane === 'story'"
      class="kr-scroll min-h-0 flex-1 overflow-y-auto"
    >
      <p class="mb-2 text-sm">
        {{ history.chapters.length }} / {{ chapters.length }} chapters cleared ·
        {{ history.puzzles.length }} / {{ puzzleCount }} puzzles solved
      </p>
      <div
        class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-3"
      >
        <article
          v-for="chapter in chapters"
          :key="chapter.id"
          class="overflow-hidden rounded-xl bg-base-200"
        >
          <img
            v-if="
              history.chapters.includes(chapter.id) &&
              source(encounterPlatePath(chapter.id))
            "
            :src="source(encounterPlatePath(chapter.id))"
            alt=""
            loading="lazy"
            class="aspect-video w-full object-cover"
            @error="failed.add(source(encounterPlatePath(chapter.id)) || '')"
          />
          <div
            v-else
            class="grid aspect-video place-items-center bg-base-300 text-sm"
          >
            {{
              history.chapters.includes(chapter.id) ? 'Art pending' : 'Locked'
            }}
          </div>
          <p class="p-2 text-sm font-bold">{{ chapter.title }}</p>
        </article>
        <article
          v-for="plate in ENDING_PLATES"
          :key="plate.path"
          class="overflow-hidden rounded-xl bg-base-200"
        >
          <img
            v-if="
              history.endings.includes(plate.world + ':' + plate.outcome) &&
              source(plate.path)
            "
            :src="source(plate.path)"
            alt=""
            loading="lazy"
            class="aspect-video w-full object-cover"
            @error="failed.add(source(plate.path) || '')"
          />
          <div
            v-else
            class="grid aspect-video place-items-center bg-base-300 text-sm"
          >
            {{
              history.endings.includes(plate.world + ':' + plate.outcome)
                ? 'Art pending'
                : 'Locked'
            }}
          </div>
          <p class="p-2 text-sm capitalize">
            {{ worldTitle(plate.world) }} · {{ plate.outcome }}
          </p>
        </article>
      </div>
    </div>
    <div v-else class="kr-scroll min-h-0 flex-1 overflow-y-auto">
      <p v-if="!history.runs.length" class="text-sm">
        Finish a solo run to add its memento here.
      </p>
      <article
        v-for="run in [...history.runs].reverse()"
        :key="
          [run.world, run.seed, run.route, run.outcome, run.round].join(':')
        "
        class="mb-2 rounded-xl bg-base-200 p-3"
      >
        <p class="font-bold">
          {{ worldTitle(run.world) }} ·
          {{ run.outcome === 'victory' ? 'Victory' : 'Defeat' }}
        </p>
        <p class="text-sm capitalize">
          Seed {{ run.seed }} · {{ run.route || 'opening trial' }} · round
          {{ run.round + 1 }}
        </p>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useCheckmateChaosCollectionStore } from '~/stores/checkmateChaosCollection'
import { useCheckmateChaosArtStore } from '~/stores/checkmateChaosArt'
import { COLLECTION_CARDS } from '~/utils/checkmateChaos/collection'
import { CAMPAIGNS, PUZZLES } from '~/utils/checkmateChaos/campaigns'
import { encounterPlatePath } from '~/utils/checkmateChaos/artPaths'
import {
  CARD_PUZZLES,
  ENDING_PLATES,
} from '~/utils/checkmateChaos/campaignExtras'
import { BOARD_SKINS } from '~/utils/checkmateChaos/settings'
import type { Scrapbook } from '~/utils/checkmateChaos/scrapbook'

defineProps<{ history: Scrapbook }>()
const tabs = ['cards', 'skins', 'story', 'runs'] as const
const pane = ref<(typeof tabs)[number]>('cards')
const collection = useCheckmateChaosCollectionStore()
const art = useCheckmateChaosArtStore()
const failed = reactive(new Set<string>())
const owned = computed(() =>
  COLLECTION_CARDS.filter((card) => collection.owned(card.id) > 0),
)
const chapters = CAMPAIGNS.flatMap((world) => [...world.chapters])
const puzzleCount = PUZZLES.length + CARD_PUZZLES.length
const worldTitle = (id: string) =>
  CAMPAIGNS.find((world) => world.id === id)?.title || id
function source(path: string) {
  const resolved = art.source(path)
  return !failed.has(resolved)
    ? resolved
    : resolved !== path && !failed.has(path)
      ? path
      : undefined
}
onMounted(() => {
  void collection.load()
  void art.load()
})
</script>
