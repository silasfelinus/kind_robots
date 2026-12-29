<template>
  <main
    class="kr-surface"
    data-layout="console-fixed"
    data-testid="timeline-of-everything-admin"
  >
    <header-page-bar console-theme="deep-atlas" inline-landscape>
      <h1 class="truncate text-sm font-bold sm:text-base">
        A Timeline of Everything
      </h1>
    </header-page-bar>
    <p
      v-if="!user.isAdmin"
      class="m-auto max-w-sm p-5 text-center text-sm"
      role="status"
    >
      This atlas is still being built. Administrator access is required to look
      around.
    </p>
    <ClientOnly v-else>
      <Suspense>
        <lazy-timeline-atlas />
        <template #fallback>
          <p class="m-auto p-5 text-sm" role="status">Opening the atlas</p>
        </template>
      </Suspense>
    </ClientOnly>
  </main>
</template>

<script setup lang="ts">
import { useUserStore } from '~/stores/userStore'

const user = useUserStore()
useHead({ title: 'A Timeline of Everything' })
</script>
