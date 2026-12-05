<template>
  <main class="playbook-studio kr-surface gap-0">
    <header-page-bar compact>
      <div
        class="flex min-w-0 flex-1 items-center gap-2"
        data-testid="art-slots-page-bar"
      >
        <span class="truncate text-sm font-bold uppercase tracking-[.14em]">
          Art slots
        </span>
        <div class="join shrink-0" role="tablist" aria-label="Art slot views">
          <button
            type="button"
            role="tab"
            class="btn join-item btn-xs"
            :class="view === 'review' ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="view === 'review'"
            data-testid="art-slots-view-review"
            @click="showView('review')"
          >
            Review
          </button>
          <button
            type="button"
            role="tab"
            class="btn join-item btn-xs"
            :class="view === 'browse' ? 'btn-primary' : 'btn-ghost'"
            :aria-selected="view === 'browse'"
            data-testid="art-slots-view-browse"
            @click="showView('browse')"
          >
            Browse
          </button>
        </div>
        <button
          type="button"
          class="kr-btn-ghost ml-auto shrink-0"
          aria-label="Refresh"
          :disabled="isLoading || isReviewLoading"
          @click="refresh"
        >
          <span
            v-if="isLoading || isReviewLoading"
            class="loading loading-spinner loading-xs"
          />
          <Icon v-else name="kind-icon:refresh" class="size-4" />
        </button>
      </div>
    </header-page-bar>

    <div v-if="!ready" class="grid flex-1 place-items-center">
      <span class="loading loading-spinner loading-lg text-primary" />
    </div>
    <div
      v-else-if="!userStore.isAdmin"
      class="m-6 rounded-2xl border border-error/50 p-8 text-center"
    >
      <p class="text-lg font-black">Administrator access required</p>
    </div>

    <section
      v-else-if="view === 'review'"
      class="@container flex min-h-0 flex-1 flex-col gap-2 px-3 pb-3 pt-2 sm:px-5"
      data-testid="art-slots-review"
    >
      <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
        <select
          v-model="projectSlug"
          class="select select-bordered select-sm w-auto max-w-[15rem]"
          aria-label="Project"
          data-testid="art-slots-review-project"
          @change="changeProject"
        >
          <option value="">All projects ({{ allProjectsRemaining }})</option>
          <option v-if="projectSlug && !projectListed" :value="projectSlug">
            {{ projectSlug }} (0)
          </option>
          <option
            v-for="project in reviewProjects"
            :key="project.projectSlug"
            :value="project.projectSlug"
          >
            {{ project.projectSlug || 'No project' }} ({{ project.remaining }})
          </option>
        </select>
        <button
          v-if="prefix"
          type="button"
          class="badge badge-outline gap-1 font-mono"
          :title="`Only slot keys starting with ${prefix}. Click to clear.`"
          @click="clearPrefix"
        >
          {{ prefix }}
          <Icon name="kind-icon:close" class="size-3" />
        </button>
        <span
          class="badge badge-primary badge-outline"
          data-testid="art-slots-review-remaining"
        >
          {{ reviewCounts.remaining }} to choose
        </span>
        <span class="badge badge-ghost">{{ reviewCounts.chosen }} chosen</span>
        <span
          class="badge badge-ghost"
          title="Slots with one render have nothing to choose and never enter the queue."
          data-testid="art-slots-review-cleared"
        >
          {{ reviewCounts.nothingToChoose }} one-render slots cleared
        </span>
        <label class="label cursor-pointer gap-1.5 py-0">
          <input
            v-model="showMature"
            type="checkbox"
            class="checkbox checkbox-xs"
          />
          <span class="label-text text-xs">Unblur mature</span>
        </label>
        <span
          v-if="pendingPicks"
          class="loading loading-spinner loading-xs text-primary"
          aria-label="Saving your choice"
        />
        <div class="ml-auto flex items-center gap-1">
          <span class="mr-1 hidden text-xs text-base-content/60 @4xl:inline">
            Click a render or press its number
          </span>
          <button
            type="button"
            class="btn btn-ghost btn-sm"
            :disabled="reviewIndex === 0"
            data-testid="art-slots-review-back"
            @click="slotStore.stepReview(-1)"
          >
            <kbd class="kbd kbd-xs">←</kbd> Back
          </button>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="!reviewSlot"
            data-testid="art-slots-review-skip"
            @click="slotStore.stepReview(1)"
          >
            Skip <kbd class="kbd kbd-xs">→</kbd>
          </button>
        </div>
      </div>

      <p v-if="errorMessage" class="text-sm text-error" role="alert">
        {{ errorMessage }}
      </p>

      <template v-if="reviewSlot">
        <div class="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h2
            class="min-w-0 break-all font-mono text-sm font-bold @2xl:text-base"
            data-testid="art-slots-review-key"
          >
            {{ reviewSlot.slotKey }}
          </h2>
          <span v-if="reviewSlot.label" class="text-sm text-base-content/75">
            {{ reviewSlot.label }}
          </span>
          <span
            v-if="reviewSlot.reviewState === 'new-renders'"
            class="badge badge-warning badge-sm"
          >
            New render since the last choice
          </span>
        </div>
        <div ref="reviewStage" class="kr-scroll">
          <div
            :key="reviewSlot.id"
            class="grid h-full auto-rows-[minmax(13rem,1fr)] gap-3"
            :style="{
              gridTemplateColumns: `repeat(${reviewColumns}, minmax(0, 1fr))`,
            }"
            data-testid="art-slots-review-stage"
          >
            <article
              v-for="(candidate, index) in reviewSlot.candidates"
              :key="candidate.id"
              class="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-2xl border bg-base-200"
              :class="
                reviewSlot.selectedArtImageId === candidate.artImageId
                  ? selectionRing(candidate)
                  : 'border-base-content/20'
              "
            >
              <button
                type="button"
                class="group relative min-h-0 flex-1 cursor-pointer bg-base-300 outline-offset-[-3px] hover:brightness-110 focus-visible:outline-3 focus-visible:outline-primary"
                :aria-label="`Choose render ${index + 1}, ArtImage ${candidate.artImageId}`"
                :data-testid="`art-slots-review-pick-${index + 1}`"
                @click="pickCandidate(candidate)"
              >
                <img
                  v-if="candidate.thumbnailUrl"
                  :src="candidate.thumbnailUrl"
                  alt=""
                  class="absolute inset-0 size-full object-contain"
                  :class="{ 'blur-xl': candidate.isMature && !showMature }"
                  @load="rememberAspect(reviewSlot.id, $event)"
                />
                <img
                  v-if="candidate.imageUrl && !fullImageFailed[candidate.id]"
                  :src="candidate.imageUrl"
                  :alt="`Render ${index + 1} for ${reviewSlot.slotKey}`"
                  class="absolute inset-0 size-full object-contain"
                  :class="{ 'blur-xl': candidate.isMature && !showMature }"
                  @error="fullImageFailed[candidate.id] = true"
                />
                <kbd
                  v-if="index < 9"
                  class="kbd kbd-sm absolute left-2 top-2"
                  >{{ index + 1 }}</kbd
                >
                <span
                  v-if="reviewSlot.selectedArtImageId === candidate.artImageId"
                  class="badge absolute right-2 top-2"
                  :class="selectionBadge(candidate)"
                  >{{ selectionLabel(candidate) }}</span
                >
              </button>
              <div class="flex items-center gap-2 px-2 py-1 text-xs">
                <span
                  class="min-w-0 truncate"
                  :title="candidate.sourceRef || candidate.source"
                >
                  #{{ candidate.artImageId }} · {{ renderLane(candidate) }} ·
                  seed {{ candidate.seed ?? '—' }}
                </span>
                <button
                  type="button"
                  class="btn btn-ghost btn-xs ml-auto shrink-0"
                  :aria-label="`View ArtImage ${candidate.artImageId} full size`"
                  @click="open(candidate.artImageId)"
                >
                  <Icon name="kind-icon:fullscreen" class="size-3.5" />
                </button>
              </div>
            </article>
          </div>
        </div>
      </template>
      <div
        v-else-if="reviewFinished"
        class="grid flex-1 place-items-center text-center"
        data-testid="art-slots-review-done"
      >
        <div class="max-w-md">
          <p class="font-serif text-3xl font-black uppercase leading-none">
            {{
              reviewCounts.remaining
                ? 'End of the queue'
                : 'Nothing left to choose'
            }}
          </p>
          <p class="mt-2 text-base-content/75">
            {{ reviewCounts.chosen }} chosen,
            {{ reviewCounts.nothingToChoose }} one-render slots cleared on their
            own.
          </p>
          <button
            v-if="reviewCounts.remaining"
            type="button"
            class="btn btn-primary btn-sm mt-4"
            @click="slotStore.startReview()"
          >
            Go back through the {{ reviewCounts.remaining }} still open
          </button>
        </div>
      </div>
      <div v-else-if="isReviewLoading" class="grid flex-1 place-items-center">
        <span class="loading loading-spinner loading-lg text-primary" />
      </div>

      <div class="hidden" aria-hidden="true">
        <template
          v-for="candidate in upcomingReviewSlot?.candidates ?? []"
          :key="candidate.id"
        >
          <img
            v-if="candidate.thumbnailUrl"
            :src="candidate.thumbnailUrl"
            alt=""
            fetchpriority="low"
            @load="rememberAspect(upcomingReviewSlot?.id, $event)"
          />
          <img
            v-if="candidate.imageUrl"
            :src="candidate.imageUrl"
            alt=""
            fetchpriority="low"
          />
        </template>
      </div>
    </section>

    <div v-else class="kr-scroll @container px-4 py-5 sm:px-8">
      <div class="min-w-0 max-w-3xl">
        <h2
          class="font-serif text-4xl font-black uppercase leading-none @3xl:text-5xl"
        >
          Choose the art
        </h2>
        <p class="mt-2 text-base-content/80">
          Every render made for one place an image is used, side by side. Pick
          the one the game should show. Copies with the same prompt, seed and
          model are the same picture and can go to the Recycle Bin.
        </p>
      </div>

      <form
        class="mt-5 flex flex-wrap items-end gap-3"
        @submit.prevent="slotStore.search()"
      >
        <label class="form-control w-full max-w-[14rem]">
          <span class="label-text text-xs font-bold uppercase">Project</span>
          <input
            v-model.trim="projectSlug"
            class="input input-bordered input-sm"
            placeholder="slime-city"
            autocomplete="off"
          />
        </label>
        <label class="form-control w-full max-w-[18rem]">
          <span class="label-text text-xs font-bold uppercase"
            >Slot key starts with</span
          >
          <input
            v-model.trim="prefix"
            class="input input-bordered input-sm"
            placeholder="slime-city/evolutions/"
            autocomplete="off"
          />
        </label>
        <label class="label cursor-pointer gap-2">
          <input
            v-model="multipleOnly"
            type="checkbox"
            class="checkbox checkbox-sm"
          />
          <span class="label-text">Only slots with a choice to make</span>
        </label>
        <button type="submit" class="btn btn-primary btn-sm">Show</button>
        <button
          type="button"
          class="btn btn-secondary btn-sm"
          data-testid="space-couch-register-alien-redos"
          :disabled="isSaving"
          @click="slotStore.registerSpaceCouchAliens()"
        >
          Review 22 Space Couch alien redos
        </button>
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="!projectSlug || isDeduping"
          title="Find copies with the same prompt, seed and model"
          @click="slotStore.dedupe(false)"
        >
          Find duplicates
        </button>
      </form>

      <p v-if="errorMessage" class="mt-4 text-error">{{ errorMessage }}</p>
      <p v-if="notice" class="mt-4 text-success">{{ notice }}</p>

      <div
        v-if="dedupePlan"
        class="mt-4 rounded-2xl border border-warning/60 p-4"
        data-testid="art-slots-dedupe-plan"
      >
        <p class="font-bold">
          {{ dedupePlan.count }} duplicate render(s) in
          {{ dedupePlan.slots }} slot(s).
        </p>
        <p class="text-sm text-base-content/70">
          The image in use, or else the oldest copy, is kept. Removed copies go
          to the Recycle Bin and can be restored.
        </p>
        <div class="mt-3 flex gap-2">
          <button
            type="button"
            class="btn btn-warning btn-sm"
            :disabled="!dedupePlan.count || isDeduping"
            @click="slotStore.dedupe(true)"
          >
            Move {{ dedupePlan.count }} to the Recycle Bin
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm"
            @click="dedupePlan = null"
          >
            Cancel
          </button>
        </div>
      </div>

      <p
        v-if="!isLoading && !slots.length"
        class="mt-8 text-center text-base-content/70"
      >
        No art slots match. Conductor registers a slot the first time a render
        for it finishes.
      </p>

      <section
        v-for="slot in slots"
        :key="slot.id"
        class="mt-6 rounded-2xl border border-base-content/15 p-4"
        :data-testid="`art-slot-${slot.id}`"
      >
        <header class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 class="min-w-0 break-all font-mono text-sm font-bold">
            {{ slot.slotKey }}
          </h3>
          <span v-if="slot.label" class="text-sm text-base-content/70">{{
            slot.label
          }}</span>
          <span class="ml-auto text-xs text-base-content/60">
            {{ liveCount(slot) }} candidate(s)
            <template v-if="slot.selectedArtImageId">
              · {{ slotSelection(slot) }} #{{
                slot.selectedArtImageId
              }}</template
            >
          </span>
        </header>
        <div
          class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"
        >
          <article
            v-for="candidate in slot.candidates"
            :key="candidate.id"
            class="relative flex min-w-0 flex-col overflow-hidden rounded-xl border"
            :class="candidateClass(slot, candidate)"
          >
            <button
              type="button"
              class="relative block aspect-[2/3] w-full overflow-hidden bg-base-300"
              :aria-label="`Open ArtImage ${candidate.artImageId}`"
              @click="open(candidate.artImageId)"
            >
              <img
                v-if="candidate.thumbnailUrl"
                :src="candidate.thumbnailUrl"
                :alt="`Candidate ${candidate.artImageId}`"
                loading="lazy"
                class="size-full object-cover"
                :class="{
                  'blur-lg': candidate.isMature && !revealed[candidate.id],
                  'opacity-40': !candidate.isActive,
                }"
              />
              <span
                v-if="slot.selectedArtImageId === candidate.artImageId"
                class="badge absolute left-2 top-2"
                :class="selectionBadge(candidate)"
                >{{ selectionLabel(candidate) }}</span
              >
              <span
                v-else-if="candidate.verdict !== 'none'"
                class="badge absolute left-2 top-2"
                :class="verdictBadge(candidate.verdict)"
                >{{ candidate.verdict }}</span
              >
            </button>
            <div class="flex flex-1 flex-col gap-1 p-2 text-xs">
              <p class="truncate">
                #{{ candidate.artImageId }} · seed {{ candidate.seed ?? '—' }}
              </p>
              <p
                class="truncate text-base-content/60"
                :title="candidate.sourceRef || candidate.source"
              >
                {{ candidate.checkpoint || candidate.source }}
              </p>
              <div class="mt-auto flex flex-wrap gap-1 pt-1">
                <button
                  type="button"
                  class="btn btn-primary btn-xs"
                  :disabled="
                    isSaving || !candidate.isActive || isChosen(slot, candidate)
                  "
                  :data-testid="`art-slot-use-${candidate.id}`"
                  @click="slotStore.choose(slot, candidate)"
                >
                  Use
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-xs"
                  :aria-pressed="candidate.verdict === 'rejected'"
                  aria-label="Reject"
                  :disabled="isSaving"
                  @click="toggleRejected(candidate)"
                >
                  <Icon name="kind-icon:close" class="size-3" />
                </button>
                <button
                  v-if="candidate.isMature && !revealed[candidate.id]"
                  type="button"
                  class="btn btn-ghost btn-xs"
                  @click="revealed[candidate.id] = true"
                >
                  Show
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <nav
        v-if="pageCount > 1"
        class="mt-6 flex items-center justify-center gap-3"
        aria-label="Pages"
      >
        <button
          type="button"
          class="btn btn-sm"
          :disabled="page <= 1 || isLoading"
          @click="slotStore.goTo(page - 1)"
        >
          Previous
        </button>
        <span class="text-sm">Page {{ page }} of {{ pageCount }}</span>
        <button
          type="button"
          class="btn btn-sm"
          :disabled="page >= pageCount || isLoading"
          @click="slotStore.goTo(page + 1)"
        >
          Next
        </button>
      </nav>
    </div>

    <dialog ref="lightbox" class="modal" @close="fullSrc = ''">
      <div class="modal-box max-w-4xl p-2">
        <img
          v-if="fullSrc"
          :src="fullSrc"
          alt="Full-size candidate"
          class="mx-auto max-h-[80vh] w-auto"
        />
        <div v-else class="grid h-64 place-items-center">
          <span class="loading loading-spinner loading-lg" />
        </div>
      </div>
      <form method="dialog" class="modal-backdrop">
        <button aria-label="Close">close</button>
      </form>
    </dialog>
  </main>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useUserStore } from '~/stores/userStore'
