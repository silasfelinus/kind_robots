<template>
  <img
    v-if="source && !failed"
    :src="source"
    :alt="label"
    class="size-full object-cover"
    draggable="false"
    @error="failed = true"
  />
  <span
    v-else
    class="grid size-full place-items-center bg-base-300 text-center text-[0.62em] font-semibold uppercase tracking-widest text-base-content/45"
    :data-art-missing="asset"
    aria-hidden="true"
  >
    <slot />
  </span>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { bogArt } from '~/utils/bogWitch/art'

const props = withDefaults(defineProps<{ asset: string; label?: string }>(), {
  label: '',
})
const failed = ref(false)
const source = computed(() => bogArt(props.asset))
watch(source, () => (failed.value = false))
</script>
