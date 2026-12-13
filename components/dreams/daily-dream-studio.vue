<template>
  <div class="flex h-full min-h-0 flex-col" data-testid="daily-dream-studio">
    <header-page-bar>
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <span class="hidden shrink-0 font-serif font-bold sm:inline">
          Dream Studio
        </span>
        <nav
          class="flex min-w-0 flex-1 gap-1 overflow-x-auto"
          aria-label="Dream Studio views"
        >
          <button
            v-for="tab in visibleViews"
            :key="tab.id"
            type="button"
            class="btn btn-sm shrink-0"
            :class="view === tab.id ? 'btn-primary' : 'btn-ghost'"
            :aria-pressed="view === tab.id"
            @click="view = tab.id"
          >
            {{ tab.label }}
          </button>
        </nav>
      </div>
    </header-page-bar>

    <section
      v-if="view === 'welcome'"
      class="relative isolate flex flex-1 flex-col overflow-hidden rounded-2xl border border-primary/25 bg-base-200"
    >
      <img
        v-if="!heroFailed"
        :key="heroArt"
        :src="heroArt"
        alt=""
        class="absolute inset-0 size-full object-cover"
        @error="heroFailed = true"
      />
      <div
        class="absolute inset-0 bg-linear-to-t from-neutral via-neutral/65 to-neutral/15"
      />
      <div
        class="relative z-10 flex flex-1 flex-col justify-end-safe p-5 text-neutral-content sm:p-8"
      >
        <div class="max-w-2xl">
          <p class="text-xs font-bold tracking-[0.24em] uppercase">
            The creative workshop
          </p>
          <h1 class="mt-2 font-serif text-4xl font-black sm:text-6xl">
            Dream Studio
          </h1>
          <p class="mt-3 max-w-lg text-lg leading-snug">
            Worlds, characters and beautiful accidents. Gather the ingredients;
            dream up something nobody has seen before.
          </p>
          <div class="mt-5 flex flex-wrap gap-2">
            <button
              v-if="canCreate"
              type="button"
              class="btn btn-primary"
              @click="view = 'compose'"
            >
              Compose a dream
            </button>
            <button
              type="button"
              class="btn btn-secondary"
              @click="view = 'creations'"
            >
              Explore creations
            </button>
            <NuxtLink
              v-if="!userStore.isLoggedIn"
              to="/login?redirect=/daily-dream-studio"
              class="btn btn-outline"
            >
              Sign in
            </NuxtLink>
          </div>
          <p class="mt-3 text-sm">
            {{
              canCreate
                ? 'Family workshop preview'
                : 'Creation is reserved for Family members.'
            }}
          </p>
        </div>
      </div>
      <div
        class="relative z-10 grid shrink-0 grid-cols-3 gap-px border-t border-white/15 bg-neutral/90 text-neutral-content"
      >
        <div v-for="stage in stages" :key="stage.label" class="p-3 sm:p-4">
          <Icon :name="stage.icon" class="size-5" aria-hidden="true" />
          <p class="mt-1 text-sm font-bold">{{ stage.label }}</p>
          <p class="hidden text-xs opacity-80 sm:block">{{ stage.hint }}</p>
        </div>
      </div>
    </section>

    <div
      v-else
      class="kr-scroll max-h-full min-h-0 flex-1 rounded-2xl border border-base-300 bg-base-100 p-3 sm:p-5"
    >
      <section v-if="view === 'creations'" class="space-y-4">
        <dream-studio-creation-digest v-if="canCreate" :key="viewerKey" />
        <h2 class="font-serif text-xl font-bold">Historical archive</h2>
        <daily-digest-browser />
      </section>
      <template v-else-if="canCreate">
        <section v-if="view === 'compose'" class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="font-serif text-2xl font-black">Compose a dream</h2>
              <p class="text-sm opacity-70">
                {{
                  editing
                    ? (editing.status === 'DRAFT'
                        ? 'Saved draft'
                        : 'Queued edit') +
                      ' · revision ' +
                      editing.revision
                    : 'New draft · not scheduled'
                }}
              </p>
            </div>
            <span class="badge badge-outline"
              >{{ outputs.length }} outputs</span
            >
          </div>
          <label class="block space-y-1">
            <span class="text-sm font-bold">Shared direction and facets</span>
            <textarea
              v-model="sharedDirection"
              maxlength="2000"
              class="textarea textarea-bordered w-full"
              rows="2"
              placeholder="Cosmic horror, anthropomorphic, vampire..."
            />
          </label>
          <art-facet-selector
            v-model="sharedFacetIds"
            label="Shared Facets"
            :public-only="visibility === 'public'"
            :allow-mature="mature"
            :owner-only-private="true"
            :allow-artwork-request="false"
            compact
          />
          <daily-dream-reference-picker
            v-model="sharedReferences"
            :is-public="visibility === 'public'"
            :is-mature="mature"
            :disabled="busy"
            :remaining="remainingReferences"
            label="Shared resources"
          />
          <div
            class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-2"
            aria-label="Add output resources"
          >
            <button
              v-for="kind in resourceKinds"
              :key="kind"
              type="button"
              class="relative h-24 overflow-hidden rounded-lg border border-base-300 text-neutral-content disabled:opacity-50"
              :disabled="
                outputs.length >= DAILY_DREAM_MAX_OUTPUTS || busy || queuedEdit
              "
              @click="addOutput(kind)"
            >
              <dream-studio-output-card-art
                :kind="kind"
                :fallback="heroFailed ? undefined : heroArt"
              />
              <span
                class="absolute inset-x-0 bottom-0 p-2 text-center text-sm font-bold"
                >+ {{ kind }}</span
              >
            </button>
          </div>
          <div
            class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-3"
          >
            <article
              v-for="output in outputs"
              :key="output.key"
              class="min-w-0 rounded-xl border border-base-300 bg-base-200"
            >
              <div
                class="relative h-32 overflow-hidden rounded-t-xl bg-neutral"
              >
                <dream-studio-output-card-art
                  :kind="output.kind"
                  :fallback="heroFailed ? undefined : heroArt"
                />
                <div
                  class="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3 text-neutral-content"
                >
                  <span class="font-serif text-lg font-bold">{{
                    output.kind
                  }}</span>
                  <button
                    type="button"
                    class="btn btn-circle btn-xs btn-neutral"
                    :aria-label="'Remove ' + output.kind"
                    :disabled="outputs.length <= 1 || busy || queuedEdit"
                    @click="removeOutput(output.key)"
                  >
                    ×
                  </button>
                </div>
              </div>
              <label class="block space-y-1 p-3">
                <span class="text-xs font-bold">Individual direction</span>
                <textarea
                  v-model="output.direction"
                  maxlength="2000"
                  class="textarea textarea-bordered w-full"
                  rows="2"
                  :placeholder="'Describe this ' + output.kind.toLowerCase()"
                />
              </label>
              <div class="px-3 pb-3">
                <art-facet-selector
                  v-model="output.facetIds"
                  :label="output.kind + ' Facets'"
                  :public-only="visibility === 'public'"
                  :allow-mature="mature"
                  :owner-only-private="true"
                  :allow-artwork-request="false"
                  compact
                />
                <div class="mt-2 rounded-lg bg-base-100 p-2">
                  <p class="text-xs font-semibold">Effective direction</p>
                  <p class="text-xs opacity-75">
                    {{ effectiveFacetSummary(output) }}
                  </p>
                </div>
                <daily-dream-reference-picker
                  :model-value="output.references ?? []"
                  :is-public="visibility === 'public'"
                  :is-mature="mature"
                  :disabled="busy"
                  :remaining="remainingReferences"
                  :label="output.kind + ' resources'"
                  @update:model-value="output.references = $event"
                />
              </div>
            </article>
          </div>
          <div
            class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10rem),1fr))] gap-3"
          >
            <label class="block space-y-1">
              <span class="text-sm font-bold">Text provider</span>
              <select v-model="provider" class="select select-bordered w-full">
                <option value="agent">LLM agent</option>
                <option value="local">Local generation</option>
              </select>
            </label>
            <label class="block space-y-1">
              <span class="text-sm font-bold">Pitches per output</span>
              <select
                v-model.number="pitchCount"
                :disabled="queuedEdit || busy"
                class="select select-bordered w-full"
              >
                <option :value="0">Direct creation</option>
                <option
                  v-for="count in [1, 2, 3, 4, 5]"
                  :key="count"
                  :value="count"
                >
                  {{ count }}
                </option>
              </select>
            </label>
            <label class="block space-y-1">
              <span class="text-sm font-bold">Visibility</span>
              <select
                v-model="visibility"
                class="select select-bordered w-full"
              >
                <option value="private">Private</option>
                <option value="public">Public</option>
              </select>
            </label>
          </div>
          <label v-if="userStore.showMature" class="flex items-center gap-2">
            <input
              v-model="mature"
              type="checkbox"
              class="checkbox checkbox-sm"
            />
            Mature request
          </label>
        </section>
        <section v-else-if="view === 'upcoming'" class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="font-serif text-2xl font-black">
                My creative requests
              </h2>
              <p class="text-sm opacity-70">
                Your saved drafts and current request status.
              </p>
            </div>
            <button
              type="button"
              class="btn btn-primary btn-sm"
              :disabled="busy"
              @click="newDraft"
            >
              New draft
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              :disabled="busy"
              @click="loadDrafts()"
            >
              Refresh
            </button>
          </div>
          <p
            v-if="requestMessage"
            role="status"
            class="text-sm"
            :class="requestError ? 'text-error' : ''"
          >
            {{ requestMessage }}
          </p>
          <p v-if="!busy && !drafts.length" class="text-sm opacity-70">
            No creative requests yet.
          </p>
          <article
            v-for="draft in drafts"
            :key="draft.id"
            class="rounded-xl border border-base-300 bg-base-200 p-3"
          >
            <div class="flex flex-wrap items-center gap-2">
              <span class="badge badge-outline">{{ draft.status }}</span>
              <span class="text-xs"
                >{{ draft.isPublic ? 'Public intent' : 'Private' }} ·
                {{ draft.provider ?? draft.input.provider }}</span
              >
              <span v-if="draft.isMature" class="badge badge-warning"
                >Mature</span
              >
            </div>
            <p v-if="draft.schedule" class="mt-2 text-sm">
              {{ draft.schedule.etaDay || 'Awaiting schedule' }}
              · Position {{ draft.schedule.position }} ·
              {{ draft.schedule.providerState.replaceAll('_', ' ') }}
            </p>
            <p class="mt-2 font-semibold">
              {{ draft.input.outputs.map((output) => output.kind).join(' · ') }}
            </p>
            <p v-if="draft.input.sharedDirection" class="line-clamp-2 text-sm">
              {{ draft.input.sharedDirection }}
            </p>
            <div class="mt-2 flex flex-wrap gap-2">
              <button
                v-if="
                  queueControls(draft).edit || dailyDreamCanEditQueued(draft)
                "
                type="button"
                class="btn btn-primary btn-xs"
                :disabled="busy"
                @click="openDraft(draft)"
              >
                Edit
              </button>
              <button
                v-if="draft.status === 'DRAFT'"
                type="button"
                class="btn btn-primary btn-xs"
                :disabled="busy"
                @click="submitSavedDraft(draft)"
              >
                Submit draft
              </button>
              <button
                v-if="queueNeighbor(draft, 'earlier')"
                type="button"
                class="btn btn-outline btn-xs"
                :disabled="busy"
                @click="reorderRequest(draft, 'earlier')"
              >
                Move earlier
              </button>
              <button
                v-if="queueNeighbor(draft, 'later')"
                type="button"
                class="btn btn-outline btn-xs"
                :disabled="busy"
                @click="reorderRequest(draft, 'later')"
              >
                Move later
              </button>
              <button
                v-if="queueControls(draft).cancel"
                type="button"
                class="btn btn-ghost btn-xs"
                :disabled="busy"
                @click="cancelDraft(draft)"
              >
                Cancel request
              </button>
              <button
                v-if="queueControls(draft).review"
                type="button"
                class="btn btn-primary btn-xs"
                :disabled="busy"
                @click="view = 'pitches'"
              >
                Review pitches
              </button>
              <button
                v-if="queueControls(draft).retry"
                type="button"
                class="btn btn-outline btn-xs"
                :disabled="busy"
                @click="retryRequest(draft)"
              >
                Retry
              </button>
              <button
                v-if="queueControls(draft).reroute"
                type="button"
                class="btn btn-outline btn-xs"
                :disabled="busy"
                @click="rerouteRequest(draft)"
              >
                Switch to
                {{
                  (draft.provider ?? draft.input.provider) === 'agent'
                    ? 'local'
                    : 'agent'
                }}
              </button>
            </div>
            <p v-if="draft.lastError" class="mt-2 text-xs text-error">
              {{ draft.lastError }}
            </p>
            <p v-if="draft.nextAttemptAt" class="mt-1 text-xs opacity-70">
              Next attempt: {{ new Date(draft.nextAttemptAt).toLocaleString() }}
            </p>
          </article>
          <button
            v-if="nextBefore"
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="busy"
            @click="loadDrafts(nextBefore)"
          >
            Load older requests
          </button>
        </section>
        <daily-dream-shared-workshop v-else-if="view === 'shared'" />
        <dream-art-set-console
          v-else-if="view === 'art-sets'"
          :key="viewerKey"
        />
        <daily-dream-pitch-review
          v-else
          :requests="drafts"
          :busy="busy"
          :message="requestMessage"
          :error="requestError"
          :has-more="nextBefore !== null"
          :viewer-key="viewerKey"
          @refresh="loadDrafts()"
          @more="loadDrafts(nextBefore ?? undefined)"
          @choose="choosePitch"
          @revise="reviseReview"
        />
      </template>
      <section v-else class="p-5">
        <h2 class="font-serif text-xl font-bold">Family workshop</h2>
        <p>Creation requires Family access.</p>
        <button
          type="button"
          class="btn btn-primary mt-3"
          @click="view = 'creations'"
        >
          Browse the archive
        </button>
      </section>
    </div>
    <div
      v-if="canCreate && view === 'compose'"
      class="shrink-0 space-y-1 border-t border-base-300 bg-base-100 p-2"
      data-testid="dream-studio-compose-actions"
    >
      <div
        class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-base-300 p-3"
      >
        <span class="text-sm">
          {{
            pitchCount
              ? outputs.length * pitchCount + ' text pitches'
              : 'Direct creation'
          }}
          · {{ outputs.length }} resources ·
          {{ DAILY_DREAM_MAX_TOTAL_REFERENCES - remainingReferences }}/{{
            DAILY_DREAM_MAX_TOTAL_REFERENCES
          }}
          references
        </span>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-ghost"
            :disabled="busy"
            @click="newDraft"
          >
            New draft
          </button>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="busy || !outputs.length"
            @click="saveDraft(false)"
          >
            {{
              busy
                ? 'Saving…'
                : queuedEdit
                  ? 'Save queue changes'
                  : 'Save draft'
            }}
          </button>
          <button
            v-if="!queuedEdit"
            type="button"
            class="btn btn-secondary"
            :disabled="busy || !outputs.length"
            @click="saveDraft(true)"
          >
            Save and submit
          </button>
        </div>
      </div>
      <p
        role="status"
        class="text-sm"
        :class="requestError ? 'text-error' : 'text-base-content/70'"
      >
        {{
          requestMessage ||
          'Save for later, or submit to the selected text engine. Unavailable engines wait without paid fallback.'
        }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useDailyDreamArchiveStore } from '@/stores/dailyDreamArchiveStore'
