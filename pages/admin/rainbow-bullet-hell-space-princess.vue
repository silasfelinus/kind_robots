<template>
  <main class="kr-surface" data-testid="rainbow-guided-admin">
    <header-page-bar compact>
      <span class="text-sm font-bold"
        >Rainbow Space Princess VR · Admin review</span
      >
    </header-page-bar>
    <div
      class="kr-scroll focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
      role="region"
      aria-label="Space Princess admin review"
      tabindex="0"
    >
      <div class="mx-auto max-w-5xl space-y-5 px-4 py-5 sm:px-8">
        <nav
          class="flex flex-wrap gap-2"
          aria-label="Space Princess review links"
        >
          <NuxtLink
            to="/play/space-princess-vr#style-studies"
            class="btn btn-neutral btn-sm"
          >
            Public Pinkwake sample
          </NuxtLink>
          <NuxtLink
            to="/play/rainbow-bullet-hell-space-princess"
            class="btn btn-outline btn-sm"
          >
            Play the original 2D game
          </NuxtLink>
        </nav>
        <p
          v-if="!user.isAdmin"
          class="rounded-xl bg-base-200 p-5"
          role="status"
        >
          Sign in as an administrator to open the review page. The Pinkwake
          sample is public.
        </p>
        <figure
          v-else
          class="overflow-hidden rounded-2xl border border-base-300 bg-base-200"
          data-testid="space-princess-admin-poster"
        >
          <img
            src="/space-princess-vr/concepts/stickerbomb-supernova.webp"
            alt="Pinkwake Estuary concept art, with coral arches and rainbow rails above dark water"
            width="760"
            height="760"
            class="max-h-[68vh] w-full bg-[#17152a] object-contain"
          />
          <figcaption class="space-y-2 p-5">
            <p class="badge badge-info">Concept art · not playable</p>
            <h1 class="text-2xl font-black">Pinkwake Estuary</h1>
            <p>
              This is a look at the world, not the cockpit. The VR design puts
              you in the captain's chair, facing a curved viewport with the crew
              and open bridge behind you.
            </p>
          </figcaption>
        </figure>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
const user = useUserStore()
</script>
