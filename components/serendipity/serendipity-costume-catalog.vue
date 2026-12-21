<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-3 rounded-2xl border border-base-300 bg-base-100 p-3"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-xl font-bold">Costume catalogue</h2>
      <button
        class="btn btn-outline"
        :disabled="catalog.busy"
        @click="catalog.load()"
      >
        Refresh
      </button>
    </div>
    <div class="flex flex-wrap gap-2">
      <button
        class="btn flex-1"
        :class="source === 'ours' ? 'btn-primary' : 'btn-outline'"
        @click="source = 'ours'"
      >
        Our meshes
      </button>
      <button
        class="btn flex-1"
        :class="source === 'eidoverse' ? 'btn-primary' : 'btn-outline'"
        @click="source = 'eidoverse'"
      >
        Eidoverse
      </button>
      <button
        class="btn flex-1"
        :class="source === 'starter' ? 'btn-primary' : 'btn-outline'"
        @click="source = 'starter'"
      >
        CC0 starter pieces
      </button>
    </div>
    <div class="flex flex-wrap gap-2">
      <input
        v-model="search"
        class="input input-bordered min-w-32 flex-1"
        type="search"
        placeholder="Find a costume piece"
        aria-label="Search costume assets"
      />
      <label v-if="source === 'eidoverse'" class="label cursor-pointer gap-2">
        <input v-model="wearablesOnly" type="checkbox" class="checkbox" />
        Suggested wearables
      </label>
    </div>
    <p v-if="catalog.error" role="alert" class="text-error">
      {{ catalog.error }}
    </p>
    <p v-if="catalog.message" role="status" class="text-success">
      {{ catalog.message }}
    </p>
    <div
      v-if="catalog.previewTitle"
      class="relative h-48 shrink-0 rounded-xl border border-base-300 bg-base-200 sm:h-56"
    >
      <ClientOnly>
        <HolodeckMeshStage
          v-if="catalog.previewUrl"
          :src="catalog.previewUrl"
          :label="catalog.previewTitle"
        />
      </ClientOnly>
      <div
        class="absolute inset-x-0 top-0 flex items-center justify-between gap-2 rounded-t-xl bg-base-100/90 p-2"
      >
        <span class="truncate font-semibold">{{ catalog.previewTitle }}</span>
        <button class="btn btn-outline" @click="catalog.closePreview()">
          Close
        </button>
      </div>
      <p
        v-if="!catalog.previewUrl"
        class="absolute inset-x-0 bottom-0 p-2 text-center"
      >
        Loading verified GLB…
      </p>
    </div>
    <div class="kr-scroll min-h-0 flex-1 overflow-y-auto">
      <div v-if="source === 'ours'" class="grid gap-2">
        <p
          v-if="!ownRows.length && !catalog.busy"
          class="p-3 text-base-content/70"
        >
          No matching approved runtime meshes on this page.
        </p>
        <article
          v-for="row in ownRows"
          :key="row.id"
          class="grid gap-2 rounded-xl border border-base-300 p-3 sm:grid-cols-[1fr_auto] sm:items-center"
        >
          <div class="flex min-w-0 items-center gap-3">
            <SerendipityCostumeThumbnail
              :target="{ kind: 'ours', row }"
              :label="row.title"
            />
            <div class="min-w-0">
              <h3 class="break-words font-bold">{{ row.title }}</h3>
              <p class="text-sm text-base-content/70">
                #{{ row.id }} · {{ row.triangles.toLocaleString() }} triangles ·
                {{ row.isMature ? 'Mature' : 'General' }}
              </p>
              <p class="text-sm">
                {{
                  row.selection
                    ? 'Rotation candidate · fit review needed'
                    : 'Not selected'
                }}
              </p>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              v-if="row.previewable"
              class="btn btn-outline"
              @click="catalog.preview(row)"
            >
              Preview
            </button>
            <select
              v-model="slots['kr-' + row.id]"
              class="select select-bordered h-12"
              :aria-label="'Slot for ' + row.title"
            >
              <option value="">Choose slot</option>
              <option v-for="slot in COSTUME_SLOTS" :key="slot" :value="slot">
                {{ COSTUME_SLOT_LABELS[slot] }}
              </option>
            </select>
            <button
              class="btn btn-primary"
              :disabled="catalog.busy || !isCostumeSlot(slots['kr-' + row.id])"
              @click="assign(row)"
            >
              Mark for rotation
            </button>
            <button
              v-if="row.selection"
              class="btn btn-outline"
              :disabled="catalog.busy"
              @click="catalog.select(row, null)"
            >
              Remove
            </button>
          </div>
        </article>
        <button
          v-if="catalog.cursor !== null"
          class="btn btn-outline"
          :disabled="catalog.busy"
          @click="catalog.load(true)"
        >
          Load more meshes
        </button>
      </div>
      <div v-else class="grid gap-2">
        <p class="text-sm text-base-content/70">
          Pinned source inventory ·
          {{ activeSource?.entries.length ?? 0 }} entries · import and fit
          required
        </p>
        <article
          v-for="entry in sourceRows"
          :key="entry.path"
          class="grid gap-2 rounded-xl border border-base-300 p-3 sm:grid-cols-[1fr_auto] sm:items-center"
        >
          <div class="flex min-w-0 items-center gap-3">
            <SerendipityCostumeThumbnail
              :target="{
                kind: source === 'starter' ? 'starter' : 'eidoverse',
                entry,
              }"
              :label="title(entry.path)"
            />
            <div class="min-w-0">
              <h3 class="break-words font-bold">{{ title(entry.path) }}</h3>
              <p class="text-sm text-base-content/70">
                {{
                  entry.node
                    ? 'CC0 modular mesh · ' + entry.node
                    : entry.kind.toUpperCase()
                }}
                · {{ (entry.bytes / 1048576).toFixed(1) }} MB{{
                  entry.node ? ' source GLB' : ''
                }}
              </p>
              <p class="text-sm">
                {{
                  entry.kind === 'vrm'
                    ? 'Complete persona—not a costume piece'
                    : entry.kind === 'vrma'
                      ? 'Animation—not a costume piece'
                      : entry.suggestedSlot
                        ? 'Suggested: ' +
                          COSTUME_SLOT_LABELS[entry.suggestedSlot]
                        : 'No reliable slot suggestion'
                }}
              </p>
            </div>
          </div>
          <div v-if="entry.kind === 'glb'" class="flex flex-wrap gap-2">
            <select
              v-model="slots[entry.path]"
              class="select select-bordered h-12"
              :aria-label="'Slot for ' + title(entry.path)"
            >
              <option value="">Choose slot</option>
              <option v-for="slot in COSTUME_SLOTS" :key="slot" :value="slot">
                {{ COSTUME_SLOT_LABELS[slot] }}
              </option>
            </select>
            <button
              class="btn btn-primary"
              :disabled="catalog.busy || !isCostumeSlot(slots[entry.path])"
              @click="queue(entry)"
            >
              Queue import &amp; fit
            </button>
          </div>
        </article>
        <p
          v-if="!sourceRows.length && !catalog.busy"
          class="p-3 text-base-content/70"
        >
          No matching source assets.
        </p>
      </div>
      <p v-if="catalog.busy" role="status" class="p-3">Working…</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useSerendipityCostumeStore } from '@/stores/serendipityCostumeStore'
