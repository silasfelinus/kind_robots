<template>
  <details
    class="shrink-0 rounded-xl border border-base-300 px-2 py-1"
    @toggle="openPanel"
  >
    <summary class="cursor-pointer text-xs font-semibold">Art settings</summary>
    <div v-if="ready" class="grid max-h-72 gap-2 overflow-y-auto py-2 text-xs">
      <details class="rounded-lg border border-base-300 px-2 py-1">
        <summary class="cursor-pointer py-1 font-semibold">Image</summary>
        <div class="grid gap-2 py-2">
          <label class="flex items-center gap-2">
            <input
              v-model="draft.enabled"
              type="checkbox"
              class="toggle toggle-sm"
            />
            Use these settings for requested pictures
          </label>
          <template v-if="draft.enabled">
            <label class="grid gap-1">
              Default checkpoint
              <select
                v-model="draft.checkpointId"
                class="select select-sm w-full"
              >
                <option :value="null">Krea 2 Turbo (original default)</option>
                <option v-for="c in checkpoints" :key="c.id" :value="c.id">
                  {{ c.label }}
                </option>
              </select>
            </label>
            <div
              v-for="(p, index) in draft.phrases"
              :key="index"
              class="flex flex-wrap items-center gap-1"
            >
              <input
                v-model="p.enabled"
                type="checkbox"
                :aria-label="'Enable phrase ' + (index + 1)"
              />
              <input
                v-model="p.text"
                class="input input-sm min-w-24 flex-1"
                :aria-label="'Phrase ' + (index + 1)"
                maxlength="180"
              />
              <select
                v-model="p.placement"
                class="select select-sm w-auto"
                :aria-label="'Phrase placement ' + (index + 1)"
              >
                <option value="before">Before</option>
                <option value="after">After</option>
              </select>
              <button
                type="button"
                class="btn btn-ghost btn-sm"
                @click="draft.phrases.splice(index, 1)"
              >
                Remove
              </button>
            </div>
            <button
              v-if="draft.phrases.length < CHAT_ART_LIMIT"
              type="button"
              class="btn btn-sm w-fit"
              @click="
                draft.phrases.push({
                  text: '',
                  enabled: true,
                  placement: 'before',
                })
              "
            >
              Add phrase
            </button>
            <div
              v-for="(l, index) in draft.loras"
              :key="l.id"
              class="flex flex-wrap items-center gap-1"
            >
              <input
                v-model="l.enabled"
                type="checkbox"
                :aria-label="'Enable LoRA ' + (index + 1)"
              />
              <span class="min-w-24 flex-1">{{
                loras.find((choice) => choice.id === l.id)?.label ||
                'Unavailable LoRA'
              }}</span>
              <select
                v-model="l.placement"
                class="select select-sm w-auto"
                :aria-label="'LoRA stack group ' + (index + 1)"
              >
                <option value="before">Before group</option>
                <option value="after">After group</option>
              </select>
              <button
                type="button"
                class="btn btn-ghost btn-sm"
                @click="draft.loras.splice(index, 1)"
              >
                Remove
              </button>
            </div>
            <label
              v-if="draft.loras.length < CHAT_ART_LIMIT"
              class="grid gap-1"
            >
              Add compatible LoRA
              <select
                :disabled="!availableLoras.length"
                class="select select-sm w-full"
                value=""
                @change="addLora"
              >
                <option value="">Choose a LoRA</option>
                <option v-for="l in availableLoras" :key="l.id" :value="l.id">
                  {{ l.label }}
                </option>
              </select>
            </label>
            <p class="text-base-content/75">
              LoRA groups set model-stack order, not text position. Override the
              checkpoint for one picture with “using Krea 2” or “using
              checkpoint NAME”.
            </p>
          </template>
        </div>
      </details>
      <details class="rounded-lg border border-base-300 px-2 py-1">
        <summary class="cursor-pointer py-1 font-semibold">3D</summary>
        <p class="py-2 text-base-content/75">
          A 3D model needs a saved reference image. Messages doesn’t queue 3D
          models yet.
        </p>
      </details>
      <details class="rounded-lg border border-base-300 px-2 py-1">
        <summary class="cursor-pointer py-1 font-semibold">Video</summary>
        <label class="grid gap-1 py-2">
          Default clip format
          <select v-model="draft.videoPresetId" class="select select-sm w-full">
            <option :value="null">Use workbench default</option>
            <option value="wan-startup-webm">WebM video</option>
            <option value="wan-startup-webp">Animated WebP</option>
          </select>
        </label>
        <p class="pb-2 text-base-content/75">
          You can change this before queuing each clip.
        </p>
      </details>
      <button
        type="button"
        :disabled="saving"
        class="btn btn-primary btn-sm w-fit"
        @click="save"
      >
        Save art settings
      </button>
    </div>
    <p v-if="status" class="py-1 text-xs" role="status">{{ status }}</p>
  </details>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  CHAT_ART_LIMIT,
  emptyChatArtSettings,
  type ChatArtChoice,
  type ChatArtSettings,
} from '@/utils/chatArtPreferences'

const user = useUserStore()
const draft = ref(emptyChatArtSettings())
const checkpoints = ref<ChatArtChoice[]>([])
const loras = ref<ChatArtChoice[]>([])
const ready = ref(false)
const saving = ref(false)
const status = ref('')
let context = 0

watch(
  () => [user.user?.id, user.isAdmin, user.isFamily],
  () => {
    context++
    draft.value = emptyChatArtSettings()
    checkpoints.value = []
    loras.value = []
    ready.value = false
    saving.value = false
    status.value = ''
  },
  { flush: 'sync' },
)

const availableLoras = computed(() =>
  loras.value.filter(
    (l) =>
      l.checkpointIds?.includes(draft.value.checkpointId) &&
      !draft.value.loras.some((x) => x.id === l.id),
  ),
)

function addLora(event: Event) {
  const select = event.target as HTMLSelectElement
  const id = Number(select.value)
  if (availableLoras.value.some((l) => l.id === id))
    draft.value.loras.push({ id, enabled: true, placement: 'after' })
  select.value = ''
}

async function openPanel(event: Event) {
  if (!(event.currentTarget as HTMLDetailsElement).open || ready.value) return
  const started = context
  status.value = 'Loading art settings…'
  const res = await performFetch<{
    settings: ChatArtSettings
    checkpoints: ChatArtChoice[]
    loras: ChatArtChoice[]
  }>('/api/chat-threads/art-settings', { cache: 'no-store' })
  if (started !== context) return
  if (!res.success || !res.data) {
    status.value = res.message || 'Could not load art settings.'
    return
  }
  draft.value = { ...emptyChatArtSettings(), ...res.data.settings }
  checkpoints.value = res.data.checkpoints
  loras.value = res.data.loras
  ready.value = true
  status.value = ''
}

async function save() {
  if (saving.value) return
  const started = context
  saving.value = true
  status.value = ''
  try {
    const res = await performFetch<{ settings: ChatArtSettings }>(
      '/api/chat-threads/art-settings',
      {
        method: 'PUT',
        body: JSON.stringify(draft.value),
      },
    )
    if (started !== context) return
    if (res.success && res.data) draft.value = res.data.settings
    status.value = res.success
      ? 'Art settings saved.'
      : res.message || 'Could not save art settings.'
  } finally {
    if (started === context) saving.value = false
  }
}
</script>
