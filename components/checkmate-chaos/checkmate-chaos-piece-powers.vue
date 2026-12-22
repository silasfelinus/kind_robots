<template>
  <span v-if="aura" class="chaos-aura-layer" aria-hidden="true">
    <span
      v-if="aura.boons"
      class="chaos-aura"
      :class="'chaos-aura-' + tier"
    ></span>
    <span v-if="aura.frozen" class="chaos-frost"></span>
    <span
      v-if="aura.boons > 1"
      class="chaos-count chaos-count-boon"
      :class="{ 'chaos-count-high': tier === 3 }"
      data-testid="chaos-piece-power-count"
      >{{ aura.boons }}</span
    >
    <span v-if="aura.curses" class="chaos-count chaos-count-curse">{{
      aura.curses
    }}</span>
  </span>
  <span
    v-if="burst"
    :key="burst"
    class="chaos-burst"
    aria-hidden="true"
    data-testid="chaos-power-burst"
  ></span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { PieceAura } from '~/utils/checkmateChaos/powerStacks'

const props = defineProps<{ aura?: PieceAura; burst?: string }>()
const tier = computed(() => {
  const count = props.aura?.boons ?? 0
  return count > 5 ? 3 : count > 2 ? 2 : 1
})
</script>

<style scoped>
.chaos-aura-layer,
.chaos-burst {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.chaos-aura {
  position: absolute;
  left: 9%;
  right: 9%;
  bottom: 3%;
  height: 34%;
  border-radius: 50%;
}
.chaos-aura-1 {
  box-shadow:
    0 0 0 0.28cqmin color-mix(in srgb, var(--chaos-selected) 80%, transparent),
    0 0 1.2cqmin color-mix(in srgb, var(--chaos-selected) 60%, transparent);
}
.chaos-aura-2 {
  background: radial-gradient(
    ellipse,
    color-mix(in srgb, var(--chaos-selected) 55%, transparent),
    transparent 72%
  );
  box-shadow:
    0 0 0 0.45cqmin var(--chaos-selected),
    0 0 2cqmin 0.4cqmin
      color-mix(in srgb, var(--chaos-selected) 80%, transparent);
}
.chaos-aura-3 {
  background: conic-gradient(
    from var(--chaos-spin, 0deg),
    #ff5d8f,
    #ffb13d,
    #ffee58,
    #5ee6a0,
    #4fc3ff,
    #b388ff,
    #ff5d8f
  );
  box-shadow: 0 0 2.4cqmin 0.6cqmin #ffffff8c;
  -webkit-mask: radial-gradient(ellipse, #0000 48%, #000 56%);
  mask: radial-gradient(ellipse, #0000 48%, #000 56%);
  animation: chaos-aura-hue 6s linear infinite;
}
.chaos-count {
  position: absolute;
  z-index: 3;
  display: grid;
  place-items: center;
  min-width: max(13px, 2.9cqmin);
  height: max(13px, 2.9cqmin);
  padding: 0 0.3em;
  border-radius: 999px;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: max(9px, 2cqmin);
  font-weight: 800;
  line-height: 1;
}
.chaos-count-boon {
  top: 3%;
  right: 3%;
  color: #2a1a05;
  background: linear-gradient(160deg, #fff3c4, #f0b93a 60%, #b97a12);
  box-shadow:
    0 0 0 1px #5a3a08,
    0 1px 2px #000000a6;
}
.chaos-count-high {
  color: #ffffff;
  background: linear-gradient(120deg, #d81b72, #7b3ff2 55%, #1481d8);
  box-shadow:
    0 0 0 1px #ffffff,
    0 1px 3px #000000a6;
}
.chaos-count-curse {
  top: 3%;
  left: 3%;
  color: #ffffff;
  background: linear-gradient(160deg, #6b5a86, #2c1f45);
  box-shadow:
    0 0 0 1px #c9b6ec,
    0 1px 2px #000000a6;
}
.chaos-frost {
  position: absolute;
  z-index: 2;
  inset: 4%;
  border-radius: 18%;
  background:
    linear-gradient(135deg, #ffffffb3, #bfe9ff59 35%, #6fc4ff4d 60%, #ffffff8c),
    #8fd6ff40;
  box-shadow: inset 0 0 0 0.3cqmin #e6f7ff;
}
.chaos-burst {
  z-index: 4;
  border-radius: 50%;
  background: radial-gradient(
    circle,
    #ffffff 0 12%,
    var(--chaos-selected) 30%,
    color-mix(in srgb, var(--chaos-glow) 70%, transparent) 52%,
    transparent 70%
  );
  opacity: 0;
  animation: chaos-burst 700ms ease-out 120ms both;
}
@keyframes chaos-burst {
  from {
    opacity: 0.95;
    transform: scale(0.35);
  }
  to {
    opacity: 0;
    transform: scale(1.7);
  }
}
@keyframes chaos-aura-hue {
  to {
    filter: hue-rotate(360deg);
  }
}
@media (max-height: 480px) {
  .chaos-count {
    min-width: 10px;
    height: 10px;
    font-size: 7px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .chaos-aura-3 {
    animation: none;
  }
  .chaos-burst {
    animation: none;
    opacity: 0;
  }
}
</style>
