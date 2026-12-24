<template>
  <section
    ref="root"
    class="alien-midwife-ward relative min-h-0 overflow-hidden bg-black"
    aria-label="Alien Midwife"
    data-testid="alien-midwife-ward"
    :data-step="step"
  >
    <canvas
      ref="stage"
      class="absolute inset-0 h-full w-full touch-none outline-none"
      tabindex="0"
      aria-label="The delivery ward. Point near an edge to look round, and click to touch or take."
    />
    <p
      v-if="trouble"
      class="absolute inset-0 grid place-items-center p-6 text-center text-base-100"
      role="alert"
    >
      {{ trouble }}
    </p>
    <template v-if="ready">
      <div class="absolute right-3 top-3 z-10 grid gap-2">
        <button
          v-for="act in side"
          :key="act.word"
          type="button"
          class="alien-midwife-button btn btn-square"
          :class="{ 'alien-midwife-on': act.on }"
          :aria-label="act.label"
          :aria-pressed="act.pressed"
          :title="act.label"
          @click="press(act.run)"
        >
          <svg viewBox="-1.15 -1.15 2.3 2.3" aria-hidden="true">
            <path :d="inkPath(act.word)" />
          </svg>
        </button>
      </div>
      <div
        class="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex flex-col items-center gap-2 px-3"
      >
        <p
          v-if="name"
          class="alien-midwife-name rounded-full px-4 py-1 text-lg font-bold"
          data-testid="alien-midwife-name"
        >
          {{ name }}
        </p>
        <p
          class="alien-midwife-tips max-w-xl rounded-2xl px-4 py-1 text-center text-sm font-semibold"
          aria-live="polite"
        >
          {{ tips }}
        </p>
        <div
          class="pointer-events-auto flex max-w-full flex-wrap justify-center gap-2"
          role="group"
          :aria-label="barLabel"
        >
          <button
            v-for="act in bar"
            :key="act.label"
            type="button"
            class="alien-midwife-button btn h-auto min-h-12 flex-nowrap"
            :class="{ 'alien-midwife-on': act.on }"
            :aria-pressed="act.pressed"
            @click="press(act.run)"
          >
            <svg
              v-if="act.word"
              viewBox="-1.15 -1.15 2.3 2.3"
              aria-hidden="true"
            >
              <path :d="inkPath(act.word)" />
            </svg>
            <span>{{ act.label }}</span>
            <kbd v-if="act.key" class="hidden text-xs opacity-60 md:inline">{{
              act.key
            }}</kbd>
          </button>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useAlienMidwifeStore } from '~/stores/alienMidwifeStore'
import { BARE, Flat } from '~/utils/alienMidwife/flat'
import type { Bare } from '~/utils/alienMidwife/game'
import { Game } from '~/utils/alienMidwife/game'
import { Painter } from '~/utils/alienMidwife/gl'
import type { Word } from '~/utils/alienMidwife/glyphs'
import { inkPath } from '~/utils/alienMidwife/glyphs'
import type { Kept } from '~/utils/alienMidwife/keep'
import { prepareSound, prepareWard } from '~/utils/alienMidwife/prepare'
import { fresh } from '~/utils/alienMidwife/shift'
import { Sound } from '~/utils/alienMidwife/sound'
import type { Tool } from '~/utils/alienMidwife/tools'
import { NAMES } from '~/utils/alienMidwife/tools'

type Act = {
  label: string
  run: () => void
  word?: Word
  key?: string
  on?: boolean
  pressed?: boolean
}
const LOUD = 0.8
const store = useAlienMidwifeStore()
const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLCanvasElement | null>(null)
const ready = ref(false)
const trouble = ref('')
const step = ref('')
const bare = ref<Bare>('tickle')
const loud = ref(true)
const sure = ref(false)
const held = ref<{
  tool: Tool | null
  item: string | null
  setting: number
  blow: boolean
}>({ tool: null, item: null, setting: 0, blow: false })
const greeted = ref(false)
const music = ref(true)
const amok = ref(false)
const asleep = ref(false)
const done = ref(false)

