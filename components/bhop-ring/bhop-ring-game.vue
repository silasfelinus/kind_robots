<template>
  <Teleport to="body" :disabled="!filling">
    <section
      ref="stage"
      class="bhop-stage select-none overflow-hidden bg-neutral"
      :class="
        filling
          ? 'fixed inset-0 z-40'
          : 'relative min-h-0 w-full flex-1 rounded-2xl'
      "
      data-testid="bhop-ring"
      :data-screen="screen"
    >
      <canvas
        ref="canvas"
        class="absolute inset-0 size-full touch-none"
        aria-label="Bhop Ring arena"
      />

      <div
        v-show="screen !== 'title'"
        class="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 text-white"
        data-testid="bhop-hud"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="rounded-xl bg-black/55 px-3 py-2">
            <div v-if="lesson" aria-live="polite" aria-atomic="true">
              <p class="text-sm font-bold">
                Practice · {{ lessonCard.number }}/4
              </p>
              <p class="bhop-big text-xl leading-none">
                {{ lessonCard.title }}
              </p>
              <p class="mt-1 max-w-52 text-xs sm:max-w-64 sm:text-sm">
                {{ lessonCard.hint }}
              </p>
            </div>
            <template v-else>
              <p class="bhop-big text-2xl leading-none">Round {{ round }}</p>
              <p class="text-sm font-bold">
                {{ score.toLocaleString() }} points
              </p>
            </template>
          </div>
          <canvas
            ref="radar"
            width="140"
            height="140"
            class="size-24 sm:size-32"
            aria-hidden="true"
          />
        </div>
        <div class="flex items-end justify-between gap-2">
          <p class="rounded-xl bg-black/55 px-3 py-2 text-sm font-bold">
            {{ hud.seconds.toFixed(1) }}s<br />
            {{ Math.ceil(hud.toStop) }}m to the middle
          </p>
          <p class="rounded-xl bg-black/55 px-4 py-2 text-center">
            <span
              class="bhop-big block text-6xl tabular-nums leading-none"
              data-testid="bhop-speed"
              >{{ hud.speed.toFixed(0) }}</span
            >
            <span class="text-xs font-bold uppercase">speed</span>
          </p>
          <p class="w-20 text-right text-sm font-bold">
            <span
              v-if="hud.chain > 1"
              class="inline-block rounded-xl bg-black/55 px-3 py-2"
              >{{ hud.chain }} hops</span
            >
          </p>
        </div>
      </div>

      <button
        v-if="screen === 'playing' && touch"
        type="button"
        class="btn btn-circle btn-sm absolute"
        :class="lesson ? 'right-3 top-28' : 'left-1/2 top-3 -translate-x-1/2'"
        aria-label="Pause"
        @click="pause"
      >
        <Icon name="kind-icon:pause" class="size-4" />
      </button>

      <button
        v-if="screen === 'ready'"
        type="button"
        class="absolute inset-0 grid place-items-center bg-black/25 p-4 text-white"
        data-testid="bhop-go"
        @click="go"
      >
        <span class="max-w-md rounded-2xl bg-black/70 p-5 text-center">
          <span class="block text-3xl font-black">{{
            lesson ? 'Learn to bunny-hop' : 'Get to the light in the middle'
          }}</span>
          <span
            v-if="run?.grew"
            class="mt-1 block font-bold text-warning"
            data-testid="bhop-grew"
          >
            The ring got bigger: {{ run.arena }}m to the middle
          </span>
          <span class="mt-2 block text-sm">{{
            lesson ? lessonCard.hint : controlsLine
          }}</span>
          <span class="btn btn-primary mt-4">
            {{ touch ? 'Tap to go' : 'Click or press Space to go' }}
          </span>
        </span>
      </button>

      <div
        v-if="screen === 'title' || screen === 'paused' || screen === 'over'"
        class="absolute inset-0 flex items-center justify-center bg-black/45 p-3"
      >
        <div
          class="flex max-h-full w-full max-w-2xl flex-col gap-3 rounded-2xl border border-base-300 bg-base-100/95 p-4 text-base-content"
        >
          <header class="shrink-0 text-center">
            <h1 class="text-3xl font-black sm:text-4xl">{{ heading }}</h1>
            <p class="text-sm" data-testid="bhop-line">{{ line }}</p>
          </header>

          <form
            v-if="
              screen === 'over' &&
              !practice &&
              !lesson &&
              score > 0 &&
              !submitted
            "
            class="flex shrink-0 items-center justify-center gap-2"
            @submit.prevent="submit"
          >
            <label class="text-sm font-bold" for="bhop-initials"
              >Initials</label
            >
            <input
              id="bhop-initials"
              v-model="initials"
              class="input input-sm w-20 text-center font-mono uppercase"
              maxlength="3"
              autocomplete="off"
              data-testid="bhop-initials"
            />
            <button
              type="submit"
              class="btn btn-primary btn-sm"
              :disabled="sending || !isAllowedInitials(initials)"
            >
              Post score
            </button>
          </form>

          <div class="flex shrink-0 flex-wrap justify-center gap-2">
            <button
              v-if="screen === 'paused'"
              type="button"
              class="btn btn-primary"
              data-testid="bhop-resume"
              @click="resume"
            >
              Resume
            </button>
            <button
              v-if="screen === 'title' && store.savedRun"
              type="button"
              class="btn btn-primary"
              data-testid="bhop-continue"
              :disabled="!ready"
              @click="continueRun"
            >
              Continue round {{ store.savedRun.round }}
            </button>
            <button
              v-if="screen !== 'paused' && !lesson"
              type="button"
              class="btn"
              :class="store.savedRun ? 'btn-outline' : 'btn-primary'"
              data-testid="bhop-new"
              :disabled="!ready"
              @click="newRun"
            >
              {{ !ready ? 'Loading' : practice ? 'Start test' : 'New run' }}
            </button>
            <button
              v-if="(screen === 'title' && !practice) || lesson"
              type="button"
              class="btn btn-outline"
              data-testid="bhop-practice"
              :disabled="!ready"
              @click="startPractice"
            >
              {{ lesson ? 'Restart practice' : 'Practice controls' }}
            </button>
            <button
              v-if="screen !== 'title'"
              type="button"
              class="btn btn-ghost"
              @click="showTitle"
            >
              Title
            </button>
            <NuxtLink
              v-if="screen === 'title' && store.canManage"
              to="/admin/bhop-ring"
              class="btn btn-ghost"
              data-testid="bhop-admin-link"
            >
              Workshop
            </NuxtLink>
          </div>

          <div
            v-if="!lesson"
            role="tablist"
            aria-label="Bhop Ring pages"
            class="flex shrink-0 flex-wrap justify-center gap-1"
          >
            <button
              v-for="entry in PANELS"
              :key="entry.id"
              type="button"
              role="tab"
              class="btn btn-xs sm:btn-sm"
              :class="panel === entry.id ? 'btn-secondary' : 'btn-ghost'"
              :aria-selected="panel === entry.id"
              @click="panel = entry.id"
            >
              {{ entry.label }}
            </button>
          </div>

          <div v-if="!lesson" class="kr-scroll min-h-0 flex-1 overflow-y-auto">
            <bhop-ring-settings
              v-if="panel === 'settings'"
              :touch="touch"
              @reset="reset"
            />
            <bhop-ring-scores v-else-if="panel === 'scores'" />
            <game-achievement-strip
              v-else-if="panel === 'achievements'"
              :game="BHOP_GAME"
              layout="icons"
            />
            <kr-quest-board v-else-if="panel === 'quests'" :game="BHOP_GAME" />
            <ul
              v-else-if="panel === 'enemies'"
              class="grid grid-cols-2 gap-2 sm:grid-cols-4"
            >
              <li
                v-for="kind in ENEMY_KINDS"
                :key="kind"
                class="rounded-2xl border border-base-300 p-2 text-center text-xs"
              >
                <img
                  v-if="met(kind) && portraits[kind]"
                  :src="portraits[kind]"
                  alt=""
                  class="mx-auto h-24 w-full rounded-xl object-cover"
                />
                <span
                  v-else
                  class="grid h-24 place-items-center rounded-xl bg-base-300 text-4xl font-black"
                  aria-hidden="true"
                  >?</span
                >
                <strong class="block text-sm">
                  {{ met(kind) ? ENEMIES[kind].name : 'Not met yet' }}
                </strong>
                <template v-if="met(kind)">{{ ENEMIES[kind].tip }}</template>
              </li>
            </ul>
            <ol v-else class="list-decimal space-y-1 pl-5 text-sm">
              <li>
                Get to the light in the middle. The whole ring is open from the
                start.
              </li>
              <li>
                Hold the hop control so you never touch the ground for long. The
                ground slows you down.
              </li>
              <li>
                In the air, turn left while strafing left, then right while
                strafing right. Every smooth turn adds speed. For a sharp turn,
                look hard to one side and your path swings around.
              </li>
              <li>
                When you get there, pick one of three enemies. It joins every
                round after that. Walls stop you, everything else hurts. Many of
                them can follow you into the sky.
              </li>
              <li>
                After every second round, pick an assist too, like jump orbs or
                a bubble shield. Green things help you.
              </li>
              <li>One hit ends the run, unless you have a bubble shield.</li>
            </ol>
          </div>
        </div>
      </div>

      <div
        v-if="screen === 'draft' && run"
        class="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 p-2 text-white"
        data-testid="bhop-draft"
      >
        <kr-choice-hand
          class="bhop-hand w-full"
          :question="
            run.phase === 'assist'
              ? 'Now pick some help'
              : 'Which one hunts you next?'
          "
          :choices="choices"
          :deal-key="`${run.seed}-${round}-${run.phase}`"
          :animate="!options.calm"
          testid-prefix="bhop-draft"
          @play="(choice) => pick(choice.id)"
        />
        <p class="text-center text-sm font-bold sm:text-base">
          Round {{ run.result?.round ?? round }} cleared
          <template v-if="run.result">
            in {{ run.result.seconds.toFixed(1) }}s, +{{
              run.result.total.toLocaleString()
            }}
            points
          </template>
        </p>
      </div>

      <p
        v-if="failure"
        class="absolute inset-0 grid place-items-center bg-neutral p-6 text-center text-neutral-content"
        role="alert"
      >
        {{ failure }}
      </p>
    </section>
  </Teleport>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  triggerRef,
  watch,
} from 'vue'
import type { KrHandChoice } from '~/components/narrative/kr-choice-hand.vue'
import {
  ASSISTS,
  ASSIST_KINDS,
  isAssistKind,
  type AssistKind,
} from '~/utils/bhopRing/assists'
import { useArcadeStore } from '~/stores/arcadeStore'
import { useBhopRingStore } from '~/stores/bhopRingStore'
import { isAllowedInitials } from '~/utils/arcade/initials'
import {
  ENEMIES,
  ENEMY_KINDS,
  isEnemyKind,
  type EnemyKind,
} from '~/utils/bhopRing/enemies'
import type { GameOptions, Hud, RingGame } from '~/utils/bhopRing/game'
import { BhopRun, type RunEvent } from '~/utils/bhopRing/run'
import type { Portraits } from '~/utils/bhopRing/view'
import { BHOP_GAME } from '~/utils/bhopRing/save'
import {
  advancePractice,
  PRACTICE_HOP_CHAIN,
  PRACTICE_RUN_SPEED,
  PRACTICE_STRAFE_SPEED,
  PracticeRun,
  type PracticeStep,
} from '~/utils/bhopRing/practice'

