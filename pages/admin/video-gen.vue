<template>
  <main class="kr-surface flex h-full min-h-0 flex-col overflow-hidden">
    <header-page-bar>
      <h1 class="text-lg font-bold">
        Video Gen <span class="text-primary">/ 2D to 3D</span>
      </h1>
      <NuxtLink class="btn btn-ghost btn-sm ml-auto" to="/play/video-generator">
        Image to video
      </NuxtLink>
    </header-page-bar>

    <div v-if="!ready" class="grid flex-1 place-items-center" role="status">
      Opening Video Gen…
    </div>
    <div v-else-if="!user.isAdmin" class="grid flex-1 place-items-center">
      Video Gen is for administrators.
    </div>
    <div
      v-else
      class="kr-scroll grid min-h-0 flex-1 gap-3 overflow-auto p-3 lg:grid-cols-[minmax(0,2fr)_minmax(19rem,1fr)]"
    >
      <section
        v-if="store.sourceOpen"
        class="flex min-h-0 min-w-0 flex-col gap-2 rounded-2xl border border-base-300 bg-base-200 p-4"
        aria-label="Media collection browser"
      >
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="min-w-0 flex-1 break-all font-bold">
            {{
              store.sourcePath.map((folder) => folder.name).join(' / ') ||
              store.sourceName
            }}
          </h2>
          <button
            v-if="store.sourcePath.length > 1"
            type="button"
            class="btn btn-ghost min-h-11"
            :disabled="store.sourceBusy"
            @click="store.openMediaFolder(store.sourcePath.slice(0, -1))"
          >
            Up
          </button>
          <button
            type="button"
            class="btn btn-ghost min-h-11"
            :disabled="store.sourceBusy"
            @click="store.browseMedia(true)"
          >
            Change source
          </button>
          <button
            type="button"
            class="btn btn-ghost min-h-11"
            :disabled="store.sourceBusy"
            @click="store.sourceOpen = false"
          >
            Close
          </button>
        </div>
        <p v-if="store.sourceNotice" class="text-sm text-warning" role="status">
          {{ store.sourceNotice }}
        </p>
        <ul class="kr-scroll min-h-32 flex-1 space-y-1 overflow-y-auto">
          <li
            v-for="entry in visibleMedia"
            :key="entry.key"
            class="flex items-center gap-2 rounded-lg bg-base-100 p-1"
          >
            <input
              type="checkbox"
              class="checkbox checkbox-sm m-2"
              :checked="
                store.sourcePicks.some((item) => item.key === entry.key)
              "
              :aria-label="'Select ' + entry.name"
              :disabled="store.sourceBusy"
              @change="store.toggleSource(entry)"
            />
            <button
              v-if="entry.kind === 'folder'"
              type="button"
              class="btn btn-ghost min-h-11 min-w-0 justify-start break-all text-left"
              :disabled="store.sourceBusy"
              @click="openMedia(entry)"
            >
              📁 {{ entry.name }}
            </button>
            <span v-else class="min-w-0 flex-1 break-all text-sm">{{
              entry.name
            }}</span>
          </li>
        </ul>
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="mediaPage > 0"
            type="button"
            class="btn btn-ghost"
            @click="mediaPage--"
          >
            Previous
          </button>
          <button
            v-if="(mediaPage + 1) * 40 < store.sourceEntries.length"
            type="button"
            class="btn btn-ghost"
            @click="mediaPage++"
          >
            Next
          </button>
          <button
            type="button"
            class="btn btn-primary ml-auto"
            :disabled="store.sourceBusy || !store.sourcePicks.length"
            @click="store.useMedia()"
          >
            Use selected ({{ store.sourcePicks.length }})
          </button>
        </div>
      </section>
      <section
        v-else
        class="relative grid min-h-60 place-items-center overflow-hidden rounded-2xl border border-base-300 bg-base-300/60"
      >
        <template v-if="store.preview?.url">
          <video
            v-if="store.preview.kind === 'video'"
            :key="store.preview.url"
            :src="store.preview.url"
            controls
            playsinline
            class="max-h-full max-w-full"
          />
          <img
            v-else
            :src="store.preview.url"
            alt="Left and right eye images"
            class="max-h-full max-w-full object-contain"
          />
        </template>
        <div v-else class="max-w-sm p-6 text-center">
          <Icon
            name="kind-icon:video"
            class="mb-3 size-10 text-primary"
            aria-hidden="true"
          />
          <h2 class="text-2xl font-bold">Give flat footage depth</h2>
          <p class="mt-2 text-sm">
            Preview your left and right eye views here.
          </p>
        </div>
      </section>
      <section
        class="flex min-h-0 flex-col gap-3 rounded-2xl border border-base-300 bg-base-200 p-4"
      >
        <div class="grid shrink-0 grid-cols-2 gap-2">
          <label
            class="btn btn-outline relative min-h-11 focus-within:ring-2"
            :class="{ 'opacity-50': store.busy }"
          >
            Choose files
            <input
              type="file"
              multiple
              :accept="accepted"
              :disabled="store.busy || store.saving"
              class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              aria-label="Choose images or clips"
              @change="choose"
            />
          </label>
          <label
            class="btn btn-outline relative min-h-11 focus-within:ring-2"
            :class="{ 'opacity-50': store.busy }"
          >
            Choose folder
            <input
              type="file"
              multiple
              webkitdirectory
              :disabled="store.busy || store.saving"
              class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              aria-label="Choose a folder of images or clips"
              @change="choose"
            />
          </label>
        </div>
        <button
          v-if="store.supported"
          type="button"
          class="btn btn-outline min-h-11"
          :disabled="store.busy || store.saving || store.sourceBusy"
          @click="store.browseMedia()"
        >
          Browse media collection
        </button>
        <div class="grid gap-1 rounded-xl bg-base-100 p-2 text-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-semibold">3D collection</span>
            <button
              v-if="store.supported"
              type="button"
              class="btn btn-ghost min-h-11"
              :disabled="store.busy || store.saving"
              @click="
                store.linkCollection(!!store.collectionName && !store.linked)
              "
            >
              {{
                store.linked
                  ? 'Change folder'
                  : store.collectionName
                    ? 'Reconnect'
                    : 'Connect private folder'
              }}
            </button>
          </div>
          <p v-if="store.linked" class="text-xs">
            Auto-save enabled: {{ store.collectionName }} → Converted Images /
            Converted Videos
          </p>
          <p v-else class="text-xs">
            Choose your private 3D collection once to file finished conversions
            automatically. Without it, use Save.
          </p>
          <button
            v-if="
              store.linked &&
              !store.busy &&
              store.rows.some((row) => row.blob && !row.saved)
            "
            type="button"
            class="btn btn-ghost min-h-11"
            :disabled="store.saving"
            @click="store.saveFinished()"
          >
            Save finished files to collection
          </button>
        </div>
        <label class="flex shrink-0 flex-col gap-1 text-sm">
          <span
            >Depth strength <b>{{ store.strength }}%</b></span
          >
          <input
            v-model.number="store.strength"
            type="range"
            min="0.5"
            max="2.8"
            step="0.1"
            class="range range-primary w-full"
            :disabled="
              store.busy || store.rows.some((row) => row.state === 'done')
            "
          />
        </label>
        <p class="text-xs">
          Files stay here. The first run downloads a depth model. Up to 12
          files, 100 MB each; clips up to 10 minutes. Longer clips take more
          time to convert.
        </p>
        <p v-if="store.notice" class="text-sm text-warning" role="status">
          {{ store.notice }}
        </p>
        <ul
          v-if="store.rows.length"
          class="kr-scroll min-h-24 flex-1 space-y-2 overflow-y-auto lg:max-h-[45dvh]"
        >
          <li
            v-for="row in store.rows"
            :key="row.id"
            class="flex items-start gap-2 rounded-xl bg-base-100 p-2"
          >
            <button
              type="button"
              class="min-w-0 flex-1 break-all text-left"
              :aria-current="store.selected === row.id ? 'true' : undefined"
              @click="store.selected = row.id"
            >
              <span class="block text-sm font-semibold">{{
                row.file.name
              }}</span>
              <span
                class="text-xs"
                :class="{ 'text-error': row.state === 'failed' }"
                >{{ row.stage }}</span
              >
              <progress
                v-if="row.state === 'working'"
                :value="row.progress"
                max="1"
                class="progress progress-primary block w-full"
                :aria-label="'Conversion progress for ' + row.file.name"
              />
            </button>
            <a
              v-if="row.url"
              :href="row.url"
              :download="store.stereoName(row.file.name, row.kind)"
              class="btn btn-ghost min-h-11 shrink-0"
              >Save</a
            >
          </li>
        </ul>
        <div class="mt-auto flex shrink-0 flex-wrap gap-2">
          <button
            v-if="store.busy"
            class="btn btn-outline"
            type="button"
            @click="store.cancel()"
          >
            Cancel
          </button>
          <button
            v-else
            class="btn btn-primary"
            type="button"
            :disabled="
              store.saving || !store.rows.some((row) => row.state !== 'done')
            "
            @click="store.convert()"
          >
            Convert to 3D
          </button>
          <button
            v-if="!store.busy && store.rows.length"
            class="btn btn-ghost"
            type="button"
            :disabled="store.saving"
            @click="store.clear()"
          >
            Clear
          </button>
        </div>
      </section>
    </div>
  </main>
