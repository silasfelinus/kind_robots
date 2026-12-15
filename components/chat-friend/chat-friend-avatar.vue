<template>
  <span
    class="relative grid shrink-0 place-items-center overflow-hidden rounded-2xl border border-base-content/10 bg-base-300"
    :class="sizeClass"
  >
    <img
      v-if="src && !broken"
      :src="src"
      :alt="name"
      class="size-full object-cover"
      loading="lazy"
      @error="broken = true"
    />
    <span v-else class="text-lg font-black text-base-content/60">
      {{ initial }}
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  src: string | null
  name: string
  size?: 'sm' | 'md' | 'lg'
}>()

const broken = ref(false)
watch(
  () => props.src,
  () => {
    broken.value = false
  },
)

const initial = computed(() => props.name.trim().charAt(0).toUpperCase() || '?')
const sizeClass = computed(() =>
  props.size === 'lg'
    ? 'size-full aspect-square'
    : props.size === 'sm'
      ? 'size-10'
      : 'size-14',
)
</script>
