<template>
  <section
    class="kr-scroll grid min-h-0 flex-1 gap-3 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.7fr)]"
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
      <NuxtLink to="/play/video-generator" class="btn btn-outline btn-sm">
        Full Video Generator
      </NuxtLink>
    </div>
    <form
      class="kr-panel-tint-compact flex flex-col gap-3"
      @submit.prevent="submit"
    >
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
      >
        <option value="wan-startup-webm">WebM video</option>
        <option value="wan-startup-webp">Animated WebP</option>
      </select>
      <label v-if="user.showMature" class="flex items-center gap-2 text-sm">
        <input v-model="mature" type="checkbox" class="toggle toggle-sm" />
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
      <button
        class="btn btn-primary"
        type="submit"
        :disabled="!canSubmit"
      >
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
import {
  PRIVATE_VIDEO_MAX_IMAGE_BYTES,
  type PrivateVideoPreset,
} from '@/utils/serendipityVideo'

const props = defineProps<{ initialPrompt: string }>()
const user = useUserStore()
const video = useVideoStore()
const prompt = ref(props.initialPrompt)
const reference = ref('')
const preset = ref<PrivateVideoPreset>('wan-startup-webm')
const mature = ref(false)
const loadingReference = ref(false)
const error = ref('')
let referenceRevision = 0
let timer: ReturnType<typeof setInterval> | undefined

const allowed = computed(
  () => user.isLoggedIn && (user.isAdmin || user.isFamily),
)
const jobs = computed(() =>
  allowed.value
    ? video.history.jobs.filter((job) => !job.isMature || user.showMature)
    : [],
)
const selected = computed(
  () => jobs.value.find((job) => job.id === video.history.selectedJobId) ?? null,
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
    !video.pendingSubmissionKey &&
    (!mature.value || user.showMature),
)

function clearReference() {
  referenceRevision += 1
  reference.value = ''
  loadingReference.value = false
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
  () => [user.user?.id, allowed.value, user.showMature],
  () => {
    prompt.value = ''
    mature.value = false
    error.value = ''
    clearReference()
  },
  { flush: 'sync' },
)
watch(
  () => props.initialPrompt,
  (value) => {
    prompt.value = value
  },
)
onMounted(() => {
  if (allowed.value) void video.fetchJobs(1)
  timer = setInterval(() => {
    if (allowed.value && video.hasActiveJobs) void video.fetchJobs()
  }, 5000)
})
onBeforeUnmount(() => {
  clearReference()
  if (timer) clearInterval(timer)
})
</script>
