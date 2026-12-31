<template>
  <div class="bog-home bog-hand">
    <div class="bog-home-body kr-scroll">
      <header class="bog-splash">
        <BogWitchPicture asset="scene/splash" />
        <div class="bog-splash-words">
          <h1 class="bog-title bog-letters">
            <img
              v-if="lettering"
              :src="lettering"
              alt="Bog Witch"
              draggable="false"
            />
            <template v-else>Bog Witch</template>
          </h1>
          <p class="bog-tagline">
            <span>The bog provides. </span>
            <span>The bog takes away. </span>
            <span>The bog has favorites.</span>
          </p>
        </div>
      </header>

      <ol class="bog-steps" aria-label="How to play">
        <li v-for="(step, index) in STEPS" :key="step.id" class="bog-step">
          <span class="bog-step-art">
            <BogWitchPicture :asset="`step/${step.id}`">
              Picture to come
            </BogWitchPicture>
          </span>
          <b class="bog-letters text-[1.2em]"
            >{{ index + 1 }}. {{ step.title }}</b
          >
          <span>{{ step.text }}</span>
        </li>
      </ol>

      <section class="bog-choose" aria-label="Choose your rivals">
        <h2 class="bog-letters text-xl">Choose one to three rivals</h2>
        <div class="bog-rivals">
          <button
            v-for="witch in CPU_WITCHES"
            :key="witch.id"
            type="button"
            class="bog-rival"
            :class="{ 'bog-rival-in': store.setup.rivals.includes(witch.id) }"
            :aria-pressed="store.setup.rivals.includes(witch.id)"
            @click="store.toggleRival(witch.id)"
          >
            <span class="bog-rival-face">
              <BogWitchPicture :asset="`witch/${witch.id}/calm`">{{
                witch.name.charAt(0)
              }}</BogWitchPicture>
            </span>
            <span class="min-w-0">
              <b class="bog-letters block text-[1.15em] leading-tight">{{
                witch.name
              }}</b>
              <span class="block text-[0.9em] leading-tight">{{
                witch.line
              }}</span>
            </span>
          </button>
        </div>
        <div class="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <div class="flex flex-wrap items-center gap-2">
            <span id="bog-skill">They think like</span>
            <div class="join" role="group" aria-labelledby="bog-skill">
              <button
                v-for="option in SKILLS"
                :key="option.id"
                type="button"
                class="btn btn-sm join-item border-base-content/25"
                :class="{ 'bog-chosen': store.setup.skill === option.id }"
                :aria-pressed="store.setup.skill === option.id"
                @click="store.chooseSkill(option.id)"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <span id="bog-pace">They play</span>
            <div class="join" role="group" aria-labelledby="bog-pace">
              <button
                v-for="option in PACES"
                :key="option.id"
                type="button"
                class="btn btn-sm join-item border-base-content/25"
                :class="{ 'bog-chosen': store.setup.pace === option.id }"
                :aria-pressed="store.setup.pace === option.id"
                @click="store.choosePace(option.id)"
              >
                {{ option.label }}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
    <div class="bog-go">
      <button
        v-if="store.hasSaved"
        type="button"
        class="bog-sign bog-sign-purple min-h-14 flex-1"
        data-testid="bog-resume"
        @click="$emit('resume')"
      >
        Carry on
      </button>
      <button
        type="button"
        class="bog-sign bog-sign-moss min-h-14 flex-1"
        data-testid="bog-start"
        @click="$emit('start')"
      >
        Enter the bog
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Pace } from '~/stores/bogWitchStore'
import { useBogWitchStore } from '~/stores/bogWitchStore'
import type { Skill } from '~/utils/bogWitch/cpu'
import { bogArt } from '~/utils/bogWitch/art'
import { CPU_WITCHES } from '~/utils/bogWitch/cpu'
import '~/assets/css/bog-witch.css'

defineEmits<{ start: []; resume: [] }>()
const store = useBogWitchStore()
const lettering = bogArt('scene/title')

const STEPS = [
  {
    id: 'forage',
    title: 'Forage',
    text: 'Gather ingredients. Stop before your third curse.',
  },
  {
    id: 'draft',
    title: 'Draft',
    text: 'Spend ingredients. Claim the best available cards.',
  },
  {
    id: 'bewitch',
    title: 'Bewitch',
    text: 'Brew, hex and earn Renown. Highest score wins.',
  },
]
const SKILLS: { id: Skill; label: string }[] = [
  { id: 'damp', label: 'Beginners' },
  { id: 'murky', label: 'Old hands' },
  { id: 'drowned', label: 'Ancients' },
]
const PACES: { id: Pace; label: string }[] = [
  { id: 'slow', label: 'Slowly' },
  { id: 'steady', label: 'Steadily' },
  { id: 'quick', label: 'Quickly' },
]
</script>

