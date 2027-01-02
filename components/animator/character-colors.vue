<template>
  <div class="kr-scroll flex flex-col gap-4">
    <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      <label
        v-for="color in usedColors(store.recipe)"
        :key="color.id"
        class="flex min-w-0 items-center gap-2 text-sm"
      >
        <input
          type="color"
          class="h-9 w-12 shrink-0 cursor-pointer rounded-lg border border-base-content/20 bg-transparent p-0.5"
          :value="store.recipe.colors[color.id]"
          @input="paint(color.id, $event)"
        />
        <span class="truncate">{{ color.label }}</span>
      </label>
    </div>
    <label
      v-if="partGroup(store.recipe) !== 'robot'"
      class="flex flex-col gap-1 text-sm"
    >
      <span>Makeup</span>
      <input
        type="range"
        class="range range-secondary range-sm w-full"
        min="0"
        max="1"
        step="0.05"
        :value="store.recipe.makeup"
        aria-description="bare to bold"
        @input="powder"
      />
    </label>
  </div>
</template>

<script setup lang="ts">
import { useCharacterBuilderStore } from '@/stores/characterBuilderStore'
import { partGroup, usedColors } from '@/utils/characterRecipe'

const store = useCharacterBuilderStore()

function paint(id: string, event: Event) {
  store.setColor(id, (event.target as HTMLInputElement).value)
}

function powder(event: Event) {
  store.setMakeup((event.target as HTMLInputElement).valueAsNumber)
}
</script>
