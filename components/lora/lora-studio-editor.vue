<template>
  <div class="ls-editor" data-testid="lora-studio-editor">
    <section class="ls-images kr-panel space-y-3 p-4">
      <div class="flex flex-wrap items-center gap-2">
        <h2 class="kr-text-eyebrow flex-1">Training images</h2>
        <select
          :value="store.draft.folder"
          class="select select-sm select-bordered rounded-xl"
          aria-label="Images folder"
          :disabled="!store.draftEditable"
          @change="onFolder(($event.target as HTMLSelectElement).value)"
        >
          <option value="">Pick a folder…</option>
          <option
            v-for="folder in store.folders"
            :key="folder.folder"
            :value="folder.folder"
          >
            images/lora/{{ folder.folder }} ({{ folder.imageCount }})
          </option>
        </select>
        <form
          v-if="store.draftEditable"
          class="join"
          @submit.prevent="makeFolder"
        >
          <input
            v-model="newFolder"
            class="input input-sm input-bordered join-item w-36"
            placeholder="new-folder"
            aria-label="New folder name"
          />
          <button
            type="submit"
            class="btn btn-sm join-item"
            :disabled="!newFolder"
          >
            <Icon name="kind-icon:folder" class="kr-icon-4" />
          </button>
        </form>
      </div>

      <label
        v-if="store.draft.folder && store.draftEditable"
        class="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-base-300 p-4 text-center hover:border-primary"
        :class="{ 'border-primary bg-primary/5': dragging }"
        @dragover.prevent="dragging = true"
        @dragleave.prevent="dragging = false"
        @drop.prevent="onDrop"
      >
        <span v-if="store.uploading" class="kr-spinner-xs" />
        <Icon v-else name="kind-icon:upload" class="kr-icon-4" />
        <span class="text-sm">
          Drop images here or click to upload into images/lora/{{
            store.draft.folder
          }}
        </span>
        <span class="kr-text-dim-sm">PNG, JPEG or WebP, up to 25 MB each</span>
        <input
          type="file"
          class="hidden"
          accept="image/png,image/jpeg,image/webp"
          multiple
          @change="onFiles"
        />
      </label>

      <div
        v-if="store.folderImages.length"
        class="flex flex-wrap items-center gap-2"
      >
        <span class="kr-text-dim-sm flex-1">
          {{ store.selectedImages.length }} of
          {{ store.folderImages.length }} selected. Captions go after the
          trigger, class and identity tags.
        </span>
        <button
          type="button"
          class="btn btn-xs btn-ghost"
          :disabled="!store.draftEditable"
          @click="store.selectAllImages(true)"
        >
          All
        </button>
        <button
          type="button"
          class="btn btn-xs btn-ghost"
          :disabled="!store.draftEditable"
          @click="store.selectAllImages(false)"
        >
          None
        </button>
      </div>

      <div class="ls-image-grid">
        <div
          v-for="image in store.folderImages"
          :key="image.file"
          class="overflow-hidden rounded-2xl border-2 transition"
          :class="
            store.draft.selected[image.file]
              ? 'border-primary'
              : 'border-base-300 opacity-60'
          "
        >
          <button
            type="button"
            class="relative block aspect-square w-full bg-base-200"
            :aria-pressed="Boolean(store.draft.selected[image.file])"
            :aria-label="`Toggle ${image.file}`"
            :disabled="!store.draftEditable"
            @click="store.toggleImage(image.file)"
          >
            <img
              :src="image.url"
              :alt="image.file"
              class="h-full w-full object-cover"
              loading="lazy"
            />
            <span
              v-if="store.draft.selected[image.file]"
              class="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-content"
            >
              <Icon name="kind-icon:check" class="kr-icon-3" />
            </span>
          </button>
          <input
            :value="store.draft.captions[image.file] ?? image.caption"
            class="input input-xs w-full rounded-none border-0 border-t border-base-300"
            :placeholder="image.file"
            :aria-label="`Caption for ${image.file}`"
            :disabled="
              !store.draftEditable || !store.draft.selected[image.file]
            "
            @input="
              store.setCaption(
                image.file,
                ($event.target as HTMLInputElement).value,
              )
            "
          />
        </div>
      </div>
      <p
        v-if="store.draft.folder && !store.folderImages.length"
        class="kr-text-dim-sm"
      >
        This folder is empty. Upload images above, or copy them into
        images/lora/{{ store.draft.folder }} on the share and refresh.
      </p>
    </section>

    <aside class="ls-form space-y-4">
      <section class="kr-panel space-y-3 p-4">
        <h2 class="kr-text-eyebrow">Identity</h2>
        <label class="form-control">
          <span class="label-text text-xs">Name</span>
          <input
            v-model="store.draft.name"
            class="input input-sm input-bordered rounded-xl"
            placeholder="Superkate"
          />
        </label>
        <label class="form-control">
          <span class="label-text text-xs">Trigger word</span>
          <input
            v-model="store.draft.trigger"
            class="input input-sm input-bordered rounded-xl font-mono"
            placeholder="skkate"
            :disabled="Boolean(store.draft.id)"
            @blur="
              store.draft.trigger = normalizeLoraTrigger(store.draft.trigger)
            "
          />
          <span class="kr-text-dim-sm mt-1">
            A made-up word the base model has never seen. Saved as
            {{ outputName }}.safetensors
          </span>
        </label>
        <div class="grid grid-cols-2 gap-2">
          <label class="form-control">
            <span class="label-text text-xs">What it is</span>
            <select
              :value="store.draft.kind"
              class="select select-sm select-bordered rounded-xl"
              :disabled="!store.draftEditable"
              @change="
                store.setKind(
                  ($event.target as HTMLSelectElement)
                    .value as LoraTrainingKind,
                )
              "
            >
              <option
                v-for="kind in LORA_TRAINING_KINDS"
                :key="kind"
                :value="kind"
              >
                {{ kind.toLowerCase() }}
              </option>
            </select>
          </label>
          <label class="form-control">
            <span class="label-text text-xs">Class word</span>
            <input
              v-model="store.draft.classWord"
              class="input input-sm input-bordered rounded-xl"
              :placeholder="
                store.draft.kind === 'STYLE' ? 'art style' : 'woman'
              "
              :disabled="!store.draftEditable"
            />
          </label>
        </div>
        <label class="form-control">
          <span class="label-text text-xs"
            >Identity tags (in every caption)</span
          >
          <textarea
            v-model="store.draft.identityTags"
            class="textarea textarea-bordered textarea-sm rounded-xl"
            rows="2"
            placeholder="rainbow hair, freckles, septum piercing"
            :disabled="!store.draftEditable"
          />
        </label>
        <label class="label cursor-pointer justify-start gap-2">
          <input
            v-model="store.draft.isMature"
            type="checkbox"
            class="toggle toggle-sm"
          />
          <span class="label-text text-sm">Mature LoRA</span>
        </label>
        <label class="form-control">
          <span class="label-text text-xs">Notes</span>
          <textarea
            v-model="store.draft.notes"
            class="textarea textarea-bordered textarea-sm rounded-xl"
            rows="2"
          />
        </label>
      </section>

      <section class="kr-panel space-y-3 p-4">
        <h2 class="kr-text-eyebrow">Base model</h2>
        <div class="join w-full">
          <button
            v-for="architecture in LORA_TRAINING_ARCHITECTURES"
            :key="architecture"
            type="button"
            class="btn btn-sm join-item flex-1"
            :class="
              store.draft.architecture === architecture ? 'btn-primary' : ''
            "
            :disabled="!store.draftEditable"
            @click="store.setArchitecture(architecture)"
          >
            {{ architectureLabel[architecture] }}
          </button>
        </div>
        <select
          v-model="store.draft.baseModel"
          class="select select-sm select-bordered w-full rounded-xl"
          aria-label="Base model"
          :disabled="!store.draftEditable"
        >
          <option value="">Pick a base model…</option>
          <option
            v-if="
              store.draft.baseModel &&
              !store.baseModelsForDraft.some(
                (model) => model.localPath === store.draft.baseModel,
              )
            "
            :value="store.draft.baseModel"
          >
            {{ store.draft.baseModel }}
          </option>
          <option
            v-for="model in store.baseModelsForDraft"
            :key="model.id"
            :value="model.localPath"
          >
            {{ model.localPath }}
          </option>
        </select>
        <p v-if="store.draft.architecture === 'FLUX'" class="kr-text-dim-sm">
          FLUX training is slow on a 12 GB card (fp8 base, block swapping) and
          samples render on the krea2 lane.
        </p>
      </section>

      <section class="kr-panel space-y-3 p-4">
        <div class="flex items-center gap-2">
          <h2 class="kr-text-eyebrow flex-1">Training settings</h2>
          <button
            type="button"
            class="btn btn-xs btn-ghost"
            :disabled="!store.draftEditable"
            @click="store.resetSettings()"
          >
            Defaults
          </button>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <label
            v-for="field in basicFields"
            :key="field.key"
            class="form-control"
          >
            <span class="label-text text-xs">{{ field.label }}</span>
            <input
              v-model.number="store.draft.settings[field.key]"
              type="number"
              class="input input-sm input-bordered rounded-xl"
              :min="field.min"
              :max="field.max"
              :step="field.step"
              :disabled="!store.draftEditable"
            />
          </label>
        </div>
        <details class="space-y-2">
          <summary class="cursor-pointer text-sm">Advanced</summary>
          <div class="mt-2 grid grid-cols-2 gap-2">
            <label
              v-for="field in advancedFields"
              :key="field.key"
              class="form-control"
            >
              <span class="label-text text-xs">{{ field.label }}</span>
              <input
                v-model.number="store.draft.settings[field.key]"
                type="number"
                class="input input-sm input-bordered rounded-xl"
                :min="field.min"
                :max="field.max"
                :step="field.step"
                :disabled="!store.draftEditable"
              />
            </label>
            <label class="form-control">
              <span class="label-text text-xs">Optimizer</span>
              <select
                v-model="store.draft.settings.optimizer"
                class="select select-sm select-bordered rounded-xl"
                :disabled="!store.draftEditable"
              >
                <option
                  v-for="option in LORA_TRAINING_OPTIMIZERS"
                  :key="option"
                >
                  {{ option }}
                </option>
              </select>
            </label>
            <label class="form-control">
              <span class="label-text text-xs">LR schedule</span>
              <select
                v-model="store.draft.settings.lrScheduler"
                class="select select-sm select-bordered rounded-xl"
                :disabled="!store.draftEditable"
              >
                <option
                  v-for="option in LORA_TRAINING_SCHEDULERS"
                  :key="option"
                >
                  {{ option }}
                </option>
              </select>
            </label>
          </div>
          <label class="label cursor-pointer justify-start gap-2">
            <input
              v-model="store.draft.settings.flipAugment"
              type="checkbox"
              class="toggle toggle-sm"
              :disabled="!store.draftEditable"
            />
            <span class="label-text text-sm">
              Mirror images (off for asymmetric characters)
            </span>
          </label>
          <label class="label cursor-pointer justify-start gap-2">
            <input
              v-model="store.draft.settings.shuffleCaption"
              type="checkbox"
              class="toggle toggle-sm"
              :disabled="!store.draftEditable"
            />
            <span class="label-text text-sm">Shuffle caption tags</span>
          </label>
        </details>
      </section>

      <section class="kr-panel space-y-3 p-4">
        <h2 class="kr-text-eyebrow">Example renders</h2>
        <p class="kr-text-dim-sm">
          Queued on the art queue as soon as training finishes.
        </p>
        <div class="flex flex-wrap gap-1">
          <button
            v-for="style in LORA_SAMPLE_STYLES"
            :key="style.key"
            type="button"
            class="badge badge-lg cursor-pointer"
            :class="
              store.draft.samplePlan.styles.includes(style.key)
                ? 'badge-primary'
                : 'badge-ghost'
            "
            @click="toggleStyle(style.key)"
          >
            {{ style.label }}
          </button>
        </div>
        <label class="form-control">
          <span class="label-text text-xs">
            LoRA strength {{ store.draft.samplePlan.strength.toFixed(2) }}
          </span>
          <input
            v-model.number="store.draft.samplePlan.strength"
            type="range"
            min="0.3"
            max="1.2"
            step="0.05"
            class="range range-sm"
          />
        </label>
        <label class="form-control">
          <span class="label-text text-xs">Also sample on</span>
          <select
            class="select select-sm select-bordered rounded-xl"
            @change="addCheckpoint"
          >
            <option value="">Add a checkpoint…</option>
            <option
              v-for="model in store.baseModelsForDraft"
              :key="model.id"
              :value="model.localPath"
            >
              {{ model.localPath }}
            </option>
          </select>
        </label>
        <div class="flex flex-wrap gap-1">
          <button
            v-for="checkpoint in store.draft.samplePlan.checkpoints"
            :key="checkpoint"
            type="button"
            class="badge badge-outline gap-1"
            @click="removeCheckpoint(checkpoint)"
          >
            {{ checkpoint }}
            <Icon name="kind-icon:close" class="kr-icon-3" />
          </button>
        </div>
      </section>

      <section class="kr-panel sticky bottom-0 space-y-2 p-4">
        <p class="text-sm">
          {{ store.selectedImages.length }} images ·
          {{ store.draftSteps.toLocaleString() }} steps · about
          {{ durationLabel }} on the render box
        </p>
        <p class="kr-text-dim-sm">
          The art queue pauses while it trains and resumes after.
        </p>
        <ul
          v-if="store.draftProblems.length"
          class="space-y-1 text-xs text-warning"
        >
          <li v-for="problem in store.draftProblems" :key="problem">
            {{ problem }}
          </li>
        </ul>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="kr-btn btn-outline flex-1"
            :disabled="store.saving || !store.draft.trigger"
            @click="store.saveDraft(false)"
          >
            <Icon name="kind-icon:save" class="kr-icon-4" />
            Save draft
          </button>
          <button
            type="button"
            class="kr-btn-primary flex-1"
            :disabled="
              store.saving ||
              store.draftProblems.length > 0 ||
              !store.draftEditable
            "
            @click="store.saveDraft(true)"
          >
            <span v-if="store.saving" class="kr-spinner-xs" />
            <Icon v-else name="kind-icon:play" class="kr-icon-4" />
            Train
          </button>
        </div>
      </section>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useLoraTrainingStore } from '@/stores/loraTrainingStore'
