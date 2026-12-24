<template>
  <div class="maker-stage">
    <div class="maker-bar" :class="{ 'maker-bar--done': ending }">
      <button type="button" @click="startRun(false)">↻ RESTART</button>
      <button type="button" @click="setPaused(!paused)">
        {{ paused ? '▶ RESUME' : '⏸ PAUSE' }}
      </button>
      <span class="maker-clock">⏱ {{ runTime }} · PB {{ bestTime }}</span>
      <button v-if="canReplay" type="button" @click="startRun(true)">
        ▷ REPLAY
      </button>
    </div>

    <div class="maker-screen">
      <canvas
        ref="canvas"
        width="480"
        height="270"
        role="img"
        aria-label="Playable Save the Plumber custom level"
      />
      <div v-if="ending" class="maker-result kr-scroll" data-result>
        <strong>{{
          ending === 'over'
            ? 'GIVE IT ANOTHER SHOT'
            : newRecord
              ? 'NEW PERSONAL BEST! ★'
              : 'COURSE CLEARED! ★'
        }}</strong>
        <p>TIME {{ runTime }} · PB {{ bestTime }}</p>
        <div class="maker-row">
          <button type="button" @click="startRun(false)">↻ PLAY AGAIN</button>
          <button v-if="canReplay" type="button" @click="startRun(true)">
            ▷ WATCH LAST RUN
          </button>
          <button type="button" @click="emit('edit')">✎ EDIT</button>
        </div>
        <template v-if="ending === 'clear'">
          <p v-if="courses.playing?.mine" class="maker-note">
            {{
              courses.playing.proven
                ? 'This version already has its checked clear.'
                : 'This clear can publish your course.'
            }}
            <button type="button" @click="emit('panel', 'courses')">
              ⌂ OPEN COURSES
            </button>
          </p>
          <template v-if="!user.isGuest">
            <label for="plumber-review-comment">YOUR REVIEW (OPTIONAL)</label>
            <textarea
              id="plumber-review-comment"
              v-model="maker.reviewComment"
              maxlength="500"
              rows="2"
              placeholder="What made this course fun, tricky, or memorable?"
            />
            <div
              class="maker-stars"
              role="group"
              aria-label="Rate this course in Kind Robots"
            >
              <button
                v-for="stars in 5"
                :key="stars"
                type="button"
                :disabled="maker.ratingBusy"
                :aria-label="'Save ' + stars + '-star community rating'"
                :aria-pressed="maker.myRating === stars"
                @click="maker.rate(stars)"
              >
                {{ stars <= maker.myRating ? '★' : '☆' }}
              </button>
            </div>
          </template>
          <p v-else class="maker-note">Sign in to rate this course.</p>
          <button type="button" @click="emit('panel', 'reviews')">
            ★
            {{
              maker.ratingCount
                ? maker.ratingAverage.toFixed(1) +
                  ' · ' +
                  maker.ratingCount +
                  ' REVIEWS'
                : 'PLAYER REVIEWS'
            }}
          </button>
        </template>
      </div>
      <div v-else-if="paused" class="maker-result">
        <strong>PAUSED</strong>
        <p>TIME {{ runTime }} · PB {{ bestTime }}</p>
        <div class="maker-row">
          <button type="button" @click="setPaused(false)">▶ RESUME</button>
          <button type="button" @click="startRun(false)">↻ RESTART</button>
        </div>
      </div>
    </div>

    <div
      v-if="!replaying && !ending"
      class="maker-touch"
      role="group"
      aria-label="Touch game controls"
    >
      <button
        v-for="control in touchControls"
        :key="control.key"
        type="button"
        :aria-label="control.name"
        :data-key="control.key"
        @pointerdown.prevent="touch($event, control.key)"
        @pointerup.prevent="input.setTouch(control.key, false)"
        @pointercancel="input.setTouch(control.key, false)"
        @lostpointercapture="input.setTouch(control.key, false)"
        @contextmenu.prevent
      >
        {{ control.icon }}
      </button>
    </div>
    <p class="maker-keys">
      {{
        replaying
          ? 'REPLAYING YOUR LAST ROUTE'
          : maker.level.space
            ? 'ARROWS AIM · C THRUST · SPACE BRAKE · P PAUSE · R RETRY'
            : 'ARROWS / WASD MOVE · SPACE JUMP · SHIFT RUN · C WRENCH · V SPECIAL · P PAUSE · R RETRY'
      }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useArcadeStore } from '~/stores/arcadeStore'
