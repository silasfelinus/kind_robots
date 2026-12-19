<!-- /components/slime-city-tutorial.vue -->
<!--
  New-player tutorial coach (Silas, 2026-12-03 PT: "we should have a full
  tutorial for new users"). The first-visit offer, then a coach mark that
  rings the real control each step is about: through the rigged first fight,
  then a short tour of the other screens. Every step can be skipped. The ring
  never blocks the board; the board itself only accepts the step's move.
-->
<template>
  <div
    v-if="coach.phase !== 'idle'"
    class="sct"
    :class="{ calm: reduced }"
    data-testid="slime-tutorial"
  >
    <dialog
      v-if="coach.phase === 'offer'"
      ref="offerDialog"
      class="sct-offer"
      aria-labelledby="slime-tutorial-offer-title"
      aria-describedby="slime-tutorial-offer-body"
      data-testid="slime-tutorial-offer"
      :data-offer="coach.offer"
      @cancel.prevent="coach.decline()"
    >
      <SlimeCityArtwork
        class="sct-portrait sct-offer-portrait"
        :image-id="narratorImage"
        :fallback-image-id="slimeArtId('crews', 'exchange')"
        alt=""
        fallback="◆"
        compact
        :data-mood="narration.mood"
        data-testid="slime-tutorial-portrait"
      />
      <p class="sct-speaker">{{ TUTORIAL_NARRATOR }}</p>
      <p class="sct-kicker">
        {{
          coach.offer === 'first-game'
            ? 'YOUR FIRST FIGHT?'
            : 'FIRST NIGHT IN TOWN?'
        }}
      </p>
      <h2 id="slime-tutorial-offer-title">
        {{
          coach.offer === 'first-game'
            ? 'WANT A PRACTICE ROUND?'
            : 'LEARN TO FIGHT'
        }}
      </h2>
      <p id="slime-tutorial-offer-body">
        <span class="sct-quip">{{ narration.line }}</span>
        One rigged fight against a soft rival, then a quick walk around the
        city. A few minutes. No Meat on the line.
      </p>
      <div class="sct-actions">
        <button
          ref="startButton"
          type="button"
          class="sct-go"
          data-testid="slime-tutorial-start"
          @click="coach.start()"
        >
          TEACH ME ›
        </button>
        <button
          type="button"
          class="sct-skip"
          data-testid="slime-tutorial-decline"
          @click="coach.decline()"
        >
          {{ coach.offer === 'first-game' ? 'JUST LET ME FIGHT' : 'NOT NOW' }}
        </button>
      </div>
      <button
        v-if="coach.offer === 'arrival'"
        type="button"
        class="sct-quick-link"
        data-testid="slime-tutorial-quick"
        @click="coach.openQuick()"
      >
        SHOW ME THE 3-STEP VERSION
      </button>
      <small>Play it any time from Settings.</small>
    </dialog>

    <template v-else-if="step">
      <div
        v-if="ring"
        class="sct-ring"
        :class="'is-' + step.mode"
        :style="ringStyle"
        aria-hidden="true"
        data-testid="slime-tutorial-ring"
      ></div>
      <div
        v-else-if="step.mode !== 'watch'"
        class="sct-dim"
        aria-hidden="true"
      ></div>
      <section
        ref="coachCard"
        class="sct-coach"
        :class="['is-' + step.mode, { 'at-center': cardTop === null }]"
        :style="cardTop === null ? undefined : { top: cardTop + 'px' }"
        aria-labelledby="slime-tutorial-title"
        data-testid="slime-tutorial-coach"
        :data-step="step.id"
      >
        <div class="sct-meter" aria-hidden="true">
          <i :style="{ width: (coach.position / coach.total) * 100 + '%' }" />
        </div>
        <p class="sct-kicker">
          {{ coach.phase === 'battle' ? 'TUTORIAL FIGHT' : 'CITY TOUR' }} ·
          {{ coach.position }} / {{ coach.total }}
        </p>
        <div class="sct-dialogue">
          <SlimeCityArtwork
            class="sct-portrait"
            :image-id="narratorImage"
            :fallback-image-id="slimeArtId('crews', 'exchange')"
            alt=""
            fallback="◆"
            compact
            :data-mood="narration.mood"
            data-testid="slime-tutorial-portrait"
          />
          <div aria-live="polite" aria-atomic="true">
            <p class="sct-speaker">{{ TUTORIAL_NARRATOR }}</p>
            <h2 id="slime-tutorial-title">{{ step.title }}</h2>
            <p>
              <span class="sct-quip">{{ narration.line }}</span>
              {{ step.body }}
            </p>
          </div>
        </div>
        <div class="sct-actions">
          <button
            v-if="step.mode === 'read'"
            type="button"
            class="sct-go"
            data-testid="slime-tutorial-next"
            @click="coach.next()"
          >
            {{ nextLabel }}
          </button>
          <span v-else class="sct-wait" data-testid="slime-tutorial-wait">{{
            step.mode === 'act' ? 'YOUR MOVE' : 'WATCH…'
          }}</span>
          <button
            type="button"
            class="sct-skip"
            data-testid="slime-tutorial-skip"
            @click="coach.skip()"
          >
            SKIP TUTORIAL
          </button>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useSlimeCityStore } from '~/stores/slimeCity'
