<template>
  <div class="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:flex-row">
    <section
      class="relative min-h-0 flex-1 overflow-hidden rounded-2xl border border-primary/30 bg-base-300"
      aria-label="Before and after view"
    >
      <mesh-compare-stage
        v-if="workshop.source"
        :before="workshop.source.bytes"
        :after="workshop.copy?.bytes ?? null"
        :wireframe="wireframe"
        :bend="bend / 100"
        :label="stageLabel"
        @failed="drawFailed = true"
      />
      <p
        v-else
        class="absolute inset-0 grid place-items-center p-6 text-center"
        role="status"
      >
        {{
          workshop.working ? 'Opening the model…' : 'Choose a model to check.'
        }}
      </p>
      <template v-if="workshop.source">
        <p class="pointer-events-none absolute top-0 left-0 p-3 font-bold">
          {{ workshop.copy ? 'Original' : workshop.source.label }}
        </p>
        <p
          v-if="workshop.copy"
          class="pointer-events-none absolute top-0 left-1/2 border-l border-base-content/20 p-3 font-bold"
        >
          {{ copyName }}
        </p>
        <div
          class="absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-3 p-3"
        >
          <button
            type="button"
            class="btn btn-sm"
            :aria-pressed="wireframe"
            @click="wireframe = !wireframe"
          >
            Show triangles
          </button>
          <label
            v-if="workshop.source.report.joints"
            class="flex min-w-40 flex-1 items-center gap-2 text-sm font-semibold"
          >
            Bend the rig
            <input
              v-model.number="bend"
              type="range"
              min="0"
              max="100"
              class="range range-primary range-sm flex-1"
            />
          </label>
        </div>
      </template>
    </section>

    <aside
      class="kr-scroll flex max-h-[52%] shrink-0 flex-col gap-3 overflow-y-auto rounded-2xl border border-base-content/10 bg-base-100 p-3 lg:max-h-none lg:w-96"
    >
      <label class="flex flex-col gap-1 text-sm">
        <span class="font-semibold">Studio model</span>
        <select
          class="select select-bordered w-full"
          :value="librarySrc"
          @change="pickLibrary"
        >
          <option value="">Choose a model</option>
          <optgroup
            v-for="group in WORKSHOP_LIBRARY"
            :key="group.label"
            :label="group.label"
          >
            <option
              v-for="item in group.items"
              :key="item.src"
              :value="item.src"
            >
              {{ item.label }}
            </option>
          </optgroup>
        </select>
      </label>
      <details class="text-sm" @toggle="toggleShelf">
        <summary class="cursor-pointer font-semibold">My models</summary>
        <div class="mt-2 flex flex-col gap-2">
          <div class="flex flex-wrap gap-2" role="group" aria-label="My models">
            <button
              v-for="shelf in SHELVES"
              :key="shelf.id"
              type="button"
              class="btn btn-sm"
              :aria-pressed="studio.shelfKind === shelf.id"
              @click="studio.chooseShelf(shelf.id)"
            >
              {{ shelf.label }}
            </button>
          </div>
          <p v-if="studio.shelfLoading" role="status">Loading models…</p>
          <p v-else-if="!ownedModels.length">No models here.</p>
          <button
            v-for="model in ownedModels"
            :key="model.id"
            type="button"
            class="btn btn-outline btn-sm justify-start"
            :disabled="workshop.working"
            @click="pickOwned(model.id)"
          >
            {{ model.title }}
          </button>
          <button
            v-if="studio.shelfCursor"
            type="button"
            class="btn btn-ghost btn-sm"
            :disabled="studio.shelfLoading"
            @click="studio.loadOwnedShelf(true)"
          >
            Load more models
          </button>
        </div>
      </details>

      <template v-if="workshop.source">
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-primary btn-sm"
            :disabled="workshop.working"
            @click="workshop.repair()"
          >
            {{ workshop.working ? 'Working…' : 'Make a repaired copy' }}
          </button>
          <button
            v-if="workshop.source.generatedJobId"
            type="button"
            class="btn btn-outline btn-sm"
            :disabled="workshop.working"
            @click="workshop.compareOptimized()"
          >
            Compare optimized copy
          </button>
          <button
            v-if="workshop.copy"
            type="button"
            class="btn btn-ghost btn-sm"
            @click="workshop.discard()"
          >
            Discard copy
          </button>
        </div>
        <p v-if="workshop.notice" role="status" class="text-sm">
          {{ workshop.notice }}
        </p>
        <div v-if="workshop.copy?.proof" role="status" class="text-sm">
          <p class="font-semibold">{{ changeSummary }}</p>
          <p>{{ proofSummary }}</p>
          <p v-if="workshop.copy.changes?.flatTrianglesKept">
            {{
              amount(workshop.copy.changes.flatTrianglesKept, 'flat triangle')
            }}
            kept, because a bend in the rig can open them.
          </p>
        </div>
        <button
          v-if="workshop.canDownload"
          type="button"
          class="btn btn-outline btn-sm"
          @click="download"
        >
          Download repaired copy
        </button>
        <p v-else-if="workshop.copy?.kind === 'repaired'" class="text-sm">
          Private models can be tested here, but not downloaded.
        </p>

        <table class="w-full text-sm" aria-label="Model check">
          <thead>
            <tr class="text-left">
              <th scope="col" class="py-1 font-semibold">Check</th>
              <th scope="col" class="py-1 text-right font-semibold">
                Original
              </th>
              <th
                v-if="workshop.copy"
                scope="col"
                class="py-1 text-right font-semibold"
              >
                {{ copyName }}
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in rows"
              :key="row.label"
              class="border-t border-base-content/10"
            >
              <th scope="row" class="py-1 text-left font-normal">
                {{ row.label }}
              </th>
              <td class="py-1 text-right tabular-nums">{{ row.before }}</td>
              <td
                v-if="workshop.copy"
                class="py-1 text-right tabular-nums"
                :class="{ 'font-bold': row.after !== row.before }"
              >
                {{ row.after }}
              </td>
            </tr>
          </tbody>
        </table>
      </template>
      <p
        v-if="workshop.error || studio.error || drawFailed"
        class="text-sm text-error"
        role="alert"
      >
        {{
          workshop.error ||
          studio.error ||
          'This model could not be drawn here.'
        }}
      </p>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import MeshCompareStage from '@/components/animator/mesh-compare-stage.vue'
