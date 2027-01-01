<template>
  <section
    ref="room"
    class="lab-room relative h-full w-full select-none overflow-hidden"
    :class="[
      `lab-${settings.textSize}`,
      {
        'lab-plain': plain,
        'lab-contrast': settings.contrast,
        'lab-gilt': plain && gilt,
      },
    ]"
    aria-label="The laboratory"
    @pointermove="onMove"
    @pointerup="onRelease"
    @pointercancel="onCancel"
    @keydown="onKey"
  >
    <canvas
      ref="canvas"
      class="absolute inset-0 h-full w-full"
      aria-hidden="true"
    />

    <template v-if="layout">
      <nav
        class="absolute flex items-center gap-1 px-1"
        :style="boxStyle(layout.sign)"
        aria-label="Alcoves"
      >
        <button
          type="button"
          class="lab-key"
          aria-label="Previous alcove"
          @click="turnTo(alcove - 1)"
        >
          <Icon name="kind-icon:chevron-left" />
        </button>
        <button
          type="button"
          class="lab-sign"
          :class="{ 'lab-arrived': arrived, 'lab-full': shelfFound === 30 }"
          :aria-label="`${shelfName}, ${shelfFound} of 30 found. Open the lectern`"
          data-testid="lab-lectern"
          @click="open('lectern')"
        >
          <span class="truncate">{{ shelfName }}</span>
          <span class="lab-count">{{ shelfFound }}/30</span>
          <Icon
            v-if="shelfFound === 30"
            name="kind-icon:star"
            class="lab-star"
          />
        </button>
        <button
          type="button"
          class="lab-key"
          aria-label="Next alcove"
          @click="turnTo(alcove + 1)"
        >
          <Icon name="kind-icon:chevron-right" />
        </button>
        <button
          type="button"
          class="lab-key"
          aria-label="Open the grimoire"
          data-testid="lab-grimoire"
          @click="open('grimoire')"
        >
          <Icon name="kind-icon:book-open" />
        </button>
      </nav>

      <div ref="shelves" role="group" :aria-label="`${shelfName} shelves`">
        <button
          v-for="(entry, index) in shelf"
          :key="index"
          type="button"
          class="lab-place"
          :class="{
            'lab-tried': entry.tried,
            'lab-locked': !entry.found,
          }"
          :style="placeStyle(index)"
          :tabindex="index === cursor ? 0 : -1"
          :aria-label="placeLabel(entry, index)"
          :data-element="entry.id"
          @focus="cursor = index"
          @click="onPlace(entry.id)"
          @pointerdown="onGrab(entry.id, $event)"
          @contextmenu.prevent="look(entry.id)"
        >
          <span v-if="plain" class="absolute" :style="plainStyle">
            <AlchemyLabOrb
              :id="entry.id"
              class="w-full"
              :locked="!entry.found"
            />
          </span>
          <span class="lab-plate" :style="plateStyle">{{
            entry.found ? entry.name : '?'
          }}</span>
        </button>
      </div>

      <AlchemyLabCompany
        v-show="!looking"
        ref="company"
        :portrait="layout.portrait"
        :places="layout.company"
        :hearth="layout.hearth"
        :calm="still"
        @say="(line, more) => (said = { line, more })"
        @sound="sounds.play($event)"
        @secret="reveal"
        @behind="openChamber"
      />

      <button
        type="button"
        class="lab-pot"
        :class="{ 'lab-pot-plain': plain }"
        :style="spotStyle(layout.pot, 1.1)"
        :aria-label="
          first ? 'The cauldron, waiting for one more' : 'Stir the cauldron'
        "
        @click="stir"
      />

      <template v-for="(id, slot) in [first, second]" :key="slot">
        <button
          v-if="id"
          type="button"
          class="lab-waiting"
          :style="spotStyle(layout.waiting[slot]!, 1.2)"
          :aria-label="`Put ${nameOf(id)} back`"
          @click="putBack"
        >
          <AlchemyLabOrb v-if="plain" :id="id" class="w-full" />
        </button>
      </template>

      <div
        v-show="!looking"
        class="lab-words"
        :style="boxStyle(layout.words)"
        aria-live="polite"
        data-testid="lab-words"
      >
        <p class="lab-line">{{ words.line }}</p>
        <p v-if="words.more" class="lab-more">{{ words.more }}</p>
      </div>

      <div
        v-show="!looking"
        class="lab-bench kr-scroll"
        :style="boxStyle(layout.bench)"
        role="group"
        aria-label="Workbench"
      >
        <button
          type="button"
          class="lab-chip"
          data-testid="lab-search"
          @click="open('search')"
        >
          <span class="lab-chip-icon"><Icon name="kind-icon:search" /></span>
          <span class="lab-chip-name">Search</span>
        </button>
        <button
          v-for="entry in bench"
          :key="entry.id"
          type="button"
          class="lab-chip"
          :class="{ 'lab-tried': entry.tried }"
          :aria-label="`Use ${entry.name}${entry.tried ? ', already tried' : ''}`"
          @click="fromBench(entry.id, $event)"
        >
          <AlchemyLabOrb :id="entry.id" class="lab-chip-orb" />
          <span class="lab-chip-name">{{ entry.name }}</span>
        </button>
      </div>

      <AlchemyLabCard
        v-if="looking"
        :id="looking"
        :style="cardStyle"
        @close="closeLook"
        @use="useLooked"
        @smash="smashLooked"
        @hint="sounds.play('hint')"
        @shake="shakeLooked"
      />
      <div
        v-if="looking"
        class="absolute touch-none"
        :style="spotStyle(lookSpot, 1)"
        aria-hidden="true"
        @pointerdown="onSpinStart"
      >
        <AlchemyLabOrb
          v-if="plain"
          :id="looking"
          class="w-full"
          :locked="!isFound(looking)"
        />
      </div>

      <span
        v-if="ghost"
        class="lab-ghost"
        :style="{ left: `${ghost.x}px`, top: `${ghost.y}px` }"
      >
        <AlchemyLabOrb :id="ghost.id" class="w-full" />
      </span>

      <p v-if="toast" class="lab-toast" :style="toastStyle" role="status">
        <img
          :src="labArt(toast.art)"
          alt=""
          class="h-12 shrink-0 object-cover"
          :class="toast.wide ? 'w-20 rounded-lg' : 'w-12 rounded-full'"
        />
        <span
          >{{ toast.lead }} <b>{{ toast.name }}</b></span
        >
      </p>
    </template>

    <AlchemyLabGrimoire
      v-if="sheet === 'grimoire' || sheet === 'search'"
      :search="sheet === 'search'"
      @close="sheet = null"
      @use="fromGrimoire"
      @look="lookFromGrimoire"
    />
    <AlchemyLabLectern
      v-if="sheet === 'lectern'"
      @close="sheet = null"
      @go="goFromLectern"
    />
    <BogWitchSheet
      v-if="sheet === 'chamber'"
      title="Behind the portrait"
      wide
      @close="sheet = null"
    >
      <div class="flex flex-col gap-5">
        <img
          :src="labArt('chamber')"
          alt="A tiny hidden room: an armchair, a lamp, a coat on a hook, and bare shelves with four globes on them."
          class="w-full rounded-xl object-cover"
          data-testid="lab-chamber"
        />
        <AlchemyLabNotes />
      </div>
    </BogWitchSheet>
    <AlchemyLabSettings v-if="sheet === 'settings'" @close="onSettingsClosed" />
    <BogWitchSheet
      v-if="sheet === 'ending'"
      title="The Owner"
      @close="sheet = null"
    >
      <div class="flex flex-col gap-3 font-serif text-lg">
        <p v-for="line in ENDING" :key="line">{{ line }}</p>
      </div>
    </BogWitchSheet>
  </section>
