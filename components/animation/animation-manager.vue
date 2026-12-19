<!-- /components/animation/animation-manager.vue -->
<template>
  <section class="animation-manager-shell kr-unbound gap-4">
    <header-page-bar v-if="showHeader">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <Icon
          name="kind-icon:sparkles"
          class="hidden size-5 shrink-0 text-accent @md:block"
        />
        <p class="kr-text-dim-xs-60 min-w-0 flex-1 truncate">
          {{ store.galleryItems.length }} live catalog effects
          <span v-if="store.layeredEffectCount > 0" class="hidden @2xl:inline">
            · {{ store.layeredEffectCount }} layered on screen
          </span>
        </p>

        <div
          class="flex shrink-0 items-center gap-1"
          role="group"
          aria-label="Animation display toggles"
        >
          <button
            class="btn btn-square btn-sm rounded-lg"
            :class="butterfliesEnabled ? 'btn-primary' : 'btn-outline'"
            type="button"
            :aria-pressed="butterfliesEnabled"
            :title="
              butterfliesEnabled
                ? 'Turn butterflies off'
                : 'Turn butterflies on'
            "
            @click="toggleButterflies"
          >
            <Icon name="kind-icon:butterfly" class="kr-icon-4" />
            <span class="sr-only">Butterflies</span>
          </button>
        </div>

        <NuxtLink
          v-if="userStore.isAdmin"
          to="/admin/startup-manager"
          class="kr-btn btn-outline shrink-0"
          title="Per-game loading loops, messages and startup screensavers"
        >
          <Icon name="kind-icon:movie" class="kr-icon-4" />
          <span class="sr-only @xl:not-sr-only">Startup Manager</span>
        </NuxtLink>
        <NuxtLink
          to="/conductor"
          class="kr-btn btn-outline shrink-0"
          title="Animation development work lives in Conductor"
        >
          <Icon name="kind-icon:scroll" class="kr-icon-4" />
          <span class="sr-only @xl:not-sr-only">Conductor</span>
        </NuxtLink>
        <button
          v-if="store.layeredEffectCount > 0"
          class="kr-btn-ghost shrink-0"
          type="button"
          :title="
            'Clear ' +
            store.layeredEffectCount +
            ' layer' +
            (store.layeredEffectCount === 1 ? '' : 's')
          "
          @click="store.clearLayers()"
        >
          <Icon name="kind-icon:x" class="kr-icon-4" />
          <span class="sr-only @lg:not-sr-only"
            >Clear {{ store.layeredEffectCount }} layer{{
              store.layeredEffectCount === 1 ? '' : 's'
            }}</span
          >
        </button>
      </div>
    </header-page-bar>

    <div class="animation-manager-controls-grid grid gap-4">
      <animation-selector />
    </div>

    <div class="animation-manager-content-grid grid gap-4">
      <div class="effect-card-grid grid auto-rows-fr gap-3">
        <article
          v-for="effect in store.galleryItems"
          :key="effect.id"
          class="flex min-w-0 flex-col gap-3 kr-panel-muted-sm transition-shadow hover:shadow-lg"
          :class="store.selectedSlug === effect.id ? 'ring-2 ring-primary' : ''"
        >
          <button
            class="flex w-full items-start gap-3 text-left"
            type="button"
            @click="store.selectSlug(effect.id)"
          >
            <span
              class="kr-icon-12 flex shrink-0 items-center justify-center rounded-xl border bg-base-100/50"
              :style="{ borderColor: effect.color, color: effect.color }"
            >
              <Icon :name="effect.icon" class="kr-icon-6" />
            </span>

            <span class="min-w-0 flex-1">
              <span class="block truncate font-black text-base-content">
                {{ effect.label }}
              </span>
              <span class="kr-text-dim-xs-55 block truncate">
                {{ effect.id }}
              </span>
              <span class="kr-text-dim-xs-55 mt-0.5 block">
                {{ releaseLabel(effect.releasedAt) }}
              </span>
            </span>

            <span
              v-if="store.isLayerActive(effect.id)"
              class="kr-badge-primary-sm shrink-0"
            >
              Layered
            </span>
          </button>

          <p class="kr-text-dim-xs-60 min-h-10 leading-relaxed">
            {{ effect.tooltip }}
          </p>

          <div class="flex flex-wrap gap-1.5">
            <span class="kr-badge-ghost-sm">
              {{ surfaceLabel(effect.preferredSurface) }}
            </span>
            <span
              v-if="effect.generationSafe"
              class="kr-badge-outline-sm badge-success"
            >
              generation-safe
            </span>
            <span
              v-if="effect.blocksInput"
              class="kr-badge-outline-sm badge-warning"
            >
              captures input
            </span>
            <span
              v-if="
                startupManager.loaded &&
                !startupManager.startupEnabled(effect.id)
              "
              class="kr-badge-outline-sm badge-error"
            >
              off at startup
            </span>
          </div>

          <div class="mt-auto grid grid-cols-2 gap-2">
            <button
              class="kr-btn-xs-lg"
              :class="
                store.isPreviewing(effect.id) ? 'btn-secondary' : 'btn-outline'
              "
              type="button"
              :title="
                store.isPreviewing(effect.id)
                  ? 'Stop isolated preview'
                  : 'Preview this effect on a clean backdrop'
              "
              @click="store.previewEffect(effect.id)"
            >
              <Icon
                :name="
                  store.isPreviewing(effect.id)
                    ? 'kind-icon:x'
                    : 'kind-icon:eye'
                "
                class="kr-icon-3"
              />
              {{ store.isPreviewing(effect.id) ? 'Stop preview' : 'Preview' }}
            </button>

            <button
              class="kr-btn-xs-lg"
              :class="
                store.isLayerActive(effect.id) ? 'btn-primary' : 'btn-ghost'
              "
              type="button"
              :title="
                store.isLayerActive(effect.id)
                  ? 'Remove this persistent screen layer'
                  : 'Layer this effect across the app'
              "
              @click="store.toggleLayer(effect.id)"
            >
              <Icon name="kind-icon:layers" class="kr-icon-3" />
              {{ store.isLayerActive(effect.id) ? 'Unlayer' : 'Layer' }}
            </button>
          </div>
        </article>
      </div>

      <aside
        v-if="store.selectedItem"
        class="effect-detail flex flex-col gap-4 kr-panel-flat p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="kr-text-eyebrow text-xs tracking-wide text-primary">
              Catalog effect
            </p>
            <h3 class="kr-text-black-lg mt-1 text-base-content">
              {{ store.selectedItem.label }}
            </h3>
          </div>
          <button
            class="kr-btn-ghost-xs-plain"
            type="button"
            title="Close details"
            @click="store.selectSlug(null)"
          >
            <Icon name="kind-icon:x" class="kr-icon-4" />
          </button>
        </div>

        <div
          class="flex h-28 items-center justify-center rounded-2xl border border-base-300 bg-base-200"
          :style="{ color: store.selectedItem.color }"
        >
          <Icon :name="store.selectedItem.icon" class="h-14 w-14" />
        </div>

        <p class="kr-text-dim-sm-70 leading-relaxed">
          {{ store.selectedItem.tooltip }}
        </p>

        <dl class="grid gap-2 text-sm">
          <div
            class="kr-panel-flat flex items-center justify-between gap-3 p-3"
          >
            <dt class="font-bold">Released</dt>
            <dd>{{ releaseDate(store.selectedItem.releasedAt) }}</dd>
          </div>
          <div
            class="kr-panel-flat flex items-center justify-between gap-3 p-3"
          >
            <dt class="font-bold">Preferred surface</dt>
            <dd>{{ surfaceLabel(store.selectedItem.preferredSurface) }}</dd>
          </div>
          <div
            class="kr-panel-flat flex items-center justify-between gap-3 p-3"
          >
            <dt class="font-bold">Generation</dt>
            <dd>
              {{ store.selectedItem.generationSafe ? 'Safe' : 'Manual only' }}
            </dd>
          </div>
          <div
            class="kr-panel-flat flex items-center justify-between gap-3 p-3"
          >
            <dt class="font-bold">Input</dt>
            <dd>
              {{
                store.selectedItem.blocksInput
                  ? 'Captures input'
                  : 'Pass-through'
              }}
            </dd>
          </div>
        </dl>

        <div class="effect-detail-actions grid gap-2">
          <button
            class="kr-btn-primary-md-plain"
            type="button"
            @click="store.previewEffect(store.selectedItem.id)"
          >
            <Icon name="kind-icon:eye" class="kr-icon-4" />
            {{
              store.isPreviewing(store.selectedItem.id)
                ? 'Stop preview'
                : 'Preview effect'
            }}
          </button>

          <button
            class="kr-btn btn-outline"
            type="button"
            @click="store.toggleLayer(store.selectedItem.id)"
          >
            <Icon name="kind-icon:layers" class="kr-icon-4" />
            {{
              store.isLayerActive(store.selectedItem.id)
                ? 'Remove layer'
                : 'Add screen layer'
            }}
          </button>
        </div>

        <animation-startup-controls
          v-if="userStore.isAdmin && startupManager.loaded"
          :effect-id="store.selectedItem.id"
          :label="store.selectedItem.label"
          :blocks-input="store.selectedItem.blocksInput === true"
        />

        <p class="kr-text-dim-xs leading-relaxed">
          Build history lives in source control and Conductor. This page is the
          single runtime control room for previewing, layering, and startup
          behavior, beside the Startup Manager's per-game loading loops.
        </p>
      </aside>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useAnimationManagerStore } from '@/stores/animationManagerStore'
