<template>
  <div class="kind-radio" data-testid="kind-radio">
    <button
      ref="dialButton"
      type="button"
      class="btn btn-ghost btn-sm min-w-8 shrink-0 rounded-xl border border-base-300 px-1 xl:h-12 xl:min-w-12"
      :class="
        radio.listening
          ? 'border-primary bg-primary/15 text-primary'
          : 'bg-base-100'
      "
      :disabled="!dialReady"
      :data-radio-ready="dialReady"
      :aria-expanded="radio.panelOpen"
      aria-haspopup="dialog"
      :aria-label="dialLabel"
      :title="dialLabel"
      data-testid="kind-radio-dial"
      @click="togglePanel"
    >
      <Icon
        :name="
          slimePage
            ? sound.sound
              ? 'kind-icon:volume-high'
              : 'kind-icon:volume'
            : 'kind-icon:boombox'
        "
        class="kr-header-tool-art h-5 w-5 xl:h-7 xl:w-7"
        :class="{ 'kind-radio-pulse': radio.listening }"
      />
    </button>

    <Teleport to="#teleports">
      <div
        v-if="radio.panelOpen"
        class="fixed inset-0 z-[60]"
        aria-hidden="true"
        @click="radio.panelOpen = false"
      />
      <section
        v-if="radio.panelOpen"
        class="kind-radio-panel fixed z-[61] flex flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl"
        :style="panelStyle"
        role="dialog"
        aria-label="Kind Radio"
        data-testid="kind-radio-panel"
        @keydown.esc="closePanel"
      >
        <header
          class="kr-hero relative flex shrink-0 items-end gap-3 overflow-hidden border-b border-base-300 p-3"
          :class="{ 'kr-hero-art': tunedArt }"
          data-testid="kind-radio-hero"
        >
          <img
            v-if="tunedArt"
            :src="tunedArt"
            alt=""
            class="kr-hero-image absolute inset-0 h-full w-full object-cover"
            data-testid="kind-radio-hero-art"
          />
          <div
            class="kind-radio-tile relative h-20 w-20 shrink-0 overflow-hidden text-xs shadow-lg"
            :data-family="radio.tuned?.family"
          >
            <img
              v-if="tunedArt"
              :src="tunedArt"
              alt=""
              class="absolute inset-0 h-full w-full object-cover"
            />
            <span v-else>{{ radio.tuned?.dial }}</span>
          </div>
          <div class="relative min-w-0 flex-1">
            <p class="text-xs font-bold uppercase tracking-widest opacity-75">
              Kind Radio · {{ radio.tuned?.dial }} · {{ statusLine }}
            </p>
            <p
              class="truncate text-lg font-black"
              data-testid="kind-radio-tuned"
            >
              {{ radio.tuned?.name }}
            </p>
            <p class="truncate text-sm opacity-90">
              {{ nowLine }}
            </p>
          </div>
          <div class="relative flex shrink-0 items-center gap-1">
            <button
              type="button"
              class="btn btn-circle btn-primary btn-sm"
              :aria-label="radio.listening ? 'Pause' : 'Play'"
              data-testid="kind-radio-play"
              @click="togglePlayback"
            >
              <Icon
                :name="radio.listening ? 'kind-icon:pause' : 'kind-icon:play'"
                class="h-4 w-4"
              />
            </button>
            <button
              v-if="radio.tuned?.source === 'generated'"
              type="button"
              class="btn btn-circle btn-ghost btn-sm"
              aria-label="Skip"
              data-testid="kind-radio-skip"
              :disabled="!radio.listening"
              @click="radio.skip()"
            >
              <Icon name="kind-icon:skip-next" class="h-4 w-4" />
            </button>
          </div>
        </header>

        <div
          class="flex shrink-0 flex-wrap items-center gap-2 border-b border-base-300 px-3 py-2 text-xs"
        >
          <span class="opacity-70">
            This page: <strong>{{ radio.localFamily?.name }}</strong>
          </span>
          <button
            type="button"
            class="btn btn-xs rounded-xl"
            :class="pinnedHere ? 'btn-primary' : 'btn-ghost border-base-300'"
            :aria-pressed="pinnedHere"
            data-testid="kind-radio-pin"
            @click="radio.pinEverywhere(pinnedHere ? null : radio.tunedId)"
          >
            <Icon name="kind-icon:pin" class="h-3 w-3" />
            {{ pinnedHere ? 'Playing everywhere' : 'Play everywhere' }}
          </button>
          <label class="ml-auto flex items-center gap-1">
            <Icon name="kind-icon:volume-high" class="h-3 w-3 opacity-70" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              class="range range-xs w-20"
              aria-label="Radio volume"
              :value="radio.prefs.volume"
              @input="onVolume"
            />
          </label>
        </div>

        <div
          v-if="slimePage"
          class="flex shrink-0 flex-wrap items-center gap-2 border-b border-base-300 px-3 py-2"
          data-testid="kind-radio-slime-controls"
        >
          <SlimeCitySoundToggle />
          <button
            type="button"
            class="btn btn-xs"
            :aria-pressed="sound.radioIdle === 'chiptunes'"
            data-testid="kind-radio-slime-chiptunes"
            @click="sound.tuneRadio(null, 'chiptunes')"
          >
            Chiptunes
          </button>
          <button
            type="button"
            class="btn btn-xs"
            :aria-pressed="sound.radioIdle === 'off'"
            data-testid="kind-radio-slime-off"
            @click="sound.tuneRadio(null, 'off')"
          >
            Off
          </button>
          <button
            type="button"
            class="btn btn-xs"
            :aria-pressed="sound.effects"
            @click="sound.setEffects(!sound.effects)"
          >
            Effects {{ sound.effects ? 'on' : 'off' }}
          </button>
        </div>

        <p
          v-if="notice"
          class="border-b border-base-300 bg-warning/15 px-3 py-2 text-xs"
          role="status"
          data-testid="kind-radio-notice"
        >
          {{ notice }}
        </p>

        <div class="kr-scroll @container min-h-0 flex-1 overflow-y-auto p-2">
          <details
            v-for="group in radio.families"
            :key="group.family.id"
            class="group mb-2 rounded-2xl border border-base-300 bg-base-200/40"
            :open="group.local || openFamily === group.family.id"
            :data-testid="`kind-radio-family-${group.family.id}`"
          >
            <summary
              class="kr-world kind-radio-tile relative flex min-h-20 cursor-pointer list-none items-end gap-2 overflow-hidden rounded-2xl px-3 py-2 text-left"
              :data-family="group.family.id"
              :data-testid="`kind-radio-world-${group.family.id}`"
            >
              <img
                v-if="radio.worldArt(group.family.id)"
                :src="radio.worldArt(group.family.id)"
                alt=""
                loading="lazy"
                class="absolute inset-0 h-full w-full object-cover"
              />
              <span
                class="kr-world-shade absolute inset-0"
                aria-hidden="true"
              />
              <span class="relative min-w-0 flex-1">
                <span class="block text-lg font-black leading-tight">
                  {{ group.family.name }}
                </span>
                <span class="block truncate text-xs font-semibold opacity-90">
                  {{ group.family.blurb }}
                </span>
              </span>
              <span
                v-if="group.local"
                class="kr-chip relative shrink-0 rounded-full px-2 py-0.5 text-xs font-bold"
              >
                this page
              </span>
              <span
                class="kr-chip relative shrink-0 rounded-full px-2 py-0.5 text-xs font-bold"
              >
                {{ group.stations.length }}
              </span>
            </summary>
            <ul class="grid grid-cols-2 gap-2 p-2 @md:grid-cols-3">
              <li v-for="station in group.stations" :key="station.id">
                <button
                  type="button"
                  class="kr-card kind-radio-tile relative block aspect-square w-full overflow-hidden rounded-2xl p-0 text-left transition disabled:cursor-not-allowed"
                  :class="{
                    'kr-card-on':
                      station.id === radio.tunedId && radio.listening,
                    'kr-card-soon': comingSoon(station.id),
                  }"
                  :data-family="station.family"
                  :disabled="comingSoon(station.id)"
                  :aria-pressed="
                    station.id === radio.tunedId && radio.listening
                  "
                  :aria-label="`${station.name}: ${station.tagline} ${stationNote(station.id, station.host)}`"
                  :title="station.sound"
                  :data-testid="`kind-radio-station-${station.id}`"
                  @click="tuneStation(station.id)"
                >
                  <img
                    v-if="radio.stationArt(station.id)"
                    :src="radio.stationArt(station.id)"
                    alt=""
                    loading="lazy"
                    class="absolute inset-0 h-full w-full object-cover"
                    :data-testid="`kind-radio-art-${station.id}`"
                  />
                  <span
                    v-else
                    class="absolute inset-0 grid place-items-center text-xl font-black opacity-80"
                    aria-hidden="true"
                  >
                    <Icon
                      v-if="station.source === 'spotify'"
                      name="kind-icon:spotify"
                      class="h-10 w-10"
                    />
                    <span v-else>{{ station.dial }}</span>
                  </span>
                  <span
                    class="kr-card-shade absolute inset-0"
                    aria-hidden="true"
                  />
                  <span
                    class="kr-chip absolute left-2 top-2 rounded-full px-2 py-0.5 text-[0.6rem] font-black"
                  >
                    {{ station.dial }}
                  </span>
                  <Icon
                    v-if="radio.pinnedId === station.id"
                    name="kind-icon:pin"
                    class="kr-chip absolute right-2 top-2 h-5 w-5 rounded-full p-0.5"
                  />
                  <span class="absolute inset-x-0 bottom-0 p-2">
                    <span
                      class="block truncate text-sm font-black leading-tight"
                    >
                      {{ station.name }}
                    </span>
                    <span class="block truncate text-[0.65rem] opacity-90">
                      {{
                        radio.entriesLoaded
                          ? radioReadinessLabel(
                              radio.stationReadiness[station.id],
                            )
                          : station.tagline
                      }}
                    </span>
                    <span
                      v-if="
                        radio.entriesLoaded && station.source === 'generated'
                      "
                      class="block text-[0.6rem] opacity-90"
                      :title="stationNote(station.id, station.host)"
                    >
                      {{ radio.stationReadiness[station.id]?.songs ?? 0 }}/8
                      songs ·
                      {{ radio.stationReadiness[station.id]?.segments ?? 0 }}/4
                      scenes
                    </span>
                  </span>
                </button>
              </li>
            </ul>
          </details>
        </div>
      </section>
    </Teleport>

    <Teleport to="#teleports">
      <aside
        v-if="radio.spotifyActive && radio.spotifyCard"
        class="kind-radio-spotify fixed bottom-3 right-3 z-[59] overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl"
        aria-label="Spotify player"
        data-testid="kind-radio-spotify"
      >
        <div class="flex items-center gap-2 px-2 py-1 text-xs">
          <Icon name="kind-icon:spotify" class="h-4 w-4 text-success" />
          <span class="min-w-0 flex-1 truncate font-bold">
            {{ radio.tuned?.name }}
          </span>
          <a
            :href="radio.spotifyCard.openUrl"
            target="_blank"
            rel="noopener"
            class="link link-hover opacity-70"
          >
            Open
          </a>
          <button
            type="button"
            class="btn btn-ghost btn-xs"
            aria-label="Close the Spotify player"
            data-testid="kind-radio-spotify-close"
            @click="radio.stop()"
          >
            ✕
          </button>
        </div>
        <iframe
          :src="radio.spotifyCard.embedUrl"
          title="Kind Robots on Spotify"
          class="block w-full"
          height="152"
          loading="lazy"
          allow="
            autoplay;
            clipboard-write;
            encrypted-media;
            fullscreen;
            picture-in-picture;
          "
        />
      </aside>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useKindRadioStore } from '~/stores/kindRadioStore'
