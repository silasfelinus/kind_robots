<template>
  <div
    class="chaos-board"
    :class="[
      'chaos-world-' + settings.preferences.board,
      {
        'chaos-board-rimmed': settings.preferences.coordinates,
        'chaos-board-textured': settings.textured,
      },
    ]"
    :style="settings.style"
    role="group"
    :aria-label="label"
    data-testid="chaos-board"
  >
    <template v-if="settings.preferences.coordinates">
      <span
        v-for="(rank, row) in rim.ranks"
        :key="'rank-' + row"
        class="chaos-rim chaos-rim-rank"
        :style="{ '--chaos-rim-step': row }"
        aria-hidden="true"
        >{{ rank }}</span
      >
      <span
        v-for="(file, column) in rim.files"
        :key="'file-' + column"
        class="chaos-rim chaos-rim-file"
        :style="{ '--chaos-rim-step': column }"
        aria-hidden="true"
        >{{ file }}</span
      >
    </template>
    <div class="chaos-grid" :style="settings.surface">
      <component
        :is="display ? 'span' : 'button'"
        v-for="(square, index) in squares"
        :key="square"
        :type="display ? undefined : 'button'"
        :style="{
          '--chaos-col': index % 8,
          '--chaos-row': index >> 3,
          zIndex: (index >> 3) + 1,
        }"
        class="chaos-square"
        :class="{
          'chaos-square-dark': ((square >> 4) + (square & 7)) % 2 === 1,
          'chaos-square-selected': selected === square,
          'chaos-square-target': targets.includes(square),
          'chaos-square-held': occupied(square),
        }"
        :aria-label="squareName(square) + ' ' + pieceAt(square)"
        :disabled="display ? undefined : locked"
        @click="display || emit('select', square)"
      >
        <span
          v-if="occupied(square)"
          :key="pieceAt(square)"
          class="chaos-piece"
          :class="pieceClass(pieceAt(square))"
          :style="settings.pieceArt(pieceAt(square))"
          >{{ settings.piece(pieceAt(square)) }}</span
        >
        <CheckmateChaosPiecePowers
          v-if="auras.has(square) || bursts.has(square)"
          :aura="auras.get(square)"
          :burst="bursts.get(square)"
        />
      </component>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import CheckmateChaosPiecePowers from './checkmate-chaos-piece-powers.vue'
import { pieceAuras, powerStacks } from '~/utils/checkmateChaos/powerStacks'
import type { PublicMove } from '~/utils/checkmateChaos/publicMoveLog'
import type { VariantState } from '~/utils/checkmateChaos/variantTurns'
import { useCheckmateChaosSettingsStore } from '~/stores/checkmateChaosSettings'
import { boardRimLabels, pieceSide } from '~/utils/checkmateChaos/settings'
import { squareIdx, squareName } from '~/utils/chessweeper/chessEngine'

const props = withDefaults(
  defineProps<{
    squares: readonly number[]
    cells: readonly string[]
    selected?: number | null
    targets?: readonly number[]
    locked?: boolean
    display?: boolean
    label?: string
    rules?: Pick<VariantState, 'slots' | 'ply' | 'stacking'>
    lastMove?: PublicMove
  }>(),
  {
    selected: null,
    targets: () => [],
    locked: false,
    display: false,
    label: 'Chess board',
    rules: undefined,
    lastMove: undefined,
  },
)
const emit = defineEmits<{ select: [square: number] }>()
const settings = useCheckmateChaosSettingsStore()
const auras = computed(() =>
  props.rules?.stacking
    ? pieceAuras(powerStacks(props.rules), props.cells)
    : new Map<number, never>(),
)
const bursts = computed(
  () =>
    new Map(
      (props.lastMove?.powers ?? []).flatMap((power) =>
        power.squares.map((name) => [
          squareIdx(name),
          props.lastMove!.ply + power.cardId,
        ]),
      ),
    ),
)
const rim = computed(() => boardRimLabels(props.squares))

function pieceAt(square: number) {
  return props.cells[square] ?? '.'
}
function occupied(square: number) {
  return pieceSide(pieceAt(square)) !== null
}
function pieceClass(piece: string) {
  if (settings.pieceArt(piece)) return 'chaos-piece-painted'
  if (settings.preferences.pieces === 'letters') return 'chaos-piece-letter'
  return 'chaos-piece-' + pieceSide(piece)
}
</script>

