<template>
  <section class="@container space-y-4" data-testid="dream-art-set-console">
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="font-serif text-2xl font-black">Art Sets</h2>
      </div>
      <button
        type="button"
        class="btn btn-outline btn-sm"
        :disabled="busy"
        @click="loadSaved()"
      >
        <Icon name="kind-icon:refresh-cw" class="size-4" />
        <span class="sr-only">Refresh saved sets</span>
      </button>
    </header>
    <p
      v-if="message"
      role="status"
      class="text-sm"
      :class="failed ? 'text-error' : ''"
    >
      {{ message }}
    </p>
    <div
      v-if="!preview"
      class="space-y-3 rounded-xl border border-base-300 bg-base-200 p-3"
    >
      <label class="block space-y-1">
        <span class="font-bold">Theme or visual direction</span>
        <textarea
          v-model="prompt"
          maxlength="2000"
          rows="3"
          class="textarea textarea-bordered w-full"
          :disabled="busy"
          placeholder="A glass city at twilight, painted in luminous inks…"
        />
      </label>
      <div class="space-y-2 rounded-lg border border-base-300 bg-base-100 p-2">
        <div class="flex flex-wrap items-center gap-1">
          <span class="text-xs font-bold">Resources</span>
          <button
            v-for="option in ART_RANDOM_OBJECT_OPTIONS"
            :key="option.type"
            type="button"
            class="btn btn-xs rounded-full"
            :class="referenceType === option.type ? 'btn-primary' : 'btn-ghost'"
            :disabled="busy"
            @click="chooseReferenceType(option.type)"
          >
            {{ option.label }}
          </button>
          <form
            class="ml-auto flex min-w-40 flex-1 gap-1 @sm:max-w-64"
            @submit.prevent="findReferences()"
          >
            <input
              v-model="referenceSearch"
              maxlength="80"
              class="input input-bordered input-xs min-w-0 flex-1"
              placeholder="Search"
              aria-label="Search resources"
              :disabled="busy"
            />
          </form>
        </div>
        <div class="flex h-64 gap-2 @3xl:h-72">
          <button
            type="button"
            class="grid w-24 shrink-0 place-items-center gap-1 rounded-xl border border-dashed border-primary/50 p-2 text-center text-xs font-bold @sm:w-28"
            :disabled="busy"
            @click="insertToken(randomPlaceholder)"
          >
            <Icon name="kind-icon:dice" class="size-6" aria-hidden="true" />
            Surprise me: a random {{ referenceLabel.toLowerCase() }}
          </button>
          <div class="kr-scroll min-w-0 flex-1 pr-1">
            <kr-gallery
              :items="referenceGallery"
              :modes="[]"
              mode="cards"
              density="xs"
              :loading="busy && !referenceCards.length"
              empty-label="matching resources"
              @open="pickReference"
            />
            <button
              v-if="referenceAfter !== null"
              type="button"
              class="btn btn-ghost btn-xs mt-2 w-full"
              :disabled="busy"
              @click="findReferences(referenceAfter)"
            >
              More resources
            </button>
          </div>
        </div>
      </div>
      <art-facet-selector
        v-model="facetIds"
        label="Fixed Facets"
        :public-only="isPublic"
        :allow-mature="isMature"
        :owner-only-private="true"
        :allow-artwork-request="false"
        compact
      />
      <div class="grid grid-cols-2 gap-2 @sm:grid-cols-3">
        <label class="block space-y-1"
          ><span class="text-sm font-bold">Engine</span>
          <select
            v-model="engine"
            class="select select-bordered w-full"
            :disabled="busy"
          >
            <option value="krea2">Krea 2</option>
            <option value="flux2">Flux 2</option>
            <option value="flux">Flux</option>
            <option value="comfy">Catalog checkpoint</option>
          </select>
        </label>
        <div v-if="engine === 'comfy'" class="space-y-1">
          <label class="block text-sm font-bold"
            >Compatible checkpoint
            <select
              v-model.number="checkpointId"
              class="select select-bordered w-full"
              :disabled="busy"
            >
              <option :value="null">Choose checkpoint</option>
              <option
                v-for="item in checkpoints"
                :key="item.id"
                :value="item.id"
              >
                {{ item.label }} · {{ item.family }}
              </option>
            </select>
          </label>
          <button
            type="button"
            class="btn btn-xs btn-outline"
            :disabled="busy"
            @click="loadCheckpoints()"
          >
            Load checkpoints
          </button>
          <button
            v-if="checkpointAfter !== null"
            type="button"
            class="btn btn-xs btn-ghost"
            :disabled="busy"
            @click="loadCheckpoints(checkpointAfter)"
          >
            More checkpoints
          </button>
        </div>
        <label class="block space-y-1"
          ><span class="text-sm font-bold">Images (1–50)</span
          ><input
            v-model.number="count"
            type="number"
            min="1"
            max="50"
            class="input input-bordered w-full"
            :disabled="busy"
        /></label>
        <label class="block space-y-1"
          ><span class="text-sm font-bold">Variation seed</span
          ><input
            v-model.number="seed"
            type="number"
            min="0"
            max="2147483647"
            class="input input-bordered w-full"
            :disabled="busy"
        /></label>
      </div>
      <div class="flex flex-wrap gap-3">
        <label class="flex items-center gap-1"
          ><input
            v-model="isPublic"
            type="checkbox"
            class="checkbox checkbox-sm"
            :disabled="busy"
          />
          Public</label
        >
        <label v-if="userStore.showMature" class="flex items-center gap-1"
          ><input
            v-model="isMature"
            type="checkbox"
            class="checkbox checkbox-sm"
            :disabled="busy"
          />
          Mature</label
        >
      </div>
      <button
        type="button"
        class="btn btn-primary"
        :disabled="
          busy || !prompt.trim() || (engine === 'comfy' && !checkpointId)
        "
        @click="savePlan"
      >
        Save and preview plan
      </button>
    </div>
    <div v-else class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 class="font-bold">
            Art Set #{{ preview.id }} · {{ preview.count }} images
          </h3>
          <p class="text-xs opacity-70">
            {{ preview.engine }} · {{ preview.checkpointFamily }} ·
            {{ preview.isPublic ? 'Public intent' : 'Private' }}
          </p>
        </div>
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          :disabled="busy"
          @click="closePlan"
        >
          Back to plans
        </button>
      </div>
      <progress
        class="progress progress-primary w-full"
        :value="doneCount"
        :max="preview.count"
      />
      <p class="text-sm">
        {{ doneCount }}/{{ preview.count }} rendered · {{ failedCount }} failed
        or cancelled
      </p>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="i in preview.chunkCount"
          :key="i"
          type="button"
          class="btn btn-sm"
          :class="preview.chunkIndex === i - 1 ? 'btn-primary' : 'btn-outline'"
          :disabled="busy"
          @click="openPlan(preview.id, i - 1)"
        >
          Page {{ i }}
        </button>
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="busy"
          @click="openPlan(preview.id, preview.chunkIndex)"
        >
          Refresh
        </button>
        <button
          type="button"
          class="btn btn-primary btn-sm"
          :disabled="busy || !unqueued.length"
          @click="queuePage"
        >
          Queue {{ unqueued.length }} unqueued images
        </button>
        <button
          v-if="dispatching"
          type="button"
          class="btn btn-ghost btn-sm"
          @click="stopDispatch = true"
        >
          Stop submitting remaining
        </button>
      </div>
      <div
        class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-2"
      >
        <article
          v-for="image in preview.images"
          :key="image.ordinal"
          class="space-y-2 rounded-lg border border-base-300 bg-base-200 p-3"
        >
          <div class="flex flex-wrap items-center justify-between gap-1">
            <span class="font-bold">Image {{ image.ordinal }}</span
            ><span class="badge badge-outline">{{
              receipt(image.ordinal)?.status ?? 'UNKNOWN'
            }}</span>
          </div>
          <div
            v-if="receipt(image.ordinal)?.status === 'DONE'"
            class="overflow-hidden rounded-lg bg-base-300"
          >
            <img
              :src="
                '/api/daily-dream-studio/art-sets/' +
                preview.id +
                '/images/' +
                image.ordinal +
                '?receipt=' +
                receipt(image.ordinal)?.jobId
              "
              alt="Completed render"
              loading="lazy"
              class="aspect-square w-full object-contain"
            />
            <label class="flex items-center gap-2 p-2 text-sm"
              ><input
                v-model="attachOrdinals"
                :value="image.ordinal"
                type="checkbox"
                class="checkbox checkbox-sm"
                :disabled="busy"
              />
              Select for gallery</label
            >
          </div>
          <p class="text-xs opacity-70">Seed {{ image.seed }}</p>
          <p class="text-sm whitespace-pre-wrap">{{ image.prompt }}</p>
          <div v-if="image.references.length" class="flex flex-wrap gap-1">
            <span
              v-for="reference in image.references"
              :key="reference.key"
              class="badge badge-sm badge-outline"
              >{{ reference.label }}</span
            >
          </div>
          <button
            v-if="receipt(image.ordinal)?.status === 'NOT_QUEUED'"
            type="button"
            class="btn btn-sm btn-outline"
            :disabled="busy"
            @click="queueOne(image.ordinal)"
          >
            Queue image
          </button>
          <button
            v-else-if="dreamArtSetRetryable(receipt(image.ordinal))"
            type="button"
            class="btn btn-sm btn-outline"
            :disabled="busy"
            @click="
              queueOne(
                image.ordinal,
                receipt(image.ordinal)?.jobId ?? undefined,
              )
            "
          >
            Retry image
          </button>
          <button
            v-else-if="receipt(image.ordinal)?.status === 'PENDING'"
            type="button"
            class="btn btn-sm btn-ghost"
            :disabled="busy"
            @click="cancelImage(image.ordinal)"
          >
            Cancel waiting job
          </button>
        </article>
      </div>
      <section
        v-if="completedOrdinals.length"
        class="space-y-2 rounded-xl border border-base-300 p-3"
      >
        <h3 class="font-bold">Append completed images to a resource gallery</h3>
        <p class="text-xs opacity-70">
          Choose an active resource you own with the same visibility and
          maturity. Primary art is preserved.
        </p>
        <button
          type="button"
          class="btn btn-xs btn-outline"
          :disabled="busy"
          @click="attachOrdinals = [...completedOrdinals]"
        >
          Select all completed on this page
        </button>
        <div class="flex flex-wrap gap-2">
          <select
            v-model="attachType"
            class="select select-sm select-bordered"
            aria-label="Destination type"
            :disabled="busy"
          >
            <option v-for="type in attachmentTypes" :key="type" :value="type">
              {{ type }}
            </option>
          </select>
          <input
            v-model="attachSearch"
            maxlength="80"
            class="input input-bordered input-sm min-w-0 flex-1"
            placeholder="Find your resource"
            :disabled="busy"
          />
          <button
            type="button"
            class="btn btn-sm btn-outline"
            :disabled="busy"
            @click="findTargets()"
          >
            Find galleries
          </button>
          <select
            v-model.number="attachId"
            class="select select-bordered select-sm"
            aria-label="Destination gallery"
            :disabled="busy"
          >
            <option :value="null">Choose gallery</option>
            <option
              v-for="target in attachTargets"
              :key="target.id"
              :value="target.id"
            >
              {{ target.label }}
            </option>
          </select>
          <button
            v-if="attachAfter !== null"
            type="button"
            class="btn btn-ghost btn-xs"
            :disabled="busy"
            @click="findTargets(attachAfter)"
          >
            More galleries
          </button>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="busy || !attachId || !attachOrdinals.length"
            @click="attachSelected"
          >
            Append {{ attachOrdinals.length }} images
          </button>
        </div>
      </section>
    </div>
    <section class="space-y-2">
      <h3 class="font-bold">Saved Art Sets</h3>
      <p v-if="!saved.length && !busy" class="text-sm opacity-70">
        No saved plans on this page.
      </p>
      <div
        v-for="item in saved"
        :key="item.id"
        class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-base-300 p-2"
      >
        <span class="text-sm"
          >#{{ item.id }} · {{ item.count }} images · {{ item.engine }} ·
          {{ item.isPublic ? 'Public intent' : 'Private' }} ·
          {{ new Date(item.createdAt).toLocaleDateString() }}</span
        >
        <button
          type="button"
          class="btn btn-outline btn-xs"
          :disabled="busy"
          @click="openPlan(item.id)"
        >
          Open saved plan
        </button>
      </div>
      <button
        v-if="savedAfter !== null"
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="busy"
        @click="loadSaved(savedAfter)"
      >
        More sets
      </button>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import type { GalleryItem } from '@/components/gallery/kr-gallery.vue'
