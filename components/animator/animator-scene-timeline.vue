<template>
  <section
    class="grid shrink-0 gap-2 rounded-2xl border border-base-content/10 bg-base-100 p-2 text-base-content"
    aria-label="Timeline"
  >
    <div class="flex flex-wrap items-center gap-1">
      <button
        type="button"
        class="btn btn-primary btn-sm"
        :aria-label="store.playing ? 'Pause' : 'Play'"
        :disabled="!moving"
        @click="store.playing ? store.pause() : store.play()"
      >
        <icon
          :name="store.playing ? 'kind-icon:pause' : 'kind-icon:play'"
          class="size-4"
        />
        <span class="hidden sm:inline">
          {{ store.playing ? 'Pause' : 'Play' }}
        </span>
      </button>
      <button
        type="button"
        class="btn btn-outline btn-sm"
        :disabled="!store.selected || !store.canKey"
        @click="store.selected && store.addKey(store.selected.id)"
      >
        {{ selectedKey ? 'Update key' : 'Add key' }}
      </button>
      <button
        type="button"
        class="btn btn-ghost btn-square btn-sm"
        aria-label="Delete key"
        :disabled="!selectedKey"
        @click="store.selected && store.removeKey(store.selected.id, playhead)"
      >
        <icon name="kind-icon:trash" class="size-4" />
      </button>
      <span class="ml-auto flex gap-1">
        <button
          type="button"
          class="btn btn-ghost btn-square btn-sm"
          aria-label="Undo"
          :disabled="!store.canUndo"
          @click="store.undo()"
        >
          <icon name="kind-icon:undo" class="size-4" />
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-square btn-sm"
          aria-label="Redo"
          :disabled="!store.canRedo"
          @click="store.redo()"
        >
          <icon name="kind-icon:undo" class="size-4 -scale-x-100" />
        </button>
        <button
          type="button"
          class="btn btn-ghost btn-square btn-sm lg:hidden"
          aria-label="Loop settings"
          :aria-expanded="settingsOpen"
          @click="settingsOpen = !settingsOpen"
        >
          <icon name="kind-icon:adjust" class="size-4" />
        </button>
      </span>
    </div>

    <div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
      <input
        type="range"
        min="0"
        :max="timeline.frames - 1"
        step="1"
        class="range range-primary range-xs w-full"
        aria-label="Playhead"
        :aria-valuetext="`${seconds(playhead)} seconds`"
        :value="playhead"
        @input="store.scrub(Number(($event.target as HTMLInputElement).value))"
      />
      <output class="w-20 text-right text-xs tabular-nums">
        {{ seconds(playhead) }} / {{ seconds(timeline.frames) }} s
      </output>
    </div>

    <ul
      v-if="tracks.length"
      class="grid max-h-14 gap-1 overflow-y-auto sm:max-h-24 pr-[5.5rem]"
      aria-label="Keyframes"
    >
      <li
        v-for="track in tracks"
        :key="track.id"
        class="relative h-6 rounded-lg bg-base-200"
        :aria-label="track.name"
      >
        <span
          class="pointer-events-none absolute inset-y-0 left-6 max-w-[60%] truncate text-xs leading-6 opacity-60"
          >{{ track.name }}</span
        >
        <span class="absolute inset-x-2 inset-y-0">
          <button
            v-for="key in track.keys"
            :key="key.frame"
            type="button"
            class="absolute top-0 grid h-6 w-6 -translate-x-1/2 place-items-center"
            :style="{ left: `${(key.frame / (timeline.frames - 1)) * 100}%` }"
            :aria-label="`${track.name}, key at ${seconds(key.frame)} seconds`"
            @click="openKey(track.id, key.frame)"
          >
            <span
              class="size-3 rotate-45 rounded-[2px] border border-base-content"
              :class="
                key.frame === playhead && track.id === store.scene.selectedId
                  ? 'bg-primary'
                  : 'bg-base-100'
              "
            />
          </button>
        </span>
      </li>
    </ul>

    <div
      class="grid-cols-3 items-end gap-2 sm:grid-cols-4 lg:grid"
      :class="settingsOpen ? 'grid' : 'hidden'"
    >
      <label class="grid gap-0.5 text-xs">
        Length
        <select
          class="select select-sm w-full"
          :value="timeline.frames"
          @change="
            store.setTimeline({
              frames: Number(($event.target as HTMLSelectElement).value),
            })
          "
        >
          <option v-for="frames in lengths" :key="frames" :value="frames">
            {{ seconds(frames) }} s
          </option>
        </select>
      </label>
      <label class="grid gap-0.5 text-xs">
        Playback
        <select
          class="select select-sm w-full"
          :value="timeline.mode"
          @change="
            store.setTimeline({
              mode: ($event.target as HTMLSelectElement).value as SceneLoopMode,
            })
          "
        >
          <option v-for="mode in SCENE_LOOP_MODES" :key="mode" :value="mode">
            {{ MODES[mode] }}
          </option>
        </select>
      </label>
      <label class="grid gap-0.5 text-xs">
        Movement
        <select
          class="select select-sm w-full"
          :value="timeline.easing"
          @change="
            store.setTimeline({
              easing: ($event.target as HTMLSelectElement).value as SceneEasing,
            })
          "
        >
          <option v-for="item in SCENE_EASINGS" :key="item" :value="item">
            {{ EASINGS[item] }}
          </option>
        </select>
      </label>
      <button
        type="button"
        class="btn btn-outline btn-sm col-span-3 sm:col-span-1"
        :disabled="!store.scene.instances.length || !store.canKey"
        @click="store.addKeys()"
      >
        Key everyone
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useAnimatorSceneStore } from '@/stores/animatorSceneStore'
import {
  SCENE_EASINGS,
  SCENE_FPS,
  SCENE_LOOP_MODES,
  type SceneEasing,
  type SceneLoopMode,
} from '@/utils/animatorScene'

const MODES: Record<SceneLoopMode, string> = {
  loop: 'Loop',
  pingpong: 'Back and forth',
  reverse: 'Reverse',
  once: 'Play once',
}
const EASINGS: Record<SceneEasing, string> = {
  smooth: 'Smooth',
  linear: 'Steady',
  hold: 'Hold poses',
}

const store = useAnimatorSceneStore()
const settingsOpen = ref(false)
const timeline = computed(() => store.scene.timeline)
const playhead = computed(() => Math.round(store.frame) % timeline.value.frames)
const moving = computed(() =>
  store.scene.instances.some((item) => item.keys.length > 1),
)
const tracks = computed(() =>
  store.scene.instances.filter((item) => item.keys.length),
)
const selectedKey = computed(() =>
  store.selected?.keys.some((key) => key.frame === playhead.value),
)
const lengths = computed(() =>
  [
    ...new Set([
      ...[0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((n) => n * SCENE_FPS),
      timeline.value.frames,
    ]),
  ].sort((a, b) => a - b),
)

function seconds(frames: number) {
  return (frames / SCENE_FPS).toFixed(1)
}

function openKey(id: string, frame: number) {
  store.select(id)
  store.scrub(frame)
}
</script>
