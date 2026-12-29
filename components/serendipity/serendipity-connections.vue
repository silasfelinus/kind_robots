<template>
  <section
    class="kr-scroll min-h-0 flex-1 overflow-y-auto p-2"
    aria-labelledby="serendipity-connections-title"
    data-testid="serendipity-connections"
  >
    <div class="flex flex-wrap items-center gap-2">
      <div class="min-w-0 flex-1 basis-56">
        <h2 id="serendipity-connections-title" class="text-lg font-bold">
          Connections
        </h2>
        <p class="text-sm" role="status">{{ headline }}</p>
      </div>
      <button
        type="button"
        class="btn btn-primary btn-sm min-h-11"
        :disabled="store.busy || !store.loaded"
        @click="store.checkAll()"
      >
        {{ store.checkingAny ? 'Checking…' : 'Check all' }}
      </button>
      <button
        type="button"
        class="btn btn-outline btn-sm min-h-11"
        :disabled="store.busy || !store.loaded"
        @click="copy"
      >
        {{ copied || 'Copy results' }}
      </button>
    </div>
    <p v-if="store.error" role="alert" class="mt-2 text-sm text-error">
      {{ store.error }}
      <button type="button" class="btn btn-link btn-sm" @click="store.open()">
        Try again
      </button>
    </p>
    <textarea
      v-if="manualCopy"
      class="textarea textarea-bordered mt-2 h-40 w-full text-xs"
      readonly
      aria-label="Results to copy"
      :value="manualCopy"
    />

    <serendipity-folders v-if="user.isAdmin" class="mt-3" />

    <ul class="connections-grid mt-3" aria-label="Services">
      <li
        v-for="connection in store.connections"
        :key="connection.label"
        class="flex flex-col gap-2 rounded-2xl border border-base-300 bg-base-100 p-3"
        :data-state="connection.state"
      >
        <div class="flex items-center gap-2">
          <Icon
            :name="connection.icon"
            class="size-7 shrink-0"
            aria-hidden="true"
          />
          <h3 class="min-w-0 flex-1 break-words font-semibold">
            {{ connection.label }}
          </h3>
          <span
            class="badge badge-sm shrink-0"
            :class="BADGES[connection.state]"
          >
            {{ CONNECTION_STATE_LABELS[connection.state] }}
          </span>
        </div>
        <p
          v-if="connection.explanation || connection.missing.length"
          class="text-sm"
        >
          {{
            connection.missing.length
              ? `Missing on the server: ${connection.missing.join(' and ')}.`
              : connection.explanation
          }}
        </p>
        <p v-else class="text-sm text-base-content/80 break-words">
          Ask “{{ connection.asks[0] }}”
        </p>
        <details v-if="connection.steps.length" class="text-sm">
          <summary class="min-h-11 cursor-pointer py-2 font-semibold">
            How to set it up
          </summary>
          <ol class="list-decimal space-y-1 pl-5">
            <li v-for="step in connection.steps" :key="step">{{ step }}</li>
          </ol>
          <ul class="mt-2 space-y-0.5 text-xs">
            <li
              v-for="setting in connection.settings"
              :key="setting.name"
              class="break-all"
            >
              {{ setting.name }}: {{ setting.present ? 'saved' : 'missing' }}
            </li>
          </ul>
        </details>
        <div class="mt-auto flex items-center justify-between gap-2">
          <p class="min-w-0 text-xs text-base-content/70">
            {{ seen(connection) }}
          </p>
          <button
            type="button"
            class="btn btn-ghost btn-sm min-h-11 shrink-0"
            :disabled="isChecking(connection)"
            :aria-label="'Check ' + connection.label"
            @click="store.check(connection)"
          >
            {{ isChecking(connection) ? 'Checking…' : 'Check' }}
          </button>
        </div>
        <p
          v-if="connection.tools.some((name) => store.failed.includes(name))"
          role="alert"
          class="text-xs text-error"
        >
          That check didn’t finish. Try it again.
        </p>
      </li>
    </ul>

    <section
      v-if="store.waiting.length"
      class="mt-4 rounded-2xl border border-base-300 bg-base-100 p-3"
      aria-labelledby="serendipity-waiting-title"
    >
      <h3 id="serendipity-waiting-title" class="font-bold">
        Ready to connect on Alexandria: {{ store.waiting.length }}
      </h3>
      <p class="mt-1 text-sm">
        In Unraid’s Terminal, paste this one line. It finds the apps and saves
        their keys on Alexandria, without showing them. Where only you can make
        a key, it asks you to paste one, and Enter skips.
      </p>
      <div class="mt-2 flex flex-wrap items-center gap-2">
        <code
          class="min-w-0 flex-1 basis-64 break-all rounded-lg bg-base-200 p-2 text-xs"
          >{{ SETUP_COMMAND }}</code
        >
        <button
          type="button"
          class="btn btn-outline btn-sm min-h-11"
          @click="copySetup"
        >
          {{ setupCopied || 'Copy line' }}
        </button>
      </div>
      <ul class="connections-grid mt-3" aria-label="Apps to connect">
        <li
          v-for="connection in store.waiting"
          :key="connection.label"
          class="flex gap-2 text-sm"
        >
          <Icon
            :name="connection.icon"
            class="size-6 shrink-0"
            aria-hidden="true"
          />
          <div class="min-w-0">
            <p class="font-semibold">{{ connection.label }}</p>
            <p class="break-words text-base-content/80">
              “{{ connection.asks[0] }}”
            </p>
            <p
              v-for="step in connection.steps"
              :key="step"
              class="text-xs text-base-content/70"
            >
              {{ step }}
            </p>
          </div>
        </li>
      </ul>
    </section>

    <template v-if="store.loaded">
      <h3 class="mt-4 font-bold">Not connected yet</h3>
      <dl class="connections-grid mt-2">
        <div
          v-for="entry in NOT_CONNECTED_YET"
          :key="entry.label"
          class="rounded-2xl border border-dashed border-base-300 p-3 text-sm"
        >
          <dt class="font-semibold">{{ entry.label }}</dt>
          <dd class="text-base-content/80">{{ entry.needs }}</dd>
        </div>
      </dl>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useSerendipityConnectionsStore } from '@/stores/serendipityConnectionsStore'
