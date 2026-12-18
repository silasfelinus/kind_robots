<!-- /components/navigation/game-startup-toggle.vue -->
<template>
  <label
    v-if="game"
    class="flex items-center justify-between gap-4 kr-panel-flat px-4 py-3"
  >
    <span class="min-w-0">
      <span class="block font-semibold">Skip startup animations</span>
      <span class="kr-text-dim-xs-60 block">
        {{
          startupStore.skipAllStartupPresentation
            ? 'Already skipped everywhere in your account settings.'
            : `Open ${game.title} straight to the game. Saved on this browser.`
        }}
      </span>
    </span>
    <input
      type="checkbox"
      class="kr-toggle-primary"
      :checked="
        startupStore.skipAllStartupPresentation ||
        startupStore.skipsGame(game.key)
      "
      :disabled="startupStore.skipAllStartupPresentation"
      :aria-label="`Skip startup animations for ${game.title}`"
      @change="onToggle"
    />
  </label>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useStartupAnimationStore } from '@/stores/startupAnimationStore'
import { gameExperienceByKey } from '@/utils/gameExperience/registry'

const props = defineProps<{ gameKey: string }>()

const startupStore = useStartupAnimationStore()
const game = computed(() => gameExperienceByKey(props.gameKey))

function onToggle(event: Event): void {
  if (!game.value) return
  startupStore.setSkipForGame(
    game.value.key,
    (event.target as HTMLInputElement).checked,
  )
}
</script>
