<!-- /components/art/artjob-queue-groups.vue -->
<template>
  <section
    class="grid min-w-0 gap-2 rounded-2xl border border-base-300 bg-base-100 p-2 shadow-sm"
    aria-label="Pending ArtJob groups"
  >
    <div class="flex flex-wrap items-center gap-1.5 text-xs">
      <strong class="mr-1">Pending groups</strong>
      <span class="kr-badge-secondary-sm rounded-2xl">
        {{ summary?.groups.length ?? 0 }} groups
      </span>
      <span class="kr-badge-secondary-sm rounded-2xl">
        {{ summary?.totalJobs ?? 0 }} jobs
      </span>
      <span class="kr-badge-secondary-sm rounded-2xl">
        priority
        {{
          formatArtJobPriorityRange(
            summary?.minPriority ?? null,
            summary?.maxPriority ?? null,
          )
        }}
      </span>
      <button
        type="button"
        class="kr-btn-ghost-xs-2xl ml-auto"
        :disabled="priorityStore.loadingGroups"
        @click="priorityStore.fetchGroups()"
      >
        <span v-if="priorityStore.loadingGroups" class="kr-spinner-xs" />
        Refresh groups
      </button>
    </div>

    <div
      v-if="priorityStore.groupError"
      class="kr-note kr-note-error p-2 text-xs font-normal"
    >
      {{ priorityStore.groupError }}
    </div>
    <div
      v-else-if="priorityStore.groupMessage"
      class="rounded-xl border border-success/30 bg-success/10 p-2 text-xs"
      role="status"
    >
      {{ priorityStore.groupMessage }}
    </div>

    <div
      v-if="priorityStore.loadingGroups && !summary"
      class="flex justify-center p-4"
    >
      <span class="kr-loading-primary-md" />
    </div>

    <p
      v-else-if="summary && !summary.groups.length"
      class="kr-text-dim-sm-50 p-2 text-center"
    >
      No pending jobs.
    </p>

    <ul
      v-else-if="summary?.groups.length"
      class="grid h-[clamp(12rem,30dvh,20rem)] min-w-0 snap-x auto-cols-max grid-flow-col gap-2 overflow-x-auto overflow-y-hidden pb-1"
    >
      <li
        v-for="group in summary?.groups ?? []"
        :key="group.name"
        class="flex h-full w-[calc(100vw-5rem)] min-w-0 snap-start overflow-hidden rounded-2xl border border-base-300 bg-base-200/30 sm:w-auto"
      >
        <div
          class="relative aspect-square h-full max-w-[50%] shrink-0 overflow-hidden bg-base-200 sm:max-w-none"
        >
          <img
            v-if="previewSrc(group)"
            :key="group.preview?.version"
            :src="previewSrc(group)"
            :alt="`Latest completed image for ${group.name}`"
            class="h-full w-full object-contain"
            loading="lazy"
            data-missing-image-report="false"
            @error="markPreviewFailed(group)"
          />
          <div
            v-else
            class="flex h-full flex-col items-center justify-center gap-1 p-2 text-center text-xs text-base-content/60"
          >
            <icon name="kind-icon:image" class="text-3xl" />
            {{
              group.preview ? 'Preview unavailable' : 'No visible render yet'
            }}
          </div>
          <span
            v-if="previewSrc(group)"
            class="absolute bottom-1 left-1 rounded-full bg-base-100/90 px-2 py-0.5 text-[10px]"
          >
            Latest · #{{ group.preview?.jobId }}
          </span>
        </div>

        <div
          class="flex min-w-0 flex-1 flex-col gap-1.5 p-2.5 sm:w-48 sm:flex-none"
        >
          <span
            class="line-clamp-2 break-words text-sm font-black"
            :title="group.name"
          >
            {{ group.name }}
          </span>
          <span class="text-[11px] text-base-content/60">
            {{ group.count }} {{ group.count === 1 ? 'job' : 'jobs' }} ·
            priority
            {{
              formatArtJobPriorityRange(group.minPriority, group.maxPriority)
            }}
          </span>
          <span class="font-mono text-[10px] text-base-content/45">
            #{{ group.oldestJobId }}–#{{ group.newestJobId }}
          </span>

          <div class="mt-auto grid gap-1">
            <button
              v-for="preset in presets"
              :key="preset.label"
              type="button"
              class="kr-btn-xs-2xl justify-between"
              :class="preset.className"
              :disabled="isBusy(group.name) || isAt(group, preset.priority)"
              :title="`Set all ${group.count} pending ${group.name} jobs to priority ${preset.priority}`"
              @click="apply(group.name, preset.priority)"
            >
              <span>{{ preset.label }}</span>
              <span class="font-mono opacity-70">{{ preset.priority }}</span>
            </button>

            <form
              class="flex items-center gap-1"
              @submit.prevent="applyDraft(group.name)"
            >
              <input
                v-model="drafts[group.name]"
                type="number"
                inputmode="numeric"
                step="1"
                :min="MIN_ART_JOB_PRIORITY"
                :max="MAX_ART_JOB_PRIORITY"
                :placeholder="String(group.maxPriority)"
                class="input input-bordered input-xs w-0 min-w-0 flex-1 rounded-2xl font-mono"
                :aria-label="`Priority for every pending ${group.name} job`"
                :title="`Priority from ${MIN_ART_JOB_PRIORITY} to ${MAX_ART_JOB_PRIORITY}; higher jobs run first`"
              />
              <button
                type="submit"
                class="kr-btn-xs-2xl btn-accent"
                :disabled="
                  isBusy(group.name) || draftPriority(group.name) === null
                "
              >
                <span v-if="isBusy(group.name)" class="kr-spinner-xs" />
                Set all
              </button>
            </form>
          </div>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, watch } from 'vue'
