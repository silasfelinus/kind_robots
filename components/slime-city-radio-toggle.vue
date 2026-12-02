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
    <Teleport to="body">
      <Transition name="sc-now">
        <div
          v-if="card"
          :key="card.seq"
          class="sc-now-playing"
          role="status"
          aria-live="polite"
          data-testid="slime-radio-now-playing"
        >
          <Icon name="kind-icon:boombox" class="sc-now-icon" />
          <div class="sc-now-text">
            <p class="sc-now-heading">
              {{ card.kind === 'off' ? 'Radio off' : 'Now playing' }}:
              {{ card.station }}
            </p>
            <p class="sc-now-line">
              <span class="sc-now-key">Channel:</span> {{ card.channel }}
            </p>
            <p class="sc-now-line">
              <span class="sc-now-key">{{ card.label }}:</span>
              <strong>{{ card.title }}</strong>
              <span v-if="card.artist" class="sc-now-artist">
                · {{ card.artist }}</span
              >
            </p>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { useSlimeCitySoundStore } from '~/stores/slimeCitySound'
import type { RadioAnnouncement } from '~/utils/slimeCity/radio/tuner'

const sound = useSlimeCitySoundStore()

/** Silas, 2026-12-01 PT: picking a channel shows a temporary now-playing card. */
const NOW_PLAYING_MS = 5000
const card = ref<RadioAnnouncement | null>(null)
let cardTimer: ReturnType<typeof setTimeout> | null = null
watch(
  () => sound.announcement,
  (next) => {
    if (!next) return
    card.value = next
    if (cardTimer) clearTimeout(cardTimer)
    cardTimer = setTimeout(() => {
      card.value = null
    }, NOW_PLAYING_MS)
  },
)
onUnmounted(() => {
  if (cardTimer) clearTimeout(cardTimer)
})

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
.sc-now-playing {
  position: fixed;
  top: calc(env(safe-area-inset-top, 0px) + 4.25rem);
  left: 50%;
  z-index: 80;
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  width: max-content;
  max-width: min(32rem, calc(100vw - 2rem));
  padding: 0.6rem 0.85rem;
  border: 1px solid #ff7ad9aa;
  border-radius: 0.5rem;
  background: #1a0f1acc;
  color: #ffe6f8;
  box-shadow:
    0 0 0 1px #00000088,
    0 10px 30px #000000aa,
    0 0 24px #ff7ad944;
  backdrop-filter: blur(6px);
  transform: translateX(-50%);
  pointer-events: none;
}
.sc-now-icon {
  flex: none;
  width: 1.5rem;
  height: 1.5rem;
  margin-top: 0.1rem;
  color: #ff7ad9;
}
.sc-now-text {
  min-width: 0;
}
.sc-now-text p {
  margin: 0;
  overflow-wrap: anywhere;
}
.sc-now-heading {
  font-size: 0.62rem;
  font-weight: 900;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #c3ff55;
}
.sc-now-line {
  font-size: 0.8rem;
  line-height: 1.3;
}
.sc-now-key {
  color: #ffb3ec;
  font-weight: 700;
}
.sc-now-artist {
  color: #d8c3d3;
}
.sc-now-enter-active,
.sc-now-leave-active {
  transition:
    opacity 0.25s ease,
    transform 0.25s ease;
}
.sc-now-enter-from,
.sc-now-leave-to {
  opacity: 0;
  transform: translate(-50%, -0.5rem);
}
@media (prefers-reduced-motion: reduce) {
  .sc-now-enter-active,
  .sc-now-leave-active {
    transition: opacity 0.15s linear;
  }
  .sc-now-enter-from,
  .sc-now-leave-to {
    transform: translateX(-50%);
  }
}
@container (max-width: 760px) {
  .sc-radio-word {
    display: none;
  }
}
</style>