import {
  LORA_SAMPLE_STYLES,
  LORA_TRAINING_ARCHITECTURES,
  LORA_TRAINING_KINDS,
  LORA_TRAINING_OPTIMIZERS,
  LORA_TRAINING_SCHEDULERS,
  loraOutputName,
  normalizeLoraTrigger,
  type LoraTrainingArchitecture,
  type LoraTrainingKind,
  type LoraTrainingSettings,
} from '@/utils/loraTraining'

type NumericSetting = {
  [K in keyof LoraTrainingSettings]: LoraTrainingSettings[K] extends number
    ? K
    : never
}[keyof LoraTrainingSettings]

type FieldSpec = {
  key: NumericSetting
  label: string
  min: number
  max: number
  step: number
}

const store = useLoraTrainingStore()
const newFolder = ref('')
const dragging = ref(false)

const architectureLabel: Record<LoraTrainingArchitecture, string> = {
  SDXL: 'SDXL / Illustrious / Pony',
  SD15: 'SD 1.5',
  FLUX: 'FLUX',
}

const basicFields: FieldSpec[] = [
  { key: 'epochs', label: 'Epochs', min: 1, max: 40, step: 1 },
  { key: 'repeats', label: 'Repeats per image', min: 1, max: 50, step: 1 },
  { key: 'networkDim', label: 'Network dim (rank)', min: 2, max: 128, step: 1 },
  { key: 'networkAlpha', label: 'Network alpha', min: 1, max: 128, step: 1 },
  {
    key: 'learningRate',
    label: 'Learning rate',
    min: 0.000001,
    max: 0.01,
    step: 0.00001,
  },
  { key: 'resolution', label: 'Resolution', min: 512, max: 1536, step: 64 },
]

