<template>
  <section
    class="kr-panel-tint-compact space-y-2"
    aria-labelledby="serendipity-service-connections"
    data-testid="serendipity-tool-connections"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h3 id="serendipity-service-connections" class="font-semibold">
        Service connections
      </h3>
      <button
        type="button"
        class="btn btn-outline btn-sm min-h-11"
        :disabled="loading || checks.length > 0"
        @click="load"
      >
        {{ loading ? 'Loading…' : 'Refresh status' }}
      </button>
    </div>
    <p class="text-xs text-base-content/70">
      Read-only tools shared across companions. Checks use existing server
      configuration. Observations are cleared on server restart.
    </p>
    <p v-if="error" role="alert" class="text-sm text-error">{{ error }}</p>
    <p v-if="loading" role="status" class="text-sm">Loading connections…</p>
    <p v-else-if="!tools.length && !error" class="text-sm">
      No connections available to your account.
    </p>
    <div
      v-for="tool in tools"
      :key="tool.name"
      class="rounded-xl border border-base-300 p-2"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="break-words text-sm font-semibold capitalize">
          {{ tool.name.replaceAll('_', ' ') }}
        </p>
        <span
          class="badge badge-sm h-auto whitespace-normal"
          :class="badgeClass(tool)"
          role="status"
        >
          {{ toolConnectionLabel(tool, now) }}
        </span>
      </div>
      <p class="mt-1 text-xs">{{ tool.use }}</p>
      <p class="text-xs text-base-content/70">
        {{
          tool.requiredRole === 'ADMIN'
            ? 'Administrator'
            : 'Family or administrator'
        }}
        · Read only
      </p>
      <p v-if="tool.input" class="text-xs">Input: {{ tool.input }}</p>
      <div v-if="tool.requirements?.length" class="mt-1 space-y-0.5">
        <p
          v-for="setting in tool.requirements"
          :key="setting.name"
          class="break-words text-xs"
        >
          {{ setting.name }}: {{ setting.present ? 'Present' : 'Missing' }}
        </p>
      </div>
      <p v-else class="text-xs text-base-content/60">
        No separate configuration inventory provided.
      </p>
      <p class="mt-1 text-xs">Last check: {{ timeLabel(tool.checkedAt) }}</p>
      <p class="text-xs">
        Last successful read: {{ timeLabel(tool.lastSuccessfulAt) }}
      </p>
      <p class="text-xs text-base-content/70">
        {{
          toolConnectionLabel(tool, now) === 'Stale — check again'
            ? 'The last observation is stale. Check again for current status.'
            : tool.explanation
        }}
      </p>
      <div class="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="btn btn-outline btn-sm min-h-11"
          :disabled="loading || checks.includes(tool.name)"
          :aria-label="'Check ' + tool.name.replaceAll('_', ' ')"
          @click="check(tool.name)"
        >
          {{ checks.includes(tool.name) ? 'Checking…' : 'Check' }}
        </button>
        <span
          v-if="tool.checking && !checks.includes(tool.name)"
          class="text-xs"
        >
          Check running on server
        </span>
        <p v-if="failures[tool.name]" role="alert" class="text-xs text-error">
          {{ failures[tool.name] }}
        </p>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { useUserStore } from '@/stores/userStore'
import { performFetch } from '@/stores/utils'
import {
  toolConnectionLabel,
  type ToolConnection,
} from '@/utils/serendipityToolHealth'

const user = useUserStore()
const scope = computed(() =>
  user.isLoggedIn && (user.isAdmin || user.isFamily) && user.user?.id
    ? `${user.user.id}:${user.isAdmin ? 'admin' : 'family'}`
    : null,
)
const tools = ref<ToolConnection[]>([])
const loading = ref(false)
const error = ref('')
const failures = ref<Record<string, string>>({})
const checks = ref<string[]>([])
const now = ref(Date.now())
let generation = 0
let mounted = false
let timer: ReturnType<typeof setInterval> | undefined

function reset() {
  generation++
  tools.value = []
  checks.value = []
  failures.value = {}
  loading.value = false
  error.value = ''
}

function session() {
  const turn = generation
  const account = user.user?.id
  const identity = scope.value
  return {
    account,
    current: () =>
      mounted && generation === turn && scope.value === identity && !!identity,
  }
}

async function load() {
  if (loading.value || checks.value.length || !scope.value) return
  const { current, account } = session()
  if (!account) return
  loading.value = true
  error.value = ''
  try {
    const response = await performFetch<{
      userId: number
      tools: ToolConnection[]
    }>('/api/serendipity/tools', { cache: 'no-store', redirect: 'error' }, 1)
    if (!current()) return
    const data = response.data
    if (!response.success || !data || data.userId !== account) {
      tools.value = []
      error.value = 'Connection status is unavailable. Refresh to try again.'
      return
    }
    tools.value = data.tools
    failures.value = {}
    now.value = Date.now()
  } catch {
    if (current()) {
      tools.value = []
      error.value = 'Connection status is unavailable. Refresh to try again.'
    }
  } finally {
    if (current()) loading.value = false
  }
}

async function check(name: string) {
  if (
    loading.value ||
    !scope.value ||
    checks.value.includes(name) ||
    !tools.value.some((tool) => tool.name === name)
  )
    return
  const { current, account } = session()
  if (!account) return
  checks.value = [...checks.value, name]
  delete failures.value[name]
  try {
    const response = await performFetch<{
      userId: number
      tool: ToolConnection
    }>(
      '/api/serendipity/tools/' + encodeURIComponent(name) + '/check',
      { method: 'POST', cache: 'no-store', redirect: 'error' },
      1,
    )
    if (!current()) return
    if (response.status === 401 || response.status === 403) {
      reset()
      error.value = 'Access changed. Refresh to check your connections.'
      return
    }
    const data = response.data
    if (
      !response.success ||
      !data ||
      data.userId !== account ||
      data.tool.name !== name
    ) {
      failures.value[name] = 'Check failed. Try again.'
      return
    }
    const result = data.tool
    tools.value = tools.value.map((tool) =>
      tool.name === name ? result : tool,
    )
    now.value = Date.now()
  } catch {
    if (current()) failures.value[name] = 'Check failed. Try again.'
  } finally {
    if (current()) checks.value = checks.value.filter((entry) => entry !== name)
  }
}

function timeLabel(value: string | null) {
  if (!value) return 'Not observed'
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? date.toLocaleString() : 'Unknown'
}

function badgeClass(tool: ToolConnection) {
  const label = toolConnectionLabel(tool, now.value)
  if (label === 'Last read succeeded') return 'badge-success'
  if (label === 'Never checked') return 'badge-ghost'
  if (label === 'Unavailable' || label === 'Authorization refused')
    return 'badge-error'
  return 'badge-warning'
}

watch(
  scope,
  () => {
    reset()
    if (mounted) void load()
  },
  { flush: 'sync' },
)
onMounted(() => {
  mounted = true
  void load()
  timer = setInterval(() => (now.value = Date.now()), 30_000)
})
onBeforeUnmount(() => {
  mounted = false
  reset()
  if (timer) clearInterval(timer)
})
</script>
