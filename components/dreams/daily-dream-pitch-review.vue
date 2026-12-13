<template>
  <section class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="font-serif text-2xl font-black">Pitch review</h2>
        <p class="text-sm opacity-70">
          Choose one concept per resource. Your final choice queues the bundle
          for creation.
        </p>
      </div>
      <button
        type="button"
        class="btn btn-ghost btn-sm"
        :disabled="busy"
        @click="emit('refresh')"
      >
        Refresh
      </button>
    </div>
    <p
      v-if="message"
      role="status"
      class="text-sm"
      :class="error ? 'text-error' : ''"
    >
      {{ message }}
    </p>
    <p v-if="!busy && !reviewable.length" class="text-sm opacity-70">
      No requests ready for pitch review on this page.
    </p>
    <article
      v-for="request in reviewable"
      :key="request.id"
      class="space-y-3 rounded-xl border border-base-300 bg-base-200 p-3"
    >
      <header class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="font-semibold">
            {{
              request.input.sharedDirection || 'Creative bundle #' + request.id
            }}
          </p>
          <p class="text-xs opacity-75">
            {{ request.status.replaceAll('_', ' ') }} ·
            {{
              request.Outputs?.filter((o) => o.selectedPitchId !== null)
                .length ?? 0
            }}/{{ request.Outputs?.length ?? 0 }} chosen
          </p>
        </div>
        <div class="flex flex-wrap gap-1">
          <button
            type="button"
            class="btn btn-xs btn-outline"
            :disabled="busy"
            @click="emit('revise', request, 'regenerate')"
          >
            Regenerate pitches
          </button>
          <button
            v-if="request.status === 'QUEUED_FOR_CREATION'"
            type="button"
            class="btn btn-xs btn-ghost"
            :disabled="busy"
            @click="emit('revise', request, 'defer')"
          >
            Defer creation
          </button>
        </div>
      </header>
      <div
        v-for="output in request.Outputs ?? []"
        :key="output.id + ':' + output.pitchRound + ':' + output.revision"
        class="space-y-2 rounded-lg border border-base-300 bg-base-100 p-3"
      >
        <h3 class="font-bold">
          {{ output.kind }} · Round {{ output.pitchRound }}
        </h3>
        <label class="block space-y-1">
          <span class="text-xs font-semibold"
            >Optional refinement before choosing</span
          >
          <textarea
            :value="commentFor(request, output)"
            maxlength="1000"
            rows="2"
            class="textarea textarea-bordered w-full"
            :disabled="busy"
            @input="setComment(request, output, $event)"
          />
        </label>
        <div
          class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-2"
        >
          <article
            v-for="pitch in dailyDreamCurrentPitches(output)"
            :key="pitch.id"
            class="flex min-w-0 flex-col gap-2 rounded-lg border p-3"
            :class="
              output.selectedPitchId === pitch.id
                ? 'border-primary bg-primary/10'
                : 'border-base-300'
            "
          >
            <h4 class="font-serif font-bold">{{ pitch.title }}</h4>
            <p class="flex-1 whitespace-pre-wrap break-words text-sm">
              {{ pitch.body }}
            </p>
            <button
              type="button"
              class="btn btn-sm"
              :class="
                output.selectedPitchId === pitch.id
                  ? 'btn-primary'
                  : 'btn-outline'
              "
              :disabled="busy"
              :aria-pressed="output.selectedPitchId === pitch.id"
              @click="
                emit(
                  'choose',
                  request,
                  output,
                  pitch.id,
                  commentFor(request, output),
                )
              "
            >
              {{
                output.selectedPitchId === pitch.id
                  ? 'Update chosen pitch'
                  : 'Choose this pitch'
              }}
            </button>
          </article>
        </div>
        <p
          v-if="!dailyDreamCurrentPitches(output).length"
          class="text-xs opacity-70"
        >
          No current-round choices available. Refresh to check status.
        </p>
      </div>
    </article>
    <button
      v-if="hasMore"
      type="button"
      class="btn btn-outline btn-sm"
      :disabled="busy"
      @click="emit('more')"
    >
      Load older requests
    </button>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type {
  DailyDreamDraft,
  DailyDreamOutputRow,
} from '@/stores/dailyDreamRequestStore'
import {
  dailyDreamQueueControls,
  dailyDreamCurrentPitches,
} from '@/utils/dailyDreamQueueUi'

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
  ]
  revise: [request: DailyDreamDraft, action: 'regenerate' | 'defer']
}>()
const reviewable = computed(() =>
  props.requests.filter(
    (request) =>
      dailyDreamQueueControls(request.status, request.input.pitchCount).review,
  ),
)
const comments = ref<Record<string, string>>({})
function key(request: DailyDreamDraft, output: DailyDreamOutputRow) {
  return [request.id, output.id, output.pitchRound, output.revision].join(':')
}
function commentFor(request: DailyDreamDraft, output: DailyDreamOutputRow) {
  return comments.value[key(request, output)] ?? output.selectionComment ?? ''
}
function setComment(
  request: DailyDreamDraft,
  output: DailyDreamOutputRow,
  event: Event,
) {
  comments.value[key(request, output)] = (
    event.target as HTMLTextAreaElement
  ).value
}
watch(
  () => props.viewerKey,
  () => {
    comments.value = {}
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
  },
  { flush: 'sync' },
)
</script>
