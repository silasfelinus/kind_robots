<template>
  <div class="bog-home">
    <div class="bog-splash">
      <BogWitchPicture asset="scene/splash" />
    </div>
    <div class="bog-home-body kr-scroll">
      <header class="text-center">
        <h1 class="bog-title">Bog Witch</h1>
        <p class="bog-tagline">
          The bog provides. The bog takes away. The bog has favorites.
        </p>
        <p class="bog-badge">Playtest version, not illustrated yet</p>
      </header>

      <ol class="bog-steps" aria-label="How to play">
        <li v-for="(step, index) in STEPS" :key="step.id" class="bog-step">
          <span class="bog-step-art">
            <BogWitchPicture :asset="`step/${step.id}`" />
          </span>
          <b>{{ index + 1 }}. {{ step.title }}</b>
          <span>{{ step.text }}</span>
        </li>
      </ol>

      <section class="bog-choose" aria-label="Choose your rivals">
        <h2 class="font-bold">Choose one to three rivals</h2>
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
              <b class="block leading-tight">{{ witch.name }}</b>
              <span class="block text-[0.9em] leading-tight">{{
                witch.line
              }}</span>
            </span>
          </button>
        </div>
        <div class="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div class="join" role="group" aria-label="How clever they are">
            <button
              v-for="option in SKILLS"
              :key="option.id"
              type="button"
              class="btn btn-sm join-item"
              :class="{ 'btn-accent': store.setup.skill === option.id }"
              :aria-pressed="store.setup.skill === option.id"
              @click="store.chooseSkill(option.id)"
            >
              {{ option.label }}
            </button>
          </div>
          <div class="join" role="group" aria-label="How fast they play">
            <button
              v-for="option in PACES"
              :key="option.id"
              type="button"
              class="btn btn-sm join-item"
              :class="{ 'btn-accent': store.setup.pace === option.id }"
              :aria-pressed="store.setup.pace === option.id"
              @click="store.choosePace(option.id)"
            >
              {{ option.label }}
            </button>
          </div>
        </div>
      </section>
    </div>
    <div class="bog-go">
      <button
        v-if="store.hasSaved"
        type="button"
        class="btn btn-secondary flex-1"
        data-testid="bog-resume"
        @click="$emit('resume')"
      >
        Carry on
      </button>
      <button
        type="button"
        class="btn btn-primary flex-1"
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
import { CPU_WITCHES } from '~/utils/bogWitch/cpu'

defineEmits<{ start: []; resume: [] }>()
const store = useBogWitchStore()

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
  { id: 'damp', label: 'Easygoing' },
  { id: 'murky', label: 'Crafty' },
  { id: 'drowned', label: 'Ancient' },
]
const PACES: { id: Pace; label: string }[] = [
  { id: 'slow', label: 'Slow' },
  { id: 'steady', label: 'Steady' },
  { id: 'quick', label: 'Quick' },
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
  position: absolute;
  inset: 0;
  z-index: -1;
}
.bog-splash :deep([data-art-missing]) {
  background: transparent;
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
.bog-title {
  font-size: clamp(2rem, 6cqmin + 0.8rem, 4.5rem);
  font-weight: 900;
  line-height: 1;
  color: var(--color-primary);
}
.bog-tagline {
  margin-top: 0.3rem;
  font-style: italic;
}
.bog-badge {
  display: inline-block;
  margin-top: 0.4rem;
  padding: 0.1rem 0.7rem;
  border: 1px solid var(--color-warning);
  border-radius: 1rem;
  color: var(--color-warning);
  font-size: 0.8rem;
  font-weight: 700;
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
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr));
  gap: 0.5rem;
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
  width: 2.6rem;
  height: 2.6rem;
  overflow: hidden;
  border-radius: 0.5rem;
  font-size: 1.4rem;
}
.bog-go {
  display: flex;
  width: min(100%, 40rem);
  flex: none;
  gap: 0.6rem;
  margin-inline: auto;
  padding: 0.5rem 1rem 0.8rem;
}
</style>
