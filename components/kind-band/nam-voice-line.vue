<template>
  <li
    class="flex flex-col gap-2 rounded-2xl border p-3"
    :class="
      recording ? 'border-error bg-error/10' : 'border-base-300 bg-base-200'
    "
    :data-testid="`nam-line-${line.id}`"
  >
    <div class="flex items-start gap-3">
      <div class="min-w-0 flex-1">
        <p class="text-lg font-semibold leading-snug">{{ line.text }}</p>
        <p v-if="line.direction" class="mt-1 text-sm">{{ line.direction }}</p>
        <p class="mt-1 text-xs opacity-70">
          {{ line.when ? `${loudness} · ${line.when}` : loudness }}
          <template v-if="wanted > 1">
            · {{ wanted }} readings, so record it {{ wanted }} ways
          </template>
        </p>
      </div>
      <button
        type="button"
        class="btn btn-circle btn-lg shrink-0"
        :class="recording ? 'btn-error' : 'btn-primary'"
        :disabled="busy"
        :aria-label="recording ? 'Stop recording' : `Record “${line.text}”`"
        @click="recording ? voices.stop() : voices.record(line.id)"
      >
        <span v-if="recording" class="font-mono text-sm" aria-hidden="true">
          {{ voices.seconds }}s
        </span>
        <span v-else-if="saving" class="loading loading-spinner loading-sm" />
        <Icon v-else name="kind-icon:microphone" class="size-6" />
      </button>
    </div>

    <p v-if="recording" class="text-sm font-semibold" role="status">
      Recording. Tap again to stop and keep it.
      <button type="button" class="link ml-2" @click="voices.stop(false)">
        Throw it away
      </button>
    </p>

    <div
      v-if="unsent && !saving"
      class="flex flex-wrap items-center gap-2 text-sm"
      role="alert"
    >
      This take is only on this device so far.
      <button
        type="button"
        class="btn btn-warning btn-xs"
        @click="voices.sendAgain(line.id)"
      >
        Save it again
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <button
        v-for="(sample, index) in line.samples"
        :key="sample"
        type="button"
        class="btn btn-outline btn-sm"
        :aria-pressed="voices.playing === sample"
        @click="voices.play(sample)"
      >
        {{ voices.playing === sample ? 'Stop' : 'In the game now' }}
        <template v-if="line.samples.length > 1">{{ index + 1 }}</template>
      </button>
      <span
        v-for="(take, index) in takes"
        :key="take.file"
        class="join"
        :class="voices.willBeUsed(line, take) ? '' : 'opacity-60'"
      >
        <button
          type="button"
          class="btn btn-success btn-sm join-item"
          :aria-pressed="voices.playing === takeUrl(take)"
          @click="voices.play(takeUrl(take))"
        >
          {{
            voices.playing === takeUrl(take)
              ? 'Stop'
              : `You, take ${takes.length - index}`
          }}
        </button>
        <button
          type="button"
          class="btn btn-outline btn-sm join-item"
          :aria-label="
            sure === take.file
              ? 'Yes, delete this take'
              : `Delete take ${takes.length - index}`
          "
          @click="remove(take)"
          @blur="sure = ''"
        >
          <template v-if="sure === take.file">Delete?</template>
          <Icon v-else name="kind-icon:trash" class="size-4" />
        </button>
      </span>
    </div>
    <p v-if="takes.length > wanted" class="text-xs opacity-70">
      The newest {{ wanted > 1 ? `${wanted} are` : 'one is' }} used. Delete a
      take to fall back to the one before.
    </p>
  </li>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { takeUrl, useNamVoiceStore } from '~/stores/namVoiceStore'
import type { VoiceLine } from '~/stores/namVoiceStore'
import type { HumanTake } from '~/utils/kindBand/nam/takes'

const props = defineProps<{ line: VoiceLine }>()

const voices = useNamVoiceStore()
const sure = ref('')
const takes = computed(() => voices.takes[props.line.id] ?? [])
const wanted = computed(() => voices.readings(props.line))
const recording = computed(() => voices.recordingId === props.line.id)
const saving = computed(() => Boolean(voices.saving[props.line.id]))
const unsent = computed(() => Boolean(voices.unsent[props.line.id]))
const busy = computed(() => voices.starting || saving.value)
const loudness = computed(() => {
  const { hush } = props.line
  if (hush >= 0.9) return 'Whisper'
  if (hush >= 0.5) return 'Hushed'
  if (hush > 0.15) return 'Losing the whisper'
  return 'Out loud'
})

function remove(take: HumanTake) {
  if (sure.value !== take.file) {
    sure.value = take.file
    return
  }
  sure.value = ''
  void voices.remove(take)
}
</script>
