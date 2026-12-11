<template>
  <section class="mt-2 space-y-2 rounded-xl border border-base-300 p-2">
    <div class="flex flex-wrap items-center justify-between gap-1">
      <h3 class="text-sm font-bold">{{ label }}</h3>
      <span class="text-xs opacity-70"
        >{{ modelValue.length }}/{{ DAILY_DREAM_MAX_REFERENCES }}</span
      >
    </div>
    <div v-if="modelValue.length" class="flex flex-wrap gap-1">
      <button
        v-for="(reference, index) in modelValue"
        :key="referenceKey(reference)"
        type="button"
        class="btn btn-xs btn-outline max-w-full"
        :disabled="disabled"
        :aria-label="'Remove ' + referenceLabel(reference)"
        @click="remove(index)"
      >
        <span class="truncate">{{ referenceLabel(reference) }}</span> ×
      </button>
    </div>
    <button
      type="button"
      class="btn btn-outline btn-sm w-full"
      :disabled="disabled"
      :aria-expanded="open"
      @click="toggle"
    >
      {{ open ? 'Close resources' : '+ Add Resource' }}
    </button>
    <div v-if="open" class="space-y-2">
      <p class="text-xs opacity-70">
        Fixed resources stay constant. Random resources are chosen during
        generation, not draft save.
      </p>
      <select
        v-model="kind"
        aria-label="Reference resource type"
        class="select select-bordered select-sm w-full"
        :disabled="disabled || loading"
        @change="load()"
      >
        <option
          v-for="value in DAILY_DREAM_REFERENCE_KINDS"
          :key="value"
          :value="value"
        >
          {{ kindLabel(value) }}
        </option>
      </select>
      <button
        type="button"
        class="btn btn-secondary btn-sm w-full"
        :disabled="!canAdd || has({ mode: 'random', kind })"
        @click="add({ mode: 'random', kind })"
      >
        <Icon name="kind-icon:dice" class="size-4" /> Random
        {{ kindLabel(kind) }}
      </button>
      <form class="flex gap-1" @submit.prevent="load()">
        <input
          v-model="search"
          type="search"
          maxlength="80"
          aria-label="Search resources"
          placeholder="Find a resource…"
          class="input input-bordered input-sm min-w-0 flex-1"
          :disabled="loading || disabled"
        />
        <button
          type="submit"
          class="btn btn-primary btn-sm"
          :disabled="loading || disabled"
        >
          Search
        </button>
      </form>
      <p v-if="error" role="alert" class="text-xs text-error">{{ error }}</p>
      <p v-else-if="loading" role="status" class="text-xs">
        Loading resources…
      </p>
      <p v-else-if="!items.length" class="text-xs opacity-70">
        No eligible resources found.
      </p>
      <div class="kr-scroll max-h-64 overflow-y-auto">
        <div class="grid grid-cols-2 gap-2">
          <button
            v-for="item in items"
            :key="item.id"
            type="button"
            class="overflow-hidden rounded-lg border border-base-300 bg-base-100 text-left hover:border-primary disabled:opacity-50"
            :disabled="
              !canAdd || has({ mode: 'fixed', kind: item.kind, id: item.id })
            "
            @click="addFixed(item)"
          >
            <div class="flex h-20 items-center justify-center bg-base-300">
              <img
                v-if="item.imageUrl && !failedImages.has(item.id)"
                :src="item.imageUrl"
                alt=""
                loading="lazy"
                class="size-full object-cover"
                @error="failedImages.add(item.id)"
              />
              <Icon v-else name="kind-icon:image" class="size-6 opacity-60" />
            </div>
            <div class="p-2">
              <p class="truncate text-xs font-bold">{{ item.label }}</p>
              <p class="line-clamp-2 text-xs opacity-70">{{ item.clause }}</p>
            </div>
          </button>
        </div>
      </div>
      <button
        v-if="nextAfter !== null"
        type="button"
        class="btn btn-ghost btn-xs w-full"
        :disabled="loading || disabled"
        @click="load(nextAfter)"
      >
        Load more
      </button>
      <p v-if="!canAdd && !disabled" class="text-xs opacity-70">
        Reference limit reached. Remove a reference to add another.
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { useUserStore } from '@/stores/userStore'
import {
  DAILY_DREAM_MAX_REFERENCES,
  DAILY_DREAM_REFERENCE_KINDS,
  type DailyDreamReference,
  type DailyDreamReferenceCard,
  type DailyDreamReferenceKind,
  type DailyDreamReferencePage,
} from '@/utils/dailyDreamRequest'

const props = defineProps<{
  modelValue: DailyDreamReference[]
  label: string
  isPublic: boolean
  isMature: boolean
  remaining: number
  disabled: boolean
}>()
const emit = defineEmits<{
  'update:modelValue': [value: DailyDreamReference[]]
}>()
const userStore = useUserStore()
const open = ref(false)
const kind = ref<DailyDreamReferenceKind>('character')
const search = ref('')
const items = ref<DailyDreamReferenceCard[]>([])
const labels = ref<Record<string, string>>({})
const failedImages = ref(new Set<number>())
const loading = ref(false)
const error = ref('')
const nextAfter = ref<number | null>(null)
const canAdd = computed(
  () =>
    !props.disabled &&
    props.remaining > 0 &&
    props.modelValue.length < DAILY_DREAM_MAX_REFERENCES,
)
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
function addFixed(item: DailyDreamReferenceCard) {
  const reference = { mode: 'fixed', kind: item.kind, id: item.id } as const
  labels.value[referenceKey(reference)] = item.label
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
  epoch++
  items.value = []
  nextAfter.value = null
  failedImages.value = new Set()
  loading.value = false
  error.value = ''
}
watch(
  () => [
    userStore.userId,
    userStore.showMature,
    props.isPublic,
    props.isMature,
  ],
  () => {
    resetResults()
    labels.value = {}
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
    const query = new URLSearchParams({
      kind: kind.value,
      search: loadedSearch,
      after: String(after),
      isPublic: String(props.isPublic),
      isMature: String(props.isMature),
    })
    const result = await performFetch<DailyDreamReferencePage>(
      `/api/daily-dream-studio/references?${query}`,
      { cache: 'no-store' },
    )
    if (epoch !== requestEpoch) return
    if (!result.success || !result.data)
      throw new Error(result.message || 'Could not load resources.')
    items.value = after
      ? [...items.value, ...result.data.items]
      : result.data.items
    for (const item of result.data.items) {
      labels.value[
        referenceKey({ mode: 'fixed', kind: item.kind, id: item.id })
      ] = item.label
    }
    nextAfter.value = result.data.nextAfter
  } catch (reason) {
    if (epoch === requestEpoch)
      error.value = reason instanceof Error ? reason.message : 'Search failed.'
  } finally {
    if (epoch === requestEpoch) loading.value = false
  }
}
function toggle() {
  open.value = !open.value
  if (open.value) void load()
  else resetResults()
}
</script>
