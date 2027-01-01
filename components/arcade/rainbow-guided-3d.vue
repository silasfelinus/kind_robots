<template>
  <section
    ref="stage"
    class="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-neutral"
    data-testid="rainbow-guided-3d"
    :data-phase="hud.phase"
    data-camera="first-person"
    tabindex="0"
  >
    <canvas
      ref="canvas"
      class="absolute inset-0 size-full touch-none"
      aria-label="First-person view through the Pinkwake cockpit viewport"
      @pointerdown="onPointer"
      @pointermove="onPointer"
      @pointerup="releasePointer"
      @pointercancel="releasePointer"
    />
    <div
      aria-hidden="true"
      class="cockpit-frame pointer-events-none absolute inset-0"
    ></div>
    <div
      aria-hidden="true"
      class="cockpit-console pointer-events-none absolute inset-x-0 bottom-0"
    ></div>
    <div
      ref="reticle"
      v-show="started"
      aria-hidden="true"
      class="cockpit-reticle pointer-events-none absolute"
    ></div>
    <div
      class="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2 text-white"
    >
      <div class="rounded-xl bg-black/55 px-3 py-2 text-sm font-bold">
        <p>Lives {{ hud.lives }}</p>
        <p>Charge {{ hud.charge }}</p>
        <p v-if="hud.phase === 'boss'">
          Pearl Seahorse · phase {{ hud.bossPhase }}
        </p>
        <p v-if="hud.telegraph">Volley incoming</p>
      </div>
      <div
        class="rounded-xl bg-black/55 px-3 py-2 text-right text-xs font-bold"
      >
        <p>
          {{
            hud.rescuedStation ? 'Station collar open' : 'Station collar locked'
          }}
        </p>
        <p>{{ hud.rescuedPod ? 'Pearl pod free' : 'Pearl pod held' }}</p>
        <p>{{ hud.collarBroken ? 'Seahorse freed' : 'Boss collar intact' }}</p>
      </div>
    </div>
    <p
      v-if="started"
      class="pointer-events-none absolute inset-x-0 top-16 mx-auto w-fit max-w-[70%] rounded-md bg-black/80 px-3 py-1 text-center text-xs font-bold text-white"
      data-testid="pinkwake-objective"
    >
      {{ objective }}
    </p>
    <div
      v-if="!started"
      class="absolute inset-0 z-20 grid place-items-center bg-black/55 p-3"
    >
      <div
        class="w-full max-w-md space-y-3 rounded-2xl border border-cyan-200/60 bg-[#111d39] p-5 text-white"
      >
        <p class="text-xs font-bold uppercase tracking-widest text-cyan-200">
          Administrator playtest · flat browser
        </p>
        <h2 class="text-2xl font-black">Pinkwake cockpit</h2>
        <p class="text-sm">
          The ship flies the route. Aim with touch, mouse, arrows or a
          controller. Tap, click or press Space to fire. Shoot the locks to free
          the captives, and intercept incoming shots.
        </p>
        <button
          type="button"
          class="btn btn-primary"
          data-testid="pinkwake-start"
          @click="start"
        >
          Start flight
        </button>
      </div>
    </div>
    <div
      class="pointer-events-auto absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-1.5 p-2"
    >
      <button
        v-for="toggle in toggles"
        :key="toggle.key"
        type="button"
        class="btn btn-xs rounded-full"
        :class="comfort[toggle.key] ? 'btn-primary' : 'btn-ghost text-white'"
        :aria-pressed="comfort[toggle.key]"
        @click="flip(toggle.key)"
      >
        {{ toggle.label }}
      </button>
      <button
        type="button"
        class="btn btn-xs btn-secondary rounded-full"
        data-testid="guided3d-retry"
        @click="retry"
      >
        Retry checkpoint
      </button>
      <button
        v-if="holodeckReturn"
        type="button"
        class="btn btn-xs rounded-full"
        @click="returnToHolodeck"
      >
        Return to Holodeck
      </button>
    </div>
    <p
      v-if="hud.phase === 'rescued' || hud.phase === 'downed'"
      class="absolute inset-0 m-auto h-fit max-w-sm rounded-2xl bg-black/70 p-4 text-center text-white"
      role="status"
    >
      {{
        hud.phase === 'rescued'
          ? 'The Pearl Seahorse is free. Checkpoint saved.'
          : 'Flight interrupted. Retry from the last checkpoint.'
      }}
    </p>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import {
  HOLODECK_GAME_RETURN,
  showHolodeckGameReturn,
} from '~/utils/holodeckGameReturn'
import {
  createGuided3dRun,
  guided3dBossTelegraph,
  restoreGuided3d,
  snapshotGuided3d,
  stepGuided3d,
} from '~/utils/arcade/games/rainbowGuided3d/sim'
import { guided3dSaveFromState } from '~/utils/arcade/games/rainbowGuided3d/save'
import {
  EMPTY_INPUT,
  type Guided3dComfort,
  type Guided3dInput,
  type Guided3dState,
} from '~/utils/arcade/games/rainbowGuided3d/types'
import {
  createGuided3dView,
  type Guided3dView,
} from '~/utils/arcade/games/rainbowGuided3d/view'

