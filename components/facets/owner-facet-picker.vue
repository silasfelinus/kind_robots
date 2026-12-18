<!-- /components/facets/owner-facet-picker.vue -->
<template>
  <section class="space-y-3 kr-panel-flat p-4">
    <div class="flex flex-wrap items-center gap-2">
      <Icon name="kind-icon:tag" class="size-4 text-secondary" />
      <div class="min-w-0 flex-1">
        <h3 class="kr-text-bold-sm">{{ owner.label }} Facets</h3>
        <p class="kr-text-dim-xs">
          {{ owner.blurb }}
        </p>
      </div>
      <span v-if="loading || saving" class="kr-spinner-xs" />
      <span class="kr-badge-ghost-sm">{{ selectedFacets.length }}</span>
    </div>

    <div v-if="selectedFacets.length" class="flex flex-wrap gap-2">
      <button
        v-for="facet in selectedFacets"
        :key="facet.id"
        type="button"
        class="badge badge-secondary badge-lg h-auto min-h-8 gap-1 rounded-xl py-1 pl-1"
        :disabled="saving"
        @click="removeFacet(facet.id)"
      >
        <span
          v-if="artwork(facet)"
          class="kr-icon-6 shrink-0 overflow-hidden rounded-lg bg-base-200"
        >
          <img
            :src="artwork(facet) || ''"
            :alt="`${facet.title} artwork`"
            class="kr-img-cover"
          />
        </span>
        <span>{{ facet.title }}</span>
        <span class="text-secondary-content/60">×</span>
      </button>
    </div>

    <div class="relative">
      <input
        v-model="search"
        type="search"
        class="kr-input-sm w-full bg-base-200"
        :placeholder="owner.placeholder"
        @focus="showResults = true"
      />
      <div
        v-if="showResults && search.trim()"
        class="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto kr-panel-compact-2xs shadow-xl"
      >
        <button
          v-for="facet in searchResults"
          :key="facet.id"
          type="button"
          class="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-base-200 disabled:opacity-40"
          :disabled="selectedIds.has(facet.id) || saving"
          @click="addFacet(facet.id)"
        >
          <span
            class="kr-icon-10 flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-base-200"
          >
            <img
              v-if="artwork(facet)"
              :src="artwork(facet) || ''"
              :alt="`${facet.title} artwork`"
              class="kr-img-cover"
            />
            <Icon
              v-else
              :name="facet.icon || 'kind-icon:tag'"
              class="size-5 text-base-content/40"
            />
          </span>
          <span class="kr-badge-outline-xs shrink-0">
            {{ facet.taxonomy.replace(/_/g, ' ') }}
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm font-semibold">{{
              facet.title
            }}</span>
            <span class="kr-text-dim-xs-40 block truncate">
              {{ facet.aliases.join(' · ') }}
            </span>
          </span>
          <Icon name="kind-icon:plus" class="kr-icon-3-5 shrink-0" />
        </button>
        <p v-if="!searchResults.length" class="kr-text-dim-xs-40 px-3 py-3">
          No matching Facet.
        </p>
      </div>
    </div>

    <p v-if="!ownerId" class="kr-text-dim-xs-45">
      These choices will attach when the new {{ owner.label }} is saved.
    </p>
    <p v-if="errorMessage" class="kr-text-error-xs">{{ errorMessage }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useFacetStore, type FacetWithAliases } from '@/stores/facetStore'
import { useCharacterFacetStore } from '@/stores/characterFacetStore'
import { useRewardFacetStore } from '@/stores/rewardFacetStore'
import { normalizeFacetLookupKey } from '@/utils/facetAliases'
import { resolveEntityArtwork } from '@/utils/artImageSrc'

// What each kind of owner calls its Facets, and where they are kept.
const OWNERS = {
  character: {
    label: 'Character',
    blurb:
      'Species, archetype, quirks, and other reusable traits that shape this character independently of their name.',
    placeholder: 'Search species, archetypes, quirks, themes...',
    useStore: useCharacterFacetStore,
  },
  reward: {
    label: 'Reward',
    blurb:
      'Materials, colors, themes, and other reusable traits that shape the object independently of its name.',
    placeholder: 'Search materials, colors, themes, styles...',
    useStore: useRewardFacetStore,
  },
}

const props = withDefaults(
  defineProps<{
    modelValue: number[]
    kind: keyof typeof OWNERS
    ownerId?: number | null
  }>(),
  { ownerId: null },
)

const emit = defineEmits<{ 'update:modelValue': [value: number[]] }>()
const facetStore = useFacetStore()
const owner = OWNERS[props.kind]
const ownerFacetStore = owner.useStore()
const search = ref('')
const showResults = ref(false)
const errorMessage = ref('')

const loading = computed(() => ownerFacetStore.isLoading(props.ownerId))
const saving = computed(() => ownerFacetStore.isSaving(props.ownerId))
const selectedIds = computed(() => new Set(props.modelValue))
const selectedFacets = computed(() =>
  props.modelValue
    .map((id) => facetStore.facets.find((facet) => facet.id === id))
    .filter((facet): facet is FacetWithAliases => Boolean(facet)),
)
const searchResults = computed(() => {
  const needle = normalizeFacetLookupKey(search.value)
  if (!needle) return []
  return facetStore.activeFacets
    .filter((facet) => {
      const values = [
        facet.title,
        facet.slug,
        facet.canonicalValue,
        facet.taxonomy,
        ...facet.aliases,
      ]
      return values.some((value) =>
        normalizeFacetLookupKey(value || '').includes(needle),
      )
    })
    .slice(0, 30)
})

function artwork(facet: FacetWithAliases): string | null {
  return resolveEntityArtwork(facet)
}

async function loadAssigned(): Promise<void> {
  if (!props.ownerId || props.ownerId <= 0) return
  errorMessage.value = ''

  const result = await ownerFacetStore.fetchFacets(props.ownerId)
  if (!result.success || !result.data) {
    errorMessage.value =
      result.message || `${owner.label} Facets could not be loaded.`
    return
  }

  emit(
    'update:modelValue',
    result.data.map((facet) => facet.id),
  )
}

async function persist(next: number[]): Promise<void> {
  const previous = [...props.modelValue]
  emit('update:modelValue', next)
  if (!props.ownerId || props.ownerId <= 0) return
  errorMessage.value = ''

  const result = await ownerFacetStore.replaceFacets(props.ownerId, next)
  if (!result.success || !result.data) {
    emit('update:modelValue', previous)
    errorMessage.value =
      result.message || `${owner.label} Facets could not be saved.`
    return
  }

  emit(
    'update:modelValue',
    result.data.map((facet) => facet.id),
  )
}

async function addFacet(facetId: number): Promise<void> {
  if (selectedIds.value.has(facetId)) return
  await persist([...props.modelValue, facetId])
  search.value = ''
  showResults.value = false
}

async function removeFacet(facetId: number): Promise<void> {
  await persist(props.modelValue.filter((id) => id !== facetId))
}

onMounted(async () => {
  if (!facetStore.loaded) await facetStore.fetchFacets()
  await loadAssigned()
})

watch(
  () => props.ownerId,
  async (next, previous) => {
    if (next && next !== previous) await loadAssigned()
  },
)
</script>