import { bestFitColumns } from '~/utils/artReviewLayout'
import {
  useArtSlotStore,
  type ArtSlot,
  type ArtSlotCandidate,
} from '~/stores/artSlotStore'

useHead({ title: 'Art slots' })

const userStore = useUserStore()
const slotStore = useArtSlotStore()
const route = useRoute()
const {
  slots,
  page,
  pageCount,
  projectSlug,
  prefix,
  multipleOnly,
  isLoading,
  isSaving,
  isDeduping,
  errorMessage,
  notice,
  dedupePlan,
  reviewSlot,
  upcomingReviewSlot,
  reviewIndex,
  reviewCounts,
  reviewProjects,
  reviewFinished,
  isReviewLoading,
  pendingPicks,
} = storeToRefs(slotStore)
const ready = ref(false)
const view = ref<'review' | 'browse'>('review')
const showMature = ref(false)
const revealed = reactive<Record<number, boolean>>({})
const fullImageFailed = reactive<Record<number, boolean>>({})
const reviewStage = ref<HTMLElement | null>(null)
const stageSize = reactive({ width: 0, height: 0 })
const aspectBySlot = reactive<Record<number, number>>({})
const lastAspect = ref(1)
let stageObserver: ResizeObserver | null = null
const lightbox = ref<HTMLDialogElement | null>(null)
const fullSrc = ref('')
const DOUBLE_CLICK_GUARD_MS = 300
let pickArmedAt = 0