import { useSlimeCitySoundStore } from '~/stores/slimeCitySound'
import { radioReadinessLabel } from '~/utils/kindRadio/readiness'

const radio = useKindRadioStore()
const route = useRoute()
const sound = useSlimeCitySoundStore()
const slimePage = computed(() =>
  ['/play/slime-city', '/play/slime-city-pvp', '/admin/slime-city'].includes(
    route.path.replace(/\/+$/, ''),
  ),
)
const dialButton = ref<HTMLButtonElement | null>(null)
const dialReady = ref(false)
const panelStyle = ref<Record<string, string>>({})
const openFamily = ref<string | null>(null)

onMounted(() => {
  radio.initialize()
  radio.followRoute(route.path, route.query)
  dialReady.value = true
})

watch(
  () => route.fullPath,
  () => radio.followRoute(route.path, route.query),
)

const tunedArt = computed(() => radio.stationArt(radio.tunedId))

const pinnedHere = computed(
  () => radio.pinnedId !== null && radio.pinnedId === radio.tunedId,
)

const statusLine = computed(() => {
  if (radio.spotifyActive) return 'on Spotify'
  switch (radio.status) {
    case 'playing':
      return radio.stationReadiness[radio.tunedId]?.state === 'ready'
        ? 'on the air'
        : 'preview rotation'
    case 'loading':
      return 'tuning in'
    case 'paused':
      return 'paused'
    default:
      return 'ready'
  }
})

