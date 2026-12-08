<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="slime-city-radio-admin"
  >
    <header-page-bar>
      <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm">
        <strong class="truncate">KIND RADIO STUDIO</strong>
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
      class="kr-panes gap-3 p-3 md:grid-cols-[minmax(16rem,22rem)_1fr]"
    >
      <aside class="kr-pane gap-2">
        <div class="grid grid-cols-2 gap-2">
          <label class="flex min-w-0 flex-col gap-1 text-xs">
            World
            <select
              :value="radio.familyFilter"
              class="select select-sm w-full"
              data-testid="kind-radio-studio-family"
              @change="
                radio.setFamily(($event.target as HTMLSelectElement).value)
              "
            >
              <option value="all">All worlds</option>
              <option
                v-for="family in radio.families"
                :key="family.id"
                :value="family.id"
              >
                {{ family.name }}
              </option>
            </select>
          </label>
          <label class="flex min-w-0 flex-col gap-1 text-xs">
            Station
            <select
              :value="radio.stationFilter"
              class="select select-sm w-full"
              data-testid="kind-radio-studio-station"
              @change="
                radio.setStation(($event.target as HTMLSelectElement).value)
              "
            >
              <option value="all">All stations</option>
              <option
                v-for="station in radio.familyStations"
                :key="station.id"
                :value="station.id"
              >
                {{ station.name }} ({{
                  radio.stationReadiness[station.id]?.songs ?? 0
                }}/8 ·
                {{ radio.stationReadiness[station.id]?.segments ?? 0 }}/4)
              </option>
            </select>
          </label>
        </div>
        <p
          v-if="radio.stationFilter !== 'all'"
          class="text-xs"
          data-testid="kind-radio-studio-readiness"
        >
          {{ radioReadinessLabel(radio.stationReadiness[radio.stationFilter]) }}
          · {{ radio.stationReadiness[radio.stationFilter]?.formats ?? 0 }}/3
          segment formats
        </p>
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
        <p
          v-if="!radio.loading && !radio.filtered.length"
          class="text-xs opacity-70"
        >
          No entries in this selection. Add a song or scene to get started.
        </p>
        <ul
          class="kr-pane-scroll space-y-1 pr-1"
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
        class="kr-pane-scroll flex flex-col gap-3 rounded-2xl bg-base-200 p-3"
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
        Pick or create a song or scene.
      </p>
    </section>
  </main>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import { useSlimeCityRadioStore } from '~/stores/slimeCityRadioStore'
import { useUserStore } from '~/stores/userStore'
import { radioReadinessLabel } from '~/utils/kindRadio/readiness'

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
