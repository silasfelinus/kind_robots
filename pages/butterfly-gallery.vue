<template>
  <main
    ref="pageRootRef"
    class="butterfly-gallery-page kr-stage kr-scroll h-full min-h-0 overflow-auto"
  >
    <div v-if="!ready" class="grid h-full min-h-80 place-items-center">
      <span class="kr-spinner-lg-primary" />
    </div>

    <div
      v-else-if="!userStore.isAdmin"
      class="mx-auto mt-8 max-w-xl kr-note kr-note-error p-8 text-center font-normal"
    >
      <p class="kr-text-black-xl text-base-content">
        Administrator access required
      </p>
      <p class="kr-text-dim-sm mt-2">
        Butterfly Gallery curates private and mature art and is restricted to
        administrators.
      </p>
    </div>

    <div
      v-else
      class="butterfly-stage"
      :data-status="gallery.status"
      :data-batch="gallery.batchMode"
    >
      <div class="room-layer">
        <div class="warehouse-backdrop" aria-hidden="true" />

        <div
          ref="runwaySlotRef"
          class="runway-slot"
          data-animation-slot="butterfly-runway"
          aria-hidden="true"
        >
          <img
            v-if="runwayCyclingEnabled && runwayClipVisible && runwayClip"
            :key="runwayClip.url"
            :src="runwayClip.url"
            :alt="runwayClip.alt"
            class="runway-clip"
          />
          <div v-if="runwayCyclingEnabled" class="far-butterflies">
            <span
              v-for="butterfly in FAR_BUTTERFLIES"
              :key="butterfly.id"
              class="far-butterfly"
              :style="butterfly.style"
            >
              <img :src="FAR_BUTTERFLY_URL" alt="" />
            </span>
          </div>
        </div>
      </div>

      <div class="drop-funnel" aria-hidden="true">
        <div class="drop-funnel-neck" />
        <div class="drop-funnel-bell" />
        <div ref="funnelMouthRef" class="drop-funnel-mouth" />
      </div>

      <div
        ref="foregroundButterflySlotRef"
        class="foreground-butterfly-slot"
        data-animation-slot="foreground-butterfly"
        aria-hidden="true"
      >
        <img
          v-if="foregroundButterflyVisible"
          :src="FOREGROUND_BUTTERFLY_CLIP_URL"
          :alt="FOREGROUND_BUTTERFLY_CLIP_ALT"
          class="loop-clip"
        />
      </div>

      <div class="stage-top">
        <div class="queue-toolbar">
          <button
            type="button"
            class="gallery-utility"
            :class="{ 'gallery-utility-active': showFilters }"
            title="Queue filters"
            @click="showFilters = !showFilters"
          >
            <Icon name="kind-icon:sliders" class="kr-icon-4" />
            <span class="sr-only">Toggle queue filters</span>
          </button>
          <button
            type="button"
            class="gallery-utility"
            :class="{ 'gallery-utility-active': showPresetEditor }"
            title="Sorting bin and action presets"
            @click="showPresetEditor = !showPresetEditor"
          >
            <Icon name="kind-icon:settings" class="kr-icon-4" />
            <span class="sr-only">Toggle sorting presets</span>
          </button>
          <button
            type="button"
            class="gallery-utility"
            :class="{ 'gallery-utility-active': showViewSettings }"
            title="How many images to sort at once"
            @click="showViewSettings = !showViewSettings"
          >
            <Icon name="kind-icon:view-grid" class="kr-icon-4" />
            <span class="sr-only">Toggle image view settings</span>
          </button>
          <ButterflyGalleryGroupMenu
            heading="Folders"
            icon="kind-icon:folder"
            :items="gallery.folderSummaries"
            :active="gallery.filters.folder"
            @select="gallery.toggleFolderFilter"
          />
          <ButterflyGalleryGroupMenu
            heading="Collections"
            icon="kind-icon:tag"
            :items="gallery.collectionSummaries"
            :active="gallery.filters.collection"
            renamable
            @select="gallery.toggleCollectionFilter"
            @rename="gallery.renameCollection"
          />
          <button
            type="button"
            class="queue-select-toggle"
            :class="{ 'queue-select-toggle-active': gallery.batchMode }"
            :aria-pressed="gallery.batchMode"
            title="Select several images to edit together"
            @click="gallery.setBatchMode(!gallery.batchMode)"
          >
            <Icon name="kind-icon:check" class="kr-icon-3" />
            {{ gallery.batchMode ? 'Selecting' : 'Select' }}
          </button>
          <span class="queue-count">
            <span v-if="gallery.isLoadingMore" class="kr-spinner-xs" />
            {{ gallery.remainingCount }} / {{ gallery.pile.length }}
          </span>
        </div>

        <ButterflyGalleryBatchBar v-if="gallery.batchMode" />

        <section
          v-if="showFilters"
          class="queue-filter-panel kr-panel"
          aria-label="Queue filters"
        >
          <div class="queue-filter-row">
            <label class="queue-filter-field queue-filter-search">
              <Icon name="kind-icon:search" class="kr-icon-3 opacity-60" />
              <input
                v-model="searchModel"
                type="search"
                class="kr-input-sm"
                placeholder="Search prompt"
              />
            </label>

            <label class="queue-filter-field">
              <span class="kr-text-dim-xs">State</span>
              <select v-model="processedModel" class="kr-select-sm">
                <option value="all">All</option>
                <option value="unprocessed">Unprocessed</option>
                <option value="processed">Processed</option>
              </select>
            </label>

            <label class="queue-filter-field">
              <span class="kr-text-dim-xs">Rating</span>
              <select v-model="ratingModel" class="kr-select-sm">
                <option value="">Any</option>
                <option v-for="n in 5" :key="n" :value="String(n)">
                  {{ n }}★
                </option>
              </select>
            </label>

            <label class="queue-filter-field">
              <span class="kr-text-dim-xs">Match</span>
              <select v-model="matchStateModel" class="kr-select-sm">
                <option value="all">Any</option>
                <option value="matched">Matched</option>
                <option value="unmatched">Unmatched</option>
                <option value="missing">Missing provenance</option>
              </select>
            </label>

            <label class="queue-filter-field">
              <span class="kr-text-dim-xs">Trash</span>
              <select v-model="trashViewModel" class="kr-select-sm">
                <option value="active">Active</option>
                <option value="trashed">Trashed</option>
                <option value="all">All</option>
              </select>
            </label>

            <button
              type="button"
              class="kr-btn btn-ghost btn-sm"
              @click="gallery.resetFilters()"
            >
              Reset
            </button>
          </div>
        </section>

        <section
          v-if="showViewSettings"
          class="queue-filter-panel kr-panel view-settings-panel"
          aria-label="Image view settings"
        >
          <div class="queue-filter-row">
            <label class="queue-filter-field view-settings-count">
              <span class="kr-text-dim-xs">
                Images at once: {{ gallery.viewCount }}
              </span>
              <input
                type="range"
                class="range range-xs"
                min="1"
                max="20"
                step="1"
                :value="gallery.viewCount"
                aria-label="Images at once"
                @input="onViewCountInput"
              />
            </label>

            <label class="queue-filter-field">
              <span class="kr-text-dim-xs">Exact</span>
              <input
                type="number"
                class="kr-input-sm view-settings-number"
                min="1"
                max="20"
                :value="gallery.viewCount"
                aria-label="Exact number of images"
                @change="onViewCountInput"
              />
            </label>

            <fieldset class="queue-filter-field">
              <legend class="kr-text-dim-xs">Default shape</legend>
              <div class="join">
                <button
                  v-for="option in ORIENTATION_OPTIONS"
                  :key="option.value"
                  type="button"
                  class="kr-btn btn-sm join-item"
                  :class="
                    gallery.orientation === option.value
                      ? 'btn-primary'
                      : 'btn-ghost'
                  "
                  :aria-pressed="gallery.orientation === option.value"
                  @click="gallery.setOrientation(option.value)"
                >
                  {{ option.label }}
                </button>
              </div>
            </fieldset>
          </div>
        </section>

        <section
          v-if="showPresetEditor"
          class="queue-filter-panel kr-panel max-h-[60vh] overflow-y-auto"
          aria-label="Sorting bin and action presets"
        >
          <ButterflyGalleryPresetEditor />
        </section>
      </div>

      <p class="sr-only" role="status" aria-live="polite">
        {{ gallery.lastSaveMessage }}
      </p>

      <aside class="preset-rail" aria-label="Custom sorting presets">
        <button
          v-for="(bin, index) in gallery.leftBins"
          :key="bin.id"
          type="button"
          class="preset-bin"
          :class="[
            presetClass(index),
            {
              'gallery-drop-target-active': dragOverTarget === bin.id,
              'preset-bin-accepted': justAcceptedBinId === bin.id,
            },
          ]"
          :disabled="!gallery.selectedEntry || gallery.isBusy"
          :aria-keyshortcuts="presetShortcutKey(bin.label)"
          :title="
            presetShortcutKey(bin.label)
              ? `Sort into ${presetLabel(bin.label)} (press ${presetShortcutKey(bin.label)})`
              : undefined
          "
          @dragover.prevent="dragOverTarget = bin.id"
          @drop.prevent="onDrop(bin.id)"
          @click="onBinClick(bin.id)"
        >
          <Icon :name="bin.icon" class="preset-bin-icon" />
          <span class="preset-bin-copy">
            <strong>{{ presetRating(bin.label) }}</strong>
            <span>{{ presetLabel(bin.label) }}</span>
          </span>
          <Icon name="kind-icon:check" class="preset-bin-check" />
        </button>
      </aside>

      <section class="art-display" aria-label="Selected artwork">
        <div ref="frameBoxRef" class="art-display-inner">
          <div
            v-if="showArtGrid"
            class="art-grid"
            :style="{ '--art-grid-columns': String(artGridColumns) }"
            role="list"
            aria-label="Artwork to sort"
          >
            <div
              v-for="entry in gallery.displayEntries"
              :key="entry.id"
              role="listitem"
              class="art-tile"
              :class="{
                'art-tile-selected': entry.id === gallery.selectedImageId,
                'art-tile-checked': isBatchSelected(entry.id),
                'art-tile-trashed': entry.trashed,
              }"
            >
              <button
                type="button"
                class="art-tile-open"
                :aria-label="
                  gallery.batchMode
                    ? `${isBatchSelected(entry.id) ? 'Deselect' : 'Select'} artwork ${entry.id}`
                    : `Open artwork ${entry.id}`
                "
                draggable="true"
                @click="onArtClick(entry.id)"
                @dragstart="gallery.startDrag(entry.id)"
                @dragend="onDragEnd"
              >
                <img
                  :src="entry.thumbnailPath || entry.displayPath"
                  :alt="entry.prompt || 'Untitled artwork'"
                  draggable="false"
                />
              </button>
              <label
                class="art-tile-check"
                :title="`Select artwork ${entry.id}`"
              >
                <input
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                  :checked="isBatchSelected(entry.id)"
                  :aria-label="`Select artwork ${entry.id}`"
                  @change="toggleBatchEntry(entry.id)"
                />
              </label>
              <span v-if="entry.rating" class="art-tile-rating">
                {{ entry.rating }}★
              </span>
            </div>
          </div>
          <template v-else-if="gallery.selectedEntry">
            <img
              v-show="!dropProxyActive"
              :key="`${gallery.selectedEntry.id}-${dropSequence}`"
              :src="gallery.selectedEntry.displayPath"
              :alt="gallery.selectedEntry.prompt || 'Untitled artwork'"
              class="selected-art"
              :class="{ 'selected-art-fade': fadeReveal }"
              draggable="true"
              title="Open the art card"
              @click="onArtClick(gallery.selectedEntry!.id)"
              @dragstart="gallery.startDrag(gallery.selectedEntry!.id)"
              @dragend="onDragEnd"
              @animationend="fadeReveal = false"
            />
          </template>
          <div
            v-else
            class="blank-state-loop"
            data-animation-slot="blank-state"
            aria-label="No artwork selected"
          >
            <div class="blank-orbit blank-orbit-one" aria-hidden="true" />
            <div class="blank-orbit blank-orbit-two" aria-hidden="true" />
            <Icon name="kind-icon:image" class="blank-image-icon" />
          </div>
        </div>
        <img
          v-if="dropProxyActive"
          ref="dropProxyRef"
          :src="dropProxySrc"
          :alt="dropProxyAlt"
          class="funnel-drop-proxy"
          aria-hidden="true"
        />
      </section>

      <aside class="right-rail">
        <section class="image-info-panel" aria-label="Image information">
          <div class="image-info-heading">
            <Icon name="kind-icon:info" class="kr-icon-4" />
            <span>Image Info</span>
          </div>

          <template v-if="gallery.selectedEntry">
            <dl class="image-info-list">
              <div>
                <dt>Rating</dt>
                <dd>
                  {{
                    gallery.selectedEntry.rating === null
                      ? 'Unrated'
                      : `${gallery.selectedEntry.rating}★`
                  }}
                </dd>
              </div>
              <div>
                <dt>Folder</dt>
                <dd>{{ gallery.selectedEntry.folder || '—' }}</dd>
              </div>
              <div>
                <dt>Checkpoint</dt>
                <dd>
                  {{ gallery.selectedEntry.resource.checkpoint || 'Unknown' }}
                </dd>
              </div>
              <div>
                <dt>State</dt>
                <dd>
                  {{ gallery.selectedEntry.processed ? 'Done' : 'Unprocessed' }}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              class="image-info-details"
              @click="infoExpanded = !infoExpanded"
            >
              {{ infoExpanded ? 'Less' : 'Details' }}
              <Icon
                :name="
                  infoExpanded
                    ? 'kind-icon:chevron-up'
                    : 'kind-icon:chevron-down'
                "
                class="kr-icon-3"
              />
            </button>

            <div v-if="infoExpanded" class="image-info-expanded">
              <p v-if="gallery.selectedEntry.relativePath" class="break-all">
                {{ gallery.selectedEntry.relativePath }}
              </p>
              <p>
                {{ gallery.selectedEntry.prompt || 'No prompt metadata.' }}
              </p>
              <p v-if="gallery.selectedEntry.resource.loras.length">
                LoRAs: {{ gallery.selectedEntry.resource.loras.join(', ') }}
              </p>
              <p v-if="gallery.selectedEntry.collections.length">
                Collections:
                {{ selectedCollectionLabels.join(', ') }}
              </p>
            </div>

            <button
              type="button"
              class="kr-btn btn-primary btn-xs image-info-open"
              @click="gallery.openArtCard(gallery.selectedEntry!.id)"
            >
              <Icon name="kind-icon:expand" class="kr-icon-3" />
              Open art card
            </button>
            <ButterflyGalleryCollectionPicker
              class="image-info-collection"
              :exclude="gallery.selectedEntry.collections"
              :disabled="gallery.isBusy || gallery.selectedEntry.trashed"
              @add="addSelectedToCollection"
            />
          </template>

          <p v-else class="kr-text-dim-sm">Select art from the pile.</p>
        </section>

        <button
          type="button"
          class="right-action cleanup-action"
          :disabled="true"
          title="Cleanup action wiring lands with the archive action adapter."
        >
          <Icon name="kind-icon:sparkles" class="right-action-icon" />
          <span>
            <strong>Cleanup</strong>
            <small>Enhancement tools</small>
          </span>
        </button>

        <button
          v-if="gallery.selectedEntry?.trashed"
          type="button"
          class="right-action restore-action"
          :disabled="gallery.isBusy"
          @click="gallery.restoreEntry(gallery.selectedEntry!.id)"
        >
          <Icon name="kind-icon:undo" class="right-action-icon" />
          <span>
            <strong>Restore</strong>
            <small>Return to the working pile</small>
          </span>
        </button>
        <button
          v-else
          type="button"
          class="right-action trash-action"
          :class="{
            'gallery-drop-target-active': dragOverTarget === 'trash',
            'preset-bin-accepted': justAcceptedBinId === 'trash',
          }"
          :disabled="!gallery.selectedEntry || gallery.isBusy"
          aria-keyshortcuts="Delete"
          title="Move to trash (press Delete)"
          @dragover.prevent="dragOverTarget = 'trash'"
          @drop.prevent="onDrop('trash')"
          @click="onBinClick('trash')"
        >
          <Icon name="kind-icon:trash" class="right-action-icon" />
          <span>
            <strong>Trash</strong>
            <small>Remove from archive</small>
          </span>
        </button>
      </aside>

      <div
        ref="robotAnimationSlotRef"
        class="robot-animation-slot"
        data-animation-slot="foreground-robot"
        aria-hidden="true"
      >
        <img
          v-if="robotLoopVisible"
          :src="ROBOT_LOOP_CLIP_URL"
          :alt="ROBOT_LOOP_CLIP_ALT"
          class="loop-clip"
        />
      </div>

      <p v-if="!pileEntries.length" class="queue-empty-note kr-text-dim-sm">
        {{
          gallery.pile.length
            ? 'Nothing matches the current filters.'
            : 'The pile is empty.'
        }}
      </p>

      <section class="art-pile" aria-label="Unsorted artwork pile">
        <button
          v-for="(entry, index) in pileEntries"
          :key="entry.id"
          type="button"
          class="pile-card"
          :class="{
            'pile-card-selected': entry.id === gallery.selectedImageId,
            'pile-card-trashed': entry.trashed,
            'pile-card-pop': entry.id === justSelectedPileId,
            'pile-card-checked': isBatchSelected(entry.id),
          }"
          :style="pileStyle(index, pileEntries.length)"
          draggable="true"
          :aria-label="`Select artwork ${entry.id}`"
          :aria-pressed="
            gallery.batchMode
              ? isBatchSelected(entry.id)
              : entry.id === gallery.selectedImageId
          "
          @click="onPileClick(entry.id)"
          @dragstart="gallery.startDrag(entry.id)"
          @dragend="onDragEnd"
          @animationend="justSelectedPileId = null"
        >
          <img
            :src="entry.thumbnailPath"
            :alt="entry.prompt || 'Untitled artwork'"
          />
        </button>
      </section>

      <div class="gallery-utilities">
        <button
          type="button"
          class="gallery-utility"
          :disabled="gallery.isBusy"
          title="Rescan archive"
          @click="gallery.rescan()"
        >
          <span v-if="gallery.status === 'rescanning'" class="kr-spinner-xs" />
          <Icon v-else name="kind-icon:refresh" class="kr-icon-4" />
          <span class="sr-only">Rescan archive</span>
        </button>
        <button
          v-if="gallery.hasMore"
          type="button"
          class="gallery-utility"
          :disabled="gallery.isLoadingMore"
          title="Load more artwork"
          @click="gallery.loadMore()"
        >
          <span v-if="gallery.isLoadingMore" class="kr-spinner-xs" />
          <Icon v-else name="kind-icon:plus" class="kr-icon-4" />
          <span class="sr-only">Load more artwork</span>
        </button>
      </div>

      <div
        v-if="gallery.status === 'error'"
        class="stage-error kr-note kr-note-error"
      >
        <span>{{ gallery.errorMessage || 'Something went wrong.' }}</span>
        <button
          type="button"
          class="kr-btn btn-ghost btn-sm"
          @click="gallery.clearError()"
        >
          Dismiss
        </button>
      </div>

      <ButterflyGalleryArtCard />

      <div v-if="gallery.status === 'intro'" class="intro-overlay">
        <button type="button" class="intro-skip" @click="finishIntro()">
          Skip intro
        </button>

        <div
          class="intro-trapdoor"
          :class="{ 'intro-trapdoor-open': introTrapdoorOpen }"
          aria-hidden="true"
        />

        <div
          v-for="frame in introTumbleFrames"
          :key="frame.id"
          class="intro-tumble-frame"
          :style="tumbleFrameStyle(frame)"
          aria-hidden="true"
        />
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useButterflyGalleryStore } from '@/stores/butterflyGalleryStore'
import {
  butterflyGridColumns,
  type ButterflyGalleryOrientation,
} from '@/stores/helpers/butterflyGalleryViewSettings'