const nowLine = computed(() => {
  const entry = radio.nowPlaying
  if (entry) return `${entry.title}${entry.artist ? ` · ${entry.artist}` : ''}`
  return radio.tuned?.tagline ?? ''
})

const notice = computed(() => {
  if (radio.status === 'empty') {
    return `${radio.tuned?.name ?? 'This station'} is still in the studio. Try another station.`
  }
  if (radio.status === 'error') {
    return 'The signal dropped. Press play to try again.'
  }
  return ''
})

const dialLabel = computed(() => {
  const name = radio.tuned?.name ?? 'Kind Radio'
  const entry = radio.nowPlaying
  if (radio.listening) {
    return entry
      ? `Kind Radio: ${name}, now playing ${entry.title}`
      : `Kind Radio: ${name}`
  }
  return `Kind Radio: tuned to ${name}. Open the station list`
})

function tuneStation(stationId: string): void {
  if (slimePage.value) sound.tuneRadio(stationId)
  else radio.tune(stationId)
}

function togglePlayback(): void {
  if (slimePage.value && !radio.listening) {
    sound.setSound(true)
    sound.setMusic(true)
  }
  radio.togglePlay()
}

function comingSoon(stationId: string): boolean {
  return radio.entriesLoaded && !radio.onAir.has(stationId)
}