</template>

<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch,
} from 'vue'
import { useAlchemyLabStore } from '~/stores/alchemyLabStore'
import {
  COLLECTIONS,
  elementOf,
  ELEMENTS,
  labArt,
  FIGURES,
  fullAlcoves,
  type MixResult,
  pairKey,
  paintingOf,
  secretOf,
  secretsDue,
  SPELL_WORDS,
  SPELLS,
} from '~/utils/alchemyLab'
import { lookOf } from '~/utils/alchemyLab/looks'
import { type LabLayout, layoutLab } from '~/utils/alchemyLabStage/layout'
import { type LabSound, LabSounds } from '~/utils/alchemyLabStage/sound'
import { type Box, LabStage, type Spot } from '~/utils/alchemyLabStage/stage'

type Sheet =
  'grimoire' | 'search' | 'lectern' | 'settings' | 'ending' | 'chamber'

interface Toast {
  lead: string
  name: string
  art: string
  wide?: boolean
}

const TINTS = [
  '#8a4b1f',
  '#24508a',
  '#3f7a35',
  '#8a6a24',
  '#7a5a45',
  '#3f7382',
  '#7a3f6d',
  '#5a3a92',
  '#94402f',
  '#33336f',
]
const ENDING = [
  'The last globe holds this room. It holds the shelves, the cauldron and the candles, and somebody small bent over the pot with a globe in each hand.',
  'You always wondered who left the first four globes out for you, and who wrote the riddles in handwriting so much like your own.',
  'You built this. You are going to build it. Four globes ought to be enough to start with.',
]
const THROW_SPEED = 900
const HOLD_MS = 480
/** How far a globe is shaken about before it minds. */
const SHAKE_PX = 1100

const store = useAlchemyLabStore()
const sounds = new LabSounds()
const settings = computed(() => store.settings)
const nameOf = (id: string) => elementOf(id)?.name ?? ''

const room = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const shelves = ref<HTMLElement | null>(null)
const layout = ref<LabLayout | null>(null)
const size = ref({ width: 0, height: 0 })
/** No drawing on this device: the buttons carry simple globes instead. */
const plain = ref(false)
let stage: LabStage | null = null
let watcher: ResizeObserver | null = null
let quiet: MediaQueryList | null = null
let gone = false

const alcove = ref(0)
const cursor = ref(0)
const first = ref<string | null>(null)
const second = ref<string | null>(null)
const looking = ref<string | null>(null)
const sheet = ref<Sheet | null>(null)
const toast = shallowRef<Toast | null>(null)
const company = ref<{ turnAway: () => void } | null>(null)
/** Less movement, by their own setting or by their device's. */
const still = ref(false)
const gilt = ref(false)
const arrived = ref(false)
const tried = ref<ReadonlySet<string>>(new Set())
/** Found, but still on its way to the shelf. */
const pending = ref<string | null>(null)
const said = ref<{ line: string; more?: string } | null>(null)
let busy = false
let queued: string | null = null
let stirred = 0
const timers = new Set<ReturnType<typeof setTimeout>>()

