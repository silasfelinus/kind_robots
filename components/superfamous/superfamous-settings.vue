<template>
  <section
    class="@container kr-scroll flex h-full min-h-0 flex-col gap-3 overflow-y-auto p-3"
    data-testid="superfamous-settings"
  >
    <div class="grid gap-3 @min-[44rem]:grid-cols-2">
      <div class="flex flex-col gap-3 border border-base-300 bg-base-200 p-4">
        <h2 class="text-lg font-black">Sound</h2>
        <label class="flex flex-col gap-1 text-sm font-bold">
          Music · {{ store.settings.music }}
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            class="range range-primary range-sm"
            :value="store.settings.music"
            data-testid="superfamous-music"
            @input="setLevel('music', $event)"
          />
        </label>
        <label class="flex flex-col gap-1 text-sm font-bold">
          Effects · {{ store.settings.effects }}
          <input
            type="range"
            min="0"
            max="100"
            step="5"
            class="range range-primary range-sm"
            :value="store.settings.effects"
            data-testid="superfamous-effects"
            @input="setLevel('effects', $event)"
          />
        </label>
        <p class="text-xs opacity-75">
          Original score and tabletop cues. Audio starts after a tap or key
          press, and pauses when this tab is hidden.
        </p>
      </div>

      <div class="flex flex-col gap-3 border border-base-300 bg-base-200 p-4">
        <h2 class="text-lg font-black">Display</h2>
        <div class="flex flex-col gap-1 text-sm font-bold">
          Text size
          <div class="join">
            <button
              v-for="size in sizes"
              :key="size"
              type="button"
              class="btn join-item btn-sm flex-1 capitalize"
              :class="
                store.settings.textSize === size ? 'btn-primary' : 'btn-ghost'
              "
              :aria-pressed="store.settings.textSize === size"
              @click="store.saveSettings({ textSize: size })"
            >
              {{ size }}
            </button>
          </div>
        </div>
        <div class="flex flex-col gap-1 text-sm font-bold">
          Comic reading pace
          <div class="join">
            <button
              v-for="pace in paces"
              :key="pace"
              type="button"
              class="btn join-item btn-sm flex-1 capitalize"
              :class="
                store.settings.readingPace === pace
                  ? 'btn-primary'
                  : 'btn-ghost'
              "
              :aria-pressed="store.settings.readingPace === pace"
              @click="store.saveSettings({ readingPace: pace })"
            >
              {{ pace }}
            </button>
          </div>
          <p class="text-xs opacity-75">
            Changes comic panel reveals only, never turn deadlines.
          </p>
        </div>
        <div class="flex flex-col gap-1 text-sm font-bold">
          Table skin
          <div class="join">
            <button
              v-for="skin in skins"
              :key="skin"
              type="button"
              class="btn join-item btn-sm flex-1 capitalize"
              :class="
                store.settings.skin === skin ? 'btn-primary' : 'btn-ghost'
              "
              :aria-pressed="store.settings.skin === skin"
              @click="store.saveSettings({ skin })"
            >
              {{ skin }}
            </button>
          </div>
        </div>
        <label
          class="flex items-center justify-between gap-2 text-sm font-bold"
        >
          Reduced motion
          <input
            type="checkbox"
            class="toggle toggle-primary"
            :checked="store.settings.reducedMotion"
            data-testid="superfamous-reduced-motion"
            @change="setFlag('reducedMotion', $event)"
          />
        </label>
        <label
          class="flex items-center justify-between gap-2 text-sm font-bold"
        >
          High contrast
          <input
            type="checkbox"
            class="toggle toggle-primary"
            :checked="store.settings.highContrast"
            data-testid="superfamous-high-contrast"
            @change="setFlag('highContrast', $event)"
          />
        </label>
        <button
          type="button"
          class="btn btn-ghost btn-sm self-start"
          @click="store.resetSettings()"
        >
          Reset to defaults
        </button>
      </div>
    </div>

    <game-header-pin game-route="/play/superfamous" />
    <kr-save-panel game="superfamous" />
    <p v-if="store.storageWarning" class="text-xs text-warning" role="status">
      {{ store.storageWarning }}
    </p>

    <div class="border border-base-300 bg-base-100 p-4">
      <h2 class="text-lg font-black">Soundtrack and cues</h2>
      <ul class="mt-2 grid gap-1 text-xs @min-[40rem]:grid-cols-2">
        <li v-for="cue in cues" :key="cue.id" class="flex items-center gap-2">
          <span
            class="badge badge-xs"
            :class="cue.kind === 'music' ? 'badge-accent' : 'badge-ghost'"
          >
            {{ cue.kind }}
          </span>
          {{ cue.moment }}
        </li>
      </ul>
    </div>

    <button
      type="button"
      class="btn btn-ghost btn-sm self-start"
      @click="store.open('title')"
    >
      Back to title
    </button>
  </section>
</template>

<script setup lang="ts">
import { useSuperfamousStore } from '~/stores/superfamousStore'
import {
  SF_READING_PACES,
  SF_SKINS,
  SF_SOUND_PLAN,
  SF_TEXT_SIZES,
} from '~/utils/superfamous/frontEnd'

const store = useSuperfamousStore()
const sizes = SF_TEXT_SIZES
const skins = SF_SKINS
const paces = SF_READING_PACES
const cues = SF_SOUND_PLAN

function setLevel(key: 'music' | 'effects', event: Event) {
  store.saveSettings({
    [key]: Number((event.target as HTMLInputElement).value),
  })
}

function setFlag(key: 'reducedMotion' | 'highContrast', event: Event) {
  store.saveSettings({ [key]: (event.target as HTMLInputElement).checked })
}
</script>
