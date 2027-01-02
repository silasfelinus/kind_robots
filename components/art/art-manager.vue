<!-- /components/art/art-manager.vue -->
<template>
  <section class="kr-surface gap-0">
    <header-page-bar
      v-if="hasPageBar"
      :key="activeTab"
      :inline-landscape="activeTab === 'artjob'"
    >
      <div class="art-bar" data-testid="art-page-bar">
        <slot name="bar-start" />
        <div
          v-if="activeTab === 'gallery'"
          role="tablist"
          aria-label="Gallery view"
          class="tabs tabs-box tabs-sm shrink-0 flex-nowrap bg-base-200/70"
        >
          <button
            v-for="view in GALLERY_VIEWS"
            :key="view.value"
            type="button"
            role="tab"
            class="tab h-auto min-h-8 gap-1.5 rounded-xl px-3"
            :class="{ 'tab-active': galleryView === view.value }"
            :aria-selected="galleryView === view.value"
            @click="selectGalleryView(view.value)"
          >
            <icon :name="view.icon" class="kr-icon-3-5" />
            {{ view.label }}
          </button>
        </div>
        <div
          v-if="activeTab === 'artjob' && hasMounted && userStore.isAdmin"
          class="flex shrink-0 items-center gap-1"
          role="group"
          aria-label="Visible queue panels"
        >
          <button
            v-for="panel in QUEUE_VIEW_PANELS"
            :key="panel.key"
            type="button"
            class="btn btn-xs min-h-8 rounded-full px-3"
            :class="queuePanels[panel.key] ? 'btn-primary' : 'btn-outline'"
            :aria-pressed="queuePanels[panel.key]"
            :data-testid="`${panel.key}-queue-toggle`"
            @click="toggleQueuePanel(panel.key)"
          >
            {{ panel.label }}
          </button>
        </div>
        <slot name="bar-end" />
      </div>
    </header-page-bar>
    <div
      v-if="isLoadingManager && shouldLoadManagerData"
      class="flex h-full min-h-0 flex-1 items-center justify-center kr-panel"
    >
      <div class="flex flex-col items-center gap-3 text-center">
        <span class="kr-spinner-lg-primary" />
        <p class="kr-text-dim-sm-70">
          {{ managerLoadMessage }}
        </p>
      </div>
    </div>

    <div
      v-else-if="managerError && shouldLoadManagerData"
      class="kr-stage kr-note kr-note-error"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <span>{{ managerError }}</span>
        <button
          type="button"
          class="btn btn-error btn-sm rounded-2xl"
          @click="refreshManagerData"
        >
          Retry
        </button>
      </div>
    </div>

    <section
      v-else-if="activeTab === 'gallery'"
      class="kr-stage flex h-full flex-col"
    >
      <art-feed
        v-if="galleryView === 'images'"
        class="min-h-0 flex-1 overflow-hidden"
      />
      <art-gallery
        v-else
        class="min-h-0 flex-1 overflow-hidden"
        variant="dashboard"
        :show-header="false"
        :show-selected-panel="false"
        sync-collection-route
      />
    </section>

    <section
      v-else
      class="kr-stage h-full"
      @click.capture="
        activeTab === 'artjob' ? handleArtJobImageClick($event) : undefined
      "
    >
      <div
        :class="
          activeTab === 'artjob'
            ? 'flex h-full min-h-0 flex-col overflow-hidden p-0'
            : 'kr-scroll p-3'
        "
      >
        <div
          v-if="activeTab === 'generate'"
          class="flex min-h-full w-full flex-col gap-3"
        >
          <forum-art-generation-context
            v-if="forumPostId"
            :post-id="forumPostId"
          />
          <art-generator class="min-h-full w-full" />
        </div>

        <checkpoint-gallery
          v-else-if="activeTab === 'checkpoints'"
          class="min-h-full w-full"
          variant="dashboard"
          :show-header="false"
        />

        <div
          v-else-if="activeTab === 'styler'"
          class="grid min-h-full gap-3 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]"
        >
          <art-styler class="min-h-0" />
          <image-upload class="min-h-0" :show-model-connect="false" />
        </div>

        <stylist-manager
          v-else-if="activeTab === 'stylist'"
          class="min-h-full w-full"
        />

        <art-test
          v-else-if="activeTab === 'art-test'"
          class="min-h-full w-full"
          :show-header="false"
        />

        <coloring-book-manager
          v-else-if="activeTab === 'coloring'"
          class="min-h-full w-full"
        />

        <div
          v-else-if="activeTab === 'artjob'"
          class="flex min-h-0 flex-1 flex-col gap-2 p-2"
          data-testid="combined-queue-view"
        >
          <artjob-queue-browser
            v-if="hasMounted"
            class="art-queue-workspace min-h-0 flex-1 overflow-hidden"
          >
            <template #text>
              <section
                class="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
                aria-label="Text queue"
                data-testid="text-queue-panel"
              >
                <h2
                  class="flex shrink-0 flex-wrap items-center gap-2 border-b border-base-300 px-3 py-2 text-sm font-bold"
                >
                  Text queue
                  <span
                    v-for="chip in textQueueChips"
                    :key="chip.label"
                    class="badge badge-sm gap-1"
                    :class="chip.class"
                  >
                    {{ chip.value }} {{ chip.label }}
                  </span>
                </h2>
                <textjob-queue-browser class="min-h-0 flex-1 overflow-hidden" />
              </section>
            </template>
            <template #art-status>
              <h2
                class="flex shrink-0 flex-wrap items-center gap-2 px-2 py-1 text-sm font-bold text-base-content"
              >
                Art queue
                <span
                  v-for="chip in artQueueChips"
                  :key="chip.label"
                  class="badge badge-sm gap-1"
                  :class="chip.class"
                >
                  {{ chip.value }} {{ chip.label }}
                </span>
              </h2>
            </template>
            <template #art-actions>
              <artjob-failed-page-requeue class="shrink-0" />
            </template>
          </artjob-queue-browser>
        </div>

        <div
          v-else
          class="flex min-h-0 flex-1 items-center justify-center kr-note kr-note-warning"
        >
          Unknown image tab: {{ activeTab }}
        </div>
      </div>
    </section>

    <dialog
      ref="artPreviewDialog"
      class="modal"
      @click.self="closeArtPreview"
      @close="clearArtPreview"
    >
      <div
        class="modal-box flex h-[92vh] w-[96vw] max-w-7xl flex-col kr-panel-flat p-3"
      >
        <div class="flex items-center justify-between gap-3 px-1 pb-3">
          <div class="min-w-0">
            <h3 class="truncate text-sm font-semibold">
              {{ artPreviewTitle }}
            </h3>
            <p class="text-[11px] text-base-content/50">
              Finished ArtJob preview
            </p>
          </div>
          <button
            type="button"
            class="btn btn-circle btn-ghost btn-sm"
            aria-label="Close art preview"
            @click="closeArtPreview"
          >
            ✕
          </button>
        </div>

        <div
          class="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-2xl bg-base-200/60 p-2"
        >
          <img
            v-if="artPreviewSrc"
            :src="artPreviewSrc"
            class="max-h-full max-w-full rounded-2xl object-contain"
            :alt="artPreviewTitle"
          />
        </div>
      </div>
    </dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import { useRoute, useRouter } from '#app'