function later(run: () => void, ms: number) {
  const timer = setTimeout(() => {
    timers.delete(timer)
    if (!gone) run()
  }, ms)
  timers.add(timer)
}
const wait = (ms: number) => new Promise<void>((done) => later(done, ms))

// ---- What is on show -------------------------------------------------------

const collection = computed(() => COLLECTIONS[alcove.value]!)
const shelfName = computed(() => collection.value.name)
const isFound = (id: string) => store.found.has(id) && id !== pending.value
const shelfFound = computed(
  () => collection.value.elementIds.filter(isFound).length,
)
const wasTried = (id: string) => {
  if (!first.value || second.value) return false
  const pair = pairKey(first.value, id)
  return tried.value.has(pair) || store.recipes.has(pair)
}
const shelf = computed(() =>
  collection.value.elementIds.map((id) => ({
    id,
    name: nameOf(id),
    found: isFound(id),
    tried: wasTried(id),
  })),
)
const bench = computed(() => {
  const ids = [
    ...store.favorites,
    ...store.newest.slice(0, 4),
    ...store.recent,
  ].map(({ id }) => id)
  return [...new Set(ids)]
    .filter(isFound)
    .slice(0, 24)
    .map((id) => ({ id, name: nameOf(id), tried: wasTried(id) }))
})

/** The first minutes: fire, then water, then a riddle. */
const lesson = computed(() => {
  if (store.newest.length === 0) return first.value ? 2 : 1
  return 'first-riddle' in store.progress.secrets ? 0 : 3
})
const words = computed<{ line: string; more?: string }>(() => {
  if (first.value && !second.value) {
    if (lesson.value === 2 && first.value !== 'water')
      return { line: `${nameOf(first.value)} it is.`, more: 'Now tap Water.' }
    return { line: `${nameOf(first.value)}, and…` }
  }
  if (first.value && second.value)
    return { line: `${nameOf(first.value)} and ${nameOf(second.value)}…` }
  if (said.value) return said.value
  if (lesson.value === 1)
    return { line: 'Four globes were waiting for you.', more: 'Tap Fire.' }
  if (lesson.value === 3)
    return {
      line: 'Every empty place has a riddle.',
      more: 'Tap a dark globe to read one.',
    }
  if (store.complete) return { line: 'Every place on every shelf is full.' }
  return { line: 'Choose two globes.', more: 'Hold one to look closer.' }
})

const placeLabel = (
  entry: { name: string; found: boolean; tried: boolean },
  index: number,
) => {
  if (!entry.found) return `Undiscovered, place ${index + 1}. Read its riddle`
  if (!entry.tried) return entry.name
  return `${entry.name}, already tried with ${nameOf(first.value ?? '')}`
}

const boxStyle = (box: Box) => ({
  left: `${box.left}px`,
  top: `${box.top}px`,
  width: `${box.right - box.left}px`,
  height: `${box.bottom - box.top}px`,
})
const spotStyle = (spot: Spot, grow: number) => ({
  left: `${spot.x - spot.r * grow}px`,
  top: `${spot.y - spot.r * grow}px`,
  width: `${spot.r * grow * 2}px`,
  height: `${spot.r * grow * 2}px`,
})
const cellAbove = computed(() => {
  const plan = layout.value
  if (!plan) return 0
  return plan.cell.height - plan.plate - plan.room.board
})
const plateStyle = computed(() => ({
  '--lab-plate':
    (layout.value?.room.board ?? 0) > 19 && layout.value?.wide
      ? '0.85rem'
      : '0.69rem',
  top: `${(layout.value?.plate ?? 0) + cellAbove.value}px`,
  maxHeight: `${(layout.value?.room.board ?? 24) + 1}px`,
}))
function placeStyle(index: number) {
  const plan = layout.value!
  const spot = plan.places[index]!
  return {
    left: `${spot.x - plan.cell.width / 2}px`,
    top: `${spot.y - cellAbove.value}px`,
    width: `${plan.cell.width}px`,
    height: `${plan.cell.height}px`,
  }
}

/** Where the simple globe sits in its button. */
const plainStyle = computed(() => {
  const plan = layout.value
  if (!plan) return {}
  const { r } = plan.places[0]!
  return {
    left: `${plan.cell.width / 2 - r}px`,
    top: `${cellAbove.value - r}px`,
    width: `${r * 2}px`,
  }
})

const cardTop = computed(() => {
  const { top, bottom } = layout.value!.hearth
  return top + Math.max(96, (bottom - top) * 0.42)
})
const lookSpot = computed<Spot>(() => {
  const { left, right, top } = layout.value!.hearth
  const half = (cardTop.value - top) / 2
  return {
    x: (left + right) / 2,
    y: top + half * 0.94,
    r: Math.min(half * 0.74, (right - left) * 0.3),
  }
})
/** Over the cauldron, clear of the shelves. */
const toastStyle = computed(() => {
  const { left, right, top } = layout.value!.hearth
  return {
    top: `${top + 10}px`,
    left: `${(left + right) / 2}px`,
    maxWidth: `${right - left - 16}px`,
  }
})
const cardStyle = computed(() => {
  const { left, right, bottom } = layout.value!.hearth
  return {
    left: `${left}px`,
    width: `${right - left}px`,
    bottom: `${size.value.height - bottom}px`,
    maxHeight: `${bottom - cardTop.value}px`,
  }
})

