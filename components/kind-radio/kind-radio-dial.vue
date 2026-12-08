<template>
  <div v-if="!radio.hidden" class="kind-radio" data-testid="kind-radio">
    <button
      ref="dialButton"
      type="button"
      class="btn btn-ghost btn-sm min-w-8 shrink-0 rounded-xl border border-base-300 px-1 xl:h-12 xl:min-w-12"
      :class="
        radio.listening
          ? 'border-primary bg-primary/15 text-primary'
          : 'bg-base-100'
      "
      :aria-expanded="radio.panelOpen"
      aria-haspopup="dialog"
      :aria-label="dialLabel"
      :title="dialLabel"
      data-testid="kind-radio-dial"
      @click="togglePanel"
    >
      <Icon
        name="kind-icon:boombox"
        class="h-5 w-5 xl:h-7 xl:w-7"
        :class="{ 'kind-radio-pulse': radio.listening }"
      />
    </button>

    <Teleport to="body">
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
          class="flex items-center gap-3 border-b border-base-300 bg-base-200/70 p-3"
        >
          <div
            class="kind-radio-tile h-14 w-14 shrink-0 text-xs"
            :data-family="radio.tuned?.family"
          >
            <span>{{ radio.tuned?.dial }}</span>
          </div>
          <div class="min-w-0 flex-1">
            <p class="text-xs font-bold uppercase tracking-widest opacity-60">
              Kind Radio · {{ statusLine }}
            </p>
            <p class="truncate font-black" data-testid="kind-radio-tuned">
              {{ radio.tuned?.name }}
            </p>
            <p class="truncate text-sm opacity-80">
              {{ nowLine }}
            </p>
          </div>
          <div class="flex shrink-0 items-center gap-1">
            <button
              type="button"
              class="btn btn-circle btn-primary btn-sm"
              :aria-label="radio.listening ? 'Pause' : 'Play'"
              data-testid="kind-radio-play"
              @click="radio.togglePlay()"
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
          class="flex flex-wrap items-center gap-2 border-b border-base-300 px-3 py-2 text-xs"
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

        <p
          v-if="notice"
          class="border-b border-base-300 bg-warning/15 px-3 py-2 text-xs"
          role="status"
          data-testid="kind-radio-notice"
        >
          {{ notice }}
        </p>

        <div class="kr-scroll min-h-0 flex-1 overflow-y-auto p-2">
          <details
            v-for="group in radio.families"
            :key="group.family.id"
            class="group mb-2 rounded-2xl border border-base-300 bg-base-200/40"
            :open="group.local || openFamily === group.family.id"
            :data-testid="`kind-radio-family-${group.family.id}`"
          >
            <summary
              class="flex cursor-pointer list-none items-center gap-2 rounded-2xl px-3 py-2"
            >
              <span class="font-bold">{{ group.family.name }}</span>
              <span v-if="group.local" class="badge badge-primary badge-sm">
                this page
              </span>
              <span class="ml-auto text-xs opacity-60">
                {{ group.stations.length }}
              </span>
            </summary>
            <p class="px-3 pb-2 text-xs opacity-70">{{ group.family.blurb }}</p>
            <ul class="grid grid-cols-1 gap-2 px-2 pb-2 sm:grid-cols-2">
              <li v-for="station in group.stations" :key="station.id">
                <button
                  type="button"
                  class="flex w-full items-stretch gap-2 rounded-2xl border p-2 text-left transition hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
                  :class="
                    station.id === radio.tunedId && radio.listening
                      ? 'border-primary bg-primary/10'
                      : 'border-base-300 bg-base-100'
                  "
                  :disabled="comingSoon(station.id)"
                  :aria-pressed="
                    station.id === radio.tunedId && radio.listening
                  "
                  :title="station.sound"
                  :data-testid="`kind-radio-station-${station.id}`"
                  @click="radio.tune(station.id)"
                >
                  <span
                    class="kind-radio-tile h-12 w-12 shrink-0 text-[0.6rem]"
                    :data-family="station.family"
                  >
                    <Icon
                      v-if="station.source === 'spotify'"
                      name="kind-icon:spotify"
                      class="h-6 w-6"
                    />
                    <span v-else>{{ station.dial }}</span>
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate text-sm font-bold">
                      {{ station.name }}
                    </span>
                    <span class="block truncate text-xs opacity-70">
                      {{ station.tagline }}
                    </span>
                    <span class="block truncate text-[0.65rem] opacity-60">
                      {{ stationNote(station.id, station.host) }}
                    </span>
                  </span>
                  <Icon
                    v-if="radio.pinnedId === station.id"
                    name="kind-icon:pin"
                    class="h-3 w-3 shrink-0 text-primary"
                  />
                </button>
              </li>
            </ul>
          </details>
        </div>
      </section>
    </Teleport>

    <Teleport to="body">
      <aside
        v-if="radio.spotifyActive && radio.spotifyCard"
        class="kind-radio-spotify fixed bottom-3 right-3 z-[59] overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl"
        aria-label="Spotify player"
        data-testid="kind-radio-spotify"
      >
        <div class="flex items-center gap-2 px-2 py-1 text-xs">
          <Icon name="kind-icon:spotify" class="h-4 w-4 text-success" />
          <span class="min-w-0 flex-1 truncate font-bold">
            {{ radio.spotifyCard.name || radio.tuned?.name }}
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
import { useUserStore } from '~/stores/userStore'

const radio = useKindRadioStore()
const userStore = useUserStore()
const route = useRoute()
const dialButton = ref<HTMLButtonElement | null>(null)
const panelStyle = ref<Record<string, string>>({})
const openFamily = ref<string | null>(null)

onMounted(() => {
  radio.initialize()
  radio.followRoute(route.path, route.query)
})

watch(
  () => route.fullPath,
  () => radio.followRoute(route.path, route.query),
)

const pinnedHere = computed(
  () => radio.pinnedId !== null && radio.pinnedId === radio.tunedId,
)

const statusLine = computed(() => {
  if (radio.spotifyActive) return 'on Spotify'
  switch (radio.status) {
    case 'playing':
      return 'on the air'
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
  if (radio.status === 'signin') {
    return 'Kind Radio originals need a signed-in account. The Spotify station plays for everyone.'
  }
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

function comingSoon(stationId: string): boolean {
  return (
    userStore.isLoggedIn && radio.entriesLoaded && !radio.onAir.has(stationId)
  )
}

function stationNote(stationId: string, host: string): string {
  if (comingSoon(stationId)) return 'In the studio · coming soon'
  return `Host: ${host}`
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
.kind-radio-panel {
  max-height: calc(100dvh - 5rem);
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