import { useUserStore } from '@/stores/userStore'
import {
  computeButterflyFunnelDropPlan,
  computeButterflyRunwaySchedule,
} from '@/stores/helpers/butterflyGalleryMotion'
import {
  INTRO_HARD_TIMEOUT_MS,
  INTRO_TRAPDOOR_START_MS,
  computeButterflyIntroTumblePlan,
  type ButterflyIntroTumbleFrame,
} from '@/stores/helpers/butterflyGalleryIntro'
import {
  presetShortcutKey,
  resolveButterflyShortcutIntent,
} from '@/stores/helpers/butterflyGalleryShortcuts'

useSeoMeta(
  gameLinkPreviewMeta(
    'butterfly-gallery',
    useRuntimeConfig().public.appBaseUrl,
  ) ?? {},
)

// -- Runway motion clips (butterfly-gallery/t-033) --------------------------
// 5 of the 7 t-014 ArtJobs (28739-28743) rendered successfully; the two loop
// shots (28744 left-butterfly, 28745 robot) FAILED with a ComfyUI
// "hostbuf_file_reader_read failed" CLIPTextEncode error and are tracked for
// a fresh, scoped resubmission in the roadmap note rather than reused here.
// These 5 are non-looping runway passes (~3s/16fps animated webp) that cycle
// through the reserved "butterfly-runway" slot one at a time.
interface RunwayClip {
  url: string
  alt: string
}