import {
  useSavePlumberMakerStore,
  type MakerPanel,
} from '~/stores/savePlumberMakerStore'
import { useSavePlumberCourseStore } from '~/stores/savePlumberCourseStore'
import { useSavePlumberStore } from '~/stores/savePlumberStore'
import { useUserStore } from '~/stores/userStore'
import {
  makerId,
  validateMakerLevel,
  type MakerLevel,
} from '~/utils/arcade/games/savePlumberMaker'
import { beginMakerRun } from '~/utils/arcade/games/savePlumberMakerProof'
import {
  MAKER_REPLAY_MAX_FRAMES,
  packMakerReplayFrame,
  unpackMakerReplayFrame,
} from '~/utils/arcade/games/savePlumberMakerReplay'
import { formatMakerTime } from '~/utils/arcade/games/savePlumberMakerTrial'
import type { PlumberRun } from '~/utils/arcade/games/savePlumberPreview'
import { encodePlumberReplay } from '~/utils/arcade/games/savePlumberTrial'
import {
  ArcadeInput,
  readFourButtonPad,
  SAVE_PLUMBER_KEYS,
} from '~/utils/arcade/input'
import { createArcadeSound, type ArcadeSound } from '~/utils/arcade/sound'
import { emptyInput, type ArcadeButton } from '~/utils/arcade/types'

const emit = defineEmits<{
  (event: 'edit'): void
  (event: 'panel', panel: MakerPanel): void
}>()
const maker = useSavePlumberMakerStore()
const courses = useSavePlumberCourseStore()
const arcade = useArcadeStore()
const user = useUserStore()
const plumber = useSavePlumberStore()

const canvas = ref<HTMLCanvasElement | null>(null)
const ending = ref<'' | 'clear' | 'over'>('')
const paused = ref(false)
const replaying = ref(false)
const ticks = ref(0)
const newRecord = ref(false)
/** The last whole run, by the buttons pressed on each tick. */
const lastRun = ref<{
  course: string
  heroine: number
  still: boolean
  frames: number[]
}>()
const canReplay = computed(() => lastRun.value?.course === maker.courseId)
const runTime = computed(() => formatMakerTime(ticks.value))
const bestTime = computed(() =>
  maker.bestFrames === null ? '—' : formatMakerTime(maker.bestFrames),
)
const touchControls = computed<
  { key: ArcadeButton; icon: string; name: string }[]
>(() =>
  maker.level.space
    ? [
        { key: 'left', icon: '◀', name: 'Left' },
        { key: 'right', icon: '▶', name: 'Right' },
        { key: 'up', icon: '▲', name: 'Up' },
        { key: 'down', icon: '▼', name: 'Down' },
        { key: 'x', icon: 'JET', name: 'Air jet' },
        { key: 'a', icon: 'BRAKE', name: 'Brake' },
      ]
    : [
        { key: 'left', icon: '◀', name: 'Left' },
        { key: 'right', icon: '▶', name: 'Right' },
        { key: 'up', icon: '▲', name: 'Up' },
        { key: 'down', icon: '▼', name: 'Down' },
        { key: 'x', icon: 'X', name: 'Wrench' },
        { key: 'y', icon: 'Y', name: 'Special' },
        { key: 'b', icon: 'RUN', name: 'Run' },
        { key: 'a', icon: 'JUMP', name: 'Jump' },
      ],
)

const input = new ArcadeInput(SAVE_PLUMBER_KEYS, readFourButtonPad)
let sound: ArcadeSound | null = null
let level: MakerLevel
let game: PlumberRun | null = null
let heroine = 0
let still = false
let recording: number[] = []
let tooLong = false
let cleared = false
let frame = 0
let before = 0
let owed = 0
const STEP = 1000 / 60