function stationNote(stationId: string, host: string): string {
  const readiness = radio.stationReadiness[stationId]
  if (!radio.entriesLoaded || !readiness) return `Host: ${host}`
  const label = radioReadinessLabel(readiness)
  if (readiness.state === 'embed') return label
  return `${label}: ${readiness.songs}/8 songs, ${readiness.segments}/4 scenes, ${readiness.formats}/3 segment formats. Host: ${host}`
}

function placePanel(): void {
  const rect = dialButton.value?.getBoundingClientRect()
  if (!rect) return
  const width = Math.min(560, window.innerWidth - 16)
  const left = Math.min(
    Math.max(8, rect.right - width),
    window.innerWidth - width - 8,
  )
  const top = Math.round(rect.bottom + 6)
  panelStyle.value = {
    top: `${top}px`,
    left: `${Math.round(left)}px`,
    width: `${width}px`,
    maxHeight: `${Math.max(240, window.innerHeight - top - 12)}px`,
  }
}

function togglePanel(): void {
  if (radio.panelOpen) {
    radio.panelOpen = false
    return
  }
  placePanel()
  radio.panelOpen = true
  void radio.refreshEntries()
  void radio.loadArt(true)
}

function closePanel(): void {
  radio.panelOpen = false
  dialButton.value?.focus()
}

function onVolume(event: Event): void {
  radio.setVolume(Number((event.target as HTMLInputElement).value))
}
</script>

