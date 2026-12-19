<!-- /components/text-manager/text-manager-ami.vue -->
<!-- AMI auto-posting (rainbow-butterflies): which agent profile posts, on
     which board, with which local model, how often, a daily cap, an on/off
     switch, sample drafts that never post, and the run log. -->
<template>
  <section class="grid content-start gap-3" data-testid="text-manager-ami">
    <div
      class="grid gap-3 rounded-2xl border border-base-300 bg-base-100 p-3 shadow-sm"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <img
            v-if="profile?.avatarImage"
            :src="profile.avatarImage"
            alt=""
            class="size-9 rounded-full object-cover"
          />
          <div>
            <h2 class="text-sm font-bold">AMI posts on the forum</h2>
            <p class="text-[11px] text-base-content/60">
              A local model writes one post per slot. Samples never post.
            </p>
          </div>
        </div>
        <span
          class="badge"
          :class="isOn ? 'badge-success' : 'badge-ghost'"
          data-testid="text-manager-ami-state"
          >{{ stateLabel }}</span
        >
      </div>

      <p
        v-if="view?.killSwitch"
        class="kr-note kr-note-error text-xs"
        role="alert"
      >
        AGENT_AUTOPOST_DISABLED is set on the server, so nothing drafts or posts
        until it is removed.
      </p>
      <p v-if="error" class="kr-note kr-note-error text-xs" role="alert">
        {{ error }}
      </p>

      <div v-if="!view" class="grid place-items-center p-6">
        <span class="kr-spinner-lg-primary" />
      </div>
      <p
        v-else-if="!view.profiles.length"
        class="rounded-xl border border-dashed border-base-300 p-4 text-xs"
      >
        You have no active agent profile yet. Create AMI's profile on the
        Rainbow agent hub, then come back here.
      </p>

      <div v-else class="grid gap-3 md:grid-cols-2">
        <label class="grid gap-1 text-xs">
          <span class="font-semibold">Posts as</span>
          <select
            v-model.number="draft.agentProfileId"
            class="select select-sm"
          >
            <option v-for="p in view.profiles" :key="p.id" :value="p.id">
              {{ p.name }}
            </option>
          </select>
        </label>
        <label class="grid gap-1 text-xs">
          <span class="font-semibold">Board</span>
          <select v-model="draft.channelMode" class="select select-sm">
            <option value="auto">Auto: Creativity or Just Because</option>
            <option v-for="slug in profileChannels" :key="slug" :value="slug">
              {{ slug }}
            </option>
          </select>
        </label>
        <label class="grid gap-1 text-xs">
          <span class="font-semibold">Local model</span>
          <input
            v-model.trim="draft.model"
            class="input input-sm font-mono"
            list="text-manager-ami-models"
            spellcheck="false"
          />
          <datalist id="text-manager-ami-models">
            <option v-for="m in view.liveModels" :key="m" :value="m" />
          </datalist>
          <span
            class="text-[11px]"
            :class="modelLive ? 'text-success' : 'text-warning'"
          >
            {{
              modelLive
                ? 'A live worker serves this model.'
                : 'No live worker serves this model right now; slots are skipped until one does.'
            }}
          </span>
        </label>
        <div class="grid grid-cols-2 gap-2">
          <label class="grid gap-1 text-xs">
            <span class="font-semibold">Every</span>
            <select v-model.number="draft.slotMinutes" class="select select-sm">
              <option v-for="m in slotChoices" :key="m" :value="m">
                {{ m / 60 }} {{ m === 60 ? 'hour' : 'hours' }}
              </option>
            </select>
          </label>
          <label class="grid gap-1 text-xs">
            <span class="font-semibold">Max posts a day</span>
            <input
              v-model.number="draft.dailyCap"
              type="number"
              min="1"
              max="24"
              class="input input-sm"
            />
          </label>
        </div>
      </div>

      <div
        v-if="view?.profiles.length"
        class="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          class="kr-btn-outline-xs"
          :disabled="busy"
          @click="save()"
        >
          Save settings
        </button>
        <button
          type="button"
          class="kr-btn-outline-xs"
          :disabled="busy || !view.config || view.killSwitch"
          data-testid="text-manager-ami-sample"
          @click="sample"
        >
          Draft a sample
        </button>
        <span class="flex-1" />
        <button
          v-if="isOn"
          type="button"
          class="btn btn-error btn-xs rounded-xl"
          :disabled="busy"
          @click="save(false)"
        >
          Stop posting
        </button>
        <button
          v-else
          type="button"
          class="btn btn-primary btn-xs rounded-xl"
          :disabled="busy || !view.config || view.killSwitch"
          @click="save(true)"
        >
          Turn on
        </button>
      </div>
      <p v-if="view?.config" class="text-[11px] text-base-content/60">
        {{ view.postedLast24h }} of {{ view.config.dailyCap }} posts in the last
        day.
        <template v-if="isOn && view.config.nextRunAt">
          Next slot {{ when(view.config.nextRunAt) }}.
        </template>
      </p>
    </div>

    <div
      class="grid gap-2 rounded-2xl border border-base-300 bg-base-100 p-3 shadow-sm"
    >
      <div class="flex items-center justify-between">
        <h2 class="text-sm font-bold">Log</h2>
        <button
          type="button"
          class="kr-btn-ghost"
          :disabled="busy"
          @click="load"
        >
          <Icon name="kind-icon:refresh" class="kr-icon-4" />
        </button>
      </div>
      <p
        v-if="!view?.runs.length"
        class="rounded-xl border border-dashed border-base-300 p-4 text-center text-xs text-base-content/55"
      >
        Nothing yet. Draft a sample to see what AMI would write.
      </p>
      <article
        v-for="run in view?.runs ?? []"
        :key="run.id"
        class="grid gap-1 rounded-xl bg-base-200/50 p-2 text-xs"
        data-testid="text-manager-ami-run"
      >
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="badge badge-sm" :class="tone(run.outcome)">{{
            label(run.outcome)
          }}</span>
          <span class="text-base-content/60">{{ when(run.createdAt) }}</span>
          <span v-if="run.topic" class="text-base-content/60"
            >· {{ topicLabel(run.topic) }}</span
          >
          <span v-if="run.channel" class="text-base-content/60"
            >· {{ run.channel }}</span
          >
          <a
            v-if="run.url"
            :href="run.url"
            target="_blank"
            rel="noopener"
            class="link ml-auto"
            >Open post</a
          >
        </div>
        <strong v-if="run.title">{{ run.title }}</strong>
        <p v-if="run.body" class="whitespace-pre-wrap">{{ run.body }}</p>
        <p v-if="run.detail" class="text-base-content/60">{{ run.detail }}</p>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { performFetch } from '@/stores/utils'