type Screen = 'title' | 'ready' | 'playing' | 'paused' | 'draft' | 'over'

const PANELS = [
  { id: 'how', label: 'How to play' },
  { id: 'scores', label: 'Leaderboard' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'quests', label: 'Quests' },
  { id: 'enemies', label: 'Enemies' },
  { id: 'settings', label: 'Settings' },
] as const

const props = defineProps<{
  /** Test these enemies: nothing is saved, scored or awarded. */
  practice?: {
    roster: EnemyKind[]
    assists: AssistKind[]
    round: number
  } | null
}>()

const store = useBhopRingStore()
const arcade = useArcadeStore()

const canvas = ref<HTMLCanvasElement | null>(null)
const radar = ref<HTMLCanvasElement | null>(null)
const screen = ref<Screen>('title')
const panel = ref<(typeof PANELS)[number]['id']>('how')
const run = shallowRef<BhopRun | null>(null)
const portraits = ref<Portraits>({})
const failure = ref('')
const touch = ref(false)
const deviceCalm = ref(false)
const initials = ref('')
const ready = ref(false)
const sending = ref(false)
const submitted = ref(false)
const lesson = ref<PracticeStep | null>(null)
const lessonPassed = ref(false)
const hud = ref<Hud>({
  speed: 0,
  seconds: 0,
  chain: 0,
  toStop: 0,
  blocked: 0,
})
let game: RingGame | null = null
let closed = false
let madeFullScreen = false