</template>

<script setup lang="ts">
import { offerHolodeckImport } from '../../utils/stereoVideoHandoff'
import { stereoKind, stereoLimits } from '../../utils/stereoVideo'
import type { StereoMediaEntry } from '../../stores/helpers/stereoMediaSource'
const user = useUserStore()
const store = useStereoVideoStore()
const ready = ref(false)
const mediaPage = ref(0)
const visibleMedia = computed(() =>
  store.sourceEntries.slice(mediaPage.value * 40, (mediaPage.value + 1) * 40),
)
watch(
  () => store.sourceEntries,
  () => {
    mediaPage.value = 0
  },
)
function openMedia(entry: StereoMediaEntry) {
  if (entry.handle.kind === 'directory')
    void store.openMediaFolder([
      ...store.sourcePath,
      entry.handle as FileSystemDirectoryHandle,
    ])
}
const accepted = '.png,.jpg,.jpeg,.webp,.bmp,.avif,.mp4,.mov,.m4v,.webm,.mkv'

function choose(event: Event) {
  const input = event.target as HTMLInputElement
  if (input.files?.length) store.choose(input.files)
  input.value = ''
}

let closeHandoff: (() => void) | undefined
let mounted = true
onMounted(async () => {
  await user.initialize()
  await store.initializeCollection()
  ready.value = true
  const actor = Number(user.user?.id)
  if (mounted)
    closeHandoff = offerHolodeckImport(
      actor,
      stereoLimits.bytes,
      () => mounted && user.isAdmin && Number(user.user?.id) === actor,
      (file) => {
        if (
          store.busy ||
          store.saving ||
          store.rows.length >= stereoLimits.files ||
          !stereoKind(file.name)
        )
          return false
        store.choose([file])
        return store.rows.some((row) => row.file === file)
      },
    )
})
onBeforeUnmount(() => {
  mounted = false
  closeHandoff?.()
  store.exit()
})
</script>
