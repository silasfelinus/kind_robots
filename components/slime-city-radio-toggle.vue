<template>
  <div class="sc-radio" data-testid="slime-radio-toggle">
    <button
      v-if="standalone"
      ref="dialButton"
      type="button"
      class="sc-radio-dial"
      :class="{ on: sound.sound, off: !sound.sound, glyph: header }"
      :aria-expanded="open"
      aria-haspopup="dialog"
      :aria-label="dialLabel"
      :title="dialTitle"
      data-testid="slime-radio-dial"
      @click="togglePanel"
    >
      <Icon
        :name="sound.sound ? 'kind-icon:volume-high' : 'kind-icon:volume'"
        class="sc-radio-icon"
      />
      <span v-if="!header" class="sc-radio-word">{{
        sound.sound ? 'AUDIO' : 'MUTED'
      }}</span>
    </button>
    <Teleport to="body">
      <div
        v-if="standalone && open"
        class="sc-radio-scrim"
        aria-hidden="true"
        @click="open = false"
      />
      <div
        v-if="standalone && open"
        class="sc-radio-panel"
        :style="panelStyle"
        role="dialog"
        aria-label="Slime City audio and radio settings"
        data-testid="slime-radio-panel"
        @keydown.esc="closePanel"
      >
        <p class="sc-radio-panel-heading">Audio &amp; Radio</p>
        <SlimeCitySoundToggle />
        <p v-if="sound.nowPlaying && station" class="sc-radio-panel-now">
          <strong>{{ sound.nowPlaying.title }}</strong>
          · {{ sound.nowPlaying.artist }}
        </p>
        <div v-if="station" class="sc-radio-panel-row">
          <button
            type="button"
            data-testid="slime-radio-skip"
            @click="sound.skipRadio()"
          >
            <Icon name="kind-icon:skip-next" class="sc-radio-icon" />
            SKIP
          </button>
          <button
            type="button"
            data-testid="slime-radio-stop"
            @click="tune(null, 'off')"
          >
            <Icon name="kind-icon:stop" class="sc-radio-icon" />
            STOP
          </button>
        </div>
        <ul class="sc-radio-panel-list">
          <li>
            <button
              type="button"
              :aria-pressed="sound.radioIdle === 'off'"
              data-testid="slime-radio-off"
              @click="tune(null, 'off')"
            >
              <span class="sc-radio-panel-dial">OFF</span>
              Radio and music off
            </button>
          </li>
          <li>
            <button
              type="button"
              :aria-pressed="sound.radioIdle === 'chiptunes'"
              data-testid="slime-radio-chiptunes"
              @click="tune(null, 'chiptunes')"
            >
              <span class="sc-radio-panel-dial">CHIPTUNES</span>
              The Slime City loops
            </button>
          </li>
          <li v-for="item in onAir" :key="item.id">
            <button
              type="button"
              :aria-pressed="sound.radioStation === item.id"
              :title="item.tagline"
              :data-testid="`slime-radio-station-${item.id}`"
              @click="tune(item.id)"
            >
              <span class="sc-radio-panel-dial">{{ item.dial }}</span>
              {{ item.name }}
            </button>
          </li>
        </ul>
        <p v-if="unavailable" class="sc-radio-panel-note" role="status">
          Slime City Radio is off the air right now.
        </p>
        <p v-else-if="loading" class="sc-radio-panel-note" role="status">
          Tuning in…
        </p>
      </div>
    </Teleport>
    <Teleport to="body">
      <Transition name="sc-now">
        <div
          v-if="card"
          :key="card.seq"
          class="sc-now-playing"
          :style="cardStyle"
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
              <span class="sc-now-key">{{ card.label }}:&nbsp;</span>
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
import { useSlimeCityInstallStore } from '~/stores/slimeCityInstall'
import {
  isSlimeCityAppLaunch,
  isSlimeCityInstallRoute,
} from '~/utils/slimeCity/installIdentity'
import { useSlimeCitySoundStore } from '~/stores/slimeCitySound'
import type {
  RadioAnnouncement,
  RadioIdle,
} from '~/utils/slimeCity/radio/tuner'

/** `header`: a bare icon in the site header's right-hand cluster (Silas,
 * 2026-12-07 PT: "Icons for settings and radio should be with the other icons
 * for login ... on top right"). */
const props = withDefaults(defineProps<{ header?: boolean }>(), {
  header: false,
})
const header = computed(() => props.header)
const sound = useSlimeCitySoundStore()
const route = useRoute()
const install = useSlimeCityInstallStore()
const standalone = computed(
  () =>
    isSlimeCityInstallRoute(route.path) &&
    (install.active || isSlimeCityAppLaunch(route.path, route.query.app)),
)

/** Silas, 2026-12-01 PT: picking a channel shows a temporary now-playing card. */
const NOW_PLAYING_MS = 5000
const dialButton = ref<HTMLButtonElement | null>(null)
const card = ref<RadioAnnouncement | null>(null)
const cardStyle = ref<Record<string, string>>({})
let cardTimer: ReturnType<typeof setTimeout> | null = null

function belowTabs(): number | null {
  const bar = dialButton.value?.closest('.sc-tabs') ?? dialButton.value
  const rect = bar?.getBoundingClientRect()
  return rect ? Math.round(rect.bottom + 8) : null
}