const options = computed<GameOptions>(() => ({
  ...store.settings,
  easyStrafe:
    lesson.value && touch.value
      ? true
      : (store.settings.easyStrafe ?? touch.value),
  calm: store.settings.calm ?? deviceCalm.value,
}))
const round = computed(() => run.value?.round ?? 1)
const score = computed(() => run.value?.score ?? 0)
const met = (kind: EnemyKind) => store.progress.met.includes(kind)

const controlsLine = computed(() =>
  touch.value
    ? 'Hold a finger down to hop. Drag it left and right to turn and gain speed.'
    : options.value.easyStrafe
      ? 'W to run, hold Space to hop, swing the mouse left and right to gain speed.'
      : 'W to run, hold Space to hop. In the air: A while turning left, D while turning right.',
)
const lessonCard = computed(() => {
  switch (lesson.value) {
    case 'hop':
      return {
        number: 2,
        title: 'Chain two hops',
        hint: touch.value
          ? `Keep your finger down for ${PRACTICE_HOP_CHAIN} hops in a row.`
          : `Keep moving and hold Space for ${PRACTICE_HOP_CHAIN} hops in a row.`,
      }
    case 'strafe':
      return {
        number: 3,
        title: 'Gain speed in the air',
        hint: touch.value
          ? `Keep hopping and drag gently side to side. Reach ${PRACTICE_STRAFE_SPEED} speed.`
          : options.value.easyStrafe
            ? `Hold Space and turn gently with ← and →. Reach ${PRACTICE_STRAFE_SPEED} speed.`
            : `Hold Space. Turn left with A + ←, then right with D + →. Reach ${PRACTICE_STRAFE_SPEED} speed.`,
      }
    case 'finish':
      return {
        number: 4,
        title: 'Reach the light',
        hint: 'Look toward the middle and steer to the light.',
      }
    default:
      return {
        number: 1,
        title: 'Build speed',
        hint: touch.value
          ? `Hold a finger on the arena to move. Reach ${PRACTICE_RUN_SPEED} speed.`
          : `Hold W or ↑ to run. Reach ${PRACTICE_RUN_SPEED} speed.`,
      }
  }
})
const heading = computed(() => {
  if (screen.value === 'paused') return 'Paused'
  if (screen.value === 'title') return 'Bhop Ring'
  if (lesson.value)
    return lessonPassed.value ? 'Practice complete' : 'You reached the light'
  return props.practice && run.value?.phase !== 'over' ? 'Cleared' : 'Caught'
})
const line = computed(() => {
  if (screen.value === 'title')
    return props.practice
      ? 'Test round. Nothing is saved or scored.'
      : 'Reach the middle, choose what hunts you.'
  if (lesson.value) {
    if (screen.value === 'paused') return lessonCard.value.hint
    return lessonPassed.value
      ? 'You chained hops, gained speed in the air, and reached the middle. Nothing was scored or saved.'
      : 'Try again and complete the speed and hop steps before reaching the middle.'
  }
  if (screen.value === 'paused') {
    const { blocked } = hud.value
    return blocked
      ? `Round ${round.value}. Ignored ${blocked} false mouse jumps.`
      : `Round ${round.value}`
  }
  const last = run.value?.lastHit
  const reached = `Round ${round.value}, ${score.value.toLocaleString()} points.`
  if (run.value?.phase !== 'over' || !last) return reached
  return `${reached} ${ENEMIES[last].name} got you. ${ENEMIES[last].tip}`
})
const assistChoices = computed<KrHandChoice[]>(() =>
  (run.value?.assistOffers ?? []).map((kind, index) => {
    const assist = ASSISTS[kind]
    const owned = run.value!.assists.filter((entry) => entry === kind).length
    return {
      id: kind,
      label: assist.name,
      chip: 'Helps you',
      hint: assist.does,
      details: [assist.tip],
      badge: owned ? `Have ${owned}` : undefined,
      shortcut: String(index + 1),
      image: portraits.value[kind] ?? null,
      icon: assist.glyph,
    }
  }),
)
const enemyChoices = computed<KrHandChoice[]>(() =>
  (run.value?.offers ?? []).map((kind, index) => {
    const enemy = ENEMIES[kind]
    const owned = run.value!.roster.filter((entry) => entry === kind).length
    return {
      id: kind,
      label: enemy.name,
      chip: enemy.type,
      hint: enemy.does,
      details: [enemy.tip],
      badge: owned ? `Have ${owned}` : undefined,
      shortcut: String(index + 1),
      image: portraits.value[kind] ?? null,
      icon: enemy.glyph,
    }
  }),
)

