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
    <label
      class="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs"
    >
      Illustrated opening reading pace
      <select
        class="select select-sm"
        data-testid="memory-reading-pace"
        :value="settings.display.readingPace"
        @change="
          settings.update({
            readingPace: ($event.target as HTMLSelectElement)
              .value as MemoryReadingPace,
          })
        "
      >
        <option
          v-for="pace in MEMORY_READING_PACES"
          :key="pace.id"
          :value="pace.id"
        >
          {{ pace.label }}
        </option>
      </select>
    </label>
    <p class="mt-1 text-xs opacity-80">
      Manual keeps every panel still until you choose Next. Other paces turn the
      opening pages automatically; pause or advance whenever you like.
    </p>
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
    <fieldset class="mt-3 border-t border-[#9f875e]/50 pt-3">
      <legend class="px-2 text-sm font-bold">Sound</legend>
      <label class="flex items-center justify-between gap-2 text-xs">
        Music volume
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          class="range range-xs w-32"
          data-testid="memory-music-volume"
          :value="settings.display.musicVolume"
          @input="
            settings.update({
              musicVolume: ($event.target as HTMLInputElement).valueAsNumber,
            })
          "
        />
      </label>
      <label class="mt-2 flex items-center justify-between gap-2 text-xs">
        Sound effects
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          class="range range-xs w-32"
          data-testid="memory-effects-volume"
          :value="settings.display.effectsVolume"
          @input="
            settings.update({
              effectsVolume: ($event.target as HTMLInputElement).valueAsNumber,
            })
          "
        />
      </label>
      <label class="mt-2 flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          class="checkbox checkbox-sm"
          data-testid="memory-audio-mute"
          :checked="settings.display.muted"
          @change="
            settings.update({
              muted: ($event.target as HTMLInputElement).checked,
            })
          "
        />
        Mute all sound
      </label>
    </fieldset>
    <p class="mt-2 text-xs text-[#e4d0a8]">
      Saved on this device, apart from your expedition.
    </p>
  </fieldset>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useMemoryDisplayStore } from '~/stores/memoryDisplayStore'
import {
  MEMORY_TEXT_SIZES,
  MEMORY_READING_PACES,
  type MemoryReadingPace,
} from '~/utils/memoryDungeon/displaySettings'

const settings = useMemoryDisplayStore()
onMounted(() => settings.hydrate())
</script>