const route = useRoute()
const store = useRainbowGuided3dStore()
const stage = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const reticle = ref<HTMLElement | null>(null)
const started = ref(false)
const comfort = reactive<Guided3dComfort>({ ...store.comfort })
const hud = reactive({
  phase: 'flight',
  lives: 3,
  charge: 0,
  bossPhase: 1,
  telegraph: false,
  rescuedStation: false,
  rescuedPod: false,
  collarBroken: false,
})

const objective = computed(() =>
  !hud.rescuedStation
    ? 'Shoot the station collar'
    : !hud.rescuedPod
      ? 'Free the pearl pod'
      : !hud.collarBroken
        ? 'Break the seahorse collar'
        : 'Keep the seahorse clear of incoming fire',
)

const toggles: { key: keyof Guided3dComfort; label: string }[] = [
  { key: 'speedLimit', label: 'Speed limit' },
  { key: 'horizonStabilize', label: 'Horizon' },
  { key: 'seated', label: 'Seated' },
  { key: 'reducedFlashes', label: 'Reduced flashes' },
  { key: 'nonColorCues', label: 'Shape cues' },
  { key: 'dodge', label: 'Dodge' },
  { key: 'shield', label: 'Shield' },
]

const holodeckReturn = computed(() =>
  showHolodeckGameReturn(route.path, route.query.from),
)

let state: Guided3dState = createGuided3dRun(comfort)
let checkpoint = snapshotGuided3d(state)
let view: Guided3dView | null = null
let frame = 0
let last = 0
let acc = 0
const keys = new Set<string>()
const pointer = { x: 0, y: 0, down: false }
let firing = false

function syncHud() {
  hud.phase = state.phase
  hud.lives = state.lives
  hud.charge = Math.round(state.charge)
  hud.bossPhase = state.bossPhase
  hud.telegraph = guided3dBossTelegraph(state)
  hud.rescuedStation = state.rescuedStation
  hud.rescuedPod = state.rescuedPod
  hud.collarBroken = state.collarBroken
}

function persist() {
  store.persistSave(guided3dSaveFromState(state))
}

function flip(key: keyof Guided3dComfort) {
  comfort[key] = !comfort[key]
  state.comfort = { ...comfort }
  store.persistComfort({ ...comfort })
}

function retry() {
  state = restoreGuided3d(checkpoint)
  state.comfort = { ...comfort }
  syncHud()
}

function returnToHolodeck() {
  window.location.assign(HOLODECK_GAME_RETURN)
}

function start() {
  started.value = true
  last = 0
  stage.value?.focus()
}
function onPointer(event: PointerEvent) {
  if (!started.value) return
  if (event.type === 'pointerdown') {
    stage.value?.focus()
    canvas.value?.setPointerCapture?.(event.pointerId)
  }
  const box = canvas.value?.getBoundingClientRect()
  if (!box) return
  pointer.x = ((event.clientX - box.left) / box.width) * 2 - 1
  pointer.y = -(((event.clientY - box.top) / box.height) * 2 - 1)
  pointer.down = event.buttons > 0 || event.type === 'pointerdown'
  firing = pointer.down
}

function releasePointer() {
  pointer.down = false
  firing = false
}

function gamepadInput(): Partial<Guided3dInput> {
  const pads = navigator.getGamepads?.() ?? []
  const pad = pads[0] || pads[1]
  if (!pad) return {}
  const aimX = pad.axes[2] ?? pad.axes[0] ?? 0
  const aimY = -(pad.axes[3] ?? pad.axes[1] ?? 0)
  const fire = Boolean(pad.buttons[7]?.pressed || pad.buttons[0]?.pressed)
  const charge = Boolean(pad.buttons[6]?.pressed || pad.buttons[2]?.pressed)
  const dodge = Boolean(pad.buttons[4]?.pressed)
  const shield = Boolean(pad.buttons[5]?.pressed)
  return { aimX, aimY, fire, charge, dodge, shield }
}

