<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import {
  LANGUAGE_MODEL_PICKS,
  LANGUAGE_MODEL_REPOSITORIES,
  REVIEWED_OLLAMA_TAGS,
  languageModelHostFit,
  reviewedMatureOllamaTag,
  type HostFit,
  type LanguageModelPick,
} from '~/utils/languageModelDiscovery'
import {
  parseLanguageModelManifest,
  type LanguageModelManifest,
} from '~/utils/languageModelManifest'

type Card = {
  key: string
  manifest: LanguageModelManifest
  status: 'available' | 'queued' | 'registered' | 'failed' | 'conflict'
  resourceId: number | null
  requestId: number | null
}
const repo = ref<string>(LANGUAGE_MODEL_REPOSITORIES[0]?.repo ?? '')
const cards = ref<Card[]>([])
const loading = ref(false)
const busy = ref(false)
const error = ref('')
const notice = ref('')
const loaded = ref(false)
type Engine = 'picks' | 'gguf' | 'ollama' | 'manual'
const engine = ref<Engine>('picks')
const reviewedTag = ref<string>(REVIEWED_OLLAMA_TAGS[0].tag)
const tag = ref('')
const digest = ref('')
const sizeBytes = ref<number | null>(null)
const licenseId = ref('')
const quantization = ref('')
const confirmed = ref(false)
const isMature = ref(false)
const showMature = ref(false)

type PickState = {
  loading: boolean
  error: string
  card: Card | null
  missing: boolean
}
const pickStates = ref<Record<string, PickState>>({})
const visiblePicks = computed(() =>
  LANGUAGE_MODEL_PICKS.filter((pick) => showMature.value || !pick.mature),
)
const pickRows = computed(() =>
  visiblePicks.value.map((pick) => ({
    pick,
    state: pickStates.value[pick.repo] ?? null,
  })),
)

async function fetchCards(query: Record<string, string>) {
  const response = await performFetch<{ cards: Card[] }>(
    `/api/lora/language-models?${new URLSearchParams(query).toString()}`,
    {},
    1,
    20_000,
  )
  if (!response.success || !response.data) {
    throw new Error(response.message || 'Could not discover models.')
  }
  return response.data.cards
}

async function loadPick(pick: LanguageModelPick) {
  if (pickStates.value[pick.repo]?.loading) return
  pickStates.value[pick.repo] = {
    loading: true,
    error: '',
    card: null,
    missing: false,
  }
  const state = pickStates.value[pick.repo]!
  try {
    const found = (await fetchCards({ repo: pick.repo })).find(
      (card) =>
        card.manifest.kind === 'gguf' &&
        card.manifest.filename === pick.recommended,
    )
    state.card = found ?? null
    state.missing = !found
  } catch (caught) {
    state.error =
      caught instanceof Error ? caught.message : 'Could not check this model.'
  } finally {
    state.loading = false
  }
}

function loadVisiblePicks() {
  for (const pick of visiblePicks.value) {
    if (!pickStates.value[pick.repo]) void loadPick(pick)
  }
}

onMounted(loadVisiblePicks)
watch(showMature, loadVisiblePicks)

function otherSizes(pick: LanguageModelPick) {
  changeEngine('gguf')
  repo.value = pick.repo
  isMature.value = pick.mature
  void discover()
}

const fitLabel: Record<HostFit, string> = {
  gpu: 'Fits on the GPU',
  split: 'Splits GPU + RAM (slower)',
  'too-big': 'Too big for Ferngrotto',
}

function fitOf(bytes: number) {
  return languageModelHostFit(bytes)
}

const matureRequired = computed(() =>
  engine.value === 'ollama'
    ? reviewedMatureOllamaTag(reviewedTag.value)
    : engine.value === 'manual' && reviewedMatureOllamaTag(tag.value),
)
const ollamaManifest = computed(() => {
  try {
    return parseLanguageModelManifest({
      kind: 'ollama',
      tag: tag.value,
      digest: digest.value,
      sizeBytes: sizeBytes.value,
      licenseId: licenseId.value,
      quantization: quantization.value,
    })
  } catch {
    return null
  }
})

async function discover() {
  if (loading.value || busy.value) return
  loading.value = true
  loaded.value = false
  error.value = ''
  notice.value = ''
  cards.value = []
  try {
    cards.value = await fetchCards(
      engine.value === 'ollama'
        ? { tag: reviewedTag.value }
        : { repo: repo.value },
    )
    loaded.value = true
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Discovery failed.'
  } finally {
    loading.value = false
  }
}

function changeEngine(value: Engine) {
  engine.value = value
  changeRepo()
  confirmed.value = false
}

