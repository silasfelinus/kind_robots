<template>
  <section
    class="kr-scroll flex min-h-0 flex-col gap-3 overflow-y-auto p-3 xl:overflow-hidden"
    aria-label="Audition panel"
  >
    <div
      class="grid shrink-0 gap-3 rounded-2xl border border-base-content/15 bg-base-200 p-3 sm:grid-cols-2 xl:grid-cols-6"
    >
      <div class="flex items-end gap-2">
        <button
          type="button"
          class="btn btn-primary flex-1"
          data-testid="orchestra-play"
          :aria-pressed="playing"
          @click="toggle"
        >
          {{ playing ? 'Stop' : 'Play' }}
        </button>
      </div>
      <label class="space-y-1 text-xs font-bold">
        Scene
        <select
          v-model="setting.act"
          class="select select-bordered select-sm w-full"
          data-testid="orchestra-scene"
        >
          <option v-for="act in ACTS" :key="act" :value="act">
            {{ sceneName(act) }}
          </option>
        </select>
      </label>
      <label
        v-for="dial in dials"
        :key="dial.key"
        class="space-y-1 text-xs font-bold"
      >
        {{ dial.label }}: {{ dial.show(setting[dial.key]) }}
        <input
          v-model.number="setting[dial.key]"
          type="range"
          class="range range-xs"
          min="0"
          :max="dial.max"
          :step="dial.step"
        />
      </label>
      <p
        class="text-xs opacity-70 sm:col-span-2 xl:col-span-6"
        role="status"
        aria-live="polite"
      >
        {{ status }}
      </p>
    </div>

    <div
      class="grid gap-3 xl:min-h-0 xl:flex-1 xl:grid-cols-3 xl:grid-rows-[minmax(0,1fr)]"
    >
      <section class="orchestra-column">
        <div class="flex items-center gap-2">
          <h2 class="text-sm font-bold">Layers</h2>
          <button
            type="button"
            class="btn btn-ghost btn-xs ml-auto"
            :disabled="!solo && !muted.length"
            @click="everybody"
          >
            Hear all of them
          </button>
        </div>
        <ul class="orchestra-list" data-testid="orchestra-layers">
          <li
            v-for="layer in LAYERS"
            :key="layer.id"
            class="flex items-center gap-2"
          >
            <span class="min-w-0 flex-1">
              <span class="block truncate text-sm first-letter:uppercase">
                {{ layer.id }}
              </span>
              <progress
                class="progress progress-primary h-1"
                :value="levels[layer.id] ?? 0"
                max="1.25"
                :aria-label="`How much ${layer.id} there is`"
              />
            </span>
            <button
              type="button"
              class="btn btn-xs"
              :class="solo === layer.id ? 'btn-primary' : 'btn-outline'"
              :aria-pressed="solo === layer.id"
              @click="alone(layer.id)"
            >
              Solo
            </button>
            <button
              type="button"
              class="btn btn-xs"
              :class="muted.includes(layer.id) ? 'btn-warning' : 'btn-outline'"
              :aria-pressed="muted.includes(layer.id)"
              @click="mute(layer.id)"
            >
              Mute
            </button>
          </li>
        </ul>
      </section>

      <section class="orchestra-column">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-sm font-bold">What happens</h2>
          <select
            v-model.number="who"
            class="select select-bordered select-xs ml-auto"
            aria-label="Which baby"
          >
            <option v-for="(baby, i) in BABY_KINDS" :key="baby" :value="i">
              {{ baby }}
            </option>
          </select>
        </div>
        <input
          v-model="findEvent"
          type="search"
          class="input input-bordered input-sm w-full"
          placeholder="Find an event or a mishap"
          aria-label="Find an event or a mishap"
        />
        <div class="orchestra-list content-start">
          <h3 class="text-xs font-bold uppercase opacity-65">Offstage</h3>
          <div class="flex flex-wrap gap-1">
            <button
              v-for="gag in mishaps"
              :key="gag.id"
              type="button"
              class="btn btn-outline btn-xs"
              @click="mishap(gag.id)"
            >
              {{ spoken(gag.id) }}
            </button>
          </div>
          <h3 class="pt-2 text-xs font-bold uppercase opacity-65">
            In the ward
          </h3>
          <div class="flex flex-wrap gap-1" data-testid="orchestra-events">
            <button
              v-for="cue in events"
              :key="cue"
              type="button"
              class="btn btn-ghost btn-xs border-base-content/20"
              @click="happen(cue)"
            >
              {{ spoken(cue) }}
            </button>
          </div>
        </div>
      </section>

      <section class="orchestra-column">
        <div class="flex items-center gap-2">
          <h2 class="text-sm font-bold">
            Library: {{ total }} sounds of {{ recipes.length }} kinds
          </h2>
          <button
            type="button"
            class="btn btn-ghost btn-xs ml-auto"
            @click="download"
          >
            Save the list
          </button>
        </div>
        <div class="flex gap-2">
          <input
            v-model="findSound"
            type="search"
            class="input input-bordered input-sm min-w-0 flex-1"
            placeholder="Find a sound, a family or a tag"
            aria-label="Find a sound, a family or a tag"
          />
          <select
            v-model="kind"
            class="select select-bordered select-sm"
            aria-label="Kind of sound"
          >
            <option value="">Every kind</option>
            <option v-for="k in KINDS" :key="k" :value="k">{{ k }}</option>
          </select>
        </div>
        <div
          v-if="chosen"
          class="space-y-2 rounded-xl border border-base-content/15 bg-base-100 p-2"
          data-testid="orchestra-chosen"
        >
          <p class="text-sm font-bold">{{ spoken(chosen.id) }}</p>
          <div class="flex flex-wrap gap-1">
            <button
              v-for="n in takesOf(chosen)"
              :key="n"
              type="button"
              class="btn btn-xs btn-square"
              :class="n - 1 === take ? 'btn-primary' : 'btn-outline'"
              @click="hear(n - 1)"
            >
              {{ n }}
            </button>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <label
              v-for="knob in knobs"
              :key="knob.key"
              class="text-xs font-bold"
            >
              {{ knob.label }}
              <input
                v-model.number="how[knob.key]"
                type="range"
                class="range range-xs"
                :min="knob.min"
                :max="knob.max"
                :step="knob.step"
                @change="hear(take)"
              />
            </label>
          </div>
          <div class="flex flex-wrap gap-3 text-xs">
            <label class="flex items-center gap-1">
              <input
                v-model="how.inside"
                type="checkbox"
                class="checkbox checkbox-xs"
              />
              Inside something
            </label>
            <label class="flex items-center gap-1">
              <input
                v-model="how.off"
                type="checkbox"
                class="checkbox checkbox-xs"
              />
              Down the corridor
            </label>
          </div>
          <p class="text-xs opacity-70">{{ origin }}</p>
        </div>
        <ul class="orchestra-list" data-testid="orchestra-library">
          <li v-for="recipe in shown" :key="recipe.id">
            <button
              type="button"
              class="flex w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-sm hover:bg-base-300"
              :class="{ 'bg-base-300': chosen?.id === recipe.id }"
              @click="choose(recipe)"
            >
              <span class="min-w-0 flex-1 truncate">
                {{ spoken(recipe.id) }}
                <span class="text-xs opacity-60">
                  {{ recipe.family }} · {{ recipe.tags.join(', ') }}
                </span>
              </span>
              <span class="badge badge-ghost badge-sm">{{
                takesOf(recipe)
              }}</span>
            </button>
          </li>
        </ul>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import type { Setting } from '~/utils/alienMidwife/audition'
