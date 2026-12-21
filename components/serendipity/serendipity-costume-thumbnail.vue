<template>
  <div
    ref="frame"
    class="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-base-300 bg-base-200 sm:size-24"
    data-testid="costume-thumbnail"
    :data-state="picture?.state ?? 'waiting'"
  >
    <img
      v-if="picture?.state === 'ready' && picture.url"
      :src="picture.url"
      :alt="'Picture of ' + label"
      class="size-full object-contain"
    />
    <button
      v-else-if="picture?.state === 'large'"
      type="button"
      class="btn btn-ghost btn-xs h-full w-full flex-col gap-1 text-xs"
      :aria-label="'Draw a picture of ' + label"
      @click="catalog.requestThumbnail(target, true)"
    >
      <icon name="kind-icon:image" class="size-5" />
      Picture · {{ megabytes }} MB
    </button>
    <span
      v-else-if="picture?.state === 'queued' || picture?.state === 'loading'"
      class="loading loading-spinner loading-sm"
      role="status"
      :aria-label="'Drawing a picture of ' + label"
    />
    <button
      v-else-if="picture?.state === 'failed'"
      type="button"
      class="btn btn-ghost btn-xs h-full w-full flex-col gap-1 text-xs text-base-content/60"
      :aria-label="'Try the picture of ' + label + ' again'"
      @click="catalog.requestThumbnail(target, true)"
    >
      <icon name="kind-icon:image" class="size-5" />
      No picture
    </button>
    <icon
      v-else
      name="kind-icon:image"
      class="size-6 text-base-content/40"
      :aria-label="label"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  costumeThumbnailKey,
  useSerendipityCostumeStore,
  type CostumeThumbnailTarget,
} from '@/stores/serendipityCostumeStore'

const props = defineProps<{ target: CostumeThumbnailTarget; label: string }>()
const catalog = useSerendipityCostumeStore()
const frame = ref<HTMLDivElement | null>(null)
const picture = computed(
  () => catalog.thumbnails[costumeThumbnailKey(props.target)],
)
const megabytes = computed(() =>
  ((picture.value?.bytes ?? 0) / 1048576).toFixed(0),
)
let observer: IntersectionObserver | null = null

onMounted(() => {
  if (!frame.value || typeof IntersectionObserver === 'undefined') {
    catalog.requestThumbnail(props.target)
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      catalog.requestThumbnail(props.target)
      observer?.disconnect()
      observer = null
    },
    { rootMargin: '200px' },
  )
  observer.observe(frame.value)
})

onBeforeUnmount(() => observer?.disconnect())
</script>
