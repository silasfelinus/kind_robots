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
        <h3 id="serendipity-folders-title" class="font-bold">Your files</h3>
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

      <h4 class="mt-3 font-semibold">She can read</h4>
      <ul class="mt-1 grid gap-2" aria-label="Drives she can read">
        <li
          v-for="place in host.places"
          :key="place.id"
          class="rounded-xl border border-base-300 bg-base-100 p-2 pl-3"
          :data-state="place.state"
        >
          <div class="flex items-center gap-3">
            <div class="min-w-0 flex-1">
              <p class="break-words font-semibold">
                {{ place.inside ? place.label : place.name }}
              </p>
              <p class="text-xs" :class="TONES[place.state]">
                {{ about(place) }}
              </p>
            </div>
            <button
              v-if="place.inside"
              type="button"
              class="btn btn-outline btn-sm min-h-11"
              :disabled="!!store.saving"
              :aria-label="'Close ' + place.label"
              @click="store.choose(host, { do: 'end', id: place.id })"
            >
              Close
            </button>
            <button
              v-else
              type="button"
              class="btn btn-sm min-h-11"
              :class="place.enabled ? 'btn-outline' : 'btn-primary'"
              :disabled="!!store.saving"
              :aria-label="
                (place.enabled ? 'Stop her reading ' : 'Let her read ') +
                place.name
              "
              @click="read(host, place, !place.enabled)"
            >
              {{ place.enabled ? 'Stop' : 'Let her read' }}
            </button>
          </div>
          <button
            v-if="!place.enabled && host.opens"
            type="button"
            class="btn btn-ghost btn-sm min-h-11"
            :disabled="!!store.saving || !host.online"
            @click="startOpening(host, place)"
          >
            Open one folder in it
          </button>
          <details v-if="place.enabled && !place.inside" class="text-sm">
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
                  :checked="!place.except.includes(persona.key)"
                  :disabled="!!store.saving"
                  @change="toggle(host, place, persona.key)"
                />
                {{ persona.name }}
              </label>
            </div>
          </details>
        </li>
      </ul>

      <h4 class="mt-4 font-semibold">Full access</h4>
      <p class="text-sm">
        In these folders she can change files and run programs when you ask,
        without checking with you first. On Alexandria she can change files but
        not run anything.
      </p>
      <ul
        v-if="host.full.length"
        class="mt-2 grid gap-2"
        aria-label="Folders with full access"
      >
        <li
          v-for="folder in host.full"
          :key="folder.id"
          class="flex items-center gap-3 rounded-xl border border-base-300 bg-base-100 p-2 pl-3"
          :data-state="folder.state"
        >
          <div class="min-w-0 flex-1">
            <p class="break-all font-semibold">{{ folder.label }}</p>
            <p class="text-xs" :class="TONES[folder.state]">
              {{ folder.why || FULL_LABELS[folder.state] }}
            </p>
          </div>
          <button
            type="button"
            class="btn btn-outline btn-sm min-h-11"
            :disabled="!!store.saving"
            :aria-label="'Take back full access to ' + folder.label"
            @click="store.choose(host, { do: 'end', id: folder.id })"
          >
            Take back
          </button>
        </li>
      </ul>

      <button
        v-if="!picking"
        type="button"
        class="btn btn-primary btn-sm mt-2 min-h-11"
        :disabled="!!store.saving || !host.online"
        @click="startPicking(host)"
      >
        Give a folder full access
      </button>
      <div
        v-else
        ref="picker"
        class="mt-2 rounded-xl border border-base-300 bg-base-100 p-3"
        data-testid="serendipity-folder-picker"
      >
        <p v-if="opening" class="text-sm">
          Pick the folder she may read. The rest stays closed.
        </p>
        <template v-if="!spot">
          <p class="text-sm">Where is the folder?</p>
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="place in givable(host)"
              :key="place.id"
              type="button"
              class="btn btn-outline btn-sm min-h-11"
              @click="go(host, { place: place.id, path: '' })"
            >
              {{ place.name }}
            </button>
          </div>
        </template>
        <template v-else>
          <p class="break-all font-semibold" aria-live="polite">
            {{ spotLabel(host.places, spot) }}
          </p>
          <template v-if="!sure">
            <p v-if="looking" class="mt-2 text-sm">Looking…</p>
            <p v-else-if="failed" role="alert" class="mt-2 text-sm text-error">
              {{ host.name }} didn’t show that folder. Try again.
              <button
                type="button"
                class="btn btn-link btn-sm"
                @click="go(host, spot)"
              >
                Look again
              </button>
            </p>
            <template v-else>
              <ul
                v-if="inside.length"
                class="kr-scroll mt-2 grid max-h-72 overflow-y-auto"
                aria-label="Folders inside"
              >
                <li v-for="name in inside" :key="name">
                  <button
                    type="button"
                    class="btn btn-ghost btn-sm min-h-11 w-full justify-start text-left font-normal"
                    @click="go(host, child(spot, name))"
                  >
                    <Icon
                      name="kind-icon:folder"
                      class="size-5 shrink-0"
                      aria-hidden="true"
                    />
                    <span class="min-w-0 break-all">{{ name }}</span>
                  </button>
                </li>
              </ul>
              <p v-else class="mt-2 text-sm">No folders inside.</p>
              <p v-if="why && !opening" class="mt-2 text-sm">{{ why }}</p>
            </template>
            <div class="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                class="btn btn-primary btn-sm min-h-11"
                :disabled="
                  !!store.saving ||
                  looking ||
                  failed ||
                  (opening ? !spot.path : !!why)
                "
                @click="opening ? openIt(host) : (sure = true)"
              >
                {{
                  !opening
                    ? 'Use this folder'
                    : store.saving === 'open'
                      ? 'Saving…'
                      : 'Let her read this folder'
                }}
              </button>
              <button
                type="button"
                class="btn btn-outline btn-sm min-h-11"
                @click="up(host)"
              >
                Back
              </button>
            </div>
          </template>
          <div v-else class="mt-2 text-sm">
            <p>
              {{
                canRun(host, spot)
                  ? 'She could change, move and delete anything in here, and run any program in here. A program she runs can reach the rest of the computer, as it would if you ran it.'
                  : 'She could change, move and delete anything in here.'
              }}
              What she changes or deletes is kept for 30 days, so you can ask
              her to undo it.
            </p>
            <div class="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                class="btn btn-primary btn-sm min-h-11"
                :disabled="!!store.saving"
                @click="give(host)"
              >
                {{
                  store.saving === 'give' ? 'Saving…' : 'Yes, give full access'
                }}
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-sm min-h-11"
                @click="sure = false"
              >
                Back
              </button>
            </div>
          </div>
        </template>
        <button
          v-if="!sure"
          type="button"
          class="btn btn-ghost btn-sm mt-2 min-h-11"
          @click="picking = false"
        >
          Cancel
        </button>
      </div>
      <p class="mt-3 text-xs">
        Files that look like they hold keys or passwords are found by name but
        never opened.
      </p>
      <p
        v-if="host.leftOut.length"
        class="mt-1 text-xs"
        data-testid="serendipity-folders-left-out"
      >
        Always left out, on every drive: {{ joined(host.leftOut) }}. She can’t
        find, read or change them. It goes by the names of files and folders.
      </p>
    </template>

    <p v-if="store.elsewhere" class="mt-2 text-sm">
      Your computer checks in with the account {{ store.elsewhere }}, so its
      files are managed there.
    </p>
    <details
      v-else-if="store.loaded"
      class="mt-2 text-sm"
      :open="!store.hosts.length"
    >
      <summary class="flex min-h-11 cursor-pointer items-center font-semibold">
        {{ store.hosts.length ? 'Set it up again' : 'Set it up' }}
      </summary>
      <p>
        On Ferngrotto, open PowerShell the usual way and paste this line. After
        that she can read every drive there and Alexandria’s pc and personal
        shares. Alexandria’s appdata stays closed until you open it, or single
        folders in it.
      </p>
      <pre
        class="kr-scroll mt-2 overflow-x-auto rounded-xl bg-base-300 p-3 text-xs"
      ><code>{{ FOLDER_SETUP_COMMAND }}</code></pre>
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
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useSerendipityFoldersStore } from '@/stores/serendipityFoldersStore'
import { agoLabel } from '@/utils/serendipityConnections'
import {
  FOLDER_PERSONAS,
  FOLDER_SETUP_COMMAND,
  joined,
  spotLabel,
  type FolderHostView,
  type FolderSpot,
  type FolderState,
  type PlaceView,
} from '@/utils/serendipityFolders'

