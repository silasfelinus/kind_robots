<template>
  <div class="kr-scroll flex flex-col gap-4">
    <fieldset
      v-for="group in groups"
      :key="group.id"
      class="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2"
    >
      <legend class="pb-2 font-semibold">{{ group.label }}</legend>
      <label
        v-for="control in group.controls"
        :key="control.id"
        class="flex min-w-0 flex-col gap-1 text-sm"
      >
        <span>{{ control.label }}</span>
        <input
          type="range"
          class="range range-primary range-sm w-full"
          :min="shapeMinimum(control.id)"
          max="1"
          step="0.05"
          :value="store.recipe.shape[control.id] ?? 0"
          :aria-description="control.ends"
          @input="slide(control.id, $event)"
        />
      </label>
    </fieldset>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useCharacterBuilderStore } from '@/stores/characterBuilderStore'
import {
  partGroup,
  shapeControls,
  shapeMinimum,
  type CharacterShape,
} from '@/utils/characterRecipe'

const store = useCharacterBuilderStore()
const groups = computed(() => shapeControls(partGroup(store.recipe)))

function slide(id: CharacterShape, event: Event) {
  store.setShape(id, (event.target as HTMLInputElement).valueAsNumber)
}
</script>
