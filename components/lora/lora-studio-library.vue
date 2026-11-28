<template>
  <div class="@container space-y-6" data-testid="lora-studio-library">
    <section v-if="store.activeTrainings.length" class="space-y-2">
      <h2 class="kr-text-eyebrow">On the render box</h2>
      <button
        v-for="row in store.activeTrainings"
        :key="row.id"
        type="button"
        class="kr-panel flex w-full items-center gap-3 p-3 text-left hover:border-primary"
        @click="store.openTraining(row.id)"
      >
        <Icon
          name="kind-icon:flask"
          class="kr-icon-4 shrink-0"
          :class="row.status === 'TRAINING' ? 'text-info' : 'opacity-60'"
        />
        <div class="min-w-0 flex-1">
          <p class="truncate font-semibold">
            {{ row.name }}
            <span class="opacity-60">v{{ row.version }}</span>
          </p>
          <p class="kr-text-dim-sm truncate">
            {{ statusLine(row) }}
          </p>
          <progress
            v-if="progressPercent(row) !== null"
            class="progress progress-info mt-1 w-full"
            :value="progressPercent(row) ?? 0"
            max="100"
          />
        </div>
        <span class="badge" :class="statusBadge(row.status)">
          {{ row.status.toLowerCase() }}
        </span>
      </button>
    </section>

    <section class="space-y-2">
      <div class="flex items-center gap-2">
        <h2 class="kr-text-eyebrow flex-1">Site LoRAs</h2>
        <span class="kr-text-dim-sm">{{ store.siteLoras.length }}</span>
      </div>
      <div v-if="!store.siteLoras.length" class="kr-panel kr-text-dim-sm p-4">
        No site LoRAs yet. Train one from a folder below, or adopt an existing
        LoRA (the Zuzu cast, say) at the bottom of this page.
      </div>
      <div class="ls-grid">
        <button
          v-for="row in store.siteLoras"
          :key="row.id"
          type="button"
          class="kr-panel group flex flex-col overflow-hidden p-0 text-left hover:border-primary"
          :data-testid="`lora-studio-card-${row.id}`"
          @click="store.openTraining(row.id)"
        >
          <div class="aspect-square w-full bg-base-200">
            <img
              v-if="coverOf(row)"
              :src="coverOf(row)"
              :alt="row.name"
              class="h-full w-full object-cover"
              loading="lazy"
            />
            <div v-else class="grid h-full place-items-center opacity-40">
              <Icon name="kind-icon:image" class="h-10 w-10" />
            </div>
          </div>
          <div class="space-y-1 p-3">
            <p class="truncate font-semibold">{{ row.name }}</p>
            <p class="truncate font-mono text-xs opacity-70">
              {{ row.trigger }} · v{{ row.version }}
            </p>
            <div class="flex flex-wrap gap-1">
              <span class="badge badge-sm">{{ row.kind.toLowerCase() }}</span>
              <span class="badge badge-sm badge-ghost">{{
                row.architecture
              }}</span>
              <span
                v-if="row.source === 'ADOPTED'"
                class="badge badge-sm badge-outline"
              >
                adopted
              </span>
              <span v-if="row.isMature" class="badge badge-sm badge-error"
                >mature</span
              >
            </div>
          </div>
        </button>
      </div>
    </section>

    <section v-if="store.drafts.length" class="space-y-2">
      <h2 class="kr-text-eyebrow">Drafts and stopped runs</h2>
      <div class="grid gap-2 @3xl:grid-cols-2">
        <div
          v-for="row in store.drafts"
          :key="row.id"
          class="kr-panel flex items-center gap-3 p-3"
        >
          <div class="min-w-0 flex-1">
            <p class="truncate font-semibold">
              {{ row.name }} <span class="opacity-60">v{{ row.version }}</span>
            </p>
            <p class="kr-text-dim-sm truncate">
              {{ row.images.length }} images · {{ row.folder || 'no folder' }}
            </p>
            <p v-if="row.error" class="truncate text-xs text-error">
              {{ row.error }}
            </p>
          </div>
          <span class="badge" :class="statusBadge(row.status)">
            {{ row.status.toLowerCase() }}
          </span>
          <button
            type="button"
            class="kr-btn btn-outline"
            aria-label="Edit"
            @click="store.editTraining(row)"
          >
            <Icon name="kind-icon:edit" class="kr-icon-4" />
          </button>
          <button
            type="button"
            class="kr-btn btn-ghost"
            aria-label="Details"
            @click="store.openTraining(row.id)"
          >
            <Icon name="kind-icon:chevron-right" class="kr-icon-4" />
          </button>
        </div>
      </div>
    </section>

    <section class="space-y-2">
      <div class="flex items-center gap-2">
        <h2 class="kr-text-eyebrow flex-1">Folders in images/lora</h2>
        <span class="kr-text-dim-sm">{{ store.folders.length }}</span>
      </div>
      <p class="kr-text-dim-sm">
        Drop images into images/lora/&lt;name&gt;/ on the share and they show up
        here as a LoRA waiting to be trained.
      </p>
      <div class="ls-grid">
        <div
          v-for="folder in store.folders"
          :key="folder.folder"
          class="kr-panel flex flex-col overflow-hidden p-0"
        >
          <div class="aspect-square w-full bg-base-200">
            <img
              v-if="folder.coverUrl"
              :src="folder.coverUrl"
              :alt="folder.folder"
              class="h-full w-full object-cover"
              loading="lazy"
            />
            <div v-else class="grid h-full place-items-center opacity-40">
              <Icon name="kind-icon:folder" class="h-10 w-10" />
            </div>
          </div>
          <div class="flex flex-1 flex-col gap-2 p-3">
            <p class="truncate font-semibold">{{ folder.folder }}</p>
            <p class="kr-text-dim-sm">
              {{ folder.imageCount }} image{{
                folder.imageCount === 1 ? '' : 's'
              }}
              <span v-if="folder.trainingIds.length">
                · {{ folder.trainingIds.length }} LoRA{{
                  folder.trainingIds.length === 1 ? '' : 's'
                }}
              </span>
            </p>
            <button
              type="button"
              class="kr-btn-primary mt-auto"
              :disabled="folder.imageCount === 0"
              @click="store.startFromFolder(folder.folder)"
            >
              <Icon name="kind-icon:wand" class="kr-icon-4" />
              {{ folder.trainingIds.length ? 'New LoRA' : 'Make LoRA' }}
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="kr-panel space-y-3 p-4">
      <h2 class="kr-text-eyebrow">Adopt an existing LoRA</h2>
      <p class="kr-text-dim-sm">
        Bring a LoRA that is already in the library into the studio, so it gets
        style samples, notes and a retrain path. The Resource is not changed.
      </p>
      <form class="flex flex-wrap gap-2" @submit.prevent="search">
        <input
          v-model="adoptSearch"
          type="search"
          class="input input-sm input-bordered min-w-0 flex-1 rounded-xl"
          placeholder="Search by name, trigger or file (e.g. zuzu)"
          aria-label="Search LoRAs"
        />
        <select
          v-model="adoptKind"
          class="select select-sm select-bordered rounded-xl"
          aria-label="Kind"
        >
          <option v-for="kind in LORA_TRAINING_KINDS" :key="kind" :value="kind">
            {{ kind.toLowerCase() }}
          </option>
        </select>
        <button type="submit" class="kr-btn btn-outline">
          <Icon name="kind-icon:search" class="kr-icon-4" />
          Search
        </button>
      </form>
      <ul v-if="store.adoptResults.length" class="divide-y divide-base-300">
        <li
          v-for="resource in store.adoptResults"
          :key="resource.id"
          class="flex items-center gap-3 py-2"
        >
          <img
            v-if="resourceCover(resource)"
            :src="resourceCover(resource)"
            :alt="resource.customLabel || resource.name"
            class="h-12 w-12 shrink-0 rounded-xl object-cover"
            loading="lazy"
          />
          <div
            v-else
            class="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-base-200"
          >
            <Icon name="kind-icon:image" class="kr-icon-4 opacity-40" />
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate font-semibold">
              {{ resource.customLabel || resource.name }}
            </p>
            <p class="truncate font-mono text-xs opacity-60">
              #{{ resource.id }} · {{ resource.localPath }}
            </p>
          </div>
          <button
            v-if="resource.trainingId"
            type="button"
            class="kr-btn btn-ghost"
            @click="store.openTraining(resource.trainingId)"
          >
            Open
          </button>
          <button
            v-else
            type="button"
            class="kr-btn btn-outline"
            @click="store.adopt({ resourceId: resource.id, kind: adoptKind })"
          >
            <Icon name="kind-icon:plus" class="kr-icon-4" />
            Adopt
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  useLoraTrainingStore,
  type LoraStudioResource,
  type LoraStudioTraining,
} from '@/stores/loraTrainingStore'
import { renderableArtPath } from '@/utils/artImageSrc'
import {
  LORA_TRAINING_KINDS,
  type LoraTrainingKind,
} from '@/utils/loraTraining'

