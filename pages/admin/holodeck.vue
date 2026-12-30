<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-testid="holodeck-admin"
  >
    <header-page-bar compact>
      <div class="flex min-w-0 flex-1 items-center gap-2 px-1">
        <span class="truncate text-sm font-black tracking-widest uppercase">
          Holodeck
        </span>
        <span class="badge badge-outline hidden shrink-0 sm:inline-flex"
          >Private preview</span
        >
        <span class="flex-1" />
        <button
          v-if="ready && userStore.isAdmin"
          type="button"
          class="btn btn-ghost btn-xs"
          :aria-pressed="showInventory"
          @click="toggleInventory"
        >
          {{ showInventory ? 'Rooms' : 'Inventory' }}
        </button>
        <button
          v-if="ready && userStore.isAdmin"
          type="button"
          class="btn btn-ghost btn-xs"
          :aria-pressed="showImports"
          @click="toggleImports"
        >
          {{ showImports ? 'Rooms' : 'Imported assets' }}
        </button>
        <NuxtLink
          v-if="ready && userStore.isAdmin && reviewJob !== null"
          to="/admin/holodeck"
          class="btn btn-ghost btn-xs"
        >
          All models
        </NuxtLink>
        <button
          v-if="ready && userStore.isAdmin && !showInventory && !showImports"
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="store.loading"
          @click="store.refresh(reviewJob)"
        >
          <icon name="kind-icon:refresh" class="size-4" />
          <span class="sr-only sm:not-sr-only">Refresh</span>
        </button>
      </div>
    </header-page-bar>

    <div v-if="!ready" class="grid flex-1 place-items-center">
      <span class="kr-spinner-lg-primary" />
    </div>
    <div v-else-if="!userStore.isAdmin" class="kr-note kr-note-error m-4 p-6">
      Administrator access required.
    </div>

    <HolodeckSpatialAudit v-else-if="showInventory" />
    <HolodeckImportedAssets v-else-if="showImports" />
    <div v-else class="holodeck-console min-h-0 flex-1 gap-3 p-3">
      <section
        class="relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-primary/30 bg-base-300"
        aria-label="Location reference preview"
      >
        <div class="holodeck-stage relative overflow-hidden">
          <img
            v-if="previewArt"
            :key="previewArt"
            :src="previewArt"
            :alt="
              store.showThreshold
                ? 'The Threshold atelier'
                : store.selected?.title || 'Location reference'
            "
            class="absolute inset-0 size-full object-cover"
            @load="recordPreviewLoad"
            @error="recordPreviewError"
          />
          <div
            v-else
            class="absolute inset-0 grid place-items-center bg-gradient-to-br from-base-200 via-base-300 to-primary/20"
          >
            <icon name="kind-icon:layers" class="size-16 text-primary/50" />
          </div>
          <template v-if="store.showThreshold && store.meshUrl">
            <div
              class="absolute inset-0 bg-gradient-to-t from-base-300/80 via-base-300/30 to-transparent"
            />
            <HolodeckMeshStage
              :src="store.meshUrl"
              :label="meshLabel"
              @rendered="meshRendered = $event"
            />
          </template>
        </div>
        <div class="shrink-0 bg-base-100/90 p-3">
          <p class="text-xs font-bold tracking-widest text-primary uppercase">
            {{
              store.showThreshold
                ? 'Holodeck · private preview'
                : 'Location reference · 2D'
            }}
          </p>
          <h2 class="truncate text-xl font-black">
            {{
              store.showThreshold
                ? meshRendered && store.meshShowcase
                  ? meshTitle
                  : 'The Threshold'
                : store.selected?.title || 'Select a location'
            }}
          </h2>
          <p
            v-if="store.showThreshold && store.meshShowcase && meshRendered"
            class="line-clamp-2 text-sm"
          >
            {{ meshSize }} Drag to turn it.
          </p>
          <p v-else-if="store.showThreshold" class="line-clamp-2 text-sm">
            Choose a location to begin preparing a shared world.
          </p>
          <p
            v-else-if="store.selected?.description"
            class="line-clamp-2 text-sm"
          >
            {{ store.selected.description }}
          </p>
        </div>
        <div
          class="flex flex-wrap items-center gap-2 border-t border-base-content/10 bg-base-100 p-3"
        >
          <button
            v-if="!store.showThreshold"
            type="button"
            class="btn btn-outline btn-xs"
            @click="store.returnToThreshold()"
          >
            Threshold
          </button>
          <span
            v-else
            class="text-xs opacity-70"
            data-testid="holodeck-threshold-art-receipt"
            role="status"
          >
            Threshold art:
            {{
              previewArt && loadedArt === previewArt ? 'Loaded' : 'Unverified'
            }}
          </span>
          <span
            v-if="store.showThreshold"
            class="text-xs opacity-70"
            data-testid="holodeck-project-receipt"
            role="status"
          >
            Project:
            {{
              store.projectReceipt === 'verified'
                ? 'Placement verified'
                : store.projectReceipt === 'mismatch'
                  ? 'Placement mismatch'
                  : store.projectReceipt === 'checking'
                    ? 'Checking'
                    : 'Unverified'
            }}
          </span>
          <span
            v-if="store.showThreshold"
            class="text-xs opacity-70"
            data-testid="holodeck-mesh-receipt"
            role="status"
          >
            3D piece:
            {{
              meshRendered && store.meshShowcase
                ? `Rendered · job ${store.meshShowcase.jobId} · ${meshCatalogLabel}`
                : store.meshState === 'ready' && store.meshShowcase
                  ? `Downloaded · job ${store.meshShowcase.jobId} · not drawn in this browser`
                  : store.meshState === 'loading'
                    ? 'Loading'
                    : store.meshState === 'none'
                      ? reviewJob === null
                        ? 'None delivered'
                        : 'This model is unavailable'
                      : store.meshState === 'error'
                        ? 'Unverified'
                        : 'Checking'
            }}
          </span>
          <div
            v-if="store.showThreshold && store.meshReview.length > 1"
            class="flex w-full min-w-0 items-center gap-1"
            data-testid="holodeck-mesh-step"
          >
            <button
              type="button"
              class="btn btn-sm shrink-0"
              :disabled="store.meshState === 'loading'"
              @click="store.stepMesh(-1)"
            >
              Previous
            </button>
            <select
              class="select select-bordered select-sm min-w-0 flex-1"
              aria-label="3D model to review"
              :value="store.meshCurrentId"
              :disabled="store.meshCataloging"
              @change="pickMesh"
            >
              <optgroup
                v-for="group in meshGroups"
                :key="group.label"
                :label="group.label"
              >
                <option
                  v-for="item in group.items"
                  :key="item.jobId"
                  :value="item.jobId"
                >
                  {{ meshReviewTitle(item) }}
                </option>
              </optgroup>
            </select>
            <button
              type="button"
              class="btn btn-sm shrink-0"
              :disabled="store.meshState === 'loading'"
              @click="store.stepMesh(1)"
            >
              Next
            </button>
          </div>
          <form
            v-if="
              store.showThreshold &&
              store.meshShowcase &&
              !store.meshShowcase.catalog &&
              meshRendered
            "
            class="flex flex-wrap items-center gap-2"
            data-testid="holodeck-mesh-catalog"
            @submit.prevent="store.catalogMesh(catalogTitle, catalogPublic)"
          >
            <input
              v-model="catalogTitle"
              type="text"
              maxlength="80"
              class="input input-bordered input-sm w-44"
              aria-label="Catalog title for this 3D model"
              placeholder="Title for the 3D catalog"
            />
            <label class="flex min-h-8 items-center gap-2 text-sm">
              <input
                v-model="catalogPublic"
                type="checkbox"
                class="checkbox checkbox-sm"
                :disabled="store.meshShowcase.isMature"
              />
              Public
            </label>
            <button
              type="submit"
              class="btn btn-primary btn-sm"
              :disabled="!catalogTitle.trim() || store.meshCataloging"
            >
              {{ store.meshCataloging ? 'Adding…' : 'Add to 3D catalog' }}
            </button>
          </form>
          <div
            v-if="store.showThreshold && store.meshShowcase && meshRendered"
            class="ml-auto flex flex-wrap items-center gap-2"
            data-testid="holodeck-mesh-delete"
          >
            <template v-if="confirmDelete">
              <span class="text-sm" role="alert">
                {{
                  store.meshShowcase.catalog
                    ? 'Delete it? Rooms using it lose it too.'
                    : 'Delete this model?'
                }}
              </span>
              <button
                type="button"
                class="btn btn-error btn-sm"
                @click="deleteShown"
              >
                Yes, delete
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-sm"
                @click="confirmDelete = false"
              >
                Keep
              </button>
            </template>
            <button
              v-else
              type="button"
              class="btn btn-outline btn-error btn-sm"
              :disabled="store.meshCataloging"
              @click="confirmDelete = true"
            >
              Delete
            </button>
          </div>
          <span
            v-if="store.meshCatalogError"
            class="text-xs text-error"
            role="alert"
            >{{ store.meshCatalogError }}</span
          >
        </div>
      </section>

      <aside
        class="flex min-h-0 flex-col gap-2 rounded-2xl border border-base-content/10 bg-base-100 p-3"
      >
        <div class="flex shrink-0 items-center gap-2">
          <img
            v-if="store.identityArt.picker"
            :key="store.identityArt.picker"
            :src="store.identityArt.picker"
            alt=""
            class="size-10 rounded-lg object-cover"
            @load="recordPickerLoad"
            @error="recordPickerError"
          />
          <label
            class="text-xs font-bold tracking-wide uppercase"
            for="holodeck-search"
          >
            Locations · {{ store.filtered.length }}
          </label>
        </div>
        <p
          class="text-xs opacity-70"
          data-testid="holodeck-picker-art-receipt"
          role="status"
        >
          Picker art:
          {{
            store.identityArt.picker &&
            loadedPickerArt === store.identityArt.picker
              ? 'Loaded'
              : 'Unverified'
          }}
        </p>
        <input
          id="holodeck-search"
          v-model="store.search"
          type="search"
          class="input input-bordered input-sm w-full"
          placeholder="Find a world"
        />
        <p v-if="store.error" role="alert" class="text-sm text-error">
          {{ store.error }}
        </p>
        <p v-else-if="store.loading" role="status" class="text-sm">
          Loading locations…
        </p>
        <p v-else-if="!store.filtered.length" class="text-sm opacity-70">
          No matching locations.
        </p>
        <div
          class="kr-scroll grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-2 overflow-y-auto"
        >
          <button
            v-for="location in store.filtered"
            :key="location.id"
            type="button"
            class="overflow-hidden rounded-xl border text-left focus-visible:outline focus-visible:outline-primary"
            :class="
              store.selectedId === location.id
                ? 'border-primary bg-primary/10'
                : 'border-base-content/15'
            "
            :aria-pressed="store.selectedId === location.id"
            @click="store.selectLocation(location.id)"
          >
            <div class="relative aspect-video bg-base-300">
              <img
                v-if="locationArt(location)"
                :src="locationArt(location)"
                alt=""
                loading="lazy"
                class="absolute inset-0 size-full object-cover"
                @error="hideBrokenImage"
              />
            </div>
            <span class="block truncate p-2 text-xs font-semibold">
              {{ location.title }}
            </span>
          </button>
        </div>
        <div class="shrink-0 space-y-2 border-t border-base-content/10 pt-2">
          <label
            class="block text-xs font-bold uppercase"
            for="holodeck-room-name"
          >
            Room draft · not saved
          </label>
          <input
            id="holodeck-room-name"
            v-model="store.roomName"
            class="input input-bordered input-sm w-full"
            :disabled="!store.selected"
            maxlength="120"
            placeholder="Choose a source first"
          />
          <div class="grid grid-cols-2 gap-2">
            <button type="button" class="btn btn-primary btn-sm" disabled>
              Create room
            </button>
            <button type="button" class="btn btn-outline btn-sm" disabled>
              Edit room
            </button>
          </div>
          <p class="text-xs opacity-70">
            Rooms can't be made from this page yet.
          </p>
        </div>
      </aside>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { meshReviewTitle, useHolodeckStore } from '@/stores/holodeckStore'