function changeRepo() {
  cards.value = []
  loaded.value = false
  notice.value = ''
  error.value = ''
}

function sizeLabel(bytes: number) {
  return `${(bytes / 1024 ** 3).toFixed(2)} GiB`
}

async function queue(
  manifest: LanguageModelManifest,
  card?: Card,
  mature?: boolean,
) {
  if (busy.value || loading.value) return
  busy.value = true
  error.value = ''
  notice.value = ''
  try {
    const response = await performFetch<{
      alreadyOwned: boolean
      alreadyQueued: boolean
      resourceId: number | null
      request: { id: number; status: string } | null
    }>('/api/lora/download-request', {
      method: 'POST',
      body: JSON.stringify({
        resourceType: 'LANGUAGE_MODEL',
        languageModelManifest: manifest,
        isMature: mature ?? (isMature.value || matureRequired.value),
      }),
    })
    if (!response.success || !response.data) {
      throw new Error(response.message || 'Unable to queue model.')
    }
    const result = response.data
    if (card) {
      card.status = result.alreadyOwned
        ? 'registered'
        : result.request?.status === 'FAILED'
          ? 'failed'
          : 'queued'
      card.resourceId = result.resourceId
      card.requestId = result.request?.id ?? null
    }
    notice.value = result.alreadyOwned
      ? 'Already registered in Resources. Host availability is not rechecked here.'
      : result.request?.status === 'FAILED'
        ? 'Previously failed. Open Downloads to retry.'
        : result.alreadyQueued
          ? 'A request already exists. Check Downloads for its status.'
          : 'Queued for the capable local downloader.'
    confirmed.value = false
  } catch (caught) {
    error.value = caught instanceof Error ? caught.message : 'Queue failed.'
  } finally {
    busy.value = false
  }
}

const statusLabel: Record<Card['status'], string> = {
  available: 'Available to queue',
  queued: 'Request exists',
  registered: 'Registered',
  failed: 'Failed; retry in Downloads',
  conflict: 'Manifest or Resource conflict',
}
</script>

