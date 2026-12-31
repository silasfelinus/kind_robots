<template>
  <div class="flex flex-col gap-3 text-[0.95rem] leading-snug">
    <p v-if="line" class="italic opacity-80">{{ line }}</p>
    <p>
      <b>{{ witch.renown }}</b> Renown. {{ witch.curses }} of 3 curses tonight.
    </p>
    <div>
      <p class="bog-letters text-lg">Harvest tonight</p>
      <div class="mt-1 flex flex-wrap gap-1">
        <BogWitchIngredient
          v-for="entry in pouch"
          :key="entry.kind"
          :kind="entry.kind"
          :count="entry.count"
        />
        <span v-if="pouch.length === 0">Nothing yet</span>
      </div>
    </div>
    <div v-for="group in groups" :key="group.title">
      <p class="bog-letters text-lg">{{ group.title }}</p>
      <p v-if="group.cards.length === 0">None</p>
      <ul v-else class="mt-1 flex flex-col gap-1">
        <li v-for="id in group.cards" :key="id">
          <button
            type="button"
            class="w-full cursor-pointer rounded-lg bg-base-200/60 px-2 py-1.5 text-left hover:bg-base-200"
            @click="$emit('look', id)"
          >
            <b>{{ cardOf(id).name }}</b
            ><br />
            {{ cardText(cardOf(id)) }}
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBogWitchStore } from '~/stores/bogWitchStore'
import { cardOf, cardText } from '~/utils/bogWitch/cards'
import { CPU_WITCHES } from '~/utils/bogWitch/cpu'
import type { Witch } from '~/utils/bogWitch/types'
import { INGREDIENTS } from '~/utils/bogWitch/types'

const props = defineProps<{ witch: Witch }>()
defineEmits<{ look: [id: string] }>()
const store = useBogWitchStore()
const line = computed(
  () =>
    CPU_WITCHES.find((cpu) => cpu.id === store.cast[props.witch.seat - 1])
      ?.line ?? '',
)
const pouch = computed(() =>
  INGREDIENTS.map((kind) => ({ kind, count: props.witch.pouch[kind] })).filter(
    (entry) => entry.count > 0,
  ),
)
const groups = computed(() => [
  { title: 'Familiars', cards: props.witch.familiars },
  { title: 'Hexes waiting', cards: props.witch.hexes },
  { title: 'Potions brewed', cards: props.witch.brewed },
])
</script>
