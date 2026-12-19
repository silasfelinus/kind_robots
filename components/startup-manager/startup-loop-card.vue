<template>
  <article
    class="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100"
    :data-testid="`startup-loop-${loop.id}`"
  >
    <button
      type="button"
      class="relative aspect-square w-full overflow-hidden bg-base-300"
      :aria-label="playing ? `Stop ${loop.title}` : `Play ${loop.title}`"
      :disabled="!hasClips"
      @click="togglePlay"
    >
      <img
        v-if="frameSrc"
        :key="frameKey"
        :src="frameSrc"
        :alt="loop.title"
        class="h-full w-full object-cover"
      />
      <span
        v-else
        class="grid h-full w-full place-items-center text-base-content/50"
      >
        <span v-if="loadingPreview" class="kr-spinner-lg-primary" />
        <Icon v-else name="kind-icon:movie" class="kr-icon-8" />
      </span>
      <span
        class="badge absolute left-2 top-2 border-0"
        :class="statusBadge.class"
        >{{ statusBadge.label }}</span
      >
      <span
        v-if="hasClips"
        class="absolute bottom-2 right-2 grid h-9 w-9 place-items-center rounded-full bg-black/60 text-white"
      >
        <Icon
          :name="playing ? 'kind-icon:pause' : 'kind-icon:play'"
          class="kr-icon-4"
        />
      </span>
      <span
        v-if="playing"
        class="badge badge-sm absolute bottom-2 left-2 border-0 bg-black/60 text-white"
        >{{ phase === 0 ? 'A to B' : 'B to A' }}</span
      >
    </button>

    <div class="flex flex-1 flex-col gap-2 p-3">
      <div class="flex items-start justify-between gap-2">
        <h3 class="text-sm font-bold leading-tight">{{ loop.title }}</h3>
        <span class="kr-text-dim-sm shrink-0">#{{ loop.id }}</span>
      </div>
      <p v-if="renderingLabel" class="kr-text-dim-sm">{{ renderingLabel }}</p>
      <p v-if="loop.sourceNote" class="kr-text-dim-sm line-clamp-2">
        Ledger: {{ loop.sourceNote }}
      </p>

      <textarea
        v-model="comment"
        class="textarea textarea-bordered textarea-sm min-h-16 w-full rounded-xl"
        placeholder="Comment on this loop"
        maxlength="4000"
        :aria-label="`Comment on ${loop.title}`"
      />

      <div class="mt-auto flex flex-wrap gap-1">
        <button
          v-if="loop.status !== 'APPROVED'"
          type="button"
          class="btn btn-success btn-xs rounded-xl"
          :disabled="!hasClips || store.saving"
          @click="setStatus('APPROVED')"
        >
          <Icon name="kind-icon:check" class="kr-icon-3" />
          Approve
        </button>
        <button
          v-if="loop.status !== 'RETIRED'"
          type="button"
          class="btn btn-ghost btn-xs rounded-xl"
          :disabled="store.saving"
          @click="setStatus('RETIRED')"
        >
          <Icon name="kind-icon:archive" class="kr-icon-3" />
          Retire
        </button>
        <button
          v-if="loop.status !== 'PENDING'"
          type="button"
          class="btn btn-ghost btn-xs rounded-xl"
          :disabled="store.saving"
          @click="setStatus('PENDING')"
        >
          <Icon name="kind-icon:undo" class="kr-icon-3" />
          Back to review
        </button>
        <button
          v-if="commentChanged"
          type="button"
          class="btn btn-primary btn-xs ml-auto rounded-xl"
          :disabled="store.saving"
          @click="saveComment"
        >
          Save comment
        </button>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useStartupManagerStore } from '@/stores/startupManagerStore'
import type { StartupLoopStatus, StartupLoopView } from '@/utils/startupManager'

const props = defineProps<{ loop: StartupLoopView }>()

const store = useStartupManagerStore()
const comment = ref(props.loop.comment ?? '')
const playing = ref(false)
const phase = ref<0 | 1>(0)
const cycle = ref(0)
const loadingPreview = ref(false)

let timer: ReturnType<typeof setInterval> | null = null

watch(
  () => props.loop.comment,
  (value) => {
    comment.value = value ?? ''
  },
)

const hasClips = computed(() => Boolean(props.loop.clipAbImageId))
const commentChanged = computed(
  () => comment.value.trim() !== (props.loop.comment ?? ''),
)

const statusBadge = computed(() => {
  if (props.loop.status === 'APPROVED') {
    return { label: 'In the pool', class: 'badge-success' }
  }
  if (props.loop.status === 'RETIRED') {
    return { label: 'Retired', class: 'badge-neutral' }
  }
  if (!hasClips.value) return { label: 'Rendering', class: 'badge-warning' }
  return { label: 'Needs review', class: 'badge-info' }
})

const renderingLabel = computed(() => {
  const missing: string[] = []
  if (!props.loop.clipAbImageId) missing.push('A to B')
  if (!props.loop.clipBaImageId) missing.push('B to A')
  if (!missing.length) return ''
  return `Waiting on the ${missing.join(' and ')} clip.`
})

const posterSrc = computed(() =>
  props.loop.posterImageId ? store.previews[props.loop.posterImageId] : '',
)

const clipSrc = computed(() => {
  const id =
    phase.value === 1 && props.loop.clipBaImageId
      ? props.loop.clipBaImageId
      : props.loop.clipAbImageId
  return id ? store.previews[id] : ''
})

const frameSrc = computed(() =>
  playing.value && clipSrc.value ? clipSrc.value : posterSrc.value,
)
const frameKey = computed(() =>
  playing.value ? `clip-${cycle.value}` : 'poster',
)

function stop(): void {
  if (timer) clearInterval(timer)
  timer = null
  playing.value = false
  phase.value = 0
}

async function togglePlay(): Promise<void> {
  if (playing.value) {
    stop()
    return
  }
  loadingPreview.value = true
  await Promise.all([
    store.loadPreview(props.loop.clipAbImageId),
    store.loadPreview(props.loop.clipBaImageId),
  ])
  loadingPreview.value = false
  playing.value = true
  phase.value = 0
  cycle.value += 1
  if (props.loop.clipBaImageId) {
    timer = setInterval(() => {
      phase.value = phase.value === 0 ? 1 : 0
      cycle.value += 1
    }, props.loop.durationMs)
  }
}

async function setStatus(status: StartupLoopStatus): Promise<void> {
  await store.updateLoop(props.loop.id, {
    status,
    ...(commentChanged.value ? { comment: comment.value } : {}),
  })
}

async function saveComment(): Promise<void> {
  await store.updateLoop(props.loop.id, { comment: comment.value })
}

void store.loadPreview(props.loop.posterImageId)

onBeforeUnmount(stop)
</script>
