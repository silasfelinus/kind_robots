<template>
  <button
    ref="trigger"
    type="button"
    :class="triggerClass ?? 'btn btn-sm btn-outline shrink-0'"
    data-testid="memory-open-scrapbook"
    aria-haspopup="dialog"
    :aria-expanded="open"
    @click="openCollection('journey', $event)"
  >
    Scrapbook
  </button>
  <button
    v-if="showAchievements"
    type="button"
    :class="triggerClass ?? 'btn btn-sm btn-outline shrink-0'"
    data-testid="memory-open-achievements"
    aria-haspopup="dialog"
    :aria-expanded="open && selected === 'medals'"
    @click="openCollection('medals', $event)"
  >
    Achievements
  </button>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[75] flex items-center justify-center bg-[#080d14]/90 p-2 backdrop-blur-sm sm:p-4"
      @click.self="open = false"
      @keydown.esc.prevent.stop="open = false"
      @keydown="trapMemoryDialogTab($event, dialog)"
    >
      <section
        ref="dialog"
        role="dialog"
        aria-modal="true"
        :class="displaySettings.classes"
        aria-label="Memory Dungeon scrapbook"
        tabindex="-1"
        data-testid="memory-scrapbook"
        class="flex h-[min(92dvh,50rem)] w-[min(96vw,70rem)] min-h-0 flex-col overflow-hidden rounded-xl border-2 border-[#b69b72] bg-[#202a2a] text-[#f9edce] shadow-2xl outline-none"
      >
        <header
          class="flex shrink-0 items-center justify-between gap-2 border-b border-[#94795a] p-3"
        >
          <div>
            <h2 class="font-serif text-xl font-black">The scrapbook</h2>
            <p class="text-xs text-[#d5c7ab]">
              Stories remembered, not power purchased.
            </p>
          </div>
          <button
            type="button"
            class="btn btn-sm btn-outline"
            @click="open = false"
          >
            Close
          </button>
        </header>
        <nav
          class="flex shrink-0 flex-wrap gap-1 border-b border-[#94795a] p-2"
          aria-label="Scrapbook collections"
        >
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="rounded-lg border px-2 py-1 text-xs font-bold focus-visible:outline-2 focus-visible:outline-[#ffe0a8] sm:text-sm"
            :class="
              selected === tab.id
                ? 'border-[#ffe0a8] bg-[#554838]'
                : 'border-[#78654f] bg-[#2b3535]'
            "
            :aria-pressed="selected === tab.id"
            :data-testid="'memory-scrapbook-tab-' + tab.id"
            @click="selected = tab.id"
          >
            {{ tab.label }} · {{ tab.count }}
          </button>
        </nav>
        <div
          class="kr-scroll @container min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-5"
          :aria-label="tabs.find((tab) => tab.id === selected)?.label"
        >
          <template v-if="selected === 'journey'">
            <h3 class="font-serif text-lg font-bold">Current expedition</h3>
            <p class="mt-2 text-sm">
              {{ world.campaign.completed.length }}/12 realities completed ·
              {{ world.state.revealed.length }}/60 Briar paths revealed ·
              {{ world.state.attempts }} attempts
            </p>
            <p class="mt-2 text-sm">
              {{ world.state.hearts }} hearts ·
              {{ world.state.lanterns }} lanterns ·
              {{ world.state.wildflowers }} wildflowers
            </p>
            <h3 class="mt-5 font-serif text-lg font-bold">
              Finished expedition pages · {{ world.finishedRuns.length }}
            </h3>
            <p v-if="!world.finishedRuns.length" class="mt-2 text-sm">
              Complete a campaign or end a Classic expedition to add its page.
            </p>
            <article
              v-for="page in [...world.finishedRuns].reverse()"
              :key="page.id"
              class="mt-2 rounded-lg border border-[#78654f] p-3"
              data-testid="memory-finished-run"
            >
              <template v-if="page.mode === 'classic'">
                <h4 class="font-bold">
                  Classic Match · {{ classicOutcome[page.outcome] }}
                </h4>
                <p class="text-sm">
                  Floor {{ page.floor }} · {{ page.score }} points ·
                  {{ page.losses }} hearts lost
                </p>
                <p class="text-xs">Deck: {{ page.deck }}</p>
              </template>
              <template v-else>
                <h4 class="font-bold">
                  {{ memoryCoreEnding(page.progress)?.title }}
                </h4>
                <p class="text-sm">
                  {{ page.progress.completed.length }}/12 realities ·
                  {{ page.attempts ?? 'Unknown' }} Briar attempts ·
                  {{ page.hearts ?? 'Unknown' }} hearts remaining
                </p>
                <p v-if="page.prologue" class="text-xs">
                  Opening choice:
                  {{
                    page.prologue === 'terms'
                      ? 'Terms of the bargain'
                      : 'An anchor to home'
                  }}
                </p>
                <p
                  v-for="(decision, decisionRealm) in page.progress
                    .pairDecisions"
                  :key="decisionRealm"
                  class="text-xs"
                >
                  {{ decisionRealm }}:
                  {{ decision?.replaceAll('-', ' ') ?? 'Unrecorded' }}
                </p>
                <p v-if="page.progress.lastChoice" class="text-xs">
                  Final decision:
                  {{ page.progress.lastChoice.replaceAll('-', ' ') }}
                </p>
              </template>
              <time
                v-if="page.finishedAt"
                class="text-xs"
                :datetime="page.finishedAt"
                >{{ new Date(page.finishedAt).toLocaleString() }}</time
              >
              <p v-else class="text-xs">
                Recovered earlier ending; date unrecorded.
              </p>
            </article>
            <h3 class="mt-5 font-serif text-lg font-bold">Saved checkpoints</h3>
            <p class="text-xs text-[#d5c7ab]">
              Manage manual saves in the expedition settings. Rewinding never
              erases finished pages.
            </p>
            <article
              v-for="slot in checkpoints"
              :key="slot.index"
              class="mt-2 rounded-lg border border-[#78654f] p-3"
            >
              <h4 class="font-bold">Checkpoint {{ slot.index + 1 }}</h4>
              <p class="text-sm">{{ slot.preview.location }}</p>
              <p class="text-xs">{{ slot.preview.progress }}</p>
              <time class="text-xs" :datetime="slot.savedAt">{{
                new Date(slot.savedAt).toLocaleString()
              }}</time>
            </article>
            <p v-if="!checkpoints.length" class="mt-3 text-sm">
              No manual checkpoints yet.
            </p>
          </template>
          <template v-else-if="selected === 'cast'">
            <p class="mb-3 text-sm">
              Companions recruited in this expedition. A new journey can change
              these relationships.
            </p>
            <div
              class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-3"
            >
              <article
                v-for="ally in world.partyOffers.companions"
                :key="ally.id"
                class="overflow-hidden rounded-lg border border-[#78654f] bg-[#293533]"
              >
                <img
                  v-if="castArt(ally.id) && !failed.has(castArt(ally.id))"
                  :src="castArt(ally.id)"
                  alt=""
                  loading="lazy"
                  class="aspect-video w-full object-cover"
                  @error="failed.add(castArt(ally.id))"
                />
                <div class="p-3">
                  <h3 class="font-serif font-bold">{{ ally.name }}</h3>
                  <p class="text-xs">
                    Trust {{ ally.trust }} · Debt {{ ally.debt
                    }}{{
                      world.state.party.active === ally.id
                        ? ' · Active companion'
                        : ''
                    }}
                  </p>
                </div>
              </article>
            </div>
            <p v-if="!world.partyOffers.companions.length" class="text-sm">
              No recruited companions yet. Their stories wait on the road.
            </p>
          </template>
          <template v-else-if="selected === 'decks'">
            <p class="mb-3 text-sm">
              Each earned realm has 30 local faces and two collaboration faces.
              Artwork availability can affect deck selection, not the record of
              earning it.
            </p>
            <label
              v-if="world.unlockedRealms.length"
              class="flex flex-wrap items-center gap-2 text-sm"
            >
              Earned realm
              <select
                v-model.number="realm"
                class="max-w-full min-w-0 rounded border border-[#b69b72] bg-[#2b3535] p-2"
              >
                <option
                  v-for="id in world.unlockedRealms"
                  :key="id"
                  :value="id"
                >
                  {{ realmGalleryTitle(id) }}
                </option>
              </select>
            </label>
            <p v-else class="text-sm">
              Complete a realm to remember its illustrated deck.
            </p>
            <div
              class="mt-3 grid grid-cols-2 gap-2 @xl:grid-cols-4 @3xl:grid-cols-6"
            >
              <article
                v-for="card in cards"
                :key="card.id"
                class="overflow-hidden rounded border border-[#78654f]"
              >
                <img
                  v-if="!failed.has(card.artPath)"
                  :src="card.artPath"
                  :alt="card.title"
                  loading="lazy"
                  class="aspect-[2/3] w-full object-contain"
                  @error="failed.add(card.artPath)"
                />
                <p
                  v-else
                  class="flex aspect-[2/3] items-center justify-center p-1 text-center text-xs"
                >
                  Painting unavailable
                </p>
                <h3 class="p-2 text-xs font-bold">{{ card.title }}</h3>
                <p
                  v-if="card.role === 'collaboration'"
                  class="px-2 pb-2 text-[10px]"
                >
                  Collaboration
                </p>
              </article>
            </div>
          </template>
          <template v-else-if="selected === 'photos'">
            <p class="mb-3 text-sm">
              Recovered photographs only. Open the Earth Chronicle to record or
              revisit your interpretation.
            </p>
            <div class="grid gap-3 @xl:grid-cols-2">
              <article
                v-for="photo in world.earthPhotos"
                :key="photo.id"
                class="overflow-hidden rounded-lg border border-[#78654f]"
              >
                <img
                  v-if="!failed.has(photo.artPath)"
                  :src="photo.artPath"
                  :alt="photo.title"
                  loading="lazy"
                  class="aspect-video w-full object-cover"
                  @error="failed.add(photo.artPath)"
                />
                <div class="p-3">
                  <h3 class="font-serif font-bold">{{ photo.title }}</h3>
                  <p class="mt-1 text-sm">{{ photo.caption }}</p>
                  <p class="mt-2 text-xs">
                    {{
                      world.earthChronicle.responses[photo.id]
                        ? 'Reflection recorded'
                        : 'Reflection awaiting you'
                    }}
                  </p>
                </div>
              </article>
            </div>
            <p v-if="!world.earthPhotos.length" class="text-sm">
              No photographs remembered yet.
            </p>
          </template>
          <template v-else-if="selected === 'endings'">
            <p class="mb-3 text-sm">
              Only endings actually earned appear here. Unseen outcomes remain
              unnamed.
            </p>
            <div class="grid gap-3 @xl:grid-cols-2">
              <article
                v-for="ending in world.endingGallery"
                :key="ending.id"
                class="overflow-hidden rounded-lg border border-[#78654f]"
              >
                <img
                  v-if="!failed.has(ending.artPath)"
                  :src="ending.artPath"
                  :alt="ending.title"
                  loading="lazy"
                  class="aspect-video w-full object-contain"
                  @error="failed.add(ending.artPath)"
                />
                <div class="p-3">
                  <h3 class="font-serif font-bold">{{ ending.title }}</h3>
                  <p class="mt-2 text-sm">{{ ending.closing }}</p>
                </div>
              </article>
            </div>
            <p v-if="!world.endingGallery.length" class="text-sm">
              No campaign endings remembered yet.
            </p>
          </template>
          <template v-else>
            <p class="mb-3 text-sm">
              Medals survive a new expedition. Unearned stories remain
              concealed.
            </p>
            <GameAchievementStrip
              game="memory-dungeon"
              layout="icons"
              class="mb-3 rounded border border-[#78654f] p-3"
            />
            <div class="grid gap-3 @xl:grid-cols-2 @3xl:grid-cols-3">
              <article
                v-for="medal in earnedMedals"
                :key="medal.id"
                class="overflow-hidden rounded-lg border border-[#78654f]"
              >
                <img
                  v-if="!failed.has(medal.artPath)"
                  :src="medal.artPath"
                  alt=""
                  loading="lazy"
                  class="aspect-video w-full object-cover"
                  @error="failed.add(medal.artPath)"
                />
                <div class="p-3">
                  <h3 class="font-serif font-bold">{{ medal.title }}</h3>
                  <p class="mt-1 text-sm">{{ medal.description }}</p>
                  <p v-if="medal.echo" class="mt-2 text-xs">{{ medal.echo }}</p>
                </div>
              </article>
            </div>
            <p v-if="!earnedMedals.length" class="text-sm">
              No medals remembered yet.
            </p>
          </template>
        </div>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useMemoryWorldStore } from '~/stores/memoryWorldStore'