import { useArtJobStore, type QueuePanel } from '@/stores/artJobStore'
import { useArtStore } from '@/stores/artStore'
import { useCheckpointStore } from '@/stores/checkpointStore'
import { useLoadStore } from '@/stores/loadStore'
import { useNavStore } from '@/stores/navStore'
import { useServerStore } from '@/stores/serverStore'
import { useTextJobStore } from '@/stores/textJobStore'
import { useUserStore } from '@/stores/userStore'
import { querySelectionId, querySelectionSlug } from '@/utils/routeSelection'

type ArtTab =
  | 'generate'
  | 'gallery'
  | 'checkpoints'
  | 'styler'
  | 'stylist'
  | 'coloring'
  | 'art-test'
  | 'artjob'

type LegacyArtTab = ArtTab | 'upload'

const ART_JOB_REFRESH_INTERVAL_MS = 15_000
const GALLERY_VIEWS = [
  { value: 'images', label: 'Images', icon: 'kind-icon:image' },
  { value: 'collections', label: 'Collections', icon: 'kind-icon:folder' },
] as const
const ART_JOB_STATS_REFRESH_INTERVAL_MS = 60_000
const artJobStore = useArtJobStore()
const artStore = useArtStore()
const checkpointStore = useCheckpointStore()
const loadStore = useLoadStore()
const navStore = useNavStore()
const serverStore = useServerStore()
const textJobStore = useTextJobStore()
const userStore = useUserStore()
const route = useRoute()
const router = useRouter()
const routeCollection = computed(() =>
  querySelectionSlug(route.query.collection),
)
const galleryView = ref<(typeof GALLERY_VIEWS)[number]['value']>(
  routeCollection.value ? 'collections' : 'images',
)