// ---- Drawing ---------------------------------------------------------------

function measure() {
  const box = room.value?.getBoundingClientRect()
  if (!box?.width || !box.height) return
  size.value = { width: box.width, height: box.height }
  layout.value = layoutLab(box.width, box.height)
  furnish()
}

function furnish() {
  const plan = layout.value
  if (!stage || !plan) return
  stage.resize(size.value.width, size.value.height)
  stage.furnish({
    ...plan.room,
    tint: TINTS[alcove.value]!,
    seed: alcove.value * 3.7 + 1,
  })
  fillShelf()
  if (first.value && !busy) {
    stage.hold('a', first.value, plan.waiting[0])
    stage.float('a')
  }
  if (looking.value) showLooked(looking.value, false)
}

function fillShelf() {
  const plan = layout.value
  if (!stage || !plan) return
  stage.setShelf(
    shelf.value.map(({ id, found }, index) => ({
      ...plan.places[index]!,
      id,
      found,
    })),
  )
  stage.dim(
    new Set(shelf.value.filter((entry) => entry.tried).map(({ id }) => id)),
  )
  stage.life = store.found.size / ELEMENTS.length
  stage.full = shelf.value.every(({ found }) => found)
  stage.setSky(
    FIGURES.flatMap((figure, index) =>
      isFound(figure.id) ? [{ figure, spot: plan.sky[index]! }] : [],
    ),
  )
  for (const { id } of shelf.value) stage.highlight(id, 0)
  if (lesson.value === 1) stage.highlight('fire', 1)
  if (lesson.value === 2 && !second.value) stage.highlight('water', 1)
}

function calm() {
  const { motion } = settings.value
  still.value =
    motion === 'reduced' || (motion === 'system' && quiet?.matches === true)
  if (stage) stage.calm = still.value
}

function onVisible() {
  if (document.hidden) {
    stage?.stop()
    sounds.hush()
    company.value?.turnAway()
    void store.save()
  } else {
    sounds.wake()
    if (!plain.value) stage?.start()
  }
}

const wake = () => sounds.wake()

onMounted(() => {
  quiet = window.matchMedia('(prefers-reduced-motion: reduce)')
  quiet.addEventListener('change', calm)
  try {
    stage = new LabStage(canvas.value!, paintingOf)
  } catch {
    plain.value = true
  }
  canvas.value?.addEventListener('webglcontextlost', giveUp)
  calm()
  measure()
  stage?.tint('forest')
  stage?.start()
  watcher = new ResizeObserver(measure)
  watcher.observe(room.value!)
  setVolumes()
  const left = store.guestFinds()
  if (left)
    said.value = {
      line: `${left} ${left === 1 ? 'globe' : 'globes'} you found before signing in can join these.`,
      more: 'Open Settings to bring them over.',
    }
  document.addEventListener('visibilitychange', onVisible)
  room.value?.addEventListener('pointerdown', wake)
  room.value?.addEventListener('keydown', wake)
})

function giveUp() {
  plain.value = true
  stage = null
}

onBeforeUnmount(() => {
  gone = true
  for (const timer of timers) clearTimeout(timer)
  watcher?.disconnect()
  quiet?.removeEventListener('change', calm)
  document.removeEventListener('visibilitychange', onVisible)
  stage?.destroy()
  sounds.close()
})

watch(shelf, fillShelf)
watch(alcove, furnish)
function setVolumes() {
  const { music, effects, muted } = settings.value
  sounds.level(muted ? 0 : music, muted ? 0 : effects)
}
watch(settings, () => {
  setVolumes()
  calm()
})
watch([alcove, sheet], () => company.value?.turnAway())
watch(
  () => store.found,
  (found) => sounds.hear(found),
  { immediate: true },
)

// ---- Brewing ---------------------------------------------------------------

/** Where a globe comes from: its shelf, or its alcove's sign. */
function homeOf(id: string): Spot {
  const plan = layout.value!
  const index = collection.value.elementIds.indexOf(id)
  if (index >= 0) return plan.places[index]!
  const { left, right, bottom } = plan.sign
  return { x: (left + right) / 2, y: bottom / 2, r: 8 }
}

async function choose(id: string, from: Spot = homeOf(id), held?: string) {
  if (busy) {
    if (held) void goHome(held, id)
    queued = id
    return
  }
  closeLook()
  const slot = first.value ? 1 : 0
  const key = slot ? 'b' : 'a'
  if (slot) {
    second.value = id
    busy = true
  } else {
    first.value = id
    said.value = null
    void sendNewHome()
  }
  if (held) stage?.rename(held, key)
  else stage?.hold(key, id, from)
  sounds.play('lift')
  stage?.tint(first.value!, second.value ?? first.value!)
  stage?.boil(slot ? 0.6 : 0.35)
  await stage?.send(key, layout.value!.waiting[slot]!, { ms: 420, arc: 46 })
  if (gone) return
  if (slot) await brew(first.value!, second.value!)
  else stage?.float('a')
}

async function goHome(key: string, id: string) {
  const home = homeOf(id)
  const shown = collection.value.elementIds.includes(id)
  const next = shown ? `shelf:${id}` : `sign:${id}`
  stage?.rename(key, next)
  const landed = await stage?.send(next, home, { ms: 460, arc: 40 })
  if (landed === false || gone) return
  stage?.drop(next)
  if (shown) sounds.play('set')
}

