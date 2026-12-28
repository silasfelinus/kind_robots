<!-- /components/art/artjob-queue-browser.vue -->
<template>
  <section class="kr-surface gap-0">
    <!--
      Hold the admin gate until after hydration. The server cannot see the
      localStorage login, so it always renders the "admin-only" notice; when
      the client restores an admin before hydrating, Vue reuses that notice's
      <div> for the dashboard (same tag) and, in production, never patches
      its class. The dashboard then lived inside a centered, warning-tinted,
      non-scrolling flex row -- the "sideways queue" bug. Rendering the same
      neutral placeholder on both sides makes hydration agree, and the swap
      to the real branch happens as an ordinary client patch.
    -->
    <div
      v-if="!hasMounted"
      class="flex min-h-0 flex-1 items-center justify-center p-6"
      aria-busy="true"
    >
      <span class="kr-loading-primary-md" />
    </div>

    <div
      v-else-if="!userStore.isAdmin"
      class="flex h-full min-h-0 flex-1 items-center justify-center rounded-2xl border border-warning/40 bg-warning/10 p-6 text-center text-warning"
    >
      The ArtJob dashboard is admin-only.
    </div>

    <div v-else class="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      <div
        v-show="hasArtRows || showDone"
        class="queue-toolbar flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-base-300 bg-base-100 px-2 py-1.5 shadow-sm"
        aria-label="Art queue controls"
      >
        <slot name="art-status" />
        <art-queue-estimate />
        <div
          v-if="artJobStore.focusedJobId !== null"
          class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-base-100 px-3 py-2 text-xs"
          role="status"
        >
          <strong>Showing ArtJob #{{ artJobStore.focusedJobId }}</strong>
          <button type="button" class="kr-btn-outline-xs" @click="showAllJobs">
            Show all jobs
          </button>
        </div>
        <div class="contents">
          <button
            v-for="filter in visibleStatusFilters"
            :key="filter"
            type="button"
            class="btn btn-ghost btn-sm h-9 min-h-9 gap-1.5 rounded-full border border-base-300 px-3.5 text-xs font-semibold"
            :class="
              artJobStore.jobStatusFilter === filter
                ? 'border-primary bg-primary/10 text-primary'
                : 'text-base-content/55'
            "
            :aria-pressed="artJobStore.jobStatusFilter === filter"
            :title="`Show ${filter} jobs`"
            @click="changeStatus(filter)"
          >
            <span>{{ filter }}</span>
            <span class="font-black text-base-content">{{
              statusCount(filter)
            }}</span>
            <span
              v-if="
                artJobStore.jobStatusFilter === filter &&
                artJobStore.loadingJobs
              "
              class="kr-spinner-xs"
            />
          </button>

          <span
            v-if="stats?.oldestPending"
            class="inline-flex items-center rounded-full bg-base-200 px-2 py-1 text-xs text-base-content/80"
            :title="`Oldest pending job #${stats.oldestPending.id}`"
          >
            Oldest · #{{ stats.oldestPending.id }} ·
            {{ formatAge(stats.oldestPending.ageSeconds) }}
          </span>

          <div class="contents">
            <details class="dropdown dropdown-end">
              <summary
                class="btn btn-ghost btn-xs min-h-9 list-none gap-1 rounded-full border border-base-300 px-2.5 text-xs [&::-webkit-details-marker]:hidden"
                title="Art server health details"
              >
                <span
                  class="h-2 w-2 rounded-full"
                  :class="serverStatusDotClass(primaryArtServer?.lastStatus)"
                />
                <span class="font-semibold">Health</span>
                <span>{{
                  primaryArtServer?.label || primaryArtServer?.title || 'server'
                }}</span>
                <span
                  v-if="artJobStore.queuePaused"
                  class="font-bold text-warning"
                >
                  paused
                </span>
                <span class="text-base-content/40" aria-hidden="true">▾</span>
              </summary>

              <div
                class="dropdown-content z-50 mt-1 w-[min(38rem,calc(100vw-2rem))] rounded-2xl border border-base-300 bg-base-100 p-3 shadow-xl"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-semibold">Health</span>
                    <select
                      v-model.number="selectedWindow"
                      class="select select-bordered select-xs h-7 min-h-7 rounded-xl"
                      aria-label="Health history window"
                      @change="onWindowChange"
                    >
                      <option :value="6">6h</option>
                      <option :value="24">24h</option>
                      <option :value="72">3d</option>
                      <option :value="168">7d</option>
                    </select>
                  </div>
                </div>

                <div
                  v-if="privateArtServers.length"
                  class="mt-2 flex flex-col gap-1.5"
                >
                  <div
                    v-for="server in privateArtServers"
                    :key="server.id"
                    class="flex items-center justify-between gap-2 rounded-xl border border-base-200 px-2 py-1.5"
                  >
                    <div class="flex min-w-0 items-center gap-2 text-xs">
                      <span
                        class="h-2 w-2 shrink-0 rounded-full"
                        :class="serverStatusDotClass(server.lastStatus)"
                        :title="server.lastStatus"
                      />
                      <span class="truncate font-semibold">
                        {{ server.label || server.title }}
                      </span>
                      <span class="text-[10px] text-base-content/45">
                        {{ server.serverType }} · {{ server.lastStatus }}
                      </span>
                    </div>
                    <div class="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        class="kr-btn-xs btn-ghost px-2"
                        :disabled="refreshingServerIds.includes(server.id)"
                        title="Re-check this server now"
                        @click="refreshServer(server.id)"
                      >
                        <span
                          v-if="refreshingServerIds.includes(server.id)"
                          class="kr-spinner-xs"
                        />
                        <span v-else>Refresh</span>
                      </button>
                      <button
                        type="button"
                        class="kr-btn-xs btn-ghost px-2 text-error"
                        :disabled="removingServerIds.includes(server.id)"
                        title="Remove this server"
                        @click="removeServer(server)"
                      >
                        <span
                          v-if="removingServerIds.includes(server.id)"
                          class="kr-spinner-xs"
                        />
                        <span v-else>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  v-if="sampledUptime.length"
                  class="mt-2 flex flex-col gap-1.5 border-t border-base-200 pt-2"
                >
                  <div
                    v-for="server in sampledUptime"
                    :key="server.serverId"
                    class="rounded-xl bg-base-200/40 p-2"
                  >
                    <div
                      class="flex items-center justify-between gap-3 text-[11px]"
                    >
                      <span class="truncate font-semibold">{{
                        server.title
                      }}</span>
                      <span
                        v-if="server.uptimePct !== null"
                        :class="uptimeClass(server.uptimePct)"
                      >
                        {{ server.uptimePct }}% checks passed
                        <span
                          v-if="server.avgLatencyMs !== null"
                          class="text-base-content/45"
                        >
                          · {{ server.avgLatencyMs }}ms
                        </span>
                      </span>
                    </div>
                    <p class="mt-1 text-[11px] text-base-content/65">
                      {{
                        server.reportSource === 'relay'
                          ? 'Relay checks'
                          : 'All check sources'
                      }}:
                      {{
                        server.sampleCount
                          ? server.okCount +
                            ' of ' +
                            server.sampleCount +
                            ' passed'
                          : 'No checks in this window'
                      }}
                      <span v-if="server.samples.length < server.sampleCount">
                        · Bars show the latest {{ server.samples.length }}
                      </span>
                    </p>
                    <div
                      v-if="server.samples.length"
                      class="mt-1.5 flex h-4 items-stretch gap-px overflow-hidden rounded"
                    >
                      <span
                        v-for="(sample, index) in server.samples"
                        :key="index"
                        class="min-w-0 flex-1 rounded-sm"
                        :class="sample.ok ? 'bg-success' : 'bg-error'"
                        :title="sampleTooltip(sample)"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </details>

            <button
              type="button"
              class="btn btn-xs min-h-9 rounded-full px-2.5 text-xs"
              :class="
                artJobStore.queuePaused
                  ? 'btn-success'
                  : 'btn-warning btn-outline'
              "
              :disabled="artJobStore.togglingQueuePause"
              :title="
                artJobStore.queuePaused
                  ? 'Resume ArtJob queue processing'
                  : 'Pause ArtJob queue processing'
              "
              @click="artJobStore.setQueuePaused(!artJobStore.queuePaused)"
            >
              <span
                v-if="artJobStore.togglingQueuePause"
                class="kr-spinner-xs"
              />
              <span v-else>{{
                artJobStore.queuePaused ? 'Resume queue' : 'Pause queue'
              }}</span>
            </button>

            <button
              v-if="artJobStore.callHold?.canProtect"
              type="button"
              class="btn btn-xs min-h-9 rounded-full px-2.5 text-xs"
              :class="
                artJobStore.callHold.protectArt.protected
                  ? 'btn-info'
                  : 'btn-info btn-outline'
              "
              :aria-pressed="artJobStore.callHold.protectArt.protected"
              :disabled="artJobStore.updatingCallHold"
              :title="
                artJobStore.callHold.protectArt.protected
                  ? 'Art is protected: calls and the art delay cannot pause it'
                  : 'Keep calls and the art delay from pausing art'
              "
              data-testid="artjob-protect-art"
              @click="
                artJobStore.setProtectArt(
                  !artJobStore.callHold.protectArt.protected,
                )
              "
            >
              <icon name="kind-icon:shield" class="size-3" />
              {{
                artJobStore.callHold.protectArt.protected
                  ? 'Art protected'
                  : 'Protect art'
              }}
            </button>

            <label
              v-if="artJobStore.callHold?.canProtect && artDelay"
              class="flex min-h-9 items-center gap-1.5 rounded-full border border-base-300 px-2.5 text-xs"
              :title="artDelayTitle"
            >
              Art delay
              <select
                class="select select-bordered select-xs h-7 min-h-7 w-auto rounded-xl"
                :value="artDelay.minutes"
                :disabled="artJobStore.updatingCallHold"
                data-testid="artjob-art-delay"
                @change="changeArtDelay"
              >
                <option
                  v-for="minutes in CHAT_ART_DELAY_CHOICES"
                  :key="minutes"
                  :value="minutes"
                >
                  {{ chatArtDelayLabel(minutes) }}
                </option>
              </select>
            </label>

            <span
              v-if="artDelay?.waiting"
              class="badge badge-warning h-6 gap-1 text-[10px]"
              data-testid="artjob-art-delay-wait"
            >
              Art waits for chat until {{ formatClock(artDelay.until) }}
              <button
                v-if="artJobStore.callHold?.canProtect"
                type="button"
                class="btn btn-ghost btn-xs h-5 min-h-5 px-1 text-[10px] underline"
                :disabled="artJobStore.updatingCallHold"
                @click="artJobStore.endVoiceCall()"
              >
                Unpause art
              </button>
            </span>

            <span
              v-if="artJobStore.callHold?.call"
              class="badge badge-warning h-6 gap-1 text-[10px]"
              data-testid="artjob-call-hold"
            >
              <icon name="kind-icon:phone" class="size-3" />
              {{ artJobStore.callHold.call.caller }}'s voice call has art paused
              <button
                v-if="artJobStore.callHold.canProtect"
                type="button"
                class="btn btn-ghost btn-xs h-5 min-h-5 px-1 text-[10px] underline"
                :disabled="artJobStore.updatingCallHold"
                @click="artJobStore.endVoiceCall()"
              >
                Unpause art
              </button>
            </span>

            <span
              v-if="artJobStore.callHold?.chat?.held"
              class="badge badge-warning h-6 gap-1 text-[10px]"
              data-testid="artjob-chat-hold"
            >
              {{ artJobStore.callHold.chat.by || 'Someone' }} is holding art for
              chat
              <button
                v-if="artJobStore.callHold.canProtect"
                type="button"
                class="btn btn-ghost btn-xs h-5 min-h-5 px-1 text-[10px] underline"
                :disabled="artJobStore.updatingCallHold"
                @click="artJobStore.endVoiceCall()"
              >
                Unpause art
              </button>
            </span>

            <button
              type="button"
              class="btn btn-primary btn-xs min-h-9 rounded-full px-2.5 text-xs"
              :disabled="isLoading"
              @click="refresh"
            >
              <span v-if="isLoading" class="kr-spinner-xs" />
              Refresh
            </button>

            <details class="queue-options min-w-0">
              <summary class="btn btn-ghost btn-sm min-h-9 rounded-full">
                View options
              </summary>
              <div
                class="queue-options-body flex flex-wrap items-center gap-2 rounded-xl border border-base-300 bg-base-100 p-2 shadow-lg"
              >
                <maturity-filter-toggle
                  :model-value="artJobStore.jobMaturityFilter"
                  aria-label="ArtJob maturity filter"
                  :disabled="artJobStore.loadingJobs"
                  @update:model-value="artJobStore.setJobMaturityFilter"
                />

                <button
                  type="button"
                  class="btn btn-secondary btn-xs min-h-9 rounded-full px-2.5 text-xs"
                  title="Watch finished renders full screen, newest first"
                  @click="slideshowOpen = true"
                >
                  Slideshow
                </button>
                <select
                  v-if="showArtRows"
                  v-model="pageSizeInput"
                  class="select select-bordered select-xs h-6 min-h-6 w-auto rounded-xl px-2 text-[10px]"
                  aria-label="Jobs per page"
                  :disabled="artJobStore.loadingJobs"
                  @change="applyPageSize"
                >
                  <option value="20">20/page</option>
                  <option value="50">50/page</option>
                  <option value="100">100/page</option>
                </select>
              </div>
            </details>
            <button
              v-if="showArtRows && artJobStore.jobPageCount > 1"
              type="button"
              class="btn btn-ghost btn-xs h-6 min-h-6 rounded-xl px-1.5"
              :disabled="
                !artJobStore.jobHasPreviousPage || artJobStore.loadingJobs
              "
              aria-label="Previous queue page"
              @click="artJobStore.setJobPage(artJobStore.jobPage - 1)"
            >
              ‹
            </button>
            <label
              v-if="showArtRows && artJobStore.jobPageCount > 1"
              class="flex h-6 items-center gap-1 text-[10px]"
            >
              <span class="sr-only">Queue page</span>
              <input
                v-model="pageInput"
                type="number"
                min="1"
                :max="artJobStore.jobPageCount"
                class="kr-input-rounded-xl input-xs h-6 w-11 text-center text-[10px]"
                @keyup.enter="applyPage"
              />
              <span class="text-base-content/40"
                >/{{ artJobStore.jobPageCount }}</span
              >
            </label>
            <button
              v-if="showArtRows && artJobStore.jobPageCount > 1"
              type="button"
              class="btn btn-ghost btn-xs h-6 min-h-6 rounded-xl px-1.5"
              :disabled="!artJobStore.jobHasNextPage || artJobStore.loadingJobs"
              aria-label="Next queue page"
              @click="artJobStore.setJobPage(artJobStore.jobPage + 1)"
            >
              ›
            </button>
          </div>
        </div>
      </div>
      <div
        class="queue-board"
        :data-panel-count="visiblePanels.length"
        :data-compact-top="
          showActive && showGroups && showArtRows && showDone && !showText
        "
        aria-label="Queue workspace"
      >
        <div v-show="showText" class="queue-tile" :class="panelClass('text')">
          <slot name="text" />
        </div>
        <section
          v-if="showActive"
          class="queue-tile"
          :class="panelClass('active')"
          aria-label="Now rendering"
          data-testid="artjob-now-rendering"
        >
          <h2 class="queue-tile-title">Active</h2>
          <div class="queue-tile-scroll grid content-start gap-1 p-2">
            <artjob-queue-card
              v-for="job in runningJobs"
              :key="job.id"
              :job="job"
              layout="strip"
              @edit="openEditor"
            />
            <p
              v-if="!runningJobs.length"
              class="flex items-center gap-2 rounded-2xl border border-base-300 bg-base-200/40 px-3 py-1.5 text-xs font-semibold"
            >
              <span
                class="h-2 w-2 rounded-full"
                :class="
                  artJobStore.queuePaused ? 'bg-warning' : 'bg-base-content/30'
                "
              />
              <span v-if="artJobStore.queuePaused" class="text-warning">
                Queue paused, nothing rendering
              </span>
              <span v-else class="text-base-content/60">
                Nothing rendering right now
              </span>
            </p>
          </div>
        </section>

        <section
          v-if="showGroups"
          class="queue-tile"
          :class="panelClass('groups')"
          aria-label="Groups"
        >
          <div class="queue-tile-scroll p-2">
            <artjob-queue-groups />
          </div>
        </section>
        <section
          v-show="showArtRows"
          class="queue-tile"
          :class="panelClass('art')"
          aria-label="Art jobs"
          data-testid="art-queue-panel"
        >
          <h2 class="queue-tile-title">Art jobs</h2>
          <div class="queue-tile-scroll grid content-start gap-2 p-2">
            <slot name="art-actions" />
            <div
              v-if="artJobStore.error"
              class="kr-note kr-note-error p-2 text-xs font-normal"
            >
              {{ artJobStore.error }}
            </div>

            <div
              v-if="
                showArtRows &&
                artJobStore.loadingJobs &&
                !artJobStore.jobs.length
              "
              class="flex min-h-40 flex-col items-center justify-center gap-3 kr-panel-dashed-plain text-center"
            >
              <span class="kr-loading-primary-md" />
              <p class="kr-text-dim-sm-70">{{ queueLoadMessage }}</p>
            </div>

            <div
              v-else-if="showArtRows"
              class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,34rem),1fr))] gap-2"
            >
              <artjob-queue-card
                v-for="job in listedJobs"
                :key="job.id"
                :job="job"
                @edit="openEditor"
              />

              <div
                v-if="!listedJobs.length && !artJobStore.loadingJobs"
                class="kr-text-dim-sm-50 kr-panel-dashed-plain col-span-full text-center"
              >
                No {{ artJobStore.jobStatusFilter }} jobs on this page.
              </div>
            </div>

            <div
              v-if="showArtRows && artJobStore.jobPageCount > 1"
              class="flex items-center justify-center gap-2 border-t border-base-200 pt-2"
            >
              <button
                type="button"
                class="kr-btn-ghost-2xl"
                :disabled="!artJobStore.jobHasPreviousPage"
                @click="artJobStore.setJobPage(artJobStore.jobPage - 1)"
              >
                Previous
              </button>
              <span class="text-xs">
                Page {{ artJobStore.jobPage }} of {{ artJobStore.jobPageCount }}
              </span>
              <button
                type="button"
                class="kr-btn-ghost-2xl"
                :disabled="!artJobStore.jobHasNextPage"
                @click="artJobStore.setJobPage(artJobStore.jobPage + 1)"
              >
                Next
              </button>
            </div>
          </div>
        </section>
        <aside
          v-show="showDone"
          aria-label="Completed art jobs"
          class="queue-tile"
          :class="panelClass('finished')"
        >
          <strong class="queue-tile-title">
            Done · {{ statusCount('DONE') }}
          </strong>
          <div
            ref="doneList"
            class="queue-tile-scroll p-2"
            tabindex="0"
            role="region"
            aria-label="Finished art results"
            :aria-busy="doneBusy"
          >
            <div class="done-grid grid gap-2">
              <artjob-queue-card
                v-for="job in doneJobs"
                :key="job.id"
                :job="job"
                @edit="openEditor"
              />
            </div>
            <p v-if="doneBusy" class="p-4 text-center" role="status">
              Loading finished jobs…
            </p>
            <button
              v-else-if="doneError"
              class="btn btn-sm my-2"
              @click="loadDone"
            >
              Couldn’t load finished jobs. Retry
            </button>
            <p v-else-if="!doneJobs.length" class="p-4 text-center">
              No completed jobs for this filter.
            </p>
            <button
              v-else-if="doneHasNext"
              :key="donePage"
              ref="doneSentinel"
              class="btn btn-sm my-2"
              @click="loadDone"
            >
              Load more finished jobs
            </button>
          </div>
        </aside>
        <p
          v-if="!visiblePanels.length"
          class="kr-note col-span-full p-3 text-sm"
        >
          All panels are hidden. Choose a panel in the header to show it.
        </p>
      </div>
    </div>

    <artjob-slideshow v-if="slideshowOpen" @close="slideshowOpen = false" />

    <Teleport to="body">
      <artjob-editor
        v-if="editorJob"
        :job="editorJob"
        :action="editorAction"
        @close="editorJob = null"
      />
    </Teleport>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, useSlots, watch } from 'vue'
