<!-- /components/art/art-facet-selector.vue -->
<template>
  <section class="space-y-2 kr-panel-flat p-3">
    <div class="flex items-center gap-2">
      <Icon name="kind-icon:tag" class="size-4 text-secondary" />
      <div class="min-w-0 flex-1">
        <h3 class="kr-text-bold-sm">{{ label }}</h3>
        <p v-if="!compact" class="kr-text-dim-xs">
          Canonical creative direction recorded on the ArtJob and finished
          image.
        </p>
      </div>
      <button
        v-if="modelValue.length"
        type="button"
        class="kr-btn-ghost-xs"
        @click="emitValue([])"
      >
        Clear
      </button>
    </div>

    <div v-if="selectedFacets.length" class="flex flex-wrap gap-1.5">
      <button
        v-for="facet in selectedFacets"
        :key="facet.id"
        type="button"
        class="badge badge-secondary h-auto min-h-7 gap-1 rounded-xl py-1 pl-1"
        :title="`${taxonomyLabel(facet.taxonomy)} · click to remove`"
        @click="removeFacet(facet.id)"
      >
        <span
          v-if="facetArtwork(facet)"
          class="kr-icon-5 overflow-hidden rounded-lg bg-base-200"
        >
          <img
            :src="facetArtwork(facet) || ''"
            :alt="`${facet.title} artwork`"
            class="kr-img-cover"
          />
        </span>
        {{ facet.title }}
        <span class="opacity-60">×</span>
      </button>
    </div>

    <div class="relative">
      <input
        ref="facetSearch"
        v-model="search"
        type="search"
        class="kr-input-sm w-full bg-base-200"
        placeholder="Search or browse styles, themes, moods, materials, traits…"
        @focus="open = true"
        @keydown.esc="open = false"
      />
      <button
        v-if="open"
        type="button"
        class="fixed inset-0 z-30 cursor-default"
        aria-hidden="true"
        tabindex="-1"
        @click="open = false"
      />
      <div
        v-if="open"
        ref="facetScroll"
        class="absolute z-40 max-h-80 w-full overflow-y-auto kr-panel-compact-2xs shadow-xl"
        :class="placement === 'up' ? 'bottom-full mb-1' : 'mt-1'"
        @scroll.passive="loadMoreFacets"
      >
        <nav
          class="flex gap-1 overflow-x-auto bg-base-100 p-1"
          aria-label="Facet categories"
        >
          <button
            type="button"
            class="btn btn-xs shrink-0"
            :class="selectedTaxonomy === null ? 'btn-primary' : 'btn-ghost'"
            @click="selectedTaxonomy = null"
          >
            All
          </button>
          <button
            v-for="category in categories"
            :key="category"
            type="button"
            class="btn btn-xs shrink-0"
            :class="selectedTaxonomy === category ? 'btn-primary' : 'btn-ghost'"
            @click="selectedTaxonomy = category"
          >
            {{ taxonomyLabel(category) }}
          </button>
        </nav>
        <div
          v-if="inspectedFacet"
          class="space-y-2 rounded-xl border border-base-300 bg-base-100 p-3"
        >
          <div class="flex items-center justify-between gap-2">
            <strong>{{ inspectedFacet.title }}</strong>
            <button
              ref="facetBack"
              type="button"
              class="btn btn-ghost btn-xs"
              @click="backToFacets"
            >
              Back
            </button>
          </div>
          <img
            v-if="facetArtwork(inspectedFacet)"
            :src="facetArtwork(inspectedFacet) || ''"
            :alt="inspectedFacet.title"
            class="max-h-40 w-full rounded-lg object-contain"
          />
          <p class="whitespace-pre-line text-sm">
            {{
              inspectedFacet.description ||
              inspectedFacet.flavorText ||
              inspectedFacet.title
            }}
          </p>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="!selectedSet.has(inspectedFacet.id) && !canAddFacet"
            @click="toggleInspectedFacet(inspectedFacet.id)"
          >
            {{
              selectedSet.has(inspectedFacet.id)
                ? 'Remove Facet'
                : canAddFacet
                  ? 'Add Facet'
                  : 'Selection full'
            }}
          </button>
        </div>
        <div v-show="!inspectedFacet">
          <template v-for="group in groupedResults" :key="group.taxonomy">
            <div
              class="kr-text-eyebrow flex items-center gap-2 bg-base-100/95 px-2 py-1 text-[10px] tracking-wide text-base-content/45 backdrop-blur"
            >
              <Icon name="kind-icon:tag" class="kr-icon-3" />
              {{ group.label }}
              <span class="font-semibold text-base-content/25">{{
                group.facets.length
              }}</span>
            </div>
            <div
              v-for="facet in group.facets"
              :key="facet.id"
              class="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-base-200"
            >
              <span
                class="kr-icon-9 flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-base-200"
              >
                <img
                  v-if="facetArtwork(facet)"
                  :src="facetArtwork(facet) || ''"
                  :alt="`${facet.title} artwork`"
                  class="kr-img-cover"
                  loading="lazy"
                />
                <Icon
                  v-else
                  :name="facet.icon || 'kind-icon:tag'"
                  class="kr-icon-4"
                />
              </span>
              <button
                type="button"
                class="min-w-0 flex-1 text-left disabled:opacity-40"
                :aria-pressed="
                  inspectOnClick ? selectedSet.has(facet.id) : undefined
                "
                :disabled="
                  !inspectOnClick && (selectedSet.has(facet.id) || !canAddFacet)
                "
                @click="
                  inspectOnClick ? inspectFacet(facet.id) : addFacet(facet.id)
                "
              >
                <span class="block truncate text-sm font-semibold">{{
                  facet.title
                }}</span>
                <span
                  v-if="facet.groupLabel"
                  class="block truncate text-[11px] text-base-content/45"
                >
                  {{ facet.groupLabel }}
                </span>
              </button>
              <button
                v-if="allowArtworkRequest && !facetArtwork(facet)"
                type="button"
                class="kr-btn-ghost-xs"
                :disabled="artRequests.requesting[facet.id]"
                :title="`Request curated artwork for ${facet.title}`"
                @click="requestArtwork(facet)"
              >
                <span
                  v-if="artRequests.requesting[facet.id]"
                  class="kr-spinner-xs"
                />
                <Icon v-else name="kind-icon:image" class="kr-icon-3-5" />
                {{ artRequests.requested[facet.id] ? 'Requested' : 'Art' }}
              </button>
              <button
                type="button"
                class="kr-btn-ghost-circle-xs"
                :disabled="selectedSet.has(facet.id) || !canAddFacet"
                aria-label="Add Facet"
                @click="addFacet(facet.id)"
              >
                <Icon name="kind-icon:plus" class="kr-icon-3-5" />
              </button>
            </div>
          </template>
          <button
            v-if="visibleCount < filteredMatches.length"
            type="button"
            class="btn btn-ghost btn-sm w-full"
            @click="visibleCount += FACET_PAGE_SIZE"
          >
            More Facets
          </button>
          <p v-if="catalog.loading" role="status" class="px-3 py-2 text-xs">
            Loading Facets…
          </p>
          <div
            v-else-if="catalog.error"
            role="alert"
            class="px-3 py-2 text-xs text-error"
          >
            {{ catalog.error }}
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              @click="loadCatalog"
            >
              Retry
            </button>
          </div>
          <p v-else-if="!hasResults" class="kr-text-dim-xs-45 px-3 py-3">
            {{
              search.trim()
                ? 'No matching canonical Facet.'
                : 'No Facets available yet.'
            }}
          </p>
        </div>
      </div>
    </div>

    <p v-if="requestMessage" class="text-xs" :class="requestMessageClass">
      {{ requestMessage }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import {
  useFacetCatalogStore,
  type FacetCatalogEntry,
  type FacetTaxonomy,
} from '@/stores/facetCatalogStore'
import { useFacetArtRequestStore } from '@/stores/facetArtRequestStore'
import { useArtRequestStore } from '@/stores/artRequestStore'
import { useUserStore } from '@/stores/userStore'
import {
  dailyDreamGalleryCategory,
  dailyDreamGalleryNearEnd,
} from '@/utils/dailyDreamGalleryPaging'
import { normalizeFacetLookupKey } from '@/utils/facetAliases'
import { resolveEntityArtwork } from '@/utils/artImageSrc'

const props = withDefaults(
  defineProps<{
    modelValue: number[]
    label?: string
    compact?: boolean
    taxonomies?: FacetTaxonomy[] | null
    placement?: 'up' | 'down'
    publicOnly?: boolean
    allowMature?: boolean
    ownerOnlyPrivate?: boolean
    allowArtworkRequest?: boolean
    inspectOnClick?: boolean
  }>(),
  {
    label: 'Creative Facets',
    compact: false,
    taxonomies: null,
    placement: 'down',
    publicOnly: false,
    allowMature: true,
    ownerOnlyPrivate: false,
    allowArtworkRequest: true,
    inspectOnClick: false,
  },
)

const placement = computed(() => props.placement)

const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const catalog = useFacetCatalogStore()
const artRequests = useFacetArtRequestStore()
const artRequestStore = useArtRequestStore()
const userStore = useUserStore()
const search = ref('')
const open = ref(false)
const FACET_PAGE_SIZE = 48
const visibleCount = ref(FACET_PAGE_SIZE)
const selectedTaxonomy = ref<FacetTaxonomy | null>(null)
const facetScroll = ref<HTMLElement | null>(null)
const facetSearch = ref<HTMLInputElement | null>(null)
const inspectedFacetId = ref<number | null>(null)
const facetBack = ref<HTMLButtonElement | null>(null)
let previousFacetFocus: HTMLElement | null = null
let savedFacetScroll = 0
const requestMessage = ref('')
const requestMessageClass = ref('text-success')
const selectedSet = computed(() => new Set(props.modelValue))
const canAddFacet = computed(() => selectedSet.value.size < 50)
const showMature = computed(() => userStore.showMature && props.allowMature)
function eligibleForDraft(facet: FacetCatalogEntry): boolean {
  if (!facet.isActive || (facet.isMature && !showMature.value)) return false
  if (props.publicOnly && !facet.isPublic) return false
  if (
    props.ownerOnlyPrivate &&
    !facet.isPublic &&
    facet.userId !== userStore.userId
  )
    return false
  return true
}
const allowedTaxonomies = computed(() =>
  props.taxonomies?.length ? new Set(props.taxonomies) : null,
)

const selectedFacets = computed(() => {
  const byId = new Map(catalog.entries.map((entry) => [entry.id, entry]))
  return props.modelValue
    .map((id) => byId.get(id))
    .filter((entry): entry is FacetCatalogEntry =>
      Boolean(entry && eligibleForDraft(entry)),
    )
})

// Turning mature content off must also drop mature Facets already staged --
// otherwise they stay invisible in the chip row and still ride to the ArtJob.
watch([showMature, () => catalog.entries.length], () => {
  if (showMature.value || !catalog.loaded) return
  const hidden = new Set(
    catalog.entries.filter((entry) => entry.isMature).map((entry) => entry.id),
  )
  if (!props.modelValue.some((id) => hidden.has(id))) return
  emitValue(props.modelValue.filter((id) => !hidden.has(id)))
})

const activeSearch = computed(() => normalizeFacetLookupKey(search.value))

const matches = computed(() => {
  const needle = activeSearch.value
  return catalog.entries.filter((facet) => {
    if (!eligibleForDraft(facet)) return false
    // The account-level maturity choice governs Facets the same way it governs
    // checkpoints and LoRAs. The catalog is fetched complete and SHARED with
    // character/reward/scenario builders, so the gate is applied here rather
    // than by refetching -- narrowing the fetch would starve those surfaces.
    if (!showMature.value && facet.isMature) return false
    if (
      allowedTaxonomies.value &&
      !allowedTaxonomies.value.has(facet.taxonomy)
    ) {
      return false
    }
    if (!needle) return true
    return [
      facet.title,
      facet.canonicalValue,
      facet.slug || '',
      facet.taxonomy,
      facet.groupLabel || '',
      ...facet.aliases,
    ].some((value) => normalizeFacetLookupKey(value).includes(needle))
  })
})

const categories = computed(() =>
  [...new Set(matches.value.map((facet) => facet.taxonomy))].sort((a, b) =>
    taxonomyLabel(a).localeCompare(taxonomyLabel(b)),
  ),
)

const filteredMatches = computed(() =>
  matches.value
    .filter(
      (facet) =>
        !selectedTaxonomy.value || facet.taxonomy === selectedTaxonomy.value,
    )
    .sort((a, b) =>
      taxonomyLabel(a.taxonomy).localeCompare(taxonomyLabel(b.taxonomy)),
    ),
)

const groupedResults = computed(() => {
  const groups = new Map<FacetTaxonomy, FacetCatalogEntry[]>()
  for (const facet of filteredMatches.value.slice(0, visibleCount.value)) {
    const list = groups.get(facet.taxonomy) ?? []
    list.push(facet)
    groups.set(facet.taxonomy, list)
  }
  return Array.from(groups.entries()).map(([taxonomy, facets]) => ({
    taxonomy,
    label: taxonomyLabel(taxonomy),
    facets,
  }))
})

const inspectedFacet = computed(
  () =>
    filteredMatches.value.find(
      (facet) => facet.id === inspectedFacetId.value,
    ) ?? null,
)

async function inspectFacet(id: number) {
  previousFacetFocus =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
  savedFacetScroll = facetScroll.value?.scrollTop ?? 0
  inspectedFacetId.value = id
  await nextTick()
  if (facetScroll.value) facetScroll.value.scrollTop = 0
  facetBack.value?.focus({ preventScroll: true })
}

async function backToFacets() {
  inspectedFacetId.value = null
  await nextTick()
  if (facetScroll.value) facetScroll.value.scrollTop = savedFacetScroll
  if (previousFacetFocus?.isConnected)
    previousFacetFocus?.focus({ preventScroll: true })
  if (!facetScroll.value?.contains(document.activeElement))
    facetSearch.value?.focus({ preventScroll: true })
  previousFacetFocus = null
}

function toggleInspectedFacet(id: number) {
  const entry = catalog.entries.find((facet) => facet.id === id)
  if (!entry || !eligibleForDraft(entry)) return
  if (selectedSet.value.has(id)) removeFacet(id)
  else if (canAddFacet.value) emitValue([...props.modelValue, id])
}

function loadMoreFacets() {
  const el = facetScroll.value
  if (
    el &&
    open.value &&
    !inspectedFacet.value &&
    visibleCount.value < filteredMatches.value.length &&
    dailyDreamGalleryNearEnd(el, 160)
  ) {
    visibleCount.value += FACET_PAGE_SIZE
  }
}

watch(categories, () => {
  selectedTaxonomy.value = dailyDreamGalleryCategory(
    selectedTaxonomy.value,
    categories.value,
  )
})
watch([activeSearch, selectedTaxonomy, open], () => {
  visibleCount.value = FACET_PAGE_SIZE
  inspectedFacetId.value = null
  previousFacetFocus = null
  savedFacetScroll = 0
  if (facetScroll.value) facetScroll.value.scrollTop = 0
})

// A previously inspected entry may vanish after a catalog or access change.
watch(inspectedFacet, async (entry) => {
  if (entry || inspectedFacetId.value === null) return
  inspectedFacetId.value = null
  previousFacetFocus = null
  savedFacetScroll = 0
  await nextTick()
  if (open.value) facetSearch.value?.focus({ preventScroll: true })
})
watch([open, filteredMatches, visibleCount, inspectedFacetId], async () => {
  await nextTick()
  loadMoreFacets()
})

const hasResults = computed(() =>
  groupedResults.value.some((group) => group.facets.length > 0),
)

async function loadCatalog() {
  if (catalog.loading) return
  try {
    await catalog.fetchCatalog({ includeMature: true, take: 1000 })
  } catch {
    // The store exposes the error and the picker offers a retry.
  }
}
onMounted(() => {
  if (!catalog.loaded) void loadCatalog()
})

function emitValue(ids: number[]): void {
  emit(
    'update:modelValue',
    [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))].slice(
      0,
      50,
    ),
  )
}