function putBack() {
  if (busy || !first.value) return
  const id = first.value
  first.value = null
  void goHome('a', id)
  stage?.boil(0.1)
}

async function brew(a: string, b: string) {
  const { pot, waiting } = layout.value!
  const hang = waiting[0].r
  stage?.rename('a', 'sink-a')
  stage?.rename('b', 'sink-b')
  await Promise.all(
    [-1, 1].map((side) =>
      stage?.send(
        side < 0 ? 'sink-a' : 'sink-b',
        {
          x: pot.x + side * pot.r * 0.3,
          y: pot.y + pot.r * 0.8,
          r: hang * 0.7,
        },
        { ms: 360, fast: true },
      ),
    ),
  )
  if (gone) return
  stage?.drop('sink-a')
  stage?.drop('sink-b')
  stage?.splash(lookOf(a).bright)
  stage?.splash(lookOf(b).bright, 0.6)
  stage?.boil(1)
  sounds.play('plop')
  await wait(300)
  if (gone) return

  const result = store.brew(a, b)
  tried.value = new Set([...tried.value, pairKey(a, b)])
  if (result.kind === 'discovery') pending.value = result.element
  first.value = null
  second.value = null
  await show(result)
  busy = false
  stage?.boil(0.1)
  celebrate()
  const next = queued
  queued = null
  if (next && !gone) void choose(next)
}

async function show(result: MixResult) {
  if (result.kind === 'refused') return
  if (result.kind === 'nothing') {
    said.value = { line: result.line }
    stage?.puff('#8a8496')
    sounds.play('nothing')
    return
  }
  const element = elementOf(result.element)!
  const { pot, waiting } = layout.value!
  const look = lookOf(element.id)
  const left = element.recipes.filter(
    (pair) => !store.recipes.has(pairKey(...pair)),
  ).length
  if (result.kind === 'discovery') {
    said.value = { line: `You made ${element.name}!`, more: element.note }
    sounds.play('discovery')
  } else if (result.kind === 'recipe') {
    said.value = {
      line: `Another way to make ${element.name}.`,
      more: left
        ? `${left === 1 ? 'One recipe' : `${left} recipes`} for it still to find.`
        : 'That was the last of its recipes.',
    }
    sounds.play('recipe')
  } else {
    said.value = { line: `${element.name} again.` }
    sounds.play('again')
  }
  if (!stage) {
    pending.value = null
    return
  }
  const isNew = result.kind === 'discovery'
  const hang = waiting[0].r
  stage.tint(element.id)
  stage.pulse(look.bright, isNew ? 1 : 0.4)
  stage.hold('sink-new', element.id, {
    x: pot.x,
    y: pot.y + pot.r * 0.7,
    r: hang * 0.5,
  })
  await stage.send(
    'sink-new',
    { x: pot.x, y: pot.y, r: hang * 0.85 },
    { ms: 200 },
  )
  stage?.rename('sink-new', 'new')
  if (isNew) stage?.glow('new', 1)
  await stage?.send(
    'new',
    { x: pot.x, y: waiting[0].y, r: hang * (isNew ? 1.3 : 0.9) },
    { ms: isNew ? 380 : 240 },
  )
  if (gone) return
  if (isNew) {
    stage?.spray({ x: pot.x, y: waiting[0].y }, look.bright, 46, hang * 5)
    stage?.float('new')
  }
  made = element.id
  later(sendNewHome, isNew ? 1100 : 260)
  if (element.id === 'owner' && isNew) later(() => open('ending'), 2200)
}

/** The globe that was just made, while it hangs over the cauldron. */
let made: string | null = null
async function sendNewHome() {
  const id = made
  if (!id) return
  made = null
  const elsewhere = !collection.value.elementIds.includes(id)
  await goHome('new', id)
  if (gone) return
  if (pending.value === id) pending.value = null
  void admire(id)
  if (elsewhere) {
    arrived.value = true
    later(() => (arrived.value = false), 700)
  }
}

/** Shows one thing after another, never two at once. */
const waitingToasts: { toast: Toast; sound: LabSound }[] = []
function announce(next: Toast, sound: LabSound) {
  waitingToasts.push({ toast: next, sound })
  if (!toast.value) nextToast()
}
function nextToast() {
  const next = waitingToasts.shift()
  toast.value = next?.toast ?? null
  if (!next) return
  sounds.play(next.sound)
  later(nextToast, 5200)
}

function celebrate() {
  for (const { id, name } of store.takeAchievements())
    announce({ lead: 'You earned', name, art: `badge-${id}` }, 'badge')
}

/** Shelves whose party has been held, or that were full on arrival. */
const admired = new Set(fullAlcoves(store.found))

/** What the shelves make of a globe that has just arrived. */
function admire(id: string) {
  for (const due of secretsDue(store.found)) reveal(due)
  const home = elementOf(id)!.alcove
  if (admired.has(home) || !fullAlcoves(store.found).includes(home)) return
  admired.add(home)
  const { id: collectionId, name } = COLLECTIONS[home]!
  if (alcove.value !== home) turnTo(home)
  later(() => stage?.celebrate(lookOf(id).bright), 260)
  announce(
    { lead: 'All thirty:', name, art: `plate-${collectionId}`, wide: true },
    'shelf',
  )
}

