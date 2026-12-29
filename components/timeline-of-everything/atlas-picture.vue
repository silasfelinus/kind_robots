<template>
  <img
    v-if="!missing"
    :src="src"
    :alt="alt"
    class="h-full w-full"
    :class="whole ? 'object-contain' : 'object-cover'"
    decoding="async"
    loading="lazy"
    referrerpolicy="no-referrer"
    @error="missing = true"
  />
  <span
    v-else
    class="grid h-full w-full place-items-center p-3 text-center text-xs"
    :role="alt ? 'img' : undefined"
    :aria-label="alt || undefined"
    :aria-hidden="alt ? undefined : true"
  >
    {{ alt ? 'Picture on its way' : '' }}
  </span>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ src: string; alt: string; whole?: boolean }>()
const missing = ref(false)
</script>
