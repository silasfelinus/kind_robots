<template>
  <main
    class="kr-surface relative isolate flex h-full min-h-0 flex-col overflow-hidden"
  >
    <header-page-bar>
      <h1 class="text-lg font-bold">Resonance Studio</h1>
    </header-page-bar>

    <div v-if="!ready" class="grid flex-1 place-items-center" role="status">
      Opening Studio…
    </div>
    <div v-else-if="!user.isAdmin" class="grid flex-1 place-items-center">
      Resonance Studio is for administrators.
    </div>
    <section
      v-else
      class="relative flex min-h-0 flex-1 items-end overflow-auto rounded-2xl bg-slate-950 p-4 text-white sm:p-8"
      aria-labelledby="studio-heading"
    >
      <img
        src="/holodeck-worlds/abyssal.webp"
        alt=""
        class="absolute inset-0 h-full w-full object-cover"
      />
      <div class="relative max-w-md rounded-2xl bg-slate-950/90 p-5 sm:p-7">
        <h2 id="studio-heading" class="text-2xl font-bold sm:text-4xl">
          Make the room listen
        </h2>
        <p class="mt-2 text-sm text-slate-100 sm:text-base">
          See what the music is doing, then tune how the world responds.
        </p>
        <a
          class="btn btn-primary mt-5 min-h-11"
          href="https://holodeck.kindrobots.org/?studio=1"
        >
          Open Studio in Holodeck
        </a>
        <p class="mt-2 text-xs text-slate-200">
          Join a Holodeck room with your Kind Robots admin account.
        </p>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
const user = useUserStore()
const ready = ref(false)

onMounted(async () => {
  try {
    await user.initialize()
  } finally {
    ready.value = true
  }
})
</script>
