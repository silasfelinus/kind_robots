<template>
  <fieldset
    class="mt-3 border-t border-[#9f875e]/50 pt-3"
    data-testid="memory-display-settings"
  >
    <legend class="px-2 text-sm font-bold">Reading and comfort</legend>
    <div
      class="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Text size"
    >
      <span class="text-xs font-semibold">Text size</span>
      <button
        v-for="size in MEMORY_TEXT_SIZES"
        :key="size.id"
        type="button"
        class="rounded border px-2 py-1 text-xs hover:bg-[#514b3d]"
        :class="
          settings.display.textSize === size.id
            ? 'border-[#ffe29a] bg-[#514b3d]'
            : 'border-[#9f875e]'
        "
        :aria-pressed="settings.display.textSize === size.id"
        @click="settings.update({ textSize: size.id })"
      >
        {{ size.label }}
      </button>
    </div>
    <label class="mt-2 flex items-center gap-2 text-xs">
      <input
        type="checkbox"
        class="checkbox checkbox-sm"
        :checked="settings.display.reducedMotion"
        data-testid="memory-display-reduced-motion"
        @change="
          settings.update({
            reducedMotion: ($event.target as HTMLInputElement).checked,
          })
        "
      />
      Reduce motion (card flips and fades happen instantly)
    </label>
    <label class="mt-2 flex items-center gap-2 text-xs">
      <input
        type="checkbox"
        class="checkbox checkbox-sm"
        :checked="settings.display.highContrast"
        data-testid="memory-display-high-contrast"
        @change="
          settings.update({
            highContrast: ($event.target as HTMLInputElement).checked,
          })
        "
      />
      High contrast text and focus outlines
    </label>
    <p class="mt-2 text-xs text-[#e4d0a8]">
      Saved on this device, apart from your expedition.
    </p>
  </fieldset>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useMemoryDisplayStore } from '~/stores/memoryDisplayStore'
import { MEMORY_TEXT_SIZES } from '~/utils/memoryDungeon/displaySettings'

const settings = useMemoryDisplayStore()
onMounted(() => settings.hydrate())
</script>