import {
  ACTS,
  Audition,
  CUES,
  LAYERS,
  MISHAPS,
  SCENES,
} from '~/utils/alienMidwife/audition'
import { stockLarder } from '~/utils/alienMidwife/prepare'
import { BOOKS } from '~/utils/alienMidwife/sound'
import { BABY_KINDS } from '~/utils/alienMidwife/voices'
import { hz } from '~/utils/organicOrchestra/theory'
import type { Kind, Recipe } from '~/utils/organicOrchestra/recipe'

type Dial = {
  key: 'far' | 'awake' | 'asleep' | 'bustle'
  label: string
  max: number
  step: number
  show: (n: number) => string
}
const KINDS: readonly Kind[] = [
  'organic',
  'mechanical',
  'cartoon',
  'voice',
  'instrument',
]
const percent = (n: number) => `${Math.round(n * 100)}%`
const dials: readonly Dial[] = [
  { key: 'far', label: 'How far along', max: 1, step: 0.05, show: percent },
  { key: 'awake', label: 'Babies loose', max: 12, step: 1, show: String },
  { key: 'asleep', label: 'Babies asleep', max: 12, step: 1, show: String },
  { key: 'bustle', label: 'Busy hands', max: 1, step: 0.05, show: percent },
]
const knobs = [
  { key: 'halves', label: 'Pitch', min: -12, max: 12, step: 1 },
  { key: 'much', label: 'Loudness', min: 0.1, max: 1.5, step: 0.1 },
  { key: 'side', label: 'Left or right', min: -1, max: 1, step: 0.25 },
] as const
const recipes: readonly Recipe[] = BOOKS.flat()