import {
  useArtJobStore,
  type ArtJobRecord,
  type ArtJobStatus,
  type UptimeSample,
} from '@/stores/artJobStore'
import { useArtQueueEstimateStore } from '@/stores/artQueueEstimateStore'
import { useLoadStore } from '@/stores/loadStore'
import { useServerStore } from '@/stores/serverStore'
import { useUserStore } from '@/stores/userStore'
import type { Server } from '@/stores/serverStore'
import { CHAT_ART_DELAY_CHOICES, chatArtDelayLabel } from '@/utils/chatArtDelay'

type EditorAction = 'EDIT' | 'NEW_OUTPUT' | 'OVERWRITE'

const artJobStore = useArtJobStore()
const estimateStore = useArtQueueEstimateStore()
const route = useRoute()
const loadStore = useLoadStore()
const serverStore = useServerStore()
const userStore = useUserStore()

const selectedWindow = ref(24)
const pageSizeInput = ref('20')
const pageInput = ref('1')
const queueLoadMessage = ref(loadStore.randomLoadMessage())
const editorJob = ref<ArtJobRecord | null>(null)
const slideshowOpen = ref(false)
const hasMounted = ref(false)
const editorAction = ref<EditorAction>('EDIT')
const refreshingServerIds = ref<number[]>([])
const removingServerIds = ref<number[]>([])

