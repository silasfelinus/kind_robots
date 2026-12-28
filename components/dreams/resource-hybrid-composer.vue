<template>
  <daily-dream-recipe-editor
    :model-value="ingredients"
    :output-kind="kind"
    :remaining="MAX_HYBRID_INGREDIENTS - ingredients.length"
    :is-public="false"
    :is-mature="mature && user.showMature"
    :disabled="busy"
    label="Hybridize resources"
    fixed-only
    @update:model-value="updateIngredients"
  >
    <template #controls>
      <div class="grid gap-2 sm:grid-cols-2">
        <label class="grid gap-1 text-xs font-bold">
          Create a
          <select
            v-model="override"
            class="select select-sm select-bordered w-full"
            :disabled="busy"
          >
            <option value="">{{ defaultLabel }}</option>
            <option
              v-for="output in DAILY_DREAM_OUTPUT_KINDS"
              :key="output"
              :value="output"
            >
              {{ dailyDreamOutputLabel(output) }}
            </option>
          </select>
        </label>
        <label class="grid gap-1 text-xs font-bold">
          Direction (optional)
          <input
            v-model="notes"
            maxlength="500"
            class="input input-sm input-bordered w-full"
            :disabled="busy"
            placeholder="Keep Zuzu's dry humor"
          />
        </label>
      </div>
      <label
        v-if="user.showMature"
        class="mt-2 flex items-center gap-2 text-xs"
      >
        <input
          :checked="mature"
          type="checkbox"
          class="checkbox checkbox-xs"
          :disabled="busy"
          @change="changeMaturity"
        />
        Mature ingredients
      </label>
    </template>
    <template #actions="{ close }">
      <div class="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
        <p
          v-if="message"
          :role="failed ? 'alert' : 'status'"
          :class="failed ? 'text-error' : 'text-success'"
          class="w-full text-xs"
        >
          {{ message }}
          <NuxtLink
            v-if="receipt"
            :to="{
              path: '/admin/daily-dream-studio',
              query: { hybrid: receipt },
            }"
            class="link ml-1"
            @click="close"
          >
            View queue
          </NuxtLink>
        </p>
        <span v-else class="mr-auto text-xs opacity-70"
          >Local text first. Artwork follows.</span
        >
        <button
          type="button"
          class="btn btn-ghost btn-sm"
          :disabled="busy"
          @click="close"
        >
          Close
        </button>
        <button
          type="button"
          class="btn btn-primary btn-sm"
          :disabled="busy || ingredients.length < 2 || !kind"
          @click="submit"
        >
          {{ busy ? 'Sending…' : 'Create hybrid' }}
        </button>
      </div>
    </template>
  </daily-dream-recipe-editor>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  useDailyDreamRequestStore,
  type DailyDreamDraft,
} from '@/stores/dailyDreamRequestStore'
import { useUserStore } from '@/stores/userStore'
import {
  DAILY_DREAM_OUTPUT_KINDS,
  dailyDreamOutputLabel,
  type DailyDreamOutputKind,
} from '@/utils/dailyDreamRequest'
import type { DailyDreamRecipeSlot } from '@/utils/dailyDreamRecipe'
import {
  defaultHybridOutput,
  distinctHybridIngredients,
  MAX_HYBRID_INGREDIENTS,
  resourceHybridDraft,
} from '@/utils/resourceHybrid'

const user = useUserStore()
const requests = useDailyDreamRequestStore()
const ingredients = ref<DailyDreamRecipeSlot[]>([])
const override = ref<DailyDreamOutputKind | ''>('')
const suggested = computed(() => defaultHybridOutput(ingredients.value))
const kind = computed(() => override.value || suggested.value)
const defaultLabel = computed(() =>
  suggested.value
    ? dailyDreamOutputLabel(suggested.value) + ' (first resource)'
    : 'Choose output type',
)
const notes = ref('')
const mature = ref(false)
const message = ref('')
const failed = ref(false)
const busy = ref(false)
const receipt = ref<number>()
const saved = ref<DailyDreamDraft>()
let requestKey = ''
let lastSavedDraft = ''
let epoch = 0

function updateIngredients(value: DailyDreamRecipeSlot[]) {
  ingredients.value = distinctHybridIngredients(value).slice(
    0,
    MAX_HYBRID_INGREDIENTS,
  )
  if (value.length !== ingredients.value.length) {
    failed.value = true
    message.value = 'That ingredient is already in the mix.'
  } else {
    message.value = ''
    receipt.value = undefined
  }
}

function changeMaturity(event: Event) {
  mature.value = (event.target as HTMLInputElement).checked
  ingredients.value = []
  receipt.value = undefined
  message.value = ''
}

watch(
  () => [user.userId, user.showMature],
  () => {
    epoch++
    busy.value = false
    ingredients.value = []
    override.value = ''
    notes.value = ''
    mature.value = false
    receipt.value = undefined
    saved.value = undefined
    lastSavedDraft = ''
    requestKey = ''
    message.value = ''
  },
  { flush: 'sync' },
)

async function submit() {
  const owner = user.userId
  if (busy.value || !owner || !(user.isFamily || user.isAdmin)) return
  const current = epoch
  busy.value = true
  failed.value = false
  message.value = ''
  try {
    const draft = resourceHybridDraft(
      ingredients.value,
      kind.value,
      notes.value,
      mature.value && user.showMature,
    )
    requestKey ||= crypto.randomUUID()
    const signature = JSON.stringify(draft)
    const row =
      saved.value && signature === lastSavedDraft
        ? saved.value
        : await requests.save(requestKey, draft, saved.value)
    if (current !== epoch || row.userId !== owner) return
    saved.value = row
    lastSavedDraft = signature
    const queued = await requests.submit(row)
    if (current !== epoch || queued.userId !== owner) return
    if (!queued.submittedAt || queued.status === 'DRAFT') {
      throw new Error('The request is saved but not queued. Try again.')
    }
    receipt.value = queued.id
    message.value = 'Hybrid #' + queued.id + ' queued.'
    saved.value = undefined
    lastSavedDraft = ''
    requestKey = ''
    ingredients.value = []
    override.value = ''
    notes.value = ''
  } catch (error) {
    if (current !== epoch) return
    failed.value = true
    message.value =
      error instanceof Error ? error.message : 'Could not queue the hybrid.'
  } finally {
    if (current === epoch) busy.value = false
  }
}
</script>
