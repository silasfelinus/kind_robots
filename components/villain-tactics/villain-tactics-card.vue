<template>
  <button
    type="button"
    class="vt-card group relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border-2 bg-base-100 text-left shadow-md transition"
    :class="[
      selected ? 'vt-card-selected -translate-y-2' : roleBorder,
      `vt-level-${level}`,
      disabled ? 'cursor-not-allowed opacity-60' : 'hover:-translate-y-1',
    ]"
    :disabled="disabled"
    :aria-pressed="selected"
    :aria-label="`${card.name}, ${roleLabel}, level ${level}. ${rules} ${teamUpText}`"
    :data-level="level"
    data-testid="villain-tactics-card"
  >
    <div class="relative aspect-[4/3] w-full shrink-0 overflow-hidden">
      <img
        v-if="src"
        :src="src"
        :alt="card.name"
        class="size-full object-cover object-top"
        loading="lazy"
      />
      <div v-else class="vt-placeholder grid size-full place-items-center">
        <span class="text-3xl" aria-hidden="true">{{ glyph }}</span>
      </div>
      <template v-if="level > 1">
        <span
          class="vt-foil pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
        <span
          v-for="spark in sparkles"
          :key="spark.key"
          class="vt-sparkle pointer-events-none absolute"
          :style="spark.style"
          aria-hidden="true"
        />
      </template>
      <span
        class="badge badge-sm absolute left-1 top-1 gap-1 border-0 bg-base-300/85 font-bold"
      >
        <span aria-hidden="true">{{ glyph }}</span
        >{{ roleLabel }}
      </span>
      <span class="absolute right-1 top-1 flex gap-0.5" aria-hidden="true">
        <span
          v-for="pip in 3"
          :key="pip"
          class="size-2.5 rotate-45 border border-base-100"
          :class="pip <= level ? 'bg-warning' : 'bg-base-300/70'"
        />
      </span>
      <span
        v-if="card.teamUp"
        class="badge badge-xs absolute bottom-1 left-1 border-0 font-bold"
        :class="teamReady ? 'badge-secondary animate-pulse' : 'bg-base-300/85'"
      >
        {{ teamReady ? 'Team-up ready' : 'Team-up' }}
      </span>
      <span
        v-if="card.role !== 'trick'"
        class="vt-power absolute bottom-1 right-1 grid size-8 place-items-center rounded-full text-sm font-black"
      >
        {{ power }}
      </span>
    </div>
    <div class="flex min-h-0 flex-1 flex-col gap-0.5 p-1.5">
      <p class="truncate font-serif text-xs font-black leading-tight">
        {{ card.name }}
      </p>
      <p class="line-clamp-4 text-[0.65rem] leading-snug opacity-80">
        {{ rules }}
      </p>
      <p
        v-if="card.teamUp"
        class="line-clamp-3 text-[0.6rem] font-semibold leading-snug text-secondary"
      >
        {{ teamUpText }}
      </p>
    </div>
  </button>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { useEveryVillainTacticsArtStore } from '~/stores/everyVillainTacticsArtStore'
import {
  vtStageOf,
  vtStageText,
  vtTeamUpText,
  VT_ROLE_GLYPH,
  VT_ROLE_LABEL,
} from '~/utils/villainTactics/cards'
import type { VtCard, VtLevel } from '~/utils/villainTactics/types'

const props = defineProps<{
  card: VtCard
  level: VtLevel
  power?: number
  selected?: boolean
  disabled?: boolean
  teamReady?: boolean
}>()

