<template>
  <NuxtLink to="/admin/animator-studio">Open Animator Studio</NuxtLink>
</template>

<script setup lang="ts">
const route = useRoute()
await navigateTo(
  {
    path: '/admin/animator-studio',
    query: { ...route.query, source: 'figure' },
    hash: route.hash,
  },
  { redirectCode: 302, replace: true },
)
</script>