<style scoped>
.chaos-board {
  --chaos-rim: min(1.6cqw, 1.6cqh);
  position: relative;
  box-sizing: border-box;
  width: min(100cqw, 100cqh);
  aspect-ratio: 1;
  padding: var(--chaos-rim);
  border-radius: min(1.8cqw, 1.8cqh);
  color: var(--chaos-edge, #b68f53);
  background:
    radial-gradient(
      circle at 14% 8%,
      color-mix(in srgb, var(--chaos-frame, #2b1d2c) 70%, white),
      transparent 46%
    ),
    linear-gradient(
      150deg,
      var(--chaos-frame, #2b1d2c),
      color-mix(in srgb, var(--chaos-frame, #2b1d2c) 62%, black)
    );
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--chaos-edge, #b68f53) 75%, black),
    inset 0 2px 1px #ffffff26,
    inset 0 -3px 4px #00000059,
    0 0 min(6cqw, 6cqh) color-mix(in srgb, var(--chaos-glow) 30%, transparent),
    0 min(1.4cqw, 1.4cqh) min(3.2cqw, 3.2cqh) #000000a6;
}
.chaos-board-rimmed {
  --chaos-rim: min(4.8cqw, 4.8cqh);
}
.chaos-grid {
  display: grid;
  width: 100%;
  aspect-ratio: 1;
  container-type: size;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  grid-template-rows: repeat(8, minmax(0, 1fr));
  border-radius: 0.6cqmin;
  box-shadow:
    0 0 0 0.45cqmin var(--chaos-edge, #b68f53),
    0 0 0 0.75cqmin color-mix(in srgb, var(--chaos-frame) 55%, black),
    0 0 2.4cqmin 0.6cqmin color-mix(in srgb, var(--chaos-glow) 45%, transparent);
}
.chaos-rim {
  position: absolute;
  display: grid;
  place-items: center;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: max(9px, calc(var(--chaos-rim) * 0.62));
  font-weight: 700;
  line-height: 1;
  color: color-mix(in srgb, var(--chaos-edge, #b68f53) 45%, white);
  text-transform: uppercase;
  text-shadow: 0 1px 1px #000000b3;
  pointer-events: none;
}
.chaos-rim-rank {
  left: 0;
  top: calc(
    var(--chaos-rim) + (100% - 2 * var(--chaos-rim)) / 8 * var(--chaos-rim-step)
  );
  width: var(--chaos-rim);
  height: calc((100% - 2 * var(--chaos-rim)) / 8);
}
.chaos-rim-file {
  bottom: 0;
  left: calc(
    var(--chaos-rim) + (100% - 2 * var(--chaos-rim)) / 8 * var(--chaos-rim-step)
  );
  width: calc((100% - 2 * var(--chaos-rim)) / 8);
  height: var(--chaos-rim);
}
.chaos-square {
  position: relative;
  display: grid;
  min-width: 0;
  min-height: 0;
  place-items: center;
  padding: 0;
  color: var(--chaos-ink, #171221);
  background-color: var(--chaos-tile-light, var(--chaos-light, #eedcb9));
  background-image: linear-gradient(
    135deg,
    #ffffff38,
    #ffffff00 45%,
    #0000001f
  );
  box-shadow: inset 0 0 0 0.08cqmin #00000033;
  font-size: calc(var(--chaos-piece-size, 9) * 1cqmin);
  line-height: 1;
}
.chaos-square-dark {
  background-color: var(--chaos-tile-dark, var(--chaos-dark, #9a7d88));
}
button.chaos-square:not(:disabled) {
  cursor: pointer;
}
button.chaos-square:focus-visible {
  z-index: 10 !important;
  outline: 0.5cqmin solid var(--chaos-selected, #f3c44d);
  outline-offset: -0.5cqmin;
}
.chaos-square:nth-child(1) {
  border-top-left-radius: 0.6cqmin;
}
.chaos-square:nth-child(8) {
  border-top-right-radius: 0.6cqmin;
}
.chaos-square:nth-child(57) {
  border-bottom-left-radius: 0.6cqmin;
}
.chaos-square:nth-child(64) {
  border-bottom-right-radius: 0.6cqmin;
}
.chaos-square::before,
.chaos-square::after {
  content: '';
  position: absolute;
  pointer-events: none;
}
.chaos-square-selected::before {
  inset: 0;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--chaos-selected) 70%, transparent),
    color-mix(in srgb, var(--chaos-selected) 28%, transparent) 72%
  );
  box-shadow: inset 0 0 0 0.5cqmin var(--chaos-selected, #f3c44d);
}
.chaos-square-target::after {
  width: 30%;
  height: 30%;
  border-radius: 50%;
  background: color-mix(in srgb, var(--chaos-target) 82%, transparent);
  box-shadow:
    0 0 0 0.3cqmin #ffffff8c,
    0 0.3cqmin 0.8cqmin #00000066;
}
.chaos-square-target.chaos-square-held::after {
  inset: 5%;
  width: auto;
  height: auto;
  background: none;
  box-shadow:
    inset 0 0 0 0.7cqmin var(--chaos-target, #288b70),
    0 0 0 0.25cqmin #ffffff8c;
}
.chaos-piece {
  position: relative;
  z-index: 1;
  display: block;
  font-family:
    'Noto Sans Symbols 2', 'Segoe UI Symbol', 'Apple Symbols',
    'Arial Unicode MS', 'DejaVu Sans', serif;
  pointer-events: none;
  transition:
    transform 140ms ease-out,
    filter 140ms ease-out;
  animation: chaos-piece-land 240ms cubic-bezier(0.2, 0.9, 0.3, 1.25);
}
.chaos-piece-white {
  color: var(--chaos-ivory, #fbf1da);
  -webkit-text-stroke: 0.38cqmin var(--chaos-ivory-edge, #3a262c);
  paint-order: stroke fill;
  filter: drop-shadow(0 0.5cqmin 0.3cqmin #0000008c);
}
.chaos-piece-black {
  color: var(--chaos-ebony, #241a2d);
  -webkit-text-stroke: 0.2cqmin var(--chaos-ebony-edge, #f0d6a2);
  paint-order: stroke fill;
  filter: drop-shadow(0 0.5cqmin 0.3cqmin #0000008c);
}
.chaos-piece-letter {
  font-family: ui-monospace, 'Courier New', monospace;
  font-size: 0.8em;
  font-weight: 700;
}
.chaos-piece-painted {
  filter: drop-shadow(0 0.4cqmin 0.3cqmin #00000073);
}
.chaos-square-selected .chaos-piece {
  transform: translateY(-7%) scale(1.1);
  filter: drop-shadow(0 1.3cqmin 0.7cqmin #000000a6);
}
@keyframes chaos-piece-land {
  from {
    opacity: 0.4;
    transform: translateY(-16%) scale(1.18);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.chaos-world-ashen .chaos-square {
  background-image:
    radial-gradient(circle at 78% 82%, #2a0d0026, transparent 55%),
    linear-gradient(135deg, #ffffff38, #ffffff00 45%, #0000001f);
}
.chaos-world-sugarbomb {
  border-radius: min(3.2cqw, 3.2cqh);
}
.chaos-world-sugarbomb .chaos-grid {
  border-radius: 1.4cqmin;
}
.chaos-world-sugarbomb .chaos-square {
  background-image:
    radial-gradient(circle at 26% 22%, #ffffff47, transparent 30%),
    linear-gradient(160deg, #ffffff2e, #ffffff00 50%, #6b104a1f);
}
.chaos-world-jackpot .chaos-grid {
  box-shadow:
    0 0 0 0.35cqmin var(--chaos-edge, #e6bb58),
    0 0 0 0.9cqmin color-mix(in srgb, var(--chaos-frame) 55%, black),
    0 0 0 1.15cqmin var(--chaos-edge, #e6bb58),
    0 0 2.4cqmin 0.8cqmin color-mix(in srgb, var(--chaos-glow) 45%, transparent);
}
.chaos-world-jackpot .chaos-square {
  background-image:
    radial-gradient(circle at 50% 50%, #ffffff24, transparent 68%),
    linear-gradient(135deg, #ffffff1f, #ffffff00 45%, #00000029);
}
.chaos-world-contrast,
.chaos-world-contrast .chaos-grid {
  border-radius: 0;
  background: #000000;
  box-shadow: none;
}
.chaos-world-contrast {
  color: #ffffff;
}
.chaos-world-contrast .chaos-rim {
  color: #ffffff;
  text-shadow: none;
}
.chaos-world-contrast .chaos-square {
  background-image: none;
  box-shadow: none;
}
.chaos-world-contrast .chaos-square-selected::before {
  background: none;
  box-shadow: inset 0 0 0 0.9cqmin var(--chaos-selected);
}
.chaos-world-contrast .chaos-square-target::after,
.chaos-world-contrast .chaos-square-target.chaos-square-held::after {
  inset: 0;
  width: auto;
  height: auto;
  border-radius: 0;
  background: none;
  box-shadow: inset 0 0 0 0.7cqmin var(--chaos-target);
}
.chaos-world-contrast .chaos-piece {
  filter: none;
}
.chaos-board-textured {
  background:
    linear-gradient(
      150deg,
      color-mix(in srgb, var(--chaos-frame) 30%, transparent),
      color-mix(in srgb, var(--chaos-frame) 70%, black)
    ),
    var(--chaos-frame-art) center / cover;
}
.chaos-board-textured {
  --chaos-tint: 18%;
}
.chaos-board-textured.chaos-world-sugarbomb {
  --chaos-tint: 50%;
}
.chaos-board-textured .chaos-square {
  --chaos-veil: color-mix(
    in srgb,
    var(--chaos-light) var(--chaos-tint),
    transparent
  );
  background-color: var(--chaos-light);
  background-image:
    linear-gradient(135deg, #ffffff26, #ffffff00 45%, #0000001a),
    linear-gradient(var(--chaos-veil), var(--chaos-veil)),
    var(--chaos-light-art);
  background-size:
    100% 100%,
    100% 100%,
    800% 800%;
  background-position:
    0 0,
    0 0,
    calc(var(--chaos-col) * 100% / 7) calc(var(--chaos-row) * 100% / 7);
}
.chaos-board-textured .chaos-square-dark {
  --chaos-veil: color-mix(
    in srgb,
    var(--chaos-dark) var(--chaos-tint),
    transparent
  );
  background-color: var(--chaos-dark);
  background-image:
    linear-gradient(135deg, #ffffff1a, #ffffff00 45%, #00000026),
    linear-gradient(var(--chaos-veil), var(--chaos-veil)), var(--chaos-dark-art);
}
@media (prefers-reduced-motion: reduce) {
  .chaos-piece {
    transition: none;
    animation: none;
  }
}
</style>