import { useAnimatorStudioStore } from '@/stores/animatorStudioStore'
import {
  WORKSHOP_LIBRARY,
  useMeshWorkshopStore,
} from '@/stores/meshWorkshopStore'
import type { MeshReport } from '@/utils/meshWorkshop'

const SHELVES = [
  { id: 'generated', label: 'Generated' },
  { id: 'unreal', label: 'Unreal imports' },
] as const

const CHECKS: { label: string; value: (report: MeshReport) => string }[] = [
  { label: 'Triangles', value: ({ triangles }) => count(triangles) },
  { label: 'Points', value: ({ vertices }) => count(vertices) },
  {
    label: 'Repeated points',
    value: ({ repeatedVertices }) => count(repeatedVertices),
  },
  {
    label: 'Repeated triangles',
    value: ({ repeatedTriangles }) => count(repeatedTriangles),
  },
  {
    label: 'Flat triangles',
    value: ({ flatTriangles }) => count(flatTriangles),
  },
  {
    label: 'Broken normals',
    value: ({ brokenNormals }) => count(brokenNormals),
  },
  {
    label: 'Unused points',
    value: ({ unusedVertices }) => count(unusedVertices),
  },
  { label: 'Open edges', value: ({ openEdges }) => count(openEdges) },
  {
    label: 'Width × height × depth',
    value: ({ size }) => size.map((side) => side.toFixed(2)).join(' × '),
  },
  { label: 'Materials', value: ({ materials }) => count(materials) },
  { label: 'Textures', value: ({ textures }) => count(textures) },
  { label: 'Joints', value: ({ joints }) => count(joints) },
  {
    label: 'Points without a joint',
    value: ({ unweightedVertices }) => count(unweightedVertices),
  },
  { label: 'Animations', value: ({ animations }) => count(animations) },
]