const artStore = useEveryVillainTacticsArtStore()
watch(
  () => props.card.artId,
  (id) => artStore.ensure(id ?? null),
  { immediate: true },
)
const src = computed(() => {
  const id = props.card.artId
  const loaded = id ? artStore.images[id] : null
  return loaded?.status === 'loaded' ? loaded.src : props.card.art
})
const rules = computed(() => vtStageText(props.card, props.level))
const teamUpText = computed(() => vtTeamUpText(props.card))
const power = computed(
  () => props.power ?? vtStageOf(props.card, props.level).power,
)
const roleLabel = computed(() => VT_ROLE_LABEL[props.card.role])
// One painting per card: higher levels reuse it inside a colored frame with
// foil and sparkles (L2 blue, L3 gold) instead of a new image.
const SPARKS = [
  { left: 12, top: 18, size: 9, delay: 0 },
  { left: 78, top: 12, size: 7, delay: 0.7 },
  { left: 64, top: 62, size: 10, delay: 1.3 },
  { left: 22, top: 70, size: 6, delay: 0.4 },
  { left: 46, top: 30, size: 8, delay: 1.9 },
  { left: 88, top: 48, size: 6, delay: 1.1 },
]
const sparkles = computed(() =>
  SPARKS.slice(0, props.level === 3 ? 6 : 3).map((spark, index) => ({
    key: index,
    style: {
      left: `${spark.left}%`,
      top: `${spark.top}%`,
      width: `${spark.size * (props.level === 3 ? 2 : 1.5)}px`,
      height: `${spark.size * (props.level === 3 ? 2 : 1.5)}px`,
      animationDelay: `${spark.delay}s`,
    },
  })),
)
const glyph = computed(() => VT_ROLE_GLYPH[props.card.role])
const roleBorder = computed(
  () =>
    ({
      raid: 'border-error',
      guard: 'border-info',
      scheme: 'border-success',
      monster: 'border-secondary',
      trick: 'border-warning',
    })[props.card.role],
)
</script>

<style scoped>
.vt-level-2 {
  --vt-frame: var(--color-info);
}
.vt-level-3 {
  --vt-frame: var(--color-warning);
}
.vt-level-2:not(.vt-card-selected),
.vt-level-3:not(.vt-card-selected) {
  box-shadow:
    0 0 0 3px var(--vt-frame),
    0 0 14px color-mix(in oklab, var(--vt-frame) 45%, transparent);
}
.vt-level-3:not(.vt-card-selected) {
  box-shadow:
    0 0 0 3px var(--vt-frame),
    0 0 0 5px color-mix(in oklab, var(--vt-frame) 40%, white),
    0 0 20px color-mix(in oklab, var(--vt-frame) 60%, transparent);
}
.vt-foil {
  box-shadow: inset 0 0 0 3px var(--vt-frame);
  background: linear-gradient(
    115deg,
    transparent 30%,
    color-mix(in oklab, var(--vt-frame) 30%, white 25%) 45%,
    transparent 60%
  );
  background-size: 250% 100%;
  mix-blend-mode: screen;
  animation: vt-foil-sweep 4s ease-in-out infinite;
}
.vt-sparkle {
  background: radial-gradient(circle, white 0 22%, var(--vt-frame) 62%);
  clip-path: polygon(
    50% 0%,
    61% 39%,
    100% 50%,
    61% 61%,
    50% 100%,
    39% 61%,
    0% 50%,
    39% 39%
  );
  filter: drop-shadow(0 0 2px var(--vt-frame))
    drop-shadow(0 0 1px color-mix(in oklab, var(--vt-frame) 60%, black));
  animation: vt-twinkle 2.4s ease-in-out infinite;
}
@keyframes vt-foil-sweep {
  0% {
    background-position: 120% 0;
  }
  60%,
  100% {
    background-position: -120% 0;
  }
}
@keyframes vt-twinkle {
  0%,
  100% {
    opacity: 0.25;
    transform: scale(0.6) rotate(0deg);
  }
  50% {
    opacity: 1;
    transform: scale(1.15) rotate(45deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .vt-foil,
  .vt-sparkle {
    animation: none;
  }
  .vt-foil {
    background-position: 40% 0;
  }
  .vt-sparkle {
    opacity: 0.8;
  }
}
.vt-card-selected {
  border-color: var(--color-warning);
  box-shadow:
    0 0 0 2px var(--color-warning),
    0 10px 24px color-mix(in oklab, var(--color-warning) 35%, transparent);
}
.vt-placeholder {
  background: linear-gradient(
    160deg,
    color-mix(in oklab, var(--color-secondary) 25%, var(--color-base-200)),
    var(--color-base-300)
  );
}
.vt-power {
  background: radial-gradient(
    circle at 35% 30%,
    color-mix(in oklab, var(--color-warning) 70%, white),
    var(--color-warning)
  );
  color: var(--color-warning-content);
  box-shadow: 0 0 0 2px var(--color-base-100);
}
</style>
