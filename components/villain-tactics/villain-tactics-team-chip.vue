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
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { vtFighter } from '~/utils/villainTactics/roster'
import type { VtSide, VtTeam } from '~/utils/villainTactics/types'

const props = defineProps<{ team: VtTeam; side: VtSide }>()
const lead = computed(() => vtFighter(props.team.lead, props.team.allegiance))
const partner = computed(() =>
  vtFighter(props.team.partner, props.team.allegiance, true),
)
</script>