// The earlier close-up "butterfly carries a frame" passes were removed: they
// were framed at a different scale than runway-background.png and read as a
// giant overlay, and the regenerated video clips (jobs 33143-33148) zoomed or
// smeared, so the window now uses FAR_BUTTERFLIES below instead. Any clip
// listed here still cycles over the window.
const RUNWAY_CLIPS: RunwayClip[] = []
// Each source clip is ~3s; the extra 400ms lets the fade-in settle before the
// pass clears. A separate randomized quiet gap follows before the next pass.
const RUNWAY_CLIP_DURATION_MS = 3400

// Far-background flock over the room's own painted window. The runway slot
// is sized and placed onto that window's glass (see .runway-slot), so these
// fly inside the scene rather than in a box pasted over it. The clip carries
// real transparency (keyed offline from the black-background ArtImage
// 241413, then ping-ponged so the loop has no seam), so no blend mode or
// filter is needed to hide a background.
const FAR_BUTTERFLY_URL = '/butterfly-gallery-motion/butterfly-loop.webp'
const FAR_BUTTERFLIES = [
  { id: 1, top: 14, size: 30, travel: 24, bob: 9, delay: 0, reverse: false },
  { id: 2, top: 46, size: 20, travel: 32, bob: 6, delay: -11, reverse: true },
  { id: 3, top: 28, size: 38, travel: 28, bob: 11, delay: -19, reverse: false },
  { id: 4, top: 58, size: 16, travel: 38, bob: 5, delay: -26, reverse: true },
  { id: 5, top: 8, size: 24, travel: 30, bob: 8, delay: -6, reverse: true },
].map((butterfly) => ({
  id: butterfly.id,
  style: {
    '--far-top': `${butterfly.top}%`,
    '--far-size': `${butterfly.size}%`,
    '--far-travel': `${butterfly.travel}s`,
    '--far-bob': `${butterfly.bob}%`,
    '--far-delay': `${butterfly.delay}s`,
    '--far-dir': butterfly.reverse ? 'reverse' : 'normal',
  },
}))

// -- Loop motion clips (butterfly-gallery/t-035) -----------------------------
// The two remaining t-014 ArtJobs (28744 left-butterfly, 28745 robot) failed
// upstream ("hostbuf_file_reader_read failed") and were freshly resubmitted
// as 30193/30194; both completed as 4s/16fps looping animated webp. Unlike
// RUNWAY_CLIPS above, each of these slots shows exactly one clip that loops
// natively (loop: true) rather than cycling between several stills.
const FOREGROUND_BUTTERFLY_CLIP_URL =
  '/butterfly-gallery-motion/butterfly-loop.webp'
const FOREGROUND_BUTTERFLY_CLIP_ALT =
  'A Gallery butterfly flutters in an independent loop near the top-left of the runway'
// Keyed offline from the green-screen ArtImage 241414 into real alpha.
const ROBOT_LOOP_CLIP_URL = '/butterfly-gallery-motion/robot-loop.webp'
const ROBOT_LOOP_CLIP_ALT =
  'A small robot sifts through pictures in a loop at the lower right'

const userStore = useUserStore()
const gallery = useButterflyGalleryStore()
const ready = ref(false)
let unmounted = false
const pageRootRef = ref<HTMLElement | null>(null)
const runwaySlotRef = ref<HTMLElement | null>(null)
const runwayClipIndex = ref(0)
const runwayIntersecting = ref(false)
const runwayCyclingEnabled = ref(false)
const runwayClipVisible = ref(false)
let runwayCycleTimer: ReturnType<typeof setTimeout> | null = null
let runwayVisibilityObserver: IntersectionObserver | null = null
const foregroundButterflySlotRef = ref<HTMLElement | null>(null)
const robotAnimationSlotRef = ref<HTMLElement | null>(null)
const foregroundButterflyIntersecting = ref(false)
const robotLoopIntersecting = ref(false)
const foregroundButterflyVisible = ref(false)
const robotLoopVisible = ref(false)
let foregroundButterflyObserver: IntersectionObserver | null = null
let robotLoopObserver: IntersectionObserver | null = null
const infoExpanded = ref(false)

const selectedCollectionLabels = computed(() => {
  const entry = gallery.selectedEntry
  if (!entry) return []
  return entry.collections.map(
    (slug) =>
      entry.collectionRefs?.find((ref) => ref.slug === slug)?.label ?? slug,
  )
})

async function addSelectedToCollection(
  choice: { value: string; label: string } | { newLabel: string },
): Promise<void> {
  const entry = gallery.selectedEntry
  if (!entry) return
  if ('newLabel' in choice)
    await gallery.addToNewCollection(entry.id, choice.newLabel)
  else await gallery.addToCollection(entry.id, choice.value)
}

function isBatchSelected(entryId: number): boolean {
  return gallery.batchSelectedIds.includes(entryId)
}

function toggleBatchEntry(entryId: number): void {
  if (!gallery.batchMode) gallery.setBatchMode(true)
  gallery.toggleBatchSelected(entryId)
}

function onArtClick(entryId: number): void {
  if (gallery.batchMode) toggleBatchEntry(entryId)
  else gallery.openArtCard(entryId)
}

function onPileClick(entryId: number): void {
  if (gallery.batchMode) toggleBatchEntry(entryId)
  else onSelectPileEntry(entryId)
}
const dropSequence = ref(0)
const fadeReveal = ref(false)
const showFilters = ref(false)
const showPresetEditor = ref(false)
const showViewSettings = ref(false)

const ORIENTATION_OPTIONS: {
  value: ButterflyGalleryOrientation
  label: string
}[] = [
  { value: 'landscape', label: 'Landscape' },
  { value: 'portrait', label: 'Portrait' },
]

const frameAspect = ref(1.5)
let frameResizeObserver: ResizeObserver | null = null

const showArtGrid = computed(
  () => gallery.viewCount > 1 && gallery.displayEntries.length > 0,
)
const artGridColumns = computed(() =>
  butterflyGridColumns(
    gallery.displayEntries.length,
    gallery.orientation,
    frameAspect.value,
  ),
)

function onViewCountInput(event: Event): void {
  gallery.setViewCount(Number((event.target as HTMLInputElement).value))
}

