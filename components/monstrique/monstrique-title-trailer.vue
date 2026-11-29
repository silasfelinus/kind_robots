<template>
  <div
    ref="root"
    class="mt-trailer"
    :class="{ 'is-still': still }"
    role="dialog"
    aria-modal="true"
    aria-label="MONSTRIQUE trailer"
    tabindex="-1"
    data-testid="monstrique-trailer"
    @keydown="onKey"
  >
    <transition :name="still ? '' : 'mt-cut'" mode="out-in">
      <figure
        v-if="shot"
        :key="shot.id"
        class="mt-shot"
        data-testid="monstrique-trailer-shot"
        :data-shot="shot.id"
      >
        <img
          v-if="shot.art"
          :src="shot.art.src"
          :alt="shot.art.alt"
          class="mt-art"
          decoding="async"
        />
        <div
          v-else
          class="mt-fallback"
          :class="'is-' + (shot.fallback ?? 'neon')"
          aria-hidden="true"
        >
          <span v-for="year in shot.years ?? []" :key="year" class="mt-year">{{
            year
          }}</span>
          <span v-if="!shot.years" class="mt-sign">MONSTRIQUE</span>
        </div>
        <div class="mt-shade" aria-hidden="true" />
        <figcaption class="mt-caption">
          <span class="mt-kicker">{{ shot.kicker }}</span>
          <span class="mt-line" aria-live="polite">{{ shot.line }}</span>
        </figcaption>
      </figure>
      <div
        v-else
        key="title"
        class="mt-title"
        data-testid="monstrique-trailer-title"
      >
        <p class="mt-kicker">A Midnight City mystery</p>
        <p class="mt-wordmark">MONSTRIQUE</p>
        <p class="mt-tagline">Fame. Fangs. Very bad contracts.</p>
        <div class="mt-actions">
          <button
            ref="play"
            type="button"
            class="mt-button is-primary"
            data-testid="monstrique-trailer-done"
            @click="emit('done')"
          >
            <Icon name="kind-icon:play" class="size-5" />
            To the main menu
          </button>
          <button type="button" class="mt-button" @click="go(0)">
            <Icon name="kind-icon:refresh" class="size-5" />
            Watch again
          </button>
        </div>
      </div>
    </transition>

    <div class="mt-bar">
      <ol class="mt-dots" aria-label="Trailer progress">
        <li v-for="(each, i) in MONSTRIQUE_TRAILER" :key="each.id">
          <button
            type="button"
            :class="{ 'is-on': i === index }"
            :aria-label="'Shot ' + (i + 1) + ': ' + each.kicker"
            :aria-current="i === index ? 'step' : undefined"
            @click="go(i)"
          />
        </li>
      </ol>
      <button
        v-if="shot"
        type="button"
        class="mt-button is-small"
        :aria-pressed="paused"
        data-testid="monstrique-trailer-pause"
        @click="togglePause"
      >
        <Icon
          :name="paused ? 'kind-icon:play' : 'kind-icon:pause'"
          class="size-4"
        />
        {{ paused ? 'Play' : 'Pause' }}
      </button>
      <button
        v-if="shot"
        type="button"
        class="mt-button is-small"
        data-testid="monstrique-trailer-skip"
        @click="emit('done')"
      >
        Skip
        <Icon name="kind-icon:arrow-right" class="size-4" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { usePlaybookKitStore } from '~/stores/playbookKitStore'
import { MONSTRIQUE_TRAILER, TRAILER_SHOT_MS } from '~/utils/monstrique/trailer'

const emit = defineEmits<{ done: [] }>()
const kit = usePlaybookKitStore()

const index = ref(0)
const paused = ref(false)
const systemReduced = ref(false)
const root = ref<HTMLDivElement | null>(null)
const play = ref<HTMLButtonElement | null>(null)
let timer: ReturnType<typeof setTimeout> | null = null

const shot = computed(() => MONSTRIQUE_TRAILER[index.value] ?? null)
const still = computed(
  () => kit.settings.motion === 'reduced' || systemReduced.value,
)

function clear(): void {
  if (timer) clearTimeout(timer)
  timer = null
}

function schedule(): void {
  clear()
  if (paused.value || index.value >= MONSTRIQUE_TRAILER.length) return
  timer = setTimeout(
    () => go(index.value + 1),
    still.value ? TRAILER_SHOT_MS + 1200 : TRAILER_SHOT_MS,
  )
}

function go(next: number): void {
  index.value = Math.max(0, Math.min(next, MONSTRIQUE_TRAILER.length))
  schedule()
}

function togglePause(): void {
  paused.value = !paused.value
  schedule()
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'Escape') emit('done')
  else if (event.key === 'ArrowRight') go(index.value + 1)
  else if (event.key === 'ArrowLeft') go(index.value - 1)
  else if (event.key === ' ' && shot.value) {
    event.preventDefault()
    togglePause()
  }
}

watch(shot, async (current) => {
  if (current) return
  await nextTick()
  play.value?.focus()
})

