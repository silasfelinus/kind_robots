<template>
  <div class="space-y-1.5" data-testid="chaos-power-rack">
    <div class="kr-scroll chaos-rack grid grid-cols-2 gap-1 overflow-y-auto">
      <section
        v-for="seat in seats"
        :key="seat.side"
        class="min-w-0 rounded-lg border-t-4 bg-base-300 p-1"
        :class="seat.side === 1 ? 'border-base-content' : 'border-primary'"
        :aria-label="seat.name + ' powers'"
        :data-testid="'chaos-powers-' + seat.name.toLowerCase()"
      >
        <p class="mb-1 flex justify-between gap-1 font-bold leading-tight">
          {{ seat.name }}
          <span>{{ seat.total }}</span>
        </p>
        <p v-if="!seat.stacks.length" class="leading-tight">No powers yet</p>
        <TransitionGroup v-else tag="ul" name="medal" class="medals">
          <li v-for="stack in seat.stacks" :key="stack.id">
            <button
              type="button"
              class="medal"
              :class="{
                'medal-shown': shown.some((entry) => entry.id === stack.id),
                'medal-curse': stack.owner !== stack.affected,
              }"
              :aria-label="label(stack)"
              :aria-pressed="picked === stack.id"
              @click="picked = picked === stack.id ? null : stack.id"
            >
              <span class="medal-face">
                <span class="medal-initials">{{ initials(stack.title) }}</span>
                <img
                  v-if="delivered(stack.art)"
                  :src="source(stack.art)"
                  :style="{ transform: `scale(${stack.artZoom})` }"
                  alt=""
                  @error="missing.add(stack.art)"
                />
              </span>
              <span
                v-if="stack.level > 1"
                :key="stack.level"
                class="medal-level"
                >×{{ stack.level }}</span
              >
            </button>
          </li>
        </TransitionGroup>
      </section>
    </div>
    <div class="space-y-1 leading-snug" aria-live="polite">
      <p v-if="focusName" class="font-bold">{{ focusName }}</p>
      <p v-if="focusName && !shown.length">No powers on this piece.</p>
      <p
        v-for="stack in shown"
        :key="stack.id"
        class="rounded-lg bg-base-100 px-2 py-1"
        data-testid="chaos-power-detail"
      >
        <strong>{{ heading(stack) }}</strong>
        <span class="chaos-power-text">
          {{ stack.text }}
          {{ stack.expires === null ? '' : 'Ends next turn.' }}
        </span>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { Color } from '~/utils/checkmateChaos/effectSlots'
import {
  powerStacks,
  stacksOnPiece,
  type PowerStack,
} from '~/utils/checkmateChaos/powerStacks'
import type { VariantState } from '~/utils/checkmateChaos/variantTurns'

