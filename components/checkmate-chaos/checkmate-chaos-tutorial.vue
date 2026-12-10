<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-2 p-3"
    data-testid="chaos-tutorial"
  >
    <div class="flex shrink-0 items-center justify-between gap-2">
      <p class="font-bold">Learn Checkmate Chaos</p>
      <p class="text-xs" role="status">
        {{ Math.min(step + 1, total) }} / {{ total }}
      </p>
    </div>
    <progress
      class="progress progress-primary w-full"
      :value="step"
      :max="total"
      aria-label="Tutorial progress"
    />
    <div v-if="lesson" class="tutorial-layout min-h-0 flex-1">
      <div class="min-h-0 overflow-hidden rounded-xl bg-base-300">
        <img
          :src="art.source(lesson.art)"
          alt=""
          class="h-full w-full object-cover"
        />
      </div>
      <div class="kr-scroll min-h-0 space-y-3 overflow-y-auto">
        <h2 class="text-xl font-bold">{{ lesson.title }}</h2>
        <p class="text-sm">{{ lesson.explanation }}</p>
        <p class="font-bold">{{ lesson.question }}</p>
        <button
          v-for="(choice, index) in lesson.choices"
          :key="choice"
          type="button"
          class="btn btn-outline btn-sm h-auto min-h-10 w-full whitespace-normal py-2"
          :disabled="correct"
          :data-testid="'tutorial-answer-' + index"
          @click="answer(index)"
        >
          {{ choice }}
        </button>
        <p
          v-if="feedback"
          role="status"
          class="text-sm"
          :class="correct ? 'text-success' : 'text-warning'"
        >
          {{ feedback }}
        </p>
      </div>
    </div>
    <div v-else-if="step < total" class="tutorial-layout min-h-0 flex-1">
      <div class="tutorial-board-wrap">
        <div
          class="tutorial-board"
          :style="settings.style"
          aria-label="Tutorial practice board"
        >
          <span
            v-for="square in squares"
            :key="square"
            :class="{ dark: ((square >> 4) + (square & 7)) % 2 === 1 }"
            :aria-label="
              squareName(square) +
              ' ' +
              (practiceState.board.position.b[square] ?? '.')
            "
          >
            <span
              :style="
                settings.pieceArt(practiceState.board.position.b[square] ?? '.')
              "
              >{{
                settings.piece(
                  practiceState.board.position.b[square] ?? '.',
                  glyphs,
                )
              }}</span
            >
          </span>
        </div>
      </div>
      <div class="kr-scroll min-h-0 space-y-2 overflow-y-auto">
        <h2 class="text-xl font-bold">Try a real card turn</h2>
        <p class="text-sm">
          Turn the bishop on d4 into a knight and capture the rook on f5. Which
          complete turn solves the puzzle?
        </p>
        <div class="flex items-center gap-2">
          <img
            :src="art.source(cardArt)"
            alt=""
            class="aspect-[2/3] w-14 rounded object-cover"
          />
          <p class="text-sm">
            <strong>Change of Plans</strong><br />{{ cardRules }}
          </p>
        </div>
        <button
          v-for="(turn, index) in practice.choices"
          :key="index"
          type="button"
          class="btn btn-outline btn-sm h-auto min-h-10 w-full whitespace-normal py-2"
          :disabled="correct"
          :data-testid="'tutorial-answer-' + index"
          @click="tryTurn(turn)"
        >
          {{ tutorialTurnLabel(turn) }}
        </button>
        <p
          v-if="feedback"
          role="status"
          class="text-sm"
          :class="correct ? 'text-success' : 'text-warning'"
        >
          {{ feedback }}
        </p>
      </div>
    </div>
    <div
      v-else
      class="grid min-h-0 flex-1 place-content-center gap-3 text-center"
    >
      <h2 class="text-2xl font-bold">Ready for chaos!</h2>
      <p>
        You completed the practice course. Try Shared, a starter Constructed
        deck, or tactical puzzles next.
      </p>
      <button type="button" class="btn btn-primary" @click="$emit('done')">
        Return to launcher
      </button>
      <button type="button" class="btn btn-outline" @click="restart">
        Practice again
      </button>
    </div>
    <div v-if="step < total" class="flex shrink-0 justify-between gap-2">
      <button
        type="button"
        class="btn btn-sm"
        :disabled="step === 0"
        @click="previous"
      >
        Previous
      </button>
      <button
        type="button"
        class="btn btn-primary btn-sm"
        :disabled="!correct"
        @click="next"
      >
        {{ step + 1 === total ? 'Finish tutorial' : 'Next lesson' }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { useCheckmateChaosArtStore } from '~/stores/checkmateChaosArt'
import { useCheckmateChaosSettingsStore } from '~/stores/checkmateChaosSettings'
import { cardById } from '~/utils/checkmateChaos/cards'
import { applyChallengeTurn } from '~/utils/checkmateChaos/challengePlay'
import {
  TUTORIAL_LESSONS,
  tutorialPractice,
  tutorialTurnLabel,
} from '~/utils/checkmateChaos/tutorial'
import type { VariantTurn } from '~/utils/checkmateChaos/variantTurns'
import { squareName } from '~/utils/chessweeper/chessEngine'

defineEmits<{ done: [] }>()
const art = useCheckmateChaosArtStore()
const settings = useCheckmateChaosSettingsStore()
const step = ref(0)
const correct = ref(false)
const feedback = ref('')
const total = TUTORIAL_LESSONS.length + 1
const lesson = computed(() => TUTORIAL_LESSONS[step.value])
const practice = tutorialPractice()
const practiceState = shallowRef(practice.state)
const card = cardById('change-of-plans')!
const cardArt = card.artPath
const cardRules = card.rules
const squares = Array.from({ length: 128 }, (_, index) => index).filter(
  (square) => !(square & 0x88),
)
const glyphs: Record<string, string> = {
  K: '♔',
  Q: '♕',
  R: '♖',
  B: '♗',
  N: '♘',
  P: '♙',
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
  '.': '',
}
function answer(index: number) {
  if (!lesson.value) return
  correct.value = index === lesson.value.answer
  feedback.value = correct.value
    ? lesson.value.feedback
    : 'Not quite. Read the explanation and try again.'
}
function tryTurn(turn: VariantTurn) {
  const result = applyChallengeTurn(practice.state, turn)
  correct.value = result.result?.outcome === 'success'
  practiceState.value = correct.value ? result : practice.state
  feedback.value = correct.value
    ? 'Solved! Your card transformed the bishop and your knight captured the rook.'
    : 'That move misses the objective. Try the card before moving.'
}
function resetAnswer() {
  correct.value = false
  feedback.value = ''
  practiceState.value = practice.state
}
function next() {
  if (!correct.value) return
  step.value++
  resetAnswer()
}
function previous() {
  if (step.value > 0) step.value--
  resetAnswer()
}
function restart() {
  step.value = 0
  resetAnswer()
}
</script>

<style scoped>
.tutorial-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(14rem, 1fr);
  gap: 0.75rem;
}
.tutorial-board-wrap {
  display: grid;
  min-width: 0;
  min-height: 0;
  place-items: center;
  container-type: size;
}
.tutorial-board {
  display: grid;
  width: min(100cqw, 100cqh);
  aspect-ratio: 1;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  grid-template-rows: repeat(8, minmax(0, 1fr));
}
.tutorial-board > span {
  display: grid;
  place-items: center;
  color: var(--chaos-ink, #171221);
  background: var(--chaos-tile-light, var(--chaos-light, #eedcb9));
  font-family: 'Arial Unicode MS', serif;
  font-size: min(9cqw, 9cqh);
}
.tutorial-board > span.dark {
  background: var(--chaos-tile-dark, var(--chaos-dark, #9a7d88));
}
@media (orientation: portrait) {
  .tutorial-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 37%) minmax(0, 1fr);
  }
}
</style>
