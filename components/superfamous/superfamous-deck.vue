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
          v-if="!admin"
          type="button"
          class="btn btn-accent btn-sm"
          data-testid="superfamous-draw"
          @click="store.drawAgain()"
        >
          Draw three
        </button>
      </div>

      <div
        v-if="admin"
        class="flex flex-wrap items-center gap-2 text-xs"
        data-testid="superfamous-review-filters"
      >
        <label for="sf-review-filter">Review status</label>
        <select
          id="sf-review-filter"
          v-model="store.reviewFilter"
          class="select select-bordered select-xs"
        >
          <option value="all">All</option>
          <option value="unreviewed">Unreviewed</option>
          <option value="reviewed">Reviewed</option>
        </select>
        <span>{{ store.reviewed.length }} / 48 reviewed</span>
        <span v-if="store.reviewWarning" role="alert" class="text-error">
          {{ store.reviewWarning }}
        </span>
      </div>

      <div
        v-else
        class="grid grid-cols-3 gap-2 border border-base-300 bg-base-200 p-2"
        aria-label="Recruit draw: three NPCs, keep one"
      >
        <button
          v-for="npc in store.drawnHand"
          :key="'draw-' + npc.signature"
          type="button"
          class="flex min-w-0 items-center gap-2 bg-base-100 p-1 text-left"
          @click="store.select(npc.signature)"
        >
          <img
            v-if="npc.roles[0]?.art"
            :src="npc.roles[0].art"
            :alt="npc.alias"
            class="size-10 shrink-0 object-cover object-top"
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
          v-for="npc in visibleDeck"
          :key="npc.signature"
          type="button"
          class="flex min-w-0 flex-col overflow-hidden border bg-base-200 text-left"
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
          <span v-if="admin" class="px-1.5 pb-1 text-[0.65rem]">
            {{
              store.reviewed.includes(npc.signature)
                ? 'Reviewed ✓'
                : 'Unreviewed'
            }}
          </span>
        </button>
        <p
          v-if="!visibleDeck.length"
          class="col-span-full p-4 text-sm opacity-70"
        >
          Nobody in the deck matches these filters.
        </p>
      </div>
    </div>

    <div
      v-if="admin"
      class="flex max-h-[58%] min-h-0 flex-col gap-1 @min-[56rem]:max-h-none @min-[56rem]:w-[32rem]"
    >
      <div
        class="join shrink-0"
        role="group"
        aria-label="Character review view"
      >
        <button
          type="button"
          class="btn join-item btn-xs"
          :class="view === 'character' ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="view === 'character'"
          @click="view = 'character'"
        >
          Character &amp; evolution
        </button>
        <button
          type="button"
          class="btn join-item btn-xs"
          :class="view === 'roles' ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="view === 'roles'"
          @click="view = 'roles'"
        >
          Roles
        </button>
      </div>
      <superfamous-character-review v-if="view === 'character'" />
      <superfamous-npc-detail v-else admin class="!max-h-none !w-full flex-1" />
    </div>
    <superfamous-npc-detail v-else />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { sfAttributeName } from '~/utils/superfamous/deck'

const props = defineProps<{ admin?: boolean }>()

const store = useSuperfamousStore()
const view = ref<'character' | 'roles'>('character')
const visibleDeck = computed(() =>
  props.admin ? store.reviewDeck : store.filteredDeck,
)
onMounted(() => {
  if (props.admin) store.loadReviewProgress()
})
</script>
