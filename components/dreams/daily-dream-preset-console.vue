<template>
  <section
    class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100"
    data-testid="dream-studio-presets"
  >
    <div
      class="flex shrink-0 flex-wrap items-center gap-2 border-b border-base-300 p-2"
    >
      <h2 class="mr-auto font-serif text-xl font-black">Dream recipes</h2>
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="busy"
        @click="showDerivatives = !showDerivatives"
      >
        {{ showDerivatives ? 'Batch recipes' : 'Derivative recipes' }}
      </button>
      <button
        v-if="!showDerivatives"
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="busy"
        @click="showBatches = !showBatches"
      >
        {{ showBatches ? 'Recipes' : 'Resume batches' }}
      </button>
      <button
        v-if="!showDerivatives"
        type="button"
        class="btn btn-primary btn-sm"
        :disabled="busy"
        @click="emit('custom')"
      >
        New recipe
      </button>
    </div>

    <daily-dream-derivative-composer v-if="showDerivatives" />
    <div v-else class="kr-scroll min-h-0 flex-1 p-3">
      <div v-if="trayOpen && selections.length" class="mb-3 space-y-1">
        <div
          v-for="item in selections"
          :key="identity(item.card)"
          class="flex items-center gap-2 rounded-lg bg-base-100 p-1"
        >
          <span class="min-w-0 flex-1 truncate text-xs font-bold">
            {{ item.card.name }}
          </span>
          <span class="text-xs"
            >{{ item.quantity }} × {{ item.pitchCount || 'Direct' }}</span
          >
          <button
            type="button"
            class="btn btn-ghost btn-xs"
            :disabled="busy || !!frozen.length"
            :aria-label="'Remove ' + item.card.name + ' from selection'"
            @click="toggle(item.card)"
          >
            Remove
          </button>
        </div>
      </div>
      <template v-if="showBatches">
        <div class="space-y-2">
          <article
            v-for="line in lines"
            :key="line.id"
            class="flex flex-wrap items-center gap-2 rounded-xl border border-base-300 p-3"
          >
            <div class="min-w-0 flex-1">
              <p class="truncate font-bold">{{ line.name }}</p>
              <p class="text-sm">
                {{ line.submitted }} / {{ line.quantity }} submitted
              </p>
            </div>
            <button
              v-if="line.nextOrdinal !== null"
              type="button"
              class="btn btn-primary btn-sm"
              :disabled="busy"
              @click="resume(line)"
            >
              Resume
            </button>
          </article>
          <p v-if="!lines.length && !linesLoading" class="text-sm opacity-70">
            No batch receipts yet.
          </p>
          <button
            v-if="lineBefore !== null"
            type="button"
            class="btn btn-ghost btn-sm"
            :disabled="linesLoading || busy"
            @click="loadLines(false)"
          >
            More batches
          </button>
        </div>
      </template>
      <template v-else>
        <div
          class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,10rem),1fr))] gap-3"
        >
          <article
            v-for="card in cards"
            :key="identity(card)"
            class="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-base-300"
            :class="chosen[identity(card)] ? 'ring-2 ring-primary' : ''"
          >
            <button
              type="button"
              class="relative aspect-3/4 w-full overflow-hidden bg-neutral text-left text-neutral-content"
              :aria-pressed="!!chosen[identity(card)]"
              :disabled="busy || !!frozen.length || !card.input"
              @click="toggle(card)"
            >
              <img
                :src="artSource(card)"
                :alt="''"
                class="absolute inset-0 size-full object-cover"
                loading="lazy"
              />
              <div
                class="absolute inset-0 bg-linear-to-t from-neutral via-neutral/30 to-transparent"
              />
              <span
                v-if="chosen[identity(card)]"
                class="absolute right-2 top-2 rounded-full bg-primary px-2 py-1 text-xs font-bold text-primary-content"
              >
                Selected
              </span>
              <div class="absolute inset-x-0 bottom-0 space-y-1 p-3">
                <h3 class="font-serif text-xl font-black leading-tight">
                  {{ card.name }}
                </h3>
                <p class="line-clamp-3 text-xs">{{ card.description }}</p>
                <p v-if="card.unavailableReason" class="text-xs text-warning">
                  {{ card.unavailableReason }}
                </p>
              </div>
            </button>
            <div v-if="chosen[identity(card)]" class="flex flex-wrap gap-2 p-2">
              <label class="min-w-0 flex-1 text-xs">
                Requests
                <input
                  v-model.number="chosen[identity(card)]!.quantity"
                  type="number"
                  min="1"
                  max="2147483647"
                  step="1"
                  class="input input-bordered input-sm w-full"
                  :disabled="busy || !!frozen.length"
                />
              </label>
              <label class="min-w-0 flex-1 text-xs">
                Pitches each
                <input
                  v-model.number="chosen[identity(card)]!.pitchCount"
                  type="number"
                  min="0"
                  max="5"
                  step="1"
                  class="input input-bordered input-sm w-full"
                  :disabled="busy || !!frozen.length"
                />
              </label>
            </div>
            <div class="flex flex-wrap gap-1 p-2">
              <button
                type="button"
                class="btn btn-ghost btn-xs"
                :disabled="busy || !card.input"
                @click="emit('edit', card, false)"
              >
                {{ card.sourceKind === 'starter' ? 'Customize' : 'Edit' }}
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-xs"
                :disabled="busy || !card.input"
                @click="emit('edit', card, true)"
              >
                Duplicate
              </button>
              <button
                v-if="card.sourceKind === 'custom'"
                type="button"
                class="btn btn-ghost btn-xs text-error"
                :disabled="busy || !!frozen.length"
                @click="archive(card)"
              >
                Remove
              </button>
            </div>
          </article>
        </div>
        <button
          v-if="nextBefore !== null"
          type="button"
          class="btn btn-ghost btn-sm mt-3"
          :disabled="loading || busy"
          @click="loadCards(false)"
        >
          More recipes
        </button>
        <p v-if="loading" role="status" class="p-2 text-sm">Loading…</p>
        <button
          v-if="!cards.length && !loading"
          class="btn btn-ghost btn-sm"
          type="button"
          @click="loadCards(true)"
        >
          Reload recipes
        </button>
      </template>
    </div>

    <footer
      v-if="!showDerivatives"
      class="shrink-0 border-t border-base-300 bg-base-200 p-2"
    >
      <div class="flex flex-wrap items-center gap-2">
        <div class="min-w-0 flex-1">
          <p class="text-sm font-bold">
            {{ selections.length }} recipes · {{ requestTotal }} requests ·
            {{ pitchTotal }} pitches
          </p>
          <template v-if="selections.length && !frozen.length">
            <div v-if="estimates.length" class="text-xs opacity-80">
              <p v-for="estimate in estimates" :key="estimate.stage">
                {{ estimate.stage === 'pitch' ? 'Pitch' : 'Direct creation' }}
                starts through
                {{
                  estimate.etaDay ??
                  (estimate.states.includes('PROVIDER_UNAVAILABLE')
                    ? 'provider unavailable'
                    : estimate.days + ' days')
                }}
                <span v-if="estimate.states.includes('WAITING_FOR_GPU')">
                  · GPU busy</span
                >
                <span v-if="estimate.states.includes('WAITING_FOR_WORKER')">
                  · awaiting worker</span
                >
              </p>
              <p>Capacity estimate, not delivery. Pitch review adds time.</p>
            </div>
            <p v-else class="text-xs opacity-70">
              {{
                overviewLoading
                  ? 'Checking queue capacity…'
                  : overviewError ||
                    'Select valid request counts for an estimate.'
              }}
            </p>
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              :disabled="overviewLoading || busy"
              @click="refreshOverview"
            >
              Refresh estimate
            </button>
          </template>
          <p v-else-if="eta" class="text-xs opacity-70">
            Latest submitted queue day: {{ eta }}
          </p>
          <p v-else class="text-xs opacity-70">
            Choose recipes to see estimated start dates.
          </p>
        </div>
        <button
          v-if="selections.length"
          type="button"
          class="btn btn-ghost btn-sm"
          :aria-expanded="trayOpen"
          @click="trayOpen = !trayOpen"
        >
          {{ trayOpen ? 'Hide' : 'Selected' }}
        </button>
        <button
          v-if="busy"
          type="button"
          class="btn btn-ghost btn-sm"
          @click="paused = true"
        >
          Pause
        </button>
        <button
          v-else-if="selections.length"
          type="button"
          class="btn btn-ghost btn-sm"
          @click="clearSelection"
        >
          Clear
        </button>
        <button
          type="button"
          class="btn btn-primary btn-sm"
          :disabled="busy || !validSelection"
          @click="submit"
        >
          {{ frozen.length ? 'Continue batch' : 'Dream this batch' }}
        </button>
      </div>
      <p
        v-if="message"
        role="status"
        class="mt-1 text-xs"
        :class="failed ? 'text-error' : ''"
      >
        {{ message }}
      </p>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useDailyDreamPresetStore } from '@/stores/dailyDreamPresetStore'
