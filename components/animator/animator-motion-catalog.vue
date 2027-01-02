<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-3 p-3"
    aria-label="Animation starter library"
  >
    <div class="flex shrink-0 flex-wrap items-center gap-2">
      <h2 class="text-xl font-bold">{{ pack.title }}</h2>
      <span class="badge badge-outline">{{ pack.edition }}</span>
      <span class="badge badge-outline">{{ pack.license }}</span>
      <span class="badge badge-outline">Free</span>
    </div>
    <select
      v-model="libraryId"
      aria-label="Animation source"
      class="select select-bordered shrink-0"
    >
      <option
        v-for="library in studioMotionLibraries"
        :key="library.id"
        :value="library.id"
      >
        {{ library.title }} · {{ library.edition }} ({{ library.clips.length }})
      </option>
    </select>
    <p class="shrink-0 text-sm">
      {{ pack.publisher }}’s free {{ pack.snapshot }} archive. Previews use the
      original {{ pack.jointCount }}-joint humanoid rig. No rig mapping or
      import is applied in Studio.
      <a
        class="link studio-catalog-source-link whitespace-nowrap text-base-content"
        :href="pack.sourceUrl"
        target="_blank"
        rel="noopener noreferrer"
        >Open the free source pack</a
      >.
    </p>
    <div
      class="grid min-h-0 flex-1 grid-rows-[auto_1fr] gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:grid-rows-1"
    >
      <div
        class="min-w-0 rounded-xl border border-base-content/15 bg-base-200 p-2"
      >
        <div
          :aria-label="title + ', skeletal motion preview'"
          :data-preview-frame="frame"
          class="mx-auto aspect-square w-full max-w-36 rounded-xl bg-base-300 md:max-w-72"
          role="img"
        >
          <animator-motion-pose
            :points="pose"
            :edges="edges"
            :view-size="pack.viewSize"
          />
        </div>
        <div class="mt-2 flex flex-wrap items-center gap-2">
          <h3 class="font-semibold">{{ title }}</h3>
          <span class="text-xs">{{
            selectedItem.moves
              ? selected.duration.toFixed(2) + ' s'
              : 'Still pose'
          }}</span>
          <button
            type="button"
            class="btn btn-sm btn-primary"
            :disabled="!selectedItem.moves"
            @click="toggle"
          >
            {{ playing ? 'Pause preview' : 'Play preview' }}
          </button>
        </div>
      </div>
      <div class="flex min-h-0 min-w-0 flex-col gap-2">
        <input
          v-model="query"
          type="search"
          aria-label="Search humanoid animations"
          placeholder="Search clips…"
          class="input input-bordered min-w-0 shrink-0"
          maxlength="100"
        />
        <p class="shrink-0 text-sm" role="status">
          {{ visible.length }} {{ visible.length === 1 ? 'clip' : 'clips' }}
        </p>
        <div
          class="kr-scroll min-h-0 flex-1 overflow-y-auto rounded-xl bg-base-200 p-2"
          aria-label="Motion results"
        >
          <p v-if="!visible.length">No clips match.</p>
          <ul
            v-else
            class="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4"
          >
            <li v-for="item in visible" :key="item.clip.name" class="min-w-0">
              <button
                type="button"
                class="h-full w-full rounded-lg border border-base-content/20 bg-base-100 p-2 text-left hover:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                :class="{ 'border-primary': selected.name === item.clip.name }"
                :aria-pressed="selected.name === item.clip.name"
                @click="select(item.clip.name)"
              >
                <span class="block aspect-square rounded-md bg-base-300">
                  <animator-motion-pose
                    :points="item.poster"
                    :edges="edges"
                    :view-size="pack.viewSize"
                  />
                </span>
                <span class="mt-1 block break-words text-sm font-semibold">{{
                  item.title
                }}</span>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import { studioMotionLibraries } from '@/utils/studioMotionCatalog'

const libraryId = ref('quaternius-ual2-standard')
const pack = computed(
  () =>
    studioMotionLibraries.find(({ id }) => id === libraryId.value) ??
    studioMotionLibraries[0]!,
)

const edges = computed(() =>
  pack.value.edges.map(([a, b]): [number, number] => [a!, b!]),
)
const stride = computed(() => pack.value.previewJoints.length * 2)
const query = ref('')
const frame = ref(0)
const playing = ref(false)
let ticket = 0

function readPose(data: string, index: number) {
  const start = index * stride.value
  return Array.from({ length: stride.value }, (_, offset) =>
    data.charCodeAt(start + offset),
  )
}

function titleFor(name: string) {
  return name.replace(/_RM$/, ' (root motion)').replace(/_/g, ' ')
}

const items = computed(() =>
  pack.value.clips.map((clip) => {
    const data = atob(clip.xy)
    const width = stride.value
    const first = data.slice(0, width)
    const moves = Array.from({ length: clip.frames - 1 }, (_, i) => i + 1).some(
      (i) => data.slice(i * width, (i + 1) * width) !== first,
    )
    return {
      moves,
      clip,
      data,
      title: titleFor(clip.name),
      poster: readPose(data, Math.floor(clip.frames / 3)),
    }
  }),
)
const selectedItem = ref(
  items.value.find(({ clip }) => clip.name === 'NinjaJump_Land') ??
    items.value[0]!,
)
const selected = computed(() => selectedItem.value.clip)
const title = computed(() => selectedItem.value.title)
const pose = computed(() => readPose(selectedItem.value.data, frame.value))
const visible = computed(() => {
  const words = query.value.trim().toLowerCase().split(/\s+/)
  return items.value.filter(({ title }) =>
    words.every((word) => title.toLowerCase().includes(word)),
  )
})

function stop() {
  cancelAnimationFrame(ticket)
  playing.value = false
}

function select(name: string) {
  const item = items.value.find(({ clip }) => clip.name === name)
  if (!item) return
  stop()
  selectedItem.value = item
  frame.value = 0
}

function toggle() {
  if (playing.value) return stop()
  const clip = selected.value
  if (!selectedItem.value.moves || clip.duration <= 0) return
  playing.value = true
  const duration = clip.duration * 1000
  const origin = performance.now() - (frame.value * duration) / clip.frames
  const tick = (now: number) => {
    frame.value = Math.min(
      clip.frames - 1,
      Math.floor((((now - origin) % duration) / duration) * clip.frames),
    )
    ticket = requestAnimationFrame(tick)
  }
  ticket = requestAnimationFrame(tick)
}

watch(libraryId, () => {
  const fallback =
    items.value.find(
      ({ clip }) => clip.name === 'NinjaJump_Land' || clip.name === 'Jump_Land',
    ) ?? items.value[0]!
  query.value = ''
  select(fallback.clip.name)
})
onUnmounted(stop)
</script>
