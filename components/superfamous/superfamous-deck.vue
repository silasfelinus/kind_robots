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

    <aside
      class="kr-scroll flex max-h-[55%] min-h-0 flex-col gap-2 overflow-y-auto rounded-2xl border border-base-300 bg-base-200 p-3 @min-[56rem]:max-h-none @min-[56rem]:w-[26rem]"
      data-testid="superfamous-deck-detail"
    >
      <div class="flex gap-3">
        <span
          class="block aspect-[3/4] w-28 shrink-0 overflow-hidden rounded-xl bg-base-300"
        >
          <img
            v-if="active.art"
            :src="active.art"
            :alt="npc.alias + ' as ' + active.role.name"
            class="size-full object-cover object-top"
          />
        </span>
        <div class="min-w-0">
          <h2 class="text-xl font-black leading-tight">{{ npc.alias }}</h2>
          <p class="text-xs opacity-75">
            {{ npc.realName }} · {{ npc.pronouns }}
          </p>
          <p class="mt-1 text-xs">
            <span class="badge badge-primary badge-sm">
              {{ sfAttributeName(npc.attribute) }}
            </span>
            <span class="badge badge-ghost badge-sm ml-1">
              {{ npc.origin }} · {{ npc.affinity }}
            </span>
          </p>
          <p class="mt-1 text-xs font-bold">{{ npc.power }}</p>
        </div>
      </div>

      <div class="flex flex-wrap gap-1" role="tablist" aria-label="Role">
        <button
          v-for="entry in npc.roles"
          :key="entry.role.id"
          type="button"
          role="tab"
          class="btn btn-xs"
          :class="entry.role.id === store.role ? 'btn-primary' : 'btn-ghost'"
          :aria-selected="entry.role.id === store.role"
          @click="store.role = entry.role.id"
        >
          {{ entry.role.name }}
        </button>
      </div>

      <div class="rounded-xl bg-base-100 p-3">
        <p class="flex flex-wrap items-center gap-1.5 text-sm font-black">
          {{ active.role.name }}
          <span v-if="active.role.villainName" class="text-xs font-normal">
            ({{ active.role.villainName }} for villains)
          </span>
          <span v-if="!active.role.standard" class="badge badge-ghost badge-xs">
            Legacy
          </span>
          <span class="badge badge-warning badge-xs">Draft</span>
        </p>
        <p class="text-xs opacity-70">{{ active.role.purpose }}</p>
        <p class="mt-2 text-sm">{{ active.effect }}</p>
        <p v-if="flavor" class="mt-2 text-xs italic opacity-75">
          {{ flavor }}
        </p>
      </div>

      <template v-if="admin">
        <superfamous-review-note
          :key="'power-' + npc.signature + '-' + active.role.id"
          kind="power"
          :signature="npc.signature"
          :role="active.role.id"
          :initial="active.effect"
          label="Edit this role's power and submit"
        />
        <superfamous-review-note
          :key="'art-' + npc.signature + '-' + active.role.id"
          kind="art"
          :signature="npc.signature"
          :role="active.role.id"
          label="Ask for an art revamp for this role"
        />
      </template>
    </aside>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import { sfAttributeName } from '~/utils/superfamous/deck'

defineProps<{ admin?: boolean }>()

const store = useSuperfamousStore()
const npc = computed(() => store.selectedNpc)
const active = computed(
  () =>
    npc.value.roles.find((entry) => entry.role.id === store.role) ??
    npc.value.roles[0]!,
)
const flavor = computed(() =>
  active.value.role.id === 'sidekick'
    ? npc.value.sidekickLine
    : active.value.role.id === 'love'
      ? npc.value.romanceLine
      : '',
)
</script>