const store = useLoraTrainingStore()
const adoptSearch = ref('')
const adoptKind = ref<LoraTrainingKind>('CHARACTER')

function search() {
  void store.searchAdoptable(adoptSearch.value)
}

function resourceCover(resource: LoraStudioResource | null | undefined) {
  return (
    renderableArtPath(resource?.imagePath) ||
    renderableArtPath(resource?.previewImageUrl)
  )
}

function coverOf(row: LoraStudioTraining) {
  return resourceCover(row.resource)
}

function progressPercent(row: LoraStudioTraining): number | null {
  const step = row.progress?.step
  const total = row.progress?.totalSteps
  if (!step || !total) return null
  return Math.min(100, Math.round((step / total) * 100))
}

function statusLine(row: LoraStudioTraining) {
  if (row.status === 'PENDING') {
    return `Waiting for the render box · ${row.images.length} images · about ${Math.ceil(row.estimatedSeconds / 60)} min`
  }
  const progress = row.progress
  if (!progress) return 'Starting…'
  const parts = [progress.phase]
  if (progress.step && progress.totalSteps) {
    parts.push(`step ${progress.step}/${progress.totalSteps}`)
  }
  if (progress.epoch && progress.totalEpochs) {
    parts.push(`epoch ${progress.epoch}/${progress.totalEpochs}`)
  }
  if (typeof progress.loss === 'number') {
    parts.push(`loss ${progress.loss.toFixed(4)}`)
  }
  return parts.join(' · ')
}

function statusBadge(status: string) {
  return (
    {
      DRAFT: 'badge-ghost',
      PENDING: 'badge-warning',
      TRAINING: 'badge-info',
      DONE: 'badge-success',
      FAILED: 'badge-error',
      CANCELLED: 'badge-neutral',
    }[status] ?? 'badge-ghost'
  )
}
</script>

<style scoped>
.ls-grid {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 11rem), 1fr));
}
</style>