const choices = computed(() =>
  run.value?.phase === 'assist' ? assistChoices.value : enemyChoices.value,
)

/**
 * Playing covers the whole window, even where a browser has no full screen. The
 * site header would sit on top, so the stage moves to the body meanwhile.
 */
const filling = computed(
  () => store.settings.fullScreen && screen.value !== 'title',
)

/** Only a click, tap or key press may do this. */
async function enterFullScreen() {
  const page = document.documentElement
  if (!store.settings.fullScreen || document.fullscreenElement) return false
  if (!page.requestFullscreen) return false
  try {
    await page.requestFullscreen({ navigationUI: 'hide' })
    madeFullScreen = true
    return true
  } catch {
    return false
  }
}

function leaveFullScreen() {
  if (madeFullScreen && document.fullscreenElement)
    void document.exitFullscreen().catch(() => {})
  madeFullScreen = false
}

function onFullScreenChange() {
  if (document.fullscreenElement) return
  madeFullScreen = false
  if (screen.value === 'playing') pause()
}

/** The screen changes size on the way in, so ask for one more click first. */
async function resume() {
  if (await enterFullScreen()) screen.value = 'ready'
  else go()
}

function show(next: BhopRun) {
  void enterFullScreen()
  run.value = next
  submitted.value = false
  game?.load(next)
  screen.value = next.phase === 'ready' ? 'ready' : 'draft'
}

