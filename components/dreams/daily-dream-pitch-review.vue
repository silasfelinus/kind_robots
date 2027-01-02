<template>
  <section class="space-y-5" data-testid="dream-studio-pitch-review">
    <p
      v-if="message"
      role="status"
      class="text-sm"
      :class="error ? 'text-error' : ''"
    >
      {{ message }}
    </p>
    <div
      v-if="!busy && !reviewable.length"
      class="grid place-items-center gap-2 py-16 text-center opacity-70"
    >
      <Icon name="kind-icon:cards" class="size-12" aria-hidden="true" />
      <p class="font-serif text-lg font-bold">No pitches waiting</p>
    </div>
    <article v-for="request in reviewable" :key="request.id" class="space-y-3">
      <header class="flex flex-wrap items-center gap-2">
        <h3 class="min-w-0 flex-1 truncate font-serif text-xl font-black">
          {{
            request.input.title ||
            request.input.sharedDirection ||
            'Dream #' + request.id
          }}
        </h3>
        <span class="text-xs font-semibold opacity-70"
          >{{ chosenCount(request) }}/{{
            request.Outputs?.length ?? 0
          }}
          chosen</span
        >
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="busy"
          @click="emit('revise', request, 'regenerate')"
        >
          <Icon name="kind-icon:refresh-cw" class="size-3.5" /> New pitches
        </button>
        <button
          v-if="request.status === 'QUEUED_FOR_CREATION'"
          type="button"
          class="btn btn-ghost btn-xs"
          :disabled="busy"
          @click="emit('revise', request, 'defer')"
        >
          Hold
        </button>
      </header>
      <div
        v-for="output in request.Outputs ?? []"
        :key="output.id + ':' + output.pitchRound + ':' + output.revision"
        class="space-y-2"
      >
        <div class="flex flex-wrap items-center gap-2">
          <h4 class="text-sm font-bold uppercase tracking-widest opacity-70">
            {{ output.kind }}
          </h4>
          <daily-dream-image-model-picker
            v-if="dailyDreamCurrentPitches(output).length"
            :key="viewerKey + ':' + key(request, output)"
            :model-value="modelFor(request, output)"
            :is-public="request.isPublic"
            :is-mature="request.isMature"
            :disabled="busy"
            label="Image model"
            :default-label="inheritedModelLabel(request)"
            @update:model-value="setModel(request, output, $event)"
          />
          <span
            v-if="Object.hasOwn(stagedModels, key(request, output))"
            class="text-xs text-primary"
          >
            Choose a pitch to save the model.
          </span>
          <input
            :value="commentFor(request, output)"
            maxlength="1000"
            class="input input-bordered input-xs min-w-0 flex-1"
            :disabled="busy"
            :aria-label="'Note for the ' + output.kind + ' writer'"
            placeholder="Optional note for the writer…"
            @input="setComment(request, output, $event)"
          />
        </div>
        <div
          class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3"
        >
          <dream-studio-pitch-card
            v-for="pitch in dailyDreamCurrentPitches(output)"
            :key="pitch.id"
            :pitch="pitch"
            :kind="outputKind(output.kind)"
            :chosen="output.selectedPitchId === pitch.id"
            :choosable="true"
            :busy="busy"
            :summary="reactions[pitch.id] ?? null"
            :ingredients="ingredients[pitch.id]"
            :recipe-pitch="request.input.version === 2"
            @reacted="reactions[pitch.id] = $event"
            @choose="
              emit(
                'choose',
                request,
                output,
                pitch.id,
                commentFor(request, output),
                stagedModels[key(request, output)],
              )
            "
          />
        </div>
        <p
          v-if="!dailyDreamCurrentPitches(output).length"
          class="text-xs opacity-70"
        >
          Pitches are still being written.
        </p>
      </div>
    </article>
    <button
      v-if="hasMore"
      type="button"
      class="btn btn-ghost btn-sm w-full"
      :disabled="busy"
      @click="emit('more')"
    >
      Older requests
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  useDailyDreamRequestStore,
  type DailyDreamDraft,
  type DailyDreamOutputRow,
} from '@/stores/dailyDreamRequestStore'
import {
  dailyDreamQueueControls,
  dailyDreamCurrentPitches,
} from '@/utils/dailyDreamQueueUi'
import {
  DAILY_DREAM_OUTPUT_KINDS,
  type DailyDreamOutputKind,
} from '@/utils/dailyDreamRequest'
import type { DailyDreamImageModelChoice } from '@/utils/dailyDreamImageModel'
import type { DreamPitchReactionSummary } from '@/utils/dailyDreamPitchReactions'
import type { DailyDreamPitchIngredientLabels } from '@/utils/dailyDreamRecipeComposer'