// -- First-visit intro orchestration (butterfly-gallery/t-015) -------------
const introTrapdoorOpen = ref(false)
const introTumbleFrames = ref<ButterflyIntroTumbleFrame[]>([])
let introTimers: ReturnType<typeof setTimeout>[] = []
let reducedMotionMql: MediaQueryList | null = null
let introKeydownBound = false

// -- Micro-interactions (butterfly-gallery/t-017) --------------------------
const funnelMouthRef = ref<HTMLElement | null>(null)
const frameBoxRef = ref<HTMLElement | null>(null)
const dropProxyRef = ref<HTMLImageElement | null>(null)
const dropProxyActive = ref(false)
const dropProxySrc = ref('')
const dropProxyAlt = ref('')

watch(frameBoxRef, (element) => {
  frameResizeObserver?.disconnect()
  frameResizeObserver = null
  if (unmounted || !element || typeof ResizeObserver === 'undefined') return
  frameResizeObserver = new ResizeObserver(([entry]) => {
    const { width, height } = entry!.contentRect
    if (width > 0 && height > 0) frameAspect.value = width / height
  })
  frameResizeObserver.observe(element)
})
const dragOverTarget = ref<string | null>(null)
const justAcceptedBinId = ref<string | null>(null)
const justSelectedPileId = ref<number | null>(null)

let activeDropAnimation: Animation | null = null
let dropRunToken = 0
let acceptedBinTimer: ReturnType<typeof setTimeout> | null = null

const pileEntries = computed(() => gallery.visiblePile.slice(0, 18))
const runwayClip = computed(() => RUNWAY_CLIPS[runwayClipIndex.value])

// -- Auto-prefetch (butterfly-gallery/t-024) --------------------------------
// The pile only ever renders 18 cards (pileEntries above), so the queue never
// needs to hold more than a small lookahead window in memory. Rather than
// requiring a manual "Load more" click once the visible queue runs low,
// automatically fetch ONE more page (still whatever small page size the
// active feed provider uses -- 20/50 entries, never the whole backlog) as
// soon as the filtered view dips under a small buffer above the render cap.
// Watches pile.length too, not just visiblePile.length, so a page whose new
// rows are all filtered out (e.g. filtered to "trashed only") still keeps
// prefetching forward instead of silently stalling with hasMore still true.
const PREFETCH_VISIBLE_BUFFER = 24

function maybePrefetch(): void {
  if (gallery.status !== 'ready' || gallery.isLoadingMore || !gallery.hasMore)
    return
  if (
    gallery.visiblePile.length <
    Math.max(PREFETCH_VISIBLE_BUFFER, gallery.viewCount + 4)
  )
    gallery.loadMore()
}

watch(
  () => [gallery.pile.length, gallery.visiblePile.length, gallery.hasMore],
  () => maybePrefetch(),
)

const searchModel = computed({
  get: () => gallery.filters.search,
  set: (value: string) => gallery.setFilter('search', value),
})

const processedModel = computed({
  get: () => gallery.filters.processed,
  set: (value: 'all' | 'processed' | 'unprocessed') =>
    gallery.setFilter('processed', value),
})

const ratingModel = computed({
  get: () =>
    gallery.filters.rating === null ? '' : String(gallery.filters.rating),
  set: (value: string) =>
    gallery.setFilter('rating', value ? Number(value) : null),
})

const matchStateModel = computed({
  get: () => gallery.filters.matchState,
  set: (value: 'all' | 'matched' | 'unmatched' | 'missing') =>
    gallery.setFilter('matchState', value),
})

const trashViewModel = computed({
  get: () => gallery.filters.trashView,
  set: (value: 'active' | 'trashed' | 'all') =>
    gallery.setFilter('trashView', value),
})

onMounted(async () => {
  await userStore.initialize()
  if (unmounted) return
  ready.value = true
  if (!userStore.isAdmin) return

  await gallery.loadPile()
  if (unmounted) return

  if (gallery.status === 'intro') {
    if (prefersReducedMotion()) {
      // Storyboard: reduced-motion users enter `ready` immediately and may
      // set the session marker so the full intro does not suddenly play
      // later in the same session if OS settings change.
      gallery.completeIntro()
    } else {
      startIntro()
    }
  }

  if (typeof window !== 'undefined' && window.matchMedia) {
    reducedMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotionMql.addEventListener('change', handleReducedMotionChange)
  }

  window.addEventListener('resize', invalidateFunnelDrop)
  document.addEventListener('visibilitychange', invalidateFunnelDrop)
  document.addEventListener('visibilitychange', evaluateRunwayCycle)
  document.addEventListener('visibilitychange', evaluateForegroundButterflyLoop)
  document.addEventListener('visibilitychange', evaluateRobotLoop)
  // Bound on the page's own root, not `window`: sorting shortcuts must only
  // fire for keydowns that bubble from inside the gallery, never while focus
  // sits on unrelated site chrome outside this page (PR review on t-020).
  pageRootRef.value?.addEventListener('keydown', handleSortingKeydown)

  if (typeof window !== 'undefined' && 'IntersectionObserver' in window) {
    runwayVisibilityObserver = new IntersectionObserver(
      (entries) => {
        runwayIntersecting.value = entries[0]?.isIntersecting ?? false
        evaluateRunwayCycle()
      },
      { threshold: 0.05 },
    )
    if (runwaySlotRef.value)
      runwayVisibilityObserver.observe(runwaySlotRef.value)

    foregroundButterflyObserver = new IntersectionObserver(
      (entries) => {
        foregroundButterflyIntersecting.value =
          entries[0]?.isIntersecting ?? false
        evaluateForegroundButterflyLoop()
      },
      { threshold: 0.05 },
    )
    if (foregroundButterflySlotRef.value)
      foregroundButterflyObserver.observe(foregroundButterflySlotRef.value)

    robotLoopObserver = new IntersectionObserver(
      (entries) => {
        robotLoopIntersecting.value = entries[0]?.isIntersecting ?? false
        evaluateRobotLoop()
      },
      { threshold: 0.05 },
    )
    if (robotAnimationSlotRef.value)
      robotLoopObserver.observe(robotAnimationSlotRef.value)
  } else {
    // No IntersectionObserver support: fall back to always-visible so the
    // reduced-motion/tab-hidden gates still apply on their own.
    runwayIntersecting.value = true
    evaluateRunwayCycle()
    foregroundButterflyIntersecting.value = true
    evaluateForegroundButterflyLoop()
    robotLoopIntersecting.value = true
    evaluateRobotLoop()
  }
})

onBeforeUnmount(() => {
  unmounted = true
  dropRunToken += 1
  window.removeEventListener('resize', invalidateFunnelDrop)
  document.removeEventListener('visibilitychange', invalidateFunnelDrop)
  document.removeEventListener('visibilitychange', evaluateRunwayCycle)
  document.removeEventListener(
    'visibilitychange',
    evaluateForegroundButterflyLoop,
  )
  document.removeEventListener('visibilitychange', evaluateRobotLoop)
  pageRootRef.value?.removeEventListener('keydown', handleSortingKeydown)
  reducedMotionMql?.removeEventListener('change', handleReducedMotionChange)
  reducedMotionMql = null
  setIntroKeydownListener(false)
  clearIntroTimers()
  if (acceptedBinTimer) {
    clearTimeout(acceptedBinTimer)
    acceptedBinTimer = null
  }
  if (activeDropAnimation) {
    activeDropAnimation.cancel()
    activeDropAnimation = null
  }
  frameResizeObserver?.disconnect()
  frameResizeObserver = null
  runwayVisibilityObserver?.disconnect()
  runwayVisibilityObserver = null
  foregroundButterflyObserver?.disconnect()
  foregroundButterflyObserver = null
  robotLoopObserver?.disconnect()
  robotLoopObserver = null
  stopRunwayCycle()
})

watch(
  () => gallery.selectedImageId,
  async (nextId, previousId) => {
    infoExpanded.value = false
    if (gallery.artCardEntryId !== null) return
    if (nextId === null || nextId === previousId) return
    if (gallery.viewCount > 1) return

    dropSequence.value += 1
    const entry = gallery.entryById(nextId)
    await runFunnelDrop(
      entry?.displayPath ?? '',
      entry?.prompt || 'Untitled artwork',
    )
  },
)

/** Starts the first-visit intro: schedules the trapdoor cue and the one
 * timer that always wins regardless of animation completion
 * (MOTION-STORYBOARD.md's hard 3.2s handoff timeout). Idempotent against
 * being called while status is already 'intro'. */
function startIntro(): void {
  if (unmounted) return
  clearIntroTimers()
  introTrapdoorOpen.value = false
  introTumbleFrames.value = computeButterflyIntroTumblePlan()
  setIntroKeydownListener(true)

  introTimers.push(
    setTimeout(() => {
      introTrapdoorOpen.value = true
    }, INTRO_TRAPDOOR_START_MS),
  )
  introTimers.push(setTimeout(finishIntro, INTRO_HARD_TIMEOUT_MS))
}

function clearIntroTimers(): void {
  for (const timer of introTimers) clearTimeout(timer)
  introTimers = []
}

/** Idempotent: Skip, the hard timeout, and a mid-intro reduced-motion
 * preference change all funnel through this one path so the intro can only
 * ever land in the exact same steady-state DOM, never a half-finished one. */
function finishIntro(): void {
  clearIntroTimers()
  setIntroKeydownListener(false)
  introTrapdoorOpen.value = false
  introTumbleFrames.value = []
  gallery.completeIntro()
}