import { useUserStore } from '@/stores/userStore'
import {
  agoLabel,
  CONNECTION_STATE_LABELS,
  NOT_CONNECTED_YET,
  SETUP_COMMAND,
  type Connection,
  type ConnectionState,
} from '@/utils/serendipityConnections'

const BADGES: Record<ConnectionState, string> = {
  working: 'badge-success',
  partial: 'badge-warning',
  failing: 'badge-error',
  refused: 'badge-error',
  missing: 'badge-warning',
  unchecked: 'badge-ghost',
}

const store = useSerendipityConnectionsStore()
const user = useUserStore()
const now = ref(Date.now())
const copied = ref('')
const manualCopy = ref('')
const setupCopied = ref('')
let clock: ReturnType<typeof setInterval> | undefined
let copyGeneration = 0
watch(
  () => store.accountScope,
  () => {
    copyGeneration++
    copied.value = ''
    manualCopy.value = ''
  },
  { flush: 'sync' },
)

const headline = computed(() => {
  if (store.loading && !store.loaded) return 'Loading…'
  if (!store.loaded) return ''
  const total = store.connections.length
  return store.checkingAny
    ? `Checking each service now. ${store.working} of ${total} working so far.`
    : `${store.working} of ${total} working. Serendipity, Sabrina and your other companions share these.`
})

function isChecking(connection: Connection) {
  return (
    connection.checking ||
    connection.tools.some((name) => store.checking.includes(name))
  )
}

function seen(connection: Connection) {
  const checked = agoLabel(connection.checkedAt, now.value)
  if (!checked) return 'Not checked yet'
  const worked = agoLabel(connection.lastSuccessfulAt, now.value)
  if (connection.state === 'working') return `Answered ${checked}`
  return `Checked ${checked}. ${worked ? `Last worked ${worked}.` : 'Never seen working.'}`
}

async function copy() {
  const generation = ++copyGeneration
  manualCopy.value = ''
  const succeeded = await store.copyReport()
  if (copyGeneration !== generation) return
  if (succeeded) {
    copied.value = 'Copied'
    setTimeout(() => {
      if (copyGeneration === generation) copied.value = ''
    }, 2500)
  } else manualCopy.value = store.report()
}

async function copySetup() {
  setupCopied.value = (await store.copyText(SETUP_COMMAND))
    ? 'Copied'
    : 'Select it to copy'
  setTimeout(() => (setupCopied.value = ''), 2500)
}

onMounted(() => {
  void store.open()
  clock = setInterval(() => (now.value = Date.now()), 30_000)
})
onBeforeUnmount(() => {
  copyGeneration++
  if (clock) clearInterval(clock)
})
</script>

<style scoped>
.connections-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
  gap: 0.75rem;
}
</style>
