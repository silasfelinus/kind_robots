<template>
  <div class="inline-flex flex-col gap-3">
    <!-- Server selection modal -->
    <dialog ref="serverModalRef" class="modal">
      <div class="modal-box">
        <h3 class="kr-text-bold-lg">Select Art Server</h3>
        <p class="kr-text-faded-sm py-2">
          No preferred art server found. Choose one to generate inspiration
          images:
        </p>
        <select
          v-model="selectedServerId"
          class="select select-bordered w-full mt-2"
        >
          <option :value="null" disabled>-- Select a server --</option>
          <option v-for="srv in availableServers" :key="srv.id" :value="srv.id">
            {{ srv.title }}
          </option>
        </select>
        <div class="modal-action">
          <button class="kr-btn-ghost-plain" @click="closeModal">
            Cancel
          </button>
          <button
            class="kr-btn-primary-plain"
            :disabled="!selectedServerId"
            @click="confirmServer"
          >
            Generate
          </button>
        </div>
      </div>
      <form method="dialog" class="modal-backdrop" @click="closeModal" />
    </dialog>

    <!-- Trigger button -->
    <button
      class="btn btn-accent gap-2"
      :disabled="generating || pendingPrompts.length === 0"
      @click="handleClick"
    >
      <span v-if="generating" class="kr-spinner-sm" />
      <span v-else>Generate Inspiration</span>
      <span v-if="pendingPrompts.length > 0" class="badge badge-neutral">
        {{ pendingPrompts.length }}
      </span>
      <span v-else class="kr-badge-ghost">up to date</span>
    </button>

    <!-- Per-image status row -->
    <div v-if="statuses.length > 0" class="flex flex-wrap gap-2">
      <div
        v-for="s in statuses"
        :key="s.promptId"
        class="badge gap-1"
        :class="{
          'badge-warning': s.status === 'generating',
          'badge-success': s.status === 'done',
          'badge-error': s.status === 'failed',
          'badge-ghost': s.status === 'pending',
        }"
      >
        <span
          v-if="s.status === 'generating'"
          class="kr-spinner-xs"
        />
        {{ s.label }}
      </div>
    </div>

    <p v-if="errorMsg" class="kr-text-error-sm">{{ errorMsg }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { usePromptStore } from '@/stores/promptStore'
import { useServerStore } from '@/stores/serverStore'
import { useUserStore } from '@/stores/userStore'

const props = defineProps<{ slug: string }>()

const promptStore = usePromptStore()
const serverStore = useServerStore()
const userStore = useUserStore()

const serverModalRef = ref<HTMLDialogElement | null>(null)
const selectedServerId = ref<number | null>(null)
const generating = ref(false)
const errorMsg = ref('')

interface PromptStatus {
  promptId: number
  label: string
  status: 'pending' | 'generating' | 'done' | 'failed'
}
const statuses = ref<PromptStatus[]>([])

const pathPrefix = computed(() => `public/images/artcollections/${props.slug}/`)

const pendingPrompts = computed(() =>
  promptStore.prompts
    .filter(
      (p) =>
        p.imagePath?.startsWith(pathPrefix.value) &&
        (!p.artStatus || p.artStatus === 'PENDING'),
    )
    .map((p) => ({
      id: p.id,
      imagePath: p.imagePath ?? null,
    })),
)

const availableServers = computed(() =>
  serverStore.servers
    .filter(
      (s) => s.isActive && ['A1111', 'COMFY', 'OPENAI'].includes(s.serverType),
    )
    .map((s) => ({
      id: s.id,
      title: s.title,
    })),
)

async function loadPendingPrompts() {
  await promptStore.fetchPrompts(true)
}

function checkPreferredServer(): number | null {
  return (
    userStore.user?.preferredArtServerId ??
    serverStore.activeArtServerId ??
    null
  )
}

async function loadServers() {
  await serverStore.fetchAllServers()
}

async function handleClick() {
  if (pendingPrompts.value.length === 0) return
  errorMsg.value = ''

  const preferred = checkPreferredServer()
  if (!preferred) {
    await loadServers()
    serverModalRef.value?.showModal()
    return
  }

  selectedServerId.value = preferred
  await runGeneration()
}

function closeModal() {
  serverModalRef.value?.close()
}

async function confirmServer() {
  if (!selectedServerId.value) return
  closeModal()
  await runGeneration()
}

function labelFor(imagePath: string | null): string {
  if (!imagePath) return 'image'
  const parts = imagePath.split('/')
  return parts[parts.length - 1] ?? 'image'
}

async function runGeneration() {
  generating.value = true
  errorMsg.value = ''
  const batch = [...pendingPrompts.value]
  statuses.value = batch.map((p) => ({
    promptId: p.id,
    label: labelFor(p.imagePath),
    status: 'pending' as const,
  }))

  for (const prompt of batch) {
    const entry = statuses.value.find((s) => s.promptId === prompt.id)
    if (entry) entry.status = 'generating'

    const result = await promptStore.generatePromptArt(
      prompt.id,
      selectedServerId.value,
    )
    if (result.success) {
      if (entry) entry.status = 'done'
    } else {
      if (entry) entry.status = 'failed'
      console.error(`Failed to generate ${prompt.imagePath}:`, result.message)
    }
  }

  generating.value = false
  await loadPendingPrompts()
}

onMounted(loadPendingPrompts)
</script>