function startPractice() {
  if (props.practice || !ready.value) return
  lesson.value = 'run'
  lessonPassed.value = false
  show(new PracticeRun())
}

function newRun() {
  const seed = Math.floor(Math.random() * 0xffffffff)
  if (props.practice) {
    show(
      new BhopRun(seed, {
        version: 2,
        seed,
        round: props.practice.round,
        score: 0,
        roster: props.practice.roster,
        assists: props.practice.assists,
        drafting: false,
      }),
    )
    return
  }
  const next = new BhopRun(seed)
  store.startRun(next)
  show(next)
}

function continueRun() {
  if (store.savedRun) show(new BhopRun(store.savedRun.seed, store.savedRun))
}

function go() {
  if (screen.value !== 'ready' && screen.value !== 'paused') return
  screen.value = 'playing'
  game?.play(!touch.value)
}

function pause() {
  game?.pause()
  screen.value = 'paused'
}

function showTitle() {
  leaveFullScreen()
  lesson.value = null
  screen.value = 'title'
}

function pick(id: string) {
  const current = run.value
  if (!current) return
  if (isEnemyKind(id) && current.pick(id)) store.enemyDrafted(current, id)
  else if (isAssistKind(id) && current.pickAssist(id)) store.keepRun(current)
  else return
  game?.playPick()
  if (current.phase === 'assist') {
    triggerRef(run)
    return
  }
  game?.load(current)
  triggerRef(run)
  screen.value = 'ready'
}

function onEvent(event: RunEvent) {
  const current = run.value
  if (!current || (event !== 'clear' && event !== 'over')) return
  if (lesson.value) {
    lessonPassed.value = event === 'clear' && lesson.value === 'finish'
    screen.value = 'over'
  } else if (props.practice) screen.value = 'over'
  else if (event === 'clear') {
    store.roundCleared(current)
    screen.value = 'draft'
  } else {
    store.keepRun(current)
    panel.value = 'scores'
    screen.value = 'over'
  }
  triggerRef(run)
}

async function submit() {
  if (lesson.value || props.practice || !run.value || sending.value) return
  sending.value = true
  try {
    const name = initials.value.toUpperCase()
    arcade.rememberInitials(name)
    await arcade.submitScore({
      game: BHOP_GAME,
      initials: name,
      score: run.value.score,
      level: run.value.round,
    })
    submitted.value = true
  } finally {
    sending.value = false
  }
}

function reset() {
  store.resetProgress()
  run.value = null
  showTitle()
}