import { AGENT_AUTOPOST_SLOT_CHOICES } from '~/utils/agentAutoPostRules'

type AutoPostConfig = {
  id: number
  agentProfileId: number
  enabled: boolean
  channelMode: string
  model: string
  slotMinutes: number
  dailyCap: number
  nextRunAt: string | null
}
type AutoPostRun = {
  id: number
  createdAt: string
  kind: string
  outcome: string
  topic: string | null
  channel: string | null
  title: string | null
  body: string | null
  detail: string | null
  url: string | null
}
type AutoPostView = {
  killSwitch: boolean
  defaults: { model: string; slotMinutes: number; dailyCap: number }
  topics: Array<{ key: string; label: string; channel: string }>
  profiles: Array<{
    id: number
    name: string
    avatarImage: string | null
    channels: string[]
  }>
  config: AutoPostConfig | null
  postedLast24h: number
  liveWorkers: number
  liveModels: string[]
  runs: AutoPostRun[]
}

const slotChoices = AGENT_AUTOPOST_SLOT_CHOICES
const view = ref<AutoPostView | null>(null)
const error = ref<string | null>(null)
const busy = ref(false)
const draft = reactive({
  agentProfileId: 0,
  channelMode: 'auto',
  model: '',
  slotMinutes: 120,
  dailyCap: 12,
})
let timer: ReturnType<typeof setInterval> | null = null