let game: Game | undefined
let flat: Flat | undefined
let painter: Painter | undefined
let sound: Sound | undefined
let context: AudioContext | undefined
let band: ReturnType<typeof prepareSound> | undefined
let kept: Kept = { shift: null, births: 0, sound: true, music: true }
let frame = 0
let before = 0
let saveIn = 0
let told = ''
let gone = false
let doubt: ReturnType<typeof setTimeout> | undefined

const title = (word: string) => word[0]!.toUpperCase() + word.slice(1)
const name = computed(() => {
  const { tool, setting, blow } = held.value
  if (!tool) return ''
  if (tool === 'stimulator') return `${NAMES[tool]} ${'•'.repeat(setting)}`
  if (tool === 'extractoplasm')
    return `${NAMES[tool]} (${blow ? 'blowing' : 'sucking'})`
  return NAMES[tool]
})
const tips = computed(() => {
  const { tool, item } = held.value
  if (done.value)
    return 'Shift over. There is always another patient: press the round arrow.'
  if (tool === 'resonator') return 'Press its bulbs, or 1 to 8.'
  if (tool === 'lullaby')
    return amok.value
      ? 'Click a baby, or close to one.'
      : 'Click to bring it down on something.'
  if (tool === 'extractoplasm' && asleep.value)
    return 'Hold it on whoever is asleep.'
  if (tool) return 'Click or hold to use it.'
  if (item) return 'Click where it should go.'
  return greeted.value
    ? 'Drag or point near an edge to look round. Click to touch or take.'
    : 'Somebody is waving at you. Wave back: click the hand.'
})
const hangUp: Act = {
  label: 'Put it back',
  key: 'Q',
  run: () => game?.putBack(),
}
const barLabel = computed(() =>
  held.value.tool || held.value.item
    ? 'What to do with what you hold'
    : 'What an empty hand does',
)
const bar = computed<Act[]>(() => {
  const { tool, item } = held.value
  if (tool === 'resonator')
    return [
      ...Array.from({ length: 8 }, (_, i) => ({
        label: String(i + 1),
        run: () => game?.play(i + 1),
      })),
      hangUp,
    ]
  if (tool === 'stimulator' || tool === 'extractoplasm')
    return [
      {
        label: tool === 'stimulator' ? 'Change strength' : 'Suck or blow',
        key: 'R',
        run: () => game?.switch_(),
      },
      hangUp,
    ]
  if (tool || item) return [hangUp]
  return BARE.map((word, i) => ({
    label: title(word),
    word,
    key: String(i + 1),
    on: bare.value === word,
    pressed: bare.value === word,
    run: () => flat?.pick(word),
  }))
})
const side = computed<(Act & { word: Word })[]>(() => [
  { label: 'Ask for a hint', word: 'partner', run: () => game?.hint() },
  {
    label: 'Sound',
    word: 'power',
    on: loud.value,
    pressed: loud.value,
    run: hush,
  },
  {
    label: 'Music',
    word: 'sing',
    on: music.value,
    pressed: music.value,
    run: rests,
  },
  {
    label: sure.value
      ? 'Press again to leave this patient and start over'
      : 'Start over with a new patient',
    word: 'again',
    on: sure.value,
    run: again,
  },
])