const workshop = useMeshWorkshopStore()
const studio = useAnimatorStudioStore()
const librarySrc = ref('')
const wireframe = ref(false)
const bend = ref(0)
const drawFailed = ref(false)

const copyName = computed(() =>
  workshop.copy?.kind === 'optimized' ? 'Optimized' : 'Repaired',
)
const stageLabel = computed(() =>
  workshop.copy
    ? `${workshop.source?.label}, original beside the ${copyName.value.toLowerCase()} copy`
    : `${workshop.source?.label}, 3D model`,
)
const ownedModels = computed(() =>
  studio.shelfKind === 'generated'
    ? studio.ownedModels.map(({ jobId, title }) => ({ id: jobId, title }))
    : studio.unrealModels.map(({ id, title }) => ({ id, title })),
)
const rows = computed(() => {
  const before = workshop.source?.report
  const after = workshop.copy?.report
  if (!before) return []
  return CHECKS.map(({ label, value }) => ({
    label,
    before: value(before),
    after: after ? value(after) : '',
  }))
})
const changeSummary = computed(() => {
  const changes = workshop.copy?.changes
  if (!changes) return ''
  const parts = [
    [changes.repeatedVertices, 'repeated point', 'merged'],
    [changes.unusedVertices, 'unused point', 'removed'],
    [changes.repeatedTriangles, 'repeated triangle', 'removed'],
    [changes.flatTriangles, 'flat triangle', 'removed'],
    [changes.rebuiltNormals, 'broken normal', 'rebuilt'],
  ] as const
  return `${listed(
    parts
      .filter(([total]) => total)
      .map(([total, name, done]) => `${amount(total, name)} ${done}`),
  )}.`
})
const proofSummary = computed(() => {
  const proof = workshop.copy?.proof
  if (!proof) return ''
  const kept = [
    ...(proof.joints ? ['rig', 'weights'] : []),
    ...(proof.animations ? ['animations'] : []),
    ...(proof.textures ? ['textures'] : []),
  ]
  const except = proof.normalsRebuilt ? ', apart from the rebuilt normals' : ''
  const rest = kept.length ? ` Nothing changed in the ${listed(kept)}.` : ''
  return `All ${count(proof.trianglesChecked)} remaining triangles match the original exactly${except}.${rest}`
})

watch(
  () => [workshop.source, workshop.copy],
  () => {
    drawFailed.value = false
  },
)
watch(
  () => workshop.source,
  (model) => {
    bend.value = 0
    if (!model && !workshop.working) librarySrc.value = ''
  },
)

function count(value: number) {
  return value.toLocaleString('en-US')
}

function amount(total: number, name: string) {
  return `${count(total)} ${name}${total === 1 ? '' : 's'}`
}

function listed(items: string[]) {
  return new Intl.ListFormat('en-US').format(items)
}

function pickLibrary(event: Event) {
  librarySrc.value = (event.target as HTMLSelectElement).value
  if (librarySrc.value) void workshop.openLibraryModel(librarySrc.value)
}

function pickOwned(id: number) {
  librarySrc.value = ''
  void workshop.openOwnedModel(id)
}

function toggleShelf(event: Event) {
  if ((event.target as HTMLDetailsElement).open) void studio.loadOwnedShelf()
}

function download() {
  const file = workshop.repairedFile()
  if (!file) return
  const url = URL.createObjectURL(file.blob)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

onBeforeUnmount(() => workshop.close())
</script>