function reveal(id: string) {
  const secret = secretOf(id)
  if (!secret || !store.findSecret(id)) return
  announce(
    {
      lead: "A page of the owner's notes:",
      name: secret.name,
      art: 'chamber',
      wide: true,
    },
    'secret',
  )
}

function openChamber() {
  open('chamber')
  reveal('chamber')
}

/** Some globes do more than sit there, if they are treated badly enough. */
let castUntil = 0
function cast(id: string) {
  const entry = SPELLS[id]
  if (!entry || performance.now() < castUntil) return
  const { spell, seconds } = entry
  castUntil = performance.now() + seconds * 1000
  stage?.cast(spell)
  sounds.play(spell)
  if (spell === 'disco') sounds.dance(seconds)
  if (spell === 'gold') {
    gilt.value = true
    later(() => (gilt.value = false), seconds * 1000)
  }
  said.value = SPELL_WORDS[spell]
  reveal(spell)
}
let roughness = 0
function treatRoughly(id: string, distance: number) {
  if (SPELLS[id]?.by !== 'shake' || !isFound(id)) return
  roughness += distance
  if (roughness < SHAKE_PX) return
  roughness = 0
  cast(id)
}

function stir() {
  if (busy) return
  stirred++
  stage?.splash('#7fe08a', 0.5)
  sounds.play('plop')
  if (stirred % 7) return
  said.value = {
    line: 'The cauldron burps.',
    more: 'It would like you to know it is sorry.',
  }
  reveal('burp')
}

// ---- Looking closer --------------------------------------------------------

function onPlace(id: string) {
  if (skipClick) {
    skipClick = false
    return
  }
  if (isFound(id)) void choose(id)
  else look(id)
}

function look(id: string) {
  if (busy || looking.value === id) return
  release()
  closeLook()
  if (first.value) putBack()
  void sendNewHome()
  looking.value = id
  roughness = 0
  if (!isFound(id)) store.findSecret('first-riddle')
  sounds.play('page')
  showLooked(id, true)
}

function showLooked(id: string, fly: boolean) {
  const key = `shelf:${id}`
  stage?.hold(key, id, fly ? homeOf(id) : lookSpot.value, isFound(id))
  if (fly) void stage?.send(key, lookSpot.value, { ms: 420 })
}

function closeLook() {
  const id = looking.value
  if (!id) return
  looking.value = null
  void goHome(`shelf:${id}`, id)
}

function useLooked() {
  const id = looking.value
  if (!id) return
  looking.value = null
  void choose(id, lookSpot.value, `shelf:${id}`)
}

function smashLooked() {
  const id = looking.value
  if (!id) return
  looking.value = null
  shatter(id)
}

function shatter(id: string, push: [number, number] = [0, 0]) {
  stage?.shatter(`shelf:${id}`, push)
  sounds.play('smash')
  store.smash()
  said.value = {
    line: `${nameOf(id)}, all over the floor.`,
    more: 'A new one is already on the shelf.',
  }
  if (SPELLS[id]?.by === 'smash') cast(id)
  celebrate()
}

/** For whoever would rather press a button than wave a globe about. */
function shakeLooked() {
  const id = looking.value
  if (!id) return
  sounds.play('lift')
  stage?.shake(`shelf:${id}`, 90, 60)
  treatRoughly(id, SHAKE_PX / 3)
}

let spinning: { pointer: number; x: number; y: number } | null = null
function onSpinStart(event: PointerEvent) {
  spinning = { pointer: event.pointerId, x: event.clientX, y: event.clientY }
  ;(event.target as HTMLElement).setPointerCapture(event.pointerId)
}

// ---- Dragging and throwing -------------------------------------------------

interface Grab {
  id: string
  pointer: number
  startX: number
  startY: number
  moved: boolean
  timer: ReturnType<typeof setTimeout>
  trail: { x: number; y: number; at: number }[]
}
let grab: Grab | null = null
/** What the finger carries when there is no drawing to carry it. */
const ghost = ref<{ id: string; x: number; y: number } | null>(null)
let skipClick = false

function onGrab(id: string, event: PointerEvent) {
  if (event.button !== 0 || grab) return
  skipClick = false
  roughness = 0
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  grab = {
    id,
    pointer: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    moved: false,
    trail: [],
    timer: setTimeout(() => {
      if (!grab || grab.moved || gone) return
      skipClick = true
      look(id)
    }, HOLD_MS),
  }
}

function release() {
  if (grab) clearTimeout(grab.timer)
  grab = null
  ghost.value = null
}

function onMove(event: PointerEvent) {
  if (spinning?.pointer === event.pointerId && looking.value) {
    const dx = event.clientX - spinning.x
    const dy = event.clientY - spinning.y
    spinning = { ...spinning, x: event.clientX, y: event.clientY }
    const key = `shelf:${looking.value}`
    stage?.shake(key, dx, dy)
    stage?.spin(key, dx / (lookSpot.value.r * 1.4))
    treatRoughly(looking.value, Math.hypot(dx, dy))
    return
  }
  if (!grab || grab.pointer !== event.pointerId) return
  const away = Math.hypot(
    event.clientX - grab.startX,
    event.clientY - grab.startY,
  )
  if (!grab.moved) {
    if (away < 9) return
    grab.moved = true
    clearTimeout(grab.timer)
    skipClick = true
    if (isFound(grab.id)) {
      closeLook()
      const home = homeOf(grab.id)
      stage?.hold(`shelf:${grab.id}`, grab.id, { ...home, r: home.r * 1.25 })
      sounds.play('lift')
    }
  }
  const box = room.value!.getBoundingClientRect()
  const x = event.clientX - box.left
  const y = event.clientY - box.top
  const last = grab.trail.at(-1)
  if (last) treatRoughly(grab.id, Math.hypot(x - last.x, y - last.y))
  grab.trail.push({ x, y, at: event.timeStamp })
  if (grab.trail.length > 6) grab.trail.shift()
  if (!isFound(grab.id)) return
  stage?.drag(`shelf:${grab.id}`, x, y)
  if (plain.value) ghost.value = { id: grab.id, x, y }
}