import { useMemoryDisplayStore } from '~/stores/memoryDisplayStore'
import { trapMemoryDialogTab } from '~/utils/memoryDungeon/dialogFocus'
import {
  realmGallery,
  realmGalleryTitle,
} from '~/utils/memoryDungeon/realmGallery'
import { memoryCoreEnding } from '~/utils/memoryDungeon/reimaginerCampaign'
import { memoryCheckpointPreview } from '~/utils/memoryDungeon/saveSlots'
import { worldEvent } from '~/utils/memoryDungeon/overworldEventCatalog'
import type { CompanionId } from '~/utils/memoryDungeon/party'
import GameAchievementStrip from '~/components/achievements/game-achievement-strip.vue'

defineProps<{ showAchievements?: boolean; triggerClass?: string }>()
const world = useMemoryWorldStore()
const displaySettings = useMemoryDisplayStore()
const open = ref(false)
const trigger = ref<HTMLButtonElement | null>(null)
const dialog = ref<HTMLElement | null>(null)
const selected = ref('journey')
const classicOutcome = {
  defeat: 'Defeated',
  retired: 'Retired',
  'deck-exhausted': 'Deck exhausted',
}
let returnTarget: HTMLElement | null = null
function openCollection(collection: string, event: MouseEvent): void {
  selected.value = collection
  returnTarget = event.currentTarget as HTMLElement
  open.value = true
}
const realm = ref(0)
const failed = reactive(new Set<string>())
const earnedMedals = computed(() =>
  world.briarAchievements.filter((medal) => medal.earned),
)
const cards = computed(() =>
  world.unlockedRealms.includes(realm.value) ? realmGallery(realm.value) : [],
)
const checkpoints = computed(() =>
  world.saveSlots.flatMap((slot, index) =>
    slot
      ? [
          {
            index,
            savedAt: slot.savedAt,
            preview: memoryCheckpointPreview(slot),
          },
        ]
      : [],
  ),
)
const tabs = computed(() => [
  {
    id: 'journey',
    label: 'Journeys',
    count: world.campaign.completed.length + '/12',
  },
  {
    id: 'cast',
    label: 'Companions',
    count: world.partyOffers.companions.length + '/6',
  },
  {
    id: 'decks',
    label: 'Cards',
    count: world.unlockedRealms.length * 32 + '/384',
  },
  { id: 'photos', label: 'Photos', count: world.earthPhotos.length + '/24' },
  {
    id: 'endings',
    label: 'Endings',
    count: world.endingGallery.length + '/32',
  },
  {
    id: 'medals',
    label: 'Medals',
    count: earnedMedals.value.length + '/' + world.briarAchievements.length,
  },
])
const castSites: Record<CompanionId, string> = {
  pip: '3,5',
  knight: '5,4',
  vesper: '3,2',
  scylla: '4,4',
  char: '4,4',
  oren: '4,3',
}
function castArt(id: CompanionId) {
  return worldEvent('e01', castSites[id])?.sceneArt.path ?? ''
}
watch(
  () => world.unlockedRealms,
  (ids) => {
    if (!ids.includes(realm.value)) realm.value = ids[0] ?? 0
  },
  { immediate: true },
)
watch(open, async (value, previous) => {
  await nextTick()
  if (value) {
    displaySettings.hydrate()
    dialog.value?.focus()
  } else if (previous) (returnTarget ?? trigger.value)?.focus()
})
</script>