const TONES: Record<FolderState, string> = {
  closed: 'text-base-content/70',
  confirming: 'text-info',
  open: 'text-success',
  offline: 'text-warning',
  gone: 'text-error',
}
const FULL_LABELS: Record<FolderState, string> = {
  closed: 'Not in use while she can’t read that drive',
  confirming: 'Waiting for Ferngrotto',
  open: 'She has full access',
  offline: 'Ferngrotto is off',
  gone: 'Folder not found',
}

const store = useSerendipityFoldersStore()
const copied = ref('')
const now = ref(Date.now())
const picking = ref(false)
const spot = ref<FolderSpot | null>(null)
const inside = ref<string[]>([])
const why = ref('')
const looking = ref(false)
const failed = ref(false)
const sure = ref(false)
/** Picking a folder to read, not one for full access. */
const opening = ref(false)
const picker = ref<HTMLElement[] | null>(null)
let turn = 0

const headline = computed(() => {
  if (!store.loaded) return store.loading ? 'Loading…' : ''
  if (!store.hosts.length) return 'She can’t reach your files yet.'
  const open = store.places.filter(({ enabled }) => enabled)
  if (!open.length) return 'Every drive is closed to her.'
  const full = store.full.length
  return `She can read ${open.length === store.places.length ? 'every drive' : joined(open.map(({ name }) => name))}, and has full access to ${full ? `${full} folder${full === 1 ? '' : 's'}` : 'none of the folders yet'}.`
})

