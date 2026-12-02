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
    :aria-label="`${card.name}, ${roleLabel}, level ${level}. ${rules} ${teamUpText}`"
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
