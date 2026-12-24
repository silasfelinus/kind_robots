<template>
  <main
    ref="hall"
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden bg-black"
    data-layout="console-fixed"
  >
    <header-page-bar compact>
      <div class="flex min-w-0 flex-1 items-center gap-2 text-sm font-bold">
        <Icon name="kind-icon:egg" class="size-4 shrink-0 text-primary" />
        <span class="truncate">Alien Midwife</span>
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
    <AlienMidwifeWard class="w-full flex-1" />
  </main>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'

const hall = ref<HTMLElement | null>(null)
const canFill = ref(false)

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
  gameLinkPreviewMeta('alien-midwife', useRuntimeConfig().public.appBaseUrl) ??
    {},
)
useHead({ title: 'Alien Midwife' })
</script>