function xrAim(): Partial<Guided3dInput> {
  const pads = [...(navigator.getGamepads?.() ?? [])].filter(Boolean)
  if (pads.length < 2) return {}
  const left = pads[0]!
  const right = pads[1]!
  return {
    aimX: right.axes[0] ?? 0,
    aimY: -(right.axes[1] ?? 0),
    fire: Boolean(right.buttons[0]?.pressed || left.buttons[0]?.pressed),
    charge: Boolean(right.buttons[1]?.pressed || left.buttons[1]?.pressed),
  }
}

function readInput(): Guided3dInput {
  const pad = gamepadInput()
  const xr = xrAim()
  let aimX = pointer.x
  let aimY = pointer.y
  if (keys.has('ArrowLeft') || keys.has('a')) aimX -= 0.08
  if (keys.has('ArrowRight') || keys.has('d')) aimX += 0.08
  if (keys.has('ArrowUp') || keys.has('w')) aimY += 0.08
  if (keys.has('ArrowDown') || keys.has('s')) aimY -= 0.08
  if (typeof pad.aimX === 'number' && Math.abs(pad.aimX) > 0.12) aimX = pad.aimX
  if (typeof pad.aimY === 'number' && Math.abs(pad.aimY) > 0.12) aimY = pad.aimY
  if (typeof xr.aimX === 'number') aimX = xr.aimX
  if (typeof xr.aimY === 'number') aimY = xr.aimY
  pointer.x = Math.max(-1, Math.min(1, aimX))
  pointer.y = Math.max(-1, Math.min(1, aimY))
  return {
    ...EMPTY_INPUT,
    // The Three camera faces world +Z, so screen-right is negative rail-right.
    aimX:
      -pointer.x *
      Math.min(
        1,
        0.6 *
          ((stage.value?.clientWidth ?? 1) /
            Math.max(1, stage.value?.clientHeight ?? 1)),
      ),
    aimY: pointer.y * 0.6,
    fire: firing || keys.has(' ') || Boolean(pad.fire),
    charge: keys.has('Shift') || Boolean(pad.charge),
    dodge: keys.has('q') || Boolean(pad.dodge),
    shield: keys.has('e') || Boolean(pad.shield),
    assist: true,
  }
}

function loop(now: number) {
  frame = requestAnimationFrame(loop)
  if (!last) last = now
  acc += Math.min(100, now - last)
  last = now
  const step = 1000 / 60
  if (!started.value) acc = 0
  while (acc >= step) {
    const before = state.checkpoint.id
    stepGuided3d(state, readInput())
    if (state.checkpoint.id !== before) checkpoint = snapshotGuided3d(state)
    if (state.phase === 'rescued' || state.phase === 'downed') persist()
    acc -= step
  }
  const target = view?.render(state)
  if (target && reticle.value) {
    reticle.value.style.left = target.x + '%'
    reticle.value.style.top = target.y + '%'
  }
  syncHud()
}

function resize() {
  if (!stage.value || !canvas.value || !view) return
  view.resize(stage.value.clientWidth, stage.value.clientHeight)
}

function onKey(event: KeyboardEvent, down: boolean) {
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
  if (down && !started.value) return
  if (down) keys.add(key)
  else keys.delete(key)
  if (
    [' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)
  ) {
    event.preventDefault()
  }
}

const keyDown = (event: KeyboardEvent) => onKey(event, true)
const keyUp = (event: KeyboardEvent) => onKey(event, false)

onMounted(() => {
  store.load()
  Object.assign(comfort, store.comfort)
  state = createGuided3dRun(comfort)
  checkpoint = snapshotGuided3d(state)
  if (canvas.value) view = createGuided3dView(canvas.value)
  resize()
  window.addEventListener('resize', resize)
  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  frame = requestAnimationFrame(loop)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('resize', resize)
  window.removeEventListener('keydown', keyDown)
  window.removeEventListener('keyup', keyUp)
  view?.dispose()
})
</script>

<style scoped>
.cockpit-frame {
  border: clamp(9px, 2.2vw, 32px) solid #111a35;
  border-top-color: #283459;
  border-radius: 12% 12% 8% 8% / 15% 15% 10% 10%;
  box-shadow:
    inset 0 0 0 2px #9cf4fb99,
    inset 0 0 28px #040712;
}
.cockpit-console {
  height: 13%;
  border-radius: 42% 42% 0 0 / 38% 38% 0 0;
  background: linear-gradient(180deg, #354364, #0d162d 46%);
  border-top: 2px solid #7696c1;
}
.cockpit-reticle {
  width: 22px;
  height: 22px;
  transform: translate(-50%, -50%);
  border: 2px solid #fffad0;
  outline: 1px solid #292137;
  border-radius: 50%;
  box-shadow: 0 0 0 3px #23324a77;
}
.cockpit-reticle::after {
  position: absolute;
  content: '';
  inset: 7px;
  background: #fffad0;
  border-radius: 50%;
}
</style>
