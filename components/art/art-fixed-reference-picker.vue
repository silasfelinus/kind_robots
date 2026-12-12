<template>
  <section class="kr-panel-flat mt-3 p-2">
    <button
      type="button"
      class="btn btn-outline btn-sm w-full"
      :aria-expanded="open"
      :disabled="disabled"
      @click="toggle"
    >
      <Icon name="kind-icon:plus" class="size-4" />
      {{ open ? 'Close resource picker' : 'Add Resource · fixed reference' }}
    </button>
    <div v-if="open" class="mt-2 space-y-2">
      <p class="text-xs opacity-70">
        Keep an existing resource constant in every image. Private references
        keep the resulting image private. Mature references follow your account
        setting.
      </p>
      <label class="flex items-center gap-2 text-xs">
        <input
          v-model="includeVisible"
          type="checkbox"
          class="checkbox checkbox-xs"
          :disabled="disabled"
        />
        Include authorized private resources{{
          userStore.showMature ? ' and mature resources' : ''
        }}
      </label>
      <form class="flex flex-wrap gap-1" @submit.prevent="load()">
        <select
          v-model="type"
          aria-label="Resource type"
          class="select select-bordered select-sm"
          :disabled="loading || disabled"
          @change="load()"
        >
          <option
            v-for="option in ART_RANDOM_OBJECT_OPTIONS"
            :key="option.type"
            :value="option.type"
          >
            {{ option.label }}
          </option>
        </select>
        <input
          v-model="term"
          type="search"
          maxlength="80"
          aria-label="Search resources"
          placeholder="Find a resource…"
          class="input input-bordered input-sm min-w-0 flex-1"
          :disabled="loading || disabled"
        />
        <button
          type="submit"
          class="btn btn-sm btn-primary"
          :disabled="loading || disabled"
        >
          Search
        </button>
      </form>
      <p v-if="error" class="text-xs text-error" role="alert">{{ error }}</p>
      <p v-else-if="loading" class="text-xs" role="status">
        Loading resources…
      </p>
      <p v-else-if="!items.length" class="text-xs opacity-70">
        No matching resources.
      </p>
      <div class="kr-scroll @container max-h-64 overflow-y-auto">
        <div class="grid grid-cols-2 gap-1 @sm:grid-cols-3">
          <button
            v-for="item in items"
            :key="item.id"
            type="button"
            class="overflow-hidden rounded-xl border border-base-300 bg-base-200 text-left hover:border-primary disabled:opacity-50"
            :disabled="disabled || selected(item)"
            @click="emit('select', fixedArtObjectKey(item.type, item.id))"
          >
            <div class="flex h-20 items-center justify-center bg-neutral">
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
            <div class="p-1.5">
              <p class="truncate text-xs font-bold">{{ item.label }}</p>
              <p
                v-if="!item.isPublic || item.isMature"
                class="text-[10px] opacity-70"
              >
                {{ item.isMature ? 'Mature' : '' }}
                {{ !item.isPublic ? 'Private' : '' }}
              </p>
              <p class="line-clamp-2 text-[10px] opacity-70">
                {{ item.clause }}
              </p>
              <p class="text-[10px] font-semibold text-primary">
                {{ selected(item) ? 'Added' : '+ Keep fixed' }}
              </p>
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
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { useArtFixedReferenceStore } from '@/stores/artFixedReferenceStore'
import {
  ART_RANDOM_OBJECT_OPTIONS,
  fixedArtObjectKey,
  type ArtRandomObjectType,
  type FixedArtReferenceCard,
} from '@/utils/artRandomOptions'

const props = defineProps<{ prompt: string; disabled: boolean }>()
const emit = defineEmits<{ select: [key: string] }>()
const catalog = useArtFixedReferenceStore()
const userStore = useUserStore()
const includeVisible = ref(false)
const open = ref(false)
const type = ref<ArtRandomObjectType>('character')
const term = ref('')
const items = ref<FixedArtReferenceCard[]>([])
const nextAfter = ref<number | null>(null)
const loading = ref(false)
const error = ref('')
const failedImages = ref(new Set<number>())
let loadedTerm = ''
let epoch = 0

function selected(item: FixedArtReferenceCard) {
  return props.prompt.includes(`{${fixedArtObjectKey(item.type, item.id)}}`)
}

async function load(after = 0) {
  const request = ++epoch
  loading.value = true
  error.value = ''
  if (!after) {
    items.value = []
    nextAfter.value = null
    failedImages.value = new Set()
    loadedTerm = term.value.trim()
  }
  try {
    const page = await catalog.search(
      type.value,
      loadedTerm,
      after,
      includeVisible.value ? 'visible' : 'public',
      includeVisible.value && userStore.showMature,
    )
    if (request !== epoch) return
    items.value = after ? [...items.value, ...page.items] : page.items
    nextAfter.value = page.nextAfter
  } catch (reason) {
    if (request === epoch) {
      error.value = reason instanceof Error ? reason.message : 'Search failed.'
    }
  } finally {
    if (request === epoch) loading.value = false
  }
}

function clearPage() {
  epoch++
  items.value = []
  nextAfter.value = null
  failedImages.value = new Set()
  loading.value = false
  error.value = ''
}

watch(
  [
    () => userStore.authenticatedUserId,
    () => userStore.isAdmin,
    () => userStore.showMature,
  ],
  () => {
    clearPage()
    open.value = false
    includeVisible.value = false
  },
  { flush: 'sync' },
)
watch(
  includeVisible,
  () => {
    clearPage()
    if (open.value) void load()
  },
  { flush: 'sync' },
)

function toggle() {
  open.value = !open.value
  if (open.value) {
    void load()
  } else {
    clearPage()
  }
}
</script>
