<template>
  <section
    class="min-h-0 flex-1 overflow-hidden flex flex-col"
    data-testid="dream-studio-derivative-composer"
  >
    <div class="grid shrink-0 grid-cols-2 gap-2 border-b border-base-300 p-2">
      <button
        v-for="item in availablePresets"
        :key="item.key"
        type="button"
        class="relative min-h-24 overflow-hidden rounded-xl bg-neutral text-left text-neutral-content"
        :class="preset === item.key ? 'ring-2 ring-primary' : ''"
        :aria-pressed="preset === item.key"
        @click="choosePreset(item.key)"
      >
        <img
          :src="presetCover(item.key, item.kind)"
          alt=""
          class="absolute inset-0 size-full object-cover"
        />
        <div
          class="absolute inset-0 bg-linear-to-t from-neutral via-neutral/50 to-transparent"
        />
        <span class="absolute inset-x-0 bottom-0 p-2 text-sm font-bold">{{
          item.name
        }}</span>
      </button>
    </div>
    <div class="kr-scroll min-h-0 flex-1 space-y-3 p-3">
      <p class="text-sm">{{ activePreset.description }}</p>
      <div class="flex flex-wrap gap-2 items-end">
        <label class="min-w-32 flex-1 text-xs font-bold">
          Source
          <select
            v-model="mode"
            class="select select-bordered select-sm w-full"
          >
            <option value="random">Random eligible</option>
            <option value="selected">Choose existing</option>
            <option v-if="activePreset.kind === 'character'" value="pitches">
              Approved pitches
            </option>
          </select>
        </label>
        <label v-if="mode === 'random'" class="text-xs font-bold">
          {{ kindLabel.plural }}
          <input
            v-model.number="count"
            type="number"
            min="1"
            :max="activePreset.kind === 'reward' ? 5 : 100"
            class="input input-bordered input-sm w-24"
          />
        </label>
        <label
          v-if="
            activePreset.kind === 'character' &&
            !(preset === 'characters-in-3d' && mode === 'pitches')
          "
          class="text-xs font-bold"
        >
          {{
            preset === 'character-sheets'
              ? 'Views per character'
              : 'References per source'
          }}
          <input
            v-model.number="variants"
            type="number"
            min="1"
            max="20"
            class="input input-bordered input-sm w-24"
          />
        </label>
      </div>
      <daily-dream-reference-picker
        v-if="mode === 'selected'"
        :key="activePreset.kind"
        v-model="selected"
        label="Existing sources"
        :output-kind="kindLabel.output"
        :remaining="(activePreset.kind === 'reward' ? 5 : 12) - selected.length"
        :is-public="isPublic"
        :is-mature="isMature"
        :disabled="false"
        fixed-only
      />
      <fieldset
        v-if="mode === 'pitches'"
        class="space-y-1 rounded-xl border border-base-300 p-2"
        data-testid="dream-studio-approved-pitches"
      >
        <legend class="px-1 text-xs font-bold">
          Approved character pitches ({{ pitchIds.length }} of 5)
        </legend>
        <p v-if="pitchesLoading" role="status" class="text-xs">
          Loading pitches…
        </p>
        <p v-else-if="pitchesError" role="alert" class="text-xs text-error">
          {{ pitchesError }}
          <button
            type="button"
            class="btn btn-ghost btn-xs"
            @click="loadPitches"
          >
            Retry
          </button>
        </p>
        <p v-else-if="!pitchChoices.length" class="text-xs opacity-70">
          No approved character pitches in your recent requests for this scope.
        </p>
        <label
          v-for="choice in pitchChoices"
          :key="choice.id"
          class="flex min-h-8 items-center gap-2 text-sm"
        >
          <input
            v-model="pitchIds"
            type="checkbox"
            class="checkbox checkbox-sm"
            :value="choice.id"
            :disabled="pitchIds.length >= 5 && !pitchIds.includes(choice.id)"
          />
          <span class="min-w-0 flex-1 truncate">{{ choice.title }}</span>
          <span class="badge badge-ghost badge-sm">{{
            choice.created ? 'created' : 'in progress'
          }}</span>
        </label>
        <p class="text-xs opacity-70">
          Each pitch is created once, by its own request. The run waits for it,
          then
          {{
            preset === 'character-sheets'
              ? 'renders the views.'
              : 'renders one reference image and one 3D model each.'
          }}
        </p>
      </fieldset>
      <p v-if="mode === 'selected'" class="text-xs opacity-70">
        Choose matching {{ kindLabel.plural.toLowerCase() }} in the gallery.
        {{ selected.length }} selected.<template
          v-if="activePreset.kind === 'reward'"
        >
          Each object's own art is its reference, so choose objects with clear
          art. Up to five per run.</template
        >
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <daily-dream-image-model-picker
          v-if="activePreset.kind === 'character'"
          v-model="imageModel"
          label="Image model"
          default-label="Choose model"
          :is-public="isPublic"
          :is-mature="isMature"
        />
        <label v-if="preset !== 'character-sheets'" class="text-xs font-bold">
          Mesh profile
          <select
            v-model="meshProfile"
            class="select select-bordered select-sm"
          >
            <option value="mv-turbo">MV Turbo</option>
            <option value="v2.1">Hunyuan 2.1</option>
          </select>
        </label>
      </div>
      <div class="flex flex-wrap gap-3 text-sm">
        <label class="flex items-center gap-1"
          ><input
            v-model="isPublic"
            type="checkbox"
            class="checkbox checkbox-sm"
          />
          Public scope</label
        >
        <label v-if="user.showMature" class="flex items-center gap-1"
          ><input
            v-model="isMature"
            type="checkbox"
            class="checkbox checkbox-sm"
          />
          Mature scope</label
        >
      </div>
      <div v-if="plan" class="space-y-2">
        <p class="text-sm font-bold">
          Up to {{ plan.maxArtifacts }} planned artifacts
        </p>
        <div
          v-for="step in plan.steps"
          :key="step.key"
          class="rounded-xl border border-base-300 p-2 text-sm"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <strong>{{ step.operation.replaceAll('-', ' ') }}</strong>
            <span>{{ step.producedMaxItems }} max</span>
          </div>
          <p class="text-xs opacity-70">
            From
            {{
              step.dependencies.map((dependency) => dependency.key).join(' + ')
            }}
          </p>
          <template v-if="profiles.find((row) => row.stepKey === step.key)">
            <p class="text-xs text-warning">
              {{ profiles.find((row) => row.stepKey === step.key)?.reason }}
            </p>
            <p
              v-if="
                profiles.find((row) => row.stepKey === step.key)
                  ?.rendererEvidence
              "
              class="text-xs"
            >
              Renderer:
              {{
                profiles
                  .find((row) => row.stepKey === step.key)
                  ?.rendererEvidence?.replaceAll('_', ' ')
                  .toLowerCase()
              }}
            </p>
          </template>
        </div>
      </div>
      <p v-else class="text-sm opacity-70">{{ validationError }}</p>
      <p v-if="error" role="alert" class="text-sm text-error">{{ error }}</p>
      <daily-dream-prepared-runs
        :recipe="plan?.recipe ?? null"
        :is-public="isPublic"
        :is-mature="isMature"
      />
    </div>
    <footer
      class="flex shrink-0 items-center justify-between gap-2 border-t border-base-300 p-2"
    >
      <p class="text-xs opacity-70">
        Preparing a run saves the plan only. No generation is started.
      </p>
      <button
        type="button"
        class="btn btn-primary btn-sm"
        :disabled="!plan || loading"
        @click="preflight"
      >
        {{ loading ? 'Checking…' : 'Check profiles' }}
      </button>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  DAILY_DREAM_DERIVATIVE_PRESETS,
  buildDailyDreamDerivativePlan,
  type DerivativePresetKey,
} from '@/utils/dailyDreamDerivativePresets'
import {
  DAILY_DREAM_RECIPE_TAXONOMIES,
  type DailyDreamReference,
} from '@/utils/dailyDreamRequest'
import type { DailyDreamImageModelChoice } from '@/utils/dailyDreamImageModel'
import {
  dreamStudioCardArtUrl,
  dreamStudioPresetCoverUrl,
} from '@/utils/dreamStudioCardArt'