function selectGalleryView(view: (typeof GALLERY_VIEWS)[number]['value']) {
  galleryView.value = view
  if (view === 'images' && routeCollection.value) {
    void router.push({ query: { ...route.query, collection: undefined } })
  }
}
const QUEUE_VIEW_PANELS = [
  { key: 'text', label: 'Text' },
  { key: 'art', label: 'Art' },
  { key: 'active', label: 'Active' },
  { key: 'groups', label: 'Groups' },
  { key: 'finished', label: 'Finished' },
] as const satisfies Array<{ key: QueuePanel; label: string }>
const queuePanels = computed(() => artJobStore.queuePanels)
function toggleQueuePanel(panel: QueuePanel): void {
  artJobStore.setQueuePanelOpen(panel, !artJobStore.queuePanels[panel])
}

type QueueChip = { label: string; value: number; class: string }

const hasMounted = ref(false)

function visibleChips(chips: QueueChip[]): QueueChip[] {
  if (!hasMounted.value) return []
  return chips.filter((chip) => chip.value > 0)
}

const artQueueChips = computed(() => {
  const depth = artJobStore.stats?.queueDepth ?? {}
  return visibleChips([
    { label: 'rendering', value: depth.RUNNING ?? 0, class: 'badge-info' },
    {
      label: 'pending',
      value:
        artJobStore.queuePanels.art || artJobStore.focusedJobId !== null
          ? 0
          : (depth.PENDING ?? 0),
      class: 'badge-ghost',
    },
    {
      label: 'failed',
      value:
        artJobStore.queuePanels.art || artJobStore.focusedJobId !== null
          ? 0
          : (depth.FAILED ?? 0),
      class: 'badge-error',
    },
  ])
})

const textQueueChips = computed(() => {
  const counts = textJobStore.status?.counts
  return visibleChips([
    { label: 'generating', value: counts?.CLAIMED ?? 0, class: 'badge-info' },
    { label: 'pending', value: counts?.PENDING ?? 0, class: 'badge-ghost' },
    { label: 'failed', value: counts?.FAILED ?? 0, class: 'badge-error' },
  ])
})

const defaultDashboardKey = 'art'
const defaultTab: ArtTab = 'generate'

const validTabs: LegacyArtTab[] = [
  'generate',
  'gallery',
  'checkpoints',
  'styler',
  'stylist',
  'coloring',
  'art-test',
  'artjob',
]

const isLoadingManager = ref(false)
const managerDataLoaded = ref(false)
const managerError = ref<string | null>(null)
const managerLoadMessage = ref(loadStore.randomLoadMessage())
const artPreviewDialog = ref<HTMLDialogElement | null>(null)
const artPreviewSrc = ref('')
const artPreviewTitle = ref('Generated art')
let artJobRefreshTimer: ReturnType<typeof setInterval> | null = null
let artJobStatsRefreshTimer: ReturnType<typeof setInterval> | null = null

const dashboardKey = computed(() => {
  return navStore.dashboardShell.dashboardKey || defaultDashboardKey
})

const activeTab = computed<ArtTab>(() => {
  const selectedTab = navStore.getDashboardTab(dashboardKey.value)

  if (!validTabs.includes(selectedTab as LegacyArtTab)) {
    return defaultTab
  }

  if (selectedTab === 'upload') {
    return 'styler'
  }

  return selectedTab as ArtTab
})

const slots = useSlots()
const hasPageBar = computed(
  () =>
    Boolean(slots['bar-start'] || slots['bar-end']) ||
    activeTab.value === 'gallery' ||
    activeTab.value === 'artjob',
)

const forumPostId = computed(() => querySelectionId(route.query.forumPost))
// Generate owns its startup data. Keeping it out of the manager-wide loading
// gate lets the form paint immediately instead of waiting on gallery-scale art
// hydration that the generator does not need.
const shouldLoadManagerData = computed(() => activeTab.value === 'styler')

const shouldLiveRefreshArtJobs = computed(
  () => userStore.isAdmin && activeTab.value === 'artjob',
)

async function loadManagerData(force = false) {
  if (!force && (managerDataLoaded.value || isLoadingManager.value)) return

  isLoadingManager.value = true
  managerError.value = null
  managerLoadMessage.value = loadStore.randomLoadMessage()

  try {
    await Promise.all([
      ...(force || !serverStore.hasLoaded
        ? [serverStore.initialize({ force, fetchRemote: true })]
        : []),
      artStore.initialize({
        force,
        fetchRemote: true,
        hydrateImages: false,
        initializeServerStore: false,
      }),
    ])

    if (!checkpointStore.selectedSampler) {
      checkpointStore.selectSamplerByName('Euler a')
    }
    managerDataLoaded.value = true
  } catch (error) {
    managerError.value =
      error instanceof Error ? error.message : 'Failed to load image manager.'
  } finally {
    isLoadingManager.value = false
  }
}

async function refreshManagerData() {
  await loadManagerData(true)
}

