<template>
  <superfamous-box
    :title="'Your Top ' + store.topSize"
    tone="accent"
    data-testid="superfamous-top-friends"
  >
    <div class="@container">
      <div class="flex flex-wrap items-center gap-2">
        <p class="min-w-0 flex-1">
          <span class="font-bold">
            You have
            <span class="text-error">{{ filled }}</span>
            of {{ store.topFriends.length }} top friends.
          </span>
          Each slot is a role, and everyone can see your cast. A role is a role:
          whoever takes it keeps it. Put tokens on a role in your bid to
          reinforce it and unlock its upgraded bonus.
        </p>
        <div class="join" role="group" aria-label="Top Friends size">
          <button
            v-for="size in sizes"
            :key="size"
            type="button"
            class="btn join-item btn-xs"
            :class="store.topSize === size ? 'btn-accent' : 'btn-ghost'"
            :aria-pressed="store.topSize === size"
            :data-testid="'superfamous-top-' + size"
            @click="store.setTopSize(size)"
          >
            Top {{ size }} · {{ size === 4 ? 'Standard' : 'Legacy' }}
          </button>
        </div>
      </div>

      <ol class="mt-2 grid grid-cols-2 gap-2 @min-[26rem]:grid-cols-4">
        <li
          v-for="entry in store.topFriends"
          :key="entry.slot.id"
          class="flex min-w-0 flex-col items-center gap-0.5 text-center"
        >
          <span class="font-bold">{{ entry.slot.label }}</span>
          <button
            type="button"
            class="block aspect-square w-full overflow-hidden border border-base-300 bg-base-200 hover:border-primary focus-visible:border-primary"
            :aria-label="
              entry.npc
                ? entry.name + ', your ' + entry.slot.label
                : entry.slot.invite
            "
            :data-testid="'superfamous-slot-' + entry.slot.id"
            @click="store.visit(entry.npc?.signature ?? null, entry.slot.role)"
          >
            <img
              v-if="entry.art"
              :src="entry.art"
              alt=""
              class="size-full object-cover object-top"
            />
            <span v-else class="flex size-full items-center justify-center">
              <Icon name="kind-icon:person" class="size-8 opacity-40" />
            </span>
          </button>
          <span v-if="entry.npc" class="max-w-full truncate font-bold">
            {{ entry.name }}
          </span>
          <span v-else class="opacity-70">{{ entry.slot.invite }}</span>
          <span v-if="entry.slot.locked" class="text-[0.65rem] opacity-70">
            {{ entry.slot.invite }}
          </span>
          <span
            v-else-if="entry.reinforced"
            class="badge badge-xs badge-accent"
            :data-testid="'superfamous-reinforced-' + entry.slot.id"
          >
            Reinforced
          </span>
          <button
            v-else-if="entry.canReinforce"
            type="button"
            class="link text-[0.65rem] link-primary"
            :data-testid="'superfamous-reinforce-' + entry.slot.id"
            @click="store.reinforce(entry.slot.id)"
          >
            Reinforce · {{ cost }} tokens
          </button>
        </li>
      </ol>
      <button
        v-if="filled > 1"
        type="button"
        class="link mt-2 text-[0.65rem] opacity-70"
        data-testid="superfamous-clear-friends"
        @click="store.clearFriends()"
      >
        Clear this preview and start again
      </button>
    </div>
  </superfamous-box>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { SF_REINFORCE_COST } from '~/utils/superfamous/deck'
import { SF_TOP_SIZES } from '~/utils/superfamous/profile'

const store = useSuperfamousStore()
const sizes = SF_TOP_SIZES
const cost = SF_REINFORCE_COST
const filled = computed(
  () => store.topFriends.filter((entry) => entry.npc).length,
)
</script>
