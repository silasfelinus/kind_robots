<template>
  <section
    v-if="allowed"
    class="kr-surface min-h-0 gap-3 overflow-hidden rounded-2xl border border-base-300 bg-(--kr-surface-raised) p-3 md:p-4"
    data-animation-surface
  >
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <span
          class="kr-icon-primary-12 grid place-items-center rounded-2xl bg-primary/15"
        >
          <Icon name="kind-icon:butterfly" class="kr-icon-7" />
        </span>
        <div>
          <p class="text-2xl font-black tracking-tight">Serendipity</p>
          <p class="kr-text-dim-sm">
            Signed in as {{ user.username }}. Direct your AI agents.
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <span
          class="kr-text-eyebrow-bold inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs tracking-wide"
          :class="
            voice.connected
              ? 'bg-success/20 text-success'
              : 'bg-error/15 text-error'
          "
        >
          <span
            class="h-2 w-2 rounded-full"
            :class="voice.connected ? 'bg-success' : 'bg-error'"
          />
          {{ voice.connected ? 'Relay connected' : 'Relay offline' }}
        </span>
        <button
          class="kr-btn-plain"
          :class="voice.polling ? 'btn-warning' : 'btn-primary'"
          type="button"
          @click="toggleConnection"
        >
          {{ voice.polling ? 'Disconnect' : 'Connect' }}
        </button>
      </div>
    </header>

    <div class="flex flex-wrap items-end gap-3 kr-panel-tint-compact">
      <label class="flex-1">
        <span class="kr-text-eyebrow-bold kr-text-dim-xs-60 mb-1 block">
          Local client credential
        </span>
        <input
          v-model="credential"
          class="kr-input-sm w-full"
          type="password"
          autocomplete="off"
          placeholder="Separate local credential"
          :disabled="voice.polling"
        />
      </label>
      <p class="kr-text-dim-xs">
        Optional local Windows runtime. Your account identifies your requests.
      </p>
      <button
        v-if="user.isAdmin"
        class="btn btn-ghost btn-xs"
        type="button"
        :disabled="repairingPlacement"
        @click="repairPlacement"
      >
        {{ repairingPlacement ? 'Checking…' : 'Repair Project link' }}
      </button>
      <p v-if="placementMessage" class="kr-text-dim-xs" role="status">
        {{ placementMessage }}
      </p>
    </div>

    <div class="kr-panel-tint-compact">
      <p class="kr-text-eyebrow-bold kr-text-dim-xs-60 mb-2">
        Type a command or use the Windows microphone
      </p>
      <details class="mb-2">
        <summary class="cursor-pointer text-xs">Example commands</summary>
        <div class="mt-2 flex max-h-24 flex-wrap gap-2 overflow-y-auto">
          <button
            v-for="phrase in quickPhrases"
            :key="phrase"
            class="kr-btn-outline-xs"
            type="button"
            :disabled="!voice.connected || voice.sending"
            @click="send(phrase)"
          >
            {{ phrase }}
          </button>
        </div>
      </details>
      <form class="flex gap-2" @submit.prevent="send(utterance)">
        <input
          v-model="utterance"
          class="kr-input-sm min-w-0 flex-1"
          placeholder="Serendipity: show agent queue"
        />
        <button
          class="kr-btn-primary-plain"
          type="submit"
          :disabled="voice.sending"
        >
          Send
        </button>
      </form>
    </div>

    <div class="flex min-h-0 flex-1 flex-col gap-2">
      <div
        class="flex shrink-0 flex-wrap gap-2"
        role="group"
        aria-label="Voice console panel"
      >
        <button
          v-for="panel in panels"
          :key="panel.key"
          type="button"
          class="btn btn-xs"
          :class="activePanel === panel.key ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="activePanel === panel.key"
          @click="selectPanel(panel.key)"
        >
          {{ panel.label }}
          <span v-if="panel.key === 'art'"
            >({{ voice.artRequests.length }})</span
          >
        </button>
      </div>
      <p v-if="voice.lastError" class="kr-text-error-xs" role="alert">
        {{ voice.lastError }}
      </p>
      <div
        v-if="activePanel === 'queue'"
        class="kr-scroll kr-panel-tint-compact min-h-0 flex-1 overflow-y-auto"
      >
        <div class="flex items-center justify-between gap-2">
          <p class="font-semibold">AI agent work orders</p>
          <button
            class="btn btn-xs"
            type="button"
            :disabled="agents.loading"
            @click="agents.refresh()"
          >
            Refresh
          </button>
        </div>
        <p v-if="agents.loading" class="kr-text-dim-xs">
          Loading agent work...
        </p>
        <p v-else-if="agents.error" class="kr-text-error-xs" role="alert">
          {{ agents.error }}
        </p>
        <template v-else-if="agents.queue">
          <p class="kr-text-dim-xs">
            {{ agents.queue.count }} open work orders. Conductor agents handle
            these, not you.
          </p>
          <ul class="space-y-2">
            <li
              v-for="todo in agents.queue.todos"
              :key="todo.id"
              class="rounded-xl border border-base-300 p-2"
            >
              <p class="font-semibold">{{ todo.title }}</p>
              <p class="kr-text-dim-xs">
                #{{ todo.id }} · {{ todo.priority
                }}<span v-if="todo.projectId">
                  · Project #{{ todo.projectId }}</span
                >
              </p>
            </li>
          </ul>
        </template>
        <p v-else class="kr-text-dim-xs">
          Refresh to load the queue for your signed-in account.
        </p>
        <div class="mt-3 border-t border-base-300 pt-3">
          <p class="font-semibold">Prepare an agent instruction</p>
          <textarea
            v-model="workDraft"
            class="textarea textarea-bordered mt-2 w-full"
            maxlength="1986"
            placeholder="Describe what the AI should do, including the project and expected result."
          />
          <p class="kr-text-dim-xs">
            Draft only. Durable submission and Family agent pickup are not
            connected yet. Nothing is queued from this editor.
          </p>
        </div>
      </div>
      <div
        v-else-if="activePanel === 'feed'"
        class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-base-300 bg-base-100"
      >
        <div
          class="kr-text-eyebrow-bold kr-text-dim-xs-60 border-b border-base-300 px-3 py-2"
        >
          Message feed
        </div>
        <div
          class="kr-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3"
        >
          <p v-if="voice.recentMessages.length === 0" class="kr-text-dim-sm-50">
            Waiting for messages. Connect the relay, then say “Serendipity: turn
            butterflies on.”
          </p>
          <div
            v-for="message in voice.recentMessages"
            :key="message.id"
            class="flex items-start gap-2"
          >
            <span
              class="kr-text-eyebrow mt-0.5 rounded-full px-2 py-0.5 text-[0.65rem]"
              :class="roleClass(message.role)"
            >
              {{ message.role }}
            </span>
            <span class="text-sm text-base-content/90">{{ message.text }}</span>
          </div>
        </div>
      </div>

      <aside
        v-else-if="activePanel === 'effects'"
        class="kr-scroll kr-panel-tint-compact flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto"
      >
        <div>
          <p class="kr-text-eyebrow-bold kr-text-dim-xs-60">
            Active animations
          </p>
          <p v-if="activeEffects.length === 0" class="kr-text-dim-sm-50 mt-1">
            None running.
          </p>
          <ul v-else class="mt-1 space-y-1">
            <li
              v-for="effect in activeEffects"
              :key="effect.id"
              class="flex items-center gap-2 text-sm font-semibold"
            >
              <Icon
                :name="effect.icon"
                class="kr-icon-4"
                :style="{ color: effect.color }"
              />
              {{ effect.label }}
            </li>
          </ul>
        </div>

        <div class="border-t border-base-300 pt-2">
          <p class="kr-text-eyebrow-bold kr-text-dim-xs-60">Theme</p>
          <p class="mt-1 text-sm font-semibold">{{ currentTheme }}</p>
        </div>

        <div v-if="voice.lastAppliedText" class="text-xs text-success">
          Last applied: {{ voice.lastAppliedText }}
        </div>

        <p class="mt-auto text-[0.7rem] leading-snug text-base-content/50">
          Effects render app-wide through fx-region, so butterflies appear over
          this page the moment the command lands.
        </p>
      </aside>
      <div
        v-else
        class="kr-scroll kr-panel-tint-compact min-h-0 flex-1 overflow-y-auto"
      >
        <p class="kr-text-eyebrow-bold kr-text-dim-xs-60 mb-2">
          Art drafts from voice ({{ voice.artRequests.length }})
        </p>
        <p v-if="!voice.artRequests.length" class="kr-text-dim-xs">
          No art drafts in this session.
        </p>
        <ul class="space-y-2">
          <li
            v-for="art in voice.artRequests"
            :key="art.id"
            class="rounded-lg border border-base-300 bg-base-100 p-2"
          >
            <p class="kr-text-semibold-sm">“{{ art.prompt }}”</p>
            <p class="kr-text-dim-xs-60 mt-0.5">
              style: {{ art.style || '—' }} · size: {{ art.size || '—' }} ·
              gallery: {{ art.gallery || '—' }}
            </p>
          </li>
        </ul>
        <p class="mt-2 text-[0.7rem] leading-snug text-base-content/50">
          Drafts only — review here, then generate through the normal Kind
          Robots art flow. Voice never generates or publishes images on its own.
        </p>
      </div>
    </div>
  </section>
  <section v-else class="kr-surface p-4">
    <p>Serendipity requires a signed-in Family or administrator account.</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import {
  useSerendipityVoiceStore,
  type VoiceBusRole,
} from '@/stores/serendipityVoiceStore'
import { useAnimationStore } from '@/stores/animationStore'
import { useThemeStore } from '@/stores/themeStore'
import { useProjectStore } from '@/stores/projectStore'
import { useUserStore } from '@/stores/userStore'
import { useSerendipityAgentStore } from '@/stores/serendipityAgentStore'