function handleReducedMotionChange(event: MediaQueryListEvent): void {
  if (event.matches && gallery.status === 'intro') finishIntro()
  evaluateRunwayCycle()
  evaluateForegroundButterflyLoop()
  evaluateRobotLoop()
}

/** Plays one runway pass, clears the window, then schedules a different clip
 * after a varied quiet gap. Remounting the <img> restarts the animated webp
 * from frame 0; the gap keeps the runway ambient rather than permanently busy. */
function scheduleNextRunwayClip(): void {
  if (runwayCycleTimer) clearTimeout(runwayCycleTimer)
  runwayClipVisible.value = true
  runwayCycleTimer = setTimeout(() => {
    runwayClipVisible.value = false
    const next = computeButterflyRunwaySchedule(
      runwayClipIndex.value,
      RUNWAY_CLIPS.length,
      Math.random(),
      Math.random(),
    )
    runwayCycleTimer = setTimeout(() => {
      runwayClipIndex.value = next.clipIndex
      scheduleNextRunwayClip()
    }, next.gapMs)
  }, RUNWAY_CLIP_DURATION_MS)
}

function stopRunwayCycle(): void {
  runwayCyclingEnabled.value = false
  runwayClipVisible.value = false
  if (runwayCycleTimer) {
    clearTimeout(runwayCycleTimer)
    runwayCycleTimer = null
  }
}

/** Gates the runway clip cycle on all three conditions at once: on-screen
 * (IntersectionObserver), the tab visible (document.hidden), and motion not
 * reduced (prefersReducedMotion) -- per t-033's acceptance criteria, carried
 * over from t-014/t-031. Re-evaluated from every input's own change handler
 * rather than assumed to stay true once started. */
function evaluateRunwayCycle(): void {
  const shouldRun =
    !unmounted &&
    runwayIntersecting.value &&
    !prefersReducedMotion() &&
    !document.hidden
  if (!shouldRun) {
    stopRunwayCycle()
    return
  }
  if (runwayCyclingEnabled.value) return
  runwayCyclingEnabled.value = true
  if (RUNWAY_CLIPS.length) scheduleNextRunwayClip()
}

/** Same three-signal gate as evaluateRunwayCycle (on-screen, tab visible,
 * motion not reduced), applied to the two single-clip loop slots (t-035).
 * No cycling timer is needed here -- each slot mounts its one clip, which
 * loops on its own via the animated webp's native loop flag. */
function evaluateForegroundButterflyLoop(): void {
  foregroundButterflyVisible.value =
    foregroundButterflyIntersecting.value &&
    !prefersReducedMotion() &&
    !document.hidden
}

function evaluateRobotLoop(): void {
  robotLoopVisible.value =
    robotLoopIntersecting.value && !prefersReducedMotion() && !document.hidden
}

function handleIntroKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') finishIntro()
}

function setIntroKeydownListener(enabled: boolean): void {
  if (enabled === introKeydownBound) return
  introKeydownBound = enabled
  if (enabled) window.addEventListener('keydown', handleIntroKeydown)
  else window.removeEventListener('keydown', handleIntroKeydown)
}

function tumbleFrameStyle(
  frame: ButterflyIntroTumbleFrame,
): Record<string, string> {
  return {
    left: `${frame.leftPercent}%`,
    animationDelay: `${frame.delayMs}ms`,
    animationDuration: `${frame.durationMs}ms`,
    '--intro-frame-rotate': `${frame.rotationDeg}deg`,
    '--intro-frame-drift': `${frame.driftPercent}%`,
  }
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    !!window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Latest-selection-wins: a new selection, an unmount, a resize, or the tab
 * going hidden all cancel any in-flight proxy and land cleanly on the
 * ordinary steady-state DOM (no stuck proxy), per
 * MOTION-STORYBOARD.md's interruption rules. */
function invalidateFunnelDrop(): void {
  if (!dropProxyActive.value) return
  dropRunToken += 1
  if (activeDropAnimation) {
    activeDropAnimation.cancel()
    activeDropAnimation = null
  }
  dropProxyActive.value = false
}

/** Animates the selected-image entry from the drop-funnel mouth to the
 * central frame via a transient fixed-position proxy (Emerge/Stretch/Snap/
 * Settle, see stores/helpers/butterflyGalleryMotion.ts), falling back to a
 * brief opacity/scale fade on the real image under reduced motion or when
 * the funnel/frame geometry isn't usable. */
async function runFunnelDrop(src: string, alt: string): Promise<void> {
  if (unmounted) return
  const runToken = ++dropRunToken
  if (activeDropAnimation) {
    activeDropAnimation.cancel()
    activeDropAnimation = null
  }

  let frameRect: DOMRect | null = null
  let plan: ReturnType<typeof computeButterflyFunnelDropPlan> = null

  if (
    !prefersReducedMotion() &&
    typeof document !== 'undefined' &&
    !document.hidden &&
    funnelMouthRef.value &&
    frameBoxRef.value
  ) {
    const funnelRect = funnelMouthRef.value.getBoundingClientRect()
    frameRect = frameBoxRef.value.getBoundingClientRect()
    plan = computeButterflyFunnelDropPlan(funnelRect, frameRect)
  }

  if (!plan || !frameRect) {
    dropProxyActive.value = false
    fadeReveal.value = false
    await nextTick()
    if (unmounted || runToken !== dropRunToken) return
    fadeReveal.value = true
    return
  }

  dropProxySrc.value = src
  dropProxyAlt.value = alt
  dropProxyActive.value = true
  await nextTick()
  if (unmounted || runToken !== dropRunToken) return

  const proxyEl = dropProxyRef.value
  if (!proxyEl) {
    dropProxyActive.value = false
    return
  }

  proxyEl.style.left = `${frameRect.left}px`
  proxyEl.style.top = `${frameRect.top}px`
  proxyEl.style.width = `${frameRect.width}px`
  proxyEl.style.height = `${frameRect.height}px`
  proxyEl.style.transformOrigin = plan.transformOrigin

  const animation = proxyEl.animate(
    plan.keyframes.map((keyframe) => ({
      offset: keyframe.offset,
      transform: keyframe.transform,
    })),
    {
      duration: plan.durationMs,
      easing: 'cubic-bezier(0.22, 0.95, 0.36, 1)',
      fill: 'forwards',
    },
  )
  activeDropAnimation = animation

  try {
    await animation.finished
  } catch {
    // Cancelled by a newer selection, unmount, resize, or tab-hide -- the
    // canceller already restored a clean state.
    return
  }

  if (unmounted || runToken !== dropRunToken) return
  activeDropAnimation = null
  dropProxyActive.value = false
}

function flashBinAccepted(binId: string): void {
  if (unmounted) return
  if (acceptedBinTimer) clearTimeout(acceptedBinTimer)
  justAcceptedBinId.value = binId
  acceptedBinTimer = setTimeout(() => {
    justAcceptedBinId.value = null
    acceptedBinTimer = null
  }, 380)
}

function onSelectPileEntry(entryId: number): void {
  gallery.selectImage(entryId)
  justSelectedPileId.value = entryId
}

function onDragEnd(): void {
  gallery.cancelDrag()
  dragOverTarget.value = null
}

async function onBinClick(binId: string): Promise<void> {
  if (!gallery.selectedEntry) return
  const outcome = await gallery.dropOnBin(binId, gallery.selectedEntry.id)
  if (outcome) flashBinAccepted(outcome.binId)
}

async function onDrop(binId: string): Promise<void> {
  dragOverTarget.value = null
  const outcome = await gallery.dropOnBin(binId)
  if (outcome) flashBinAccepted(outcome.binId)
}

function presetClass(index: number): string {
  return [
    'preset-bin-gold',
    'preset-bin-purple',
    'preset-bin-blue',
    'preset-bin-green',
    'preset-bin-pink',
  ][index % 5] as string
}

function presetRating(label: string): string {
  const match = label.match(/\d★/)
  return match?.[0] ?? '★'
}

function presetLabel(label: string): string {
  return label.replace(/^\d★\s*\+?\s*/, '')
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  )
}

/** Non-drag sorting shortcuts (butterfly-gallery/t-020): digits 1-5 sort the
 * selected image into the matching-rating preset bin, Delete trashes it, and
 * the arrow keys move the pile selection -- all mirroring onBinClick/
 * onSelectPileEntry so keyboard and drag/click stay behaviorally identical.
 * The guard conditions (editable target, modifier keys, gallery not
 * `ready`, no selection for sort/trash) live in the pure, unit-tested
 * resolveButterflyShortcutIntent(); this handler is just DOM plumbing, bound
 * on the page's own root element rather than `window` so it only ever fires
 * for keydowns that actually bubble from inside the gallery. */
async function handleSortingKeydown(event: KeyboardEvent): Promise<void> {
  if (event.defaultPrevented || gallery.artCardEntryId !== null) return
  if (
    event.key === 'Enter' &&
    gallery.selectedImageId !== null &&
    !isEditableTarget(event.target) &&
    !(event.target instanceof HTMLButtonElement)
  ) {
    event.preventDefault()
    gallery.openArtCard(gallery.selectedImageId)
    return
  }

  const intent = resolveButterflyShortcutIntent({
    key: event.key,
    hasModifier: event.altKey || event.ctrlKey || event.metaKey,
    isEditableTarget: isEditableTarget(event.target),
    status: gallery.status,
    selectedEntryId: gallery.selectedImageId,
    pileEntryIds: pileEntries.value.map((entry) => entry.id),
    leftBins: gallery.leftBins,
  })
  if (!intent) return

  event.preventDefault()
  if (intent.type === 'select') {
    onSelectPileEntry(intent.entryId)
  } else if (intent.type === 'sort') {
    await onBinClick(intent.binId)
  } else {
    await onBinClick('trash')
  }
}