import { useUserStore } from '@/stores/userStore'
import { useFacetCatalogStore } from '@/stores/facetCatalogStore'
import {
  useDailyDreamRequestStore,
  type DailyDreamDraft,
  type DailyDreamOutputRow,
} from '@/stores/dailyDreamRequestStore'
import {
  DAILY_DREAM_MAX_OUTPUTS,
  DAILY_DREAM_MAX_TOTAL_REFERENCES,
  DAILY_DREAM_OUTPUT_KINDS,
  effectiveDailyDreamFacetIds,
  type DailyDreamOutputInput,
  type DailyDreamOutputKind,
  type DailyDreamReference,
} from '@/utils/dailyDreamRequest'
import { resolveEntityArtwork } from '@/utils/artImageSrc'
import { dailyDreamQueueControls } from '@/utils/dailyDreamQueueUi'
import {
  dailyDreamCanEditQueued,
  dailyDreamQueueNeighbor,
} from '@/utils/dailyDreamQueueEdit'

type View =
  | 'welcome'
  | 'creations'
  | 'compose'
  | 'upcoming'
  | 'shared'
  | 'pitches'
  | 'art-sets'
const archive = useDailyDreamArchiveStore()
const requests = useDailyDreamRequestStore()
const userStore = useUserStore()
const facetCatalog = useFacetCatalogStore()
const canCreate = computed(
  () => userStore.isLoggedIn && (userStore.isFamily || userStore.isAdmin),
)
const view = ref<View>('welcome')
const views: Array<{ id: View; label: string; family?: boolean }> = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'creations', label: 'Creations' },
  { id: 'compose', label: 'Compose', family: true },
  { id: 'upcoming', label: 'Upcoming', family: true },
  { id: 'shared', label: 'Shared', family: true },
  { id: 'pitches', label: 'Pitch Review', family: true },
  { id: 'art-sets', label: 'Art Sets', family: true },
]
const visibleViews = computed(() =>
  views.filter((tab) => !tab.family || canCreate.value),
)
const stages = [
  {
    label: 'Compose',
    hint: 'Gather your ingredients',
    icon: 'kind-icon:sparkles',
  },
  { label: 'Choose', hint: 'Find the best ideas', icon: 'kind-icon:cards' },
  { label: 'Create', hint: 'Bring them to life', icon: 'kind-icon:image' },
]
const heroArt = computed(() => {
  const dream = archive.dreams[0]
  return (
    resolveEntityArtwork(dream?.ArtImage) ||
    resolveEntityArtwork(dream) ||
    '/images/tutorials/dream/dreams.webp'
  )
})
const heroFailed = ref(false)
watch(heroArt, () => {
  heroFailed.value = false
})