watch(
  () => sound.announcement,
  (next) => {
    if (!next) return
    const top = belowTabs()
    cardStyle.value = top === null ? {} : { top: `${top}px` }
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

const open = ref(false)
const loading = ref(false)
const panelStyle = ref<Record<string, string>>({})

const onAir = computed(() =>
  sound.radioStations.filter((item) =>
    sound.radioEntries.some((entry) => entry.station === item.id),
  ),
)

function placePanel(): void {
  const rect = dialButton.value?.getBoundingClientRect()
  if (!rect) return
  const top = belowTabs() ?? Math.round(rect.bottom + 6)
  const width = Math.min(288, window.innerWidth - 16)
  const left = Math.min(
    Math.max(8, rect.right - width),
    window.innerWidth - width - 8,
  )
  panelStyle.value = {
    top: `${top}px`,
    left: `${Math.round(left)}px`,
    width: `${width}px`,
  }
}

async function togglePanel(): Promise<void> {
  if (open.value) {
    open.value = false
    return
  }
  placePanel()
  open.value = true
  loading.value = true
  await sound.openRadio()
  loading.value = false
}

function closePanel(): void {
  open.value = false
  dialButton.value?.focus()
}

function tune(id: string | null, idle: RadioIdle = 'chiptunes'): void {
  sound.tuneRadio(id, idle)
  open.value = false
}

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
  const state = sound.sound ? 'sound on' : 'muted'
  const channel = station.value ? `, ${station.value.name}` : ''
  return `Open Slime City audio and radio settings: ${state}${channel}`
})

const dialTitle = computed(() => {
  const state = sound.sound ? 'Sound on' : 'Muted'
  if (unavailable.value) return `${state} · Audio and radio settings`
  if (!station.value) return `${state} · Tap for audio and stations`
  return `${state} · ${station.value.name} ${station.value.dial}${
    nowLine.value ? `\nNow: ${nowLine.value}` : ''
  }\nTap for audio, stations, skip and stop`
})
</script>

<style scoped>
.sc-radio {
  display: inline-flex;
  align-items: stretch;
  gap: 0.2rem;
}
.sc-radio-dial {
  flex: 1 1 auto;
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
.sc-radio-dial.on {
  border-color: #7ba74a77;
  background: #19271c;
  color: #dfff93;
}
.sc-radio-dial.off {
  opacity: 0.6;
}
.sc-radio-dial.glyph {
  width: 2.25rem;
  height: 2.25rem;
  min-height: 0;
  padding: 0;
  border: 0;
  border-radius: 0.75rem;
  background: transparent;
  color: var(--color-base-content);
  opacity: 1;
  transition: color 0.15s ease;
}
.sc-radio-dial.glyph.off {
  opacity: 0.55;
}
.sc-radio-dial.glyph:hover,
.sc-radio-dial.glyph[aria-expanded='true'] {
  color: var(--color-primary);
}
.sc-radio-dial.glyph .sc-radio-icon {
  width: 1.25rem;
  height: 1.25rem;
}
@media (min-width: 1280px) {
  .sc-radio-dial.glyph {
    width: 3rem;
    height: 3rem;
  }
  .sc-radio-dial.glyph .sc-radio-icon {
    width: 1.5rem;
    height: 1.5rem;
  }
}
.sc-radio-scrim {
  position: fixed;
  inset: 0;
  z-index: 85;
}
.sc-radio-panel {
  position: fixed;
  z-index: 86;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  max-height: min(70vh, 26rem);
  overflow-y: auto;
  padding: 0.65rem;
  border: 1px solid #ff7ad9aa;
  border-radius: 0.5rem;
  background: #1a0f1af2;
  color: #ffe6f8;
  box-shadow:
    0 0 0 1px #00000088,
    0 12px 32px #000000cc;
}
.sc-radio-panel p {
  margin: 0;
}
.sc-radio-panel-heading {
  font-size: 0.62rem;
  font-weight: 900;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #c3ff55;
}
.sc-radio-panel-now,
.sc-radio-panel-note {
  font-size: 0.75rem;
  line-height: 1.3;
  color: #d8c3d3;
  overflow-wrap: anywhere;
}
.sc-radio-panel-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.35rem;
}
.sc-radio-panel button {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  width: 100%;
  min-height: 2.3rem;
  padding: 0.4rem 0.6rem;
  border: 1px solid #ff7ad955;
  border-radius: 0.35rem;
  background: #241629;
  color: #ffe6f8;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-align: left;
}
.sc-radio-panel :deep(.sc-sound-word) {
  display: inline;
}
.sc-radio-panel-row button {
  justify-content: center;
  letter-spacing: 0.1em;
}
.sc-radio-panel button[aria-pressed='true'] {
  border-color: #d5ff22;
  background: #3a2a12;
  color: #f4ffc2;
}
.sc-radio-panel-list {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.sc-radio-panel-dial {
  flex: none;
  min-width: 4.6rem;
  color: #ff7ad9;
  font-size: 0.62rem;
  letter-spacing: 0.06em;
}
.sc-radio-icon {
  width: 1rem;
  height: 1rem;
}
.sc-now-playing,
.sc-radio-panel {
  font-family: system-ui, sans-serif;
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
@container (max-width: 600px) {
  .sc-radio-dial {
    min-width: 0;
    padding-inline: 0.3rem;
  }
}
</style>