function touch(event: PointerEvent, key: ArcadeButton) {
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  sound?.unlock()
  input.setTouch(key, true)
}

function startRun(again: boolean) {
  try {
    level = validateMakerLevel(maker.level)
  } catch (cause) {
    maker.error =
      cause instanceof Error ? cause.message : 'This course cannot be played.'
    emit('edit')
    return
  }
  replaying.value = again && canReplay.value
  const held = replaying.value ? lastRun.value! : null
  heroine = held?.heroine ?? plumber.seed
  still = held?.still ?? arcade.stillCamera
  game = beginMakerRun(level, heroine, {
    ...(sound ? { sound } : {}),
    stillCamera: still,
    highContrast: arcade.highContrast,
  })
  recording = []
  tooLong = cleared = false
  ticks.value = 0
  newRecord.value = false
  paused.value = false
  ending.value = ''
  before = owed = 0
  input.detach()
  input.attach(window)
  input.clear()
  if (!replaying.value) courses.countStart()
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(tick)
}

/** One tick. After the finish the clock and the recording stop, not the show. */
function step(run: PlumberRun) {
  const pressed = input.poll()
  if (pressed.pressed.start && !replaying.value) return setPaused(true)
  if (cleared) return run.update(emptyInput())
  let bits: number
  if (replaying.value) {
    const next = lastRun.value!.frames[ticks.value]
    if (next === undefined) return finish('over')
    bits = next
  } else {
    pressed.held.start = pressed.pressed.start = false
    bits = packMakerReplayFrame(pressed)
    if (recording.length < MAKER_REPLAY_MAX_FRAMES) recording.push(bits)
    else tooLong = true
  }
  run.update(unpackMakerReplayFrame(bits))
  ticks.value++
  if (run.mode === 'clear') {
    cleared = true
    if (!replaying.value) keepRun()
  }
}

function keepRun() {
  if (tooLong) return
  const course = makerId(level)
  lastRun.value = { course, heroine, still, frames: recording }
  if (!cleared) return
  newRecord.value = maker.recordClearTime(ticks.value)
  void courses.finish({
    course,
    heroine,
    still,
    ticks: ticks.value,
    replay: encodePlumberReplay(recording),
  })
}

function finish(how: 'clear' | 'over') {
  if (how === 'over' && !replaying.value) keepRun()
  replaying.value = false
  ending.value = how
  input.detach()
}

function tick(now: number) {
  const run = game
  const surface = canvas.value?.getContext('2d')
  if (!run || !surface) return
  frame = requestAnimationFrame(tick)
  if (!before) before = now
  owed = paused.value ? 0 : Math.min(100, owed + now - before)
  before = now
  if (paused.value) {
    if (input.poll().pressed.start) setPaused(false)
    return
  }
  while (owed >= STEP && !run.over && !ending.value && !paused.value) {
    owed -= STEP
    step(run)
  }
  run.render(surface)
  if (run.over && !ending.value) finish(cleared ? 'clear' : 'over')
  if (ending.value) cancelAnimationFrame(frame)
}

function setPaused(next: boolean) {
  if (ending.value || !game) return
  paused.value = next
  input.clear()
}

function onKey(event: KeyboardEvent) {
  sound?.unlock()
  if (
    event.repeat ||
    (event.target instanceof HTMLElement &&
      event.target.closest('input, textarea, select'))
  )
    return
  if (event.code === 'KeyR') startRun(false)
  else if (event.code === 'KeyP' || event.code === 'Escape')
    setPaused(!paused.value)
  else return
  event.preventDefault()
}
const rest = () => setPaused(true)
const onHidden = () => {
  if (document.hidden) rest()
}

onMounted(() => {
  sound = createArcadeSound(arcade.muted)
  sound.setVolume(arcade.volume)
  sound.unlock()
  void maker.fetchReviews()
  startRun(false)
  window.addEventListener('keydown', onKey)
  window.addEventListener('blur', rest)
  document.addEventListener('visibilitychange', onHidden)
})
onUnmounted(() => {
  cancelAnimationFrame(frame)
  game = null
  input.detach()
  sound?.dispose()
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('blur', rest)
  document.removeEventListener('visibilitychange', onHidden)
})
</script>

