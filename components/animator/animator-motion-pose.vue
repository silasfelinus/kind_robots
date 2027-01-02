<template>
  <svg
    :viewBox="'0 0 ' + viewSize + ' ' + viewSize"
    aria-hidden="true"
    class="h-full w-full"
    fill="none"
  >
    <line
      v-for="([a, b], index) in edges"
      :key="index"
      :x1="points[a * 2]"
      :y1="points[a * 2 + 1]"
      :x2="points[b * 2]"
      :y2="points[b * 2 + 1]"
      class="stroke-primary"
      stroke-width="4"
      stroke-linecap="round"
    />
    <circle
      v-for="index in points.length / 2"
      :key="index"
      :cx="points[(index - 1) * 2]"
      :cy="points[(index - 1) * 2 + 1]"
      :r="index === 4 ? 5 : 2"
      class="fill-primary"
    />
  </svg>
</template>

<script setup lang="ts">
defineProps<{
  points: number[]
  viewSize: number
  edges: [number, number][]
}>()
</script>
