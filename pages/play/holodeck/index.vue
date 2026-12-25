<template>
  <main
    class="relative isolate flex h-full min-h-0 items-end overflow-hidden rounded-2xl bg-neutral text-white"
    data-testid="holodeck-play-entry"
  >
    <img
      src="/welcome-tour/holodeck.webp"
      alt=""
      class="absolute inset-0 -z-20 size-full object-cover object-center"
      fetchpriority="high"
    />
    <div
      class="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/75 to-black/5"
    />
    <section class="min-w-0 max-w-3xl p-5 pb-7 sm:p-8 lg:p-12">
      <p class="text-xs font-bold tracking-widest uppercase">
        Kind Robots · Play
      </p>
      <h1 class="text-4xl font-black tracking-tight sm:text-6xl">Holodeck</h1>
      <p class="my-3 max-w-md text-sm text-white/90 sm:text-base">
        Explore Slime City, discover games, or hang out in a shared world. Use a
        screen or put on a VR headset.
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <a href="https://holodeck.kindrobots.org/" class="btn btn-primary">
          Enter Holodeck
        </a>
        <NuxtLink
          to="/play/holodeck/gallery"
          class="btn bg-black/60 text-white"
        >
          3D gallery
        </NuxtLink>
        <NuxtLink
          v-if="userStore.isAdmin"
          to="/admin/holodeck"
          class="btn btn-ghost text-white"
        >
          Room tools
        </NuxtLink>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { useUserStore } from '@/stores/userStore'

const userStore = useUserStore()

useSeoMeta({
  title: 'Holodeck | Kind Robots',
  description:
    'Explore Slime City, games and shared worlds on a screen or in VR.',
})
</script>
