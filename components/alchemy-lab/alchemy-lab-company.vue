<template>
  <div>
    <button
      type="button"
      class="lab-portrait"
      :style="frame"
      :aria-label="
        knows('portrait')
          ? 'The portrait. Look behind it'
          : `The portrait on the wall. ${POSES[pose]}`
      "
      data-testid="lab-portrait"
      @click="onPortrait"
    >
      <img :src="labArt(`portrait-${pose}`)" alt="" draggable="false" />
    </button>

    <button
      v-for="{ id, says } in here"
      :key="id"
      type="button"
      class="lab-pet"
      :class="{ 'lab-pet-happy': happy === id }"
      :style="spotStyle(places[id])"
      :aria-label="`Say hello to the ${id}`"
      :data-pet="id"
      @click="greet(id, says)"
    >
      <img :src="labArt(`familiar-${id}`)" alt="" draggable="false" />
    </button>

    <button
      v-if="passing"
      type="button"
      class="lab-wisp"
      :class="{ 'lab-wisp-still': calm }"
      :style="wispStyle"
      aria-label="A small light, passing by"
      data-testid="lab-wisp"
      @click="notice"
      @animationend="leave"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useAlchemyLabStore } from '~/stores/alchemyLabStore'
import { type Familiar, FAMILIARS, labArt } from '~/utils/alchemyLab'
import type { LabSound } from '~/utils/alchemyLabStage/sound'
import type { Box, Spot } from '~/utils/alchemyLabStage/stage'

const POSES = [
  'Somebody in a heavy coat, sitting up straight',
  'Somebody in a heavy coat, fast asleep',
  'Somebody in a heavy coat, having tea',
  'Somebody in a heavy coat, holding up a globe',
  'An empty chair, and a hat',
]
const FIRST_LIGHT_MS = 170_000
const NEXT_LIGHT_MS = 380_000
const MIDNIGHT_MS = 9_000
const WISP_SECONDS = 15

const props = defineProps<{
  portrait: Box
  places: Record<Familiar, Spot>
  hearth: Box
  calm: boolean
}>()
const emit = defineEmits<{
  say: [line: string, more?: string]
  sound: [sound: LabSound]
  secret: [id: string]
  behind: []
}>()
const store = useAlchemyLabStore()

const knows = (id: string) => id in store.progress.secrets
const here = computed(() => FAMILIARS.filter(({ id }) => store.found.has(id)))

const pose = ref(0)
/** The pose somebody looked at last, if they have looked at all. */
let remembered: number | null = null

/** Called whenever nobody can be watching the wall. */
function turnAway() {
  if (Math.random() < 0.45) return
  pose.value =
    (pose.value + 1 + Math.floor(Math.random() * (POSES.length - 1))) %
    POSES.length
}
function onPortrait() {
  if (knows('portrait')) {
    emit('behind')
    return
  }
  const before = remembered
  remembered = pose.value
  if (before !== null && before !== pose.value) {
    emit('say', 'It was not sitting like that before.', 'It looks innocent.')
    emit('secret', 'portrait')
    return
  }
  emit('sound', 'page')
  emit('say', `${POSES[pose.value]}.`, 'No name on the frame.')
}

const greeted = new Set<Familiar>()
const happy = ref<Familiar | null>(null)
let settling: ReturnType<typeof setTimeout> | null = null
function greet(id: Familiar, says: string) {
  greeted.add(id)
  happy.value = id
  if (settling) clearTimeout(settling)
  settling = setTimeout(() => (happy.value = null), 700)
  emit('sound', id)
  emit('say', says)
  if (greeted.size === FAMILIARS.length) emit('secret', 'company')
}

const passing = ref(false)
let light: ReturnType<typeof setTimeout> | null = null
const wispStyle = computed(() => {
  const { left, top, right, bottom } = props.hearth
  return {
    top: `${top + (bottom - top) * 0.2}px`,
    left: `${left}px`,
    '--lab-across': `${right - left - 44}px`,
    '--lab-down': `${(bottom - top) * 0.16}px`,
    '--lab-wisp': `${WISP_SECONDS}s`,
  }
})
function expect(ms: number) {
  light = setTimeout(() => {
    if (document.hidden) {
      expect(NEXT_LIGHT_MS / 4)
      return
    }
    passing.value = true
    emit('sound', 'visitor')
  }, ms)
}
function leave() {
  passing.value = false
  expect(NEXT_LIGHT_MS * (0.8 + Math.random() * 0.5))
}
function notice() {
  leave()
  emit('say', 'The light stops, and looks at you.', 'Then it goes on its way.')
  emit('secret', 'visitor')
}

const spotStyle = ({ x, y, r }: Spot) => ({
  left: `${x - r}px`,
  top: `${y - r}px`,
  width: `${r * 2}px`,
  height: `${r * 2}px`,
})
const frame = computed(() => {
  const { left, top, right, bottom } = props.portrait
  return {
    left: `${left}px`,
    top: `${top}px`,
    width: `${right - left}px`,
    height: `${bottom - top}px`,
  }
})

onMounted(() =>
  expect(new Date().getHours() === 0 ? MIDNIGHT_MS : FIRST_LIGHT_MS),
)
onBeforeUnmount(() => {
  if (light) clearTimeout(light)
  if (settling) clearTimeout(settling)
})
defineExpose({ turnAway })
</script>

<style scoped>
.lab-portrait,
.lab-pet,
.lab-wisp {
  position: absolute;
}
.lab-portrait {
  overflow: hidden;
  border: clamp(3px, 0.35vw, 6px) solid #a77b36;
  border-radius: 0.35rem;
  background: #1c130d;
  box-shadow:
    0 3px 10px #000a,
    inset 0 0 0 1px #3d280f;
}
.lab-portrait img,
.lab-pet img {
  width: 100%;
  height: 100%;
}
.lab-portrait img {
  object-fit: cover;
  filter: brightness(0.82);
}
.lab-pet img {
  object-fit: contain;
  object-position: bottom;
  filter: drop-shadow(0 3px 4px #000a);
}
.lab-pet[data-pet='bat'] img {
  object-position: top;
}
.lab-pet-happy img {
  animation: lab-happy 0.6s ease-in-out;
}
@keyframes lab-happy {
  30% {
    scale: 1.06 0.92;
  }
  65% {
    scale: 0.96 1.08;
  }
}
.lab-wisp {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    #fff 0 8%,
    #bff7ff 16%,
    #6fd3ff66 38%,
    transparent 68%
  );
  animation: lab-wander var(--lab-wisp) linear forwards;
}
.lab-wisp-still {
  animation: lab-wisp-fade var(--lab-wisp) linear forwards;
  translate: calc(var(--lab-across) / 2) 0;
}
@keyframes lab-wander {
  0% {
    opacity: 0;
    translate: 0 0;
  }
  12% {
    opacity: 1;
  }
  30% {
    translate: calc(var(--lab-across) * 0.3) var(--lab-down);
  }
  55% {
    translate: calc(var(--lab-across) * 0.52) calc(var(--lab-down) * -0.4);
  }
  78% {
    translate: calc(var(--lab-across) * 0.8) calc(var(--lab-down) * 0.8);
  }
  90% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    translate: var(--lab-across) 0;
  }
}
@keyframes lab-wisp-fade {
  0%,
  100% {
    opacity: 0;
  }
  15%,
  85% {
    opacity: 1;
  }
}
</style>
