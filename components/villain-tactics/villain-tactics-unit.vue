<template>
  <div
    class="relative flex aspect-[3/4] h-full max-h-full max-w-full flex-col overflow-hidden rounded-xl border-2 bg-base-100 shadow transition"
    :class="[
      struck ? 'animate-pulse border-error' : 'border-base-300',
      unit.stunned ? 'grayscale' : '',
    ]"
    :aria-label="`${unit.name}: ${unit.attack} attack, ${unit.hp} of ${unit.maxHp} health${unit.guard ? `, ${unit.guard} guard` : ''}${unit.stunned ? ', stunned' : ''}`"
  >
    <img
      v-if="unit.art"
      :src="unit.art"
      :alt="unit.name"
      class="min-h-0 flex-1 object-cover object-top"
    />
    <div
      v-else
      class="grid min-h-0 flex-1 place-items-center bg-gradient-to-br from-warning/50 to-base-300"
    >
      <Icon
        :name="unit.token ? 'kind-icon:sparkles' : 'kind-icon:users'"
        class="size-6 opacity-80"
      />
    </div>
    <p class="truncate px-1 text-[0.6rem] font-bold leading-tight">
      {{ unit.name }}
    </p>
    <div
      class="flex items-center justify-between px-1 pb-0.5 text-[0.65rem] font-black"
    >
      <span>{{ unit.attack }}⚔</span>
      <span v-if="unit.guard" class="text-info">{{ unit.guard }}🛡</span>
      <span>{{ unit.hp }}♥</span>
    </div>
    <span
      v-if="!unit.token"
      class="badge badge-xs absolute left-0.5 top-0.5 border-0 bg-base-300/85"
    >
      L{{ unit.level }}
    </span>
    <span
      v-if="unit.stunned"
      class="badge badge-xs badge-warning absolute right-0.5 top-0.5"
    >
      Stunned
    </span>
  </div>
</template>

<script setup lang="ts">
import type { VtUnit } from '~/utils/villainTactics/types'

defineProps<{ unit: VtUnit; struck?: boolean }>()
</script>
