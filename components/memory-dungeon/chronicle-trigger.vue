<template>
  <button
    type="button"
    :class="triggerClass ?? 'btn btn-sm btn-outline shrink-0'"
    aria-label="Open Earth Chronicle"
    data-testid="memory-open-earth-chronicle"
    :aria-expanded="open"
    @click="open = true"
  >
    Chronicle
  </button>
  <Teleport to="body">
    <memory-dungeon-earth-chronicle v-if="open" @close="open = false" />
  </Teleport>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import MemoryDungeonEarthChronicle from './earth-chronicle.vue'

defineProps<{ triggerClass?: string }>()

const open = ref(false)
</script>