const setting = reactive<Setting>({
  act: 'orientation',
  far: 0.4,
  awake: 0,
  asleep: 0,
  bustle: 0.3,
})
const how = reactive({ halves: 0, much: 1, side: 0, inside: false, off: false })
const playing = ref(false)
const solo = ref<string | null>(null)
const muted = ref<string[]>([])
const levels = ref<Record<string, number>>({})
const total = ref(0)
const counts = ref<Record<string, number>>({})
const status = ref('Press Play, or press any sound.')
const who = ref(0)
const findEvent = ref('')
const findSound = ref('')
const kind = ref<Kind | ''>('')
const chosen = ref<Recipe | null>(null)
const take = ref(0)

let context: AudioContext | undefined
let audition: Audition | undefined
let larder: ReturnType<typeof stockLarder> | undefined
let frame = 0
let before = 0
let since = 0

const NOTES = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')
const noteName = (n: number) => {
  const key = Math.round(69 + 12 * Math.log2(hz(n) / 440))
  return `${NOTES[((key % 12) + 12) % 12]}${Math.floor(key / 12) - 1}`
}
const spoken = (id: string) => id.replaceAll('-', ' ')
const sceneName = (act: Setting['act']) =>
  SCENES[act](
    audition?.ward ?? {
      ...setting,
      act,
      step: 'open',
      awake: [],
      asleep: [],
      jar: 0,
      machine: 0,
      ripe: 0,
      blend: 0,
      power: true,
      tune: false,
      dennis: [0, 0, 0],
      mother: [0, 0, 0],
      jarAt: [0, 0, 0],
    },
  ).name
const has = (text: string, find: string) =>
  text.toLowerCase().includes(find.trim().toLowerCase())
const events = computed(() =>
  CUES.filter(
    (c) => c !== 'nothing' && c !== 'junk' && has(spoken(c), findEvent.value),
  ),
)
const mishaps = computed(() =>
  MISHAPS.filter((g) => has(spoken(g.id), findEvent.value)),
)
const shown = computed(() =>
  recipes.filter(
    (r) =>
      (!kind.value || r.kind === kind.value) &&
      has([spoken(r.id), r.family, ...r.tags].join(' '), findSound.value),
  ),
)
const origin = computed(() => {
  if (!chosen.value) return ''
  void counts.value
  const o = larder?.shelf.versions(chosen.value.id)[take.value]?.origin
  if (!o) return ''
  const tuned =
    o.note === null ? 'no note of its own' : `tuned to ${noteName(o.note)}`
  const source = o.from
    ? `a recording, ${o.from}`
    : `made from a recipe (version ${o.version}, seed ${o.seed})`
  return `${o.id}: ${source}, ${tuned}, ${o.family} family, ${o.kind}.`
})

