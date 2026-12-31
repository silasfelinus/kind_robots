<template>
  <main
    class="big-top relative isolate flex h-full min-h-0 items-end overflow-hidden rounded-2xl bg-neutral text-neutral-content"
    data-testid="break-a-leg-play-entry"
  >
    <div class="big-top-canvas absolute inset-0 -z-20" aria-hidden="true" />
    <div
      class="absolute inset-0 -z-10 bg-gradient-to-t from-black via-black/75 to-black/10"
      aria-hidden="true"
    />
    <section class="min-w-0 max-w-3xl p-5 pb-7 text-white sm:p-8 lg:p-12">
      <span class="badge badge-warning badge-sm font-bold">Playtest</span>
      <h1 class="text-4xl font-black tracking-tight sm:text-6xl">
        Break a Leg!
      </h1>
      <p class="my-3 max-w-md text-sm text-white/90 sm:text-base">
        Debbie is a daredevil clown, and the whole room is her stage. Run at a
        wall, kick off it, flip, and try to land on something soft.
      </p>
      <a
        href="https://holodeck.kindrobots.org/plumber.html"
        class="btn btn-primary"
        data-testid="break-a-leg-start"
      >
        Take the stage
      </a>
      <p class="mt-3 max-w-md text-xs text-white/80 sm:text-sm">
        Opens in the Holodeck, on any screen. Run with WASD or the arrow keys,
        jump with Space, slide with Shift and crouch with C. Touch buttons and a
        controller work too.
      </p>
    </section>
  </main>
</template>

<script setup lang="ts">
useSeoMeta({
  title: 'Break a Leg! | Kind Robots',
  description:
    'A circus stunt playground starring Debbie, a daredevil clown. Bounce off the walls and stick the landing.',
})
</script>

<style scoped>
.big-top-canvas {
  background: repeating-conic-gradient(
    from 0deg at 50% -12%,
    var(--color-error) 0deg 9deg,
    var(--color-base-100) 9deg 18deg
  );
}
</style>