import { useUserStore } from '@/stores/userStore'
import {
  COSTUME_SLOTS,
  COSTUME_SLOT_LABELS,
  isCostumeSlot,
  type CostumeCandidate,
  type EidoverseCostumeSource,
} from '@/utils/holodeck/costumeCatalog'

const catalog = useSerendipityCostumeStore()
const user = useUserStore()
const source = ref<'ours' | 'eidoverse' | 'starter'>('ours')
const activeSource = computed(() =>
  source.value === 'starter' ? catalog.starter : catalog.source,
)
const search = ref('')
const wearablesOnly = ref(false)
const slots = reactive<Record<string, string>>({})
const title = (path: string) =>
  (path.includes('#')
    ? path.replace('Quaternius-modular/', '').replace('#', ' · ')
    : path.split('/').at(-1) || path
  )
    .replace(/\.[^.]+$/, '')
    .replaceAll('_', ' ')
const matches = (value: string) =>
  value.toLowerCase().includes(search.value.trim().toLowerCase())
const ownRows = computed(() =>
  catalog.candidates.filter((row) => matches(row.title)),
)
const sourceRows = computed(() =>
  (activeSource.value?.entries ?? []).filter(
    (row) =>
      matches(title(row.path)) &&
      (!wearablesOnly.value || row.suggestedSlot !== null),
  ),
)

watch(
  () => catalog.candidates,
  (rows) => {
    for (const row of rows)
      slots['kr-' + row.id] = row.selection?.slot ?? row.suggestedSlot ?? ''
  },
  { immediate: true },
)
watch(
  () => activeSource.value,
  (value) => {
    for (const row of value?.entries ?? [])
      slots[row.path] = row.suggestedSlot ?? ''
  },
  { immediate: true },
)
watch(
  () => [user.user?.id, user.isAdmin, user.isLoggedIn],
  () => {
    catalog.clear()
    for (const key of Object.keys(slots)) delete slots[key]
    if (user.isAdmin && user.isLoggedIn) void catalog.load()
  },
  { flush: 'sync' },
)
function assign(row: CostumeCandidate) {
  const slot = slots['kr-' + row.id]
  if (isCostumeSlot(slot)) void catalog.select(row, slot)
}
function queue(row: EidoverseCostumeSource) {
  const slot = slots[row.path]
  if (isCostumeSlot(slot))
    void catalog.queueImport(
      row,
      slot,
      source.value === 'starter' ? 'starter' : 'eidoverse',
    )
}
onMounted(() => {
  void catalog.load()
})
onUnmounted(() => catalog.clear())
</script>
