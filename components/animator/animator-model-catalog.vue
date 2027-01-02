<template>
  <div
    class="studio-catalog-workbench m-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-base-content/20 bg-base-100 text-base-content"
    data-testid="studio-catalog-workbench"
  >
    <nav aria-label="Catalog collections" class="flex shrink-0 gap-2 px-3 pt-3">
      <button
        type="button"
        class="btn btn-sm"
        :aria-pressed="view === 'models'"
        @click="view = 'models'"
      >
        3D models
      </button>
      <button
        type="button"
        class="btn btn-sm"
        :aria-pressed="view === 'motions'"
        @click="view = 'motions'"
      >
        Animations
      </button>
    </nav>
    <LazyAnimatorMotionCatalog v-if="view === 'motions'" />
    <section
      v-else
      class="flex min-h-0 flex-1 flex-col gap-3 p-3"
      aria-label="Studio catalog"
    >
      <div class="flex shrink-0 flex-wrap items-baseline gap-x-2">
        <h2 class="text-xl font-bold">3D model catalog</h2>
        <a
          v-if="source !== 'all'"
          class="link studio-catalog-source-link text-base-content"
          :href="sourceInfo.home"
          target="_blank"
          rel="noopener noreferrer"
          >{{ sourceInfo.name }}</a
        >
        <a
          v-if="source !== 'all'"
          class="link studio-catalog-source-link text-sm text-base-content"
          :href="sourceInfo.license"
          target="_blank"
          rel="noopener noreferrer"
          >CC0</a
        >
        <span v-else class="badge badge-outline">CC0</span>
        <span class="badge badge-outline">Free</span>
      </div>
      <p class="text-sm">
        {{ sourceInfo.status }}
        One-click model import isn't connected here yet.
      </p>
      <div class="flex shrink-0 flex-wrap gap-2">
        <label class="flex shrink-0 items-center gap-2 text-sm font-semibold">
          <span>Source</span>
          <select
            v-model="source"
            aria-label="Catalog source"
            class="select select-bordered"
          >
            <option value="all">All model sources</option>
            <option value="poly-haven">Poly Haven</option>
            <option value="eidoverse">Eidoverse Worlds</option>
            <option value="eidoverse-toolkit">Eidoverse Toolkit</option>
          </select>
        </label>
        <input
          v-model="query"
          type="search"
          class="input input-bordered min-w-0 grow"
          aria-label="Search 3D models"
          placeholder="Search models…"
          maxlength="120"
        />
        <select
          v-if="categories.length"
          v-model="category"
          aria-label="Model category"
          class="select select-bordered"
        >
          <option value="">All categories</option>
          <option v-for="option in categories" :key="option">
            {{ option }}
          </option>
        </select>
      </div>
      <p v-if="catalog.loading" role="status" class="py-3">
        Loading {{ sourceInfo.name }} models…
      </p>
      <div v-else-if="catalog.error" class="flex flex-wrap items-center gap-2">
        <p role="alert">{{ catalog.error }}</p>
        <button
          type="button"
          class="btn btn-outline btn-sm"
          @click="catalog.load(source)"
        >
          Retry
        </button>
      </div>
      <template v-else>
        <ul
          v-if="source === 'all'"
          aria-label="Source totals"
          class="flex shrink-0 flex-wrap gap-2 text-xs"
        >
          <li v-for="summary in catalog.counts" :key="summary.provider">
            <button
              class="btn btn-xs btn-outline"
              type="button"
              @click="source = summary.provider"
            >
              {{ sources[summary.provider].name }}:
              {{
                catalog.unavailable.includes(summary.provider)
                  ? 'unavailable'
                  : summary.listed
              }}
              {{
                summary.listed !== summary.included
                  ? '(' + summary.included + ' additional)'
                  : ''
              }}
            </button>
          </li>
        </ul>
        <div
          v-if="catalog.unavailable.length"
          class="flex shrink-0 flex-wrap items-center gap-2 text-sm"
        >
          <p role="status">
            {{ catalog.unavailable.map((id) => sources[id].name).join(', ') }}
            unavailable. Showing the other sources.
          </p>
          <button
            type="button"
            class="btn btn-outline btn-xs"
            @click="retryMissingSources"
          >
            Retry missing sources
          </button>
        </div>
        <p role="status" class="shrink-0 text-sm">
          <span class="font-semibold"
            >{{ total }} {{ total === 1 ? 'model' : 'models' }}</span
          >
          <span v-if="total !== catalog.models.length">
            · {{ catalog.models.length }} in {{ sourceInfo.name }}</span
          >
          <span v-else> · {{ sourceInfo.name }}</span>
        </p>
        <div
          ref="results"
          class="kr-scroll min-h-0 flex-1 overflow-y-auto rounded-2xl border border-base-content/15 bg-base-200 p-3"
          aria-label="Model results"
        >
          <p v-if="!total">No models match these filters.</p>
          <ul
            v-else
            class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6"
          >
            <li v-for="item in visible" :key="keyFor(item)">
              <a
                :href="item.sourceUrl"
                :aria-label="
                  'Open ' + item.title + ' on ' + nameFor(item) + ' (new tab)'
                "
                target="_blank"
                rel="noopener noreferrer"
                class="block h-full overflow-hidden rounded-xl border border-base-content/20 bg-base-100 hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <div
                  class="relative grid aspect-square place-items-center bg-base-300"
                >
                  <span class="px-2 text-center text-sm">{{
                    item.thumbnail && failedImages.has(keyFor(item))
                      ? 'Preview failed to load'
                      : 'No preview available'
                  }}</span>
                  <img
                    v-if="item.thumbnail && !failedImages.has(keyFor(item))"
                    :src="item.thumbnail"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerpolicy="no-referrer"
                    class="absolute inset-0 h-full w-full object-cover"
                    @error="failedImages.add(keyFor(item))"
                  />
                </div>
                <div class="p-2">
                  <h3 class="break-words text-sm font-semibold">
                    {{ item.title }}
                  </h3>
                  <p v-if="source === 'all'" class="text-xs">
                    {{ providerNames(item) }}
                  </p>
                  <p v-if="item.previewKind" class="text-xs">
                    {{
                      item.previewKind === 'geometry-detail'
                        ? 'Geometry detail preview'
                        : 'Rendered geometry preview'
                    }}
                  </p>
                  <span class="text-xs underline">Open source asset</span>
                </div>
              </a>
            </li>
          </ul>
        </div>
        <nav
          v-if="pages > 1"
          aria-label="Catalog pages"
          class="flex shrink-0 items-center justify-center gap-2"
        >
          <button
            type="button"
            class="btn btn-sm"
            :disabled="page === 1"
            @click="gotoPage(page - 1)"
          >
            Previous
          </button>
          <span class="text-sm" aria-live="polite"
            >{{ page }} / {{ pages }}</span
          >
          <button
            type="button"
            class="btn btn-sm"
            :disabled="page === pages"
            @click="gotoPage(page + 1)"
          >
            Next
          </button>
        </nav>
      </template>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useStudioModelCatalogStore } from '@/stores/studioModelCatalogStore'
