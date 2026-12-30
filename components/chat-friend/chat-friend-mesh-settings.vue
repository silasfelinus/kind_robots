<template>
  <div class="grid gap-2 py-2">
    <p v-if="!user.isAdmin">
      3D model generation requires administrator access.
    </p>
    <template v-else>
      <button
        type="button"
        class="btn btn-sm w-fit"
        :disabled="loading || !!pending"
        @click="load"
      >
        {{ profiles.length ? 'Refresh models and images' : 'Check 3D models' }}
      </button>
      <template v-if="profiles.length">
        <label class="grid gap-1">
          Default 3D model
          <select
            v-model="savedModel"
            class="select select-sm w-full"
            :disabled="!!pending"
          >
            <option :value="null">Ask each time</option>
            <option
              v-if="savedModel && !profiles.includes(savedModel)"
              :value="savedModel"
              disabled
            >
              Saved model (unavailable)
            </option>
            <option v-for="model in profiles" :key="model" :value="model">
              {{ CHAT_MESH_MODELS[model] }}
            </option>
          </select>
        </label>
        <p class="text-base-content/75">
          Use Save art settings to remember the default. This does not queue
          anything.
        </p>
        <label class="grid gap-1">
          Reference image
          <select
            :value="referenceId ?? ''"
            class="select select-sm w-full"
            :disabled="!!pending"
            @change="chooseReference"
          >
            <option value="">Choose from your recent images</option>
            <option
              v-for="row in visibleImages"
              :key="row.artImageId"
              :value="row.artImageId"
            >
              {{ (row.promptString || 'Image').slice(0, 90) }} (#{{
                row.artImageId
              }})
            </option>
          </select>
        </label>
        <p v-if="!visibleImages.length" class="text-base-content/75">
          No eligible recent stills. Save a picture in Art Queue first.
        </p>
        <figure v-if="preview" class="flex max-w-full items-center gap-2">
          <img
            :src="preview"
            class="max-h-28 max-w-full rounded object-contain"
            alt="Selected 3D model reference"
          />
        </figure>
        <label v-if="preview" class="grid gap-1">
          Model for this request
          <select
            v-model="override"
            class="select select-sm w-full"
            :disabled="!!pending"
            @change="reviewing = false"
          >
            <option :value="null">
              {{ savedModel ? 'Use saved model' : 'Choose a model' }}
            </option>
            <option v-for="model in profiles" :key="model" :value="model">
              {{ CHAT_MESH_MODELS[model] }}
            </option>
          </select>
        </label>
        <button
          v-if="preview && !reviewing && !pending"
          type="button"
          class="btn btn-sm w-fit"
          :disabled="!canReview"
          @click="reviewing = true"
        >
          Review 3D request
        </button>
        <div
          v-if="reviewing || pending"
          class="grid gap-2 rounded border border-base-300 p-2"
        >
          <p v-if="!pending">
            Queue {{ modelLabel }} using image #{{ referenceId }}? The model
            will be private.
          </p>
          <p v-else>
            Keep this draft open to safely retry the same request if the receipt
            is missing.
          </p>
          <button
            type="button"
            class="btn btn-primary btn-sm w-fit"
            :disabled="submitting || !canReview"
            @click="confirm"
          >
            {{ pending ? 'Retry same request' : 'Confirm and queue 3D model' }}
          </button>
          <button
            v-if="!pending"
            type="button"
            class="btn btn-ghost btn-sm w-fit"
            @click="reviewing = false"
          >
            Back to edit
          </button>
        </div>
      </template>
    </template>
    <p v-if="status" role="status">{{ status }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { useVideoStore } from '@/stores/videoStore'
import { performFetch } from '@/stores/utils'
import {
  CHAT_MESH_MODELS,
  type ChatMeshProfile,
} from '@/utils/chatMeshPreferences'

const user = useUserStore()
const video = useVideoStore()
const savedModel = defineModel<ChatMeshProfile | null>({ required: true })
const profiles = ref<ChatMeshProfile[]>([])
const preview = ref('')
const referenceId = ref<number | null>(null)
const previewMature = ref(false)
const override = ref<ChatMeshProfile | null>(null)
const status = ref('')
const reviewing = ref(false)
const loading = ref(false)
const submitting = ref(false)
const pending = ref<{
  requestKey: string
  referenceArtImageId: number
  profile: ChatMeshProfile
} | null>(null)
let visit = 0
let selection = 0
const allowed = computed(() => user.isLoggedIn && user.isAdmin)
const canMature = computed(() => user.showMature && !user.isMaturityRestricted)
const visibleImages = computed(() =>
  allowed.value
    ? video.recentArt.items.filter(
        (row) =>
          ['png', 'jpg', 'jpeg', 'webp'].includes(
            row.fileType?.toLowerCase() ?? '',
          ) &&
          (!row.isMature || canMature.value),
      )
    : [],
)
const model = computed(
  () => pending.value?.profile ?? override.value ?? savedModel.value,
)
const modelLabel = computed(() =>
  model.value ? CHAT_MESH_MODELS[model.value] : '',
)
const canReview = computed(
  () =>
    allowed.value &&
    !!preview.value &&
    !!referenceId.value &&
    (!previewMature.value || canMature.value) &&
    !!model.value &&
    profiles.value.includes(model.value),
)
function resetReference() {
  selection++
  referenceId.value = null
  preview.value = ''
  previewMature.value = false
  override.value = null
  reviewing.value = false
}
function reset() {
  visit++
  resetReference()
  profiles.value = []
  pending.value = null
  status.value = ''
  submitting.value = loading.value = false
}
watch(() => [user.user?.id, allowed.value, canMature.value], reset, {
  flush: 'sync',
})
watch(savedModel, () => {
  reviewing.value = false
})
onBeforeUnmount(reset)
async function load() {
  if (!allowed.value || loading.value || pending.value) return
  const started = visit
  loading.value = true
  status.value = ''
  resetReference()
  profiles.value = []
  try {
    const result = await performFetch<{
      profiles: ChatMeshProfile[]
      state: 'closed' | 'waiting' | 'ready'
    }>('/api/chat-threads/mesh', { cache: 'no-store' })
    if (started !== visit || !allowed.value) return
    if (!result.success || !result.data) {
      status.value = 'Could not check 3D availability.'
      return
    }
    if (result.data.state !== 'ready') {
      status.value =
        result.data.state === 'closed'
          ? '3D rendering is not enabled here.'
          : 'Waiting for a compatible 3D worker. No model was queued.'
      return
    }
    await video.fetchRecentArt(canMature.value ? 'all' : 'sfw')
    if (started === visit && allowed.value)
      profiles.value = result.data.profiles
  } catch {
    if (started === visit) status.value = 'Could not check 3D availability.'
  } finally {
    if (started === visit) loading.value = false
  }
}
async function chooseReference(event: Event) {
  if (pending.value) return
  const id = Number((event.target as HTMLSelectElement).value)
  const row = visibleImages.value.find((item) => item.artImageId === id)
  resetReference()
  status.value = ''
  if (!allowed.value || !row) return
  referenceId.value = id
  const started = selection
  const frame = await video.loadArtImageFrame(id)
  if (started !== selection || !allowed.value) return
  previewMature.value = row.isMature || frame?.isMature === true
  if (!frame || (previewMature.value && !canMature.value)) {
    status.value = 'This reference is not available.'
    return
  }
  preview.value = frame.dataUrl
}
async function confirm() {
  if (
    (!reviewing.value && !pending.value) ||
    !canReview.value ||
    !referenceId.value ||
    !model.value ||
    submitting.value
  )
    return
  const started = visit
  const retrying = pending.value !== null
  const draft = pending.value ?? {
    requestKey: 'chat-mesh:' + crypto.randomUUID(),
    referenceArtImageId: referenceId.value,
    profile: model.value,
  }
  pending.value = draft
  submitting.value = true
  status.value = 'Checking the 3D request…'
  try {
    const result = await performFetch<{ jobId: number }>(
      '/api/chat-threads/mesh',
      { method: 'POST', body: JSON.stringify(draft) },
      1,
      20_000,
    )
    if (started !== visit || !allowed.value) return
    if (result.success && result.data?.jobId) {
      pending.value = null
      resetReference()
      status.value = 'Private model queued (#' + result.data.jobId + ').'
    } else if (
      !retrying &&
      [400, 403, 404, 503].includes(result.statusCode ?? 0)
    ) {
      pending.value = null
      reviewing.value = false
      status.value = result.message || 'This request could not be queued.'
    } else
      status.value =
        'No receipt yet. Retry the same request to avoid a duplicate.'
  } catch {
    if (started === visit)
      status.value =
        'No receipt yet. Retry the same request to avoid a duplicate.'
  } finally {
    if (started === visit) submitting.value = false
  }
}
</script>
