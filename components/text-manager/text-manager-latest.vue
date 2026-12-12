<!-- /components/text-manager/text-manager-latest.vue -->
<template>
  <section
    class="grid content-start gap-2 rounded-2xl border border-base-300 bg-base-100 p-3 shadow-sm"
    data-testid="text-manager-latest"
  >
    <div class="flex items-center justify-between gap-2">
      <h2 class="text-sm font-bold">Latest request</h2>
      <button
        type="button"
        class="link text-[11px]"
        @click="emit('open-queue')"
      >
        Open the queue
      </button>
    </div>

    <div
      v-if="!job"
      class="grid min-h-28 place-items-center rounded-xl border border-dashed border-base-300 p-4 text-center text-xs text-base-content/55"
    >
      Queue a prompt and its progress and result appear here.
    </div>

    <template v-else>
      <div class="flex flex-wrap items-center gap-1.5 text-xs">
        <strong>#{{ job.id }}</strong>
        <span class="badge badge-sm" :class="badge">{{ job.status }}</span>
        <span class="font-mono">{{ job.model }}</span>
        <span v-if="waitingLabel" class="text-base-content/60">{{
          waitingLabel
        }}</span>
        <span
          v-if="job.status === 'CLAIMED' && job.leaseOwner"
          class="text-info"
        >
          writing on {{ job.leaseOwner }}
        </span>
      </div>
      <p v-if="job.error" class="text-xs text-error">{{ job.error }}</p>
      <div
        v-if="job.status === 'PENDING' || job.status === 'CLAIMED'"
        class="flex items-center gap-2 rounded-xl bg-base-200/60 p-3 text-xs"
      >
        <span class="kr-spinner-xs" />
        <span>
          Waits for the next art boundary, or sooner if its deadline is near.
        </span>
      </div>
      <template v-if="job.result?.text">
        <pre
          class="kr-scroll max-h-72 whitespace-pre-wrap break-words rounded-xl bg-base-200/60 p-2 font-mono text-[11px]"
          data-testid="text-manager-latest-result"
          >{{ job.result.text }}</pre>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-[11px] text-base-content/55">{{ meta }}</span>
          <button type="button" class="kr-btn-outline-xs" @click="copy">
            {{ copied ? 'Copied' : 'Copy result' }}
          </button>
        </div>
        <textjob-todo-handoff v-if="job.status === 'DONE'" :job-id="job.id" />
      </template>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useTextJobStore } from '@/stores/textJobStore'

const emit = defineEmits<{ 'open-queue': [] }>()
const textJobStore = useTextJobStore()
const copied = ref(false)
let timer: ReturnType<typeof setInterval> | null = null

const job = computed(() => textJobStore.lastQueuedJob)

const badge = computed(
  () =>
    ({
      PENDING: 'badge-ghost',
      CLAIMED: 'badge-info',
      DONE: 'badge-success',
      FAILED: 'badge-error',
      CANCELLED: 'badge-neutral',
    })[job.value?.status ?? 'PENDING'],
)

const waitingLabel = computed(() => {
  const value = job.value
  if (!value || value.status !== 'PENDING') return ''
  if (value.notBefore && Date.parse(value.notBefore) > Date.now()) {
    return `starts ${new Date(value.notBefore).toLocaleString()}`
  }
  return 'waiting for the GPU'
})

const meta = computed(() => {
  const result = job.value?.result
  const parts: string[] = []
  if (typeof result?.usage?.completionTokens === 'number') {
    parts.push(`${result.usage.completionTokens} tokens`)
  }
  if (typeof result?.durationMs === 'number') {
    parts.push(`${(result.durationMs / 1000).toFixed(1)}s`)
  }
  if (result?.finishReason) parts.push(result.finishReason)
  return parts.join(' · ')
})

async function copy() {
  const text = job.value?.result?.text
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
    setTimeout(() => (copied.value = false), 1500)
  } catch {
    textJobStore.error =
      'Clipboard unavailable; select the result text instead.'
  }
}

onMounted(() => {
  timer = setInterval(() => {
    const status = job.value?.status
    if (
      document.visibilityState === 'visible' &&
      (status === 'PENDING' || status === 'CLAIMED')
    ) {
      void textJobStore.refreshLastQueued()
    }
  }, 5_000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>
