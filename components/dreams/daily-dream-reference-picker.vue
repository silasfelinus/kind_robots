<template>
  <div class="flex flex-wrap items-center gap-1.5">
    <span
      v-if="label"
      class="text-xs font-bold uppercase tracking-widest opacity-60"
      >{{ label }}</span
    >
    <button
      v-for="(reference, index) in modelValue"
      :key="referenceKey(reference)"
      type="button"
      class="group flex max-w-48 items-center gap-1.5 rounded-full border border-base-300 bg-base-100 py-0.5 pl-0.5 pr-2 text-xs font-semibold hover:border-error"
      :disabled="disabled"
      :aria-label="'Remove ' + referenceLabel(reference)"
      @click="remove(index)"
    >
      <span
        class="grid size-6 shrink-0 place-items-center overflow-hidden rounded-full bg-base-300"
      >
        <img
          v-if="thumbs[referenceKey(reference)]"
          :src="thumbs[referenceKey(reference)]"
          alt=""
          class="size-full object-cover"
        />
        <Icon
          v-else
          :name="
            reference.mode === 'random' ? 'kind-icon:dice' : 'kind-icon:image'
          "
          class="size-3.5"
        />
      </span>
      <span class="truncate">{{ referenceLabel(reference) }}</span>
      <span class="opacity-50 group-hover:text-error" aria-hidden="true"
        >×</span
      >
    </button>
    <button
      type="button"
      class="flex items-center gap-1 rounded-full border border-dashed border-primary/60 px-2.5 py-1 text-xs font-bold text-primary hover:bg-primary/10 disabled:opacity-40"
      :disabled="!canAdd"
      @click="openBrowser"
    >
      <Icon name="kind-icon:plus" class="size-3.5" />
      {{ props.outputKind ? kindLabel(defaultKind) : 'Resource' }}
    </button>

    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-2 sm:p-6"
      role="dialog"
      aria-modal="true"
      :aria-label="'Add a resource to ' + (label || 'this dream')"
      @click.self="close"
      @keydown.esc="close"
    >
      <section
        class="flex h-full max-h-[52rem] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-base-100 shadow-2xl"
      >
        <header
          class="flex shrink-0 flex-wrap items-center gap-2 border-b border-base-300 p-3"
        >
          <nav class="flex flex-1 flex-wrap gap-1" aria-label="Resource type">
            <button
              v-for="value in DAILY_DREAM_REFERENCE_KINDS"
              :key="value"
              type="button"
              class="rounded-full px-3 py-1 text-sm font-semibold"
              :class="
                kind === value
                  ? 'bg-primary text-primary-content'
                  : 'hover:bg-base-200'
              "
              :aria-pressed="kind === value"
              @click="setKind(value)"
            >
              {{ kindLabel(value) }}
            </button>
          </nav>
          <form class="flex min-w-48 flex-1 gap-1" @submit.prevent="load()">
            <input
              v-model="search"
              type="search"
              maxlength="80"
              aria-label="Search resources"
              placeholder="Search…"
              class="input input-bordered input-sm min-w-0 flex-1"
              :disabled="loading"
            />
          </form>
          <button
            type="button"
            class="btn btn-ghost btn-sm btn-circle"
            aria-label="Close"
            @click="close"
          >
            <Icon name="kind-icon:x" class="size-4" />
          </button>
        </header>
        <div class="kr-scroll min-h-0 flex-1 p-3">
          <button
            type="button"
            class="mb-3 flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-secondary/60 p-3 text-left hover:bg-secondary/10 disabled:opacity-40"
            :disabled="!canAdd || has({ mode: 'random', kind })"
            @click="add({ mode: 'random', kind })"
          >
            <Icon name="kind-icon:dice" class="size-8 text-secondary" />
            <span class="font-serif text-lg font-bold"
              >Surprise me: a random {{ kindLabel(kind) }}</span
            >
          </button>
          <p v-if="error" role="alert" class="mb-2 text-sm text-error">
            {{ error }}
          </p>
          <kr-gallery
            :items="galleryItems"
            :modes="[]"
            mode="cards"
            density="sm"
            :loading="loading"
            :reload-key="artReloadKey"
            empty-label="matching resources"
            @open="pick"
          />
          <button
            v-if="items.length"
            type="button"
            class="btn btn-ghost btn-sm mt-3 w-full"
            :disabled="loading"
            @click="retryArtwork"
          >
            Retry artwork
          </button>
          <button
            v-if="nextAfter !== null"
            type="button"
            class="btn btn-ghost btn-sm mt-3 w-full"
            :disabled="loading"
            @click="load(nextAfter)"
          >
            More
          </button>
        </div>
        <footer
          class="flex shrink-0 items-center justify-between gap-2 border-t border-base-300 p-3 text-sm"
        >
          <span class="opacity-70"
            >{{ modelValue.length }}/{{
              DAILY_DREAM_MAX_REFERENCES
            }}
            added</span
          >
          <button type="button" class="btn btn-primary btn-sm" @click="close">
            Done
          </button>
        </footer>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { isDreamReferenceFile } from '@/utils/dailyDreamReferenceArt'