function press(run: () => void) {
  run()
  stage.value?.focus({ preventScroll: true })
}
function hush() {
  loud.value = kept.sound = !kept.sound
  tune()
  save()
}
function rests() {
  music.value = kept.music = !kept.music
  tune()
  save()
}
function tune() {
  const all = kept.sound ? LOUD : 0
  sound?.volume(kept.music ? all : 0, all)
}
function again() {
  if (!done.value && greeted.value && !sure.value) {
    sure.value = true
    clearTimeout(doubt)
    doubt = setTimeout(() => (sure.value = false), 5000)
    return
  }
  sure.value = false
  if (game?.state.done) kept.births++
  begin(new Game(fresh(kept.births + 1)))
  flat?.home()
  save()
}
function save() {
  const shift = game?.state
  kept.shift = shift && !shift.done ? shift : null
  store.save(kept)
}
function begin(next: Game) {
  game = next
  game.onLeave = () => void navigateTo('/play/arcade')
  if (flat) flat.game = next
}
function tell() {
  if (!game || !flat) return
  const { state, inHand } = game
  const now = [
    flat.bare,
    ...Object.values(inHand),
    state.hello,
    state.done,
    game.shift.step,
    game.amok,
    !!state.asleep,
  ].join()
  if (now === told) return
  told = now
  bare.value = flat.bare
  held.value = { ...inHand }
  greeted.value = !!state.hello
  amok.value = game.amok
  asleep.value = !game.amok && !!state.asleep
  done.value = !!state.done
  step.value = game.shift.step
}
function listen() {
  if (context) {
    if (context.state === 'suspended') void context.resume()
    return
  }
  if (!navigator.userActivation?.hasBeenActive) return
  try {
    context = new AudioContext()
    sound = new Sound(context, { ...band?.fits, shelf: band?.larder.shelf })
    tune()
  } catch {
    sound = undefined
  }
}
function turn(now: number) {
  frame = requestAnimationFrame(turn)
  if (!game || !flat || !painter) return
  const spent = before ? (now - before) / 1000 : 0
  before = now
  const seconds = Math.min(0.05, spent)
  listen()
  const input = flat.step(seconds)
  game.update(seconds, input)
  game.felt.length = 0
  if (sound) sound.update(game, seconds, input.eyes, input.look)
  else game.heard.length = 0
  painter.draw(game.shows, game.air, input.eyes, input.look, flat.fov, spent)
  tell()
  saveIn -= seconds
  if (game.changed && saveIn < 0) {
    game.changed = false
    saveIn = 2
    save()
  }
}
function rest() {
  if (!document.hidden) {
    before = 0
    return
  }
  if (game) save()
  void context?.suspend()
}

onMounted(async () => {
  kept = store.load()
  loud.value = kept.sound
  music.value = kept.music
  band = prepareSound()
  await prepareWard()
  if (gone || !stage.value) return
  try {
    painter = new Painter(stage.value)
  } catch {
    trouble.value =
      'This browser cannot draw the ward: it needs WebGL 2. Any recent Chrome, Safari, Edge or Firefox has it.'
    return
  }
  begin(new Game(kept.shift ?? fresh(kept.births + 1)))
  flat = new Flat(stage.value, game!)
  flat.awake = true
  ready.value = true
  document.addEventListener('visibilitychange', rest)
  frame = requestAnimationFrame(turn)
})

onBeforeUnmount(() => {
  gone = true
  cancelAnimationFrame(frame)
  clearTimeout(doubt)
  document.removeEventListener('visibilitychange', rest)
  if (game) {
    game.putBack()
    save()
  }
  flat?.dispose()
  sound?.dispose()
  band?.larder.close()
  painter?.dispose()
  void context?.close()
})
</script>

<style scoped>
.alien-midwife-ward {
  --ink: #1b0e25;
  --paper: #fff8e6;
  --bile: #ffd02e;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.alien-midwife-button {
  border: 3px solid var(--ink);
  border-radius: 1rem;
  background: var(--paper);
  color: var(--ink);
}
.alien-midwife-on,
.alien-midwife-name {
  background: var(--bile);
}
.alien-midwife-name {
  border: 3px solid var(--ink);
  color: var(--ink);
}
.alien-midwife-tips {
  background: color-mix(in srgb, var(--paper) 90%, transparent);
  color: var(--ink);
}
.alien-midwife-button svg {
  width: 1.7rem;
  height: 1.7rem;
}
.alien-midwife-button path {
  fill: none;
  stroke: currentColor;
  stroke-width: 0.17;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