import type { DreamWithRelations } from '@/stores/dreamStore'
import { resolveArtImageSrc } from '@/utils/artImageSrc'

const userStore = useUserStore()
const store = useHolodeckStore()
const route = useRoute()
const reviewJob = computed(() => {
  const { mesh } = route.query
  if (mesh === undefined) return null
  return typeof mesh === 'string' ? mesh : ''
})
const ready = ref(false)
const showInventory = ref(false)
const showImports = ref(false)

function toggleInventory() {
  showInventory.value = !showInventory.value
  showImports.value = false
}

function toggleImports() {
  showImports.value = !showImports.value
  showInventory.value = false
}
const failedArt = ref('')
const loadedArt = ref('')
const loadedPickerArt = ref('')
const meshRendered = ref(false)
const catalogTitle = ref('')
const catalogPublic = ref(false)
const confirmDelete = ref(false)

const meshTitle = computed(() =>
  store.meshShowcase ? meshReviewTitle(store.meshShowcase) : '',
)
const meshGroups = computed(() => {
  const waiting = store.meshReview.filter((item) => !item.catalog)
  return [
    { label: `To approve (${waiting.length})`, items: waiting },
    {
      label: 'In the 3D catalog',
      items: store.meshReview.filter((item) => item.catalog),
    },
  ].filter((group) => group.items.length)
})

