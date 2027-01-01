<template>
  <BogWitchSheet title="The lectern" wide @close="emit('close')">
    <div class="flex flex-col gap-5">
      <section aria-labelledby="lab-shelves">
        <h3 id="lab-shelves" class="font-serif text-2xl font-bold">
          {{ store.found.size }} of {{ ELEMENTS.length }} globes
        </h3>
        <p class="text-sm">
          {{ store.recipes.size }} recipes written down,
          {{ count.mixes }} brews, {{ count.failures }} disappointments,
          {{ count.smashes }} smashed.
        </p>
        <ul class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <li v-for="row in rows" :key="row.id">
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-xl bg-base-100 p-2 text-left hover:bg-base-300"
              :aria-label="`Go to ${row.name}, ${row.found} of ${row.total}`"
              @click="emit('go', row.alcove)"
            >
              <img
                v-if="row.found === row.total"
                :src="labArt(`plate-${row.id}`)"
                alt=""
                loading="lazy"
                class="h-14 w-24 shrink-0 rounded-lg object-cover ring-2 ring-primary"
              />
              <AlchemyLabOrb v-else :id="row.face" class="h-10 w-10" />
              <span class="min-w-0 flex-1">
                <span class="flex justify-between gap-2 text-sm font-semibold">
                  <span class="truncate">{{ row.name }}</span>
                  <span>{{ row.found }}/{{ row.total }}</span>
                </span>
                <progress
                  class="progress progress-primary mt-1 block h-1.5 w-full"
                  :value="row.found"
                  :max="row.total"
                  aria-hidden="true"
                />
              </span>
            </button>
          </li>
        </ul>
      </section>

      <section aria-labelledby="lab-badges">
        <h3 id="lab-badges" class="font-serif text-2xl font-bold">
          {{ store.earned.length }} of {{ LAB_ACHIEVEMENTS.length }} honors
        </h3>
        <ul class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <li
            v-for="badge in badges"
            :key="badge.id"
            class="flex items-center gap-3 rounded-xl bg-base-100 p-2"
          >
            <img
              :src="labArt(`badge-${badge.id}`)"
              alt=""
              loading="lazy"
              class="h-14 w-14 shrink-0 rounded-full object-cover"
              :class="
                badge.earned
                  ? 'ring-2 ring-primary'
                  : 'opacity-60 brightness-50 grayscale'
              "
            />
            <span class="min-w-0 flex-1 text-sm">
              <b class="block leading-tight">{{ badge.name }}</b>
              {{ badge.requirement }}
            </span>
            <span class="text-sm font-semibold">
              {{ badge.earned ? 'Earned' : `${badge.now}/${badge.goal}` }}
            </span>
          </li>
        </ul>
      </section>

      <AlchemyLabNotes />
    </div>
  </BogWitchSheet>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAlchemyLabStore } from '~/stores/alchemyLabStore'
import {
  COLLECTIONS,
  ELEMENTS,
  labArt,
  LAB_ACHIEVEMENTS,
  totals,
} from '~/utils/alchemyLab'

const emit = defineEmits<{ close: []; go: [alcove: number] }>()
const store = useAlchemyLabStore()
const count = computed(() => totals(store.progress))
const rows = computed(() =>
  COLLECTIONS.map(({ id, name, alcove, elementIds }) => ({
    id,
    name,
    alcove,
    face: elementIds[0]!,
    found: elementIds.filter((element) => store.found.has(element)).length,
    total: elementIds.length,
  })),
)
const badges = computed(() =>
  LAB_ACHIEVEMENTS.map(({ id, name, requirement, goal, progress }) => ({
    id,
    name,
    requirement,
    goal,
    now: Math.min(goal, progress(store.progress)),
    earned: store.earned.includes(id),
  })),
)
</script>
