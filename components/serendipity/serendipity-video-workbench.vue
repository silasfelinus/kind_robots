<template>
  <section
    class="kr-scroll grid min-h-0 flex-1 gap-3 overflow-y-auto grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))]"
    aria-label="Private video workbench"
    data-testid="serendipity-video-workbench"
  >
    <div class="kr-panel-tint-compact flex min-h-0 flex-col gap-3">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-lg font-bold">Video workbench</h2>
        <span class="badge badge-neutral">Private</span>
      </div>
      <div
        class="flex min-h-48 flex-1 items-center justify-center overflow-hidden rounded-2xl border border-base-300 bg-base-300/50"
      >
        <img
          v-if="preview && video.resultIsImage"
          :src="preview"
          alt="Generated animation"
          class="max-h-full max-w-full object-contain"
        />
        <video
          v-else-if="preview"
          :src="preview"
          class="max-h-full max-w-full"
          controls
          playsinline
        />
        <img
          v-else-if="reference"
          :src="reference"
          alt="Reference frame"
          class="max-h-full max-w-full object-contain"
        />
        <div v-else class="p-6 text-center opacity-70">
          <icon name="kind-icon:video" class="mx-auto mb-2 size-12" />
          <p>Give an idea motion, or animate a reference frame.</p>
        </div>
      </div>
      <p v-if="selected" class="text-sm" role="status">
        Job #{{ selected.id }} · {{ selected.status.toLowerCase() }}
      </p>
      <p
        v-if="video.state.error && !video.pendingSubmissionKey"
        class="text-error text-sm"
        role="alert"
      >
        {{ video.state.error }}
      </p>
      <div class="flex flex-wrap items-center gap-2">
        <label class="text-xs font-semibold" for="private-video-history">
          My clips
        </label>
        <select
          id="private-video-history"
          class="select select-sm min-w-0 flex-1"
          :value="selected?.id ?? ''"
          @change="chooseClip"
        >
          <option value="" disabled>Select a render</option>
          <option v-for="job in jobs" :key="job.id" :value="job.id">
            #{{ job.id }} · {{ job.status }}
          </option>
        </select>
        <button
          class="btn btn-ghost btn-sm"
          type="button"
          :disabled="video.history.loading"
          @click="video.fetchJobs(1)"
        >
          Refresh
        </button>
      </div>
      <div
        v-if="selected?.status === 'PENDING'"
        class="flex flex-wrap items-center gap-2"
      >
        <button
          class="btn btn-outline btn-warning btn-sm"
          type="button"
          :disabled="video.history.actionId !== null || video.history.loading"
          @click="video.cancelPendingVideo(selected.id)"
        >
          Cancel queued render
        </button>
        <span class="text-xs opacity-70"
          >Available until the worker claims it.</span
        >
      </div>
      <p v-else-if="selected?.status === 'RUNNING'" class="text-xs opacity-70">
        Rendering in progress. The worker must finish or acknowledge a stop.
      </p>
      <button
        v-else-if="
          selected && ['FAILED', 'CANCELLED'].includes(selected.status)
        "
        type="button"
        class="btn btn-outline btn-sm"
        :disabled="retryLoading || !!video.pendingSubmissionKey"
        @click="loadRetryDraft(selected.id)"
      >
        {{ retryLoading ? 'Loading retry draft…' : 'Retry as draft' }}
      </button>
      <p v-if="video.history.error" class="text-error text-sm" role="alert">
        {{ video.history.error }}
      </p>
      <p v-if="video.history.notice" class="text-sm" role="status">
        {{ video.history.notice }}
      </p>
      <NuxtLink to="/play/video-generator" class="btn btn-outline btn-sm">
        Full Video Generator
      </NuxtLink>
    </div>
    <form
      class="kr-panel-tint-compact flex flex-col gap-3"
      @submit.prevent="submit"
    >
      <div
        v-if="retryJobId !== null"
        class="rounded-xl border border-info/40 p-2 text-xs"
      >
        Draft from render #{{ retryJobId }}. Review before queueing a new clip.
        <p v-if="retryRequiresReference && !reference">
          Select a reference image again; the original image is not
          automatically reused.
        </p>
        <button
          type="button"
          class="btn btn-ghost btn-xs"
          @click="resetRetryDraft"
        >
          Start new draft
        </button>
      </div>
      <label class="text-sm font-semibold" for="private-video-prompt">
        Motion prompt
      </label>
      <textarea
        id="private-video-prompt"
        v-model="prompt"
        class="textarea textarea-bordered w-full"
        rows="4"
        maxlength="2000"
        placeholder="A glowing jellyfish drifting through a submerged library…"
      />
      <label class="text-sm font-semibold" for="private-video-image">
        Reference image (optional)
      </label>
      <input
        id="private-video-image"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        class="file-input file-input-sm w-full"
        @change="chooseReference"
      />
      <div class="flex flex-col gap-2 rounded-xl border border-base-300 p-2">
        <button
          class="btn btn-outline btn-sm"
          type="button"
          :disabled="video.recentArt.loading || loadingReference"
          @click="loadRecent"
        >
          {{
            video.recentArt.loading
              ? 'Loading your art…'
              : 'Browse my recent art'
          }}
        </button>
        <label v-if="recentVisible" class="text-xs">
          Your recent still images
          <select
            class="select select-sm mt-1 w-full"
            :value="referenceId ?? ''"
            :disabled="loadingReference"
            @change="chooseRecent"
          >
            <option value="" disabled>Choose a still image</option>
            <option
              v-for="item in recentChoices"
              :key="item.artImageId"
              :value="item.artImageId"
            >
              #{{ item.artImageId }} ·
              {{ item.isMature ? 'Mature' : 'Standard' }} ·
              {{ (item.promptString || 'Untitled').slice(0, 80) }}
            </option>
          </select>
        </label>
        <p
          v-if="
            recentVisible && !recentChoices.length && !video.recentArt.loading
          "
          class="text-xs opacity-70"
        >
          No available recent stills.
        </p>
        <p
          v-if="recentVisible && video.recentArt.error"
          class="text-xs text-error"
          role="alert"
        >
          {{ video.recentArt.error }}
        </p>
        <p v-if="referenceId" class="text-xs">
          Reference #{{ referenceId }}{{ referenceMature ? ' · Mature' : '' }}
        </p>
      </div>
      <button
        v-if="reference"
        class="btn btn-ghost btn-xs self-start"
        type="button"
        @click="clearReference"
      >
        Remove reference
      </button>
      <label class="text-sm font-semibold" for="private-video-preset">
        WAN 5B · 768×768 · 2.5 seconds
      </label>
      <select
        id="private-video-preset"
        v-model="preset"
        class="select select-sm w-full"
        @change="presetTouched = true"
      >
        <option value="wan-startup-webm">WebM video</option>
        <option value="wan-startup-webp">Animated WebP</option>
      </select>
      <label v-if="canUseMature" class="flex items-center gap-2 text-sm">
        <input
          v-model="mature"
          type="checkbox"
          class="toggle toggle-sm"
          :disabled="referenceMature || retryMature"
        />
        Mature content
      </label>
      <p class="text-xs opacity-70">
        Uses the shared local ArtQueue. No automatic publication.
      </p>
      <p v-if="error" class="text-error text-sm" role="alert">{{ error }}</p>
      <div
        v-if="video.pendingSubmissionKey"
        class="space-y-2 rounded-xl border border-warning/40 p-2"
        role="status"
      >
        <p class="text-sm">
          {{ video.submissionMessage || 'Check your original render receipt.' }}
        </p>
        <button
          class="btn btn-warning btn-sm"
          type="button"
          :disabled="video.recoveringSubmission || video.submissionInFlight"
          @click="video.recoverSubmission()"
        >
          Check receipt
        </button>
        <button
          v-if="video.submissionMissing"
          class="btn btn-ghost btn-sm"
          type="button"
          :disabled="video.recoveringSubmission"
          @click="video.dismissPendingSubmission()"
        >
          Dismiss unresolved request
        </button>
      </div>
      <button class="btn btn-primary" type="submit" :disabled="!canSubmit">
        <icon name="kind-icon:video" class="size-5" />
        Queue private clip
      </button>
    </form>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { useVideoStore } from '@/stores/videoStore'
