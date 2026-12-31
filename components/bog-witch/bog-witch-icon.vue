<template>
  <img
    v-if="source"
    :src="source"
    alt=""
    class="bog-icon"
    draggable="false"
    aria-hidden="true"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { BogIcon } from '~/utils/bogWitch/art'
import { bogArt } from '~/utils/bogWitch/art'

const props = defineProps<{ name: BogIcon }>()
const source = computed(() => bogArt(`icon/${props.name}`))
</script>

<style scoped>
.bog-icon {
  display: inline-block;
  width: 1.7em;
  height: 1.7em;
  flex: none;
  object-fit: contain;
}
</style>