function about(place: PlaceView) {
  const names = FOLDER_PERSONAS.filter(({ key }) =>
    place.except.includes(key),
  ).map(({ name }) => name)
  const kept = names.length ? `, but not ${joined(names)}` : ''
  switch (place.state) {
    case 'closed':
      return store.places.some(({ inside }) => inside?.place === place.id)
        ? 'Closed, apart from what you opened in it'
        : 'Closed to her'
    case 'confirming':
      return 'Waiting for Ferngrotto'
    case 'offline':
      return 'Ferngrotto is off'
    case 'gone':
      return place.why || 'Ferngrotto can’t reach it right now'
    default:
      return place.mapped
        ? `She can read it${kept}. ${place.files.toLocaleString('en-US')} files`
        : `She can read it${kept}. Still learning what’s in it`
  }
}

const read = (host: FolderHostView, place: PlaceView, enabled: boolean) =>
  store.choose(host, {
    do: 'read',
    place: place.id,
    enabled,
    except: place.except,
  })

const toggle = (host: FolderHostView, place: PlaceView, persona: string) =>
  store.choose(host, {
    do: 'read',
    place: place.id,
    enabled: true,
    except: place.except.includes(persona)
      ? place.except.filter((key) => key !== persona)
      : [...place.except, persona],
  })

const givable = (host: FolderHostView) =>
  host.places.filter(({ change, enabled }) => change && enabled)
const canRun = (host: FolderHostView, at: FolderSpot) =>
  host.places.find(({ id }) => id === at.place)?.change === 'full'
const child = (at: FolderSpot, name: string): FolderSpot => ({
  place: at.place,
  path: at.path ? `${at.path}/${name}` : name,
})

function startPicking(host: FolderHostView) {
  picking.value = true
  opening.value = false
  sure.value = false
  spot.value = null
  const places = givable(host)
  if (places.length === 1) void go(host, { place: places[0]!.id, path: '' })
}

async function startOpening(host: FolderHostView, place: PlaceView) {
  picking.value = true
  opening.value = true
  sure.value = false
  void go(host, { place: place.id, path: '' })
  await nextTick()
  picker.value?.[0]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}

async function openIt(host: FolderHostView) {
  if (!spot.value) return
  const saved = await store.choose(host, { do: 'open', spot: spot.value })
  if (saved) picking.value = false
}

async function go(host: FolderHostView, to: FolderSpot) {
  const mine = ++turn
  spot.value = to
  inside.value = []
  why.value = ''
  failed.value = false
  looking.value = true
  const found = await store.browse(host, to)
  if (mine !== turn) return
  looking.value = false
  failed.value = !found
  inside.value = found?.folders ?? []
  why.value = found?.why ?? ''
}

function up(host: FolderHostView) {
  const at = spot.value
  if (!at?.path && opening.value) picking.value = false
  else if (!at?.path) {
    turn++
    looking.value = false
    spot.value = null
  } else
    void go(host, {
      place: at.place,
      path: at.path.split('/').slice(0, -1).join('/'),
    })
}

async function give(host: FolderHostView) {
  if (!spot.value) return
  const saved = await store.choose(host, { do: 'give', spot: spot.value })
  if (saved) picking.value = false
  sure.value = false
}

async function copy() {
  copied.value = (await store.copy(FOLDER_SETUP_COMMAND))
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
