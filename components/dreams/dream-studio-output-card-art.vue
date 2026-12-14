<template>
  <div class="relative isolate size-full overflow-hidden bg-neutral">
    <img
      v-if="!failed"
      :key="src"
      :src="src"
      alt=""
      loading="lazy"
      class="absolute inset-0 size-full object-cover"
      @error="failed = true"
    />
    <img
      v-else-if="fallback && !fallbackFailed"
      :src="fallback"
      alt=""
      loading="lazy"
      class="absolute inset-0 size-full object-cover opacity-50"
      @error="fallbackFailed = true"
    />
    <div
      class="absolute inset-0 bg-linear-to-t from-neutral/90 via-neutral/25 to-transparent"
    />
    <div
      v-if="failed && (!fallback || fallbackFailed)"
      class="absolute inset-0 flex items-center text-neutral-content/40"
      :class="compact ? 'justify-end pr-3' : 'justify-center'"
    >
      <Icon
        :name="icons[kind]"
        :class="compact ? 'size-6' : 'size-10'"
        aria-hidden="true"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { DailyDreamOutputKind } from '@/utils/dailyDreamRequest'
import { dreamStudioCardArtUrl } from '@/utils/dreamStudioCardArt'

const props = defineProps<{
  kind: DailyDreamOutputKind
  fallback?: string
  /** Small tile: keep the fallback icon out of a left-aligned label. */
  compact?: boolean
}>()
const src = computed(() => dreamStudioCardArtUrl(props.kind))
const failed = ref(false)
const fallbackFailed = ref(false)
const icons: Record<DailyDreamOutputKind, string> = {
  'Dream Vibe': 'kind-icon:sparkles',
  Location: 'kind-icon:map',
  Character: 'kind-icon:cards',
  Reward: 'kind-icon:gift',
  Scenario: 'kind-icon:image',
}
watch(src, () => {
  failed.value = false
})
watch(
  () => props.fallback,
  () => {
    fallbackFailed.value = false
  },
)
</script>
