<template>
  <button
    type="button"
    class="btn btn-sm btn-outline border-primary/50 text-primary"
    :disabled="disabled"
    :aria-label="'Edit ' + label"
    @click="open = true"
  >
    <Icon name="kind-icon:dice" class="size-4" />
    {{ label }} <span v-if="modelValue.length">({{ modelValue.length }})</span>
  </button>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      :aria-label="label"
      @click.self="open = false"
      @keydown.esc.stop="open = false"
    >
      <section
        class="flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 text-base-content shadow-2xl"
      >
        <header
          class="flex shrink-0 items-center justify-between gap-2 border-b border-base-300 p-3"
        >
          <h3 class="font-serif text-xl font-black">{{ label }}</h3>
          <span v-if="!fixedOnly" class="text-xs opacity-60"
            >Random ingredients roll for each pitch</span
          >
        </header>
        <div class="kr-scroll min-h-0 flex-1 space-y-2 p-3">
          <slot name="controls" />
          <p
            v-if="!modelValue.length"
            class="py-5 text-center text-sm opacity-70"
          >
            {{
              fixedOnly
                ? 'Add at least two saved resources or Facets.'
                : 'Combine phrases, Facets and resources in any order.'
            }}
          </p>
          <div
            v-for="(slot, index) in modelValue"
            :key="slot.key"
            class="flex items-center gap-2 rounded-xl border border-base-300 bg-base-200/50 p-2"
          >
            <span
              class="grid size-8 shrink-0 place-items-center rounded-lg bg-base-300"
            >
              <Icon
                :name="
                  slot.type === 'phrase'
                    ? 'kind-icon:edit'
                    : slot.mode === 'random'
                      ? 'kind-icon:dice'
                      : 'kind-icon:lock'
                "
                class="size-4"
              />
            </span>
            <div class="min-w-0 flex-1">
              <template v-if="slot.type === 'phrase'">
                <label
                  class="text-xs font-bold opacity-70"
                  :for="'phrase-' + slot.key"
                  >Phrase</label
                >
                <input
                  :id="'phrase-' + slot.key"
                  :value="slot.text"
                  maxlength="500"
                  class="input input-sm input-bordered w-full"
                  placeholder="Vampire hunter"
                  :disabled="disabled"
                  @input="
                    replace(index, {
                      ...slot,
                      text: ($event.target as HTMLInputElement).value,
                    })
                  "
                />
              </template>
              <template
                v-else-if="slot.type === 'facet' && slot.mode === 'random'"
              >
                <label
                  class="text-xs font-bold opacity-70"
                  :for="'taxonomy-' + slot.key"
                  >Random Facet</label
                >
                <select
                  :id="'taxonomy-' + slot.key"
                  :value="slot.taxonomy"
                  class="select select-sm select-bordered w-full"
                  :disabled="disabled"
                  @change="
                    replace(index, {
                      ...slot,
                      taxonomy: ($event.target as HTMLSelectElement).value,
                    })
                  "
                >
                  <option
                    v-for="taxonomy in taxonomies"
                    :key="taxonomy"
                    :value="taxonomy"
                  >
                    {{ taxonomyLabel(taxonomy) }}
                  </option>
                </select>
              </template>
              <template
                v-else-if="slot.type === 'resource' && slot.mode === 'random'"
              >
                <label
                  class="text-xs font-bold opacity-70"
                  :for="'kind-' + slot.key"
                  >Random resource</label
                >
                <select
                  :id="'kind-' + slot.key"
                  :value="slot.kind"
                  class="select select-sm select-bordered w-full"
                  :disabled="disabled"
                  @change="replaceRandomResource(index, slot.key, $event)"
                >
                  <option v-for="kind in kinds" :key="kind" :value="kind">
                    {{ dailyDreamReferenceLabel(kind) }}
                  </option>
                </select>
              </template>
              <template v-else-if="slot.type === 'facet'">
                <p class="text-xs font-bold opacity-70">Fixed Facet</p>
                <p class="truncate text-sm font-semibold">
                  {{ facetLabel(slot.id) }}
                </p>
              </template>
              <daily-dream-reference-picker
                v-else
                :model-value="[{ mode: 'fixed', kind: slot.kind, id: slot.id }]"
                label="Fixed resource"
                :is-public="isPublic"
                :is-mature="isMature"
                :disabled="disabled"
                :remaining="0"
                fixed-only
                @update:model-value="removeIfEmpty(index, $event)"
              />
            </div>
            <div class="flex shrink-0 flex-col">
              <button
                type="button"
                class="btn btn-ghost btn-xs"
                :disabled="disabled || index === 0"
                :aria-label="'Move ingredient ' + (index + 1) + ' up'"
                @click="move(index, -1)"
              >
                ↑
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-xs"
                :disabled="disabled || index === modelValue.length - 1"
                :aria-label="'Move ingredient ' + (index + 1) + ' down'"
                @click="move(index, 1)"
              >
                ↓
              </button>
            </div>
            <button
              type="button"
              class="btn btn-ghost btn-xs text-error"
              :disabled="disabled"
              :aria-label="'Remove ingredient ' + (index + 1)"
              @click="remove(index)"
            >
              ×
            </button>
          </div>
          <div v-if="canAdd" class="flex flex-wrap gap-1 pt-2">
            <button
              type="button"
              class="btn btn-outline btn-xs"
              v-if="!fixedOnly"
              @click="addPhrase"
            >
              + Phrase
            </button>
            <button
              type="button"
              class="btn btn-outline btn-xs"
              v-if="!fixedOnly"
              @click="addRandomFacet"
            >
              + Random Facet
            </button>
            <button
              type="button"
              class="btn btn-outline btn-xs"
              v-if="!fixedOnly"
              @click="addRandomResource"
            >
              + Random resource
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              @click="fixedPicker = fixedPicker === 'facet' ? null : 'facet'"
            >
              {{ fixedOnly ? '+ Facet' : '+ Fixed Facet' }}
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-xs"
              @click="
                fixedPicker = fixedPicker === 'resource' ? null : 'resource'
              "
            >
              {{ fixedOnly ? '+ Resource' : '+ Fixed resource' }}
            </button>
          </div>
          <art-facet-selector
            v-if="canAdd && fixedPicker === 'facet'"
            :model-value="[]"
            label="Choose a fixed Facet"
            :public-only="isPublic"
            :allow-mature="isMature"
            :owner-only-private="true"
            :allow-artwork-request="false"
            inspect-on-click
            compact
            placement="up"
            @update:model-value="addFixedFacets"
          />
          <daily-dream-reference-picker
            v-if="canAdd && fixedPicker === 'resource'"
            :model-value="[]"
            label="Choose a fixed resource"
            :output-kind="outputKind"
            :is-public="isPublic"
            :is-mature="isMature"
            :disabled="disabled"
            :remaining="remaining"
            fixed-only
            @update:model-value="addFixedResources"
          />
        </div>
        <footer
          class="flex shrink-0 items-center justify-between gap-2 border-t border-base-300 p-3"
        >
          <slot name="actions" :close="() => (open = false)">
            <p v-if="emptyPhrase" class="text-xs text-error" role="alert">
              Enter text for each phrase before saving.
            </p>
            <span v-else class="text-xs opacity-65"
              >{{ modelValue.length }} ingredients</span
            >
            <button
              type="button"
              class="btn btn-primary btn-sm"
              @click="open = false"
            >
              Done
            </button>
          </slot>
        </footer>
      </section>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useFacetCatalogStore } from '@/stores/facetCatalogStore'