function pickMesh(event: Event) {
  if (event.target instanceof HTMLSelectElement)
    void store.openMesh(Number(event.target.value))
}
const meshSize = computed(() =>
  store.meshHeadsetCopy
    ? `Headset copy, ${store.meshHeadsetCopy.triangles.toLocaleString('en-US')} triangles.`
    : 'Full size, no headset copy yet.',
)
const meshCatalogLabel = computed(() => {
  const catalog = store.meshShowcase?.catalog
  if (!catalog) return 'private, not catalogued'
  return catalog.isPublic ? 'catalogued, public' : 'catalogued, private'
})
const meshLabel = computed(
  () => `${meshTitle.value}, a generated 3D model you can rotate`,
)

watch(
  () => store.meshUrl,
  () => {
    meshRendered.value = false
    catalogTitle.value = meshTitle.value
    catalogPublic.value = false
    confirmDelete.value = false
  },
)

function deleteShown() {
  confirmDelete.value = false
  void store.deleteMesh()
}

function hideBrokenImage(event: Event) {
  if (event.target instanceof HTMLImageElement) {
    event.target.style.visibility = 'hidden'
  }
}

function recordPreviewLoad(event: Event) {
  if (
    event.target instanceof HTMLImageElement &&
    event.target.getAttribute('src') === previewArt.value &&
    event.target.naturalWidth > 0
  ) {
    loadedArt.value = previewArt.value
  }
}