const allProjectsRemaining = computed(() =>
  reviewProjects.value.reduce((sum, project) => sum + project.remaining, 0),
)
const projectListed = computed(() =>
  reviewProjects.value.some(
    (project) => project.projectSlug === projectSlug.value,
  ),
)
const reviewColumns = computed(() =>
  bestFitColumns({
    count: reviewSlot.value?.candidates.length ?? 0,
    width: stageSize.width,
    height: stageSize.height,
    aspect: aspectBySlot[reviewSlot.value?.id ?? 0] ?? lastAspect.value,
  }),
)

watch(
  () => reviewSlot.value?.id,
  () => {
    pickArmedAt = Date.now() + DOUBLE_CLICK_GUARD_MS
  },
)
watch(reviewStage, (stage) => {
  stageObserver?.disconnect()
  if (!stage) return
  stageObserver ??= new ResizeObserver(([entry]) => {
    if (!entry) return
    stageSize.width = entry.contentRect.width
    stageSize.height = entry.contentRect.height
  })
  stageObserver.observe(stage)
})

function rememberAspect(slotId: number | undefined, event: Event) {
  const image = event.target as HTMLImageElement
  if (!slotId || !image.naturalWidth || !image.naturalHeight) return
  const aspect = image.naturalWidth / image.naturalHeight
  aspectBySlot[slotId] = aspect
  if (slotId === reviewSlot.value?.id) lastAspect.value = aspect
}

