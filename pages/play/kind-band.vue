<template>
  <main
    ref="hall"
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden bg-black"
    data-layout="console-fixed"
  >
    <header-page-bar compact>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <Icon name="kind-icon:music" class="size-4 shrink-0 text-primary" />
        <span class="truncate">Kind Band</span>
        <button
          v-if="canFill"
          type="button"
          class="btn btn-outline btn-xs ml-auto shrink-0"
          @click="fill"
        >
          Full screen
        </button>
      </div>
    </header-page-bar>
    <KindBandGame class="w-full flex-1" :instrument="asked" />
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { HERO_INSTRUMENTS } from '~/utils/kindBand/hero/instruments'
import type { HeroInstrumentId } from '~/utils/kindBand/hero/instruments'

const hall = ref<HTMLElement | null>(null)
const canFill = ref(false)
const route = useRoute()
const asked = computed(() => {
  const id = String(route.query.hero ?? '') as HeroInstrumentId
  return HERO_INSTRUMENTS[id]?.ready ? id : undefined
})

async function fill() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await hall.value?.requestFullscreen()
  } catch {
    canFill.value = false
  }
}

onMounted(() => {
  canFill.value = document.fullscreenEnabled === true
})

useSeoMeta(
  gameLinkPreviewMeta('kind-band', useRuntimeConfig().public.appBaseUrl) ?? {},
)
useHead({ title: 'Kind Band' })
</script>
