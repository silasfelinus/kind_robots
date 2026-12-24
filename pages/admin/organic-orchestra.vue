<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="organic-orchestra-admin"
  >
    <header-page-bar>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm">
        <Icon name="kind-icon:music" class="size-5 shrink-0 text-primary" />
        <span class="truncate font-bold">{{
          game ? 'IN THE GAME NOW' : 'SQUISH WORKSHOP'
        }}</span>
        <button
          v-if="user.isAdmin"
          type="button"
          class="btn btn-outline btn-xs ml-auto shrink-0"
          @click="game = !game"
        >
          {{ game ? 'Back to the workshop' : 'Sounds in the game now' }}
        </button>
      </div>
    </header-page-bar>
    <div
      v-if="!user.isAdmin"
      class="grid min-h-0 flex-1 place-items-center p-5 text-center"
    >
      <p class="max-w-sm text-sm opacity-80" role="status">
        Administrator access is required to listen in here.
      </p>
    </div>
    <OrchestraAudition v-else-if="game" class="min-h-0 flex-1" />
    <SquishWorkshop v-else class="min-h-0 flex-1" />
  </main>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useUserStore } from '~/stores/userStore'

const user = useUserStore()
const game = ref(false)
useHead({ title: 'Squish Workshop' })
</script>