import { performFetch } from '@/stores/utils'
import {
  DEFAULT_PRIVATE_VIDEO_PRESET,
  PRIVATE_VIDEO_MAX_IMAGE_BYTES,
  isPrivateVideoPreset,
  validPrivateVideoReference,
  type PrivateVideoPreset,
} from '@/utils/serendipityVideo'

const props = defineProps<{ initialPrompt: string }>()
const user = useUserStore()
const video = useVideoStore()
const prompt = ref(props.initialPrompt)
const reference = ref('')
const referenceId = ref<number | null>(null)
const referenceMature = ref(false)
const recentVisible = ref(false)
const preset = ref<PrivateVideoPreset>(DEFAULT_PRIVATE_VIDEO_PRESET)
const presetTouched = ref(false)
const startingPreset = ref(true)
let mounted = true
const mature = ref(false)
const loadingReference = ref(false)
const error = ref('')
const retryJobId = ref<number | null>(null)
const retryRequiresReference = ref(false)
const retryMature = ref(false)
const retryLoading = ref(false)
let retryRevision = 0
let referenceRevision = 0
let timer: ReturnType<typeof setInterval> | undefined

const allowed = computed(
  () => user.isLoggedIn && (user.isAdmin || user.isFamily),
)
const canUseMature = computed(
  () => user.showMature && !user.isMaturityRestricted,
)
const recentChoices = computed(() =>
  allowed.value && recentVisible.value
    ? video.recentArt.items.filter(
        (item) => !item.isMature || canUseMature.value,
      )
    : [],
)
const jobs = computed(() =>
  allowed.value
    ? video.history.jobs.filter((job) => !job.isMature || canUseMature.value)
    : [],
)
const selected = computed(
  () =>
    jobs.value.find((job) => job.id === video.history.selectedJobId) ?? null,
)
const preview = computed(() =>
  selected.value?.status === 'DONE' &&
  selected.value.artImageId === video.state.artImageId
    ? video.state.videoSrc
    : '',
)
const canSubmit = computed(
  () =>
    allowed.value &&
    !!prompt.value.trim() &&
    !loadingReference.value &&
    (!startingPreset.value || presetTouched.value) &&
    !retryLoading.value &&
    (!retryRequiresReference.value || !!reference.value) &&
    (!retryMature.value || (mature.value && canUseMature.value)) &&
    !video.pendingSubmissionKey &&
    (!mature.value || canUseMature.value) &&
    (!referenceMature.value || (mature.value && canUseMature.value)),
)