import { useUserStore } from '@/stores/userStore'
import {
  DAILY_DREAM_RECIPE_TAXONOMIES,
  DAILY_DREAM_REFERENCE_KINDS,
  dailyDreamDefaultReferenceKind,
  dailyDreamReferenceLabel,
  type DailyDreamOutputKind,
  type DailyDreamReference,
} from '@/utils/dailyDreamRequest'
import type { DailyDreamRecipeSlot } from '@/utils/dailyDreamRecipe'

const props = defineProps<{
  modelValue: DailyDreamRecipeSlot[]
  label: string
  fixedOnly?: boolean
  outputKind?: DailyDreamOutputKind
  isPublic: boolean
  isMature: boolean
  disabled: boolean
  remaining: number
}>()
const emit = defineEmits<{
  'update:modelValue': [value: DailyDreamRecipeSlot[]]
}>()
const catalog = useFacetCatalogStore()
const user = useUserStore()
const open = ref(false)
const fixedPicker = ref<'facet' | 'resource' | null>(null)
const taxonomies = [...DAILY_DREAM_RECIPE_TAXONOMIES].sort()
const kinds = DAILY_DREAM_REFERENCE_KINDS
const canAdd = computed(() => !props.disabled && props.remaining > 0)
const emptyPhrase = computed(() =>
  props.modelValue.some((slot) => slot.type === 'phrase' && !slot.text.trim()),
)
const taxonomyLabel = (value: string) =>
  value
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/^./, (char) => char.toUpperCase())
function facetLabel(id: number) {
  const facet = catalog.entries.find((entry) => entry.id === id)
  if (
    !facet ||
    !facet.isActive ||
    (!facet.isPublic && (props.isPublic || facet.userId !== user.userId)) ||
    (facet.isMature && (!props.isMature || !user.showMature))
  )
    return 'Facet #' + id
  return facet.title
}
function append(slot: DailyDreamRecipeSlot) {
  if (!canAdd.value) return
  emit('update:modelValue', [...props.modelValue, slot])
}
function addPhrase() {
  append({ key: crypto.randomUUID(), type: 'phrase', text: '' })
}
function addRandomFacet() {
  append({
    key: crypto.randomUUID(),
    type: 'facet',
    mode: 'random',
    taxonomy: taxonomies[0]!,
  })
}
function addRandomResource() {
  append({
    key: crypto.randomUUID(),
    type: 'resource',
    mode: 'random',
    kind: dailyDreamDefaultReferenceKind(props.outputKind),
  })
}
function addFixedFacets(ids: number[]) {
  if (!canAdd.value || !ids.length) return
  const additions: DailyDreamRecipeSlot[] = ids
    .slice(0, props.remaining)
    .map((id) => ({
      key: crypto.randomUUID(),
      type: 'facet',
      mode: 'fixed',
      id,
    }))
  emit('update:modelValue', [...props.modelValue, ...additions])
  fixedPicker.value = null
}
function addFixedResources(references: DailyDreamReference[]) {
  if (!canAdd.value) return
  const additions: DailyDreamRecipeSlot[] = references
    .flatMap((reference) =>
      reference.mode === 'fixed'
        ? [
            {
              key: crypto.randomUUID(),
              type: 'resource' as const,
              mode: 'fixed' as const,
              kind: reference.kind,
              id: reference.id,
            },
          ]
        : [],
    )
    .slice(0, props.remaining)
  if (!additions.length) return
  emit('update:modelValue', [...props.modelValue, ...additions])
  fixedPicker.value = null
}
function replace(index: number, slot: DailyDreamRecipeSlot) {
  if (props.disabled) return
  emit(
    'update:modelValue',
    props.modelValue.map((current, i) => (i === index ? slot : current)),
  )
}
function replaceRandomResource(index: number, key: string, event: Event) {
  const kind = kinds.find(
    (value) => value === (event.target as HTMLSelectElement).value,
  )
  if (kind) replace(index, { key, type: 'resource', mode: 'random', kind })
}
function remove(index: number) {
  if (!props.disabled)
    emit(
      'update:modelValue',
      props.modelValue.filter((_, i) => i !== index),
    )
}
function removeIfEmpty(index: number, references: DailyDreamReference[]) {
  if (!references.length) remove(index)
}
function move(index: number, direction: number) {
  const target = index + direction
  if (props.disabled || target < 0 || target >= props.modelValue.length) return
  const next = [...props.modelValue]
  ;[next[index], next[target]] = [next[target]!, next[index]!]
  emit('update:modelValue', next)
}
</script>
