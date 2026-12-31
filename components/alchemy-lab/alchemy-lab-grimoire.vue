<template>
  <BogWitchSheet title="Grimoire" wide @close="emit('close')">
    <div class="flex flex-col gap-3">
      <div class="flex flex-wrap gap-2">
        <input
          ref="field"
          v-model="query"
          type="search"
          class="input input-sm min-w-40 flex-1"
          placeholder="Search names, notes and riddles"
          aria-label="Search the grimoire"
        />
        <select
          v-model="place"
          class="select select-sm w-auto flex-1 sm:flex-none"
          aria-label="Alcove"
        >
          <option value="">Every alcove</option>
          <option
            v-for="entry in COLLECTIONS"
            :key="entry.id"
            :value="entry.id"
          >
            {{ entry.name }}
          </option>
        </select>
        <div class="join" role="group" aria-label="Which globes">
          <button
            v-for="(label, option) in SHOWN"
            :key="option"
            type="button"
            class="btn btn-sm join-item"
            :class="shown === option ? 'btn-primary' : 'btn-neutral'"
            :aria-pressed="shown === option"
            @click="shown = option"
          >
            {{ label }}
          </button>
        </div>
      </div>

      <p class="text-sm opacity-80" role="status">
        {{ entries.length }} {{ entries.length === 1 ? 'entry' : 'entries' }}
      </p>

      <ul class="grid gap-2 md:grid-cols-2">
        <li
          v-for="entry in entries"
          :key="entry.id"
          class="lab-entry flex gap-3 rounded-xl bg-base-100 p-3"
        >
          <AlchemyLabOrb
            :id="entry.id"
            class="h-12 w-12"
            :locked="!store.found.has(entry.id)"
          />
          <div v-if="store.found.has(entry.id)" class="min-w-0 flex-1">
            <h3 class="font-serif text-lg font-bold leading-tight">
              {{ entry.name }}
            </h3>
            <p class="text-sm">{{ entry.note }}</p>
            <p v-if="ways(entry).length" class="mt-1 text-sm font-semibold">
              {{ ways(entry).join(', ') }}
            </p>
            <p v-if="remaining(entry)" class="text-xs opacity-75">
              {{ remaining(entry) }}
            </p>
            <div class="mt-2 flex flex-wrap gap-1">
              <button
                type="button"
                class="btn btn-primary btn-xs"
                :aria-label="`Use ${entry.name}`"
                @click="emit('use', entry.id)"
              >
                Use
              </button>
              <button
                type="button"
                class="btn btn-xs"
                :aria-label="`Look at ${entry.name}`"
                @click="emit('look', entry.id)"
              >
                Look
              </button>
              <button
                type="button"
                class="btn btn-xs"
                :aria-pressed="store.isFavorite(entry.id)"
                :aria-label="`Keep ${entry.name} close`"
                @click="store.toggleFavorite(entry.id)"
              >
                <Icon
                  name="kind-icon:star"
                  :class="store.isFavorite(entry.id) ? 'text-primary' : ''"
                />
                {{ store.isFavorite(entry.id) ? 'Kept close' : 'Keep close' }}
              </button>
            </div>
          </div>
          <div v-else class="min-w-0 flex-1">
            <h3 class="sr-only">Undiscovered</h3>
            <p class="font-serif text-sm italic">{{ entry.riddle }}</p>
            <button
              type="button"
              class="btn btn-xs mt-2"
              :aria-label="`Look at the empty place for: ${entry.riddle}`"
              @click="emit('look', entry.id)"
            >
              Look
            </button>
          </div>
        </li>
      </ul>
      <p v-if="!entries.length" class="p-6 text-center">
        Nothing in the grimoire matches that.
      </p>
    </div>
  </BogWitchSheet>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAlchemyLabStore } from '~/stores/alchemyLabStore'
import {
  COLLECTIONS,
  type Element,
  elementOf,
  ELEMENTS,
  pairKey,
} from '~/utils/alchemyLab'

const props = defineProps<{ search?: boolean }>()
const emit = defineEmits<{
  close: []
  use: [id: string]
  look: [id: string]
}>()

const SHOWN = { all: 'All', found: 'Found', missing: 'Missing', kept: 'Kept' }
const store = useAlchemyLabStore()
const field = ref<HTMLInputElement | null>(null)
const query = ref('')
const place = ref('')
const shown = ref<keyof typeof SHOWN>('found')

const entries = computed(() => {
  const words = query.value.trim().toLowerCase()
  return ELEMENTS.filter((entry) => {
    const found = store.found.has(entry.id)
    if (place.value && entry.collection !== place.value) return false
    if (shown.value === 'found' && !found) return false
    if (shown.value === 'missing' && found) return false
    if (shown.value === 'kept' && !store.isFavorite(entry.id)) return false
    // An undiscovered name never slips out through the search.
    const text = found ? `${entry.name} ${entry.note}` : entry.riddle
    return text.toLowerCase().includes(words)
  })
})

const known = (entry: Element) =>
  entry.recipes.filter((pair) => store.recipes.has(pairKey(...pair)))
const ways = (entry: Element) =>
  known(entry).map((pair) =>
    pair.map((id) => elementOf(id)?.name ?? id).join(' + '),
  )
function remaining(entry: Element): string {
  const left = entry.recipes.length - known(entry).length
  if (entry.starter && !entry.recipes.length) return 'It was always here.'
  if (!left) return ''
  return left === 1 ? 'One more way to find' : `${left} more ways to find`
}

onMounted(() => {
  if (!props.search) return
  shown.value = 'all'
  requestAnimationFrame(() => field.value?.focus())
})
</script>

<style scoped>
.lab-entry {
  content-visibility: auto;
  contain-intrinsic-size: auto 8rem;
}
</style>
