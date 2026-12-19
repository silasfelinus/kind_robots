<template>
  <div class="kr-surface kr-scroll h-full min-h-0">
    <SlimeCityPvpGame :key="String($route.query.duel ?? '')" />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue'
import { useNavStore } from '@/stores/navStore'
import { gameLinkPreviewMeta } from '~/utils/gameLinkPreview'

const route = useRoute()
const navStore = useNavStore()
let releasePageHome: (() => void) | undefined
onMounted(() => {
  releasePageHome = navStore.registerPageHome(
    route.path,
    'Slime City home',
    () => {
      const query =
        route.query.app === 'slime-city' ? { app: 'slime-city' } : {}
      void navigateTo({ path: '/play/slime-city', query })
    },
  )
})
onBeforeUnmount(() => releasePageHome?.())

// Duel invites (?duel=<code>) are shared links: give them a real card.
useSeoMeta(
  gameLinkPreviewMeta('slime-city-pvp', useRuntimeConfig().public.appBaseUrl) ??
    {},
)
useHead({ title: 'Slime City Duels | Kind Robots' })
</script>
