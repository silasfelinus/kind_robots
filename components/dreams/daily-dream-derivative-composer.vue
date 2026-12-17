<template>
  <section
    class="min-h-0 flex-1 overflow-hidden flex flex-col"
    data-testid="dream-studio-derivative-composer"
  >
    <div class="grid shrink-0 grid-cols-3 gap-2 border-b border-base-300 p-2">
      <button
        v-for="item in DAILY_DREAM_DERIVATIVE_PRESETS"
        :key="item.key"
        type="button"
        class="relative min-h-24 overflow-hidden rounded-xl bg-neutral text-left text-neutral-content"
        :class="preset === item.key ? 'ring-2 ring-primary' : ''"
        :aria-pressed="preset === item.key"
        @click="choosePreset(item.key)"
      >
        <img
          :src="dreamStudioPresetCoverUrl(item.key) || ''"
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
          </select>
        </label>
        <label v-if="mode === 'random'" class="text-xs font-bold">
          {{ activePreset.kind === 'character' ? 'Characters' : 'Locations' }}
          <input
            v-model.number="count"
            type="number"
            min="1"
            max="100"
            class="input input-bordered input-sm w-24"
          />
        </label>
        <label class="text-xs font-bold">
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
        :output-kind="
          activePreset.kind === 'character' ? 'Character' : 'Location'
        "
        :remaining="12 - selected.length"
        :is-public="isPublic"
        :is-mature="isMature"
        :disabled="false"
        fixed-only
      />
      <p v-if="mode === 'selected'" class="text-xs opacity-70">
        Choose matching
        {{ activePreset.kind === 'character' ? 'characters' : 'locations' }} in
        the gallery. {{ selected.length }} selected.
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <daily-dream-image-model-picker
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
        <label v-if="preset === 'walkable-worlds'" class="text-xs font-bold">
          Scene plan
          <select v-model="provider" class="select select-bordered select-sm">
            <option value="agent">Agent</option>
            <option value="local">Local</option>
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
import { dreamStudioPresetCoverUrl } from '@/utils/dreamStudioCardArt'

const user = useUserStore()
const preset = ref<DerivativePresetKey>('character-sheets')
const activePreset = computed(() =>
  DAILY_DREAM_DERIVATIVE_PRESETS.find((item) => item.key === preset.value)!,
)
const mode = ref<'random' | 'selected'>('random')
const count = ref(5)
const selected = ref<DailyDreamReference[]>([])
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
  if (preset.value === key) return
  preset.value = key
  selected.value = []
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
    resetPreflight()
  },
  { flush: 'sync' },
)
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
