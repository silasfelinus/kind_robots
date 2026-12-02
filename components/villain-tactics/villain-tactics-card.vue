<template>
  <button
    type="button"
    class="group relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border-2 bg-base-100 text-left shadow-md transition"
    :class="[
      selected ? 'border-accent ring-2 ring-accent -translate-y-2' : tierBorder,
      disabled ? 'cursor-not-allowed opacity-60' : 'hover:-translate-y-1',
    ]"
    :disabled="disabled"
    :aria-pressed="selected"
    :aria-label="`${card.name}, level ${level}. ${rules}`"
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
      <div
        v-else
        class="grid size-full place-items-center bg-gradient-to-br"
        :class="fallbackTone"
      >
        <Icon :name="fallbackIcon" class="size-8 opacity-80" />
      </div>
      <span
        class="badge badge-sm absolute left-1 top-1 border-0 bg-base-300/85 font-bold"
      >
        {{ tierLabel }}
      </span>
      <span class="absolute right-1 top-1 flex gap-0.5" aria-hidden="true">
        <span
          v-for="pip in 3"
          :key="pip"
          class="size-2.5 rounded-full border border-base-100"
          :class="pip <= level ? 'bg-accent' : 'bg-base-300/70'"
        />
      </span>
      <span
        v-if="card.kind === 'fighter'"
        class="absolute bottom-1 right-1 rounded-lg bg-base-300/90 px-1.5 text-xs font-black"
      >
        {{ stage.attack ?? 0 }}⚔ {{ stage.hp ?? 1 }}♥
      </span>
    </div>
    <div class="flex min-h-0 flex-1 flex-col gap-0.5 p-1.5">
      <p class="truncate text-xs font-black leading-tight">{{ card.name }}</p>
      <p class="line-clamp-4 text-[0.65rem] leading-snug opacity-80">
        {{ rules || 'A steady fighter.' }}
      </p>
    </div>
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { vtStageOf, vtStageText } from '~/utils/villainTactics/cards'
import type { VtCard, VtLevel } from '~/utils/villainTactics/types'

const props = defineProps<{
  card: VtCard
  level: VtLevel
  selected?: boolean
  disabled?: boolean
}>()

const stage = computed(() => vtStageOf(props.card, props.level))
const rules = computed(() => vtStageText(props.card, props.level))

const TIER_LABEL: Record<VtCard['tier'], string> = {
  basic: 'Basic',
  lead: 'Signature',
  partner: 'Partner',
  crew: 'Crew',
  bond: 'Bond',
}
const tierLabel = computed(() => TIER_LABEL[props.card.tier])
const tierBorder = computed(
  () =>
    ({
      basic: 'border-base-300',
      lead: 'border-primary',
      partner: 'border-secondary',
      crew: 'border-warning',
      bond: 'border-error',
    })[props.card.tier],
)
const fallbackTone = computed(() =>
  props.card.kind === 'fighter'
    ? 'from-warning/60 to-base-300'
    : 'from-primary/50 to-secondary/40',
)
const fallbackIcon = computed(() =>
  props.card.kind === 'fighter' ? 'kind-icon:users' : 'kind-icon:bolt',
)
</script>