function recordPreviewError(event: Event) {
  if (
    event.target instanceof HTMLImageElement &&
    event.target.getAttribute('src') === previewArt.value
  ) {
    loadedArt.value = ''
    failedArt.value = previewArt.value
  }
}

function recordPickerLoad(event: Event) {
  if (
    event.target instanceof HTMLImageElement &&
    event.target.getAttribute('src') === store.identityArt.picker &&
    event.target.naturalWidth > 0
  ) {
    loadedPickerArt.value = store.identityArt.picker
  }
}

function recordPickerError(event: Event) {
  if (
    event.target instanceof HTMLImageElement &&
    event.target.getAttribute('src') === store.identityArt.picker
  ) {
    loadedPickerArt.value = ''
    hideBrokenImage(event)
  }
}

function locationArt(location: DreamWithRelations): string {
  return resolveArtImageSrc(location.ArtImage, location.imagePath || '')
}

watch(
  () => [store.selectedId, store.showThreshold],
  () => {
    failedArt.value = ''
    loadedArt.value = ''
  },
)

const previewArt = computed(() => {
  const src = store.showThreshold
    ? store.identityArt.threshold
    : store.selected
      ? locationArt(store.selected)
      : ''
  return src === failedArt.value ? '' : src
})

watch(
  () => store.identityArt.picker,
  () => {
    loadedPickerArt.value = ''
  },
  { flush: 'sync' },
)

watch(
  () => [
    userStore.isAdmin,
    userStore.userId,
    reviewJob.value,
    reviewJob.value !== null && userStore.showMature,
  ],
  () => {
    loadedArt.value = ''
    loadedPickerArt.value = ''
    store.clear()
    showInventory.value = false
    showImports.value = false
    if (ready.value && userStore.isAdmin) void store.refresh(reviewJob.value)
  },
)

onMounted(async () => {
  await userStore.initialize()
  ready.value = true
  if (userStore.isAdmin) await store.refresh(reviewJob.value)
})

onBeforeUnmount(() => store.clear())
</script>

<style scoped>
.holodeck-console {
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}
.holodeck-console > * {
  flex-shrink: 0;
}
.holodeck-console > aside {
  height: 28rem;
}
.holodeck-stage {
  height: clamp(14rem, 42dvh, 26rem);
}

@media (min-width: 768px) {
  .holodeck-console {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(16rem, 1fr);
    grid-template-rows: minmax(26rem, 1fr);
  }
  .holodeck-console > aside {
    height: auto;
  }
  .holodeck-stage {
    height: auto;
    min-height: 10rem;
    flex: 1 1 0%;
  }
}
</style>
