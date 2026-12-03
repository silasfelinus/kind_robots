<template>
  <section
    class="@container flex h-full min-h-0 flex-col gap-2 p-3 @min-[56rem]:flex-row"
    data-testid="superfamous-deck"
  >
    <div class="flex min-h-0 flex-1 flex-col gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <input
          v-model="store.search"
          type="search"
          class="input input-bordered input-sm min-w-0 flex-1"
          placeholder="Search the deck"
          aria-label="Search the NPC deck"
        />
        <button
          type="button"
          class="btn btn-accent btn-sm"
          data-testid="superfamous-draw"
          @click="store.drawAgain()"
        >
          Draw three
        </button>
      </div>

      <div
        class="grid grid-cols-3 gap-2 rounded-2xl border border-base-300 bg-base-200 p-2"
        aria-label="Recruit draw: three NPCs, keep one"
      >
        <button
          v-for="npc in store.drawnHand"
          :key="'draw-' + npc.signature"
          type="button"
          class="flex min-w-0 items-center gap-2 rounded-xl bg-base-100 p-1 text-left"
          @click="store.select(npc.signature)"
        >
          <img
            v-if="npc.roles[0]?.art"
            :src="npc.roles[0].art"
            :alt="npc.alias"
            class="size-10 shrink-0 rounded-lg object-cover object-top"
          />
          <span class="min-w-0">
            <span class="block truncate text-xs font-black">
              {{ npc.alias }}
            </span>
            <span class="block truncate text-[0.65rem] opacity-70">
              {{ sfAttributeName(npc.attribute) }}
            </span>
          </span>
        </button>
      </div>

      <div
        class="kr-scroll grid min-h-0 flex-1 grid-cols-3 content-start gap-2 overflow-y-auto @min-[30rem]:grid-cols-4 @min-[44rem]:grid-cols-6"
      >
        <button
          v-for="npc in store.filteredDeck"
          :key="npc.signature"
          type="button"
          class="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-base-200 text-left"
          :class="
            npc.signature === store.selected
              ? 'border-primary'
              : 'border-base-300'
          "
          :aria-pressed="npc.signature === store.selected"
          @click="store.select(npc.signature)"
        >
          <span class="block aspect-[3/4] w-full bg-base-300">
            <img
              v-if="npc.roles[0]?.art"
              :src="npc.roles[0].art"
              :alt="npc.alias"
              loading="lazy"
              class="size-full object-cover object-top"
            />
          </span>
          <span class="truncate px-1.5 pt-1 text-xs font-black">
            {{ npc.alias }}
          </span>
          <span class="truncate px-1.5 pb-1 text-[0.65rem] opacity-70">
            {{ sfAttributeName(npc.attribute) }}
          </span>
        </button>
        <p
          v-if="!store.filteredDeck.length"
          class="col-span-full p-4 text-sm opacity-70"
        >
          Nobody in the deck matches that search.
        </p>
      </div>
    </div>

    <superfamous-npc-detail :admin="admin" />
  </section>
</template>

<script setup lang="ts">
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { sfAttributeName } from '~/utils/superfamous/deck'

defineProps<{ admin?: boolean }>()

const store = useSuperfamousStore()
</script>
