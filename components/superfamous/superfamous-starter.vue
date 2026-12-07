<template>
  <superfamous-box
    v-if="!store.myStarter"
    title="Who are you? Pick a power and an affinity"
    data-testid="superfamous-starter"
  >
    <p>
      Every player is dealt a different hand, so everyone picks at the same
      time. Your choice makes you one of forty-eight people.
    </p>
    <div class="mt-2 flex flex-wrap items-center gap-1">
      <span class="w-16 font-bold">Power</span>
      <button
        v-for="origin in origins"
        :key="origin.id"
        type="button"
        class="btn btn-xs"
        :class="store.pickOrigin === origin.id ? 'btn-primary' : 'btn-ghost'"
        :aria-pressed="store.pickOrigin === origin.id"
        :data-testid="'superfamous-origin-' + origin.id"
        @click="store.pickOrigin = origin.id"
      >
        {{ origin.name }}
      </button>
    </div>
    <div class="mt-1 flex flex-wrap items-center gap-1">
      <span class="w-16 font-bold">Affinity</span>
      <button
        v-for="affinity in affinities"
        :key="affinity.id"
        type="button"
        class="btn btn-xs"
        :class="
          store.pickAffinity === affinity.id ? 'btn-primary' : 'btn-ghost'
        "
        :aria-pressed="store.pickAffinity === affinity.id"
        :data-testid="'superfamous-affinity-' + affinity.id"
        @click="store.pickAffinity = affinity.id"
      >
        {{ affinity.name }}
      </button>
    </div>

    <div
      v-if="store.starterPick"
      class="mt-2 flex gap-2 border-t border-base-300 pt-2"
      data-testid="superfamous-starter-preview"
    >
      <span
        class="block aspect-[3/4] w-24 shrink-0 overflow-hidden border border-base-300 bg-base-200"
      >
        <img
          v-if="pickArt"
          :src="pickArt"
          :alt="store.starterPick.npc.realName"
          class="size-full object-cover object-top"
        />
      </span>
      <div class="min-w-0">
        <p class="text-sm font-black">{{ store.starterPick.npc.realName }}</p>
        <p class="opacity-70">
          {{ store.starterPick.npc.pronouns }} · one day
          {{ store.starterPick.npc.alias }}
        </p>
        <p class="mt-1">
          <span class="font-bold">Level 1 power:</span>
          {{ store.starterPick.power.name }}
        </p>
        <p class="opacity-75">Can {{ store.starterPick.power.action }}.</p>
        <p class="mt-1 flex flex-wrap gap-1">
          <span
            v-for="attribute in store.starterPick.attributes"
            :key="attribute.id"
            class="badge badge-sm badge-primary"
          >
            {{ attribute.name }} {{ attribute.level }}
          </span>
          <span class="badge badge-xs badge-warning">Draft</span>
        </p>
        <button
          type="button"
          class="btn mt-2 btn-xs btn-accent"
          data-testid="superfamous-starter-choose"
          @click="store.chooseStarter()"
        >
          This is me
        </button>
      </div>
    </div>
    <button
      type="button"
      class="link mt-2 text-[0.65rem] opacity-70"
      @click="store.dealStarter()"
    >
      Deal me a different hand
    </button>
  </superfamous-box>

  <superfamous-box
    v-else
    title="Your Three Forms"
    data-testid="superfamous-forms"
  >
    <div class="flex flex-wrap items-center gap-2">
      <p class="min-w-0 flex-1">
        Hit a stat goal to evolve. Signature power designs are shown here; the
        current Versus build still uses prototype effects.
      </p>
      <div class="join" role="group" aria-label="Alignment preview">
        <button
          v-for="side in sides"
          :key="side"
          type="button"
          class="btn join-item btn-xs capitalize"
          :class="store.side === side ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="store.side === side"
          @click="store.side = side"
        >
          {{ side }}
        </button>
      </div>
    </div>
    <ol class="mt-2 grid grid-cols-3 gap-2">
      <li
        v-for="entry in store.myForms"
        :key="entry.form.id"
        class="flex min-w-0 flex-col gap-0.5"
      >
        <span
          class="relative block aspect-[3/4] w-full overflow-hidden border border-base-300 bg-base-200"
        >
          <img
            v-if="entry.art.url"
            :src="entry.art.url"
            :alt="entry.form.name"
            class="size-full object-cover object-top"
            :class="{ 'opacity-50 grayscale': entry.art.pending }"
          />
          <span
            v-if="entry.art.pending"
            class="absolute inset-x-1 bottom-1 badge badge-xs badge-neutral"
          >
            Art needed
          </span>
        </span>
        <span class="font-bold">{{ entry.form.name }}</span>
        <span class="opacity-75">{{ entry.form.goal }}</span>
        <span class="opacity-75">
          Level {{ entry.power.level }} power:
          {{ entry.power.name }}
        </span>
        <details class="text-xs">
          <summary class="link">Proposed effect</summary>
          <p>{{ entry.power[store.side] }}</p>
        </details>
      </li>
    </ol>
    <button
      type="button"
      class="link mt-2 text-[0.65rem] opacity-70"
      data-testid="superfamous-starter-reset"
      @click="store.resetStarter()"
    >
      Start over as someone else
    </button>
  </superfamous-box>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useSuperfamousArtStore } from '~/stores/superfamousArtStore'
import { useSuperfamousStore } from '~/stores/superfamousStore'
import {
  POWER_AFFINITIES,
  POWER_ORIGINS,
} from '~/utils/cometAcademy/specialPowers'

const store = useSuperfamousStore()
const art = useSuperfamousArtStore()
onMounted(() => art.load('forms'))
const sides = ['hero', 'villain'] as const
const origins = computed(() =>
  POWER_ORIGINS.filter((entry) => store.starterHand.origins.includes(entry.id)),
)
const affinities = computed(() =>
  POWER_AFFINITIES.filter((entry) =>
    store.starterHand.affinities.includes(entry.id),
  ),
)
const pickArt = computed(() =>
  store.starterPick
    ? art.formArt(store.starterPick.npc.signature, 1, 'hero').url
    : null,
)
</script>
