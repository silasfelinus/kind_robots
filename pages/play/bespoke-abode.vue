<template>
  <main
    class="kr-surface abode-root relative h-full min-h-0 overflow-hidden"
    :class="{ 'abode-contrast': abode.settings.highContrast }"
    :style="{ '--abode-text': ABODE_TEXT_SCALE[abode.settings.textSize] ?? 1 }"
    data-layout="console-fixed"
    data-testid="bespoke-abode"
    aria-label="Bespoke Abode"
    @pointerdown.capture="onGesture"
    @keydown.capture="onGesture"
  >
    <header-page-bar compact>
      <div class="abode-bar">
        <img
          v-if="iconAvailable"
          src="/bespoke-abode/front/icon.webp"
          alt=""
          width="28"
          height="28"
          class="abode-bar-icon"
          @error="iconAvailable = false"
        />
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
import {
  ABODE_TEXT_SCALE,
  useBespokeAbodeStore,
} from '@/stores/bespokeAbodeStore'

const abode = useBespokeAbodeStore()
const iconAvailable = ref(true)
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
useHead({ title: 'Bespoke Abode' })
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
.abode-bar-icon {
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  border-radius: 0.5rem;
  object-fit: cover;
}
.abode-bar-chip {
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
  font-size: calc(0.75rem * var(--abode-text, 1));
  background: rgba(255, 143, 200, 0.16);
  border: 1px solid rgba(255, 143, 200, 0.35);
  max-width: 14rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.is-button {
  cursor: pointer;
  color: inherit;
  font: inherit;
  font-size: calc(0.75rem * var(--abode-text, 1));
}
</style>

<style>
/* High contrast reaches into every Abode panel, so it is not scoped. */
.abode-contrast :is(small, p, span, h3, h4, label, li) {
  opacity: 1 !important;
  color: #fff;
}
.abode-contrast
  :is(button, input, select, textarea, [role='tab'], [role='radio']) {
  outline: 2px solid rgb(255 255 255 / 0.85);
  outline-offset: -2px;
}
.abode-contrast
  :is(button, [role='tab'], [role='radio']):is(
    .active,
    [aria-selected='true'],
    [aria-checked='true']
  ) {
  outline: 3px solid #ffd84a;
  background: #2b1d00 !important;
  color: #ffd84a !important;
}
.abode-contrast
  :is(aside, section, article, form, .sheet-card, .inspector, .catalog) {
  background-color: rgb(6 4 12 / 0.96) !important;
  border-color: rgb(255 255 255 / 0.7) !important;
}
.abode-contrast :is(button, input, select, textarea):disabled {
  outline-style: dashed;
  opacity: 0.75;
}
</style>
