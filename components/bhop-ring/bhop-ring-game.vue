<template>
  <section
    ref="stage"
    class="relative min-h-0 w-full flex-1 select-none overflow-hidden rounded-2xl bg-neutral"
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
      class="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 text-white drop-shadow"
      data-testid="bhop-hud"
    >
      <div class="flex items-start justify-between gap-2">
        <div>
          <p class="text-2xl font-black leading-none">Round {{ round }}</p>
          <p class="text-sm font-bold">{{ score.toLocaleString() }} points</p>
          <p
            class="mt-1 flex gap-1"
            role="img"
            :aria-label="`${hud.hearts} of ${HEART_LIST.length} hearts`"
          >
            <Icon
              v-for="heart in HEART_LIST"
              :key="heart"
              name="kind-icon:heart"
              class="size-6"
              :class="heart <= hud.hearts ? 'text-error' : 'opacity-25'"
            />
          </p>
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
        <p class="text-sm font-bold">
          {{ hud.seconds.toFixed(1) }}s<br />
          {{ Math.ceil(hud.toMiddle) }}m to go
        </p>
        <p class="text-center">
          <span
            class="block text-5xl font-black tabular-nums leading-none"
            data-testid="bhop-speed"
            >{{ hud.speed.toFixed(0) }}</span
          >
          <span class="text-xs font-bold uppercase">speed</span>
        </p>
        <p class="w-20 text-right text-sm font-bold">
          <template v-if="hud.chain > 1">{{ hud.chain }} hops</template>
        </p>
      </div>
    </div>
    <div
      v-if="hud.safe && screen === 'playing'"
      class="pointer-events-none absolute inset-0 border-8 border-error/70"
    />

    <button
      v-if="screen === 'playing' && touch"
      type="button"
      class="btn btn-circle btn-sm absolute left-1/2 top-3 -translate-x-1/2"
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
        <span class="block text-3xl font-black">Get to the light</span>
        <span class="mt-2 block text-sm">{{ controlsLine }}</span>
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
          v-if="screen === 'over' && !practice && score > 0 && !submitted"
          class="flex shrink-0 items-center justify-center gap-2"
          @submit.prevent="submit"
        >
          <label class="text-sm font-bold" for="bhop-initials">Initials</label>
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
            @click="go"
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
            v-if="screen !== 'paused'"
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
            v-if="screen !== 'title'"
            type="button"
            class="btn btn-ghost"
            @click="showTitle"
          >
            Title
          </button>
          <NuxtLink
            v-if="store.canManage"
            to="/admin/bhop-ring"
            class="btn btn-ghost"
            data-testid="bhop-admin-link"
          >
            Workshop
          </NuxtLink>
        </div>

        <div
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

        <div class="kr-scroll min-h-0 flex-1 overflow-y-auto">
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
                v-if="portraits[kind]"
                :src="portraits[kind]"
                alt=""
                class="mx-auto h-24 w-full rounded-xl object-cover"
                :class="met(kind) ? '' : 'brightness-0 opacity-40'"
              />
              <strong class="block text-sm">
                {{ met(kind) ? ENEMIES[kind].name : 'Not met yet' }}
              </strong>
              <template v-if="met(kind)">{{ ENEMIES[kind].tip }}</template>
            </li>
          </ul>
          <ol v-else class="list-decimal space-y-1 pl-5 text-sm">
            <li>
              Start at the edge of the ring. Reach the light in the middle.
            </li>
            <li>
              Hold the hop control so you never touch the ground for long. The
              ground slows you down.
            </li>
            <li>
              In the air, turn left while strafing left, then right while
              strafing right. Every smooth turn adds speed.
            </li>
            <li>
              When you get there, pick one of three enemies. It joins every
              round after that.
            </li>
            <li>You have three hearts. Every fourth round gives one back.</li>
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
        class="w-full max-w-4xl"
        question="Which one hunts you next?"
        :choices="choices"
        :deal-key="`${run.seed}-${round}`"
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
          points<template v-if="run.result.healed">, +1 heart</template>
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
import { BhopRun, MAX_HEARTS, type RunEvent } from '~/utils/bhopRing/run'
import { BHOP_GAME, HEART_LIST } from '~/utils/bhopRing/save'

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
  practice?: { roster: EnemyKind[]; round: number } | null
}>()