import { useSlimeCityTutorialStore } from '~/stores/slimeCityTutorial'
import { slimeArtId } from '~/utils/slimeCity/artManifest'
import {
  TUTORIAL_NARRATOR,
  tutorialNarration,
} from '~/utils/slimeCity/tutorial'

const lab = useSlimeCityStore()
const coach = useSlimeCityTutorialStore()

const step = computed(() => {
  const battle = coach.battleStep
  if (battle) return battle
  const tour = coach.tourStep
  return tour ? { ...tour, mode: 'read' as const } : null
})
const narration = computed(() => tutorialNarration(step.value?.id ?? 'offer'))
const narratorImage = computed(() =>
  slimeArtId('bosses', 'exchange/' + narration.value.mood),
)
const nextLabel = computed(() => {
  if (coach.phase === 'battle' && step.value?.id === 'win')
    return 'TOUR THE CITY ›'
  if (coach.phase === 'tour' && coach.position === coach.total)
    return 'LET ME PLAY ›'
  return 'NEXT ›'
})

const osReduced = ref(false)
const reduced = computed(() => lab.reducedMotion || osReduced.value)

type Box = { x: number; y: number; w: number; h: number }
/** The ringed control, measured in viewport pixels. */
const ring = ref<Box | null>(null)
/** Where the coach card sits: clear of the ring and the move's controls. */
const cardTop = ref<number | null>(null)
const coachCard = ref<HTMLElement | null>(null)
const PAD = 6
function boxOf(selector: string): Box | null {
  const box = selector
    ? document.querySelector<HTMLElement>(selector)?.getBoundingClientRect()
    : undefined
  return box && box.width >= 2 && box.height >= 2
    ? { x: box.left, y: box.top, w: box.width, h: box.height }
    : null
}
function overlap(a: Box, top: number, height: number): number {
  return Math.max(0, Math.min(a.y + a.h, top + height) - Math.max(a.y, top))
}
function measure(): void {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const box = boxOf(coach.target)
  if (!box) {
    ring.value = null
    cardTop.value = null
    return
  }
  const x = Math.max(2, box.x - PAD)
  const y = Math.max(2, box.y - PAD)
  ring.value = {
    x,
    y,
    w: Math.min(vw - 2, box.x + box.w + PAD) - x,
    h: Math.min(vh - 2, box.y + box.h + PAD) - y,
  }
  const shell = boxOf('[data-testid="slime-city-shell"]')
  const top = Math.max(8, shell?.y ?? 8)
  const bottom = Math.min(vh - 8, shell ? shell.y + shell.h - 8 : vh - 8)
  const height = coachCard.value?.offsetHeight ?? 160
  const avoid = [ring.value, ...coach.keep.map(boxOf)].filter(
    (b): b is Box => !!b,
  )
  const spots = [
    bottom - height,
    top,
    Math.round((top + bottom - height) / 2),
  ].map((at) => Math.max(top, Math.min(at, bottom - height)))
  const cost = (at: number) =>
    avoid.reduce((sum, b) => sum + overlap(b, at, height), 0)
  cardTop.value = spots.reduce((best, at) =>
    cost(at) < cost(best) ? at : best,
  )
}
const ringStyle = computed(() => {
  const r = ring.value
  return r
    ? {
        transform: `translate(${r.x}px, ${r.y}px)`,
        width: r.w + 'px',
        height: r.h + 'px',
      }
    : undefined
})

