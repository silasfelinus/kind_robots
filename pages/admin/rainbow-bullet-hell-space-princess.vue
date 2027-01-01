<template>
  <main
    class="kr-surface relative flex h-full min-h-0 flex-col overflow-hidden p-2"
    data-layout="console-fixed"
    data-testid="rainbow-guided-admin"
  >
    <header-page-bar compact>
      <div
        class="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm font-bold"
      >
        <Icon name="kind-icon:rainbow" class="size-4 shrink-0 text-primary" />
        <span class="mr-auto">Space Princess · Pinkwake cockpit</span>
        <NuxtLink
          to="/play/space-princess-vr#style-studies"
          class="btn btn-xs shrink-0"
        >
          Checkpoint styles
        </NuxtLink>
        <NuxtLink
          to="/play/rainbow-bullet-hell-space-princess"
          class="btn btn-xs shrink-0"
        >
          Original 2D game
        </NuxtLink>
      </div>
    </header-page-bar>
    <page-help label="How to fly Pinkwake" @open="helpOpen = true" />
    <aside
      v-if="helpOpen"
      class="kr-scroll absolute right-2 top-14 z-20 max-h-[70%] w-72 overflow-y-auto rounded-2xl border-2 border-base-300 bg-base-100 p-3 text-sm"
    >
      <p>
        The ship rides the Pinkwake rail. Aim with mouse, arrows, touch, or a
        controller. Hold Shift to charge, tap fire to shoot, and shoot incoming
        shots to intercept. Break collars to free captives. Retry returns to the
        last checkpoint.
      </p>
      <button type="button" class="btn btn-xs mt-2" @click="helpOpen = false">
        Close
      </button>
    </aside>
    <p
      v-if="!user.isAdmin"
      class="m-auto max-w-sm p-5 text-center text-sm"
      role="status"
    >
      Guided flight is an administrator preview. Log in with an administrator
      account to fly Pinkwake.
    </p>
    <ClientOnly v-else>
      <rainbow-guided-3d />
    </ClientOnly>
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const user = useUserStore()
const helpOpen = ref(false)
</script>