function open(): Audition {
  if (!audition) {
    context = new AudioContext()
    audition = new Audition(context, { shelf: larder?.shelf })
    audition.setting = setting
    frame = requestAnimationFrame(turn)
  }
  if (context?.state === 'suspended') void context.resume()
  return audition
}
function turn(now: number) {
  frame = requestAnimationFrame(turn)
  if (!audition) return
  const seconds = Math.min(0.05, before ? (now - before) / 1000 : 0)
  before = now
  audition.update(seconds)
  since += seconds
  if (since < 0.1) return
  since = 0
  const { orchestra, shelf } = audition.sound
  levels.value = playing.value ? Object.fromEntries(orchestra.level) : {}
  const made =
    shelf.ready < total.value
      ? `${shelf.ready} of ${total.value} sounds ready so far. `
      : ''
  status.value = playing.value
    ? `${made}${orchestra.scene.name}, ${Math.round(60 / (orchestra.sixteenth * 4))} beats a minute, ${percent(orchestra.scene.heat)} busy.`
    : `${made}Press Play, or press any sound.`
}
function toggle() {
  const a = open()
  playing.value = !playing.value
  if (playing.value) a.start()
  else a.stop()
}
function tune() {
  if (!audition) return
  const { orchestra } = audition.sound
  orchestra.solo = solo.value
  orchestra.muted.clear()
  for (const id of muted.value) orchestra.muted.add(id)
}
function alone(id: string) {
  open()
  solo.value = solo.value === id ? null : id
  tune()
}
function mute(id: string) {
  open()
  muted.value = muted.value.includes(id)
    ? muted.value.filter((m) => m !== id)
    : [...muted.value, id]
  tune()
}
function everybody() {
  solo.value = null
  muted.value = []
  tune()
}
const happen = (cue: string) => open().cue(cue, 1, who.value)
const mishap = (id: string) => open().mishap(id)
const takesOf = (recipe: Recipe) => counts.value[recipe.id] ?? recipe.takes
function choose(recipe: Recipe) {
  const again = chosen.value?.id === recipe.id
  chosen.value = recipe
  hear(again ? (take.value + 1) % takesOf(recipe) : 0)
}
function hear(n: number) {
  if (!chosen.value) return
  take.value = n
  open().take(chosen.value.id, n, {
    halves: how.halves,
    much: how.much,
    at: [how.side * 2, 1.5, 1],
    inside: how.inside ? 0.8 : 0,
    off: how.off,
  })
}
function download() {
  const list = larder?.shelf.manifest() ?? []
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(list, null, 1)], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'organic-orchestra.json'
  link.click()
  URL.revokeObjectURL(url)
}

function count() {
  if (!larder) return
  const { shelf } = larder
  total.value = shelf.size
  counts.value = Object.fromEntries(
    recipes.map((r) => [r.id, shelf.versions(r.id).length]),
  )
}

onMounted(async () => {
  larder = stockLarder({ share: 1 })
  count()
  const recorded = await larder.ready
  count()
  if (!recorded)
    status.value =
      'The recordings did not arrive, so everything is drawn by hand. Reload to try again.'
})
onBeforeUnmount(() => {
  larder?.close()
  cancelAnimationFrame(frame)
  audition?.dispose()
  void context?.close()
})
</script>

<style scoped>
.orchestra-column {
  display: flex;
  min-height: 0;
  max-height: 34rem;
  flex-direction: column;
  gap: 0.5rem;
  border: 1px solid color-mix(in oklab, currentColor 15%, transparent);
  border-radius: 1rem;
  padding: 0.75rem;
}
.orchestra-list {
  display: grid;
  min-height: 0;
  flex: 1;
  gap: 0.35rem;
  align-content: start;
  overflow-y: auto;
}
@media (min-width: 1280px) {
  .orchestra-column {
    max-height: none;
  }
}
</style>
