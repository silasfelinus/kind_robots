<!-- /components/navigation/game-intro.vue -->
<template>
  <step-dialog
    :open="gameExperienceStore.guideOpen"
    :steps="steps"
    :eyebrow="guide?.label"
    :welcome="guide?.welcome"
    finish-label="Start playing"
    @close="onClose"
  />
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useGameExperienceStore } from '@/stores/gameExperienceStore'
import { useIntroStore } from '@/stores/introStore'
import { useNavStore } from '@/stores/navStore'
import type { StepDialogCloseReason } from '~/components/navigation/step-dialog.vue'

const gameExperienceStore = useGameExperienceStore()
const introStore = useIntroStore()
const navStore = useNavStore()

const guide = computed(() => gameExperienceStore.guideGame?.guide)
const steps = computed(() => guide.value?.steps ?? [])

let helpId = 0

function releaseHelp(): void {
  if (!helpId) return
  navStore.releasePageHelp(helpId)
  helpId = 0
}

function syncHelp(): void {
  releaseHelp()
  const game = gameExperienceStore.activeGame
  if (!game?.guide?.steps.length || game.pageOwnsHelp) return
  helpId = navStore.registerPageHelp(game.guide.label, () =>
    gameExperienceStore.openGuide(game.key),
  )
}

function onClose(reason: StepDialogCloseReason): void {
  gameExperienceStore.closeGuide(reason)
}

function maybeAutoOpen(): void {
  gameExperienceStore.maybeAutoOpenIntro(introStore.isOpen)
}

watch(
  () => gameExperienceStore.activeKey,
  () => {
    syncHelp()
    maybeAutoOpen()
  },
)

watch(
  () => introStore.isOpen,
  (open) => {
    if (!open) maybeAutoOpen()
  },
)

onMounted(() => {
  gameExperienceStore.hydrate()
  syncHelp()
  maybeAutoOpen()
})

onBeforeUnmount(releaseHelp)
</script>
