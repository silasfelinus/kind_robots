<template>
  <article
    class="lab-card kr-scroll absolute flex flex-col gap-2 overflow-y-auto p-3"
    :aria-label="found ? element.name : 'An empty place'"
    data-testid="lab-card"
  >
    <template v-if="found">
      <div class="flex items-start justify-between gap-2">
        <h2 class="font-serif text-xl font-bold leading-tight">
          {{ element.name }}
        </h2>
        <button
          type="button"
          class="btn btn-neutral btn-xs"
          @click="emit('close')"
        >
          Put back
        </button>
      </div>
      <p class="lab-card-text">{{ element.note }}</p>
      <p class="text-xs opacity-80">{{ recipeCount }}</p>
      <div class="mt-1 flex flex-wrap gap-2">
        <button
          type="button"
          class="btn btn-primary btn-sm"
          @click="emit('use')"
        >
          Use it
        </button>
        <button
          type="button"
          class="btn btn-neutral btn-sm"
          :aria-pressed="store.isFavorite(id)"
          @click="store.toggleFavorite(id)"
        >
          <Icon
            name="kind-icon:star"
            :class="store.isFavorite(id) ? 'text-primary' : ''"
          />
          {{ store.isFavorite(id) ? 'Kept close' : 'Keep close' }}
        </button>
        <button
          type="button"
          class="btn btn-neutral btn-sm"
          data-testid="lab-shake"
          @click="emit('shake')"
        >
          Shake it
        </button>
        <button
          type="button"
          class="btn btn-neutral btn-sm"
          @click="emit('smash')"
        >
          Smash it
        </button>
      </div>
    </template>

    <template v-else>
      <div class="flex items-start justify-between gap-2">
        <h2 class="lab-riddle font-serif italic">{{ element.riddle }}</h2>
        <button
          type="button"
          class="btn btn-neutral btn-xs"
          @click="emit('close')"
        >
          Close
        </button>
      </div>
      <ol v-if="hints.length" class="lab-card-text list-inside list-decimal">
        <li v-for="hint in hints" :key="hint.level">{{ hint.text }}</li>
      </ol>
      <button
        v-if="hints.length < 3"
        type="button"
        class="btn btn-primary btn-sm self-start"
        data-testid="lab-hint"
        @click="ask"
      >
        {{ HINTS[hints.length] }}
      </button>
    </template>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAlchemyLabStore } from '~/stores/alchemyLabStore'
import { elementOf, pairKey } from '~/utils/alchemyLab'

const HINTS = ['Give me a hint', 'Name one ingredient', 'Tell me the recipe']

const props = defineProps<{ id: string }>()
const emit = defineEmits<{
  close: []
  use: []
  smash: []
  hint: []
  shake: []
}>()
const store = useAlchemyLabStore()

const element = computed(() => elementOf(props.id)!)
const found = computed(() => store.found.has(props.id))
const hints = computed(() => store.hints(props.id))
const recipeCount = computed(() => {
  const { recipes } = element.value
  if (!recipes.length) return 'It was here before you were.'
  const known = recipes.filter((pair) => store.recipes.has(pairKey(...pair)))
  return `${known.length} of ${recipes.length} ${
    recipes.length === 1 ? 'recipe' : 'recipes'
  } written down`
})

function ask() {
  store.takeHint(props.id)
  emit('hint')
}
</script>

<style scoped>
.lab-card {
  z-index: 5;
  border: 1px solid #c79a4f;
  border-radius: 1rem 1rem 0 0;
  background: #24140f;
  box-shadow: 0 -0.5rem 2rem #000a;
}
.lab-riddle {
  font-size: calc(1.1rem * var(--lab-size, 1));
  line-height: 1.25;
}
.lab-card-text {
  font-size: calc(0.92rem * var(--lab-size, 1));
  line-height: 1.3;
}
</style>
