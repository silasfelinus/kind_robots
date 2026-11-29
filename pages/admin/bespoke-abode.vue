<template>
  <main
    class="kr-surface abode-root relative h-full min-h-0 overflow-hidden"
    data-layout="console-fixed"
    data-testid="bespoke-abode"
    aria-label="Bespoke Abode"
    @pointerdown.capture="onGesture"
    @keydown.capture="onGesture"
  >
    <header-page-bar compact>
      <div class="abode-bar">
        <span class="abode-bar-chip">
          {{
            abode.screen === 'designer'
              ? abode.slotName || 'New room'
              : 'Bespoke Abode'
          }}
        </span>
        <span v-if="abode.screen === 'designer'" class="abode-bar-chip">
          <strong>{{ abode.itemCount }}</strong> pieces
        </span>
        <span v-if="abode.screen === 'designer'" class="abode-bar-chip">
          {{
            abode.dirty
              ? 'Unsaved changes'
              : abode.slotIndex === null
                ? 'Not saved yet'
                : 'Saved · slot ' + (abode.slotIndex + 1)
          }}
        </span>
        <button
          v-if="abode.screen === 'designer'"
          type="button"
          class="abode-bar-chip is-button"
          @click="abode.openSheet('settings')"
        >
          Settings
        </button>
      </div>
    </header-page-bar>

    <div class="abode-screen">
      <abode-title-screen v-if="abode.screen === 'title'" />
      <abode-designer v-else />
      <abode-sheet />
    </div>
  </main>
</template>

<script setup lang="ts">
import { useBespokeAbodeStore } from '@/stores/bespokeAbodeStore'

const abode = useBespokeAbodeStore()
let unlocked = false

function onGesture() {
  if (unlocked) return
  unlocked = true
  abode.startMusic()
}

onMounted(() => {
  void abode.initialize()
})

onBeforeUnmount(() => {
  abode.stopMusic()
})
</script>

<style scoped>
.abode-root {
  position: relative;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  container: abode / inline-size;
  background: #120b1c;
}
.abode-screen {
  position: relative;
  flex: 1;
  min-height: 0;
}
.abode-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  align-items: center;
}
.abode-bar-chip {
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
  font-size: 0.75rem;
  background: rgba(255, 143, 200, 0.16);
  border: 1px solid rgba(255, 143, 200, 0.35);
  max-width: 14rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.is-button {
  cursor: pointer;
}
</style>
