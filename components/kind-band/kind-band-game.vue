<template>
  <section
    ref="root"
    class="kind-band-stage relative min-h-0 overflow-hidden bg-black"
    aria-label="Kind Band hero games"
    data-testid="kind-band-stage"
    @pointerdown="touch"
    @pointerup="lift"
    @pointercancel="lift"
    @pointerleave="lift"
  >
    <canvas
      ref="stage"
      class="absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
    <canvas
      ref="overlay"
      class="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
    <button
      v-for="button in buttons"
      :key="button.id"
      type="button"
      class="kind-band-button absolute"
      :style="{
        left: `${button.x}px`,
        top: `${button.y}px`,
        width: `${button.w}px`,
        height: `${button.h}px`,
      }"
      :aria-label="button.aria ?? button.label"
      :aria-pressed="button.active === undefined ? undefined : button.active"
      :disabled="button.disabled"
      :data-testid="`kind-band-${button.id}`"
      @pointerdown.stop="early(button.id, $event)"
      @pointerenter="game?.setHover(button.id)"
      @pointerleave="game?.setHover('')"
      @focus="game?.setHover(button.id)"
      @blur="game?.setHover('')"
      @click="click(button.id)"
    />
    <p class="sr-only" aria-live="polite">{{ spoken }}</p>
    <input
      ref="picker"
      type="file"
      accept="audio/*,.mp3,.m4a,.ogg,.oga,.wav,.flac"
      class="hidden"
      aria-label="Choose a song from this device"
      @change="opened"
    />
  </section>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { useKindBandStore } from '~/stores/kindBandStore'
import type { KindBandGame, KindBandShow } from '~/utils/kindBand/game'
import type { HeroInstrumentId } from '~/utils/kindBand/hero/instruments'
import type { NamGame } from '~/utils/kindBand/nam/game'
import type { UiButton } from '~/utils/kindBand/ui/layout'

const { instrument = undefined, show = 'hero' } = defineProps<{
  /** Opens with this instrument in hand instead of the last one played. */
  instrument?: HeroInstrumentId
  /** Which show is on. Give the component a key, so another starts afresh. */
  show?: KindBandShow
}>()
const emit = defineEmits<{ visit: [show: KindBandShow] }>()

const store = useKindBandStore()
const root = ref<HTMLElement | null>(null)
const stage = ref<HTMLCanvasElement | null>(null)
const overlay = ref<HTMLCanvasElement | null>(null)
const picker = ref<HTMLInputElement | null>(null)
const buttons = shallowRef<readonly UiButton[]>([])
const game = shallowRef<KindBandGame | NamGame | null>(null)
const spoken = ref('')
let observer: ResizeObserver | undefined
let gone = false

const FACES = [
  '400 20px Limelight',
  '400 20px "Josefin Sans"',
  '700 20px "Josefin Sans"',
]
// A tap that has to land on time cannot wait for the click that follows it.
const ON_PRESS = new Set(['timing-tap', 'unleash', 'breathe'])

function measure() {
  if (!root.value) return
  const { width, height } = root.value.getBoundingClientRect()
  game.value?.resize(
    Math.round(width),
    Math.round(height),
    window.devicePixelRatio || 1,
  )
}
function touch(event: PointerEvent) {
  typing = false
  if (event.button > 0 || !root.value) return
  event.preventDefault()
  game.value?.touch(
    event.clientX - root.value.getBoundingClientRect().left,
    event.timeStamp,
    `finger${event.pointerId}`,
  )
}
const lift = (event: PointerEvent) =>
  game.value?.release(`finger${event.pointerId}`)
const keyUp = (event: KeyboardEvent) => game.value?.release(event.code)
let typing = false
let shownScreen = ''
/** A new screen keeps a keyboard player's place: on its main button. */
function lay(next: readonly UiButton[], screen: string) {
  buttons.value = next
  if (screen === shownScreen) return
  shownScreen = screen
  if (!typing || screen === 'play') return
  void nextTick(() => {
    const main = next.find((button) => button.kind === 'primary') ?? next[0]
    root.value
      ?.querySelector<HTMLElement>(`[data-testid="kind-band-${main?.id}"]`)
      ?.focus({ preventScroll: true })
  })
}
let pressed = ''
const isHeld = (id: string) => id.startsWith('body:')
function early(id: string, event: PointerEvent) {
  typing = false
  pressed = ''
  if (isHeld(id) && game.value && 'hold' in game.value) {
    event.preventDefault()
    game.value.hold(id, `finger${event.pointerId}`)
  }
  if (!ON_PRESS.has(id)) return
  pressed = id
  game.value?.press(id)
}
function click(id: string) {
  if (pressed !== id) game.value?.press(id)
  pressed = ''
}
function key(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (target && target !== document.body && !root.value?.contains(target))
    return
  typing = true
  if (game.value?.key(event)) event.preventDefault()
}
function opened(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file && game.value && 'openRecording' in game.value)
    void game.value.openRecording(file, file.name)
  input.value = ''
}
const pause = () => {
  game.value?.releaseAll()
  game.value?.pause()
}
const hidden = () => {
  if (document.hidden) pause()
}

onMounted(async () => {
  const saved = store.load()
  const [Game] = await Promise.all([
    show === 'nam'
      ? import('~/utils/kindBand/nam/game').then((m) => m.NamGame)
      : import('~/utils/kindBand/game').then((m) => m.KindBandGame),
    ...FACES.map((face) => document.fonts.load(face).catch(() => [])),
  ])
  if (gone || !stage.value || !overlay.value) return
  const running = new Game({
    stage: stage.value,
    overlay: overlay.value,
    saved,
    onButtons: lay,
    onSave: (next) => store.keep(next),
    pickFile: () => picker.value?.click(),
    keepRecording: (recording) => void store.keepRecording(recording),
    forgetRecording: () => void store.forgetRecording(),
    loadSound: store.loadSound,
    announce: (text) => (spoken.value = text),
    visit: (next) => emit('visit', next),
  })
  if (instrument && 'choose' in running) running.choose(instrument)
  game.value = running
  measure()
  observer = new ResizeObserver(measure)
  observer.observe(root.value!)
  window.addEventListener('keydown', key)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', pause)
  document.addEventListener('visibilitychange', hidden)
  await running.open()
  if (!('openRecording' in running)) return
  const kept = await store.loadRecording()
  if (kept && !gone) await running.openRecording(kept.file, kept.name, kept)
})

onBeforeUnmount(() => {
  gone = true
  observer?.disconnect()
  window.removeEventListener('keydown', key)
  window.removeEventListener('keyup', keyUp)
  window.removeEventListener('blur', pause)
  document.removeEventListener('visibilitychange', hidden)
  game.value?.dispose()
})
</script>

<style>
@font-face {
  font-family: Limelight;
  src: url('/kind-band/fonts/limelight-latin-400-normal.woff2') format('woff2');
  font-display: swap;
}
@font-face {
  font-family: 'Josefin Sans';
  src: url('/kind-band/fonts/josefin-sans-latin-400-normal.woff2')
    format('woff2');
  font-weight: 400;
  font-display: swap;
}
@font-face {
  font-family: 'Josefin Sans';
  src: url('/kind-band/fonts/josefin-sans-latin-700-normal.woff2')
    format('woff2');
  font-weight: 700;
  font-display: swap;
}
.kind-band-stage {
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}
.kind-band-button {
  background: transparent;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.kind-band-button:disabled {
  cursor: default;
}
.kind-band-button:focus-visible {
  outline: 3px solid #fff6d8;
  outline-offset: 2px;
}
</style>