function addFacet(id: number): void {
  if (!canAddFacet.value) return
  const entry = catalog.entries.find((facet) => facet.id === id)
  if (!entry || !eligibleForDraft(entry)) return
  emitValue([...props.modelValue, id])
  search.value = ''
  open.value = false
}

function removeFacet(id: number): void {
  emitValue(props.modelValue.filter((value) => value !== id))
}

async function requestArtwork(facet: FacetCatalogEntry): Promise<void> {
  if (!props.allowArtworkRequest || !eligibleForDraft(facet)) return
  const path = await artRequests.requestPrimaryArtwork(facet)
  requestMessageClass.value = path ? 'text-success' : 'text-error'
  requestMessage.value = path
    ? `Queued curated artwork for ${facet.title} → ${path}`
    : artRequests.errors[facet.id] || 'Artwork request failed.'
  // Bridge into the shared, src-keyed ledger so every OTHER surface showing
  // this same picture (the Facets gallery, a Storybook genre card, …) also
  // reads it as "on its way" rather than blank or broken -- generalizing this
  // request beyond the Facet-id-keyed store it was recorded in above
  // (interface-vision/t-138).
  if (path) artRequestStore.markRequested(path)
}

function facetArtwork(facet: FacetCatalogEntry): string | null {
  return resolveEntityArtwork(facet)
}

function taxonomyLabel(taxonomy: string): string {
  return taxonomy
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}
</script>