function pileStyle(index: number, total: number): Record<string, string> {
  const columns = Math.max(total - 1, 1)
  const left = 4 + (index / columns) * 84
  const lift = (index % 4) * 18
  const rotation = [-10, 6, -4, 9, -7, 3][index % 6] ?? 0

  return {
    left: `${left}%`,
    bottom: `${46 + lift}px`,
    transform: `translateX(-50%) rotate(${rotation}deg)`,
    zIndex: String(20 + index),
  }
}
</script>

<style scoped>
.butterfly-gallery-page {
  background: var(--color-base-200);
}

/* The room art (room.png, 1672x941) is drawn with background-size: cover,
   centred. --room-scale is that cover scale -- one room-image pixel in CSS
   length, resolved against the nearest size container (.room-layer,
   .intro-overlay: both fill the stage) -- so anything placed onto the
   painted room stays registered to it at every stage size and aspect
   ratio. The stage itself is not a container: size containment would make
   it the containing block for the fixed-position funnel-drop proxy. */
.butterfly-stage {
  --room-scale: max(100cqw / 1672, 100cqh / 941);
  position: relative;
  isolation: isolate;
  width: 100%;
  height: 100%;
  min-height: 680px;
  overflow: hidden;
  background: var(--color-base-200);
  color: var(--color-base-content);
}

.room-layer {
  position: absolute;
  inset: 0;
  container-type: size;
  pointer-events: none;
}

.warehouse-backdrop {
  position: absolute;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  /* Rendered room backdrop (t-028, ArtImage 28266) layered over the original
     procedural grid/floor gradients -- the gradients remain as the graceful
     fallback if the rendered asset ever fails to load. */
  background-image:
    url('/images/butterfly-gallery/room.png'),
    linear-gradient(
      90deg,
      color-mix(in oklch, var(--color-info) 10%, transparent) 1px,
      transparent 1px
    ),
    linear-gradient(
      0deg,
      color-mix(in oklch, var(--color-info) 8%, transparent) 1px,
      transparent 1px
    ),
    linear-gradient(
      180deg,
      color-mix(in oklch, var(--color-info) 16%, var(--color-base-100)) 0 56%,
      var(--color-base-200) 56% 100%
    );
  background-repeat: no-repeat, repeat, repeat, repeat;
  background-position:
    center,
    0 0,
    0 0,
    0 0;
  background-size:
    cover,
    88px 88px,
    88px 88px,
    100% 100%;
}

/* Registered onto the glass of the window painted into room.png: the glass
   spans x 287-1415, y 87-284 of the 1672x941 image, offset here from the
   image centre (836, 470.5) in room pixels. Transparent, so the painted
   landscape shows through and the flock flies inside the scene. */
.runway-slot {
  position: absolute;
  z-index: 2;
  left: calc(50cqw - 549 * var(--room-scale));
  top: calc(50cqh - 383.5 * var(--room-scale));
  width: calc(1128 * var(--room-scale));
  height: calc(197 * var(--room-scale));
  overflow: hidden;
  border-radius: calc(28 * var(--room-scale));
}

.runway-clip {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
  animation: runway-clip-fade-in 260ms ease;
}

.far-butterflies {
  position: absolute;
  inset: 0;
  z-index: 1;
  overflow: hidden;
  pointer-events: none;
}

.far-butterfly {
  position: absolute;
  top: var(--far-top);
  left: 0;
  height: var(--far-size);
  aspect-ratio: 1;
  animation: far-butterfly-cross var(--far-travel) linear var(--far-delay)
    infinite var(--far-dir);
}

.far-butterfly img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  opacity: 0.92;
  animation: far-butterfly-bob 2.6s ease-in-out var(--far-delay) infinite
    alternate;
}

@keyframes far-butterfly-cross {
  from {
    left: -12%;
  }
  to {
    left: 104%;
  }
}

@keyframes far-butterfly-bob {
  from {
    transform: translateY(calc(var(--far-bob) * -1)) rotate(-6deg);
  }
  to {
    transform: translateY(var(--far-bob)) rotate(6deg);
  }
}

.drop-funnel {
  position: absolute;
  z-index: 7;
  top: -2%;
  left: 50%;
  width: clamp(150px, 13vw, 230px);
  height: 28%;
  transform: translateX(-50%);
  pointer-events: none;
}

.drop-funnel-neck {
  position: absolute;
  top: 0;
  left: 35%;
  width: 30%;
  height: 40%;
  border-inline: 5px solid
    color-mix(in oklch, var(--color-warning-content) 58%, transparent);
  background: var(--color-warning);
}

.drop-funnel-bell {
  position: absolute;
  top: 31%;
  left: 4%;
  width: 92%;
  height: 61%;
  clip-path: polygon(34% 0, 66% 0, 100% 100%, 0 100%);
  border-radius: 0 0 44% 44%;
  background: linear-gradient(
    90deg,
    color-mix(in oklch, var(--color-warning) 78%, var(--color-base-100)),
    var(--color-warning) 50%,
    color-mix(in oklch, var(--color-warning) 76%, var(--color-neutral)) 100%
  );
  filter: drop-shadow(
    0 8px 5px color-mix(in oklch, var(--color-neutral) 28%, transparent)
  );
}

.drop-funnel-mouth {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  height: 18%;
  border: 5px solid
    color-mix(in oklch, var(--color-warning-content) 58%, transparent);
  border-radius: 50%;
  background: color-mix(in oklch, var(--color-neutral) 88%, black);
}

.preset-rail {
  position: absolute;
  z-index: 10;
  top: 25%;
  bottom: 17%;
  left: 2.8%;
  width: clamp(180px, 20vw, 310px);
  display: grid;
  grid-template-rows: repeat(5, minmax(0, 1fr));
  gap: clamp(6px, 0.7vw, 12px);
}

.preset-bin {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  min-height: 0;
  gap: 0.65rem;
  padding: clamp(0.55rem, 1vw, 1rem);
  border: 4px solid color-mix(in oklch, var(--color-neutral) 78%, transparent);
  border-radius: 0.85rem;
  box-shadow:
    inset 0 0 0 2px color-mix(in oklch, white 20%, transparent),
    0 7px 0 color-mix(in oklch, var(--color-neutral) 34%, transparent);
  text-align: left;
  transition:
    transform 120ms ease,
    filter 120ms ease;
}

.preset-bin:hover:not(:disabled),
.preset-bin:focus-visible:not(:disabled) {
  transform: translateX(6px);
  filter: brightness(1.05);
}

.preset-bin:focus-visible:not(:disabled) {
  outline: 4px solid var(--color-primary);
  outline-offset: 3px;
}

.preset-bin:disabled {
  cursor: not-allowed;
  opacity: 0.58;
}

.gallery-drop-target-active {
  outline: 3px solid var(--color-base-100);
  outline-offset: -3px;
  filter: brightness(1.15);
}

.preset-bin-accepted {
  animation: butterfly-gallery-bin-accept 380ms ease;
}

/* Individual production bin faces live on the media server. Labels, counts,
   hit areas, hover/selection scaling, and drag/drop behavior remain real DOM. */
.preset-bin-gold {
  background: var(--color-warning) url('/images/butterfly-gallery/bin-gold.png')
    center / 100% 100% no-repeat;
  color: var(--color-warning-content);
}

.preset-bin-purple {
  background: var(--color-secondary)
    url('/images/butterfly-gallery/bin-purple.png') center / 100% 100% no-repeat;
  color: var(--color-secondary-content);
}

.preset-bin-blue {
  background: var(--color-info) url('/images/butterfly-gallery/bin-blue.png')
    center / 100% 100% no-repeat;
  color: var(--color-info-content);
}

.preset-bin-green {
  background: var(--color-success)
    url('/images/butterfly-gallery/bin-green.png') center / 100% 100% no-repeat;
  color: var(--color-success-content);
}

.preset-bin-pink {
  background: var(--color-accent) url('/images/butterfly-gallery/bin-pink.png')
    center / 100% 100% no-repeat;
  color: var(--color-accent-content);
}

.preset-bin-icon {
  width: clamp(1.25rem, 2.2vw, 2rem);
  height: clamp(1.25rem, 2.2vw, 2rem);
}

.preset-bin-copy {
  min-width: 0;
}

.preset-bin-copy strong,
.preset-bin-copy span {
  display: block;
}

.preset-bin-copy strong {
  font-size: clamp(1rem, 1.7vw, 1.45rem);
  font-weight: 900;
  line-height: 1;
}