function clearReference() {
  referenceRevision += 1
  reference.value = ''
  referenceId.value = null
  referenceMature.value = false
  loadingReference.value = false
}

async function loadRecent() {
  if (!allowed.value) return
  recentVisible.value = true
  await video.fetchRecentArt(canUseMature.value ? 'all' : 'sfw')
}

async function chooseRecent(event: Event) {
  const id = Number((event.target as HTMLSelectElement).value)
  const item = recentChoices.value.find((entry) => entry.artImageId === id)
  if (!item || !allowed.value) return
  clearReference()
  error.value = ''
  const revision = referenceRevision
  loadingReference.value = true
  try {
    const frame = await video.loadArtImageFrame(id)
    if (revision !== referenceRevision || !allowed.value) return
    if (
      !frame ||
      !frame.dataUrl ||
      !validPrivateVideoReference(frame.dataUrl)
    ) {
      error.value = 'Choose a still under 4 MB, or upload a smaller copy.'
      return
    }
    const restricted = item.isMature || frame.isMature
    if (restricted && !canUseMature.value) return
    reference.value = frame.dataUrl
    referenceId.value = id
    referenceMature.value = restricted
    if (restricted) mature.value = true
  } catch {
    if (revision === referenceRevision)
      error.value = 'Could not load reference.'
  } finally {
    if (revision === referenceRevision) loadingReference.value = false
  }
}