const concreteStatusFilters: ArtJobStatus[] = ['PENDING', 'FAILED', 'CANCELLED']
const statusFilters: Array<ArtJobStatus | 'ALL'> = [
  ...concreteStatusFilters,
  'ALL',
]
const stats = computed(() => artJobStore.stats)
const doneList = ref<HTMLElement | null>(null)
const focused = computed(() => artJobStore.focusedJobId !== null)
const showDone = computed(
  () =>
    hasMounted.value &&
    userStore.isAdmin &&
    !focused.value &&
    artJobStore.queuePanels.finished,
)
const showArtRows = computed(() => focused.value || artJobStore.queuePanels.art)
const showActive = computed(
  () => !focused.value && artJobStore.queuePanels.active,
)
const showGroups = computed(
  () => !focused.value && artJobStore.queuePanels.groups,
)
const hasArtRows = computed(
  () => showArtRows.value || showActive.value || showGroups.value,
)
const slots = useSlots()
const showText = computed(
  () => Boolean(slots.text) && artJobStore.queuePanels.text,
)
const visiblePanels = computed(() =>
  [
    showText.value && 'text',
    showActive.value && 'active',
    showGroups.value && 'groups',
    showArtRows.value && 'art',
    showDone.value && 'finished',
  ].filter(Boolean),
)

