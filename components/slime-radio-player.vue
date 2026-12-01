<template>
  <div
    class="flex flex-col gap-2 rounded-2xl border border-base-300 bg-base-100 p-2"
  >
    <div class="flex flex-wrap items-center gap-2 text-xs">
      <span
        class="badge"
        :class="{
          'badge-success': entry.audioStatus === 'DONE',
          'badge-warning': ['PENDING', 'RUNNING'].includes(entry.audioStatus),
          'badge-error': entry.audioStatus === 'FAILED',
          'badge-ghost': entry.audioStatus === 'NONE',
        }"
        data-testid="slime-radio-audio-status"
      >
        {{ statusLabel }}
      </span>
      <span v-if="entry.audioJobId" class="opacity-70">
        ArtJob #{{ entry.audioJobId }}
      </span>
      <span v-if="duration" class="opacity-70">{{ duration }}</span>
      <button
        type="button"
        class="btn btn-primary btn-xs ml-auto"
        :disabled="busy"
        data-testid="slime-radio-render"
        @click="radio.render(entry.id, entry.audioStatus !== 'NONE')"
      >
        <span v-if="busy" class="loading loading-spinner loading-xs" />
        {{ renderLabel }}
      </button>
    </div>
    <p v-if="entry.audioError" class="text-xs text-error">
      {{ entry.audioError }}
    </p>
    <audio
      v-if="src"
      ref="player"
      :src="src"
      controls
      preload="metadata"
      class="w-full"
      @play="radio.nowPlayingId = entry.id"
      @ended="onEnded"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import {
  useSlimeCityRadioStore,
  type RadioEntry,
} from '~/stores/slimeCityRadioStore'

const props = defineProps<{ entry: RadioEntry; autoplay?: boolean }>()
const radio = useSlimeCityRadioStore()
const src = ref<string | null>(null)
const player = ref<HTMLAudioElement | null>(null)

const busy = computed(
  () =>
    Boolean(radio.rendering[props.entry.id]) ||
    (props.entry.kind === 'segment' && props.entry.audioStatus === 'RUNNING'),
)
const statusLabel = computed(() => {
  const status = props.entry.audioStatus
  if (status === 'DONE') return 'Audio ready'
  if (status === 'PENDING') return 'Queued on ACE-Step'
  if (status === 'RUNNING') {
    return props.entry.kind === 'song' ? 'Rendering' : 'Voicing'
  }
  if (status === 'FAILED') return 'Failed'
  return 'No audio yet'
})
const renderLabel = computed(() => {
  const verb = props.entry.kind === 'song' ? 'Render song' : 'Voice segment'
  return props.entry.audioStatus === 'NONE' ? verb : `Re-${verb.toLowerCase()}`
})
const duration = computed(() => {
  const seconds =
    props.entry.kind === 'segment'
      ? radio.segmentDurations[props.entry.id]
      : 'durationSec' in props.entry.doc
        ? props.entry.doc.durationSec
        : null
  if (!seconds) return ''
  const whole = Math.round(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
})

async function hydrate() {
  src.value = await radio.audioUrl(props.entry.id)
  if (src.value && props.autoplay) {
    await nextTick()
    player.value?.play().catch(() => {})
  }
}

function onEnded() {
  if (!radio.stationMode) return
  const next = radio.nextInPlaylist(props.entry.id)
  if (next) radio.selectedId = next.id
}

watch(
  () => [props.entry.id, props.entry.audioStatus, props.entry.audioUpdatedAt],
  hydrate,
  { immediate: true },
)
</script>