<style scoped>
.bog-home {
  position: relative;
  display: flex;
  height: 100%;
  min-height: 0;
  flex-direction: column;
  background: var(--color-base-200);
  color: var(--color-base-content);
  isolation: isolate;
}
.bog-splash {
  position: relative;
  flex: none;
  height: clamp(9rem, 32cqh, 26rem);
  overflow: hidden;
  border-radius: 0.9rem;
  background: #f9f2df;
  color: oklch(27% 0.035 50);
}
.bog-splash :deep(img) {
  object-position: 100% 45%;
}
.bog-splash-words {
  position: absolute;
  inset: 0 59% auto 0;
  padding: clamp(0.6rem, 2.5cqmin, 1.6rem);
}
.bog-home-body {
  display: flex;
  min-height: 0;
  flex: 1 1 0;
  flex-direction: column;
  gap: clamp(0.6rem, 2.4cqh, 1.5rem);
  overflow-y: auto;
  padding: clamp(0.6rem, 2cqh, 1.5rem) 1rem 0.5rem;
}
.bog-home-body > * {
  width: min(100%, 64rem);
  margin-inline: auto;
}
.bog-home-body > :first-child {
  margin-top: auto;
}
.bog-home-body > :last-child {
  margin-bottom: auto;
}
.bog-title {
  font-size: clamp(1.6rem, min(7cqmin + 0.4rem, 5.6cqw), 3.7rem);
  font-weight: 900;
  line-height: 0.95;
  white-space: nowrap;
}
.bog-title img {
  width: min(100%, 24rem);
  margin-inline: auto;
}
.bog-tagline {
  margin-top: 0.4rem;
  font-size: clamp(0.7rem, 1.6cqmin + 0.35rem, 1.05rem);
  font-style: italic;
  line-height: 1.3;
}
.bog-tagline span {
  display: block;
}
.bog-steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.6rem;
}
.bog-step {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  overflow: hidden;
  padding-bottom: 0.6rem;
  border-radius: 0.8rem;
  background: var(--color-base-100);
  font-size: clamp(0.75rem, 1.4cqmin + 0.45rem, 1rem);
  line-height: 1.3;
}
.bog-step > :not(.bog-step-art) {
  padding-inline: 0.6rem;
}
.bog-step-art {
  height: clamp(2rem, 14cqh, 10rem);
  margin-bottom: 0.3rem;
}
.bog-choose {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
.bog-rivals {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 11.5rem), 1fr));
  gap: 0.5rem;
}
.bog-chosen {
  background: var(--color-accent);
  color: var(--color-accent-content);
}
.bog-rival {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.4rem 0.6rem;
  border: 2px solid transparent;
  border-radius: 0.7rem;
  background: var(--color-base-100);
  font-size: 0.88rem;
  text-align: left;
  cursor: pointer;
}
.bog-rival-in {
  border-color: var(--color-primary);
}
.bog-rival:focus-visible {
  outline: 3px solid var(--color-accent);
}
.bog-rival-face {
  flex: none;
  width: 3rem;
  height: 3rem;
  overflow: hidden;
  border-radius: 0.5rem;
  font-size: 1.4rem;
}
.bog-rival-face :deep(img) {
  object-position: 50% 45%;
  scale: 1.4;
}
.bog-go {
  display: flex;
  width: min(100%, 40rem);
  flex: none;
  gap: 0.6rem;
  margin-inline: auto;
  padding: 0.5rem 1rem 0.8rem;
}
@container bog (max-width: 640px) {
  .bog-splash {
    display: flex;
    height: auto;
    flex-direction: column-reverse;
  }
  .bog-splash :deep(img) {
    height: clamp(7rem, 30cqh, 18rem);
    object-position: 60% 60%;
  }
  .bog-splash .bog-title img {
    height: auto;
  }
  .bog-splash-words {
    position: static;
    padding-bottom: 0.3rem;
    text-align: center;
  }
  .bog-title {
    font-size: clamp(1.8rem, 11cqw, 3.4rem);
  }
  .bog-tagline {
    text-wrap: balance;
  }
  .bog-tagline span {
    display: inline;
  }
}
</style>
