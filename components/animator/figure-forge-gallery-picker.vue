<template>
  <details class="rounded-lg border border-base-content/20 p-3">
    <summary class="cursor-pointer text-sm font-semibold">
      Use character or bot gallery
    </summary>
    <div class="mt-3 flex flex-col gap-3">
      <p class="text-sm">
        Pick up to four non-mature pictures of the same character. This replaces
        the current reference pictures.
      </p>
      <div class="flex flex-wrap gap-2">
        <select
          v-model="kind"
          aria-label="Gallery subject type"
          class="select select-sm"
          :disabled="disabled || importing"
          @change="clearSearch"
        >
          <option value="character">Character</option>
          <option value="bot">Bot</option>
        </select>
        <input
          v-model="term"
          type="search"
          class="input input-sm min-w-0 flex-1"
          aria-label="Character or bot name"
          placeholder="Find by name"
          maxlength="80"
          :disabled="disabled || importing"
          @keydown.enter.prevent="loadSubjects()"
        />
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="disabled || importing || loading"
          @click="loadSubjects()"
        >
          Find
        </button>
      </div>

      <div v-if="subjects.length" class="flex flex-wrap gap-2">
        <button
          v-for="subject in subjects"
          :key="subject.id"
          type="button"
          class="btn btn-outline btn-sm h-auto py-1"
          :aria-pressed="subjectId === subject.id"
          :disabled="disabled || importing || loading"
          @click="chooseSubject(subject)"
        >
          {{ subject.label }}
        </button>
        <button
          v-if="nextSubject !== null"
          type="button"
          class="btn btn-ghost btn-sm"
          :disabled="disabled || importing || loading"
          @click="loadSubjects(nextSubject)"
        >
          More names
        </button>
      </div>
      <p v-else-if="searched && !loading && !error" class="text-sm">
        No matching names.
      </p>

      <template v-if="subjectId">
        <h3 class="text-sm font-semibold">{{ subjectLabel }}’s gallery</h3>
        <div class="grid grid-cols-3 gap-2 sm:grid-cols-4">
          <button
            v-for="image in images"
            :key="image.id"
            type="button"
            class="flex min-w-0 flex-col overflow-hidden rounded-lg border-2 p-1 text-xs"
            :class="
              selected.includes(image.id)
                ? 'border-primary'
                : 'border-base-content/20'
            "
            :aria-label="image.label + ' as a reference'"
            :aria-pressed="selected.includes(image.id)"
            :disabled="
              disabled ||
              importing ||
              failed.includes(image.id) ||
              !previews[image.id] ||
              (!selected.includes(image.id) &&
                selected.length >= FORGE_GALLERY_REFERENCE_MAX)
            "
            @click="toggleImage(image.id)"
          >
            <img
              v-if="previews[image.id]"
              :src="previews[image.id]"
              class="aspect-square w-full rounded object-contain"
              alt=""
              @error="failPreview(image.id)"
            />
            <span
              v-else
              class="grid aspect-square w-full place-items-center rounded bg-base-200"
            >
              {{ failed.includes(image.id) ? 'Unavailable' : 'Loading' }}
            </span>
            <span class="truncate p-1">{{ image.label }}</span>
          </button>
        </div>
        <p v-if="!images.length && !loading && !error" class="text-sm">
          No available non-mature pictures in this gallery.
        </p>
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="nextImage !== null"
            type="button"
            class="btn btn-ghost btn-sm"
            :disabled="disabled || importing || loading"
            @click="loadImages(nextImage)"
          >
            More pictures
          </button>
          <button
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="disabled || importing || !selected.length"
            @click="useSelection"
          >
            {{
              importing
                ? 'Opening pictures…'
                : 'Use as references (' + selected.length + '/4)'
            }}
          </button>
        </div>
      </template>

      <p v-if="error" class="text-sm text-error" role="alert">{{ error }}</p>
      <p v-else-if="loading" role="status" class="text-sm">Loading gallery…</p>
    </div>
  </details>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { useFigureForgeGalleryStore } from '@/stores/figureForgeGalleryStore'
import { useUserStore } from '@/stores/userStore'
import type { FixedArtReferenceCard } from '@/utils/artRandomOptions'
import {
  FORGE_GALLERY_REFERENCE_MAX,
  type ForgeGalleryImage,
  type ForgeGalleryKind,
} from '@/utils/figureForgeGallery'

