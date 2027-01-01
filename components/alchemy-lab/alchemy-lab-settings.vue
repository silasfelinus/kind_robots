<template>
  <BogWitchSheet title="Settings" @close="emit('close')">
    <div class="flex flex-col gap-4 text-sm">
      <label class="flex items-center justify-between gap-3">
        <span class="font-semibold">Mute everything</span>
        <input
          type="checkbox"
          class="toggle toggle-primary"
          data-testid="lab-mute"
          :checked="store.settings.muted"
          @change="store.setSettings({ muted: !store.settings.muted })"
        />
      </label>
      <label
        v-for="row in VOLUMES"
        :key="row.key"
        class="flex flex-col gap-1"
        :class="{ 'opacity-60': store.settings.muted }"
      >
        <span class="font-semibold">{{ row.label }}</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          class="range range-primary range-sm w-full"
          :value="store.settings[row.key]"
          @input="setVolume(row.key, $event)"
        />
      </label>

      <fieldset>
        <legend class="mb-1 font-semibold">Text size</legend>
        <div class="join w-full">
          <button
            v-for="(label, size) in SIZES"
            :key="size"
            type="button"
            class="btn btn-sm join-item flex-1"
            :class="
              store.settings.textSize === size ? 'btn-primary' : 'btn-neutral'
            "
            :aria-pressed="store.settings.textSize === size"
            @click="store.setSettings({ textSize: size })"
          >
            {{ label }}
          </button>
        </div>
      </fieldset>

      <fieldset>
        <legend class="mb-1 font-semibold">Movement</legend>
        <div class="join w-full">
          <button
            v-for="(label, motion) in MOTION"
            :key="motion"
            type="button"
            class="btn btn-sm join-item flex-1"
            :class="
              store.settings.motion === motion ? 'btn-primary' : 'btn-neutral'
            "
            :aria-pressed="store.settings.motion === motion"
            @click="store.setSettings({ motion })"
          >
            {{ label }}
          </button>
        </div>
      </fieldset>

      <label class="flex items-center justify-between gap-3">
        <span class="font-semibold">Stronger contrast</span>
        <input
          type="checkbox"
          class="toggle toggle-primary"
          :checked="store.settings.contrast"
          @change="store.setSettings({ contrast: !store.settings.contrast })"
        />
      </label>

      <section class="border-t border-base-content/15 pt-4">
        <h3 class="font-semibold">Saved progress</h3>
        <p role="status" data-testid="lab-save-state">
          {{ SAVES[store.saveState] }}
        </p>
        <button
          v-if="waiting"
          type="button"
          class="btn btn-neutral btn-sm mt-2"
          @click="bring"
        >
          Bring {{ waiting }} {{ waiting === 1 ? 'globe' : 'globes' }} found
          before signing in
        </button>
        <div v-if="sure" class="mt-2 rounded-xl bg-base-100 p-3">
          <p>
            Every globe but the first four leaves the shelves, on every device
            you play on. This cannot be undone.
          </p>
          <div class="mt-2 flex gap-2">
            <button type="button" class="btn btn-error btn-sm" @click="reset">
              Empty the shelves
            </button>
            <button
              type="button"
              class="btn btn-neutral btn-sm"
              @click="sure = false"
            >
              Keep my globes
            </button>
          </div>
        </div>
        <button
          v-else
          type="button"
          class="btn btn-neutral btn-sm mt-2"
          @click="sure = true"
        >
          Start over
        </button>
      </section>
    </div>
  </BogWitchSheet>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAlchemyLabStore } from '~/stores/alchemyLabStore'

const emit = defineEmits<{ close: [] }>()
const store = useAlchemyLabStore()

const VOLUMES = [
  { key: 'music', label: 'Music' },
  { key: 'effects', label: 'Sounds' },
] as const
const SIZES = { normal: 'Normal', large: 'Large', huge: 'Huge' } as const
const MOTION = { system: 'Automatic', reduced: 'Calm', full: 'Lively' } as const
const SAVES = {
  guest: 'Saved on this device. Sign in to find your globes everywhere.',
  saving: 'Saving to your account…',
  saved: 'Saved to your account.',
  offline:
    'Your account is out of reach. Everything is safe on this device and will be sent when it answers.',
} as const

const sure = ref(false)
const waiting = ref(store.guestFinds())

function setVolume(key: 'music' | 'effects', event: Event) {
  const value = Number((event.target as HTMLInputElement).value)
  store.setSettings({ [key]: value, muted: false })
}
function bring() {
  store.bringGuestFinds()
  waiting.value = store.guestFinds()
}
function reset() {
  store.startOver()
  sure.value = false
  emit('close')
}
</script>