let timer: ReturnType<typeof setInterval> | undefined
function track(on: boolean): void {
  clearInterval(timer)
  timer = undefined
  if (!on) return
  measure()
  timer = setInterval(measure, 200)
}
const offerDialog = ref<HTMLDialogElement | null>(null)
const startButton = ref<HTMLButtonElement | null>(null)
let offerWait: ReturnType<typeof setTimeout> | undefined
/** The site intro, its welcome or a popup goes first; the offer waits. */
async function openOffer(): Promise<void> {
  clearTimeout(offerWait)
  await nextTick()
  const dialog = offerDialog.value
  if (!dialog || dialog.open || coach.phase !== 'offer') return
  if (document.querySelector('dialog[open], .loading-overlay')) {
    offerWait = setTimeout(openOffer, 800)
    return
  }
  dialog.showModal()
  startButton.value?.focus()
}
watch(
  () => coach.phase,
  (phase) => {
    track(phase === 'battle' || phase === 'tour')
    if (phase === 'offer') void openOffer()
  },
)
watch(
  () => [coach.phase, coach.step, coach.target],
  () => nextTick(measure),
)
/** Leaving the tutorial board by a tab or the VS button ends the lesson. */
watch(
  () => lab.view,
  (view) => {
    if (view !== 'clash') coach.leftBoard()
  },
)
onMounted(() => {
  osReduced.value = !!window.matchMedia?.('(prefers-reduced-motion: reduce)')
    .matches
  window.addEventListener('resize', measure)
  track(coach.phase === 'battle' || coach.phase === 'tour')
  if (coach.phase === 'offer') void openOffer()
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', measure)
  clearTimeout(offerWait)
  track(false)
})
</script>

