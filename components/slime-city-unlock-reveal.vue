<!--
  UNLOCK REVEAL. Silas, 2026-12-03 PT: "We need artistic screens to show
  these unlocks when they happen." A full-screen moment after a win opens a
  crew (and, at the fifth win, the pack shop). It waits for the match report
  to close, plays once per account on this device, and queues when one
  sign-in banks several wins at once.
-->
<template>
  <Teleport to="body">
    <Transition name="sur" mode="out-in">
      <div
        v-if="reveal && visible"
        :key="reveal.key"
        class="sur"
        :class="[
          'is-' + reveal.kind,
          'ink-' + tone,
          { 'sur-calm': lab.reducedMotion },
        ]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sur-title"
        aria-describedby="sur-tagline"
        :data-testid="'slime-unlock-reveal-' + reveal.key"
        @keydown.esc.prevent="lab.dismissReveal()"
      >
        <div class="sur-rays" aria-hidden="true"></div>
        <div class="sur-drips" aria-hidden="true">
          <span
            v-for="(drop, n) in DRIPS"
            :key="n"
            :style="{ '--n': n, '--h': drop + 'rem' }"
          ></span>
        </div>
        <section class="sur-card">
          <figure class="sur-art">
            <SlimeCityArtwork
              class="sur-art-blur"
              :image-id="artId"
              :fallback-image-id="fallbackArtId"
              alt=""
              compact
            />
            <SlimeCityArtwork
              class="sur-art-main"
              :image-id="artId"
              :fallback-image-id="fallbackArtId"
              :alt="artAlt"
              :fallback="glyph"
              compact
            />
            <span class="sur-shine" aria-hidden="true"></span>
          </figure>
          <div class="sur-copy">
            <small class="sur-kicker">
              <span aria-hidden="true">{{
                reveal.kind === 'packs' ? '🥩' : '🔓'
              }}</span>
              {{ reveal.headline }}
              <em v-if="queued > 1">· {{ queued - 1 }} MORE</em>
            </small>
            <h2 id="sur-title" class="sur-title">{{ reveal.title }}</h2>
            <p v-if="team && reveal.kind !== 'packs'" class="sur-motto">
              {{ team.insignia }} {{ team.motto }}
            </p>
            <p id="sur-tagline" class="sur-tagline">{{ reveal.tagline }}</p>
            <p v-if="progressLine" class="sur-progress">{{ progressLine }}</p>
            <div class="sur-actions">
              <button
                ref="primary"
                type="button"
                class="sur-go"
                data-testid="slime-unlock-reveal-primary"
                @click="
                  lab.dismissReveal(reveal.kind === 'packs' ? 'packs' : 'cards')
                "
              >
                {{ primaryLabel }}
              </button>
              <button
                type="button"
                class="sur-quiet"
                data-testid="slime-unlock-reveal-keep-playing"
                @click="lab.dismissReveal()"
              >
                {{
                  reveal.kind === 'welcome' ? "LET'S GO ›" : 'KEEP PLAYING ›'
                }}
              </button>
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useSlimeCityStore } from '~/stores/slimeCity'
import { useSlimeCitySoundStore } from '~/stores/slimeCitySound'
import { useSlimeCityTutorialStore } from '~/stores/slimeCityTutorial'
import { slimeArtId } from '~/utils/slimeCity/artManifest'
import { FACTION_UNLOCK_ORDER } from '~/utils/slimeCity/factionUnlocks'

const lab = useSlimeCityStore()
const coach = useSlimeCityTutorialStore()
const sound = useSlimeCitySoundStore()
const primary = ref<HTMLButtonElement | null>(null)
/** Drip lengths across the top edge, in rem. */
const DRIPS = [2.4, 4.8, 1.6, 6.2, 3.1, 5.4, 2, 7, 3.6]