function panelClass(panel: string) {
  const index = visiblePanels.value.indexOf(panel)
  return {
    'queue-tile--last': index === visiblePanels.value.length - 1,
    'queue-tile--wide': visiblePanels.value.length === 5 && index >= 3,
  }
}

const visibleStatusFilters = computed(() =>
  artJobStore.queuePanels.art || focused.value ? statusFilters : [],
)

const donePage = ref(1)
const doneHasNext = ref(true)
const doneJobs = ref<ArtJobRecord[]>([])
const doneBusy = ref(false)
const doneError = ref(false)
const doneSentinel = ref<HTMLButtonElement | null>(null)
let doneGeneration = 0

async function loadDone(): Promise<void> {
  if (!showDone.value || doneBusy.value || !doneHasNext.value) return
  const generation = doneGeneration
  doneBusy.value = true
  doneError.value = false
  try {
    const result = await artJobStore.fetchDonePage(donePage.value)
    if (generation !== doneGeneration) return
    const seen = new Set(doneJobs.value.map((job) => job.id))
    doneJobs.value = [
      ...doneJobs.value,
      ...result.jobs.filter((job) => !seen.has(job.id)),
    ]
    doneHasNext.value = result.hasNextPage
    donePage.value++
  } catch {
    if (generation === doneGeneration) doneError.value = true
  } finally {
    if (generation === doneGeneration) doneBusy.value = false
  }
}