function onKey(event: KeyboardEvent) {
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
  if (screen.value === 'draft') {
    const choice = choices.value[Number(event.key) - 1]
    if (choice) pick(choice.id)
  } else if (screen.value === 'ready' && event.code === 'Space') {
    event.preventDefault()
    go()
  }
}

onMounted(async () => {
  touch.value = window.matchMedia('(pointer: coarse)').matches
  deviceCalm.value = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  ).matches
  window.addEventListener('keydown', onKey)
  document.addEventListener('fullscreenchange', onFullScreenChange)
  initials.value = arcade.savedInitials
  const [{ RingGame }, { paintPortraits }] = await Promise.all([
    import('~/utils/bhopRing/game'),
    import('~/utils/bhopRing/view'),
    store.open(),
  ])
  if (closed || !canvas.value || !radar.value) return
  try {
    portraits.value = paintPortraits([...ENEMY_KINDS, ...ASSIST_KINDS])
    game = new RingGame({
      canvas: canvas.value,
      radar: radar.value,
      options: () => options.value,
      onHud: (next) => {
        hud.value = next
        if (lesson.value && screen.value === 'playing')
          lesson.value = advancePractice(lesson.value, next)
      },
      onEvent,
      onPause: () => (screen.value = 'paused'),
    })
    game.setTouch(touch.value)
    game.load(new BhopRun(1))
    ready.value = true
  } catch (error) {
    console.error('[bhop-ring] could not start', error)
    failure.value =
      'Bhop Ring could not start. It needs 3D graphics (WebGL), so check that your browser has them turned on.'
  }
})

watch(options, () => game?.applyOptions())

onBeforeUnmount(() => {
  closed = true
  window.removeEventListener('keydown', onKey)
  document.removeEventListener('fullscreenchange', onFullScreenChange)
  leaveFullScreen()
  game?.close()
  store.close()
})

defineExpose({ openHelp: () => (panel.value = 'how') })
</script>

<style>
@font-face {
  font-family: 'Russo One';
  src: url('/bhop-ring/fonts/russo-one-latin-400-normal.woff2') format('woff2');
  font-display: swap;
}
@font-face {
  font-family: 'Chakra Petch';
  src: url('/bhop-ring/fonts/chakra-petch-latin-600-normal.woff2')
    format('woff2');
  font-weight: 400 600;
  font-display: swap;
}
@font-face {
  font-family: 'Chakra Petch';
  src: url('/bhop-ring/fonts/chakra-petch-latin-700-normal.woff2')
    format('woff2');
  font-weight: 700 900;
  font-display: swap;
}
</style>

<style scoped>
.bhop-stage,
.bhop-stage :deep(:is(button, input, p, a)) {
  font-family: 'Chakra Petch', system-ui, sans-serif;
}
.bhop-stage :deep(:is(h1, .bhop-big, .krh-question, .krh-title strong)) {
  font-family: 'Russo One', 'Chakra Petch', system-ui, sans-serif;
  font-weight: 400;
}
.bhop-hand {
  --hand-card-max: 21rem;
  --hand-card-cqw: 44cqw;
  --hand-card-vh: 40vh;
  --hand-focus-scale: 1.06;
  --hand-text-scale: 1.15;
  --hand-accent: #ffd400;
  --hand-band: #120a26;
  --hand-band-ink: #ffffff;
}
.bhop-hand :deep(.krh-question) {
  font-size: clamp(1.1rem, 3.5vw, 2.25rem);
  letter-spacing: 0.04em;
  margin-bottom: 1.75rem;
  text-align: center;
  white-space: normal;
}
.bhop-hand :deep(.krh-front) {
  border-width: 3px;
  border-radius: 1rem;
}
@media (max-width: 639px) and (min-height: 640px) {
  .bhop-stage .bhop-hand {
    --card-w: min(41vw, 20vh);
    --hand-text-scale: 1.5;
  }
  .bhop-hand :deep(.krh-fan) {
    flex-wrap: wrap;
    height: auto;
    gap: 0.75rem 0;
    padding-inline: 0;
  }
  .bhop-hand :deep(.krh-detail) {
    display: none;
  }
  .bhop-hand :deep(.krh-card) {
    --rot: 0deg;
  }
}
@media (min-width: 640px) {
  .bhop-hand {
    --hand-text-scale: 1.7;
  }
}
@media (min-width: 1024px) {
  .bhop-hand {
    --hand-text-scale: 2.1;
  }
}
</style>