import { useUserStore } from '@/stores/userStore'
import { useDreamArtSetStore } from '@/stores/dreamArtSetStore'
import { useArtFixedReferenceStore } from '@/stores/artFixedReferenceStore'
import {
  ART_RANDOM_OBJECT_OPTIONS,
  fixedArtObjectKey,
  type ArtRandomObjectType,
  type FixedArtReferenceCard,
} from '@/utils/artRandomOptions'
import type { DreamArtSetInput, DreamArtSetEngine } from '@/utils/dreamArtSet'
import {
  dreamArtSetNextOrdinals,
  dreamArtSetCompletedOrdinals,
  type DreamArtSetCheckpoint,
  dreamArtSetRetryable,
  type DreamArtSetPreview,
  type DreamArtSetSummary,
  type DreamArtSetReceipt,
} from '@/utils/dreamArtSetUi'

const store = useDreamArtSetStore()
const references = useArtFixedReferenceStore()
const userStore = useUserStore()
const prompt = ref('')
const engine = ref<DreamArtSetEngine>('krea2')
const checkpointId = ref<number | null>(null)
const checkpoints = ref<DreamArtSetCheckpoint[]>([])
const checkpointAfter = ref<number | null>(null)
const attachOrdinals = ref<number[]>([])
const attachId = ref<number | null>(null)
const attachSearch = ref('')
const attachTargets = ref<{ id: number; label: string }[]>([])
const attachAfter = ref<number | null>(null)
const attachmentTypes = [
  'character',
  'scenario',
  'reward',
  'dream',
  'location',
  'bot',
  'project',
  'facet',
  'resource',
]
const attachType = ref('character')
const count = ref(10)
const seed = ref(1)
const facetIds = ref<number[]>([])
const isPublic = ref(false)
const isMature = ref(false)
const referenceType = ref<ArtRandomObjectType>('character')
const referenceSearch = ref('')
const referenceCards = ref<FixedArtReferenceCard[]>([])
const referenceAfter = ref<number | null>(null)
const referenceLabel = computed(
  () =>
    ART_RANDOM_OBJECT_OPTIONS.find(
      (option) => option.type === referenceType.value,
    )?.label ?? 'Resource',
)
const randomPlaceholder = computed(
  () =>
    ART_RANDOM_OBJECT_OPTIONS.find(
      (option) => option.type === referenceType.value,
    )?.placeholder ?? '',
)
const referenceGallery = computed<GalleryItem[]>(() =>
  referenceCards.value.map((card) => ({
    id: card.id,
    title: card.label,
    source: card.imageUrl ? { imagePath: card.imageUrl } : undefined,
    placeholderIcon: 'kind-icon:image',
    badges: prompt.value.includes(fixedArtObjectKey(card.type, card.id))
      ? [{ label: '✓ Added', class: 'badge-primary' }]
      : [],
  })),
)
function chooseReferenceType(type: ArtRandomObjectType) {
  if (referenceType.value === type && referenceCards.value.length) return
  referenceType.value = type
  referenceCards.value = []
  referenceAfter.value = null
  void findReferences()
}
function pickReference(entry: GalleryItem) {
  const card = referenceCards.value.find((row) => row.id === entry.id)
  if (card) insertToken(fixedArtObjectKey(card.type, card.id))
}
const saved = ref<DreamArtSetSummary[]>([])
const savedAfter = ref<number | null>(null)
const preview = ref<DreamArtSetPreview | null>(null)
const receipts = ref<DreamArtSetReceipt[]>([])
const busy = ref(false)
const dispatching = ref(false)
const stopDispatch = ref(false)
const message = ref('')
const failed = ref(false)
let epoch = 0
let lastInput = ''
let requestKey = ''
const doneCount = computed(
  () => receipts.value.filter((row) => row.status === 'DONE').length,
)
const failedCount = computed(
  () => receipts.value.filter((row) => dreamArtSetRetryable(row)).length,
)
const unqueued = computed(() =>
  dreamArtSetNextOrdinals(receipts.value, preview.value?.chunkIndex ?? -1),
)
const completedOrdinals = computed(() =>
  dreamArtSetCompletedOrdinals(receipts.value, preview.value?.chunkIndex ?? -1),
)
function receipt(ordinal: number) {
  return receipts.value.find((row) => row.ordinal === ordinal)
}
function insertToken(token: string) {
  const next = (prompt.value.trim() + ' {' + token + '}').trim()
  if (next.length <= 2000) prompt.value = next
}
function closePlan() {
  preview.value = null
  receipts.value = []
  attachOrdinals.value = []
  attachId.value = null
  attachSearch.value = ''
  attachTargets.value = []
  attachAfter.value = null
}
function invalidate() {
  epoch++
  stopDispatch.value = true
  dispatching.value = false
  busy.value = false
  closePlan()
  saved.value = []
  savedAfter.value = null
  referenceCards.value = []
  referenceAfter.value = null
  prompt.value = ''
  facetIds.value = []
  referenceSearch.value = ''
  isMature.value = false
  isPublic.value = false
  requestKey = ''
  lastInput = ''
  checkpoints.value = []
  checkpointAfter.value = null
  checkpointId.value = null
  message.value = ''
}
watch(
  () =>
    [
      userStore.userId,
      userStore.isLoggedIn,
      userStore.isFamily,
      userStore.isAdmin,
      userStore.showMature,
    ].join(':'),
  invalidate,
  { flush: 'sync' },
)
watch(
  [isPublic, isMature, referenceType, referenceSearch],
  () => {
    referenceCards.value = []
    referenceAfter.value = null
  },
  { flush: 'sync' },
)
watch(
  [isPublic, isMature],
  () => {
    checkpoints.value = []
    checkpointAfter.value = null
    checkpointId.value = null
  },
  { flush: 'sync' },
)
watch(
  [attachType, attachSearch],
  () => {
    attachTargets.value = []
    attachAfter.value = null
    attachId.value = null
  },
  { flush: 'sync' },
)
onBeforeUnmount(() => {
  epoch++
  stopDispatch.value = true
})
async function run(action: (current: number) => Promise<void>) {
  if (
    busy.value ||
    !userStore.isLoggedIn ||
    (!userStore.isFamily && !userStore.isAdmin)
  )
    return
  const current = epoch
  busy.value = true
  message.value = ''
  failed.value = false
  try {
    await action(current)
  } catch (error) {
    if (current === epoch) {
      failed.value = true
      message.value =
        error instanceof Error ? error.message : 'Art Set operation failed.'
    }
  } finally {
    if (current === epoch) {
      busy.value = false
      dispatching.value = false
    }
  }
}
async function loadCheckpoints(after = 0) {
  await run(async (current) => {
    const page = await store.checkpoints(isPublic.value, isMature.value, after)
    if (current !== epoch) return
    checkpoints.value = after
      ? [...checkpoints.value, ...page.items]
      : page.items
    checkpointAfter.value = page.nextAfter
  })
}
async function cancelImage(ordinal: number) {
  const id = preview.value?.id
  const chunk = preview.value?.chunkIndex ?? 0
  const job = receipt(ordinal)
  if (!id || job?.status !== 'PENDING' || !job.jobId) return
  await run(async (current) => {
    await store.cancel(id, ordinal, job.jobId!)
    if (current !== epoch) return
    await readPlan(current, id, chunk)
    if (current === epoch) message.value = 'Waiting image cancelled.'
  })
}
async function findTargets(after = 0) {
  const id = preview.value?.id
  if (!id) return
  await run(async (current) => {
    const page = await store.targets(
      id,
      attachType.value,
      attachSearch.value,
      after,
    )
    if (current !== epoch || preview.value?.id !== id) return
    attachTargets.value = after
      ? [...attachTargets.value, ...page.items]
      : page.items
    attachAfter.value = page.nextAfter
  })
}
async function attachSelected() {
  const id = preview.value?.id
  const targetId = attachId.value
  const ordinals = attachOrdinals.value.filter((n) =>
    completedOrdinals.value.includes(n),
  )
  if (!id || !targetId || !ordinals.length) return
  await run(async (current) => {
    const result = await store.attach(id, attachType.value, targetId, ordinals)
    if (current !== epoch) return
    attachOrdinals.value = []
    message.value =
      'Appended ' +
      result.artImageIds.length +
      ' images. Primary art preserved.'
  })
}
async function loadSaved(before = 0) {
  await run(async (current) => {
    const page = await store.list(before)
    if (current !== epoch) return
    saved.value = before ? [...saved.value, ...page.items] : page.items
    savedAfter.value = page.nextBefore
  })
}
async function findReferences(after = 0) {
  await run(async (current) => {
    const page = await references.search(
      referenceType.value,
      referenceSearch.value,
      after,
      isPublic.value ? 'public' : 'visible',
      isMature.value,
    )
    if (current !== epoch) return
    referenceCards.value = after
      ? [...referenceCards.value, ...page.items]
      : page.items
    referenceAfter.value = page.nextAfter
  })
}
async function readPlan(current: number, id: number, chunk: number) {
  // Clear the old prompt before revalidating. Never keep a revoked preview.
  closePlan()
  const [plan, status] = await Promise.all([
    store.preview(id, chunk),
    store.status(id),
  ])
  if (current !== epoch) return
  if (plan.id !== id || status.id !== id || status.count !== plan.count)
    throw new Error('Art Set receipt mismatch.')
  preview.value = plan
  receipts.value = status.images
}
async function openPlan(id: number, chunk = 0) {
  await run((current) => readPlan(current, id, chunk))
}
async function savePlan() {
  await run(async (current) => {
    const input = {
      version: 1 as const,
      engine: engine.value,
      checkpointId: engine.value === 'comfy' ? checkpointId.value : null,
      prompt: prompt.value,
      count: count.value,
      seed: seed.value,
      facetIds: [...facetIds.value],
      isPublic: isPublic.value,
      isMature: isMature.value,
    }
    const identity = JSON.stringify(input)
    if (lastInput !== identity || !requestKey) {
      lastInput = identity
      requestKey = crypto.randomUUID()
    }
    const result = await store.create({
      ...input,
      requestKey,
    } satisfies DreamArtSetInput)
    if (current !== epoch) return
    await readPlan(current, result.id, 0)
    if (current !== epoch) return
    const page = await store.list()
    if (current !== epoch) return
    saved.value = page.items
    savedAfter.value = page.nextBefore
    message.value = 'Plan saved. No images queued.'
  })
}
async function queueOne(ordinal: number, retryJobId?: number) {
  const id = preview.value?.id
  const chunk = preview.value?.chunkIndex ?? 0
  if (!id) return
  await run(async (current) => {
    await store.dispatch(id, ordinal, retryJobId)
    if (current !== epoch) return
    await readPlan(current, id, chunk)
    if (current === epoch) message.value = 'ArtJob receipt updated.'
  })
}
async function queuePage() {
  const id = preview.value?.id
  const chunk = preview.value?.chunkIndex ?? 0
  if (!id) return
  const ordinals = [...unqueued.value]
  await run(async (current) => {
    dispatching.value = true
    stopDispatch.value = false
    let submitted = 0
    try {
      for (const ordinal of ordinals) {
        if (current !== epoch || stopDispatch.value) break
        await store.dispatch(id, ordinal)
        submitted++
      }
    } finally {
      if (current === epoch) await readPlan(current, id, chunk)
    }
    if (current === epoch)
      message.value =
        'Submitted ' +
        submitted +
        ' of ' +
        ordinals.length +
        ' images. Existing jobs remain queued.'
  })
}
onMounted(() => {
  seed.value = crypto.getRandomValues(new Uint32Array(1))[0]! & 0x7fffffff
  void loadSaved().then(() => findReferences())
})
</script>
