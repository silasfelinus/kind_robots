<template>
  <div
    v-if="detail"
    class="@container space-y-4"
    data-testid="lora-studio-detail"
  >
    <section class="kr-panel flex flex-wrap items-start gap-4 p-4">
      <div class="h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-base-200">
        <img
          v-if="cover"
          :src="cover"
          :alt="training.name"
          class="h-full w-full object-cover"
        />
        <div v-else class="grid h-full place-items-center opacity-40">
          <Icon name="kind-icon:image" class="h-10 w-10" />
        </div>
      </div>
      <div class="min-w-0 flex-1 space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="kr-text-black-xl truncate">{{ training.name }}</h2>
          <span class="badge" :class="statusBadge">{{
            training.status.toLowerCase()
          }}</span>
          <span
            v-if="training.source === 'ADOPTED'"
            class="badge badge-outline"
          >
            adopted
          </span>
        </div>
        <p class="font-mono text-sm">
          {{ training.trigger }} · v{{ training.version }} ·
          {{ training.kind.toLowerCase() }} · {{ training.architecture }}
        </p>
        <p class="kr-text-dim-sm truncate">
          Base: {{ training.baseModel || 'not set' }}
        </p>
        <p v-if="detail.resource" class="kr-text-dim-sm truncate">
          Resource #{{ detail.resource.id }} · {{ detail.resource.localPath }}
        </p>
        <p v-if="training.folder" class="kr-text-dim-sm">
          {{ training.images.length }} images from images/lora/{{
            training.folder
          }}
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          v-if="isEditable"
          type="button"
          class="kr-btn btn-outline"
          @click="store.editTraining(training)"
        >
          <Icon name="kind-icon:edit" class="kr-icon-4" />
          Edit
        </button>
        <button
          v-if="isEditable && training.source === 'TRAINED'"
          type="button"
          class="kr-btn-primary"
          @click="store.submitTraining(training.id)"
        >
          <Icon name="kind-icon:play" class="kr-icon-4" />
          Train
        </button>
        <button
          v-if="training.status === 'DONE'"
          type="button"
          class="kr-btn btn-outline"
          @click="store.retrain(training.id)"
        >
          <Icon name="kind-icon:refresh" class="kr-icon-4" />
          Retrain v{{ latestVersion + 1 }}
        </button>
        <button
          v-if="isActive"
          type="button"
          class="kr-btn btn-outline btn-error"
          @click="store.cancelTraining(training.id)"
        >
          <Icon name="kind-icon:close" class="kr-icon-4" />
          Cancel
        </button>
        <button
          v-if="canRemove"
          type="button"
          class="kr-btn btn-ghost"
          :aria-label="confirmRemove ? 'Confirm remove' : 'Remove'"
          @click="remove"
        >
          <Icon name="kind-icon:trash" class="kr-icon-4" />
          <span v-if="confirmRemove">Confirm</span>
        </button>
      </div>
    </section>

    <section
      v-if="isActive || training.progress"
      class="kr-panel space-y-2 p-4"
    >
      <div class="flex items-center gap-2">
        <h3 class="kr-text-eyebrow flex-1">Training</h3>
        <span v-if="training.claimedBy" class="kr-text-dim-sm">
          on {{ training.claimedBy }}
        </span>
      </div>
      <p class="text-sm">{{ progressLine }}</p>
      <progress
        v-if="percent !== null"
        class="progress progress-info w-full"
        :value="percent"
        max="100"
      />
      <p v-if="training.status === 'PENDING'" class="kr-text-dim-sm">
        Waiting for kr-lora-train on the render box. Estimated
        {{ Math.ceil(training.estimatedSeconds / 60) }} minutes once it starts;
        the art queue pauses for that long.
      </p>
      <details v-if="training.logTail">
        <summary class="cursor-pointer text-sm">Trainer log</summary>
        <pre class="ls-log mt-2 bg-base-200">{{ training.logTail }}</pre>
      </details>
    </section>

    <section
      v-if="training.error"
      class="rounded-2xl border border-error/40 bg-error/10 p-4 text-sm text-error"
    >
      {{ training.error }}
    </section>

    <section class="kr-panel space-y-3 p-4">
      <div class="flex flex-wrap items-center gap-2">
        <h3 class="kr-text-eyebrow flex-1">Example renders</h3>
        <span class="kr-text-dim-sm">{{ detail.samples.length }}</span>
      </div>
      <div v-if="detail.samples.length" class="ls-samples">
        <figure
          v-for="(sample, index) in detail.samples"
          :key="`${sample.jobId ?? 'x'}-${index}`"
          class="overflow-hidden rounded-2xl border border-base-300"
        >
          <div class="aspect-square w-full bg-base-200">
            <img
              v-if="sample.imageUrl"
              :src="sample.imageUrl"
              :alt="`${training.trigger} ${sample.styleLabel}`"
              class="h-full w-full object-cover"
              loading="lazy"
            />
            <div
              v-else
              class="grid h-full place-items-center text-center text-xs opacity-60"
            >
              <span
                v-if="
                  sample.status === 'PENDING' || sample.status === 'RUNNING'
                "
                class="kr-spinner-xs"
              />
              <span v-else>{{
                sample.jobError || sample.status.toLowerCase()
              }}</span>
            </div>
          </div>
          <figcaption class="truncate p-2 text-xs">
            {{ sample.styleLabel }}
            <span v-if="sample.checkpoint" class="opacity-60">
              · {{ shortCheckpoint(sample.checkpoint) }}
            </span>
            <span v-else class="opacity-60">· {{ sample.engine }}</span>
          </figcaption>
        </figure>
      </div>
      <p v-else class="kr-text-dim-sm">
        No samples yet. They queue automatically when training finishes.
      </p>

      <div
        v-if="training.status === 'DONE'"
        class="space-y-2 border-t border-base-300 pt-3"
      >
        <div class="flex flex-wrap gap-1">
          <button
            v-for="style in LORA_SAMPLE_STYLES"
            :key="style.key"
            type="button"
            class="badge badge-lg cursor-pointer"
            :class="
              plan.styles.includes(style.key) ? 'badge-primary' : 'badge-ghost'
            "
            @click="toggleStyle(style.key)"
          >
            {{ style.label }}
          </button>
        </div>
        <div class="grid gap-2 @xl:grid-cols-3">
          <label class="form-control">
            <span class="label-text text-xs"
              >Strength {{ plan.strength.toFixed(2) }}</span
            >
            <input
              v-model.number="plan.strength"
              type="range"
              min="0.3"
              max="1.2"
              step="0.05"
              class="range range-sm"
            />
          </label>
          <label class="form-control">
            <span class="label-text text-xs">Per style</span>
            <input
              v-model.number="plan.imagesPerStyle"
              type="number"
              min="1"
              max="4"
              class="input input-sm input-bordered rounded-xl"
            />
          </label>
          <label class="form-control">
            <span class="label-text text-xs">Also render on</span>
            <select
              v-model="extraCheckpoint"
              class="select select-sm select-bordered rounded-xl"
              :disabled="training.architecture === 'FLUX'"
            >
              <option value="">
                {{ training.baseModel ? 'Base model only' : 'Pick one…' }}
              </option>
              <option
                v-for="model in checkpointsForArchitecture"
                :key="model.id"
                :value="model.localPath"
              >
                {{ model.localPath }}
              </option>
            </select>
          </label>
        </div>
        <button
          type="button"
          class="kr-btn-primary"
          :disabled="store.saving || sampleCount === 0"
          @click="queue"
        >
          <span v-if="store.saving" class="kr-spinner-xs" />
          <Icon v-else name="kind-icon:sparkles" class="kr-icon-4" />
          Queue {{ sampleCount }} samples
        </button>
      </div>
    </section>

    <section class="grid gap-4 @3xl:grid-cols-2">
      <div class="kr-panel space-y-2 p-4">
        <h3 class="kr-text-eyebrow">Notes</h3>
        <textarea
          v-model="notes"
          class="textarea textarea-bordered textarea-sm w-full rounded-xl"
          rows="4"
        />
        <div class="flex items-center gap-2">
          <label class="label flex-1 cursor-pointer justify-start gap-2">
            <input
              v-model="isMature"
              type="checkbox"
              class="toggle toggle-sm"
            />
            <span class="label-text text-sm">Mature</span>
          </label>
          <button type="button" class="kr-btn btn-outline" @click="saveNotes">
            <Icon name="kind-icon:save" class="kr-icon-4" />
            Save
          </button>
        </div>
      </div>
      <div class="kr-panel space-y-2 p-4">
        <h3 class="kr-text-eyebrow">Settings</h3>
        <dl class="grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
          <template v-for="row in settingRows" :key="row.label">
            <dt class="opacity-60">{{ row.label }}</dt>
            <dd class="font-mono">{{ row.value }}</dd>
          </template>
        </dl>
        <div
          v-if="detail.versions.length > 1"
          class="flex flex-wrap gap-1 pt-2"
        >
          <button
            v-for="version in detail.versions"
            :key="version.id"
            type="button"
            class="badge badge-lg cursor-pointer"
            :class="
              version.id === training.id ? 'badge-primary' : 'badge-ghost'
            "
            @click="store.openTraining(version.id)"
          >
            v{{ version.version }} · {{ version.status.toLowerCase() }}
          </button>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useLoraTrainingStore } from '@/stores/loraTrainingStore'
