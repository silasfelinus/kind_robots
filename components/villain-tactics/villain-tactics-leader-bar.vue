<template>
  <div
    class="vt-frame flex items-center gap-2 rounded-2xl p-1.5"
    :class="side === 'player' ? 'bg-primary/10' : 'bg-error/10'"
    :data-testid="`villain-tactics-leader-${side}`"
  >
    <img
      v-if="state.lead.art"
      :src="state.lead.art"
      :alt="state.lead.alias"
      class="size-11 shrink-0 rounded-xl object-cover object-top @min-[40rem]:size-14"
    />
    <div class="min-w-0 flex-1">
      <p class="truncate font-serif text-sm font-black leading-tight">
        {{ state.lead.alias }}
        <span class="font-sans text-xs font-normal opacity-70">
          {{ state.lead.allegiance === 'hero' ? 'Hero' : 'Villain' }} ·
          {{ state.lead.power }}
        </span>
      </p>
      <div class="flex items-center gap-2">
        <progress
          class="progress progress-warning h-2.5 flex-1"
          :value="state.renown"
          :max="target"
          :aria-label="`${state.lead.alias} renown`"
        />
        <span class="shrink-0 text-xs font-black">
          {{ state.renown }}/{{ target }} renown
        </span>
      </div>
    </div>
    <div class="flex shrink-0 items-center gap-1">
      <img
        v-if="state.partner.art"
        :src="state.partner.art"
        :alt="state.partner.alias"
        class="size-9 rounded-full border-2 border-warning object-cover object-top"
      />
      <span class="hidden text-xs opacity-75 @min-[40rem]:inline">
        {{ state.lead.allegiance === 'hero' ? 'Sidekick' : 'Henchman' }}<br />
        <strong>{{ state.partner.alias }}</strong>
      </span>
      <span
        v-if="side === 'rival'"
        class="badge badge-sm"
        title="Cards in the rival's hand"
      >
        {{ state.hand.length }} in hand
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { VtSide, VtSideState } from '~/utils/villainTactics/types'

defineProps<{ state: VtSideState; side: VtSide; target: number }>()
</script>

<style scoped>
.vt-frame {
  border: 1px solid color-mix(in oklab, var(--color-warning) 55%, transparent);
  box-shadow: inset 0 0 0 3px
    color-mix(in oklab, var(--color-warning) 12%, transparent);
}
</style>