const reveal = computed(() => lab.activeReveal)
/** Never over the tutorial: the welcome waits until the lesson is done. */
const visible = computed(() => coach.phase === 'idle')
const queued = computed(() => lab.pendingReveals.length)
const team = computed(() =>
  reveal.value?.team
    ? (lab.teams.find((item) => item.id === reveal.value!.team) ?? null)
    : null,
)
const tone = computed(() =>
  reveal.value?.kind === 'packs' ? 'meat' : (team.value?.color ?? 'green'),
)
/** Commissioned paintings (UNLOCK-REVEALS-2026-12-03) once they are wired. */
const artId = computed(() =>
  reveal.value ? slimeArtId('ui', 'unlock-' + reveal.value.key) : null,
)
const fallbackArtId = computed(() =>
  reveal.value?.kind === 'packs'
    ? slimeArtId('rewards', 'street-pack')
    : team.value
      ? slimeArtId('crews', team.value.id)
      : null,
)
const artAlt = computed(() =>
  reveal.value?.kind === 'packs'
    ? 'A Street Pack of Meat cards, torn open'
    : (team.value?.name ?? 'Crew') + ' crew poster',
)
const glyph = computed(() =>
  reveal.value?.kind === 'packs' ? 'PACK' : (team.value?.insignia ?? '◇'),
)
const primaryLabel = computed(() =>
  reveal.value?.kind === 'packs'
    ? 'OPEN THE PACK SHOP ›'
    : reveal.value?.kind === 'welcome'
      ? 'SEE YOUR CARDS'
      : 'VIEW THEIR CARDS',
)
const progressLine = computed(() => {
  if (!reveal.value || reveal.value.kind === 'packs') return ''
  if (reveal.value.kind === 'welcome')
    return 'Win a match to unlock ' + teamName(FACTION_UNLOCK_ORDER[0]!) + '.'
  const index = FACTION_UNLOCK_ORDER.indexOf(reveal.value.team!)
  const next = FACTION_UNLOCK_ORDER[index + 1]
  return (
    'CREW ' +
    (index + 2) +
    ' OF 6' +
    (next ? ' · NEXT WIN OPENS ' + teamName(next) : ' · EVERY CREW IS OPEN')
  )
})
function teamName(id: string): string {
  return lab.teams.find((item) => item.id === id)?.name ?? id
}

watch(
  () => (visible.value ? reveal.value?.key : undefined),
  async (key) => {
    if (!key) return
    sound.cue('legend')
    await nextTick()
    primary.value?.focus()
  },
  { immediate: true },
)
</script>