<style scoped>
.kr-hero {
  background: var(--color-base-200);
}
.kr-hero-art {
  color: #fff;
  min-height: 8.5rem;
}
.kr-hero-image {
  filter: blur(2px) saturate(1.15);
  transform: scale(1.08);
}
.kr-hero-art::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgb(0 0 0 / 0.15) 0%,
    rgb(0 0 0 / 0.7) 100%
  );
}
.kr-hero-art > * {
  z-index: 1;
}
.kr-hero-art :deep(.kind-radio-tile) {
  outline: 2px solid rgb(255 255 255 / 0.7);
}
.kr-world.kind-radio-tile {
  display: flex;
  place-items: normal;
  align-items: flex-end;
  text-align: left;
  line-height: 1.25;
  padding: 0.6rem 0.75rem;
  color: #fff;
}
.kr-world-shade,
.kr-card-shade {
  background: linear-gradient(
    180deg,
    rgb(0 0 0 / 0) 35%,
    rgb(0 0 0 / 0.78) 100%
  );
}
.kr-chip {
  background: rgb(0 0 0 / 0.55);
  color: #fff;
  backdrop-filter: blur(4px);
}
.kr-card.kind-radio-tile {
  display: block;
  padding: 0;
  text-align: left;
  line-height: 1.25;
}
.kr-card {
  color: #fff;
  outline: 2px solid transparent;
  outline-offset: 2px;
}
.kr-card img {
  transition: transform 0.3s ease;
}
.kr-card:not(:disabled):hover img,
.kr-card:not(:disabled):focus-visible img {
  transform: scale(1.06);
}
.kr-card:not(:disabled):hover,
.kr-card:focus-visible,
.kr-card-on {
  outline-color: var(--color-primary);
}
.kr-card-soon img {
  filter: grayscale(0.7) brightness(0.75);
}
.kr-card-soon {
  opacity: 0.85;
}
@media (prefers-reduced-motion: reduce) {
  .kr-card img {
    transition: none;
  }
}
.kind-radio-tile {
  display: grid;
  place-items: center;
  border-radius: 1rem;
  font-weight: 900;
  text-align: center;
  line-height: 1.1;
  padding: 0.2rem;
  color: var(--color-primary-content);
  background: linear-gradient(
    135deg,
    var(--color-primary) 0%,
    var(--color-accent) 100%
  );
}
.kind-radio-tile[data-family='slime-city'] {
  color: var(--color-success-content);
  background: linear-gradient(
    135deg,
    var(--color-success) 0%,
    var(--color-neutral) 100%
  );
}
.kind-radio-tile[data-family='monstrique'] {
  color: var(--color-error-content);
  background: linear-gradient(
    135deg,
    var(--color-error) 0%,
    var(--color-neutral) 100%
  );
}
.kind-radio-tile[data-family='zuzu'] {
  color: var(--color-warning-content);
  background: linear-gradient(
    135deg,
    var(--color-warning) 0%,
    var(--color-neutral) 100%
  );
}
.kind-radio-tile[data-family='arcade'] {
  color: var(--color-secondary-content);
  background: linear-gradient(
    135deg,
    var(--color-secondary) 0%,
    var(--color-info) 100%
  );
}
.kind-radio-tile[data-family='save-the-plumber'] {
  color: var(--color-error-content);
  background: linear-gradient(
    135deg,
    var(--color-error) 0%,
    var(--color-info) 100%
  );
}
.kind-radio-tile[data-family='space-princess'] {
  color: var(--color-secondary-content);
  background: linear-gradient(
    135deg,
    var(--color-secondary) 0%,
    var(--color-accent) 100%
  );
}
.kind-radio-tile[data-family='space-couch'] {
  color: var(--color-info-content);
  background: linear-gradient(
    135deg,
    var(--color-info) 0%,
    var(--color-neutral) 100%
  );
}
.kind-radio-tile[data-family='superfamous'] {
  color: var(--color-warning-content);
  background: linear-gradient(
    135deg,
    var(--color-warning) 0%,
    var(--color-error) 100%
  );
}
.kind-radio-tile[data-family='checkmate-chaos'] {
  color: var(--color-base-content);
  background: linear-gradient(
    135deg,
    var(--color-base-300) 0%,
    var(--color-neutral) 100%
  );
}
.kind-radio-spotify {
  width: min(22rem, calc(100vw - 1.5rem));
}
.kind-radio-pulse {
  animation: kind-radio-pulse 1.6s ease-in-out infinite;
}
@keyframes kind-radio-pulse {
  50% {
    transform: scale(1.12);
  }
}
@media (prefers-reduced-motion: reduce) {
  .kind-radio-pulse {
    animation: none;
  }
}
</style>
