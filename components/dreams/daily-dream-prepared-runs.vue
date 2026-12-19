<template>
  <section
    class="rounded-xl border border-base-300 bg-base-200/60 p-2 space-y-2"
    data-testid="dream-studio-prepared-runs"
  >
    <div class="flex items-center justify-between gap-2">
      <div>
        <h3 class="font-bold text-sm">Saved recipe runs</h3>
        <p class="text-xs opacity-70">
          Preparation freezes sources and models. It does not start generation.
        </p>
      </div>
      <button
        type="button"
        class="btn btn-ghost btn-xs"
        :disabled="busy"
        @click="loadRuns(true)"
      >
        Refresh
      </button>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="btn btn-primary btn-sm"
        :disabled="!recipe || !available || busy"
        @click="prepare"
      >
        {{
          preparing
            ? 'Preparing…'
            : prepared
              ? 'Prepare another run'
              : 'Prepare run'
        }}
      </button>
      <span v-if="prepared" class="text-xs text-success"
        >Run #{{ prepared }} saved.</span
      >
    </div>
    <p v-if="error" class="text-error text-xs" role="alert">{{ error }}</p>
    <p v-if="!rows.length && available" class="text-xs opacity-70">
      No saved runs yet.
    </p>
    <div
      v-for="row in rows"
      :key="row.id"
      class="rounded-lg bg-base-100 border border-base-300 p-2 space-y-1"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <strong class="text-xs"
          >#{{ row.id }} ·
          {{
            row.operations
              .map((operation) => operation.replaceAll('-', ' '))
              .join(' → ')
          }}</strong
        >
        <span
          class="badge badge-sm"
          :class="row.status === 'PREPARED' ? 'badge-outline' : 'badge-ghost'"
          >{{ row.status.replaceAll('_', ' ').toLowerCase() }}</span
        >
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <p class="opacity-70">
          {{ row.sourceCount }} frozen sources · up to
          {{ row.maxArtifacts }} artifacts ·
          {{ row.isPublic ? 'Public' : 'Private'
          }}{{ row.isMature ? ' · Mature' : '' }}
        </p>
        <div v-if="row.sheetExecutable" class="w-full space-y-1">
          <progress
            class="progress progress-primary w-full"
            :value="row.deliveredViews"
            :max="row.sheetViews"
            :aria-label="`Run ${row.id}: delivered views`"
          />
          <p>
            {{ row.deliveredViews }} / {{ row.sheetViews }} views attached<span
              v-if="viewState(row)"
            >
              · {{ viewState(row)?.replaceAll('_', ' ').toLowerCase() }}</span
            >
            <span v-if="row.remainingRetries !== null">
              · {{ row.remainingRetries }} retries left for this view</span
            >
          </p>
          <button
            v-if="['PREPARED', 'ACTIVE'].includes(row.status)"
            type="button"
            class="btn btn-primary btn-xs"
            :disabled="busy"
            @click="advance(row)"
          >
            {{
              row.status !== 'PREPARED'
                ? 'Check / advance one view'
                : row.meshUnits
                  ? 'Start reference image'
                  : 'Start character sheet'
            }}
          </button>
          <button
            v-if="canRetry(row)"
            type="button"
            class="btn btn-outline btn-warning btn-xs"
            :disabled="busy"
            @click="advance(row, true)"
          >
            Retry failed view
          </button>
          <p
            v-if="['PREPARED', 'ACTIVE'].includes(row.status)"
            class="opacity-70"
          >
            Each advance checks delivery or queues at most one view. Refresh
            does not start generation.
          </p>
        </div>
        <div v-else-if="row.meshExecutable" class="w-full space-y-1">
          <progress
            class="progress progress-primary h-2 w-full"
            :value="row.deliveredMeshes"
            :max="row.meshUnits"
            :aria-label="`Run ${row.id}: delivered 3D models`"
          />
          <p>
            <template v-if="row.sheetViews"
              >{{ row.deliveredViews }} reference
              {{ row.deliveredViews === 1 ? 'image' : 'images' }} attached ·
            </template>
            {{ row.deliveredMeshes }} / {{ row.meshUnits }} 3D models
            delivered<span v-if="viewState(row)">
              · {{ viewState(row)?.replaceAll('_', ' ').toLowerCase() }}</span
            >
            <span v-if="row.remainingRetries !== null">
              · {{ row.remainingRetries }} retries left for this model</span
            >
          </p>
          <button
            v-if="['PREPARED', 'ACTIVE'].includes(row.status)"
            type="button"
            class="btn btn-primary btn-xs"
            :disabled="busy"
            @click="advance(row)"
          >
            {{
              row.status === 'PREPARED'
                ? 'Queue first 3D model'
                : 'Check / queue one 3D model'
            }}
          </button>
          <button
            v-if="canRetry(row)"
            type="button"
            class="btn btn-outline btn-warning btn-xs"
            :disabled="busy"
            @click="advance(row, true)"
          >
            Retry failed 3D model
          </button>
          <p
            v-if="['PREPARED', 'ACTIVE'].includes(row.status)"
            class="opacity-70"
          >
            Each check records a finished model or queues at most one. Models
            are static meshes, not rigged; they wait for review in Admin before
            joining the 3D catalog.
          </p>
        </div>
        <div v-else-if="row.materializeExecutable" class="w-full space-y-1">
          <progress
            class="progress progress-primary h-2 w-full"
            :value="row.materializedUnits"
            :max="row.materializationUnits"
            :aria-label="`Run ${row.id}: created resources`"
          />
          <p>
            {{ row.materializedUnits }} /
            {{ row.materializationUnits }} approved pitches created<span
              v-if="viewState(row) === 'WAITING'"
            >
              · still being created by their own requests</span
            >
          </p>
          <button
            v-if="['PREPARED', 'ACTIVE'].includes(row.status)"
            type="button"
            class="btn btn-primary btn-xs"
            :disabled="busy"
            @click="advance(row)"
          >
            Check created resources
          </button>
          <p
            v-if="['PREPARED', 'ACTIVE'].includes(row.status)"
            class="opacity-70"
          >
            Each pitch is created once, by its own request. Checking only
            records what has been delivered.
          </p>
        </div>
        <p v-else-if="row.status === 'PREPARED'" class="opacity-70">
          <template v-if="row.materializationUnits">
            {{ row.materializationUnits }} approved-pitch
            {{ row.materializationUnits === 1 ? 'resource' : 'resources' }}
            frozen; catalog materialization is the next dependency.
          </template>
          <template v-else>
            Plan saved; execution for this recipe is not available yet.
          </template>
        </p>
        <button
          v-if="
            row.status === 'PREPARED' ||
            (row.status === 'ACTIVE' &&
              (row.sheetExecutable ||
                row.materializeExecutable ||
                row.meshExecutable))
          "
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="busy || row.currentView?.cancelAllowed === false"
          @click="cancel(row)"
        >
          {{
            row.status === 'PREPARED'
              ? 'Cancel preparation'
              : row.materializeExecutable
                ? 'Stop checking'
                : row.meshExecutable
                  ? 'Cancel remaining 3D models'
                  : 'Cancel remaining views'
          }}
        </button>
      </div>
      <p class="text-xs opacity-60">
        {{ new Date(row.createdAt).toLocaleString() }}
      </p>
    </div>
    <button
      v-if="nextBefore !== null"
      type="button"
      class="btn btn-ghost btn-sm w-full"
      :disabled="busy"
      @click="loadRuns(false)"
    >
      Older runs
    </button>
  </section>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { onBeforeUnmount, onMounted, watch } from 'vue'
import { useDailyDreamPreparedRunStore } from '@/stores/dailyDreamPreparedRunStore'
import type { DailyDreamRecipeChain } from '@/utils/dailyDreamRecipeChain'

const props = defineProps<{
  recipe: DailyDreamRecipeChain | null
  isPublic: boolean
  isMature: boolean
}>()
const runs = useDailyDreamPreparedRunStore()
const { rows, nextBefore, available, preparing, busy, error, prepared } =
  storeToRefs(runs)
const { loadRuns, cancel, advance, viewState, canRetry } = runs
function prepare() {
  return runs.prepare({
    recipe: props.recipe,
    isPublic: props.isPublic,
    isMature: props.isMature,
  })
}
watch(() => [props.recipe, props.isPublic, props.isMature], runs.resetPlan, {
  flush: 'sync',
})
onMounted(runs.activate)
onBeforeUnmount(runs.deactivate)
</script>
