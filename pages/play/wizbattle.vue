<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden bg-black"
    data-layout="console-fixed"
  >
    <header-page-bar compact>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <Icon name="kind-icon:swords" class="size-4 shrink-0 text-primary" />
        <span class="truncate">WizBattle</span>
      </div>
    </header-page-bar>
    <WizbattleArena class="w-full flex-1" :match="match" />
  </main>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useWizBattleStore } from '~/stores/wizBattleStore'

const route = useRoute()
const store = useWizBattleStore()
const match = computed(() => store.inviteIn(route.query.match))

useSeoMeta(
  gameLinkPreviewMeta('wizbattle', useRuntimeConfig().public.appBaseUrl) ?? {},
)
useHead({ title: 'WizBattle' })
</script>
