<template>
  <button
    type="button"
    class="vt-card group relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border-2 bg-base-100 text-left shadow-md transition"
    :class="[
      selected ? 'vt-card-selected -translate-y-2' : roleBorder,
      disabled ? 'cursor-not-allowed opacity-60' : 'hover:-translate-y-1',
    ]"
    :disabled="disabled"
    :aria-pressed="selected"
    :aria-label="`${card.name}, ${roleLabel}, level ${level}. ${rules}`"
    data-testid="villain-tactics-card"
  >
    <div class="relative aspect-[4/3] w-full shrink-0 overflow-hidden">
      <img
        v-if="card.art"
        :src="card.art"
        :alt="card.name"
        class="size-full object-cover object-top"
        loading="lazy"
      />
      <div v-else class="vt-mosaic grid size-full place-items-center">
        <span class="text-3xl" aria-hidden="true">{{ glyph }}</span>
      </div>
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
    </div>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  vtStageOf,
  vtStageText,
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
}>()

const rules = computed(() => vtStageText(props.card, props.level))
const power = computed(
  () => props.power ?? vtStageOf(props.card, props.level).power,
)
const roleLabel = computed(() => VT_ROLE_LABEL[props.card.role])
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
.vt-card-selected {
  border-color: var(--color-warning);
  box-shadow:
    0 0 0 2px var(--color-warning),
    0 10px 24px color-mix(in oklab, var(--color-warning) 35%, transparent);
}
.vt-mosaic {
  background:
    radial-gradient(
        circle at 25% 25%,
        color-mix(in oklab, var(--color-warning) 55%, transparent) 0 18%,
        transparent 19%
      )
      0 0 / 22px 22px,
    radial-gradient(
        circle at 75% 75%,
        color-mix(in oklab, var(--color-accent) 45%, transparent) 0 14%,
        transparent 15%
      )
      0 0 / 22px 22px,
    linear-gradient(
      135deg,
      color-mix(in oklab, var(--color-warning) 30%, var(--color-base-300)),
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