function resetDone(): void {
  doneGeneration++
  donePage.value = 1
  doneHasNext.value = true
  doneJobs.value = []
  doneBusy.value = false
  doneError.value = false
  doneList.value?.scrollTo(0, 0)
  void loadDone()
}

watch(
  [
    () => userStore.isAdmin,
    () => artJobStore.jobMaturityFilter,
    () => userStore.user?.id,
  ],
  resetDone,
  { flush: 'sync' },
)
watch(showDone, (visible) => {
  if (visible && !doneJobs.value.length && !doneError.value) void loadDone()
})
watch(
  [showDone, doneList, doneSentinel],
  ([visible, root, target], _, onCleanup) => {
    if (
      !visible ||
      !root ||
      !target ||
      typeof IntersectionObserver === 'undefined'
    )
      return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void loadDone()
      },
      { root, rootMargin: '160px 0px' },
    )
    observer.observe(target)
    onCleanup(() => observer.disconnect())
  },
)
onUnmounted(() => {
  doneGeneration++
  clearTimeout(artDelayTimer)
})

const runningJobs = computed(() =>
  artJobStore.focusedJobId === null ? artJobStore.runningJobs : [],
)
const listedJobs = computed(() => {
  const pinned = new Set(runningJobs.value.map((job) => job.id))
  return artJobStore.jobs.filter((job) => !pinned.has(job.id))
})
const uptime = computed(() => artJobStore.uptime)
const privateArtServers = computed<Server[]>(() =>
  serverStore.artServers.filter(
    (server: Server) =>
      server.serverType === 'COMFY' || server.serverType === 'A1111',
  ),
)
const primaryArtServer = computed(() => privateArtServers.value[0] ?? null)
const sampledUptime = computed(() =>
  uptime.value.filter(
    (server) => server.serverType === 'COMFY' || server.sampleCount > 0,
  ),
)
const isLoading = computed(
  () =>
    artJobStore.loadingStats ||
    artJobStore.loadingUptime ||
    artJobStore.loadingJobs,
)