const user = useUserStore()
const availablePresets = DAILY_DREAM_DERIVATIVE_PRESETS.filter(
  (item) => item.key !== 'walkable-worlds',
)
const preset = ref<DerivativePresetKey>('character-sheets')
const activePreset = computed(() =>
  DAILY_DREAM_DERIVATIVE_PRESETS.find((item) => item.key === preset.value)!,
)
const kindLabel = computed(() =>
  activePreset.value.kind === 'character'
    ? { plural: 'Characters', output: 'Character' as const }
    : activePreset.value.kind === 'reward'
      ? { plural: 'Objects', output: 'Reward' as const }
      : { plural: 'Locations', output: 'Location' as const },
)
function presetCover(key: DerivativePresetKey, kind: string) {
  return (
    dreamStudioPresetCoverUrl(key) ||
    (kind === 'reward' ? dreamStudioCardArtUrl('Reward') : '')
  )
}
const mode = ref<'random' | 'selected' | 'pitches'>('random')
const count = ref(5)
const selected = ref<DailyDreamReference[]>([])
type PitchChoice = { id: number; title: string; created: boolean }
const pitchIds = ref<number[]>([])
const pitchChoices = ref<PitchChoice[]>([])
const pitchesLoading = ref(false)
const pitchesError = ref('')
let pitchEpoch = 0
const variants = ref(4)
const imageModel = ref<DailyDreamImageModelChoice>()
const meshProfile = ref<'mv-turbo' | 'v2.1'>('mv-turbo')
const provider = ref<'agent' | 'local'>('agent')
const isPublic = ref(false)
const isMature = ref(false)
const loading = ref(false)
const error = ref('')
type Profile = {
  stepKey: string
  reason: string
  state: string
  rendererEvidence?: string
}
const profiles = ref<Profile[]>([])
let epoch = 0
const computedPlan = computed(() => {
  try {
    return {
      plan: buildDailyDreamDerivativePlan(
        {
          preset: preset.value,
          mode: mode.value,
          count: count.value,
          selected: selected.value,
          pitchIds: pitchIds.value,
          variants: variants.value,
          imageModel: imageModel.value,
          provider: provider.value,
          meshProfile: meshProfile.value,
        },
        DAILY_DREAM_RECIPE_TAXONOMIES,
      ),
      error: '',
    }
  } catch (cause) {
    return {
      plan: null,
      error: cause instanceof Error ? cause.message : 'Invalid recipe.',
    }
  }
})
const plan = computed(() => computedPlan.value.plan)
const validationError = computed(() => computedPlan.value.error)
function choosePreset(key: DerivativePresetKey) {
  if (key === 'walkable-worlds' || preset.value === key) return
  preset.value = key
  selected.value = []
  pitchIds.value = []
  if (activePreset.value.kind !== 'character' && mode.value === 'pitches')
    mode.value = 'random'
  if (activePreset.value.kind === 'reward' && count.value > 5) count.value = 5
  variants.value = activePreset.value.variants
}
function resetPreflight() {
  epoch++
  profiles.value = []
  error.value = ''
  loading.value = false
}
watch([plan, isPublic, isMature], resetPreflight, { flush: 'sync' })
watch(
  () => [user.userId, user.showMature, user.isFamily, user.isAdmin],
  () => {
    selected.value = []
    imageModel.value = undefined
    isMature.value = false
    pitchIds.value = []
    pitchChoices.value = []
    resetPreflight()
  },
  { flush: 'sync' },
)
type RequestRow = {
  status: string
  isPublic: boolean
  isMature: boolean
  Outputs?: {
    kind: string
    status: string
    selectedPitchId: number | null
    Pitches?: { id: number; title: string }[]
  }[]
}
/** The owner's currently selected character pitches, in the composer's scope.
 * Display only: the server re-checks approval when the run is prepared. */