import { useUserStore } from '@/stores/userStore'
import {
  filterStudioCatalog,
  STUDIO_CATALOG_PAGE_SIZE,
  type StudioModelCatalogSource,
  type StudioCatalogModel,
} from '@/utils/studioModelCatalog'

const view = ref<'models' | 'motions'>('models')
const catalog = useStudioModelCatalogStore()
const user = useUserStore()
const sources = {
  all: {
    name: 'All model sources',
    home: '',
    license: '',
    status:
      'Free provider catalogs together. Byte-identical Eidoverse models appear once.',
  },
  'poly-haven': {
    name: 'Poly Haven',
    home: 'https://polyhaven.com/models',
    license: 'https://polyhaven.com/license',
    status: 'Browse and open a model at the source.',
  },
  eidoverse: {
    name: 'Eidoverse Worlds',
    home: 'https://github.com/anima-research/eidoverse-video',
    license:
      'https://github.com/anima-research/eidoverse-video/blob/8b37f0fee406f545b06b6cbeb54d78b4f8ac18e5/CREDITS.md#assets',
    status:
      'All bundled prop models in the audited Worlds production source, not approved for room placement.',
  },
  'eidoverse-toolkit': {
    name: 'Eidoverse Toolkit',
    home: 'https://github.com/SkyeShark/eidoverse-video',
    license:
      'https://github.com/SkyeShark/eidoverse-video/blob/9247e87a04d47089f12c31a7a995ba2f6d08065b/CREDITS.md#assets',
    status:
      'All published models from the pinned original toolkit’s model folder. Source images where available; labeled geometry renders fill the gaps. Separate from Worlds production.',
  },
} satisfies Record<
  StudioModelCatalogSource,
  { name: string; home: string; license: string; status: string }
>
const source = ref<StudioModelCatalogSource>('all')
const sourceInfo = computed(() => sources[source.value])
const query = ref('')
const category = ref('')
const page = ref(1)
const results = ref<HTMLElement>()
const failedImages = reactive(new Set<string>())
const categories = computed(() =>
  [...new Set(catalog.models.flatMap((model) => model.categories))].sort(),
)
const filtered = computed(() =>
  filterStudioCatalog(catalog.models, query.value, category.value),
)
const total = computed(() => filtered.value.length)
const pages = computed(() =>
  Math.max(1, Math.ceil(total.value / STUDIO_CATALOG_PAGE_SIZE)),
)
const visible = computed(() => {
  const start = (page.value - 1) * STUDIO_CATALOG_PAGE_SIZE
  return filtered.value.slice(start, start + STUDIO_CATALOG_PAGE_SIZE)
})

function keyFor(item: StudioCatalogModel) {
  return (item.provider ?? source.value) + ':' + item.id
}

function nameFor(item: StudioCatalogModel) {
  return sources[item.provider ?? source.value].name
}

function providerNames(item: StudioCatalogModel) {
  return (item.providers ?? (item.provider ? [item.provider] : []))
    .map((id) => sources[id].name)
    .join(' · ')
}

function retryMissingSources() {
  catalog.reset()
  gotoPage(1)
  void catalog.load(source.value)
}

function gotoPage(next: number) {
  page.value = next
  if (results.value) results.value.scrollTop = 0
}

watch([query, category], () => gotoPage(1))
watch(
  [() => user.user?.id, () => user.isAdmin, source],
  () => {
    catalog.reset()
    category.value = ''
    failedImages.clear()
    gotoPage(1)
    if (user.isAdmin) void catalog.load(source.value)
  },
  { flush: 'sync' },
)
onMounted(() => {
  if (user.isAdmin) void catalog.load(source.value)
})
onUnmounted(() => catalog.reset())
</script>

<style>
.studio-catalog-workbench {
  background-color: var(--color-base-100, #fff);
  color: var(--color-base-content, #17131c);
}

.studio-catalog-workbench .studio-catalog-source-link {
  color: inherit;
}

.studio-catalog-workbench .studio-catalog-source-link:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
</style>
