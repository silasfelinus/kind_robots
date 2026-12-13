<template>
  <div
    class="ci"
    :class="['ci-' + phase, { 'ci-cameo': cameo, 'ci-calm': reducedMotion }]"
    data-testid="space-couch-cast-intro"
    @click.stop="skip"
  >
    <video
      v-if="clip && !clipFailed && !cameo"
      class="ci-media"
      autoplay
      muted
      playsinline
      preload="auto"
      :poster="still ?? undefined"
      aria-hidden="true"
      @ended="freeze"
      @error="onClipError"
    >
      <source
        v-for="source in castClipSources(clip)"
        :key="source.type"
        :src="source.src"
        :type="source.type"
        @error="onClipError"
      />
    </video>
    <img
      v-else-if="still"
      class="ci-media ci-still"
      :src="still"
      alt=""
      aria-hidden="true"
    />
    <div v-else class="ci-media ci-monogram" aria-hidden="true">
      {{ name.slice(0, 1) }}
    </div>
    <div class="ci-flash" aria-hidden="true" />
    <div class="ci-shade" aria-hidden="true" />
    <div class="ci-credits" aria-hidden="true">
      <small class="ci-billing">{{ credit.billing }}</small>
      <strong class="ci-name">{{ name }}</strong>
      <span class="ci-actor"
        ><i>played by</i> {{ credit.actor }}
        <em v-if="credit.sting">{{ credit.sting }}</em></span
      >
    </div>
    <span class="sr-only" aria-live="polite">{{ announcement }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { castClipSources } from '~/utils/gameOfCaptains/castClips'

const props = defineProps<{
  name: string
  still: string | null
  credit: { billing: string; actor: string; sting?: string }
  clip?: string | null
  cameo?: boolean
  reducedMotion?: boolean
}>()
const emit = defineEmits<{ done: [] }>()

const ACTION_MS = 2300
const CLIP_LIMIT_MS = 7000
const HOLD_MS = 3400
const CAMEO_HOLD_MS = 2100
const OUT_MS = 450

const phase = ref<'action' | 'freeze' | 'out'>('action')
const clipFailed = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null

const announcement = computed(() =>
  phase.value === 'action'
    ? ''
    : `${props.credit.billing.toLowerCase()} ${props.name}, played by ${props.credit.actor}`,
)

function after(ms: number, step: () => void) {
  if (timer) clearTimeout(timer)
  timer = setTimeout(step, ms)
}

function freeze() {
  if (phase.value !== 'action') return
  phase.value = 'freeze'
  after(props.cameo ? CAMEO_HOLD_MS : HOLD_MS, leave)
}

function leave() {
  if (phase.value === 'out') return
  phase.value = 'out'
  after(OUT_MS, () => emit('done'))
}

function skip() {
  if (phase.value === 'action') freeze()
  else leave()
}

function onClipError() {
  if (clipFailed.value) return
  clipFailed.value = true
  if (phase.value === 'action') after(ACTION_MS, freeze)
}

onMounted(() => {
  if (props.cameo || props.reducedMotion) freeze()
  else after(props.clip ? CLIP_LIMIT_MS : ACTION_MS, freeze)
})
onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>

<style scoped>
.ci {
  position: absolute;
  inset: 0;
  z-index: 3;
  overflow: hidden;
  border-radius: inherit;
  background: radial-gradient(ellipse at center, #1a3350, #070b18);
  cursor: pointer;
  container-type: inline-size;
  transition: opacity 450ms ease;
}
.ci-out {
  opacity: 0;
}
.ci-media {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: var(--ci-fit, cover);
  object-position: var(--ci-position, 50% 22%);
  transform-origin: 50% 30%;
}
.ci-monogram {
  display: grid;
  place-items: center;
  background: linear-gradient(145deg, #3a5068, #1a2638);
  color: #f7c994;
  font:
    900 4rem Georgia,
    serif;
}
.ci-action .ci-still,
.ci-action .ci-monogram {
  animation: ci-roll 2300ms cubic-bezier(0.3, 0.1, 0.2, 1) both;
}
.ci-freeze .ci-media,
.ci-out .ci-media {
  transform: scale(1.06);
  filter: saturate(1.3) contrast(1.08) sepia(0.12);
  transition:
    transform 160ms cubic-bezier(0.2, 0.9, 0.3, 1.4),
    filter 160ms ease;
}
.ci-flash {
  position: absolute;
  inset: 0;
  background: #fff8e8;
  opacity: 0;
  pointer-events: none;
}
.ci-freeze .ci-flash {
  animation: ci-flash 320ms ease-out both;
}
.ci-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    #070b18f5 0%,
    #070b18b8 30%,
    #070b1800 60%
  );
  opacity: 0;
  transition: opacity 260ms ease;
}
.ci-freeze .ci-shade,
.ci-out .ci-shade {
  opacity: 1;
}
.ci-credits {
  position: absolute;
  inset: auto 0 0;
  display: grid;
  justify-items: start;
  gap: 0.25rem;
  padding: clamp(0.9rem, 4cqi, 2rem);
  text-align: left;
  transform: rotate(-2.5deg);
  transform-origin: 0 100%;
}
.ci-credits > * {
  opacity: 0;
  transform: translateX(-1.4rem);
}
.ci-freeze .ci-credits > *,
.ci-out .ci-credits > * {
  animation: ci-slide 420ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.ci-freeze .ci-name {
  animation-delay: 120ms;
}
.ci-freeze .ci-actor {
  animation-delay: 420ms;
}
.ci-billing {
  color: #9de6e8;
  font-size: clamp(0.7rem, 3.4cqi, 1.05rem);
  font-weight: 900;
  letter-spacing: 0.32em;
  text-shadow: 0 2px 6px #000;
}
.ci-name {
  background: linear-gradient(180deg, #fff6df 0%, #f2c893 55%, #c98a4b 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  font:
    italic 700 clamp(2rem, 12.5cqi, 4.6rem) / 0.95 Georgia,
    'Times New Roman',
    serif;
  filter: drop-shadow(0 3px 0 #5a2f1a) drop-shadow(0 6px 14px #000c);
}
.ci-actor {
  color: #fff1dc;
  font:
    600 clamp(1rem, 5.2cqi, 1.8rem) / 1.2 Georgia,
    serif;
  text-shadow: 0 2px 8px #000;
}
.ci-actor i {
  color: #bcdbdf;
  font-size: 0.78em;
  font-weight: 500;
}
.ci-actor em {
  display: block;
  color: #ffb4a0;
  font-size: 0.72em;
  font-style: italic;
}
.ci-cameo .ci-name {
  font-size: clamp(1.4rem, 9cqi, 3rem);
}
@keyframes ci-roll {
  0% {
    transform: scale(1.16) translate(-2.5%, 1.5%) rotate(-0.6deg);
  }
  35% {
    transform: scale(1.12) translate(1.5%, 0.5%) rotate(0.4deg);
  }
  70% {
    transform: scale(1.08) translate(-0.8%, -0.6%) rotate(-0.2deg);
  }
  100% {
    transform: scale(1.03) translate(0, 0) rotate(0);
  }
}
@keyframes ci-flash {
  0% {
    opacity: 0.9;
  }
  100% {
    opacity: 0;
  }
}
@keyframes ci-slide {
  to {
    opacity: 1;
    transform: none;
  }
}
.ci-calm .ci-flash,
.ci-calm.ci-freeze .ci-credits > * {
  animation: none;
}
.ci-calm .ci-credits > * {
  opacity: 1;
  transform: none;
}
@media (prefers-reduced-motion: reduce) {
  .ci-action .ci-still,
  .ci-action .ci-monogram,
  .ci-freeze .ci-flash,
  .ci-freeze .ci-credits > * {
    animation: none;
  }
  .ci-credits > * {
    opacity: 1;
    transform: none;
  }
}
</style>