const voice = useSerendipityVoiceStore()
const animationStore = useAnimationStore()
const themeStore = useThemeStore()
const user = useUserStore()
const projects = useProjectStore()
const agents = useSerendipityAgentStore()
const allowed = computed(
  () => user.isLoggedIn && (user.isAdmin || user.isFamily),
)
const workDraft = ref('')
const repairingPlacement = ref(false)
const placementMessage = ref('')
const panels = [
  { key: 'queue', label: 'Agent queue' },
  { key: 'feed', label: 'Messages' },
  { key: 'effects', label: 'Effects' },
  { key: 'art', label: 'Art drafts' },
] as const
const activePanel = ref<(typeof panels)[number]['key']>('queue')

function selectPanel(key: (typeof panels)[number]['key']) {
  activePanel.value = key
  if (key === 'queue') void agents.refresh()
}

watch(
  () => [user.user?.id, allowed.value],
  () => {
    agents.clear()
    voice.stop()
    credential.value = ''
    workDraft.value = ''
    if (allowed.value) void agents.refresh()
  },
  { flush: 'post' },
)

async function repairPlacement() {
  if (!user.isAdmin || repairingPlacement.value) return
  repairingPlacement.value = true
  placementMessage.value = ''
  try {
    const result = await projects.restoreSerendipityPlacement()
    placementMessage.value =
      result === 'updated'
        ? 'Project link restored.'
        : 'Project link already correct.'
  } catch {
    placementMessage.value = 'Could not restore the Project link.'
  } finally {
    repairingPlacement.value = false
  }
}