.preset-bin-copy span {
  margin-top: 0.25rem;
  overflow: hidden;
  font-size: clamp(0.68rem, 1vw, 0.95rem);
  font-weight: 800;
  line-height: 1.1;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.preset-bin-check {
  width: 1.2rem;
  height: 1.2rem;
  opacity: 0.75;
}

.art-display {
  position: absolute;
  z-index: 8;
  top: 28%;
  left: 26%;
  right: 25%;
  bottom: 19%;
  min-width: 0;
}

.art-display-inner {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border: 6px solid
    color-mix(in oklch, var(--color-neutral) 82%, var(--color-info));
  border-radius: 1.15rem;
  /* Rendered display frame (t-028, ArtImage 28268), visible in the blank
     state and behind any letterboxing; the color-mix remains as the
     fallback background if the asset fails to load. */
  background: color-mix(
      in oklch,
      var(--color-base-100) 88%,
      var(--color-info) 6%
    )
    url('/images/butterfly-gallery/frame.png') center / cover no-repeat;
  box-shadow:
    inset 0 0 0 3px color-mix(in oklch, var(--color-info) 18%, transparent),
    0 16px 30px color-mix(in oklch, var(--color-neutral) 28%, transparent);
}

.selected-art {
  width: 100%;
  height: 100%;
  cursor: zoom-in;
  object-fit: contain;
  background: color-mix(in oklch, var(--color-neutral) 92%, black);
  transform-origin: 50% 0;
}

.art-grid {
  display: grid;
  width: 100%;
  height: 100%;
  gap: 0.4rem;
  padding: 0.4rem;
  grid-template-columns: repeat(var(--art-grid-columns, 1), minmax(0, 1fr));
  grid-auto-rows: minmax(0, 1fr);
}

.art-tile {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 3px solid transparent;
  border-radius: 0.6rem;
  background: color-mix(in oklch, var(--color-neutral) 92%, black);
}

.art-tile-open {
  display: block;
  width: 100%;
  height: 100%;
  padding: 0;
  cursor: pointer;
}

.art-tile-open img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
}

.art-tile:focus-within,
.art-tile-selected {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 2px
    color-mix(in oklch, var(--color-primary) 35%, transparent);
}

.art-tile-checked {
  border-color: var(--color-accent);
  box-shadow: 0 0 0 3px
    color-mix(in oklch, var(--color-accent) 55%, transparent);
}

.art-tile-check {
  position: absolute;
  top: 0.35rem;
  left: 0.35rem;
  display: grid;
  place-items: center;
  padding: 0.2rem;
  border-radius: 0.4rem;
  background: color-mix(in oklch, var(--color-base-100) 80%, transparent);
  opacity: 0;
  cursor: pointer;
  transition: opacity 120ms ease;
}

.art-tile:hover .art-tile-check,
.art-tile:focus-within .art-tile-check,
.art-tile-checked .art-tile-check,
.butterfly-stage[data-batch='true'] .art-tile-check {
  opacity: 1;
}

.art-tile-rating {
  position: absolute;
  right: 0.35rem;
  bottom: 0.35rem;
  padding: 0.05rem 0.4rem;
  border-radius: 999px;
  background: color-mix(in oklch, var(--color-base-100) 82%, transparent);
  color: var(--color-warning);
  font-size: 0.65rem;
  font-weight: 900;
  pointer-events: none;
}

.art-tile-trashed {
  opacity: 0.45;
}

.view-settings-count {
  min-width: 10rem;
}

.view-settings-number {
  width: 4.5rem;
}

.selected-art-fade {
  animation: butterfly-gallery-fade 160ms ease;
}

.funnel-drop-proxy {
  position: fixed;
  z-index: 55;
  object-fit: contain;
  background: color-mix(in oklch, var(--color-neutral) 92%, black);
  pointer-events: none;
  will-change: transform;
}

.blank-state-loop {
  position: relative;
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  overflow: hidden;
  color: color-mix(in oklch, var(--color-info) 62%, var(--color-base-content));
  background:
    radial-gradient(
      circle at 50% 45%,
      color-mix(in oklch, var(--color-info) 12%, transparent),
      transparent 42%
    ),
    url('/images/butterfly-gallery/display-blank-state.png') center / cover
      no-repeat,
    var(--color-base-100);
}

.blank-image-icon {
  z-index: 2;
  width: clamp(5rem, 9vw, 8rem);
  height: clamp(5rem, 9vw, 8rem);
  opacity: 0.45;
  animation: blank-state-bob 3.8s ease-in-out infinite;
}

.blank-orbit {
  position: absolute;
  width: 42%;
  aspect-ratio: 2 / 1;
  border: 3px solid color-mix(in oklch, var(--color-info) 30%, transparent);
  border-radius: 50%;
}

.blank-orbit-one {
  animation: blank-orbit-one 6s linear infinite;
}

.blank-orbit-two {
  width: 58%;
  opacity: 0.6;
  animation: blank-orbit-two 8s linear infinite reverse;
}

.right-rail {
  position: absolute;
  z-index: 10;
  top: 25%;
  right: 2.8%;
  bottom: 17%;
  width: clamp(190px, 20vw, 300px);
  display: grid;
  grid-template-rows: minmax(0, 1.9fr) minmax(72px, 0.72fr) minmax(
      72px,
      0.72fr
    );
  gap: clamp(7px, 0.8vw, 12px);
}

.image-info-panel,
.right-action {
  border: 4px solid color-mix(in oklch, var(--color-neutral) 80%, transparent);
  border-radius: 0.9rem;
  box-shadow:
    inset 0 0 0 2px color-mix(in oklch, white 14%, transparent),
    0 7px 0 color-mix(in oklch, var(--color-neutral) 32%, transparent);
}

.image-info-panel {
  min-height: 0;
  overflow: auto;
  padding: clamp(0.7rem, 1vw, 1rem);
  background:
    linear-gradient(
      color-mix(in oklch, var(--color-neutral) 82%, transparent),
      color-mix(in oklch, var(--color-neutral) 82%, transparent)
    ),
    url('/images/butterfly-gallery/info-panel.png') center / 100% 100% no-repeat;
  color: var(--color-neutral-content);
}

.image-info-heading {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  font-size: clamp(0.8rem, 1vw, 1rem);
  font-weight: 900;
}

.image-info-list {
  display: grid;
  gap: 0.35rem;
  margin-top: 0.7rem;
  font-size: clamp(0.65rem, 0.88vw, 0.8rem);
}

.image-info-list > div {
  display: grid;
  grid-template-columns: 42% 58%;
  gap: 0.35rem;
}

.image-info-list dt {
  opacity: 0.62;
}

.image-info-list dd {
  overflow: hidden;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.image-info-details {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  margin-top: 0.7rem;
  font-size: 0.72rem;
  font-weight: 800;
  opacity: 0.85;
}

.image-info-expanded {
  margin-top: 0.6rem;
  font-size: 0.7rem;
  line-height: 1.35;
  opacity: 0.78;
}

.image-info-expanded p + p {
  margin-top: 0.35rem;
}

.right-action {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: clamp(0.65rem, 1vw, 1rem);
  text-align: left;
  transition:
    transform 120ms ease,
    filter 120ms ease;
}

.right-action:hover:not(:disabled),
.right-action:focus-visible:not(:disabled) {
  transform: translateX(-5px);
  filter: brightness(1.05);
}

.right-action:focus-visible:not(:disabled) {
  outline: 4px solid var(--color-primary);
  outline-offset: 3px;
}

.right-action:disabled {
  cursor: not-allowed;
  opacity: 0.62;
}

.cleanup-action {
  background: var(--color-secondary)
    url('/images/butterfly-gallery/cleanup.png') center / 100% 100% no-repeat;
  color: var(--color-secondary-content);
}

.trash-action {
  background: var(--color-error) url('/images/butterfly-gallery/trash.png')
    center / 100% 100% no-repeat;
  color: var(--color-error-content);
}

.right-action-icon {
  width: clamp(1.5rem, 2.5vw, 2.3rem);
  height: clamp(1.5rem, 2.5vw, 2.3rem);
}

.right-action strong,
.right-action small {
  display: block;
}

.right-action strong {
  font-size: clamp(0.9rem, 1.2vw, 1.2rem);
  font-weight: 900;
}

.right-action small {
  margin-top: 0.15rem;
  font-size: 0.65rem;
  font-weight: 700;
  opacity: 0.75;
}

.robot-animation-slot {
  position: absolute;
  z-index: 12;
  right: 14%;
  bottom: 5%;
  width: clamp(110px, 14vw, 210px);
  height: clamp(130px, 19vw, 260px);
  pointer-events: none;
}

.foreground-butterfly-slot {
  position: absolute;
  z-index: 24;
  top: 20%;
  left: 5%;
  width: clamp(90px, 10vw, 150px);
  height: clamp(80px, 9vw, 130px);
  pointer-events: none;
}

.loop-clip {
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  animation: runway-clip-fade-in 260ms ease;
}

.art-pile {
  position: absolute;
  z-index: 20;
  left: 18%;
  right: 16%;
  bottom: -8.2rem;
  height: 21rem;
  pointer-events: none;
  /* Rendered loading-dock platform (t-028, ArtImage 28270) sits behind the
     pile cards; no prior background existed here, so an image load failure
     falls back to the original transparent container. */
  background: url('/images/butterfly-gallery/pile.png') center / cover no-repeat;
}

.pile-card {
  position: absolute;
  width: clamp(92px, 9.5vw, 154px);
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border: 5px solid var(--color-base-100);
  border-radius: 0.35rem;
  background: var(--color-base-100);
  box-shadow: 0 6px 16px
    color-mix(in oklch, var(--color-neutral) 26%, transparent);
  pointer-events: auto;
  transition:
    translate 140ms ease,
    filter 140ms ease;
}

.pile-card:hover,
.pile-card:focus-visible {
  translate: 0 -14px;
  filter: brightness(1.05);
}

.pile-card-selected,
.pile-card:focus-visible {
  outline: 4px solid var(--color-primary);
  outline-offset: 3px;
}

.pile-card-pop {
  /* Standalone `scale`, not `transform` -- pileStyle() sets `transform`
     inline for layout (translateX/rotate), and an `animation` on that same
     property would clobber it during the pop. `scale` composes with
     `transform` independently. */
  animation: butterfly-gallery-pile-pop 260ms ease;
}

.pile-card img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.gallery-utilities {
  position: absolute;
  z-index: 35;
  right: 1rem;
  bottom: 1rem;
  display: flex;
  gap: 0.35rem;
}

.gallery-utility {
  display: grid;
  width: 2.5rem;
  height: 2.5rem;
  place-items: center;
  border: 1px solid var(--color-base-300);
  border-radius: 999px;
  background: color-mix(in oklch, var(--color-base-100) 88%, transparent);
  color: var(--color-base-content);
  backdrop-filter: blur(8px);
}

.gallery-utility-active {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.stage-top {
  position: absolute;
  z-index: 40;
  top: 1rem;
  left: 1rem;
  right: 1rem;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.5rem;
  pointer-events: none;
}

.stage-top > * {
  pointer-events: auto;
}

.queue-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.queue-select-toggle {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem 0.75rem;
  border: 1px solid var(--color-base-300);
  border-radius: 999px;
  background: color-mix(in oklch, var(--color-base-100) 88%, transparent);
  font-size: 0.72rem;
  font-weight: 800;
  backdrop-filter: blur(8px);
}

.queue-select-toggle-active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-primary-content);
}