const props = defineProps<{ disabled: boolean }>()
const emit = defineEmits<{ references: [files: File[]] }>()
const gallery = useFigureForgeGalleryStore()
const user = useUserStore()
const kind = ref<ForgeGalleryKind>('character')
const term = ref('')
const subjects = ref<FixedArtReferenceCard[]>([])
const nextSubject = ref<number | null>(null)
const subjectId = ref<number | null>(null)
const subjectLabel = ref('')
const images = ref<ForgeGalleryImage[]>([])
const previews = ref<Record<number, string>>({})
const failed = ref<number[]>([])
const nextImage = ref<number | null>(null)
const selected = ref<number[]>([])
const loading = ref(false)
const importing = ref(false)
const searched = ref(false)
const error = ref('')
let lockedTerm = ''
let epoch = 0
let controller = new AbortController()

function clearGallery() {
  epoch++
  controller.abort()
  controller = new AbortController()
  for (const url of Object.values(previews.value)) URL.revokeObjectURL(url)
  previews.value = {}
  images.value = []
  failed.value = []
  selected.value = []
  subjectId.value = null
  subjectLabel.value = ''
  nextImage.value = null
  loading.value = false
  importing.value = false
  error.value = ''
}

function clearSearch() {
  clearGallery()
  subjects.value = []
  nextSubject.value = null
  searched.value = false
}

async function loadSubjects(after = 0) {
  if (props.disabled || importing.value || loading.value) return
  if (!after) {
    clearSearch()
    lockedTerm = term.value
  }
  const request = epoch
  loading.value = true
  error.value = ''
  try {
    const result = await gallery.search(kind.value, lockedTerm, after)
    if (request !== epoch) return
    subjects.value = after ? [...subjects.value, ...result.items] : result.items
    nextSubject.value = result.nextAfter
    searched.value = true
  } catch {
    if (request === epoch) error.value = 'Could not find names.'
  } finally {
    if (request === epoch) loading.value = false
  }
}

async function chooseSubject(subject: FixedArtReferenceCard) {
  if (
    subject.type !== kind.value ||
    props.disabled ||
    importing.value ||
    loading.value
  )
    return
  if (subject.id === subjectId.value) return
  clearGallery()
  subjectId.value = subject.id
  subjectLabel.value = subject.label
  await loadImages()
}

async function loadImages(before?: number) {
  const id = subjectId.value
  if (!id || props.disabled || importing.value || loading.value) return
  const request = epoch
  const type = kind.value
  const signal = controller.signal
  loading.value = true
  error.value = ''
  try {
    const result = await gallery.list(type, id, before)
    if (request !== epoch) return
    images.value = before ? [...images.value, ...result.images] : result.images
    nextImage.value = result.nextBefore
    void loadPreviews(type, id, result.images, signal)
  } catch {
    if (request === epoch) error.value = 'This gallery is unavailable.'
  } finally {
    if (request === epoch) loading.value = false
  }
}

async function loadPreviews(
  type: ForgeGalleryKind,
  id: number,
  batch: ForgeGalleryImage[],
  signal: AbortSignal,
) {
  const pending = [...batch]
  const worker = async () => {
    while (!signal.aborted) {
      const image = pending.shift()
      if (!image) return
      try {
        const file = await gallery.picture(type, id, image.id, signal, true)
        if (!signal.aborted)
          previews.value[image.id] = URL.createObjectURL(file)
      } catch {
        if (!signal.aborted) failPreview(image.id)
      }
    }
  }
  await Promise.all([worker(), worker(), worker()])
}

function failPreview(id: number) {
  if (failed.value.includes(id)) return
  failed.value = [...failed.value, id]
  const url = previews.value[id]
  if (url) URL.revokeObjectURL(url)
  delete previews.value[id]
  selected.value = selected.value.filter((picked) => picked !== id)
}

function toggleImage(id: number) {
  if (
    props.disabled ||
    importing.value ||
    !previews.value[id] ||
    failed.value.includes(id)
  )
    return
  if (selected.value.includes(id))
    selected.value = selected.value.filter((picked) => picked !== id)
  else if (selected.value.length < FORGE_GALLERY_REFERENCE_MAX)
    selected.value = [...selected.value, id]
}

async function useSelection() {
  const id = subjectId.value
  const picks = [...selected.value]
  if (!id || props.disabled || importing.value || !picks.length) return
  const type = kind.value
  const signal = controller.signal
  importing.value = true
  error.value = ''
  try {
    const files = await Promise.all(
      picks.map((imageId) => gallery.picture(type, id, imageId, signal)),
    )
    if (!signal.aborted && !props.disabled) emit('references', files)
  } catch {
    if (!signal.aborted)
      error.value = 'A selected image is no longer available. Pick another.'
  } finally {
    if (!signal.aborted) importing.value = false
  }
}

watch([() => user.userId, () => user.isAdmin], clearSearch, { flush: 'sync' })
onBeforeUnmount(clearSearch)
</script>