function onRelease(event: PointerEvent) {
  // The click that ends a drag or a long press is not a tap.
  if (skipClick) later(() => (skipClick = false), 60)
  if (spinning?.pointer === event.pointerId) spinning = null
  if (!grab || grab.pointer !== event.pointerId) return
  const { id, moved, trail, startX } = grab
  release()
  if (!moved) return
  const last = trail.at(-1)
  if (!last) return
  if (!isFound(id)) {
    // A swipe across an empty place turns to the next alcove.
    const across = event.clientX - startX
    if (Math.abs(across) > 46) turnTo(alcove.value + (across < 0 ? 1 : -1))
    return
  }
  const from = trail.find(({ at }) => event.timeStamp - at < 110) ?? last
  const seconds = Math.max(0.016, (event.timeStamp - from.at) / 1000)
  const vx = (last.x - from.x) / seconds
  const vy = (last.y - from.y) / seconds
  const { pot, hearth } = layout.value!
  const key = `shelf:${id}`
  const near = (x: number, y: number) =>
    Math.abs(x - pot.x) < pot.r * 1.5 && Math.abs(y - pot.y) < pot.r * 1.5
  if (Math.hypot(vx, vy) > THROW_SPEED) {
    const fall = (pot.y - last.y) / (vy || 1)
    if (fall > 0 && fall < 0.6 && near(last.x + vx * fall, pot.y)) {
      void choose(id, undefined, key)
      return
    }
    void smashAgainst(id, last.x + vx * 0.24, last.y + vy * 0.24, [vx, vy])
    return
  }
  if (last.x > hearth.left && last.y > hearth.top) {
    void choose(id, undefined, key)
    return
  }
  void goHome(key, id)
}

async function smashAgainst(
  id: string,
  x: number,
  y: number,
  push: [number, number],
) {
  const { width, height } = size.value
  const { r } = homeOf(id)
  const clamp = (value: number, most: number) =>
    Math.max(r, Math.min(most - r, value))
  await stage?.send(
    `shelf:${id}`,
    { x: clamp(x, width), y: clamp(y, height), r: r * 1.25 },
    { ms: 190 },
  )
  if (!gone) shatter(id, push)
}

function onCancel(event: PointerEvent) {
  if (spinning?.pointer === event.pointerId) spinning = null
  if (!grab || grab.pointer !== event.pointerId) return
  const { id, moved } = grab
  release()
  if (moved && isFound(id)) void goHome(`shelf:${id}`, id)
}

// ---- Getting about ---------------------------------------------------------

function turnTo(next: number) {
  closeLook()
  alcove.value = (next + COLLECTIONS.length) % COLLECTIONS.length
  sounds.play('page')
}

function open(next: Sheet) {
  closeLook()
  sheet.value = next
  if (next !== 'ending') sounds.play('page')
}

function onSettingsClosed() {
  sheet.value = null
  first.value = first.value && isFound(first.value) ? first.value : null
  if (!first.value) stage?.drop('a')
  if (store.newest.length === 0) {
    said.value = null
    tried.value = new Set()
  }
}

function fromBench(id: string, event: MouseEvent) {
  const box = room.value!.getBoundingClientRect()
  const chip = (event.currentTarget as HTMLElement).getBoundingClientRect()
  void choose(id, {
    x: chip.left + chip.width / 2 - box.left,
    y: chip.top + 22 - box.top,
    r: 18,
  })
}

function fromGrimoire(id: string) {
  sheet.value = null
  void choose(id)
}

function lookFromGrimoire(id: string) {
  sheet.value = null
  alcove.value = elementOf(id)!.alcove
  look(id)
}

function goFromLectern(next: number) {
  sheet.value = null
  turnTo(next)
}

function focusPlace(index: number) {
  cursor.value = Math.max(0, Math.min(29, index))
  shelves.value?.querySelectorAll<HTMLElement>('button')[cursor.value]?.focus()
}

function onKey(event: KeyboardEvent) {
  if (sheet.value || event.ctrlKey || event.metaKey || event.altKey) return
  const onShelf = shelves.value?.contains(event.target as Node) === true
  const columns = layout.value?.columns ?? 6
  const steps: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -columns,
    ArrowDown: columns,
  }
  if (onShelf && event.key in steps)
    focusPlace(cursor.value + steps[event.key]!)
  else if (event.key === 'PageDown') turnTo(alcove.value + 1)
  else if (event.key === 'PageUp') turnTo(alcove.value - 1)
  else if (event.key === '/') open('search')
  else if (event.key === 'm')
    store.setSettings({ muted: !settings.value.muted })
  else if (onShelf && event.key === 'i') look(shelf.value[cursor.value]!.id)
  else if (event.key === 'Escape' && (looking.value || first.value)) {
    if (looking.value) closeLook()
    else putBack()
  } else return
  event.preventDefault()
}