const resourceKinds = DAILY_DREAM_OUTPUT_KINDS
let nextId = 1
const outputs = ref<DailyDreamOutputInput[]>([
  { key: 'output-1', kind: 'Dream Vibe', direction: '', facetIds: [] },
])
const sharedDirection = ref('')
const sharedFacetIds = ref<number[]>([])
const sharedReferences = ref<DailyDreamReference[]>([])
const provider = ref<'agent' | 'local'>('agent')
const pitchCount = ref(3)
const visibility = ref('private')
const mature = ref(false)
const drafts = ref<DailyDreamDraft[]>([])
const editing = ref<DailyDreamDraft | null>(null)
const queuedEdit = computed(
  () => !!editing.value && editing.value.status !== 'DRAFT',
)
const nextBefore = ref<number | null>(null)
const busy = ref(false)
const requestMessage = ref('')
const requestError = ref(false)
let requestKey = ''
let accountEpoch = 0
const viewerKey = computed(() =>
  [userStore.userId, canCreate.value, userStore.showMature].join(':'),
)
function queueControls(draft: DailyDreamDraft) {
  return dailyDreamQueueControls(draft.status, draft.input.pitchCount)
}
const remainingReferences = computed(() =>
  Math.max(
    0,
    DAILY_DREAM_MAX_TOTAL_REFERENCES -
      sharedReferences.value.length -
      outputs.value.reduce(
        (sum, output) => sum + (output.references?.length ?? 0),
        0,
      ),
  ),
)

