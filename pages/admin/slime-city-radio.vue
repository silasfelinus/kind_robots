<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="slime-city-radio-admin"
  >
    <header-page-bar console-theme="slime-city">
      <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm">
        <NuxtLink to="/admin/slime-city" class="btn btn-ghost btn-xs">
          Slime City
        </NuxtLink>
        <strong class="truncate">SLIME CITY RADIO</strong>
        <span v-if="radio.entries.length" class="badge badge-outline">
          {{ radio.counts.songsReady }}/{{ radio.counts.songs }} songs ·
          {{ radio.counts.segmentsReady }}/{{ radio.counts.segments }} segments
        </span>
        <span v-if="radio.counts.rendering" class="badge badge-warning">
          {{ radio.counts.rendering }} rendering
        </span>
      </div>
    </header-page-bar>

    <p
      v-if="!userStore.initialized"
      class="grid flex-1 place-items-center text-sm"
      role="status"
    >
      Checking access…
    </p>
    <p
      v-else-if="!userStore.isAdmin"
      class="grid flex-1 place-items-center p-5 text-center text-sm"
      role="status"
    >
      Administrator access is required for the radio studio.
    </p>

    <section
      v-else
      class="grid min-h-0 flex-1 gap-3 p-3 md:grid-cols-[minmax(16rem,22rem)_1fr]"
    >
      <aside class="flex min-h-0 flex-col gap-2">
        <div class="flex flex-wrap gap-1" role="tablist" aria-label="Stations">
          <button
            type="button"
            class="btn btn-xs"
            :class="radio.stationFilter === 'all' ? 'btn-primary' : 'btn-ghost'"
            @click="radio.stationFilter = 'all'"
          >
            All
          </button>
          <button
            v-for="station in radio.stations"
            :key="station.id"
            type="button"
            class="btn btn-xs"
            :class="
              radio.stationFilter === station.id ? 'btn-primary' : 'btn-ghost'
            "
            :title="station.tagline"
            @click="radio.stationFilter = station.id"
          >
            {{ station.name }}
          </button>
        </div>
        <div class="flex items-center gap-1">
          <div class="join">
            <button
              v-for="kind in KINDS"
              :key="kind.value"
              type="button"
              class="btn join-item btn-xs"
              :class="radio.kindFilter === kind.value ? 'btn-active' : ''"
              @click="radio.kindFilter = kind.value"
            >
              {{ kind.label }}
            </button>
          </div>
          <button
            type="button"
            class="btn btn-outline btn-xs ml-auto"
            :disabled="radio.saving"
            @click="radio.create('song')"
          >
            + Song
          </button>
          <button
            type="button"
            class="btn btn-outline btn-xs"
            :disabled="radio.saving"
            @click="radio.create('segment')"
          >
            + Scene
          </button>
        </div>
        <label class="flex items-center gap-2 text-xs">
          <input
            v-model="radio.stationMode"
            type="checkbox"
            class="toggle toggle-sm toggle-primary"
            data-testid="slime-radio-station-mode"
          />
          Station mode: play the next ready entry when one ends
        </label>

        <p v-if="radio.loading" class="text-sm" role="status">Tuning in…</p>
        <ul
          class="kr-scroll min-h-0 flex-1 space-y-1 overflow-y-auto pr-1"
          data-testid="slime-radio-list"
        >
          <li v-for="entry in radio.filtered" :key="entry.id">
            <button
              type="button"
              class="flex w-full items-start gap-2 rounded-xl border p-2 text-left text-sm"
              :class="
                entry.id === radio.selectedId
                  ? 'border-primary bg-primary/10'
                  : 'border-base-300 bg-base-200'
              "
              @click="radio.selectedId = entry.id"
            >
              <Icon
                :name="
                  entry.kind === 'song' ? 'kind-icon:music' : 'kind-icon:chat'
                "
                class="mt-0.5 size-4 shrink-0"
              />
              <span class="min-w-0 flex-1">
                <span class="block truncate font-bold">{{ entry.title }}</span>
                <span class="block truncate text-xs opacity-70">
                  {{ entry.artist }} ·
                  {{ entry.kind === 'song' ? entry.genre : entry.segmentType }}
                </span>
              </span>
              <span
                class="badge badge-xs mt-1"
                :class="{
                  'badge-success': entry.audioStatus === 'DONE',
                  'badge-warning': ['PENDING', 'RUNNING'].includes(
                    entry.audioStatus,
                  ),
                  'badge-error': entry.audioStatus === 'FAILED',
                }"
                :title="entry.audioStatus"
              />
              <Icon
                v-if="entry.id === radio.nowPlayingId"
                name="kind-icon:play"
                class="mt-0.5 size-4 text-primary"
              />
            </button>
          </li>
        </ul>
      </aside>

      <article
        v-if="radio.selected"
        class="kr-scroll flex min-h-0 flex-col gap-3 overflow-y-auto rounded-2xl bg-base-200 p-3"
      >
        <div
          v-if="radio.error"
          class="alert alert-error py-2 text-sm"
          role="alert"
        >
          {{ radio.error }}
        </div>
        <div class="flex flex-wrap items-baseline gap-2">
          <h2 class="text-lg font-bold">{{ radio.selected.title }}</h2>
          <span class="text-xs opacity-70">
            {{ radio.stationName(radio.selected.station) }}
          </span>
        </div>
        <slime-radio-player
          :entry="radio.selected"
          :autoplay="radio.stationMode"
        />
        <slime-radio-editor :entry="radio.selected" />
      </article>
      <p v-else class="grid place-items-center text-sm opacity-70">
        Pick a song or scene.
      </p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useSlimeCityRadioStore } from '~/stores/slimeCityRadioStore'
import { useUserStore } from '~/stores/userStore'

const KINDS = [
  { value: 'all', label: 'All' },
  { value: 'song', label: 'Songs' },
  { value: 'segment', label: 'Scenes' },
] as const

const radio = useSlimeCityRadioStore()
const userStore = useUserStore()

onMounted(async () => {
  await userStore.initialize()
  if (userStore.isAdmin) await radio.load()
})

onUnmounted(() => radio.stopPolling())
</script>