<style scoped>
.sct {
  --sct-ink: #fff6e0;
  --sct-slime: #b9f151;
  --sct-paper: #10161f;
  position: fixed;
  inset: 0;
  z-index: 150;
  pointer-events: none;
  font-family: inherit;
  color: var(--sct-ink);
}
.sct-dim {
  position: absolute;
  inset: 0;
  background: #02060bb3;
}
.sct-ring {
  position: absolute;
  left: 0;
  top: 0;
  border-radius: 1rem;
  border: 3px solid var(--sct-slime);
  box-shadow:
    0 0 0 9999px #02060b8c,
    0 0 18px 2px #b9f15199;
  transition:
    transform 0.28s ease,
    width 0.28s ease,
    height 0.28s ease;
  animation: sct-pulse 1.6s ease-in-out infinite;
}
.sct-ring.is-watch {
  box-shadow:
    0 0 0 9999px #02060b40,
    0 0 18px 2px #b9f15166;
}
.sct.calm .sct-ring {
  transition: none;
  animation: none;
}
@media (prefers-reduced-motion: reduce) {
  .sct-ring {
    transition: none;
    animation: none;
  }
}
@keyframes sct-pulse {
  50% {
    border-color: #e9ff9e;
    box-shadow:
      0 0 0 9999px #02060b8c,
      0 0 30px 6px #b9f151cc;
  }
}
.sct-coach,
.sct-offer {
  position: absolute;
  left: 50%;
  width: min(25rem, calc(100vw - 1rem));
  box-sizing: border-box;
  transform: translateX(-50%);
  pointer-events: auto;
  padding: 0.7rem 0.85rem 0.75rem;
  border: 2px solid var(--sct-slime);
  border-radius: 1rem;
  background: linear-gradient(160deg, #1b2a1a 0%, var(--sct-paper) 55%);
  box-shadow:
    0 10px 30px #000c,
    inset 0 0 0 1px #ffffff14;
}
.sct-coach.at-center {
  top: 50%;
  transform: translate(-50%, -50%);
}
.sct-offer {
  position: fixed;
  inset: 0;
  margin: auto;
  height: fit-content;
  transform: none;
  width: min(24rem, calc(100vw - 2rem));
  padding: 1.1rem 1.1rem 0.9rem;
  color: var(--sct-ink);
  text-align: center;
}
.sct-quick-link {
  display: block;
  margin: 0.6rem auto 0.35rem;
  padding: 0.3rem 0.5rem;
  border: 0;
  background: none;
  color: var(--sct-slime);
  font: inherit;
  font-size: 0.78rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}
.sct-offer::backdrop {
  background: #02060bcc;
}
.sct-dialogue {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: 0.65rem;
  margin-top: 0.3rem;
}
.sct-portrait {
  width: clamp(3.5rem, 15vw, 5rem);
  height: auto;
  aspect-ratio: 1;
  border: 1px solid var(--sct-slime);
  border-radius: 0.5rem;
}
.sct-offer-portrait {
  width: 5.5rem;
  margin: 0 auto 0.5rem;
}
.sct .sct-speaker {
  color: #ffd76a;
  font-size: 0.72rem;
  font-weight: 900;
  letter-spacing: 0.04em;
}
.sct-quip {
  color: #dbffa0;
  font-style: italic;
}
.sct-meter {
  height: 0.25rem;
  margin-bottom: 0.45rem;
  overflow: hidden;
  border-radius: 1rem;
  background: #ffffff1f;
}
.sct-meter i {
  display: block;
  height: 100%;
  background: var(--sct-slime);
}
.sct-kicker {
  margin: 0;
  font-size: 0.68rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  color: var(--sct-slime);
}
.sct h2 {
  margin: 0.15rem 0 0.25rem;
  font-size: clamp(1.05rem, 4.6vw, 1.3rem);
  font-weight: 900;
  letter-spacing: 0.04em;
  line-height: 1.1;
}
.sct p {
  margin: 0;
  font-size: clamp(0.88rem, 3.7vw, 0.98rem);
  line-height: 1.38;
}
.sct-offer p + p,
.sct-offer #slime-tutorial-offer-body {
  margin-top: 0.4rem;
}
.sct-offer small {
  display: block;
  margin-top: 0.55rem;
  font-size: 0.72rem;
  opacity: 0.72;
}
.sct-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.6rem;
}
.sct-offer .sct-actions {
  justify-content: center;
}
.sct button {
  min-height: 2.75rem;
  padding: 0 1rem;
  border-radius: 0.8rem;
  font: inherit;
  font-weight: 900;
  letter-spacing: 0.06em;
  cursor: pointer;
}
.sct-go {
  border: 2px solid var(--sct-slime);
  background: var(--sct-slime);
  color: #0b1208;
}
.sct-skip {
  margin-left: auto;
  border: 1px solid #ffffff4d;
  background: transparent;
  color: var(--sct-ink);
  font-size: 0.78rem;
}
.sct-offer .sct-skip {
  margin-left: 0;
}
.sct button:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 2px;
}
.sct-wait {
  font-size: 0.78rem;
  font-weight: 900;
  letter-spacing: 0.1em;
  color: var(--sct-slime);
}
/* A phone has no room for the coach's portrait beside the board it teaches. */
@media (max-width: 30rem) {
  .sct-coach {
    padding: 0.45rem 0.6rem 0.5rem;
  }
  .sct-coach .sct-dialogue {
    grid-template-columns: minmax(0, 1fr);
    margin-top: 0.1rem;
  }
  .sct-coach .sct-portrait {
    display: none;
  }
  .sct-coach .sct-meter {
    margin-bottom: 0.25rem;
  }
}
</style>