function effectiveFacetSummary(output: DailyDreamOutputInput): string {
  const ids = effectiveDailyDreamFacetIds(sharedFacetIds.value, output.facetIds)
  if (!ids.length) return 'No Facets selected.'
  const eligible = new Map(
    facetCatalog.entries
      .filter(
        (facet) =>
          facet.isActive &&
          (facet.isPublic ||
            (visibility.value !== 'public' &&
              facet.userId === userStore.userId)) &&
          (!facet.isMature || (mature.value && userStore.showMature)),
      )
      .map((facet) => [facet.id, facet.title]),
  )
  const labels = ids.map((id) => eligible.get(id)).filter(Boolean)
  const unavailable = ids.length - labels.length
  return [
    ...labels,
    ...(unavailable ? [unavailable + ' unavailable or loading'] : []),
  ].join(' · ')
}

function addOutput(kind: DailyDreamOutputKind): void {
  if (queuedEdit.value || outputs.value.length >= DAILY_DREAM_MAX_OUTPUTS)
    return
  let key: string
  do {
    key = 'output-' + ++nextId
  } while (outputs.value.some((output) => output.key === key))
  outputs.value.push({ key, kind, direction: '', facetIds: [] })
}
function removeOutput(key: string): void {
  if (!queuedEdit.value && outputs.value.length > 1) {
    outputs.value = outputs.value.filter((output) => output.key !== key)
  }
}
function resetDraft() {
  requestKey = ''
  editing.value = null
  nextId = 1
  outputs.value = [
    { key: 'output-1', kind: 'Dream Vibe', direction: '', facetIds: [] },
  ]
  sharedDirection.value = ''
  sharedFacetIds.value = []
  sharedReferences.value = []
  provider.value = 'agent'
  pitchCount.value = 3
  visibility.value = 'private'
  mature.value = false
  requestMessage.value = ''
  requestError.value = false
}
function newDraft() {
  resetDraft()
  view.value = 'compose'
}
function openDraft(draft: DailyDreamDraft) {
  if (draft.status !== 'DRAFT' && !dailyDreamCanEditQueued(draft)) return
  if (
    draft.userId !== userStore.userId ||
    (draft.isMature && !userStore.showMature)
  )
    return
  resetDraft()
  editing.value = draft
  requestKey = draft.requestKey
  outputs.value = draft.input.outputs.map((output) => ({
    ...output,
    facetIds: [...output.facetIds],
    references: [...(output.references ?? [])],
  }))
  sharedDirection.value = draft.input.sharedDirection
  sharedFacetIds.value = [...draft.input.sharedFacetIds]
  sharedReferences.value = [...(draft.input.sharedReferences ?? [])]
  provider.value =
    draft.status === 'DRAFT'
      ? draft.input.provider
      : (draft.provider ?? draft.input.provider)
  pitchCount.value = draft.input.pitchCount
  visibility.value = draft.isPublic ? 'public' : 'private'
  mature.value = draft.isMature
  view.value = 'compose'
}
function failure(error: unknown) {
  requestError.value = true
  requestMessage.value =
    error instanceof Error ? error.message : 'Request failed.'
}
async function saveDraft(submit = false) {
  if (busy.value || !canCreate.value || !outputs.value.length) return
  const epoch = accountEpoch
  busy.value = true
  requestError.value = false
  requestMessage.value = ''
  try {
    requestKey ||= crypto.randomUUID()
    const result = await requests.save(
      requestKey,
      {
        input: {
          version: 1,
          provider: provider.value,
          pitchCount: pitchCount.value,
          sharedDirection: sharedDirection.value,
          sharedFacetIds: sharedFacetIds.value,
          sharedReferences: sharedReferences.value,
          outputs: outputs.value,
        },
        isPublic: visibility.value === 'public',
        isMature: mature.value,
      },
      editing.value,
    )
    if (epoch !== accountEpoch || result.userId !== userStore.userId) return
    if (result.isMature && !userStore.showMature) return
    editing.value = result
    if (submit && result.status === 'DRAFT') {
      const submitted = await requests.submit(result)
      if (
        epoch !== accountEpoch ||
        submitted.userId !== userStore.userId ||
        (submitted.isMature && !userStore.showMature)
      )
        return
      resetDraft()
      view.value = 'upcoming'
      requestMessage.value = 'Request submitted.'
    } else {
      requestMessage.value =
        result.status === 'DRAFT'
          ? 'Draft saved. No generation has been scheduled.'
          : 'Queued request updated.'
      if (result.status !== 'DRAFT') {
        resetDraft()
        view.value = 'upcoming'
      }
    }
  } catch (error) {
    if (epoch === accountEpoch) failure(error)
  } finally {
    if (epoch === accountEpoch) {
      busy.value = false
      if (view.value === 'upcoming') void loadDrafts()
    }
  }
}
async function loadDrafts(before?: number) {
  if (busy.value || !canCreate.value) return
  const epoch = accountEpoch
  busy.value = true
  requestMessage.value = ''
  requestError.value = false
  try {
    const page = await requests.list(before)
    if (epoch !== accountEpoch) return
    const items = page.items.filter(
      (draft) =>
        draft.userId === userStore.userId &&
        (!draft.isMature || userStore.showMature),
    )
    drafts.value = before ? [...drafts.value, ...items] : items
    nextBefore.value = page.nextBefore
  } catch (error) {
    if (epoch === accountEpoch) failure(error)
  } finally {
    if (epoch === accountEpoch) busy.value = false
  }
}
async function mutateRequest(
  draft: DailyDreamDraft,
  mutate: () => Promise<DailyDreamDraft>,
  message: string,
) {
  if (
    busy.value ||
    !canCreate.value ||
    draft.userId !== userStore.userId ||
    (draft.isMature && !userStore.showMature)
  )
    return
  const epoch = accountEpoch
  busy.value = true
  requestError.value = false
  requestMessage.value = ''
  try {
    const result = await mutate()
    if (
      epoch !== accountEpoch ||
      result.userId !== userStore.userId ||
      (result.isMature && !userStore.showMature)
    )
      return
    drafts.value = drafts.value.map((item) =>
      item.id === result.id ? result : item,
    )
    requestMessage.value = message
  } catch (error) {
    if (epoch === accountEpoch) failure(error)
  } finally {
    if (epoch === accountEpoch) busy.value = false
  }
}
async function choosePitch(
  draft: DailyDreamDraft,
  output: DailyDreamOutputRow,
  pitchId: number,
  comment: string,
) {
  if (!queueControls(draft).review) return
  await mutateRequest(
    draft,
    () => requests.selectPitch(draft, output, pitchId, comment),
    'Choice saved. Refresh to see the latest schedule.',
  )
}
async function reviseReview(
  draft: DailyDreamDraft,
  action: 'regenerate' | 'defer',
) {
  if (!queueControls(draft).review) return
  await mutateRequest(
    draft,
    () => requests.revisePitchReview(draft, action),
    action === 'regenerate' ? 'New pitch round queued.' : 'Creation deferred.',
  )
}
async function retryRequest(draft: DailyDreamDraft) {
  if (!queueControls(draft).retry) return
  await mutateRequest(
    draft,
    () => requests.retry(draft),
    'Request queued to retry.',
  )
}
async function rerouteRequest(draft: DailyDreamDraft) {
  if (!queueControls(draft).reroute) return
  const next =
    (draft.provider ?? draft.input.provider) === 'agent' ? 'local' : 'agent'
  await mutateRequest(
    draft,
    () => requests.reroute(draft, next),
    'Text engine changed.',
  )
}
function queueNeighbor(draft: DailyDreamDraft, direction: 'earlier' | 'later') {
  return dailyDreamQueueNeighbor(draft, drafts.value, direction)
}
async function reorderRequest(
  draft: DailyDreamDraft,
  direction: 'earlier' | 'later',
) {
  const other = queueNeighbor(draft, direction)
  if (
    !other ||
    busy.value ||
    !canCreate.value ||
    draft.userId !== userStore.userId
  )
    return
  const epoch = accountEpoch
  busy.value = true
  requestError.value = false
  requestMessage.value = ''
  try {
    await requests.swap(draft, other)
    if (epoch !== accountEpoch) return
    busy.value = false
    await loadDrafts()
  } catch (error) {
    if (epoch === accountEpoch) failure(error)
  } finally {
    if (epoch === accountEpoch) busy.value = false
  }
}
async function submitSavedDraft(draft: DailyDreamDraft) {
  if (draft.status !== 'DRAFT') return
  await mutateRequest(
    draft,
    () => requests.submit(draft),
    'Request submitted. Refresh for the schedule.',
  )
}
async function cancelDraft(draft: DailyDreamDraft) {
  if (busy.value || !canCreate.value) return
  const epoch = accountEpoch
  busy.value = true
  requestError.value = false
  requestMessage.value = ''
  try {
    const result = await requests.cancel(draft)
    if (
      epoch !== accountEpoch ||
      result.userId !== userStore.userId ||
      (result.isMature && !userStore.showMature)
    )
      return
    drafts.value = drafts.value.map((item) =>
      item.id === result.id ? result : item,
    )
    if (editing.value?.id === result.id) resetDraft()
    requestMessage.value = 'Request cancelled.'
  } catch (error) {
    if (epoch === accountEpoch) failure(error)
  } finally {
    if (epoch === accountEpoch) busy.value = false
  }
}
watch(view, (next) => {
  if (next === 'upcoming' || next === 'pitches') void loadDrafts()
})
watch(
  () => userStore.showMature,
  (allowed) => {
    if (!allowed) {
      accountEpoch++
      busy.value = false
      drafts.value = drafts.value.filter((draft) => !draft.isMature)
      if (mature.value || editing.value?.isMature) resetDraft()
    }
  },
  { flush: 'sync' },
)
watch(
  canCreate,
  (allowed) => {
    if (allowed) return
    accountEpoch++
    busy.value = false
    drafts.value = []
    nextBefore.value = null
    view.value = 'welcome'
    resetDraft()
  },
  { flush: 'sync' },
)
watch(
  () => userStore.userId,
  () => {
    accountEpoch++
    busy.value = false
    drafts.value = []
    nextBefore.value = null
    view.value = 'welcome'
    resetDraft()
  },
  { flush: 'sync' },
)
onMounted(() => {
  void archive.fetchArchive()
})
</script>