.queue-count {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.2rem 0.6rem;
  border-radius: 999px;
  background: color-mix(in oklch, var(--color-base-100) 88%, transparent);
  font-size: 0.7rem;
  font-weight: 800;
  backdrop-filter: blur(8px);
}

.queue-filter-panel {
  align-self: stretch;
  padding: 0.85rem;
  border-radius: 1rem;
  background: color-mix(in oklch, var(--color-base-100) 96%, transparent);
  backdrop-filter: blur(10px);
}

.queue-filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.6rem;
}

.queue-filter-field {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  font-size: 0.7rem;
}

.queue-filter-search {
  flex-direction: row;
  align-items: center;
  gap: 0.35rem;
}

.image-info-open {
  margin-top: 0.6rem;
}

.image-info-collection {
  margin-top: 0.4rem;
}

.queue-empty-note {
  position: absolute;
  z-index: 20;
  left: 50%;
  bottom: 3.5rem;
  transform: translateX(-50%);
  text-align: center;
}

.restore-action {
  background: var(--color-info);
  color: var(--color-info-content);
}

.pile-card-checked {
  outline: 4px solid var(--color-accent);
  outline-offset: 3px;
}

.pile-card-trashed {
  opacity: 0.6;
  filter: grayscale(0.4);
}

.stage-error {
  position: absolute;
  z-index: 50;
  top: 1rem;
  left: 50%;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  transform: translateX(-50%);
}

.intro-overlay {
  position: absolute;
  inset: 0;
  z-index: 60;
  container-type: size;
  overflow: hidden;
  pointer-events: none;
}

.intro-skip {
  position: absolute;
  z-index: 2;
  top: 1rem;
  right: 1rem;
  padding: 0.4rem 0.9rem;
  border: 1px solid var(--color-base-300);
  border-radius: 999px;
  background: color-mix(in oklch, var(--color-base-100) 92%, transparent);
  color: var(--color-base-content);
  font-size: 0.72rem;
  font-weight: 800;
  backdrop-filter: blur(8px);
  pointer-events: auto;
}

.intro-trapdoor {
  position: absolute;
  left: calc(50cqw - 549 * var(--room-scale));
  top: calc(50cqh - 383.5 * var(--room-scale));
  width: calc(1128 * var(--room-scale));
  height: calc(197 * var(--room-scale));
  border-radius: calc(28 * var(--room-scale));
  background: color-mix(in oklch, var(--color-neutral) 88%, black);
  box-shadow: 0 10px 18px
    color-mix(in oklch, var(--color-neutral) 40%, transparent);
  transform-origin: top center;
  transition:
    transform 400ms cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 400ms ease;
}

.intro-trapdoor-open {
  transform: translateY(-6%) scaleY(0.9);
  box-shadow: 0 18px 26px
    color-mix(in oklch, var(--color-neutral) 55%, transparent);
}

.intro-tumble-frame {
  position: absolute;
  top: 12%;
  width: clamp(46px, 6vw, 78px);
  aspect-ratio: 4 / 3;
  border: 4px solid color-mix(in oklch, var(--color-base-100) 90%, transparent);
  border-radius: 0.3rem;
  background: color-mix(in oklch, var(--color-info) 22%, var(--color-base-100));
  box-shadow: 0 6px 14px
    color-mix(in oklch, var(--color-neutral) 30%, transparent);
  opacity: 0;
  animation-name: butterfly-intro-tumble;
  animation-timing-function: ease-in;
  animation-fill-mode: forwards;
}

@keyframes runway-clip-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes butterfly-gallery-fade {
  from {
    opacity: 0;
    scale: 0.98;
  }
  to {
    opacity: 1;
    scale: 1;
  }
}

@keyframes butterfly-gallery-bin-accept {
  0% {
    transform: scale(1);
  }
  35% {
    transform: scale(1.08);
  }
  100% {
    transform: scale(1);
  }
}

@keyframes butterfly-gallery-pile-pop {
  0%,
  100% {
    scale: 1;
  }
  40% {
    scale: 1.14;
  }
}

@keyframes blank-state-bob {
  0%,
  100% {
    transform: translateY(-5px) rotate(-2deg);
  }
  50% {
    transform: translateY(6px) rotate(2deg);
  }
}

@keyframes blank-orbit-one {
  to {
    transform: rotate(360deg) scaleX(1.04);
  }
}

@keyframes blank-orbit-two {
  to {
    transform: rotate(360deg) scaleX(0.96);
  }
}

@keyframes butterfly-intro-tumble {
  0% {
    top: 12%;
    transform: translateX(0) rotate(0deg);
    opacity: 0;
  }

  12% {
    opacity: 1;
  }

  100% {
    top: 74%;
    transform: translateX(var(--intro-frame-drift, 0%))
      rotate(var(--intro-frame-rotate, 0deg));
    opacity: 0.9;
  }
}

@media (prefers-reduced-motion: reduce) {
  .blank-image-icon,
  .blank-orbit-one,
  .blank-orbit-two,
  .pile-card-pop,
  .preset-bin-accepted,
  .intro-tumble-frame,
  .runway-clip,
  .far-butterfly,
  .far-butterfly img,
  .loop-clip {
    animation: none;
  }

  .preset-bin,
  .right-action,
  .pile-card,
  .intro-trapdoor {
    transition: none;
  }
}

@media (max-width: 900px) {
  .butterfly-stage {
    min-height: 720px;
  }

  .preset-rail {
    left: 1%;
    width: 22%;
  }

  .art-display {
    left: 24%;
    right: 23%;
  }

  .right-rail {
    right: 1%;
    width: 21%;
  }

  .preset-bin-copy span,
  .right-action small {
    display: none;
  }

  .art-pile {
    left: 12%;
    right: 12%;
  }
}

/* Phone-width tray layout (butterfly-gallery/t-024). Below 900px the rails
   above are already icon-only, but their `clamp(180px/190px, 20vw, ...)`
   minimum width does not shrink further -- two ~185px rails leave almost
   nothing for `.art-display` on a ~375-414px phone viewport. Bins keep full
   action parity here (every button still present, still draggable/clickable,
   still keyboard-reachable) by moving from vertical side rails into two
   horizontal, independently scrollable bottom trays instead of clipping.
   `.image-info-panel` is metadata, not an action, so it steps aside here
   rather than fighting the same width budget as the trays. */
@media (max-width: 540px) {
  .butterfly-stage {
    min-height: 920px;
  }

  .gallery-utilities {
    top: auto;
    right: 0.75rem;
    bottom: 10rem;
  }

  .art-display {
    top: 4.5rem;
    left: 4%;
    right: 4%;
    bottom: 21rem;
  }

  .art-pile {
    left: 4%;
    right: 4%;
    bottom: 9.5rem;
    height: 13rem;
  }

  .preset-rail,
  .right-rail {
    position: absolute;
    top: auto;
    left: 3%;
    right: 3%;
    width: auto;
    display: flex;
    flex-direction: row;
    align-items: stretch;
    gap: 0.5rem;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    -webkit-overflow-scrolling: touch;
  }

  .preset-rail {
    bottom: 5.25rem;
    height: 4.25rem;
  }

  .right-rail {
    bottom: 0.75rem;
    height: 4.25rem;
  }

  .image-info-panel {
    display: none;
  }

  .preset-bin,
  .right-action {
    flex: 0 0 auto;
    width: 11.5rem;
  }

  .preset-bin-copy span,
  .right-action small {
    display: inline;
  }
}
</style>
