<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden bg-black"
    data-layout="console-fixed"
  >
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
