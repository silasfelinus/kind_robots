<template>
  <section v-if="comics.length" class="space-y-2" aria-label="Showdown comics">
    <article
      v-for="comic in comics"
      :key="comic.id"
      class="sf-panel @container overflow-hidden border border-current/25"
      data-testid="superfamous-showdown-comic"
    >
      <h3 class="sf-display px-2 pt-2">{{ comic.title }}</h3>
      <ol class="grid gap-1 p-2 @min-[36rem]:grid-cols-3">
        <li class="border border-current/20 p-2">
          <p class="sf-caps">1 · Face-off</p>
          <p class="sf-t-sm">{{ comic.setup }}</p>
        </li>
        <li class="border border-current/20 p-2">
          <p class="sf-caps">2 · Clash</p>
          <p v-for="line in comic.clash" :key="line" class="sf-t-xs">
            {{ line }}
          </p>
        </li>
        <li class="border border-current/20 p-2">
          <p class="sf-caps">3 · Aftermath</p>
          <p class="sf-t-sm">{{ comic.aftermath }}</p>
        </li>
      </ol>
    </article>
  </section>
</template>

<script setup lang="ts">
import type { sfShowdownComics } from '~/utils/superfamous/showdownComics'

defineProps<{ comics: ReturnType<typeof sfShowdownComics> }>()
</script>

<style scoped>
@keyframes sf-comic-read {
  from {
    opacity: 0.35;
  }
  to {
    opacity: 1;
  }
}
[data-sf-reading='normal'] [data-testid='superfamous-showdown-comic'] li {
  animation: sf-comic-read 240ms ease-out both;
}
[data-sf-reading='slow'] [data-testid='superfamous-showdown-comic'] li {
  animation: sf-comic-read 700ms ease-out both;
}
[data-sf-reading='normal']
  [data-testid='superfamous-showdown-comic']
  li:nth-child(2) {
  animation-delay: 200ms;
}
[data-sf-reading='normal']
  [data-testid='superfamous-showdown-comic']
  li:nth-child(3) {
  animation-delay: 400ms;
}
[data-sf-reading='slow']
  [data-testid='superfamous-showdown-comic']
  li:nth-child(2) {
  animation-delay: 500ms;
}
[data-sf-reading='slow']
  [data-testid='superfamous-showdown-comic']
  li:nth-child(3) {
  animation-delay: 1000ms;
}
@media (prefers-reduced-motion: reduce) {
  [data-testid='superfamous-showdown-comic'] li {
    animation: none !important;
  }
}
</style>