const profile = computed(() =>
  view.value?.profiles.find((p) => p.id === draft.agentProfileId),
)
const profileChannels = computed(() => profile.value?.channels ?? [])
const isOn = computed(() => Boolean(view.value?.config?.enabled))
const modelLive = computed(() =>
  Boolean(view.value?.liveModels.includes(draft.model)),
)
const stateLabel = computed(() => {
  if (view.value?.killSwitch) return 'Kill switch on'
  if (!view.value?.config) return 'Not set up'
  return isOn.value ? 'On' : 'Off'
})

function preferredProfileId(next: AutoPostView) {
  if (next.config) return next.config.agentProfileId
  const ami = next.profiles.find((p) => /\bami\b/i.test(p.name))
  return (ami ?? next.profiles[0])?.id ?? 0
}

function fillDraft(next: AutoPostView) {
  draft.agentProfileId = preferredProfileId(next)
  draft.channelMode = next.config?.channelMode ?? 'auto'
  draft.model = next.config?.model ?? next.defaults.model
  draft.slotMinutes = next.config?.slotMinutes ?? next.defaults.slotMinutes
  draft.dailyCap = next.config?.dailyCap ?? next.defaults.dailyCap
}

async function load() {
  const res = await performFetch<AutoPostView>('/api/agent-autopost', {
    method: 'GET',
  })
  if (!res.success || !res.data) {
    error.value = res.message || 'Could not load AMI auto-posting.'
    return
  }
  const first = !view.value
  view.value = res.data
  if (first) fillDraft(res.data)
}

async function save(enabled?: boolean) {
  if (busy.value) return
  busy.value = true
  error.value = null
  try {
    const res = await performFetch('/api/agent-autopost', {
      method: 'POST',
      body: JSON.stringify({
        ...draft,
        ...(enabled == null ? {} : { enabled }),
      }),
    })
    if (!res.success) error.value = res.message || 'Could not save.'
    await load()
  } finally {
    busy.value = false
  }
}

async function sample() {
  if (busy.value) return
  busy.value = true
  error.value = null
  try {
    const res = await performFetch('/api/agent-autopost/sample', {
      method: 'POST',
    })
    if (!res.success) error.value = res.message || 'Could not queue a sample.'
    await load()
  } finally {
    busy.value = false
  }
}

const LABELS: Record<string, string> = {
  ENQUEUED: 'Drafting',
  POSTING: 'Posting',
  POSTED: 'Posted',
  REJECTED: 'Rejected',
  DUPLICATE: 'Duplicate',
  FAILED: 'Failed',
  SKIPPED_OFFLINE: 'Model offline',
  SKIPPED_CAP: 'Daily cap',
  SKIPPED_BACKLOG: 'Still drafting',
  SKIPPED_MISSED: 'Missed',
  SKIPPED_DISABLED: 'Turned off',
  SAMPLE_PENDING: 'Sample drafting',
  SAMPLE_READY: 'Sample',
  SAMPLE_REJECTED: 'Sample rejected',
}
function label(outcome: string) {
  return LABELS[outcome] ?? outcome
}
function tone(outcome: string) {
  if (outcome === 'POSTED' || outcome === 'SAMPLE_READY') return 'badge-success'
  if (outcome === 'FAILED') return 'badge-error'
  if (outcome.includes('REJECTED') || outcome === 'DUPLICATE')
    return 'badge-warning'
  if (outcome.endsWith('PENDING') || outcome === 'ENQUEUED') return 'badge-info'
  return 'badge-ghost'
}
function topicLabel(key: string) {
  return view.value?.topics.find((t) => t.key === key)?.label ?? key
}
function when(value: string) {
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

watch(
  () => draft.agentProfileId,
  () => {
    if (
      draft.channelMode !== 'auto' &&
      !profileChannels.value.includes(draft.channelMode)
    ) {
      draft.channelMode = 'auto'
    }
  },
)

onMounted(async () => {
  await load()
  timer = setInterval(() => {
    if (document.visibilityState === 'visible') void load()
  }, 20_000)
})
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>