const props = defineProps<{
  requests: DailyDreamDraft[]
  busy: boolean
  message: string
  error: boolean
  hasMore: boolean
  viewerKey: string
}>()
const emit = defineEmits<{
  refresh: []
  more: []
  choose: [
    request: DailyDreamDraft,
    output: DailyDreamOutputRow,
    pitchId: number,
    comment: string,
    imageModel?: DailyDreamImageModelChoice | null,
  ]
  revise: [request: DailyDreamDraft, action: 'regenerate' | 'defer']
}>()
const store = useDailyDreamRequestStore()
const reviewable = computed(() =>
  props.requests.filter(
    (request) =>
      dailyDreamQueueControls(request.status, request.input.pitchCount).review,
  ),
)
const comments = ref<Record<string, string>>({})
const stagedModels = ref<Record<string, DailyDreamImageModelChoice | null>>({})
const reactions = ref<Record<number, DreamPitchReactionSummary>>({})
let reactionEpoch = 0
let ingredientEpoch = 0
const ingredients = ref<Record<number, DailyDreamPitchIngredientLabels>>({})
async function loadIngredients(rows: DailyDreamDraft[]) {
  const epoch = ++ingredientEpoch
  ingredients.value = {}
  for (const request of rows) {
    if (request.input.version !== 2) continue
    let next: Record<number, DailyDreamPitchIngredientLabels>
    try {
      next = await store.pitchIngredients(request.id)
    } catch {
      next = {}
    }
    if (epoch !== ingredientEpoch) return
    for (const output of request.Outputs ?? []) {
      for (const pitch of dailyDreamCurrentPitches(output)) {
        ingredients.value[pitch.id] = next[pitch.id] ?? {
          labels: [],
          unavailable: true,
        }
      }
    }
  }
}

function outputKind(kind: string): DailyDreamOutputKind {
  return (
    DAILY_DREAM_OUTPUT_KINDS.find((value) => value === kind) ?? 'Dream Vibe'
  )
}
function chosenCount(request: DailyDreamDraft) {
  return (
    request.Outputs?.filter((output) => output.selectedPitchId !== null)
      .length ?? 0
  )
}
function key(request: DailyDreamDraft, output: DailyDreamOutputRow) {
  return [request.id, output.id, output.pitchRound, output.revision].join(':')
}
function commentFor(request: DailyDreamDraft, output: DailyDreamOutputRow) {
  return comments.value[key(request, output)] ?? output.selectionComment ?? ''
}
function modelFor(request: DailyDreamDraft, output: DailyDreamOutputRow) {
  const id = key(request, output)
  if (Object.hasOwn(stagedModels.value, id))
    return stagedModels.value[id] ?? undefined
  return request.input.outputs.find((row) => row.key === output.outputKey)
    ?.imageModel
}
function setModel(
  request: DailyDreamDraft,
  output: DailyDreamOutputRow,
  choice: DailyDreamImageModelChoice | undefined,
) {
  stagedModels.value[key(request, output)] = choice ?? null
}
function inheritedModelLabel(request: DailyDreamDraft) {
  const shared = request.input.sharedImageModel
  return shared?.engine === 'comfy'
    ? 'Inherit checkpoint #' + shared.checkpointId
    : 'Inherit Krea 2'
}
function setComment(
  request: DailyDreamDraft,
  output: DailyDreamOutputRow,
  event: Event,
) {
  comments.value[key(request, output)] = (
    event.target as HTMLInputElement
  ).value
}
async function loadReactions(rows: DailyDreamDraft[]) {
  const epoch = ++reactionEpoch
  const next: Record<number, DreamPitchReactionSummary> = {}
  for (const request of rows) {
    try {
      Object.assign(next, await store.pitchReactions(request.id))
    } catch {
      continue
    }
    if (epoch !== reactionEpoch) return
  }
  if (epoch === reactionEpoch) reactions.value = next
}
watch(
  () => props.viewerKey,
  () => {
    reactionEpoch++
    ingredientEpoch++
    ingredients.value = {}
    comments.value = {}
    stagedModels.value = {}
    reactions.value = {}
  },
  { flush: 'sync' },
)
watch(
  reviewable,
  (rows) => {
    const live = new Set(
      rows.flatMap((request) =>
        (request.Outputs ?? []).map((output) => key(request, output)),
      ),
    )
    comments.value = Object.fromEntries(
      Object.entries(comments.value).filter(([id]) => live.has(id)),
    )
    stagedModels.value = Object.fromEntries(
      Object.entries(stagedModels.value).filter(([id]) => live.has(id)),
    )
    void loadReactions(rows)
    void loadIngredients(rows)
  },
  { flush: 'sync', immediate: true },
)
</script>