import { useArtJobStore } from '@/stores/artJobStore'
import { useUserStore } from '@/stores/userStore'
import { useArtJobPriorityStore } from '@/stores/artJobPriorityStore'
import {
  BACK_OF_QUEUE_PRIORITY,
  FRONT_OF_QUEUE_PRIORITY,
  MAX_ART_JOB_PRIORITY,
  MIN_ART_JOB_PRIORITY,
  NORMAL_QUEUE_PRIORITY,
  parseArtJobPriority,
} from '@/utils/artJobPriority'
import {
  formatArtJobPriorityRange,
  type ArtJobQueueGroup,
} from '@/utils/artJobQueueGroups'

const priorityStore = useArtJobPriorityStore()
const artJobStore = useArtJobStore()
const userStore = useUserStore()
const failedPreviews = reactive(new Set<string>())
const summary = computed(() => priorityStore.groupSummary)
const drafts = reactive<Record<string, string | number>>({})

const presets = [
  {
    label: 'Highest',
    priority: FRONT_OF_QUEUE_PRIORITY,
    className: 'btn-success',
  },
  { label: 'Normal', priority: NORMAL_QUEUE_PRIORITY, className: 'btn-ghost' },
  {
    label: 'Lowest',
    priority: BACK_OF_QUEUE_PRIORITY,
    className: 'btn-warning',
  },
]

function previewKey(group: ArtJobQueueGroup): string {
  return `${group.preview?.artImageId}:${group.preview?.version}`
}

function previewSrc(group: ArtJobQueueGroup): string {
  const preview = group.preview
  if (!preview || failedPreviews.has(previewKey(group))) return ''
  if (
    preview.isMature &&
    (userStore.isMaturityRestricted || !userStore.showMature)
  )
    return ''
  if (artJobStore.jobMaturityFilter === 'safe' && preview.isMature) return ''
  if (artJobStore.jobMaturityFilter === 'mature' && !preview.isMature) return ''
  if (preview.isPublic && !preview.isMature) {
    return `/api/art/images/${preview.artImageId}/file?v=${preview.version}`
  }
  return artJobStore.imageVersionById[preview.artImageId] === preview.version
    ? artJobStore.imageSrcById[preview.artImageId] || ''
    : ''
}

function markPreviewFailed(group: ArtJobQueueGroup): void {
  failedPreviews.add(previewKey(group))
}

watch(
  () => [artJobStore.jobMaturityFilter, userStore.showMature],
  () => {
    failedPreviews.clear()
    void priorityStore.fetchGroups()
  },
)

function isBusy(name: string): boolean {
  return priorityStore.updatingGroupNames.includes(name)
}

function isAt(group: ArtJobQueueGroup, priority: number): boolean {
  return group.minPriority === priority && group.maxPriority === priority
}

function draftPriority(name: string): number | null {
  const parsed = parseArtJobPriority(String(drafts[name] ?? ''))
  return parsed.ok ? parsed.priority : null
}

async function apply(name: string, priority: number): Promise<void> {
  await priorityStore.setGroupPriority(name, priority)
}

async function applyDraft(name: string): Promise<void> {
  const priority = draftPriority(name)
  if (priority === null) return
  if (await priorityStore.setGroupPriority(name, priority)) {
    drafts[name] = ''
  }
}

onMounted(() => {
  priorityStore.fetchGroups()
})
</script>