import { useUserStore } from '@/stores/userStore'
import { useDailyDreamRequestStore } from '@/stores/dailyDreamRequestStore'
import type { GalleryItem } from '@/components/gallery/kr-gallery.vue'
import {
  DAILY_DREAM_MAX_REFERENCES,
  DAILY_DREAM_REFERENCE_KINDS,
  dailyDreamDefaultReferenceKind,
  type DailyDreamOutputKind,
  type DailyDreamReference,
  type DailyDreamReferenceCard,
  type DailyDreamReferenceKind,
} from '@/utils/dailyDreamRequest'

const props = defineProps<{
  modelValue: DailyDreamReference[]
  label: string
  outputKind?: DailyDreamOutputKind
  isPublic: boolean
  isMature: boolean
  remaining: number
  disabled: boolean
}>()
const emit = defineEmits<{
  'update:modelValue': [value: DailyDreamReference[]]
}>()
const userStore = useUserStore()
const requests = useDailyDreamRequestStore()
const open = ref(false)
const defaultKind = computed(() =>
  dailyDreamDefaultReferenceKind(props.outputKind),
)
const kind = ref<DailyDreamReferenceKind>(defaultKind.value)
const search = ref('')
const items = ref<DailyDreamReferenceCard[]>([])
const labels = ref<Record<string, string>>({})
const thumbs = ref<Record<string, string>>({})
const loading = ref(false)
const error = ref('')
const nextAfter = ref<number | null>(null)
const artwork = ref<Record<string, string | null>>({})
const artReloadKey = ref(0)
let artController: AbortController | null = null
const canAdd = computed(
  () =>
    !props.disabled &&
    props.remaining > 0 &&
    props.modelValue.length < DAILY_DREAM_MAX_REFERENCES,
)
const galleryItems = computed<GalleryItem[]>(() =>
  items.value.map((item) => ({
    id: item.id,
    title: item.label,
    description: item.clause,
    source: imageSource(item) ? { imagePath: imageSource(item) } : undefined,
    placeholderIcon: 'kind-icon:image',
    placeholderLabel:
      item.imageUrl && !imageSource(item)
        ? artwork.value[item.imageUrl] === null
          ? "Couldn't load"
          : 'Loading art'
        : undefined,
    badges: has({ mode: 'fixed', kind: item.kind, id: item.id })
      ? [{ label: '✓ Added', class: 'badge-primary' }]
      : [],
  })),
)
function imageSource(item: DailyDreamReferenceCard): string {
  const url = item.imageUrl || ''
  return isDreamReferenceFile(url) ? artwork.value[url] || '' : url
}

async function hydrateArtwork() {
  artController?.abort()
  const controller = new AbortController()
  artController = controller
  const urls = items.value
    .map((item) => item.imageUrl || '')
    .filter((url) => isDreamReferenceFile(url) && !artwork.value[url])
  await requests.referenceArtwork(urls, controller.signal, (url, blob) => {
    if (controller.signal.aborted) return
    artwork.value[url] = blob ? URL.createObjectURL(blob) : null
    for (const item of items.value) {
      if (item.imageUrl !== url) continue
      const key = referenceKey({ mode: 'fixed', kind: item.kind, id: item.id })
      const src = artwork.value[url]
      if (src) thumbs.value[key] = src
    }
  })
}

