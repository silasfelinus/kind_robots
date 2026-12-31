<template>
  <div
    class="kr-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 lg:flex-row lg:overflow-hidden"
  >
    <section
      class="relative h-[45%] min-h-64 shrink-0 overflow-hidden rounded-2xl border border-primary/30 bg-base-300 lg:h-auto lg:flex-1"
      aria-label="Figure preview"
    >
      <holodeck-mesh-stage
        v-if="phase === 'model' && canShowOutput && store.meshUrl"
        :src="store.meshUrl"
        label="Finished 3D base body. Drag to turn it."
      />
      <img
        v-else-if="canShowOutput && store.imageUrl"
        :src="store.imageUrl"
        alt="Selected figure reference"
        class="absolute inset-x-0 top-0 bottom-9 h-[calc(100%-2.25rem)] w-full object-contain"
      />
      <div v-else class="absolute inset-0 grid place-items-center">
        <icon name="kind-icon:layers" class="size-16 text-primary/50" />
      </div>
      <p
        class="absolute inset-x-0 bottom-0 bg-base-100/90 p-2 text-sm"
        role="status"
      >
        {{ statusText }}
      </p>
    </section>

    <form
      class="flex shrink-0 flex-col gap-3 rounded-2xl border border-base-content/10 bg-base-100 p-3 lg:w-96 lg:overflow-y-auto"
      @submit.prevent="store.createReference()"
    >
      <div v-if="phase === 'references'" class="contents">
        <h2 class="text-base font-bold">Character sheet</h2>
        <label class="flex flex-col gap-1 text-sm">
          <span class="font-semibold">Saved sheets on this browser</span>
          <select
            class="select w-full"
            :value="store.activeSheetId"
            :disabled="store.submitting || store.addingViews"
            @change="openSavedSheet"
          >
            <option value="">Quick workspace</option>
            <option
              v-for="sheet in store.savedSheets"
              :key="sheet.id"
              :value="sheet.id"
            >
              {{ sheet.name }}
            </option>
          </select>
        </label>
        <div class="flex flex-wrap items-end gap-2">
          <label class="flex min-w-32 flex-1 flex-col gap-1 text-sm">
            <span class="font-semibold">New sheet name</span>
            <input v-model="newName" maxlength="60" class="input w-full" />
          </label>
          <button
            type="button"
            class="btn btn-outline"
            :disabled="!newName.trim() || store.submitting || store.addingViews"
            @click="addSavedSheet"
          >
            New sheet
          </button>
        </div>
        <template v-if="turnaround">
          <label
            v-if="turnaround.spec.variant === 'clothed'"
            class="flex flex-col gap-1 text-sm"
          >
            <span class="font-semibold">Reference pictures (optional)</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              class="file-input w-full"
              :disabled="store.busy || turnaround.preparingReferences"
              @change="pickReferences"
            />
          </label>
          <figure-forge-gallery-picker
            v-if="turnaround.spec.variant === 'clothed'"
            :key="'activeSheetId' in store ? String(store.activeSheetId) : ''"
            :disabled="store.busy || turnaround.preparingReferences"
            @references="turnaround.setReferenceFiles"
          />
          <div
            v-if="turnaround.referenceSources.length"
            class="grid grid-cols-4 gap-2"
          >
            <img
              v-for="(src, index) in turnaround.referenceSources"
              :key="src"
              :src="src"
              :alt="`Reference ${index + 1}`"
              class="aspect-square w-full rounded object-cover"
            />
          </div>
          <button
            v-if="turnaround.referenceSources.length"
            type="button"
            class="btn btn-ghost btn-sm self-start"
            :disabled="store.busy"
            @click="clearReferences"
          >
            Clear pictures
          </button>
          <label class="flex flex-col gap-1 text-sm">
            <span class="font-semibold">Reference type</span>
            <select
              v-model="turnaround.spec.variant"
              class="select w-full"
              :disabled="store.busy || store.namedOptionsLocked"
              @change="clearReferences"
            >
              <option value="clothed">Clothed</option>
              <option v-if="userStore.showMature" value="anatomy">
                Private adult anatomy (no uploads)
              </option>
            </select>
          </label>
          <label
            v-if="turnaround.spec.variant === 'anatomy'"
            class="flex items-start gap-2 text-sm"
          >
            <input
              v-model="turnaround.spec.fictionalAdultConfirmed"
              :disabled="store.busy || store.namedOptionsLocked"
              type="checkbox"
              class="checkbox"
            />
            <span
              >This is an invented adult character. Do not use a reference
              picture of a real person for this option.</span
            >
          </label>
          <div
            v-if="turnaround.spec.variant === 'anatomy'"
            class="flex flex-col gap-2"
          >
            <label class="flex items-start gap-2 text-sm">
              <input
                v-model="turnaround.spec.matchOriginalArt"
                :disabled="store.busy || store.namedOptionsLocked"
                type="checkbox"
                class="checkbox"
                @change="clearReferences"
              />
              <span>Match approved original character art</span>
            </label>
            <label
              v-if="turnaround.spec.matchOriginalArt"
              class="flex flex-col gap-1 text-sm"
            >
              <span class="font-semibold">Approved original character PNG</span>
              <input
                type="file"
                accept="image/png"
                class="file-input w-full"
                :disabled="store.busy || turnaround.preparingReferences"
                @change="pickReferences"
              />
            </label>
            <p class="text-sm">
              Use the unmodified approved Debbie pose sheet PNG to match her.
              Other uploads and photos are not accepted in private anatomy. With
              matching off, the studio makes a new body from settings.
            </p>
            <button
              type="button"
              class="btn btn-outline self-start"
              :disabled="store.busy"
              @click="$emit('existingArt')"
            >
              Upload original art instead
            </button>
          </div>
          <label
            v-if="
              userStore.showMature &&
              turnaround.spec.variant === 'clothed' &&
              'markMature' in turnaround.spec
            "
            class="flex items-start gap-2 text-sm"
          >
            <input
              v-model="turnaround.spec.markMature"
              :disabled="store.busy || store.namedOptionsLocked"
              type="checkbox"
              class="checkbox"
            />
            <span>Mark the clothed reference and its model as mature</span>
          </label>
          <p v-if="turnaround.spec.variant === 'clothed'" class="text-sm">
            Use pictures you own or have permission to use. Get consent before
            uploading a photograph of another person.
          </p>
        </template>
        <p v-else class="text-sm">
          This older workflow creates a private anatomy reference from a
          description. For clothed art, use the studio’s Art library instead.
        </p>
        <p v-if="store.namedOptionsLocked" class="text-xs">
          This sheet keeps the same settings for every angle. Start a new sheet
          to change them.
        </p>
        <div class="grid grid-cols-2 gap-2">
          <label
            v-for="control in controls"
            :key="control.key"
            class="flex min-w-0 flex-col gap-1 text-sm"
          >
            <span class="font-semibold">{{ control.label }}</span>
            <select
              v-model="store.spec[control.key]"
              class="select select-bordered w-full"
              :disabled="store.busy || store.namedOptionsLocked"
            >
              <option
                v-for="(option, value) in control.options"
                :key="value"
                :value="value"
              >
                {{ option.label }}
              </option>
            </select>
          </label>
        </div>

        <div v-if="turnaround" class="grid grid-cols-2 gap-2">
          <label class="flex flex-col gap-1 text-sm">
            <span class="font-semibold">Hair</span>
            <select
              v-model="store.spec.hair"
              class="select w-full"
              :disabled="store.busy || store.namedOptionsLocked"
            >
              <option value="reference">Keep hair</option>
              <option value="none">No hair</option>
            </select>
          </label>
          <label
            v-if="turnaround.spec.variant === 'clothed'"
            class="flex flex-col gap-1 text-sm"
          >
            <span class="font-semibold">Clothing finish</span>
            <select
              v-model="store.spec.clothingFinish"
              class="select w-full"
              :disabled="store.busy || store.namedOptionsLocked"
            >
              <option value="standard">Standard</option>
              <option value="sheer-layer">Sheer over an opaque outfit</option>
            </select>
          </label>
        </div>

        <label
          v-if="!turnaround || turnaround.spec.variant === 'clothed'"
          class="flex flex-col gap-1 text-sm"
        >
          <span class="font-semibold">Describe the body</span>
          <textarea
            v-model="store.spec.details"
            class="textarea textarea-bordered min-h-24 w-full"
            :maxlength="FIGURE_DETAILS_MAX"
            :disabled="store.busy || store.namedOptionsLocked"
            placeholder="broad shoulders, soft belly, strong thighs, wide nose"
          />
        </label>
        <p v-if="turnaround?.preparingReferences" class="text-sm" role="status">
          Preparing reference pictures…
        </p>
        <p v-if="store.refusal" class="text-sm text-warning" role="alert">
          {{ store.refusal }}
        </p>
        <p
          v-if="!turnaround && !userStore.showMature"
          class="text-sm text-warning"
          role="alert"
        >
          Turn on mature content in your account to use this page.
        </p>

        <button
          v-if="turnaround"
          type="button"
          class="btn btn-primary"
          :disabled="!store.canQueueTurnaround"
          @click="store.queueTurnaround()"
        >
          {{
            store.addingViews ? 'Queuing angles…' : 'Generate all four views'
          }}
        </button>
        <button
          type="submit"
          class="btn"
          :class="turnaround ? 'btn-outline' : 'btn-primary'"
          :disabled="
            store.busy ||
            Boolean(store.refusal) ||
            !(turnaround?.canCreateReference ?? userStore.showMature)
          "
        >
          {{
            turnaround
              ? 'Render selected view'
              : store.imageId
                ? 'Try another reference'
                : 'Create reference'
          }}
        </button>
      </div>
      <template v-if="turnaround">
        <fieldset class="flex flex-wrap gap-1">
          <legend class="mb-1 text-sm font-semibold">Viewing angle</legend>
          <button
            v-for="view in turnaround.viewOrder"
            :key="view"
            type="button"
            class="btn btn-sm capitalize"
            :class="
              turnaround.activeView === view ? 'btn-primary' : 'btn-outline'
            "
            :aria-pressed="turnaround.activeView === view"
            :disabled="store.busy"
            @click="turnaround.setActiveView(view)"
          >
            {{ view }}
          </button>
        </fieldset>
        <p class="text-xs">
          You can render the angles together or one at a time. A 3D job uses
          your selected rendered angle.
        </p>
        <template
          v-if="
            phase === 'references' &&
            canShowOutput &&
            turnaround.exportTurnaroundSheet
          "
        >
          <p class="text-sm" role="status">
            {{ store.readyAngles }} of 4 views ready
            <template v-if="store.queuedAngles">
              · {{ store.queuedAngles }} queued
            </template>
          </p>
          <button
            type="button"
            class="btn btn-outline"
            :disabled="
              !turnaround.canExportTurnaroundSheet ||
              turnaround.exportingTurnaroundSheet
            "
            @click="turnaround.exportTurnaroundSheet?.()"
          >
            {{
              turnaround.exportingTurnaroundSheet
                ? 'Preparing sheet…'
                : 'Download 360° sheet'
            }}
          </button>
          <p
            v-if="
              !turnaround.canExportTurnaroundSheet &&
              !turnaround.exportingTurnaroundSheet
            "
            class="text-xs"
          >
            Render all four angles to download a single sheet.
          </p>
        </template>
      </template>
      <button
        v-if="phase === 'references' && canShowOutput && store.imageId"
        type="button"
        class="btn btn-outline"
        @click="$emit('model')"
      >
        Continue to 3D model
      </button>
      <p
        v-if="phase === 'model' && (!canShowOutput || !store.imageId)"
        class="text-sm"
      >
        Render a reference view first.
      </p>
      <div
        v-if="phase === 'model' && canShowOutput && store.imageId"
        class="flex items-end gap-2"
      >
        <label class="flex min-w-0 flex-1 flex-col gap-1 text-sm">
          <span class="font-semibold">3D engine</span>
          <select
            v-model="store.profile"
            class="select select-bordered w-full"
            :disabled="store.busy"
          >
            <option v-if="!turnaround" value="v2.1">
              Hunyuan 2.1, shape only
            </option>
            <option value="mv-turbo">Hunyuan turbo, fast</option>
            <option value="trellis2">Trellis 2, with color</option>
          </select>
        </label>
        <button
          type="button"
          class="btn btn-secondary"
          :disabled="store.busy"
          @click="store.createMesh()"
        >
          Make 3D
        </button>
      </div>

      <a
        v-if="phase === 'model' && canShowOutput && store.meshUrl"
        class="btn btn-outline"
        :href="store.meshUrl"
        :download="`figure-${store.meshJobId}.glb`"
      >
        Download GLB
      </a>
      <NuxtLink
        v-if="
          phase === 'model' && canShowOutput && store.meshUrl && store.meshJobId
        "
        :to="{ path: '/admin/holodeck', query: { mesh: store.meshJobId } }"
        class="btn btn-outline"
      >
        Review this model
      </NuxtLink>
      <p v-if="store.error" class="text-sm text-error" role="alert">
        {{ store.error }}
      </p>
      <section
        v-if="
          phase === 'references' &&
          turnaround &&
          store.activeSheetId &&
          store.spec.variant === 'clothed' &&
          !store.spec.markMature
        "
        class="mt-3 space-y-2 rounded-2xl border border-base-300 p-3"
        aria-label="Expression sheet"
      >
        <h3 class="font-semibold">Expression sheet</h3>
        <p class="text-sm">
          Optional. Use the selected clothed reference pictures to make a
          separate sheet of six expressions. It won’t change the body views or
          mesh input.
        </p>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="!store.canGenerateExpression"
            @click="store.generateExpression()"
          >
            {{
              store.expressionUrl
                ? 'Regenerate expression sheet'
                : 'Generate expression sheet'
            }}
          </button>
          <a
            v-if="store.expressionUrl"
            class="btn btn-outline btn-sm"
            :href="store.expressionUrl"
            download="character-expressions.png"
            >Download expression sheet</a
          >
        </div>
        <p v-if="store.expressionStatus" role="status" class="text-sm">
          {{ store.expressionStatus }}
        </p>
        <img
          v-if="store.expressionUrl"
          :src="store.expressionUrl"
          class="w-full max-w-xl rounded-xl"
          alt="Saved expression sheet: neutral, smile, laugh, angry, sad, surprised"
        />
      </section>
    </form>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useFigureForgeStore } from '@/stores/figureForgeStore'
