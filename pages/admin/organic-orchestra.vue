<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="organic-orchestra-admin"
  >
    <header-page-bar>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm">
        <Icon name="kind-icon:music" class="size-5 shrink-0 text-primary" />
        <span class="truncate font-bold">THE ORGANIC ORCHESTRA</span>
        <span class="badge badge-outline ml-auto hidden sm:inline-flex">
          Alien Midwife, by ear
        </span>
      </div>
    </header-page-bar>
    <div
      v-if="!user.isAdmin"
      class="grid min-h-0 flex-1 place-items-center p-5 text-center"
    >
      <p class="max-w-sm text-sm opacity-80" role="status">
        Administrator access is required to listen to the orchestra.
      </p>
    </div>
    <OrchestraAudition v-else class="min-h-0 flex-1" />
  </main>
</template>

<script setup lang="ts">
import { useUserStore } from '~/stores/userStore'

const user = useUserStore()
useHead({ title: 'The Organic Orchestra' })
</script>