<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-3 rounded-2xl border border-base-300 bg-base-100 p-3"
  >
    <header class="flex shrink-0 flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="kr-text-bold-lg">Local language models</h2>
        <p class="kr-text-dim-xs">
          Verified manifests, private Resources, local D: storage.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <a
          href="https://ollama.com/library"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-sm btn-outline"
        >
          Browse Ollama
        </a>
        <a
          href="https://huggingface.co/models?library=gguf"
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-sm btn-outline"
        >
          Browse Hugging Face
        </a>
        <NuxtLink to="/resources?tab=downloads" class="btn btn-sm btn-outline">
          Download queue
        </NuxtLink>
      </div>
    </header>

    <div class="flex shrink-0 flex-wrap gap-2">
      <button
        type="button"
        class="btn btn-sm"
        :class="engine === 'picks' ? 'btn-primary' : 'btn-ghost'"
        :aria-pressed="engine === 'picks'"
        :disabled="busy || loading"
        @click="changeEngine('picks')"
      >
        Recommended
      </button>
      <button
        type="button"
        class="btn btn-sm"
        :class="engine === 'gguf' ? 'btn-primary' : 'btn-ghost'"
        :aria-pressed="engine === 'gguf'"
        :disabled="busy || loading"
        @click="changeEngine('gguf')"
      >
        Any GGUF
      </button>
      <button
        type="button"
        class="btn btn-sm"
        :class="engine === 'ollama' ? 'btn-primary' : 'btn-ghost'"
        :aria-pressed="engine === 'ollama'"
        :disabled="busy || loading"
        @click="changeEngine('ollama')"
      >
        Ollama library
      </button>
      <button
        type="button"
        class="btn btn-sm"
        :class="engine === 'manual' ? 'btn-primary' : 'btn-ghost'"
        :aria-pressed="engine === 'manual'"
        :disabled="busy || loading"
        @click="changeEngine('manual')"
      >
        Manual manifest
      </button>
    </div>

    <label
      v-if="engine === 'picks'"
      class="flex shrink-0 items-center gap-2 text-sm"
    >
      <input
        v-model="showMature"
        type="checkbox"
        class="checkbox checkbox-sm"
      />
      Show mature (uncensored) models
    </label>
    <label v-else class="flex shrink-0 items-center gap-2 text-sm">
      <input
        :checked="isMature || matureRequired"
        type="checkbox"
        class="checkbox checkbox-sm"
        :disabled="busy || loading || matureRequired"
        @change="isMature = ($event.target as HTMLInputElement).checked"
      />
      Mature checkpoint (adult-oriented model)
    </label>

    <p v-if="error" role="alert" class="kr-note kr-note-error p-2">
      {{ error }}
    </p>
    <p v-if="notice" role="status" class="kr-note kr-note-success p-2">
      {{ notice }}
    </p>

    <div v-if="engine === 'picks'" class="kr-scroll min-h-0 flex-1 pr-1">
      <p class="kr-text-dim-xs mb-2">
        One press downloads a size chosen for Ferngrotto's 12 GB GPU to local
        D:. Each file is re-verified against the publisher before it queues.
      </p>
      <div
        class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-2"
      >
        <article
          v-for="{ pick, state } in pickRows"
          :key="pick.repo"
          class="flex flex-col gap-2 rounded-xl border border-base-300 bg-base-200 p-3"
        >
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="font-semibold">{{ pick.label }}</h3>
            <span v-if="pick.mature" class="kr-badge-sm badge-warning"
              >Mature</span
            >
          </div>
          <p class="text-sm">{{ pick.blurb }}</p>
          <p v-if="!state || state.loading" class="kr-text-dim-xs">
            Checking publisher…
          </p>
          <p v-else-if="state.error" class="kr-text-dim-xs">
            {{ state.error }}
          </p>
          <p v-else-if="state.missing" class="kr-text-dim-xs">
            The usual file changed upstream. Choose another size.
          </p>
          <template v-else-if="state.card">
            <p class="kr-text-dim-xs">
              {{ state.card.manifest.quantization }} ·
              {{ sizeLabel(state.card.manifest.sizeBytes) }} ·
              {{ fitLabel[fitOf(state.card.manifest.sizeBytes)] }}
            </p>
            <p class="kr-text-dim-xs">{{ statusLabel[state.card.status] }}</p>
          </template>
          <p
            v-if="pick.engine === 'update'"
            class="kr-note kr-note-warning p-2 text-xs"
          >
            Downloads now. Ferngrotto's Ollama and llama.cpp need an update
            before they can run Inkling 2.
          </p>
          <div class="mt-auto flex flex-wrap gap-2">
            <button
              v-if="state?.card?.status === 'available'"
              type="button"
              class="btn btn-sm btn-primary"
              :disabled="busy"
              @click="queue(state.card.manifest, state.card, pick.mature)"
            >
              Download
            </button>
            <NuxtLink
              v-else-if="state?.card?.resourceId"
              :to="`/resources?resourceId=${state.card.resourceId}`"
              class="btn btn-sm btn-outline"
            >
              Downloaded
            </NuxtLink>
            <NuxtLink
              v-else-if="state?.card?.requestId"
              to="/resources?tab=downloads"
              class="btn btn-sm btn-outline"
            >
              View queue
            </NuxtLink>
            <button
              v-else-if="state?.error"
              type="button"
              class="btn btn-sm btn-outline"
              @click="loadPick(pick)"
            >
              Try again
            </button>
            <button
              type="button"
              class="btn btn-sm btn-ghost"
              :disabled="busy || loading"
              @click="otherSizes(pick)"
            >
              Other sizes
            </button>
          </div>
        </article>
      </div>
    </div>

    <div
      v-else-if="engine !== 'manual'"
      class="flex min-h-0 flex-1 flex-col gap-2"
    >
      <div class="flex shrink-0 flex-wrap items-end gap-2">
        <label
          v-if="engine === 'gguf'"
          class="flex min-w-0 flex-1 flex-col gap-1"
        >
          <span class="kr-text-dim-xs">Hugging Face publisher/model</span>
          <input
            v-model.trim="repo"
            list="language-model-repos"
            class="kr-input-sm"
            placeholder="publisher/model-GGUF"
            :disabled="busy || loading"
            @input="changeRepo"
            @keydown.enter.prevent="discover"
          />
          <datalist id="language-model-repos">
            <option
              v-for="entry in LANGUAGE_MODEL_REPOSITORIES"
              :key="entry.repo"
              :value="entry.repo"
            />
          </datalist>
        </label>
        <label v-else class="flex min-w-0 flex-1 flex-col gap-1">
          <span class="kr-text-dim-xs">Reviewed library tag</span>
          <select
            v-model="reviewedTag"
            class="kr-select-sm"
            :disabled="busy || loading"
            @change="changeRepo"
          >
            <option
              v-for="entry in REVIEWED_OLLAMA_TAGS"
              :key="entry.tag"
              :value="entry.tag"
            >
              {{ entry.label }} ({{ entry.tag }})
            </option>
          </select>
        </label>
        <button
          type="button"
          class="btn btn-sm btn-primary"
          :disabled="busy || loading"
          @click="discover"
        >
          {{ loading ? 'Checking…' : 'Find models' }}
        </button>
      </div>
      <p class="kr-text-dim-xs">
        <template v-if="engine === 'gguf'">
          Enter a public, ungated Hugging Face GGUF repository (Apache-2.0, MIT
          or Llama 3 license). Only single files with a verified revision, size
          and digest are offered.
        </template>
        <template v-else>
          Browse the Ollama library for other tags; use Manual manifest for tags
          not yet reviewed here.
        </template>
        Engine compatibility is tested separately.
      </p>
      <div class="kr-scroll min-h-0 flex-1 space-y-2 pr-1">
        <p v-if="!cards.length && !loading" class="kr-panel-muted-sm">
          {{
            loaded
              ? 'No supported verified metadata returned.'
              : 'Choose a source to see its models.'
          }}
        </p>
        <article
          v-for="card in cards"
          :key="card.key"
          class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-base-300 bg-base-200 p-3"
        >
          <div class="min-w-0 flex-1">
            <p class="break-all font-semibold">
              {{
                card.manifest.kind === 'gguf'
                  ? card.manifest.filename
                  : card.manifest.tag
              }}
            </p>
            <p class="kr-text-dim-xs">
              {{ card.manifest.quantization }} ·
              {{ sizeLabel(card.manifest.sizeBytes) }} ·
              {{ card.manifest.licenseId }} ·
              {{ fitLabel[fitOf(card.manifest.sizeBytes)] }}
            </p>
            <p class="kr-text-dim-xs break-all" :title="card.manifest.digest">
              SHA-256 {{ card.manifest.digest.slice(0, 12) }}…
            </p>
            <p class="kr-text-dim-xs">{{ statusLabel[card.status] }}</p>
          </div>
          <button
            v-if="card.status === 'available'"
            type="button"
            class="btn btn-sm btn-primary"
            :disabled="busy || loading"
            @click="queue(card.manifest, card)"
          >
            Queue download
          </button>
          <NuxtLink
            v-else-if="card.resourceId"
            :to="`/resources?resourceId=${card.resourceId}`"
            class="btn btn-sm btn-outline"
          >
            View Resource
          </NuxtLink>
          <NuxtLink
            v-else-if="card.requestId"
            to="/resources?tab=downloads"
            class="btn btn-sm btn-outline"
          >
            View queue
          </NuxtLink>
        </article>
      </div>
    </div>

    <form
      v-else
      class="kr-scroll min-h-0 flex-1 space-y-3"
      @submit.prevent="ollamaManifest && confirmed && queue(ollamaManifest)"
    >
      <p class="kr-note kr-note-warning p-2">
        Manual fallback for reviewed official-library metadata. Do not guess a
        digest or use a latest tag.
      </p>
      <div
        class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-2"
      >
        <label class="flex flex-col gap-1">
          <span class="kr-text-dim-xs">Explicit library tag</span>
          <input
            v-model.trim="tag"
            class="kr-input-sm"
            placeholder="qwen3:4b"
            required
          />
        </label>
        <label class="flex flex-col gap-1">
          <span class="kr-text-dim-xs">Installed size (bytes)</span>
          <input
            v-model.number="sizeBytes"
            type="number"
            min="1"
            step="1"
            class="kr-input-sm"
            required
          />
        </label>
        <label class="flex flex-col gap-1">
          <span class="kr-text-dim-xs">License ID</span>
          <input
            v-model.trim="licenseId"
            class="kr-input-sm"
            placeholder="apache-2.0"
            required
          />
        </label>
        <label class="flex flex-col gap-1">
          <span class="kr-text-dim-xs">Quantization</span>
          <input
            v-model.trim="quantization"
            class="kr-input-sm"
            placeholder="Q4_K_M"
            required
          />
        </label>
      </div>
      <label class="flex flex-col gap-1">
        <span class="kr-text-dim-xs">Full registry manifest SHA-256</span>
        <input
          v-model.trim="digest"
          class="kr-input-sm font-mono"
          minlength="64"
          maxlength="64"
          required
        />
      </label>
      <label class="flex items-start gap-2">
        <input
          v-model="confirmed"
          type="checkbox"
          class="checkbox checkbox-sm"
        />
        <span class="text-sm"
          >I verified the tag, full digest, size, license and quantization
          against the official source.</span
        >
      </label>
      <button
        type="submit"
        class="btn btn-primary btn-sm"
        :disabled="busy || !ollamaManifest || !confirmed"
      >
        Queue verified manifest
      </button>
    </form>
  </section>
</template>