function renderLane(candidate: ArtSlotCandidate) {
  const lane = candidate.sourceRef?.split('@').pop()
  return (
    candidate.checkpoint ||
    (lane && lane !== candidate.sourceRef ? lane : candidate.source)
  )
}

function pickCandidate(candidate: ArtSlotCandidate) {
  const slot = reviewSlot.value
  if (!slot || Date.now() < pickArmedAt) return
  void slotStore.pick(slot, candidate)
}

function showView(next: 'review' | 'browse') {
  if (view.value === next) return
  view.value = next
  errorMessage.value = ''
  if (next === 'review') void slotStore.startReview()
  else void slotStore.load()
}

function refresh() {
  if (view.value === 'review') void slotStore.startReview()
  else void slotStore.load()
}

function changeProject(event: Event) {
  const picker = event.target as HTMLElement
  picker.blur()
  void slotStore.startReview()
}

function clearPrefix() {
  prefix.value = ''
  void slotStore.startReview()
}

function onReviewKey(event: KeyboardEvent) {
  if (view.value !== 'review' || lightbox.value?.open) return
  if (event.metaKey || event.ctrlKey || event.altKey) return
  const typing =
    event.target instanceof HTMLElement &&
    event.target.matches('select, textarea, input:not([type="checkbox"])')
  if (typing) return
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    slotStore.stepReview(-1)
    return
  }
  const slot = reviewSlot.value
  if (!slot) return
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    slotStore.stepReview(1)
    return
  }
  const candidate = slot.candidates[Number(event.key) - 1]
  if (/^[1-9]$/.test(event.key) && candidate) pickCandidate(candidate)
}