import {
  estimateDailyDreamBatch,
  type DailyDreamQueueOverview,
} from '@/utils/dailyDreamBatchEstimate'
import { useUserStore } from '@/stores/userStore'
import type {
  DailyDreamPresetCard,
  DailyDreamPresetLine,
  DailyDreamPresetLineInput,
} from '@/utils/dailyDreamPresets'
import {
  dreamStudioCardArtUrl,
  dreamStudioPresetCoverUrl,
} from '@/utils/dreamStudioCardArt'

const props = defineProps<{ active: boolean }>()
const emit = defineEmits<{
  custom: []
  edit: [card: DailyDreamPresetCard, duplicate: boolean]
}>()
const store = useDailyDreamPresetStore()
const user = useUserStore()
const viewer = user.userId
const maturity = user.showMature
let alive = true
const current = () =>
  alive &&
  user.isLoggedIn &&
  (user.isFamily || user.isAdmin) &&
  user.userId === viewer &&
  user.showMature === maturity

const cards = ref<DailyDreamPresetCard[]>([])
const nextBefore = ref<number | null>(null)
const lines = ref<DailyDreamPresetLine[]>([])
const lineBefore = ref<number | null>(null)
const showBatches = ref(false)
const showDerivatives = ref(false)
const trayOpen = ref(false)
const loading = ref(false)
const linesLoading = ref(false)
const busy = ref(false)
const paused = ref(false)
const message = ref('')
const failed = ref(false)
const eta = ref('')
const overview = ref<DailyDreamQueueOverview | null>(null)
const overviewLoading = ref(false)
const overviewError = ref('')
type Selection = {
  card: DailyDreamPresetCard
  quantity: number
  pitchCount: number
}
const chosen = ref<Record<string, Selection>>({})
const frozen = ref<DailyDreamPresetLineInput[]>([])
const selections = computed(() => Object.values(chosen.value))
const validSelection = computed(
  () =>
    !!selections.value.length &&
    selections.value.every(
      (item) =>
        !!item.card.input &&
        Number.isInteger(item.quantity) &&
        item.quantity >= 1 &&
        item.quantity <= 2147483647 &&
        Number.isInteger(item.pitchCount) &&
        item.pitchCount >= 0 &&
        item.pitchCount <= 5,
    ),
)
const requestTotal = computed(() =>
  selections.value.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0),
)
const pitchTotal = computed(() =>
  selections.value.reduce(
    (sum, item) =>
      sum +
      (Number(item.quantity) || 0) *
        (Number(item.pitchCount) || 0) *
        (item.card.input?.outputs.length ?? 0),
    0,
  ),
)