import { useUserStore } from '@/stores/userStore'
import {
  FIGURE_AGES,
  FIGURE_BODIES,
  FIGURE_BUILDS,
  FIGURE_DETAILS_MAX,
  FIGURE_ENGINES,
  FIGURE_POSES,
  FIGURE_STYLES,
} from '@/utils/figureForge'

const store = useFigureForgeStore()
const userStore = useUserStore()
const newName = ref('')

function openSavedSheet(event: Event) {
  store.selectSheet((event.currentTarget as HTMLSelectElement).value)
}

function addSavedSheet() {
  if (store.newNamedSheet(newName.value)) newName.value = ''
}
defineProps<{ phase: 'references' | 'model' }>()
defineEmits<{ model: []; existingArt: [] }>()

type View = 'front' | 'left' | 'back' | 'right'
type Turnaround = {
  spec: {
    variant: 'clothed' | 'anatomy'
    fictionalAdultConfirmed: boolean
    matchOriginalArt?: boolean
    markMature?: boolean
  }
  canCreateReference: boolean
  referenceSources: string[]
  preparingReferences: boolean
  setReferenceFiles: (files: File[]) => void
  clearReferenceFiles: () => void
  activeView: View
  viewOrder: readonly View[]
  setActiveView: (view: View) => void
  canExportTurnaroundSheet?: boolean
  exportingTurnaroundSheet?: boolean
  exportTurnaroundSheet?: () => Promise<void>
}

