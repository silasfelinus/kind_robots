<template>
  <div class="space-y-3 text-sm" data-testid="bhop-settings">
    <label
      v-for="slider in SLIDERS"
      :key="slider.key"
      class="flex items-center gap-3"
    >
      <span class="w-32 shrink-0 font-bold">{{ slider.label }}</span>
      <input
        type="range"
        class="range range-primary range-sm min-w-0 flex-1"
        :min="slider.min"
        :max="slider.max"
        :step="slider.step"
        :value="store.settings[slider.key]"
        @input="
          store.changeSettings({
            [slider.key]: Number(($event.target as HTMLInputElement).value),
          })
        "
      />
      <span class="w-12 text-right tabular-nums">
        {{ slider.show(store.settings[slider.key]) }}
      </span>
    </label>

    <label class="flex items-center gap-3">
      <input
        type="checkbox"
        class="toggle toggle-primary"
        :checked="store.settings.easyStrafe ?? touch"
        @change="
          store.changeSettings({
            easyStrafe: ($event.target as HTMLInputElement).checked,
          })
        "
      />
      <span>
        <strong>Easy strafe.</strong> Turning in the air strafes for you. Rounds
        score 75% while it is on.
      </span>
    </label>
    <label class="flex items-center gap-3">
      <input
        type="checkbox"
        class="toggle toggle-primary"
        :checked="store.settings.calm ?? false"
        @change="
          store.changeSettings({
            calm: ($event.target as HTMLInputElement).checked,
          })
        "
      />
      <span> <strong>Calm camera.</strong> No speed zoom. </span>
    </label>
    <label class="flex items-center gap-3">
      <input
        type="checkbox"
        class="toggle toggle-primary"
        data-testid="bhop-full-screen"
        :checked="store.settings.fullScreen"
        @change="
          store.changeSettings({
            fullScreen: ($event.target as HTMLInputElement).checked,
          })
        "
      />
      <span><strong>Full screen.</strong> Fill the whole screen in a run.</span>
    </label>

    <fieldset class="flex flex-wrap items-center gap-2">
      <legend class="mb-1 font-bold">Arena look</legend>
      <button
        v-for="theme in RING_THEMES"
        :key="theme.id"
        type="button"
        class="btn btn-sm"
        :class="store.settings.theme === theme.id ? 'btn-primary' : ''"
        :aria-pressed="store.settings.theme === theme.id"
        @click="store.changeSettings({ theme: theme.id })"
      >
        {{ theme.name }}
      </button>
    </fieldset>

    <kr-save-panel :game="BHOP_GAME" />

    <div class="flex flex-wrap items-center gap-2">
      <button
        v-if="!confirming"
        type="button"
        class="btn btn-outline btn-error btn-sm"
        @click="confirming = true"
      >
        Reset progress
      </button>
      <template v-else>
        <span>Erase your records and the run in progress?</span>
        <button type="button" class="btn btn-error btn-sm" @click="reset">
          Erase
        </button>
        <button type="button" class="btn btn-sm" @click="confirming = false">
          Keep
        </button>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useBhopRingStore } from '~/stores/bhopRingStore'
import { BHOP_GAME } from '~/utils/bhopRing/save'
import { RING_THEMES } from '~/utils/bhopRing/themes'

const SLIDERS = [
  {
    key: 'sensitivity',
    label: 'Turn speed',
    min: 0.2,
    max: 3,
    step: 0.05,
    show: (value: number) => value.toFixed(2),
  },
  {
    key: 'cameraFov',
    label: 'Camera width',
    min: 60,
    max: 100,
    step: 1,
    show: (value: number) => String(value),
  },
  {
    key: 'volume',
    label: 'Sound',
    min: 0,
    max: 1,
    step: 0.05,
    show: (value: number) => `${Math.round(value * 100)}%`,
  },
  {
    key: 'music',
    label: 'Music',
    min: 0,
    max: 1,
    step: 0.05,
    show: (value: number) => `${Math.round(value * 100)}%`,
  },
] as const

defineProps<{ touch: boolean }>()
const emit = defineEmits<{ reset: [] }>()
const store = useBhopRingStore()
const confirming = ref(false)

function reset() {
  confirming.value = false
  emit('reset')
}
</script>