function liveCount(slot: ArtSlot) {
  return slot.candidates.filter((c) => c.verdict !== 'duplicate').length
}

function candidateClass(slot: ArtSlot, candidate: ArtSlotCandidate) {
  if (slot.selectedArtImageId === candidate.artImageId)
    return selectionRing(candidate)
  if (candidate.verdict === 'duplicate' || !candidate.isActive)
    return 'border-base-content/10 opacity-60'
  return 'border-base-content/20'
}

function verdictBadge(verdict: string) {
  if (verdict === 'liked') return 'badge-success'
  if (verdict === 'rejected') return 'badge-error'
  return 'badge-ghost'
}

function isChosen(slot: ArtSlot, candidate: ArtSlotCandidate) {
  return (
    slot.selectedArtImageId === candidate.artImageId &&
    candidate.verdict === 'liked'
  )
}

function selectionLabel(candidate: ArtSlotCandidate) {
  return candidate.verdict === 'liked' ? 'Chosen' : 'Auto pick'
}

function selectionBadge(candidate: ArtSlotCandidate) {
  return candidate.verdict === 'liked' ? 'badge-primary' : 'badge-warning'
}

function selectionRing(candidate: ArtSlotCandidate) {
  return candidate.verdict === 'liked'
    ? 'border-primary ring-2 ring-primary'
    : 'border-warning ring-2 ring-warning'
}

