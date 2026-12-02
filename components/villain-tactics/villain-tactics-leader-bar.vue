<template>
  <div
    class="flex items-center gap-2 rounded-2xl p-1.5"
    :class="side === 'player' ? 'bg-primary/15' : 'bg-error/15'"
    :data-testid="`villain-tactics-leader-${side}`"
  >
    <img
      v-if="state.lead.art"
      :src="state.lead.art"
      :alt="state.lead.alias"
      class="size-11 shrink-0 rounded-xl object-cover object-top sm:size-14"
    />
    <div class="min-w-0 flex-1">
      <p class="truncate text-sm font-black leading-tight">
        {{ state.lead.alias }}
        <span class="text-xs font-normal opacity-70">
          {{ state.lead.allegiance === 'hero' ? 'Hero' : 'Villain' }} ·
          {{ state.lead.power }}
        </span>
      </p>
      <div class="flex items-center gap-2">
        <progress
          class="progress h-2.5 flex-1"
          :class="side === 'player' ? 'progress-primary' : 'progress-error'"
          :value="state.life"
          :max="state.maxLife"
          :aria-label="`${state.lead.alias} life`"
        />
        <span class="shrink-0 text-xs font-black">
          {{ state.life }}/{{ state.maxLife }}
        </span>
      </div>
    </div>
    <div class="flex shrink-0 items-center gap-1">
      <img
        v-if="state.partner.art"
        :src="state.partner.art"
        :alt="state.partner.alias"
        class="size-9 rounded-full border-2 border-base-100 object-cover object-top"
      />
      <span class="hidden text-xs opacity-75 sm:inline">
        {{ state.lead.allegiance === 'hero' ? 'Sidekick' : 'Henchman' }}<br />
        <strong>{{ state.partner.alias }}</strong>
      </span>
      <span class="badge badge-sm" :title="'Cards left in deck'">
        {{ state.deck.length }}🂠
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { VtSide, VtSideState } from '~/utils/villainTactics/types'

defineProps<{ state: VtSideState; side: VtSide }>()
</script>
