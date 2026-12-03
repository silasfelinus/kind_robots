<template>
  <div
    class="flex min-w-0 items-center gap-1.5"
    :class="side === 'rival' ? 'flex-row-reverse text-right' : ''"
  >
    <img
      v-if="lead.art"
      :src="lead.art"
      :alt="lead.alias"
      class="size-12 shrink-0 rounded-xl object-cover object-top"
    />
    <img
      v-if="partner.art"
      :src="partner.art"
      :alt="partner.alias"
      class="size-8 shrink-0 rounded-full object-cover object-top"
    />
    <div class="min-w-0">
      <p class="truncate text-sm font-black leading-tight">{{ lead.alias }}</p>
      <p class="truncate text-xs opacity-75">
        {{ team.allegiance === 'hero' ? 'with sidekick' : 'with henchman' }}
        {{ partner.alias }}
      </p>
      <p
        class="flex flex-wrap gap-1"
        :class="side === 'rival' ? 'justify-end' : ''"
      >
        <span
          v-if="synergy.kindred"
          class="badge badge-xs badge-secondary"
          :title="`Both share ${affinityName}: their ${affinityName} cards come in kindred versions and the team-up is empowered.`"
        >
          Kindred {{ affinityName }}
        </span>
        <span
          v-if="synergy.sameOrigin"
          class="badge badge-xs badge-accent"
          :title="`Both share the ${originName} origin: a thinner 18-card deck with a joint card.`"
        >
          Same story · 18 cards
        </span>
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  POWER_AFFINITIES,
  POWER_ORIGINS,
} from '~/utils/cometAcademy/specialPowers'
import { vtSynergy } from '~/utils/villainTactics/pools'
import { vtFighter } from '~/utils/villainTactics/roster'
import type { VtSide, VtTeam } from '~/utils/villainTactics/types'

const props = defineProps<{ team: VtTeam; side: VtSide }>()
const lead = computed(() => vtFighter(props.team.lead, props.team.allegiance))
const partner = computed(() =>
  vtFighter(props.team.partner, props.team.allegiance, true),
)
const synergy = computed(() => vtSynergy(props.team))
const affinityName = computed(
  () =>
    POWER_AFFINITIES.find((entry) => entry.id === synergy.value.kindred)
      ?.name ?? '',
)
const originName = computed(
  () =>
    POWER_ORIGINS.find((entry) => entry.id === synergy.value.sameOrigin)
      ?.name ?? '',
)
</script>