<style scoped>
.sur {
  --ink: #b9f151;
  --ink-deep: #3d6b12;
  position: fixed;
  inset: 0;
  z-index: 80;
  display: grid;
  place-items: center;
  overflow: hidden;
  padding: max(0.75rem, env(safe-area-inset-top)) 1rem
    max(0.75rem, env(safe-area-inset-bottom));
  background:
    radial-gradient(
      ellipse at 50% 40%,
      color-mix(in srgb, var(--ink) 30%, transparent),
      transparent 62%
    ),
    #05080bf2;
  color: #f3f7ef;
  font-family: system-ui, sans-serif;
  isolation: isolate;
}
.ink-blue {
  --ink: #5fd2ff;
  --ink-deep: #0d4a66;
}
.ink-purple {
  --ink: #ff6fd8;
  --ink-deep: #5a1350;
}
.ink-green {
  --ink: #b9f151;
  --ink-deep: #3d6b12;
}
.ink-red {
  --ink: #ff6a3d;
  --ink-deep: #6b1c08;
}
.ink-gold {
  --ink: #ffd56b;
  --ink-deep: #6b4a08;
}
.ink-meat {
  --ink: #ff8fa3;
  --ink-deep: #6b0f22;
}
.sur-rays {
  position: absolute;
  inset: -50%;
  z-index: -1;
  background: repeating-conic-gradient(
    from 0deg,
    color-mix(in srgb, var(--ink) 16%, transparent) 0deg 7deg,
    transparent 7deg 18deg
  );
  mask-image: radial-gradient(circle, #000 18%, transparent 58%);
  animation: sur-spin 40s linear infinite;
}
.sur-drips {
  position: absolute;
  inset: 0 0 auto;
  z-index: 2;
  display: flex;
  justify-content: space-around;
  height: 0;
  pointer-events: none;
}
.sur-drips span {
  position: relative;
  width: clamp(0.6rem, 2.2vw, 1.4rem);
  height: var(--h);
  border-radius: 0 0 999px 999px;
  background: linear-gradient(var(--ink), var(--ink-deep));
  box-shadow: 0 0 14px color-mix(in srgb, var(--ink) 60%, transparent);
  transform-origin: top;
  animation: sur-drip 1.6s cubic-bezier(0.3, 0.7, 0.3, 1) calc(var(--n) * 0.07s)
    both;
}
.sur-drips span::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -0.55em;
  width: 70%;
  aspect-ratio: 1;
  border-radius: 50% 50% 50% 0;
  background: var(--ink-deep);
  transform: translateX(-50%) rotate(-45deg);
}
.sur-card {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: clamp(0.8rem, 2.5vw, 2rem);
  align-items: center;
  width: min(100%, 76rem);
  max-height: 100%;
  container-type: inline-size;
  animation: sur-rise 0.7s cubic-bezier(0.2, 0.9, 0.2, 1.15) both;
}
.sur-art {
  position: relative;
  margin: 0;
  aspect-ratio: 1216 / 832;
  max-height: 78vh;
  overflow: hidden;
  border: 4px solid var(--ink);
  border-radius: 1.2rem;
  box-shadow:
    0 0 0 4px #000,
    0 0 40px color-mix(in srgb, var(--ink) 70%, transparent),
    0 0 120px color-mix(in srgb, var(--ink) 35%, transparent);
  animation: sur-art-in 0.9s cubic-bezier(0.2, 0.9, 0.2, 1) 0.1s both;
}
.sur-art :deep(.slime-art) {
  position: absolute;
  inset: 0;
}
.sur-art-blur :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: blur(18px) saturate(1.4) brightness(0.55);
  transform: scale(1.15);
}
.sur-art-main :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
.sur-art-main :deep(.slime-art-fallback) {
  display: grid;
  place-items: center;
  height: 100%;
  color: var(--ink);
  font-size: clamp(3rem, 14cqw, 9rem);
  font-weight: 1000;
  text-shadow: 0 0 30px var(--ink);
}
.sur-shine {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    115deg,
    transparent 35%,
    #ffffff55 48%,
    transparent 60%
  );
  transform: translateX(-120%);
  animation: sur-shine 1.4s ease-out 0.8s both;
}
.sur-copy {
  display: grid;
  gap: 0.55rem;
  justify-items: start;
  min-width: 0;
}
.sur-kicker {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  align-items: center;
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  background: var(--ink);
  color: #071006;
  font-size: clamp(0.7rem, 1.6vw, 0.95rem);
  font-weight: 1000;
  letter-spacing: 0.16em;
  animation: sur-slam 0.5s cubic-bezier(0.2, 1.6, 0.4, 1) 0.35s both;
}
.sur-kicker em {
  font-style: normal;
  opacity: 0.7;
}
.sur-title {
  margin: 0;
  color: #fff;
  font-size: clamp(1.9rem, 5.2vw, 4.4rem);
  font-weight: 1000;
  font-style: italic;
  line-height: 0.92;
  letter-spacing: -0.03em;
  text-transform: uppercase;
  overflow-wrap: break-word;
  text-shadow:
    0 0 12px var(--ink),
    0 0 36px color-mix(in srgb, var(--ink) 70%, transparent),
    4px 4px 0 var(--ink-deep);
  animation:
    sur-slam 0.6s cubic-bezier(0.2, 1.6, 0.4, 1) 0.5s both,
    sur-glow 2.4s ease-in-out 1.2s infinite alternate;
}
.sur-motto {
  margin: 0;
  color: var(--ink);
  font-weight: 900;
  font-style: italic;
}
.sur-tagline {
  margin: 0;
  max-width: 34rem;
  font-size: clamp(0.92rem, 1.5vw, 1.15rem);
  line-height: 1.4;
  animation: sur-fade 0.6s ease-out 0.75s both;
}
.sur-progress {
  margin: 0;
  color: #c9d8d2;
  font-size: 0.72rem;
  font-weight: 900;
  letter-spacing: 0.14em;
}
.sur-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  margin-top: 0.3rem;
  animation: sur-fade 0.5s ease-out 0.95s both;
}
.sur-actions button {
  min-height: 2.9rem;
  padding: 0.55rem 1.2rem;
  border-radius: 0.8rem;
  font: inherit;
  font-weight: 1000;
  letter-spacing: 0.08em;
  cursor: pointer;
}
.sur-go {
  border: 3px solid #000;
  background: var(--ink);
  color: #071006;
  box-shadow:
    0 5px 0 var(--ink-deep),
    0 0 24px color-mix(in srgb, var(--ink) 60%, transparent);
}
.sur-go:hover,
.sur-go:focus-visible {
  transform: translateY(-1px) rotate(-1deg);
}
.sur-quiet {
  border: 2px solid color-mix(in srgb, var(--ink) 60%, #fff);
  background: transparent;
  color: #f3f7ef;
}
.sur-actions button:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 3px;
}
.sur-enter-active,
.sur-leave-active {
  transition: opacity 0.35s ease;
}
.sur-enter-from,
.sur-leave-to {
  opacity: 0;
}
@media (max-width: 820px), (max-aspect-ratio: 1/1) {
  .sur {
    align-items: start;
    overflow-y: auto;
  }
  .sur-card {
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    padding-top: 1.5rem;
  }
  .sur-art {
    width: 100%;
    max-height: 40vh;
    justify-self: center;
  }
  .sur-copy {
    justify-items: center;
    text-align: center;
  }
  .sur-actions {
    justify-content: center;
    width: 100%;
  }
  .sur-actions button {
    flex: 1 1 12rem;
  }
}
@media (min-width: 1800px) {
  .sur-card {
    width: min(100%, 96rem);
  }
}
@keyframes sur-spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes sur-drip {
  from {
    transform: scaleY(0);
  }
  to {
    transform: scaleY(1);
  }
}
@keyframes sur-rise {
  from {
    opacity: 0;
    transform: translateY(2rem) scale(0.96);
  }
}
@keyframes sur-art-in {
  from {
    opacity: 0;
    transform: scale(0.7) rotate(-3deg);
    filter: blur(10px) brightness(2);
  }
}
@keyframes sur-shine {
  to {
    transform: translateX(120%);
  }
}
@keyframes sur-slam {
  from {
    opacity: 0;
    transform: scale(2.2) rotate(-4deg);
  }
}
@keyframes sur-glow {
  to {
    text-shadow:
      0 0 20px var(--ink),
      0 0 60px var(--ink),
      4px 4px 0 var(--ink-deep);
  }
}
@keyframes sur-fade {
  from {
    opacity: 0;
    transform: translateY(0.6rem);
  }
}
.sur-calm .sur-rays,
.sur-calm .sur-drips span,
.sur-calm .sur-card,
.sur-calm .sur-art,
.sur-calm .sur-kicker,
.sur-calm .sur-title,
.sur-calm .sur-tagline,
.sur-calm .sur-actions {
  animation: none;
}
.sur-calm .sur-shine {
  display: none;
}
@media (prefers-reduced-motion: reduce) {
  .sur-rays,
  .sur-drips span,
  .sur-card,
  .sur-art,
  .sur-shine,
  .sur-kicker,
  .sur-title,
  .sur-tagline,
  .sur-actions {
    animation: none;
  }
  .sur-shine {
    display: none;
  }
  .sur-enter-active,
  .sur-leave-active {
    transition: none;
  }
}
</style>
