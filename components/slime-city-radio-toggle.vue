<template>
  <div class="sc-radio" data-testid="slime-radio-toggle">
    <button
      type="button"
      class="sc-radio-dial"
      :class="{ on: Boolean(station), off: unavailable }"
      :aria-pressed="Boolean(station)"
      :aria-label="dialLabel"
      :title="dialTitle"
      data-testid="slime-radio-dial"
      @click="sound.nextStation()"
    >
      <Icon name="kind-icon:boombox" class="sc-radio-icon" />
      <span class="sc-radio-word">{{ station ? station.dial : 'RADIO' }}</span>
    </button>
    <button
      v-if="station && !unavailable"
      type="button"
      class="sc-radio-skip"
      aria-label="Next on the radio"
      title="Next on the radio"
      data-testid="slime-radio-skip"
      @click="sound.skipRadio()"
    >
      <Icon name="kind-icon:skip-next" class="sc-radio-icon" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSlimeCitySoundStore } from '~/stores/slimeCitySound'

const sound = useSlimeCitySoundStore()

const station = computed(
  () =>
    sound.radioStations.find((item) => item.id === sound.radioStation) ?? null,
)
const unavailable = computed(() => sound.radioStatus === 'unavailable')

const nowLine = computed(() => {
  const entry = sound.nowPlaying
  return entry ? `${entry.title} · ${entry.artist}` : ''
})

const dialLabel = computed(() => {
  if (unavailable.value) return 'Slime City Radio is unavailable'
  if (!station.value) return 'Turn on Slime City Radio'
  return `${station.value.name}, ${station.value.dial}${
    nowLine.value ? `, now playing ${nowLine.value}` : ''
  }. Tap for the next station.`
})

const dialTitle = computed(() => {
  if (unavailable.value) return 'Radio needs a signed-in account'
  if (!station.value) return 'Radio off: tap to tune in'
  return `${station.value.name} ${station.value.dial}${
    nowLine.value ? `\nNow: ${nowLine.value}` : ''
  }\nTap for the next station`
})
</script>

<style scoped>
.sc-radio {
  display: inline-flex;
  align-items: stretch;
  gap: 0.2rem;
}
.sc-radio-dial,
.sc-radio-skip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  min-height: 2rem;
  padding: 0.35rem 0.55rem;
  border: 1px solid #a6aac055;
  border-radius: 0.3rem;
  background: #161b26;
  color: #a6aac0;
  font-size: 0.6rem;
  font-weight: 850;
  letter-spacing: 0.08em;
  white-space: nowrap;
}
.sc-radio-dial.on,
.sc-radio-skip {
  border-color: #ff7ad977;
  background: #2a1626;
  color: #ffb3ec;
}
.sc-radio-dial.off {
  opacity: 0.6;
}
.sc-radio-skip {
  padding-inline: 0.4rem;
}
.sc-radio-icon {
  width: 1rem;
  height: 1rem;
}
@container (max-width: 760px) {
  .sc-radio-word {
    display: none;
  }
}
</style>