const store = useBhopRingStore()
const arcade = useArcadeStore()

const canvas = ref<HTMLCanvasElement | null>(null)
const radar = ref<HTMLCanvasElement | null>(null)
const screen = ref<Screen>('title')
const panel = ref<(typeof PANELS)[number]['id']>('how')
const run = shallowRef<BhopRun | null>(null)
const portraits = ref<Partial<Record<EnemyKind, string>>>({})
const failure = ref('')
const touch = ref(false)
const deviceCalm = ref(false)
const initials = ref('')
const ready = ref(false)
const sending = ref(false)
const submitted = ref(false)
const hud = ref<Hud>({
  speed: 0,
  seconds: 0,
  chain: 0,
  hearts: MAX_HEARTS,
  toMiddle: 0,
  safe: false,
})
let game: RingGame | null = null
let closed = false

const options = computed<GameOptions>(() => ({
  ...store.settings,
  easyStrafe: store.settings.easyStrafe ?? touch.value,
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
const heading = computed(() => {
  if (screen.value === 'paused') return 'Paused'
  if (screen.value === 'title') return 'Bhop Ring'
  return props.practice && run.value?.phase !== 'over'
    ? 'Cleared'
    : 'Caught in the dust'
})
const line = computed(() => {
  if (screen.value === 'title')
    return props.practice
      ? 'Test round. Nothing is saved or scored.'
      : 'Reach the middle. Then choose what hunts you.'
  if (screen.value === 'paused') return `Round ${round.value}`
  const last = run.value?.lastHit
  const reached = `Round ${round.value}, ${score.value.toLocaleString()} points.`
  if (run.value?.phase !== 'over' || !last) return reached
  return `${reached} ${ENEMIES[last].name} got you. ${ENEMIES[last].tip}`
})
const choices = computed<KrHandChoice[]>(() =>
  (run.value?.offers ?? []).map((kind, index) => {
    const enemy = ENEMIES[kind]
    const owned = run.value!.roster.filter((entry) => entry === kind).length
    return {
      id: kind,
      label: enemy.name,
      chip: `Threat ${enemy.threat}`,
      hint: enemy.does,
      details: [enemy.tip],
      badge: owned ? `Have ${owned}` : undefined,
      shortcut: String(index + 1),
      image: portraits.value[kind] ?? null,
      icon: enemy.glyph,
    }
  }),
)

function show(next: BhopRun) {
  run.value = next
  submitted.value = false
  game?.load(next)
  screen.value = next.phase === 'draft' ? 'draft' : 'ready'
}

function newRun() {
  const seed = Math.floor(Math.random() * 0xffffffff)
  if (props.practice) {
    show(
      new BhopRun(seed, {
        version: 1,
        seed,
        round: props.practice.round,
        hearts: MAX_HEARTS,
        score: 0,
        roster: props.practice.roster,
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
  screen.value = 'title'
}

function pick(id: string) {
  const current = run.value
  if (!current || !isEnemyKind(id) || !current.pick(id)) return
  store.enemyDrafted(current, id)
  game?.playPick()
  game?.load(current)
  triggerRef(run)
  screen.value = 'ready'
}

function onEvent(event: RunEvent) {
  const current = run.value
  if (!current || (event !== 'clear' && event !== 'over')) return
  if (props.practice) screen.value = 'over'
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
  if (!run.value || sending.value) return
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
  screen.value = 'title'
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
  initials.value = arcade.savedInitials
  const [{ RingGame }, { paintPortraits }] = await Promise.all([
    import('~/utils/bhopRing/game'),
    import('~/utils/bhopRing/view'),
    store.open(),
  ])
  if (closed || !canvas.value || !radar.value) return
  try {
    portraits.value = paintPortraits(ENEMY_KINDS)
    game = new RingGame({
      canvas: canvas.value,
      radar: radar.value,
      options: () => options.value,
      onHud: (next) => (hud.value = next),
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
  game?.close()
  store.close()
})

defineExpose({ openHelp: () => (panel.value = 'how') })
</script>