const advancedFields: FieldSpec[] = [
  {
    key: 'textEncoderLearningRate',
    label: 'Text encoder LR (0 = off)',
    min: 0,
    max: 0.001,
    step: 0.00001,
  },
  { key: 'batchSize', label: 'Batch size', min: 1, max: 4, step: 1 },
  {
    key: 'saveEveryNEpochs',
    label: 'Save every N epochs',
    min: 1,
    max: 40,
    step: 1,
  },
  { key: 'keepTokens', label: 'Keep first N tags', min: 0, max: 8, step: 1 },
  { key: 'noiseOffset', label: 'Noise offset', min: 0, max: 0.2, step: 0.01 },
  { key: 'minSnrGamma', label: 'Min SNR gamma', min: 0, max: 20, step: 0.5 },
  { key: 'seed', label: 'Seed', min: 0, max: 2147483647, step: 1 },
]

const outputName = computed(() =>
  loraOutputName(store.draft.trigger || 'trigger', versionNumber.value),
)
const versionNumber = computed(() => {
  const row = store.trainings.find((item) => item.id === store.draft.id)
  return row?.version ?? 1
})
const durationLabel = computed(() => {
  const minutes = Math.max(1, Math.round(store.draftSeconds / 60))
  if (minutes < 90) return `${minutes} min`
  return `${(minutes / 60).toFixed(1)} h`
})

