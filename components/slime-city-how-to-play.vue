<!-- /components/slime-city-how-to-play.vue -->
<!--
  HOW TO PLAY in three pictures (Silas, 2026-12-18 PT: "a large hero three or
  so stage simplified tutorial. That is what we link from the main screen in a
  giant link, and shows up as a simple three step walkthrough visual
  instructions with images."). The short tier; the coached practice fight in
  slime-city-tutorial.vue is the long one and is offered from the last step.
-->
<template>
  <dialog
    ref="dialog"
    class="sch"
    aria-labelledby="slime-how-title"
    data-testid="slime-how-to-play"
    @cancel.prevent="coach.closeQuick()"
    @click.self="coach.closeQuick()"
  >
    <article v-if="coach.quickOpen" class="sch-sheet">
      <header class="sch-top">
        <p class="sch-kicker">HOW TO PLAY · {{ index + 1 }} / {{ total }}</p>
        <button
          type="button"
          class="sch-close"
          aria-label="Close how to play"
          data-testid="slime-how-close"
          @click="coach.closeQuick()"
        >
          ✕
        </button>
      </header>
      <img
        :key="step.id"
        class="sch-hero"
        :src="step.image"
        :alt="step.alt"
        width="1200"
        height="675"
        decoding="async"
        data-testid="slime-how-image"
      />
      <div class="sch-words" aria-live="polite" aria-atomic="true">
        <h2 id="slime-how-title">
          <span class="sch-number" aria-hidden="true">{{ index + 1 }}</span>
          {{ step.title }}
        </h2>
        <p>{{ step.body }}</p>
      </div>
      <ol class="sch-dots" aria-label="Steps">
        <li v-for="(item, i) in QUICK_TUTORIAL" :key="item.id">
          <button
            type="button"
            :aria-label="'Step ' + (i + 1) + ': ' + item.title"
            :aria-current="i === index ? 'step' : undefined"
            @click="index = i"
          ></button>
        </li>
      </ol>
      <footer class="sch-actions">
        <button
          v-if="index > 0"
          type="button"
          class="sch-quiet"
          data-testid="slime-how-back"
          @click="index--"
        >
          ‹ BACK
        </button>
        <button
          v-if="!last"
          ref="nextButton"
          type="button"
          class="sch-go"
          data-testid="slime-how-next"
          @click="index++"
        >
          NEXT ›
        </button>
        <template v-else>
          <button
            type="button"
            class="sch-quiet"
            data-testid="slime-how-full"
            @click="coach.start()"
          >
            PRACTICE FIGHT
          </button>
          <button
            type="button"
            class="sch-go"
            data-testid="slime-how-done"
            @click="coach.closeQuick()"
          >
            GOT IT ›
          </button>
        </template>
      </footer>
      <button
        v-if="last"
        type="button"
        class="sch-more"
        data-testid="slime-how-more"
        @click="coach.readRules()"
      >
        MORE RULES
      </button>
    </article>
  </dialog>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useSlimeCityTutorialStore } from '~/stores/slimeCityTutorial'
import { QUICK_TUTORIAL } from '~/utils/slimeCity/tutorial'

const coach = useSlimeCityTutorialStore()
const dialog = ref<HTMLDialogElement | null>(null)
const nextButton = ref<HTMLButtonElement | null>(null)
const index = ref(0)
const total = QUICK_TUTORIAL.length
const step = computed(() => QUICK_TUTORIAL[index.value] ?? QUICK_TUTORIAL[0]!)
const last = computed(() => index.value === total - 1)

watch(
  () => coach.quickOpen,
  async (open) => {
    await nextTick()
    const el = dialog.value
    if (!el) return
    if (open) {
      index.value = 0
      if (!el.open) el.showModal()
      await nextTick()
      nextButton.value?.focus()
    } else if (el.open) el.close()
  },
  { immediate: true },
)
</script>

<style scoped>
.sch {
  width: min(46rem, calc(100vw - 1rem));
  max-width: none;
  max-height: calc(100dvh - 1rem);
  margin: auto;
  padding: 0;
  overflow: hidden;
  border: 2px solid #b9f151;
  border-radius: 1.25rem;
  background: linear-gradient(170deg, #17301f 0%, #0c141b 60%);
  color: #fff6e0;
  box-shadow: 0 18px 50px #000d;
}
.sch::backdrop {
  background: #02060be0;
}
.sch-sheet {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  max-height: calc(100dvh - 1rem);
  padding: 0.7rem 0.8rem 0.85rem;
  overflow-y: auto;
}
.sch-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.sch-kicker {
  color: #b9f151;
  font-size: 0.78rem;
  font-weight: 900;
  letter-spacing: 0.14em;
}
.sch-close {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  border: 1px solid #ffffff33;
  border-radius: 0.7rem;
  background: #ffffff0f;
  color: inherit;
  font-size: 1rem;
  cursor: pointer;
}
.sch-hero {
  display: block;
  width: 100%;
  height: auto;
  min-height: 0;
  aspect-ratio: 16 / 9;
  object-fit: contain;
  border-radius: 0.9rem;
  background: #0b1716;
}
.sch-words {
  text-align: center;
}
.sch-words h2 {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  font-size: clamp(1.25rem, 5.2vw, 2rem);
  font-weight: 900;
  font-style: italic;
  line-height: 1.05;
  letter-spacing: 0.02em;
  text-wrap: balance;
}
.sch-number {
  display: grid;
  flex: none;
  place-items: center;
  width: 1.6em;
  height: 1.6em;
  border-radius: 50%;
  background: #b9f151;
  color: #10161f;
  font-style: normal;
}
.sch-words p {
  max-width: 34rem;
  margin: 0.4rem auto 0;
  font-size: clamp(1rem, 3.8vw, 1.2rem);
  line-height: 1.35;
  text-wrap: balance;
}
.sch-dots {
  display: flex;
  justify-content: center;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.sch-dots button {
  display: block;
  width: 2rem;
  height: 0.5rem;
  padding: 0;
  border: 0;
  border-radius: 1rem;
  background: #ffffff33;
  cursor: pointer;
}
.sch-dots button[aria-current='step'] {
  background: #b9f151;
}
.sch-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.6rem;
}
.sch-actions button {
  white-space: nowrap;
}
.sch-actions button {
  min-height: 3rem;
  padding: 0.5rem 1.2rem;
  border-radius: 0.9rem;
  font: inherit;
  font-size: 1rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  cursor: pointer;
}
.sch-go {
  flex: 1 1 9rem;
  max-width: 16rem;
  border: 2px solid #10161f;
  background: #b9f151;
  color: #10161f;
  box-shadow: 0 0 0 2px #b9f151;
}
.sch-quiet {
  border: 1px solid #ffffff55;
  background: #ffffff0f;
  color: inherit;
}
.sch-more {
  align-self: center;
  padding: 0.2rem 0.5rem;
  border: 0;
  background: none;
  color: #b9f151;
  font: inherit;
  font-size: 0.8rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}
.sch button:focus-visible {
  outline: 3px solid #fff6e0;
  outline-offset: 2px;
}
@media (orientation: landscape) and (max-height: 520px) {
  .sch {
    width: min(60rem, calc(100vw - 1rem));
  }
  .sch-sheet {
    display: grid;
    grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr);
    grid-template-rows: auto 1fr auto auto;
    column-gap: 0.9rem;
  }
  .sch-top {
    grid-column: 1 / -1;
  }
  .sch-hero {
    grid-row: 2 / 5;
    align-self: center;
  }
}
</style>