const estimates = computed(() =>
  overview.value && validSelection.value
    ? estimateDailyDreamBatch(
        overview.value,
        selections.value.map((item) => ({
          provider: item.card.input!.provider,
          quantity: item.quantity,
          pitchCount: item.pitchCount,
        })),
      )
    : [],
)

async function refreshOverview() {
  if (!current() || overviewLoading.value) return
  overviewLoading.value = true
  overviewError.value = ''
  overview.value = null
  try {
    const result = await store.overview()
    if (current()) overview.value = result
  } catch {
    if (current()) overviewError.value = 'Queue timing unavailable.'
  } finally {
    if (current()) overviewLoading.value = false
  }
}

function identity(card: DailyDreamPresetCard) {
  return card.sourceKind + ':' + card.presetKey
}
function artSource(card: DailyDreamPresetCard) {
  return (
    dreamStudioPresetCoverUrl(card.coverKey) ??
    dreamStudioCardArtUrl(card.input?.outputs[0]?.kind ?? 'Dream Vibe')
  )
}
function removeSelection(key: string) {
  chosen.value = Object.fromEntries(
    Object.entries(chosen.value).filter(([id]) => id !== key),
  )
}
function toggle(card: DailyDreamPresetCard) {
  if (!card.input || busy.value || frozen.value.length) return
  const key = identity(card)
  if (chosen.value[key]) removeSelection(key)
  else
    chosen.value[key] = { card, quantity: 1, pitchCount: card.input.pitchCount }
}
function fail(error: unknown) {
  if (!current()) return
  failed.value = true
  message.value = error instanceof Error ? error.message : 'Request failed.'
}
async function loadCards(reset: boolean) {
  if (loading.value || !current()) return
  loading.value = true
  try {
    const page = await store.list(
      reset ? undefined : (nextBefore.value ?? undefined),
    )
    if (!current()) return
    const items = [...page.starters, ...page.items].filter(
      (card) => !card.isMature || maturity,
    )
    const merged = reset ? items : [...cards.value, ...items]
    cards.value = [
      ...new Map(merged.map((card) => [identity(card), card])).values(),
    ]
    nextBefore.value = page.nextBefore
  } catch (error) {
    fail(error)
  } finally {
    loading.value = false
  }
}
async function loadLines(reset: boolean) {
  if (linesLoading.value || !current()) return
  linesLoading.value = true
  try {
    const page = await store.listLines(
      reset ? undefined : (lineBefore.value ?? undefined),
    )
    if (!current()) return
    const items = page.items.filter((line) => !line.isMature || maturity)
    const merged = reset ? items : [...lines.value, ...items]
    lines.value = [...new Map(merged.map((line) => [line.id, line])).values()]
    lineBefore.value = page.nextBefore
  } catch (error) {
    fail(error)
  } finally {
    linesLoading.value = false
  }
}
function clearSelection() {
  if (busy.value) return
  chosen.value = {}
  frozen.value = []
  message.value = 'Prepared requests remain available in Resume batches.'
}
async function archive(card: DailyDreamPresetCard) {
  if (!current() || busy.value || frozen.value.length) return
  busy.value = true
  try {
    await store.archive(card.presetKey, card.revision)
    if (!current()) return
    removeSelection(identity(card))
    cards.value = cards.value.filter(
      (item) => identity(item) !== identity(card),
    )
  } catch (error) {
    fail(error)
  } finally {
    busy.value = false
  }
}
function progress(line: DailyDreamPresetLine) {
  lines.value = [line, ...lines.value.filter((item) => item.id !== line.id)]
  message.value =
    line.name + ': ' + line.submitted + ' / ' + line.quantity + ' submitted.'
}
async function send(prepared: DailyDreamPresetLine[]) {
  return store.submitPrepared(
    prepared,
    () => current() && !paused.value,
    (result) => {
      progress(result.line)
      for (const receipt of result.requests) {
        const day = receipt.schedule?.etaDay
        if (day && day > eta.value) eta.value = day
      }
    },
  )
}
async function submit() {
  if (busy.value || !current() || !validSelection.value) return
  busy.value = true
  paused.value = false
  failed.value = false
  try {
    if (!frozen.value.length) {
      const batchKey = crypto.randomUUID()
      frozen.value = selections.value.map(({ card, quantity, pitchCount }) => ({
        batchKey,
        lineKey: crypto.randomUUID(),
        sourceKind: card.sourceKind,
        sourceKey: card.presetKey,
        sourceRevision: card.revision,
        quantity,
        pitchCount,
      }))
    }
    const prepared: DailyDreamPresetLine[] = []
    for (const line of frozen.value) {
      if (!current() || paused.value) return
      const result = await store.prepare(line)
      if (!current()) return
      progress(result)
      prepared.push(result)
    }
    if (await send(prepared)) {
      chosen.value = {}
      frozen.value = []
      message.value = 'Batch submitted to the dream queue.'
      void refreshOverview()
    }
  } catch (error) {
    fail(error)
  } finally {
    busy.value = false
    if (current() && paused.value) message.value = 'Paused. Continue to resume.'
  }
}
async function resume(line: DailyDreamPresetLine) {
  if (!current() || busy.value) return
  busy.value = true
  paused.value = false
  failed.value = false
  try {
    if (await send([line])) message.value = 'Batch line submitted.'
  } catch (error) {
    fail(error)
  } finally {
    busy.value = false
  }
}
watch(
  () => props.active,
  (active) => {
    if (active) {
      void loadCards(true)
      void refreshOverview()
    }
  },
  { immediate: true },
)
watch(showBatches, (show) => {
  if (show) void loadLines(true)
})
onBeforeUnmount(() => {
  alive = false
})
</script>