async function onFolder(folder: string) {
  await store.chooseFolder(folder)
}

async function makeFolder() {
  if (await store.createFolder(newFolder.value)) newFolder.value = ''
}

function onFiles(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = ''
  void store.uploadImages(files)
}

function onDrop(event: DragEvent) {
  dragging.value = false
  const files = Array.from(event.dataTransfer?.files ?? []).filter((file) =>
    /^image\/(png|jpeg|webp)$/.test(file.type),
  )
  void store.uploadImages(files)
}

function toggleStyle(key: string) {
  const styles = store.draft.samplePlan.styles
  store.draft.samplePlan.styles = styles.includes(key)
    ? styles.filter((style) => style !== key)
    : [...styles, key]
}

function addCheckpoint(event: Event) {
  const select = event.target as HTMLSelectElement
  const value = select.value
  select.value = ''
  if (!value || store.draft.samplePlan.checkpoints.includes(value)) return
  store.draft.samplePlan.checkpoints = [
    ...store.draft.samplePlan.checkpoints,
    value,
  ].slice(0, 4)
}

function removeCheckpoint(checkpoint: string) {
  store.draft.samplePlan.checkpoints =
    store.draft.samplePlan.checkpoints.filter((value) => value !== checkpoint)
}
</script>

<style scoped>
.ls-editor {
  display: grid;
  gap: 1rem;
  container-type: inline-size;
}
@media (min-width: 1024px) {
  .ls-editor {
    grid-template-columns: minmax(0, 1fr) minmax(20rem, 26rem);
    align-items: start;
  }
}
.ls-image-grid {
  display: grid;
  gap: 0.5rem;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 8.5rem), 1fr));
}
</style>
