<template>
  <section
    class="rounded-2xl border border-base-300 bg-base-200 p-3"
    aria-labelledby="serendipity-folders-title"
    data-testid="serendipity-folders"
  >
    <div class="flex items-center gap-2">
      <Icon
        name="kind-icon:folder"
        class="size-7 shrink-0"
        aria-hidden="true"
      />
      <div class="min-w-0 flex-1">
        <h3 id="serendipity-folders-title" class="font-bold">
          Folders on Ferngrotto
        </h3>
        <p class="text-sm" role="status">{{ headline }}</p>
      </div>
    </div>
    <p v-if="store.error" role="alert" class="mt-2 text-sm text-error">
      {{ store.error }}
      <button type="button" class="btn btn-link btn-sm" @click="store.show()">
        Look again
      </button>
    </p>

    <template v-for="host in store.hosts" :key="host.key">
      <p v-if="!host.online" class="mt-2 text-sm text-warning">
        {{ host.name }} last checked in {{ agoLabel(host.lastSeenAt, now) }}.
        What you change here takes hold when it is back.
      </p>
      <ul class="mt-2 grid gap-2" :aria-label="'Folders on ' + host.name">
        <li
          v-for="folder in host.folders"
          :key="folder.id"
          class="rounded-xl border border-base-300 bg-base-100 p-2 pl-3"
          :data-state="folder.state"
        >
          <div class="flex items-center gap-3">
            <div class="min-w-0 flex-1">
              <p class="break-words font-semibold">{{ folder.name }}</p>
              <p class="text-xs" :class="TONES[folder.state]">
                {{ FOLDER_STATE_LABELS[folder.state] }}{{ kept(folder) }}
              </p>
            </div>
            <button
              v-if="folder.enabled"
              type="button"
              class="btn btn-outline btn-sm min-h-11"
              :disabled="!!store.saving"
              :aria-label="'Take back ' + folder.name"
              @click="takeBack(host, folder)"
            >
              Take back
            </button>
            <button
              v-else-if="asking !== folder.id"
              type="button"
              class="btn btn-primary btn-sm min-h-11"
              :disabled="!!store.saving"
              :aria-label="'Let her read ' + folder.name"
              @click="asking = folder.id"
            >
              Let her read it
            </button>
          </div>
          <div
            v-if="asking === folder.id && !folder.enabled"
            class="mt-2 rounded-xl bg-base-200 p-3 text-sm"
          >
            <p>
              Serendipity and your other companions could read every ordinary
              file in {{ folder.name }} and in the folders inside it. They can’t
              change anything there.
            </p>
            <div class="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                class="btn btn-primary btn-sm min-h-11"
                :disabled="!!store.saving"
                @click="allow(host, folder)"
              >
                {{ store.saving === folder.id ? 'Saving…' : 'Yes, open it' }}
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-sm min-h-11"
                @click="asking = ''"
              >
                Not now
              </button>
            </div>
          </div>
          <details v-if="folder.enabled" class="text-sm">
            <summary class="flex min-h-11 cursor-pointer items-center">
              Who can read it
            </summary>
            <div class="flex flex-wrap gap-x-4">
              <label
                v-for="persona in FOLDER_PERSONAS"
                :key="persona.key"
                class="flex min-h-11 cursor-pointer items-center gap-2"
              >
                <input
                  type="checkbox"
                  class="checkbox checkbox-sm"
                  :checked="!folder.except.includes(persona.key)"
                  :disabled="!!store.saving"
                  @change="toggle(host, folder, persona.key)"
                />
                {{ persona.name }}
              </label>
            </div>
          </details>
        </li>
      </ul>
    </template>

    <details
      v-if="store.loaded"
      class="mt-2 text-sm"
      :open="!store.folders.length"
    >
      <summary class="flex min-h-11 cursor-pointer items-center font-semibold">
        {{ store.folders.length ? 'Offer another folder' : 'Set it up' }}
      </summary>
      <p>
        On Ferngrotto, open PowerShell the usual way and paste this line. A
        window lets you pick folders. Each one shows up here, closed, for you to
        open.
      </p>
      <pre
        class="kr-scroll mt-2 overflow-x-auto rounded-xl bg-base-300 p-3 text-xs"
      ><code>{{ command }}</code></pre>
      <button
        type="button"
        class="btn btn-outline btn-sm mt-2 min-h-11"
        @click="copy"
      >
        {{ copied || 'Copy the line' }}
      </button>
    </details>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useSerendipityFoldersStore } from '@/stores/serendipityFoldersStore'
import { agoLabel } from '@/utils/serendipityConnections'
import {
  FOLDER_PERSONAS,
  FOLDER_PICK_COMMAND,
  FOLDER_SETUP_COMMAND,
  FOLDER_STATE_LABELS,
  joined,
  type FolderHostView,
  type FolderState,
  type FolderView,
} from '@/utils/serendipityFolders'

const TONES: Record<FolderState, string> = {
  closed: 'text-base-content/70',
  confirming: 'text-info',
  open: 'text-success',
  offline: 'text-warning',
  gone: 'text-error',
}

const store = useSerendipityFoldersStore()
const asking = ref('')
const copied = ref('')
const now = ref(Date.now())

const headline = computed(() => {
  if (!store.loaded) return store.loading ? 'Loading…' : ''
  if (!store.folders.length)
    return 'No folder is offered yet, so nothing on the computer is open to her.'
  return store.open.length
    ? `She can read ${joined(store.open.map(({ name }) => name))}, and nothing else on the computer.`
    : 'Every folder is closed to her.'
})
const command = computed(() =>
  store.folders.length ? FOLDER_PICK_COMMAND : FOLDER_SETUP_COMMAND,
)

function kept(folder: FolderView) {
  const names = FOLDER_PERSONAS.filter(({ key }) =>
    folder.except.includes(key),
  ).map(({ name }) => name)
  return folder.enabled && names.length ? `, but not ${joined(names)}` : ''
}

async function allow(host: FolderHostView, folder: FolderView) {
  if (await store.choose(host, folder, { enabled: true, except: [] }))
    asking.value = ''
}

function takeBack(host: FolderHostView, folder: FolderView) {
  return store.choose(host, folder, { enabled: false, except: folder.except })
}

function toggle(host: FolderHostView, folder: FolderView, persona: string) {
  const except = folder.except.includes(persona)
    ? folder.except.filter((key) => key !== persona)
    : [...folder.except, persona]
  return store.choose(host, folder, { enabled: true, except })
}

async function copy() {
  copied.value = (await store.copy(command.value))
    ? 'Copied'
    : 'Press and hold the line to copy it'
  setTimeout(() => (copied.value = ''), 3000)
}

onMounted(() => {
  now.value = Date.now()
  void store.show()
})
onBeforeUnmount(() => store.stop())
</script>
