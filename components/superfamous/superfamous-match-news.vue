<template>
  <aside
    class="sf-paper kr-scroll max-h-24 min-w-0 overflow-y-auto px-2.5 py-1.5 @min-[56rem]:max-h-36"
    aria-label="Headlines"
    data-testid="superfamous-news"
  >
    <p class="sf-masthead sf-t-sm pb-0.5">The Daily Fame</p>
    <p class="sf-headline sf-t-md pt-1">{{ lead }}</p>
    <p
      v-for="(line, index) in rest"
      :key="index + line"
      class="sf-newsline sf-t-xs mt-1 pt-1"
    >
      {{ line }}
    </p>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ lines: string[] }>()
const lead = computed(() => props.lines[0] ?? 'A quiet night in the city.')
const rest = computed(() => props.lines.slice(1))
</script>