import { renderableArtPath } from '@/utils/artImageSrc'
import {
  LORA_SAMPLE_STYLES,
  LORA_TRAINING_EDITABLE_STATUSES,
  type LoraSamplePlan,
} from '@/utils/loraTraining'

const store = useLoraTrainingStore()
const detail = computed(() => store.detail)
const training = computed(() => store.detail!.training)
const confirmRemove = ref(false)
const extraCheckpoint = ref('')
const notes = ref('')
const isMature = ref(false)
const plan = ref<LoraSamplePlan>({
  styles: [],
  strength: 0.8,
  imagesPerStyle: 1,
  checkpoints: [],
})

watch(
  () => store.detail?.training.id,
  () => {
    const row = store.detail?.training
    if (!row) return
    plan.value = { ...row.samplePlan, checkpoints: [] }
    notes.value = row.notes
    isMature.value = row.isMature
    extraCheckpoint.value = ''
    confirmRemove.value = false
  },
  { immediate: true },
)

onMounted(() => store.fetchBaseModels())

const isActive = computed(
  () =>
    training.value.status === 'PENDING' || training.value.status === 'TRAINING',
)
const isEditable = computed(() =>
  LORA_TRAINING_EDITABLE_STATUSES.includes(training.value.status),
)
const canRemove = computed(
  () =>
    isEditable.value ||
    (training.value.status === 'DONE' && training.value.source === 'ADOPTED'),
)
const latestVersion = computed(() =>
  Math.max(
    ...(detail.value?.versions ?? []).map((version) => version.version),
    1,
  ),
)
const checkpointsForArchitecture = computed(() =>
  store.baseModels.filter(
    (model) => model.architecture === training.value.architecture,
  ),
)
const cover = computed(() => {
  const sample = detail.value?.samples.find((item) => item.imageUrl)
  return (
    renderableArtPath(sample?.imageUrl) ||
    renderableArtPath(detail.value?.resource?.imagePath) ||
    renderableArtPath(detail.value?.resource?.previewImageUrl)
  )
})
const statusBadge = computed(
  () =>
    ({
      DRAFT: 'badge-ghost',
      PENDING: 'badge-warning',
      TRAINING: 'badge-info',
      DONE: 'badge-success',
      FAILED: 'badge-error',
      CANCELLED: 'badge-neutral',
    })[training.value.status] ?? 'badge-ghost',
)
const percent = computed(() => {
  const progress = training.value.progress
  if (!progress?.step || !progress.totalSteps) return null
  return Math.min(100, Math.round((progress.step / progress.totalSteps) * 100))
})
const progressLine = computed(() => {
  const progress = training.value.progress
  if (!progress) return 'Queued.'
  const parts = [progress.message || progress.phase]
  if (progress.step && progress.totalSteps) {
    parts.push(`step ${progress.step}/${progress.totalSteps}`)
  }
  if (progress.epoch && progress.totalEpochs) {
    parts.push(`epoch ${progress.epoch}/${progress.totalEpochs}`)
  }
  if (typeof progress.loss === 'number')
    parts.push(`loss ${progress.loss.toFixed(4)}`)
  if (progress.secondsPerStep && progress.step && progress.totalSteps) {
    const remaining = Math.round(
      ((progress.totalSteps - progress.step) * progress.secondsPerStep) / 60,
    )
    parts.push(`about ${remaining} min left`)
  }
  return parts.join(' · ')
})
const sampleCount = computed(() => {
  const lanes =
    training.value.architecture === 'FLUX'
      ? 1
      : (training.value.baseModel ? 1 : 0) + (extraCheckpoint.value ? 1 : 0)
  return plan.value.styles.length * plan.value.imagesPerStyle * lanes
})
const settingRows = computed(() => {
  const settings = training.value.settings
  return [
    {
      label: 'Epochs × repeats',
      value: `${settings.epochs} × ${settings.repeats}`,
    },
    {
      label: 'Dim / alpha',
      value: `${settings.networkDim} / ${settings.networkAlpha}`,
    },
    { label: 'Learning rate', value: settings.learningRate },
    {
      label: 'Text encoder LR',
      value: settings.textEncoderLearningRate || 'off',
    },
    { label: 'Resolution', value: settings.resolution },
    {
      label: 'Optimizer',
      value: `${settings.optimizer} · ${settings.lrScheduler}`,
    },
    { label: 'Steps', value: training.value.estimatedSteps.toLocaleString() },
    {
      label: 'Output',
      value:
        training.value.outputFile || `${training.value.outputName}.safetensors`,
    },
  ]
})

function shortCheckpoint(value: string) {
  return (
    value
      .split('/')
      .pop()
      ?.replace(/\.safetensors$/, '') ?? value
  )
}

function toggleStyle(key: string) {
  plan.value.styles = plan.value.styles.includes(key)
    ? plan.value.styles.filter((style) => style !== key)
    : [...plan.value.styles, key]
}

function queue() {
  void store.queueSamples(training.value.id, {
    ...plan.value,
    checkpoints: extraCheckpoint.value ? [extraCheckpoint.value] : [],
  })
}

function saveNotes() {
  void store.updateDetails(training.value.id, {
    notes: notes.value,
    isMature: isMature.value,
  })
}

function remove() {
  if (!confirmRemove.value) {
    confirmRemove.value = true
    return
  }
  void store.cancelTraining(training.value.id)
}
</script>

<style scoped>
.ls-samples {
  display: grid;
  gap: 0.5rem;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 10rem), 1fr));
}
.ls-log {
  max-height: 18rem;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
  font-size: 0.7rem;
  line-height: 1.35;
  border-radius: 1rem;
  padding: 0.75rem;
}
</style>
