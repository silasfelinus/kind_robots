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

      <p
        v-if="loop.comment"
        class="kr-text-dim-sm line-clamp-3 whitespace-pre-line break-words"
      >
        {{ loop.comment }}
      </p>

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
          type="button"
          class="btn btn-ghost btn-sm ml-auto rounded-xl"
          :aria-label="`Comment on ${loop.title}`"
          @click="openComment"
        >
          <Icon name="kind-icon:message-square" class="kr-icon-4" />
          {{ loop.comment ? 'Edit comment' : 'Comment' }}
        </button>
      </div>
    </div>

    <dialog
      ref="editor"
      class="sm-comment-dialog rounded-2xl border border-base-300 bg-base-100 text-base-content shadow-xl"
      :aria-labelledby="`startup-loop-comment-${loop.id}`"
      @close="detachViewport"
      @cancel="blockCancelWhileSaving"
    >
      <form class="flex flex-col gap-3 p-4" @submit.prevent="saveComment">
        <div>
          <label
            :id="`startup-loop-comment-${loop.id}`"
            :for="`startup-loop-comment-input-${loop.id}`"
            class="font-bold"
          >
            Loop comment
          </label>
          <p class="kr-text-dim-sm">{{ loop.title }}</p>
        </div>
        <textarea
          :id="`startup-loop-comment-input-${loop.id}`"
          v-model="comment"
          class="sm-comment-input textarea textarea-bordered w-full rounded-xl"
          rows="3"
          maxlength="4000"
          autocomplete="off"
          placeholder="Comment on this loop"
          :readonly="store.saving"
        />
        <p v-if="commentError" class="text-sm text-error" role="alert">
          {{ commentError }}
        </p>
        <div class="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            class="btn btn-ghost btn-sm"
            :disabled="store.saving"
            @click="editor?.close()"
          >
            Cancel
          </button>
          <button
            type="submit"
            class="btn btn-primary btn-sm"
            :disabled="!commentChanged || store.saving"
          >
            Save comment
          </button>
        </div>
      </form>
    </dialog>
  </article>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { useStartupManagerStore } from '@/stores/startupManagerStore'
import type { StartupLoopStatus, StartupLoopView } from '@/utils/startupManager'

const props = defineProps<{ loop: StartupLoopView }>()

const store = useStartupManagerStore()
const comment = ref('')
const commentError = ref('')
const editor = ref<HTMLDialogElement | null>(null)
const playing = ref(false)
const phase = ref<0 | 1>(0)
const cycle = ref(0)
const loadingPreview = ref(false)

let timer: ReturnType<typeof setInterval> | null = null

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
  await store.updateLoop(props.loop.id, { status })
}

// The keyboard shrinks the visual viewport and the app shell beneath this
// dialog. Keep the editor in the visible area instead of in the loop grid.
function alignEditor(): void {
  const dialog = editor.value
  const viewport = window.visualViewport
  if (!dialog || !viewport) return
  dialog.style.setProperty('--sm-visible-top', `${viewport.offsetTop}px`)
  dialog.style.setProperty('--sm-visible-height', `${viewport.height}px`)
}

function openComment(): void {
  if (!editor.value || editor.value.open) return
  comment.value = props.loop.comment ?? ''
  commentError.value = ''
  alignEditor()
  editor.value.showModal()
  window.visualViewport?.addEventListener('resize', alignEditor)
  window.visualViewport?.addEventListener('scroll', alignEditor)
}

function detachViewport(): void {
  window.visualViewport?.removeEventListener('resize', alignEditor)
  window.visualViewport?.removeEventListener('scroll', alignEditor)
}

function blockCancelWhileSaving(event: Event): void {
  if (store.saving) event.preventDefault()
}

async function saveComment(): Promise<void> {
  if (store.saving || !commentChanged.value) return
  commentError.value = ''
  try {
    if (await store.updateLoop(props.loop.id, { comment: comment.value })) {
      editor.value?.close()
      return
    }
    commentError.value =
      store.error || 'Could not save your comment. Try again.'
  } catch {
    commentError.value = 'Could not save your comment. Try again.'
  }
}

void store.loadPreview(props.loop.posterImageId)

onBeforeUnmount(() => {
  detachViewport()
  stop()
})
</script>

<style scoped>
.sm-comment-dialog {
  position: fixed;
  inset: auto;
  top: calc(var(--sm-visible-top, 0px) + 0.75rem);
  inset-inline: 0;
  width: min(calc(100% - 1.5rem), 27rem);
  max-height: calc(var(--sm-visible-height, 100dvh) - 1.5rem);
  margin: 0 auto;
  overflow-y: auto;
}

.sm-comment-dialog::backdrop {
  background: rgb(0 0 0 / 55%);
}

.sm-comment-input {
  /* iOS zooms small text fields on keyboard focus. */
  font-size: max(1rem, 16px);
  min-height: 4rem;
  resize: vertical;
}
</style>