import {
  DEFAULT_PREFERENCES,
  useAnimationPreferenceStore,
} from '@/stores/animationPreferenceStore'
import { isAnimationEffectId, type FxRegion } from '@/stores/animationCatalog'
import { useStartupManagerStore } from '@/stores/startupManagerStore'
import { useUserStore } from '@/stores/userStore'

withDefaults(defineProps<{ showHeader?: boolean }>(), { showHeader: true })

const store = useAnimationManagerStore()
const preferenceStore = useAnimationPreferenceStore()
const startupManager = useStartupManagerStore()
const userStore = useUserStore()
const route = useRoute()
preferenceStore.initialize()

const lastButterflyCount = ref(DEFAULT_PREFERENCES.butterflies.count)
const butterfliesEnabled = computed(() => preferenceStore.butterflies.count > 0)

function releaseDate(value?: string): string {
  if (!value) return 'Legacy effect'
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeZone: 'America/Los_Angeles',
  }).format(new Date(value))
}

function releaseLabel(value?: string): string {
  return value ? `Released ${releaseDate(value)}` : 'Legacy effect'
}

function queryEffectId(): string | null {
  const value = Array.isArray(route.query.effect)
    ? route.query.effect[0]
    : route.query.effect
  return typeof value === 'string' ? value : null
}

