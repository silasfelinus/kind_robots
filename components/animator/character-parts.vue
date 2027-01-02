<template>
  <div class="flex min-h-0 flex-1 flex-col gap-3">
    <div class="flex items-center gap-1" role="group" aria-label="Surprise me">
      <icon name="kind-icon:dice" class="size-5 shrink-0" />
      <span class="mr-1 text-sm font-semibold">Surprise me</span>
      <button
        v-for="item in FAMILIES"
        :key="item.id"
        type="button"
        class="btn btn-outline btn-sm min-w-0 flex-1 px-1"
        :aria-label="`Surprise me with ${item.article}`"
        @click="store.surprise(item.id)"
      >
        {{ item.label }}
      </button>
    </div>
    <div
      class="-mx-1 flex shrink-0 gap-1 overflow-x-auto px-1 pb-1 lg:flex-wrap"
      role="group"
      aria-label="Kinds of parts"
    >
      <button
        v-for="item in PART_SLOTS"
        :key="item"
        type="button"
        class="btn btn-xs h-8 shrink-0"
        :class="slot === item ? 'btn-primary' : 'btn-ghost'"
        :aria-pressed="slot === item"
        @click="slot = item"
      >
        {{ SLOT_LABELS[item] }}
      </button>
    </div>
    <div class="kr-scroll">
      <p v-if="conflict" class="pb-3 text-sm">{{ conflict }}</p>
      <div
        class="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-3 xl:grid-cols-4"
        role="group"
        :aria-label="SLOT_LABELS[slot]"
      >
        <button
          v-if="slot !== 'body' && slot !== 'head'"
          type="button"
          class="character-part"
          :aria-pressed="!worn"
          @click="store.takeOff(slot)"
        >
          <span class="grid aspect-square place-items-center">
            <icon name="kind-icon:close" class="size-6" />
          </span>
          None
        </button>
        <button
          v-for="part in parts"
          :key="part.id"
          type="button"
          class="character-part"
          :aria-pressed="worn === part.id"
          :disabled="Boolean(conflict)"
          @click="store.wear(part.id)"
        >
          <img
            :src="part.thumb"
            alt=""
            loading="lazy"
            class="aspect-square w-full object-contain"
          />
          {{ part.label }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCharacterBuilderStore } from '@/stores/characterBuilderStore'
import {
  PART_SLOTS,
  partsFor,
  SLOT_LABELS,
  type PartGroup,
  type PartSlot,
} from '@/utils/characterParts'
import { partConflict } from '@/utils/characterRecipe'

const FAMILIES: { id: PartGroup; label: string; article: string }[] = [
  { id: 'human', label: 'Person', article: 'a person' },
  { id: 'animal', label: 'Animal', article: 'an animal' },
  { id: 'robot', label: 'Robot', article: 'a robot' },
]

const store = useCharacterBuilderStore()
const slot = ref<PartSlot>('head')
const parts = computed(() => partsFor(slot.value))
const worn = computed(() => store.recipe.parts[slot.value])
const conflict = computed(() => partConflict(store.recipe, parts.value[0]!))
</script>

<style scoped>
.character-part {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.25rem;
  border: 2px solid transparent;
  border-radius: 0.75rem;
  background: var(--color-base-200);
  color: var(--color-base-content);
  padding: 0.25rem;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.2;
  cursor: pointer;
}

.character-part:hover {
  background: var(--color-base-300);
}

.character-part[aria-pressed='true'] {
  border-color: var(--color-primary);
}

.character-part:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.character-part:focus-visible {
  outline: 2px solid var(--color-base-content);
  outline-offset: 1px;
}
</style>
