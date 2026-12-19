<!-- /components/butterfly/butterfly-layer.vue -->
<template>
  <startup-animation v-if="!overrides.imposed.pauseScreenEffects" />
</template>

<script setup lang="ts">
import { useGlobalOverrideStore } from '@/stores/globalOverrideStore'

const overrides = useGlobalOverrideStore()
</script>
