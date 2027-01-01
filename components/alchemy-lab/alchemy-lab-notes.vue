<template>
  <section aria-labelledby="lab-notes">
    <h3 id="lab-notes" class="font-serif text-2xl font-bold">
      {{ store.pages.length }} of {{ SECRETS.length }} pages of the owner's
      notes
    </h3>
    <p class="text-sm">
      Somebody hid these around the laboratory. None of them needs a recipe.
    </p>
    <ol class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
      <li
        v-for="({ id, name, clue, note, found }, index) in rows"
        :key="id"
        class="rounded-xl p-3 text-sm"
        :class="found ? 'lab-page' : 'bg-base-100'"
      >
        <b class="block font-serif text-base leading-tight">
          {{ index + 1 }}. {{ found ? name : 'Not found yet' }}
        </b>
        <span :class="found ? 'font-serif italic' : ''">{{
          found ? note : clue
        }}</span>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAlchemyLabStore } from '~/stores/alchemyLabStore'
import { SECRETS } from '~/utils/alchemyLab'

const store = useAlchemyLabStore()
const rows = computed(() =>
  SECRETS.map((secret) => ({
    ...secret,
    found: store.pages.some(({ id }) => id === secret.id),
  })),
)
</script>

<style scoped>
.lab-page {
  background: #efdfb9;
  color: #2e1a0c;
}
</style>