const turnaround = computed(() => {
  const candidate = store as unknown as Partial<Turnaround>
  return typeof candidate.setReferenceFiles === 'function'
    ? (candidate as Turnaround)
    : null
})

const canShowOutput = computed(
  () =>
    (turnaround.value?.spec.variant === 'clothed' &&
      !turnaround.value.spec.markMature) ||
    userStore.showMature,
)

function pickReferences(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  turnaround.value?.setReferenceFiles(Array.from(input.files ?? []))
  input.value = ''
}

function clearReferences() {
  turnaround.value?.clearReferenceFiles()
}

type FigureControl = {
  key: 'body' | 'age' | 'build' | 'style' | 'pose' | 'engine'
  label: string
  options: Record<string, { label: string }>
}

const controls: FigureControl[] = [
  { key: 'body', label: 'Body', options: FIGURE_BODIES },
  { key: 'age', label: 'Age', options: FIGURE_AGES },
  { key: 'build', label: 'Build', options: FIGURE_BUILDS },
  { key: 'style', label: 'Proportions', options: FIGURE_STYLES },
  { key: 'pose', label: 'Pose', options: FIGURE_POSES },
  { key: 'engine', label: 'Image engine', options: FIGURE_ENGINES },
]

const statusText = computed(() => {
  const waiting = store.jobStatus === 'RUNNING' ? 'rendering' : 'in the queue'
  if (store.stage === 'image') return `Reference is ${waiting}.`
  if (store.stage === 'mesh') return `3D model is ${waiting}.`
  if (store.stage === 'review')
    return 'Review the reference before making it 3D.'
  if (store.stage === 'done') return 'Drag to turn it.'
  return 'Your selected figure view will appear here.'
})
</script>
