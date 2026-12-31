<template>
  <main
    class="relative isolate flex min-h-80 flex-1 items-end overflow-hidden rounded-2xl bg-neutral text-white"
    data-testid="space-princess-vr-preview"
  >
    <img
      class="absolute inset-0 -z-20 h-full w-full object-cover"
      :src="spacePrincessArt"
      alt=""
    />
    <div
      class="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/85 to-black/15"
      aria-hidden="true"
    />
    <section class="w-full max-w-3xl p-5 sm:p-8 lg:p-12">
      <span class="badge badge-info badge-sm font-bold">In development</span>
      <h1 class="mt-2 text-4xl font-black tracking-tight sm:text-6xl">
        Space Princess VR
      </h1>
      <p class="my-4 max-w-lg text-sm leading-relaxed text-white sm:text-base">
        Fly an on-rails route through a neon-pastel galaxy, aim with your
        controllers, and take on giant creatures that change how they fight
        mid-battle. We're building Space Princess VR for Holodeck. It's not
        playable yet.
      </p>
      <a
        href="/play/rainbow-bullet-hell-space-princess"
        class="btn btn-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        data-testid="space-princess-original"
      >
        Play the original browser game
      </a>
      <p class="mt-3 text-xs text-white/90">
        No headset needed. Artwork from the original game.
      </p>
    </section>
  </main>
</template>

<script setup lang="ts">
const spacePrincessArt =
  '/title-art/arcade-rainbow-bullet-hell-space-princess.webp'

useSeoMeta({
  title: 'Space Princess VR | Kind Robots',
  description:
    'A first look at the in-development Holodeck space shooter. Play the original Rainbow Bullet Hell Space Princess in your browser today.',
  ogImage: spacePrincessArt,
})
</script>