function stopArtJobLiveRefresh(): void {
  if (artJobRefreshTimer) {
    clearInterval(artJobRefreshTimer)
    artJobRefreshTimer = null
  }
  if (artJobStatsRefreshTimer) {
    clearInterval(artJobStatsRefreshTimer)
    artJobStatsRefreshTimer = null
  }
}

async function refreshArtJobRows(): Promise<void> {
  if (!import.meta.client || !shouldLiveRefreshArtJobs.value) return
  if (document.visibilityState !== 'visible') return
  if (artJobStore.loadingJobs) return

  await artJobStore.fetchJobs()
}

async function refreshArtJobStats(): Promise<void> {
  if (!import.meta.client || !shouldLiveRefreshArtJobs.value) return
  if (document.visibilityState !== 'visible') return
  if (artJobStore.loadingStats) return

  await artJobStore.fetchStats()
}

function syncArtJobLiveRefresh(): void {
  stopArtJobLiveRefresh()
  if (!import.meta.client || !shouldLiveRefreshArtJobs.value) return

  artJobRefreshTimer = setInterval(() => {
    void refreshArtJobRows()
  }, ART_JOB_REFRESH_INTERVAL_MS)
  artJobStatsRefreshTimer = setInterval(() => {
    void refreshArtJobStats()
  }, ART_JOB_STATS_REFRESH_INTERVAL_MS)
}

function handleVisibilityChange(): void {
  if (document.visibilityState === 'visible') {
    void refreshArtJobRows()
    void refreshArtJobStats()
  }
}

function handleArtJobImageClick(event: MouseEvent): void {
  const target = event.target
  if (!(target instanceof Element)) return

  const anchor = target.closest('a[href^="data:image/"]')
  if (!(anchor instanceof HTMLAnchorElement)) return

  const src = anchor.getAttribute('href') || ''
  if (!src) return

  event.preventDefault()
  event.stopPropagation()

  artPreviewSrc.value = src
  artPreviewTitle.value = anchor.title || 'Generated art'
  artPreviewDialog.value?.showModal()
}

function closeArtPreview(): void {
  artPreviewDialog.value?.close()
}

function clearArtPreview(): void {
  artPreviewSrc.value = ''
  artPreviewTitle.value = 'Generated art'
}

watch(shouldLiveRefreshArtJobs, syncArtJobLiveRefresh, { immediate: true })
watch(activeTab, () => {
  if (shouldLoadManagerData.value) {
    void loadManagerData()
  }
})

/**
 * Open the gallery on the ArtImage named in the route.
 *
 * The home page's art and animation rails link to /art?art=<id>
 * (utils/homeShowcase.ts SHOWCASE_DESTINATIONS), and /art opens on the
 * Generate tab by default -- so without this a click on a specific render
 * landed on the prompt form, which is the opposite of "leads to something".
 */
async function syncArtFromRoute(): Promise<void> {
  if (routeCollection.value) {
    galleryView.value = 'collections'
    navStore.setDashboardTab(dashboardKey.value, 'gallery')
    return
  }
  const id = querySelectionId(route.query.artId ?? route.query.art)
  if (!id) return

  galleryView.value = 'images'
  navStore.setDashboardTab(dashboardKey.value, 'gallery')
  await artStore.selectArtImage(id)
}

function openLinkedQueuePanel(): void {
  if (route.query.lane === 'text') {
    artJobStore.setQueuePanelOpen('text', true, { persist: false })
  }
  if (String(route.query.status).toUpperCase() === 'DONE') {
    artJobStore.setQueuePanelOpen('finished', true, { persist: false })
  }
}

let routeSyncReady = false
let unmounted = false

watch(
  () => [route.query.lane, route.query.status],
  () => {
    if (routeSyncReady) openLinkedQueuePanel()
  },
)
watch(
  () => [route.query.artId, route.query.art, route.query.collection],
  () => {
    if (routeSyncReady) void syncArtFromRoute()
  },
)

onMounted(async () => {
  artJobStore.loadQueuePanels()
  openLinkedQueuePanel()
  hasMounted.value = true
  document.addEventListener('visibilitychange', handleVisibilityChange)
  if (shouldLoadManagerData.value) {
    await loadManagerData()
  }
  if (unmounted) return
  await syncArtFromRoute()
  if (unmounted) return
  routeSyncReady = true
})

onBeforeUnmount(() => {
  unmounted = true
  routeSyncReady = false
  stopArtJobLiveRefresh()
  if (import.meta.client) {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }
})
</script>

<style scoped>
.art-queue-workspace {
  container-type: inline-size;
}

.art-bar {
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}
.art-bar::-webkit-scrollbar {
  display: none;
}
.art-bar > :deep(*) {
  flex: none;
}
</style>