watch(
  () => artJobStore.jobPage,
  (page) => {
    pageInput.value = String(page)
  },
)
watch(
  () => artJobStore.jobPageSize,
  (size) => {
    pageSizeInput.value = String(size)
  },
)

function statusCount(status: ArtJobStatus | 'ALL'): number {
  const depth = stats.value?.queueDepth ?? {}
  if (status === 'ALL') {
    return Object.values(depth).reduce((total, count) => total + count, 0)
  }
  return depth[status] ?? 0
}

function firstNonEmptyStatus(): ArtJobStatus | null {
  return concreteStatusFilters.find((status) => statusCount(status) > 0) ?? null
}

function uptimeClass(value: number | null): string {
  if (value === null) return 'text-base-content/50'
  if (value >= 99) return 'text-success'
  if (value >= 90) return 'text-warning'
  return 'text-error'
}

function serverStatusDotClass(status: string | null | undefined): string {
  if (status === 'ONLINE') return 'bg-success'
  if (status === 'OFFLINE') return 'bg-error'
  if (status === 'DEGRADED') return 'bg-warning'
  return 'bg-base-content/30'
}

function sampleTooltip(sample: UptimeSample): string {
  const when = formatDateTime(sample.checkedAt)
  const state = sample.ok ? 'up' : 'down'
  const latency = sample.latencyMs === null ? '' : ` · ${sample.latencyMs}ms`
  return `${when} · ${state}${latency}`
}