const credential = ref('')
if (import.meta.client && allowed.value) void agents.refresh()
const utterance = ref('Serendipity: turn butterflies on')

const quickPhrases = [
  'Serendipity: turn butterflies on',
  'Serendipity: turn butterflies off',
  'Serendipity: surprise me',
  'Serendipity: set theme to synthwave',
  'Serendipity: use the retro theme',
  'Serendipity: generate art of a robot fox painting a portal',
  'Serendipity: turn off all animations',
]

const activeEffects = computed(() => animationStore.screenEffects)
const currentTheme = computed(() => themeStore.currentTheme)

function roleClass(role: VoiceBusRole): string {
  if (role === 'voice') return 'bg-primary/20 text-primary'
  if (role === 'view') return 'bg-info/20 text-info'
  return 'bg-base-300 text-base-content/70'
}

function toggleConnection(): void {
  if (!allowed.value) return
  if (voice.polling) voice.stop()
  else {
    voice.start(credential.value)
    credential.value = ''
  }
}

function send(text: string): void {
  if (!allowed.value) return
  const intent = text
    .trim()
    .replace(/^serendipity\s*[:,]?\s*/i, '')
    .toLowerCase()
  if (
    [
      'show agent queue',
      'agent queue',
      'what work is queued',
      'what are my open tasks',
    ].includes(intent.replace(/[?.!]$/, ''))
  ) {
    selectPanel('queue')
    return
  }
  void voice.sendVoiceText(text)
}

onBeforeUnmount(() => {
  credential.value = ''
  agents.clear()
  workDraft.value = ''
  voice.stop()
})
</script>