defineExpose({ open })
</script>

<style scoped>
.lab-room {
  --lab-ink: #f7e6c4;
  --lab-size: 1;
  color: var(--lab-ink);
  background: radial-gradient(circle at 60% 40%, #3a2018, #120b0d 75%);
}
.lab-plain:not(.lab-contrast) {
  background:
    radial-gradient(circle at 60% 40%, #1a0e0a8c, #120b0de6 80%),
    url('/alchemy-lab/art/ui/wall.webp') center / 30rem #120b0d;
}
.lab-large {
  --lab-size: 1.18;
}
.lab-huge {
  --lab-size: 1.36;
}
.lab-room button:focus-visible {
  outline: 3px solid #ffe08a;
  outline-offset: -2px;
}
.lab-key,
.lab-sign {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 2.5rem;
  border: 1px solid #c79a4f73;
  border-radius: 0.7rem;
  background: #1c100de0;
}
.lab-key {
  flex: none;
  width: 2.75rem;
}
.lab-key :deep(svg),
.lab-key :deep(.iconify) {
  width: 1.4rem;
  height: 1.4rem;
}
.lab-sign {
  gap: 0.6rem;
  flex: 1;
  min-width: 0;
  padding: 0 0.7rem;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: calc(1.05rem * var(--lab-size));
  font-weight: 700;
}
.lab-count {
  flex: none;
  font-size: 0.8em;
  opacity: 0.85;
}
.lab-full {
  border-color: #ffd070;
  background: linear-gradient(#5a3a12, #2a1a0ae0);
  box-shadow: 0 0 0.9rem #ffb64755;
}
.lab-star {
  flex: none;
  width: 1rem;
  height: 1rem;
  color: #ffd070;
}
.lab-gilt {
  filter: sepia(1) saturate(3.2) hue-rotate(-8deg) brightness(1.15);
}
.lab-arrived {
  animation: lab-arrive 0.7s ease-out;
}
@keyframes lab-arrive {
  30% {
    background: #a06a1f;
    box-shadow: 0 0 1.4rem #ffc75f;
  }
}
.lab-place {
  position: absolute;
  touch-action: none;
  cursor: grab;
  border-radius: 0.6rem;
}
.lab-locked {
  cursor: help;
}
.lab-plate {
  position: absolute;
  left: 50%;
  display: -webkit-box;
  width: max-content;
  max-width: 100%;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  padding: 0 0.15rem;
  translate: -50% 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: calc(var(--lab-plate, 0.69rem) * var(--lab-size));
  font-weight: 600;
  line-height: 1.08;
  text-align: center;
  text-shadow:
    0 1px 2px #000,
    0 0 4px #000;
}
.lab-locked .lab-plate {
  opacity: 0.6;
}
.lab-tried {
  opacity: 0.6;
}
.lab-contrast .lab-plate {
  border-radius: 0.25rem;
  background: #000;
  color: #fff;
  opacity: 1;
}
.lab-pot {
  position: absolute;
  border-radius: 50%;
}
.lab-pot-plain {
  background: url('/alchemy-lab/art/ui/cauldron.webp') center / contain
    no-repeat;
  filter: drop-shadow(0 0 1.6rem #59c46b40);
}
.lab-waiting {
  position: absolute;
  border-radius: 50%;
}
.lab-words {
  position: absolute;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 0.75rem;
  text-align: center;
  text-shadow:
    0 1px 3px #000,
    0 0 9px #000;
  pointer-events: none;
}
.lab-ghost {
  position: absolute;
  z-index: 6;
  width: 4rem;
  translate: -50% -50%;
  pointer-events: none;
}
.lab-line,
.lab-more {
  text-wrap: balance;
}
.lab-line {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: calc(1.08rem * var(--lab-size));
  font-weight: 700;
  line-height: 1.15;
}
.lab-more {
  font-size: calc(0.85rem * var(--lab-size));
  line-height: 1.2;
}
.lab-contrast .lab-words {
  background: #000d;
}
.lab-bench {
  position: absolute;
  display: flex;
  gap: 0.25rem;
  overflow: auto hidden;
  padding: 0.35rem 0.5rem;
  border-top: 2px solid #b98b42;
  background: linear-gradient(#4a2a1a, #28150f);
}
.lab-chip {
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
  width: 3.9rem;
}
.lab-chip-orb,
.lab-chip-icon {
  width: 2.35rem;
  height: 2.35rem;
}
.lab-chip-icon {
  display: grid;
  place-items: center;
  border: 1px solid #c79a4f;
  border-radius: 50%;
  background: #1c100d;
}
.lab-chip-name {
  width: 100%;
  overflow: hidden;
  font-size: 0.69rem;
  line-height: 1.1;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lab-toast {
  position: absolute;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: max-content;
  padding: 0.6rem 1rem;
  translate: -50% 0;
  border: 1px solid #ffcf70;
  border-radius: 0.9rem;
  background: #2a1710f5;
  box-shadow: 0 0 2rem #ffb64766;
  pointer-events: none;
}
@media (max-height: 520px) {
  .lab-key,
  .lab-sign {
    height: 2.2rem;
  }
  .lab-chip-orb,
  .lab-chip-icon {
    width: 1.7rem;
    height: 1.7rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .lab-arrived {
    animation: none;
  }
}
</style>
