<template>
  <div class="w-full text-[#f7e6c7]">
    <div class="grid grid-cols-2 gap-2">
      <button
        v-for="choice in families"
        :key="choice.key"
        type="button"
        class="group relative min-h-24 overflow-hidden rounded-xl border-2 bg-[#25312f] text-left shadow-lg transition hover:-translate-y-0.5 hover:border-[#ead39c] focus-visible:outline-2 focus-visible:outline-[#ffe6a0] sm:min-h-40"
        :class="
          selected.family === choice.key
            ? 'border-[#ffe29a] shadow-[#f5c66c]/20'
            : 'border-[#8f7a57]/50'
        "
        :aria-pressed="selected.family === choice.key"
        :disabled="choice.key === 'realm' && !realmDeckReady"
        @click="chooseFamily(choice.key)"
      >
        <div class="absolute inset-0 grid grid-cols-3">
          <img
            v-for="(photo, index) in preview(choice.key)"
            :key="choice.key + index"
            :src="photo"
            alt=""
            class="h-full w-full object-cover opacity-90"
          />
        </div>
        <div
          class="absolute inset-0 bg-linear-to-t from-[#182324] via-[#182324]/40 to-transparent"
        ></div>
        <div class="absolute bottom-0 p-2 sm:p-3">
          <p class="text-xs font-black drop-shadow sm:text-base">
            {{ choice.title }}
          </p>
          <p class="mt-0.5 hidden text-xs text-[#f5e4c8]/85 sm:block">
            {{ choice.description }}
          </p>
        </div>
        <span
          v-if="choice.key === 'realm' && !realmDeckReady"
          class="absolute right-1 top-1 rounded bg-[#1c2927]/95 px-1.5 py-0.5 text-[10px] font-bold text-[#f5dbab]"
        >
          {{ unlockedRealms.length ? 'Art pending' : 'Locked' }}
        </span>
        <span
          v-if="selected.family === choice.key"
          class="absolute right-2 top-2 rounded-full bg-[#ebd098] px-2 py-1 text-xs font-black text-[#2e362c]"
          >✓</span
        >
      </button>
    </div>

    <div
      class="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-[#bea070]/40 bg-[#1e2c2a]/90 p-2 text-xs sm:mt-3 sm:p-3"
    >
      <template v-if="selected.family === 'designed'">
        <span class="font-semibold"
          >✦ Thirty-six original fantasy card illustrations. Two-card matching
          with original game art.</span
        >
      </template>
      <template v-else-if="selected.family === 'realm'">
        <label class="flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <span class="font-bold">Earned realm:</span>
          <select
            class="min-w-0 max-w-full rounded-md border border-[#bdac7c] bg-[#2c3b35] p-1.5 text-[#f8edce]"
            :value="selected.realmId"
            @change="
              choose({
                realmId: Number(($event.target as HTMLSelectElement).value),
              })
            "
          >
            <option v-for="realm in readyRealms" :key="realm" :value="realm">
              {{ realmGalleryTitle(realm) }}
            </option>
          </select>
        </label>
        <span>30 story images + 2 cross-realm collaboration cards.</span>
        <span
          v-if="unlockedRealms.length > readyRealms.length"
          class="w-full text-[#e0cdad]"
          role="status"
        >
          {{ unlockedRealms.length - readyRealms.length }} earned realm decks
          are waiting for their complete artwork.
        </span>
      </template>
      <template v-else-if="selected.family === 'gallery'">
        <label class="flex items-center gap-1.5">
          <span class="font-semibold">Gallery:</span>
          <select
            class="rounded-md border border-[#bdac7c] bg-[#2c3b35] p-1.5 text-[#f8edce]"
            :value="selected.gallery"
            @change="
              choose({
                gallery: ($event.target as HTMLSelectElement).value as
                  'all' | 'collections' | 'generated',
              })
            "
          >
            <option value="all">All public images</option>
            <option value="collections">Chosen collection(s)</option>
            <option value="generated">Recently generated art</option>
          </select>
        </label>
        <button
          v-if="selected.gallery === 'collections'"
          type="button"
          class="rounded-lg border border-[#bdac7c] bg-[#405141] px-3 py-1.5 font-bold hover:bg-[#526c50]"
          @click="collectionsOpen = !collectionsOpen"
        >
          {{
            collectionsOpen ? 'Hide collection gallery' : 'Choose collections'
          }}
          · {{ selected.collectionIds.length }}
        </button>
      </template>
      <template v-else-if="selected.family === 'entities'">
        <label class="flex items-center gap-2">
          <span class="font-bold">Worlds of Kind Robots:</span>
          <select
            class="rounded-md border border-[#bdac7c] bg-[#2c3b35] p-1.5 text-[#f8edce]"
            :value="selected.entityKind"
            @change="
              choose({
                entityKind: ($event.target as HTMLSelectElement)
                  .value as DungeonEntityKind,
              })
            "
          >
            <option v-for="entity in kinds" :key="entity.id" :value="entity.id">
              {{ entity.label }}
            </option>
          </select>
        </label>
      </template>

      <label
        v-if="selected.family !== 'designed' && matureAvailable"
        v-show="selected.family !== 'realm'"
        class="ml-auto flex items-center gap-2 rounded-lg bg-[#29352d] px-2 py-1.5"
      >
        <span class="font-semibold">Artwork rating:</span>
        <select
          class="rounded-md border border-[#bdac7c] bg-[#2c3b35] p-1.5 text-[#f8edce]"
          :value="selected.includeMature ? 'mature' : 'safe'"
          @change="
            choose({
              includeMature:
                ($event.target as HTMLSelectElement).value === 'mature',
            })
          "
        >
          <option value="safe">Non-mature only</option>
          <option value="mature">Mature only</option>
        </select>
      </label>
      <span
        v-if="selected.family === 'gallery' || selected.family === 'entities'"
        class="w-full text-[11px] text-[#e0cdad]"
      >
        All-art uses public images only. Your explicitly chosen owned
        collections or recently generated works may also use your private art.
        <template v-if="matureAvailable"
          >Each rating uses only that rating, never a mixture.</template
        >
        A room requires at least 3 distinct loadable images, 4 for the Vault's
        last chamber.
      </span>
    </div>
    <div
      v-if="
        selected.family === 'gallery' &&
        selected.gallery === 'collections' &&
        collectionsOpen
      "
      class="mt-2"
    >
      <collection-picker
        :memory-deck-mode="true"
        title="Choose art collections"
        :mode="selected.collectionIds.length ? 'collections' : 'all'"
        :collection-id="null"
        :collection-ids="selected.collectionIds"
        @change="pickCollections"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useArtStore } from '~/stores/artStore'
