<template>
  <fieldset class="min-w-0 space-y-2" :disabled="disabled">
    <legend class="text-sm font-bold">Cover illustration</legend>
    <div class="flex items-center gap-3">
      <img
        v-if="selectedUrl"
        :src="selectedUrl"
        alt=""
        class="aspect-3/4 w-16 shrink-0 rounded-lg object-cover"
      />
      <span class="min-w-0 flex-1 text-xs">
        {{ modelValue ? label(modelValue) : 'Use output-type artwork' }}
      </span>
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        :aria-expanded="open"
        @click="open = !open"
      >
        {{ open ? 'Hide' : 'Choose cover' }}
      </button>
    </div>
    <div v-if="open" class="space-y-1">
      <div class="flex flex-wrap gap-1">
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="page === 0"
          @click="page--"
        >
          Previous
        </button>
        <span class="self-center text-xs"
          >{{ page + 1 }} / {{ pageCount }}</span
        >
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="page + 1 >= pageCount"
          @click="page++"
        >
          Next
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          @click="choose(null)"
        >
          Default
        </button>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="cover in visibleCovers"
          :key="cover.key"
          type="button"
          class="relative aspect-3/4 overflow-hidden rounded-xl bg-neutral text-neutral-content"
          :class="modelValue === cover.key ? 'ring-2 ring-primary' : ''"
          :aria-label="label(cover.key)"
          :aria-pressed="modelValue === cover.key"
          @click="choose(cover.key)"
        >
          <img
            :src="dreamStudioPresetCoverUrl(cover.key) ?? undefined"
            alt=""
            class="absolute inset-0 size-full object-cover"
            loading="lazy"
          />
          <span class="absolute inset-x-0 bottom-0 bg-black/70 p-1 text-xs">
            {{ label(cover.key) }}
          </span>
        </button>
      </div>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  DREAM_STUDIO_PRESET_COVERS,
  dreamStudioPresetCoverUrl,
} from '@/utils/dreamStudioCardArt'

const props = defineProps<{ modelValue: string | null; disabled?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [value: string | null] }>()
const open = ref(false)
const page = ref(0)
const pageSize = 3
const pageCount = Math.ceil(DREAM_STUDIO_PRESET_COVERS.length / pageSize)
const visibleCovers = computed(() =>
  DREAM_STUDIO_PRESET_COVERS.slice(
    page.value * pageSize,
    (page.value + 1) * pageSize,
  ),
)
const selectedUrl = computed(() => dreamStudioPresetCoverUrl(props.modelValue))
function label(key: string) {
  return key
    .split('-')
    .map((word) => word[0]!.toUpperCase() + word.slice(1))
    .join(' ')
}
function choose(key: string | null) {
  if (props.disabled) return
  emit('update:modelValue', key)
  open.value = false
}
</script>