function applyDeepLink(): void {
  const effectId = queryEffectId()
  if (!effectId || !isAnimationEffectId(effectId)) return

  store.selectSlug(effectId)
  const previewValue = Array.isArray(route.query.preview)
    ? route.query.preview[0]
    : route.query.preview
  if (previewValue === '1' && !store.isPreviewing(effectId)) {
    store.previewEffect(effectId)
  }
}

onMounted(async () => {
  applyDeepLink()
  await userStore.initialize()
  if (userStore.isAdmin && !startupManager.loaded) {
    await startupManager.fetchSnapshot()
  }
})
watch(() => [route.query.effect, route.query.preview], applyDeepLink)

function toggleButterflies(): void {
  if (butterfliesEnabled.value) {
    lastButterflyCount.value = preferenceStore.butterflies.count
    preferenceStore.updateButterflies({ count: 0 })
    return
  }

  preferenceStore.updateButterflies({
    count: Math.max(1, lastButterflyCount.value),
  })
}

function surfaceLabel(surface: FxRegion | 'fullscreen' | undefined): string {
  if (!surface || surface === 'fullscreen') return 'Fullscreen'
  return surface.charAt(0).toUpperCase() + surface.slice(1)
}
</script>

<style scoped>
.animation-manager-shell {
  container-name: animation-manager;
  container-type: inline-size;
}

.animation-manager-controls-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 32rem), 1fr));
}

.animation-manager-content-grid {
  grid-template-columns: minmax(0, 1fr);
}

.effect-card-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
}

.effect-detail-actions {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
}

@container animation-manager (min-width: 70rem) {
  .animation-manager-content-grid {
    grid-template-columns: minmax(0, 1fr) 20rem;
  }

  .effect-detail {
    position: sticky;
    top: 1rem;
    align-self: start;
  }
}
</style>