import {
  realmGallery,
  realmGalleryTitle,
} from '~/utils/memoryDungeon/realmGallery'
import {
  DESIGNED_DUNGEON_ART,
  imageUrlForDeck,
  isEligibleDungeonArt,
  type DungeonDeckSelection,
  type DungeonDeckFamily,
  type DungeonEntityKind,
} from '~/utils/memoryDungeonDeck'
import type { CollectionPickerMode } from '@/components/art/collection-picker.vue'

const props = defineProps<{
  selected: DungeonDeckSelection
  matureAvailable: boolean
  unlockedRealms: number[]
  readyRealms: number[]
}>()
const emit = defineEmits<{ change: [choice: Partial<DungeonDeckSelection>] }>()
const artStore = useArtStore()
const collectionsOpen = ref(false)
const realmDeckReady = computed(() => props.readyRealms.length > 0)
const previewRealm = computed(() =>
  props.readyRealms.includes(props.selected.realmId)
    ? props.selected.realmId
    : props.readyRealms[0],
)
const families: {
  key: DungeonDeckFamily
  title: string
  description: string
}[] = [
  {
    key: 'designed',
    title: 'Enchanted Deck',
    description: 'Original painted sigils',
  },
  {
    key: 'realm',
    title: 'Realm Gallery',
    description: 'Collect 32 painted memories',
  },
  { key: 'gallery', title: 'Your Art', description: 'Random gallery memories' },
  {
    key: 'entities',
    title: 'Kind Robots',
    description: 'Dreams and creations',
  },
]
const kinds: { id: DungeonEntityKind; label: string }[] = [
  { id: 'dreams', label: 'Dreams' },
  { id: 'characters', label: 'Characters' },
  { id: 'bots', label: 'Bots' },
  { id: 'rewards', label: 'Rewards' },
  { id: 'scenarios', label: 'Scenarios' },
  { id: 'facets', label: 'Facets' },
]
const publicPreview = computed(() =>
  artStore.artImages
    .filter((image) =>
      isEligibleDungeonArt(
        image,
        props.selected.includeMature,
        props.matureAvailable,
      ),
    )
    .map(imageUrlForDeck)
    .filter(Boolean)
    .slice(0, 3),
)

function preview(family: DungeonDeckFamily): string[] {
  if (family === 'designed')
    return DESIGNED_DUNGEON_ART.slice(0, 3).map((art) => art.imagePath)
  if (family === 'realm')
    return realmDeckReady.value
      ? realmGallery(previewRealm.value ?? 1)
          .slice(0, 3)
          .map((card) => card.artPath)
      : ['/images/background/memorydungeon.webp']
  if (family === 'gallery')
    return publicPreview.value.length
      ? publicPreview.value
      : ['/images/background/memorydungeon.webp']
  return DESIGNED_DUNGEON_ART.slice(4, 7).map((art) => art.imagePath)
}
function chooseFamily(family: DungeonDeckFamily): void {
  if (family === 'realm') {
    if (!previewRealm.value) return
    choose({ family, realmId: previewRealm.value })
    return
  }
  choose({ family })
}
function choose(update: Partial<DungeonDeckSelection>): void {
  emit('change', update)
}
function pickCollections(value: {
  mode: CollectionPickerMode
  collectionId: number | null
  collectionIds: number[]
}): void {
  if (value.mode === 'manual') return
  const ids = value.collectionId ? [value.collectionId] : value.collectionIds
  choose({ gallery: ids.length ? 'collections' : 'all', collectionIds: ids })
}
</script>