<style scoped>
.maker-stage {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto auto;
  min-width: 0;
  min-height: 0;
  background: #0b1a25;
}
.maker-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.3rem;
  padding: 0.3rem;
  background: #152a38;
}
.maker-clock {
  color: #f9d56e;
  font-size: 0.7rem;
}
button {
  min-height: 2.3rem;
  padding: 0.25rem 0.6rem;
  font: inherit;
  color: #fff7df;
  background: #25495c;
  border: 1px solid #69949f;
  border-radius: 0.45rem;
  cursor: pointer;
}
button:focus-visible,
textarea:focus-visible {
  outline: 3px solid #fff1a8;
  outline-offset: 1px;
}
.maker-screen {
  position: relative;
  display: grid;
  place-items: center;
  min-height: 0;
  container-type: size;
  overflow: hidden;
  background: #111925;
}
.maker-screen canvas {
  width: min(100cqw, 100cqh * 16 / 9);
  aspect-ratio: 16 / 9;
}
.maker-result {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: safe center;
  gap: 0.5rem;
  overflow: auto;
  padding: 0.75rem;
  text-align: center;
  background: #0a1a27e8;
}
.maker-result strong {
  font-size: clamp(1.1rem, 3vw, 2.1rem);
  color: #ffe49c;
}
.maker-result p {
  margin: 0;
}
.maker-result label,
.maker-note {
  font-size: 0.72rem;
  color: #e0e5d1;
}
.maker-result textarea {
  width: min(100%, 24rem);
  padding: 0.45rem;
  font: 500 0.8rem system-ui;
  color: #112d36;
  background: #f6f2df;
  border-radius: 0.5rem;
}
.maker-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.35rem;
}
.maker-stars button {
  padding: 0 0.15rem;
  font-size: clamp(1.5rem, 4vw, 2.3rem);
  color: #ffe08b;
  background: none;
  border: 0;
}
.maker-touch {
  display: none;
  justify-content: center;
  gap: 0.25rem;
  padding: 0.3rem;
  background: #193548;
  touch-action: none;
}
@media (pointer: coarse), (max-width: 760px) {
  .maker-touch {
    display: flex;
  }
  .maker-keys {
    display: none;
  }
}
.maker-touch button {
  flex: 1;
  min-width: 0;
  max-width: 6rem;
  min-height: 3rem;
  padding: 0;
  font-size: 0.75rem;
  color: #fff0ba;
  background: #345c6b;
  touch-action: none;
  user-select: none;
}
.maker-keys {
  margin: 0;
  padding: 0.25rem 0.55rem;
  font-size: 0.68rem;
  text-align: center;
  background: #152a38;
}
@media (max-width: 760px) and (orientation: portrait) {
  .maker-touch {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .maker-touch button {
    max-width: none;
    min-height: 3.6rem;
  }
  .maker-touch button:is([data-key='left'], [data-key='right'], [data-key='b']),
  .maker-touch button[data-key='a'] {
    order: 1;
  }
}
@media (max-height: 570px) {
  .maker-stage {
    position: relative;
    grid-template-rows: minmax(0, 1fr);
  }
  .maker-bar {
    position: absolute;
    z-index: 1;
    top: 0.2rem;
    left: 0.2rem;
    padding: 0;
    background: none;
  }
  .maker-bar--done {
    display: none;
  }
  .maker-bar button {
    min-height: 1.8rem;
  }
  .maker-keys {
    display: none;
  }
  .maker-touch {
    position: absolute;
    inset: auto 0.3rem 0.3rem;
    justify-content: flex-start;
    padding: 0;
    pointer-events: none;
    background: none;
  }
  .maker-touch button {
    flex: 0 1 3.6rem;
    pointer-events: auto;
    opacity: 0.85;
  }
  .maker-touch button[data-key='x'] {
    margin-left: auto;
  }
}
</style>