const props = withDefaults(
  defineProps<{
    board: Pick<VariantState, 'slots' | 'ply'>
    source: (path: string) => string
    piece?: string
  }>(),
  { piece: '.' },
)
const picked = ref<string | null>(null)
const missing = reactive(new Set<string>())
const stacks = computed(() => powerStacks(props.board))
const sideName = (side: Color) => (side === 1 ? 'White' : 'Black')
const seats = computed(() =>
  ([1, -1] as const).map((side) => {
    const own = stacks.value
      .filter((stack) => stack.owner === side)
      .sort((a, b) => b.latestPly - a.latestPly)
    return {
      side,
      name: sideName(side),
      stacks: own,
      total: own.reduce((sum, stack) => sum + stack.level, 0),
    }
  }),
)
watch(
  () => [props.board.ply, props.piece],
  () => {
    picked.value = null
  },
)
const names: Record<string, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
}
const focusName = computed(() => {
  const name = names[props.piece.toLowerCase()]
  if (!name || picked.value) return ''
  const side = props.piece === props.piece.toUpperCase() ? 'White' : 'Black'
  return side + ' ' + name
})
const shown = computed(() => {
  if (picked.value)
    return stacks.value.filter((stack) => stack.id === picked.value)
  if (focusName.value) return stacksOnPiece(stacks.value, props.piece)
  return [...stacks.value].sort((a, b) => b.latestPly - a.latestPly).slice(0, 1)
})
// An unresolved path means the emblem has not been delivered yet; asking for
// it anyway would only tie up a request.
function delivered(path: string) {
  return props.source(path) !== path && !missing.has(path)
}
function heading(stack: PowerStack) {
  const name = stack.title + (stack.level > 1 ? ' ×' + stack.level : '')
  if (!focusName.value) return sideName(stack.owner) + ' · ' + name
  return stack.owner === stack.affected
    ? name
    : name + ' · cast by ' + sideName(stack.owner)
}
function initials(title: string) {
  return title
    .split(/[\s-]+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
}
function label(stack: PowerStack) {
  return [
    sideName(stack.owner),
    stack.title,
    'level ' + stack.level + ' of ' + stack.limit,
    stack.text,
  ].join(', ')
}
</script>

<style scoped>
.chaos-rack {
  max-height: clamp(11.5rem, 30vh, 18rem);
}
.chaos-power-text {
  display: block;
}
.medals {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(2.75rem, 1fr));
  gap: 0.4rem 0;
  padding: 0.2rem 0;
}
.medal {
  position: relative;
  display: block;
  width: 2.4rem;
  height: 2.4rem;
  margin: 0 auto;
}
.medal-face {
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: 50%;
  background: radial-gradient(circle at 32% 26%, #7d5aa8, #3b2356 70%);
  box-shadow:
    0 0 0 2px #e3b557,
    0 0 0 3px #5a3a08,
    0 2px 4px #00000080;
}
.medal-face img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.medal-initials {
  font-size: 0.85rem;
  font-weight: 800;
  color: #fff3c4;
}
.medal-curse .medal-face {
  box-shadow:
    0 0 0 2px #a48ad0,
    0 0 0 3px #2c1f45,
    0 2px 4px #00000080;
}
.medal-shown .medal-face {
  box-shadow:
    0 0 0 2px #ffffff,
    0 0 0 4px #d81b72,
    0 2px 6px #00000099;
}
.medal:focus-visible {
  outline: 3px solid var(--color-primary, #7b3ff2);
  outline-offset: 3px;
  border-radius: 50%;
}
.medal-level {
  position: absolute;
  right: -0.3rem;
  bottom: -0.2rem;
  padding: 0.1rem 0.25rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 800;
  line-height: 1;
  color: #2a1a05;
  background: linear-gradient(160deg, #fff3c4, #f0b93a 60%, #d2961f);
  box-shadow: 0 0 0 1px #5a3a08;
  animation: medal-level 0.45s ease-out;
}
.medal-enter-active {
  transition:
    transform 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.4),
    opacity 0.3s ease-out;
}
.medal-enter-from {
  opacity: 0;
  transform: scale(0.3) rotate(-25deg);
}
@keyframes medal-level {
  from {
    transform: scale(0.3);
  }
}
@media (max-width: 640px), (max-height: 480px) {
  .chaos-rack {
    max-height: none;
    grid-template-columns: minmax(0, 1fr);
  }
  .chaos-rack > section {
    display: grid;
    grid-template-columns: 3.6rem minmax(0, 1fr);
    align-items: center;
    padding-block: 0;
  }
  .chaos-rack > section > p {
    margin: 0;
  }
  .medals {
    display: flex;
    gap: 0.6rem;
    overflow-x: auto;
    padding: 0.3rem 0.4rem 0.35rem;
    scrollbar-width: none;
  }
  .chaos-power-text {
    display: inline;
    margin-left: 0.35rem;
  }
  .medal {
    width: 2.15rem;
    height: 2.15rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .medal-enter-active {
    transition: none;
  }
  .medal-level {
    animation: none;
  }
}
</style>