async function chooseReference(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  clearReference()
  error.value = ''
  if (!file) return
  if (
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
    file.size > PRIVATE_VIDEO_MAX_IMAGE_BYTES ||
    file.size === 0
  ) {
    error.value = 'Choose a PNG, JPEG or WebP under 4 MB.'
    return
  }
  const revision = referenceRevision
  loadingReference.value = true
  try {
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
    if (revision === referenceRevision && allowed.value) reference.value = data
  } catch {
    if (revision === referenceRevision) error.value = 'Could not read image.'
  } finally {
    if (revision === referenceRevision) loadingReference.value = false
  }
}

function resetRetryDraft() {
  retryRevision += 1
  retryLoading.value = false
  retryJobId.value = null
  retryRequiresReference.value = false
  retryMature.value = false
  prompt.value = ''
  mature.value = false
  clearReference()
  error.value = ''
}

async function loadRetryDraft(id: number) {
  if (!allowed.value || retryLoading.value || video.pendingSubmissionKey) return
  const revision = ++retryRevision
  const account = user.user?.id
  const before = [
    prompt.value,
    preset.value,
    mature.value,
    referenceRevision,
  ] as const
  retryLoading.value = true
  error.value = ''
  try {
    const draft = await video.loadPrivateRetryDraft(id)
    if (
      revision !== retryRevision ||
      !allowed.value ||
      user.user?.id !== account ||
      selected.value?.id !== id ||
      prompt.value !== before[0] ||
      preset.value !== before[1] ||
      mature.value !== before[2] ||
      referenceRevision !== before[3]
    )
      return
    if (!draft || (draft.isMature && !canUseMature.value)) {
      error.value = 'This render cannot be restored as a private retry draft.'
      return
    }
    clearReference()
    retryJobId.value = id
    retryRequiresReference.value = draft.requiresReference
    retryMature.value = draft.isMature
    prompt.value = draft.promptString
    presetTouched.value = true
    preset.value = draft.presetId
    mature.value = draft.isMature
  } catch {
    if (revision === retryRevision) error.value = 'Retry draft unavailable.'
  } finally {
    if (revision === retryRevision) retryLoading.value = false
  }
}

async function submit() {
  if (!canSubmit.value) return
  error.value = ''
  try {
    await video.generatePrivate(
      prompt.value,
      preset.value,
      reference.value,
      mature.value,
    )
  } catch {
    error.value = 'Check your video prompt and reference image.'
  }
}

function chooseClip(event: Event) {
  const id = Number((event.target as HTMLSelectElement).value)
  if (jobs.value.some((job) => job.id === id)) void video.selectJob(id)
}

watch(
  () => [user.user?.id, allowed.value, canUseMature.value],
  () => {
    resetRetryDraft()
    recentVisible.value = false
  },
  { flush: 'sync' },
)
watch(
  () => props.initialPrompt,
  (value) => {
    resetRetryDraft()
    prompt.value = value
  },
)
async function applySavedPreset() {
  const account = user.user?.id
  if (!allowed.value || !account) return
  const response = await performFetch<{ presetId: PrivateVideoPreset | null }>(
    '/api/chat-threads/art-settings?section=video',
    { cache: 'no-store' },
    1,
    4_000,
  )
  if (
    mounted &&
    allowed.value &&
    account === user.user?.id &&
    !presetTouched.value &&
    !retryLoading.value &&
    !video.pendingSubmissionKey &&
    response.success &&
    isPrivateVideoPreset(response.data?.presetId)
  ) {
    preset.value = response.data.presetId
  }
}

onMounted(() => {
  if (allowed.value) {
    void video.fetchJobs(1)
    void applySavedPreset()
      .catch(() => {})
      .finally(() => {
        if (mounted) startingPreset.value = false
      })
  } else startingPreset.value = false
  timer = setInterval(() => {
    if (allowed.value && video.hasActiveJobs) void video.fetchJobs()
  }, 5000)
})
onBeforeUnmount(() => {
  mounted = false
  resetRetryDraft()
  recentVisible.value = false
  if (timer) clearInterval(timer)
})
</script>