async function loadPitches() {
  const request = ++pitchEpoch
  pitchesLoading.value = true
  pitchesError.value = ''
  pitchIds.value = []
  pitchChoices.value = []
  try {
    const result = await performFetch<{ items: RequestRow[] }>(
      '/api/daily-dream-studio/requests',
      { cache: 'no-store' },
    )
    if (request !== pitchEpoch) return
    if (!result.success || !Array.isArray(result.data?.items))
      throw new Error(result.message || 'Approved pitches unavailable.')
    pitchChoices.value = result.data.items
      .filter(
        (row) =>
          !['DRAFT', 'CANCELLED', 'FAILED'].includes(row.status) &&
          row.isPublic === isPublic.value &&
          row.isMature === isMature.value,
      )
      .flatMap((row) => row.Outputs ?? [])
      .flatMap((output) => {
        const pitch = output.Pitches?.find(
          (item) => item.id === output.selectedPitchId,
        )
        return output.kind === 'Character' &&
          pitch &&
          ['READY', 'MATERIALIZING', 'RENDERING', 'DELIVERED'].includes(
            output.status,
          )
          ? [
              {
                id: pitch.id,
                title: pitch.title,
                created: output.status === 'DELIVERED',
              },
            ]
          : []
      })
  } catch (cause) {
    if (request === pitchEpoch)
      pitchesError.value =
        cause instanceof Error ? cause.message : 'Approved pitches unavailable.'
  } finally {
    if (request === pitchEpoch) pitchesLoading.value = false
  }
}
watch([mode, isPublic, isMature], () => {
  if (mode.value === 'pitches') void loadPitches()
})
async function preflight() {
  if (
    !plan.value ||
    loading.value ||
    !user.isLoggedIn ||
    !(user.isFamily || user.isAdmin)
  )
    return
  const request = ++epoch
  loading.value = true
  error.value = ''
  profiles.value = []
  try {
    const result = await performFetch<Profile[]>(
      '/api/daily-dream-studio/recipe-profiles',
      {
        method: 'POST',
        cache: 'no-store',
        body: JSON.stringify({
          recipe: plan.value.recipe,
          isPublic: isPublic.value,
          isMature: isMature.value,
        }),
      },
    )
    if (request !== epoch) return
    if (!result.success || !Array.isArray(result.data))
      throw new Error(result.message || 'Profile check unavailable.')
    profiles.value = result.data
  } catch (cause) {
    if (request === epoch)
      error.value =
        cause instanceof Error ? cause.message : 'Profile check unavailable.'
  } finally {
    if (request === epoch) loading.value = false
  }
}
onBeforeUnmount(resetPreflight)
</script>