function slotSelection(slot: ArtSlot) {
  const selected = slot.candidates.find(
    (candidate) => candidate.artImageId === slot.selectedArtImageId,
  )
  return selected?.verdict === 'liked' ? 'chosen' : 'auto pick'
}

function toggleRejected(candidate: ArtSlotCandidate) {
  void slotStore.setVerdict(
    candidate,
    candidate.verdict === 'rejected' ? 'none' : 'rejected',
  )
}

async function open(artImageId: number) {
  fullSrc.value = ''
  lightbox.value?.showModal()
  fullSrc.value = await slotStore.fullImageSrc(artImageId)
}

function holdWhileSaving(event: BeforeUnloadEvent) {
  if (pendingPicks.value > 0) event.preventDefault()
}

onMounted(async () => {
  window.addEventListener('keydown', onReviewKey)
  window.addEventListener('beforeunload', holdWhileSaving)
  await userStore.initialize()
  ready.value = true
  if (userStore.isAdmin) {
    if (typeof route.query.projectSlug === 'string')
      projectSlug.value = route.query.projectSlug
    if (typeof route.query.prefix === 'string')
      prefix.value = route.query.prefix
    // A single freshly rendered candidate is still a meaningful art decision:
    // the targeted one-candidate link opens Browse, which the queue never shows.
    if (route.query.multiple === '0') {
      multipleOnly.value = false
      view.value = 'browse'
      await slotStore.load()
    } else await slotStore.startReview()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onReviewKey)
  window.removeEventListener('beforeunload', holdWhileSaving)
  stageObserver?.disconnect()
})
</script>

<style src="../../assets/css/playbook-studio.css"></style>