async function retryArtwork() {
  if (loading.value) return
  const current = epoch
  artReloadKey.value++
  loading.value = true
  try {
    await hydrateArtwork()
  } finally {
    if (current === epoch) loading.value = false
  }
}

function releaseArtwork() {
  artController?.abort()
  artController = null
  for (const url of Object.values(artwork.value)) {
    if (url) URL.revokeObjectURL(url)
  }
  artwork.value = {}
  thumbs.value = Object.fromEntries(
    Object.entries(thumbs.value).filter(([, url]) => !url.startsWith('blob:')),
  )
}

let loadedSearch = ''
let epoch = 0

function kindLabel(value: DailyDreamReferenceKind): string {
  return value === 'vibe'
    ? 'Dream Vibe'
    : value[0]!.toUpperCase() + value.slice(1)
}
function referenceKey(reference: DailyDreamReference): string {
  return reference.mode === 'fixed'
    ? `fixed:${reference.kind}:${reference.id}`
    : `random:${reference.kind}`
}
function referenceLabel(reference: DailyDreamReference): string {
  if (reference.mode === 'random') return 'Random ' + kindLabel(reference.kind)
  return (
    labels.value[referenceKey(reference)] ||
    kindLabel(reference.kind) + ' #' + reference.id
  )
}
function has(reference: DailyDreamReference): boolean {
  return props.modelValue.some(
    (item) => referenceKey(item) === referenceKey(reference),
  )
}
function add(reference: DailyDreamReference) {
  if (canAdd.value && !has(reference))
    emit('update:modelValue', [...props.modelValue, reference])
}
function pick(entry: GalleryItem) {
  const item = items.value.find((row) => row.id === entry.id)
  if (!item) return
  const reference = { mode: 'fixed', kind: item.kind, id: item.id } as const
  const index = props.modelValue.findIndex(
    (row) => referenceKey(row) === referenceKey(reference),
  )
  if (index >= 0) return remove(index)
  labels.value[referenceKey(reference)] = item.label
  const src = imageSource(item)
  if (src) thumbs.value[referenceKey(reference)] = src
  add(reference)
}
function remove(index: number) {
  if (!props.disabled)
    emit(
      'update:modelValue',
      props.modelValue.filter((_, i) => i !== index),
    )
}
function resetResults() {
  releaseArtwork()
  epoch++
  items.value = []
  nextAfter.value = null
  loading.value = false
  error.value = ''
}
watch(
  () => [
    userStore.authenticatedUserId,
    userStore.token,
    userStore.showMature,
    props.isPublic,
    props.isMature,
  ],
  () => {
    resetResults()
    labels.value = {}
    thumbs.value = {}
    search.value = ''
    open.value = false
  },
  { flush: 'sync' },
)
async function load(after = 0) {
  if (!open.value || props.disabled) return
  if (!after) {
    resetResults()
    loadedSearch = search.value.trim()
  }
  const requestEpoch = ++epoch
  loading.value = true
  error.value = ''
  try {
    const page = await requests.references({
      kind: kind.value,
      search: loadedSearch,
      after,
      isPublic: props.isPublic,
      isMature: props.isMature,
    })
    if (epoch !== requestEpoch) return
    items.value = after ? [...items.value, ...page.items] : page.items
    for (const item of page.items) {
      const key = referenceKey({ mode: 'fixed', kind: item.kind, id: item.id })
      labels.value[key] = item.label
      const src = imageSource(item)
      if (src) thumbs.value[key] = src
    }
    nextAfter.value = page.nextAfter
    await hydrateArtwork()
  } catch (reason) {
    if (epoch === requestEpoch)
      error.value = reason instanceof Error ? reason.message : 'Search failed.'
  } finally {
    if (epoch === requestEpoch) loading.value = false
  }
}
function setKind(value: DailyDreamReferenceKind) {
  kind.value = value
  void load()
}
function openBrowser() {
  if (!canAdd.value) return
  kind.value = defaultKind.value
  search.value = ''
  open.value = true
  void load()
}
function close() {
  open.value = false
  resetResults()
}
onBeforeUnmount(resetResults)
</script>