onMounted(() => {
  systemReduced.value =
    typeof window !== 'undefined' &&
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  schedule()
  root.value?.focus()
})
onBeforeUnmount(clear)
</script>

<style scoped>
.mt-trailer {
  position: absolute;
  inset: 0;
  z-index: 40;
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  overflow: hidden;
  background: #07060f;
  color: #fff0e8;
}
.mt-trailer:focus {
  outline: none;
}
.mt-shot,
.mt-title {
  position: relative;
  grid-row: 1;
  grid-column: 1;
  margin: 0;
  min-height: 0;
  overflow: hidden;
}
.mt-art,
.mt-fallback {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  animation: mt-push 5s ease-out both;
}
.is-still .mt-art,
.is-still .mt-fallback {
  animation: none;
}
@keyframes mt-push {
  from {
    transform: scale(1.12) translate(1.5%, 1%);
  }
  to {
    transform: scale(1.02) translate(0, 0);
  }
}
.mt-fallback {
  display: flex;
  flex-wrap: wrap;
  align-content: center;
  justify-content: center;
  gap: 0.5rem 1.5rem;
  padding: 10% 8%;
}
.mt-fallback.is-eras {
  background:
    radial-gradient(circle at 30% 20%, #ff8eae55, transparent 45%),
    radial-gradient(circle at 75% 70%, #8ce0e244, transparent 50%),
    linear-gradient(160deg, #2a1240, #0c0b1d);
}
.mt-fallback.is-neon {
  background:
    radial-gradient(circle at 50% 40%, #f36a9b66, transparent 55%),
    linear-gradient(180deg, #120d22, #050409);
}
.mt-year {
  font:
    900 clamp(2rem, 9cqi, 5.5rem) / 1 Georgia,
    serif;
  color: transparent;
  -webkit-text-stroke: 2px #ff8eae;
  text-shadow: 0 0 1.5rem #ff8eae55;
}
.mt-sign {
  font:
    900 clamp(2.4rem, 11cqi, 7rem) / 1 Georgia,
    serif;
  letter-spacing: 0.08em;
  color: #ffd3e1;
  text-shadow:
    0 0 0.6rem #ff8eae,
    0 0 2.5rem #f36a9b;
}
.mt-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(0deg, #000d 0%, #0006 38%, #0000 60%, #0007 100%);
}
.mt-caption {
  position: absolute;
  inset: auto 0 0;
  display: grid;
  gap: 0.4rem;
  padding: 0 1.25rem 1.5rem;
  text-align: center;
}
.mt-kicker {
  margin: 0;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: #8ce0e2;
}
.mt-line {
  margin: 0 auto;
  max-width: 40rem;
  font:
    700 clamp(1.15rem, 4.5cqi, 2.2rem) / 1.25 Georgia,
    serif;
  text-shadow: 0 2px 1rem #000;
}
.mt-title {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 0.6rem;
  padding: 1.5rem;
  text-align: center;
  background:
    radial-gradient(circle at 50% 35%, #f36a9b44, transparent 55%), #0b0918;
}
.mt-wordmark {
  margin: 0;
  font:
    900 clamp(2.6rem, 12cqi, 6.5rem) / 1 Georgia,
    serif;
  letter-spacing: 0.06em;
  color: #ffd3e1;
  text-shadow:
    0 0 0.5rem #ff8eae,
    0 0 2rem #f36a9b;
}
.mt-tagline {
  margin: 0;
  font-size: 1rem;
  opacity: 0.85;
}
.mt-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.6rem;
  margin-top: 0.75rem;
}
.mt-button {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.75rem;
  border: 1px solid #ffd3e1aa;
  border-radius: 999px;
  padding: 0.5rem 1.1rem;
  background: #1c1424cc;
  color: inherit;
  font-weight: 800;
}
.mt-button.is-primary {
  background: #ff8eae;
  border-color: #ff8eae;
  color: #1c1424;
}
.mt-button.is-small {
  min-height: 2.5rem;
  padding: 0.35rem 0.85rem;
  font-size: 0.85rem;
}
.mt-button:focus-visible,
.mt-dots button:focus-visible {
  outline: 3px solid #ffe4c7;
  outline-offset: 2px;
}
.mt-bar {
  grid-row: 2;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 1rem;
  background: #000;
}
.mt-dots {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.15rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.mt-dots button {
  display: block;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 999px;
  background: radial-gradient(circle, #fff6 0 0.25rem, transparent 0.3rem);
}
.mt-dots button.is-on {
  background: radial-gradient(circle, #ff8eae 0 0.4rem, transparent 0.45rem);
}
.mt-cut-enter-active,
.mt-cut-leave-active {
  transition: opacity 0.5s ease;
}
.mt-cut-enter-from,
.mt-cut-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .mt-art,
  .mt-fallback {
    animation: none;
  }
  .mt-cut-enter-active,
  .mt-cut-leave-active {
    transition: none;
  }
}
</style>