async function refreshServer(id: number): Promise<void> {
  if (refreshingServerIds.value.includes(id)) return
  refreshingServerIds.value = [...refreshingServerIds.value, id]
  try {
    await serverStore.testServerHealth(id)
    await artJobStore.fetchUptime()
  } finally {
    refreshingServerIds.value = refreshingServerIds.value.filter(
      (serverId) => serverId !== id,
    )
  }
}

async function removeServer(server: Server): Promise<void> {
  if (removingServerIds.value.includes(server.id)) return
  const confirmed = window.confirm(
    `Remove art server "${server.label || server.title}"? This deletes the server record.`,
  )
  if (!confirmed) return

  removingServerIds.value = [...removingServerIds.value, server.id]
  try {
    const result = await serverStore.deleteServer(server.id)
    if (result.success) {
      await artJobStore.fetchUptime()
    } else {
      artJobStore.error = result.message || 'Failed to remove server.'
    }
  } finally {
    removingServerIds.value = removingServerIds.value.filter(
      (serverId) => serverId !== server.id,
    )
  }
}

function formatAge(seconds: number): string {
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`
  if (seconds < 86400) return `${Math.round(seconds / 3600)}h`
  return `${Math.round(seconds / 86400)}d`
}

function formatClock(value: string | null): string {
  const date = new Date(value ?? '')
  return Number.isFinite(date.getTime())
    ? date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : '—'
}

const artDelay = computed(() => artJobStore.callHold?.delay ?? null)
const artDelayTitle = computed(() =>
  artJobStore.callHold?.protectArt.protected
    ? 'Protect art is on, so art does not wait for chat'
    : 'How long art waits after a companion texts you, so your answer finds the text model still loaded',
)

watch(
  () => [
    artJobStore.queuePaused,
    artJobStore.callHold?.call?.id,
    artJobStore.callHold?.chat?.held,
    artDelay.value?.waiting,
  ],
  () => void estimateStore.refresh(),
)

let artDelayTimer: ReturnType<typeof setTimeout> | undefined
watch(
  () => artDelay.value?.until,
  (until) => {
    clearTimeout(artDelayTimer)
    if (import.meta.client && until)
      artDelayTimer = setTimeout(
        () => void artJobStore.fetchCallHold(),
        Math.max(0, Date.parse(until) - Date.now()) + 1000,
      )
  },
)

async function changeArtDelay(event: Event): Promise<void> {
  const select = event.target as HTMLSelectElement
  await artJobStore.setArtDelay(Number(select.value))
  if (artDelay.value) select.value = String(artDelay.value.minutes)
}

function formatDateTime(value: string | Date | null): string {
  if (!value) return '—'
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return '—'
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function openEditor(job: ArtJobRecord, action: EditorAction): void {
  editorJob.value = job
  editorAction.value = action
}

async function changeStatus(status: ArtJobStatus | 'ALL'): Promise<void> {
  artJobStore.focusJob(null)
  queueLoadMessage.value = loadStore.randomLoadMessage()
  await artJobStore.fetchJobs(status, 1)
}

async function showAllJobs(): Promise<void> {
  artJobStore.focusJob(null)
  await loadInitialJobs()
}

async function applyPageSize(): Promise<void> {
  const size = Number(pageSizeInput.value)
  queueLoadMessage.value = loadStore.randomLoadMessage()
  await artJobStore.setJobPageSize(Number.isFinite(size) ? size : 20)
}

async function applyPage(): Promise<void> {
  const page = Number(pageInput.value)
  queueLoadMessage.value = loadStore.randomLoadMessage()
  await artJobStore.setJobPage(Number.isFinite(page) ? page : 1)
}

function onWindowChange(): void {
  artJobStore.setWindow(selectedWindow.value)
  void artJobStore.refreshAll()
}

async function refresh(): Promise<void> {
  resetDone()
  void estimateStore.refresh()
  queueLoadMessage.value = loadStore.randomLoadMessage()
  await artJobStore.refreshAll()
}

async function loadSecondaryDashboardData(
  options: { includeStats?: boolean } = {},
): Promise<void> {
  await Promise.all([
    ...(serverStore.hasLoaded
      ? []
      : [serverStore.initialize({ force: false, fetchRemote: true })]),
    ...(options.includeStats === false ? [] : [artJobStore.fetchStats()]),
    artJobStore.fetchUptime(),
    artJobStore.fetchQueueControl(),
  ])
}

async function loadInitialJobs(): Promise<void> {
  await artJobStore.fetchStats()
  const initialStatus = firstNonEmptyStatus()

  const previous = artJobStore.jobStatusFilter
  await artJobStore.fetchJobs(
    initialStatus ?? (previous === 'DONE' ? 'PENDING' : previous),
    1,
  )

  if (artJobStore.jobs.length || !initialStatus) return

  await artJobStore.fetchStats()
  const refreshedStatus = firstNonEmptyStatus()
  if (refreshedStatus) {
    await artJobStore.fetchJobs(refreshedStatus, 1)
  }
}

onMounted(async () => {
  hasMounted.value = true
  if (!userStore.isAdmin) return
  selectedWindow.value = artJobStore.windowHours
  pageSizeInput.value = String(artJobStore.jobPageSize || 20)
  pageInput.value = String(artJobStore.jobPage || 1)

  // Every visit re-picks the first tab with content, revisits included. The
  // store outlives the page, so a revisit used to skip this and just refetch
  // whatever tab was last open -- usually FAILED after a requeue had emptied
  // it, landing on "No FAILED jobs" with 737 pending one tab over. Silas,
  // 2026-10-10: "it should start me at the selection with the first
  // content". Cached jobs from the last visit stay on screen while the stats
  // and the chosen tab load, so there is no spinner flash.
  queueLoadMessage.value = loadStore.randomLoadMessage()
  const focusedJobId = Number(route.query.jobId)
  if (
    route.query.jobId !== undefined &&
    Number.isSafeInteger(focusedJobId) &&
    focusedJobId > 0
  ) {
    artJobStore.focusJob(focusedJobId)
    await artJobStore.fetchJobs('ALL', 1)
  } else {
    artJobStore.focusJob(null)
    await loadInitialJobs()
  }
  void loadSecondaryDashboardData({ includeStats: false })
})
</script>

<style scoped>
.queue-toolbar {
  position: relative;
  z-index: 2;
}

.queue-options-body {
  position: absolute;
  inset-inline: 0;
  top: calc(100% + 0.25rem);
  z-index: 10;
}

.queue-board {
  display: grid;
  flex: 1 1 0%;
  min-height: 0;
  min-width: 0;
  gap: 0.5rem;
  grid-template-columns: minmax(0, 1fr);
  grid-auto-rows: minmax(12rem, 1fr);
  overflow-y: auto;
}

.queue-tile {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--color-base-300);
  border-radius: 1rem;
  background: var(--color-base-100);
}

.queue-tile-title {
  flex: none;
  padding: 0.5rem 0.75rem;
  border-bottom: 1px solid var(--color-base-300);
  font-size: 0.875rem;
  font-weight: 700;
}

.queue-tile-scroll {
  flex: 1 1 0%;
  min-height: 0;
  min-width: 0;
  overflow: auto;
}

@container (min-width: 40rem) {
  .queue-board {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .queue-board[data-compact-top='true'] {
    grid-template-rows: minmax(10rem, min(36%, 15rem)) minmax(12rem, 1fr);
  }

  .queue-board:is(
      [data-panel-count='1'],
      [data-panel-count='3'],
      [data-panel-count='5']
    )
    > .queue-tile--last {
    grid-column: span 2;
  }
}

@container (min-width: 60rem) {
  .queue-board {
    grid-template-columns: repeat(6, minmax(0, 1fr));
    grid-auto-rows: minmax(0, 1fr);
  }

  .queue-board > .queue-tile {
    grid-column: span 3;
  }

  .queue-board[data-panel-count='1'] > .queue-tile {
    grid-column: span 6;
  }

  .queue-board:is([data-panel-count='3'], [data-panel-count='5'])
    > .queue-tile {
    grid-column: span 2;
  }

  .queue-board[data-panel-count='5'] > .queue-tile--wide {
    grid-column: span 3;
  }
}

.done-grid {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 34rem), 1fr));
}
</style>
