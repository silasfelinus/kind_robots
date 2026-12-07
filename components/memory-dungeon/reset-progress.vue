<template>
  <fieldset
    class="mt-4 border-t border-[#9f875e]/50 pt-3"
    data-testid="memory-reset-progress"
  >
    <legend class="px-2 text-sm font-bold">Local progress</legend>
    <p class="text-xs leading-relaxed">
      Reset this browser's entire Memory Dungeon campaign, manual checkpoints,
      earned cards, photographs, endings, medals and Classic high score. Reading
      and sound preferences, other games, and account achievements are not
      removed. Quest stars and your account backup are retained; signing in may
      restore saved progress from the account.
    </p>
    <button
      v-if="!armed"
      type="button"
      class="btn btn-sm btn-outline btn-error mt-2"
      data-testid="memory-reset-arm"
      @click="arm"
    >
      Reset local progress
    </button>
    <div v-else class="mt-2 rounded-lg border border-error/60 p-3">
      <p class="text-xs font-bold" role="alert">
        This cannot be undone. Close other Memory Dungeon tabs before
        continuing.
      </p>
      <label class="mt-2 block text-xs font-bold">
        Type RESET to confirm
        <input
          ref="field"
          v-model="confirmation"
          type="text"
          autocomplete="off"
          spellcheck="false"
          class="input input-sm mt-1 w-full"
          data-testid="memory-reset-confirmation"
        />
      </label>
      <div class="mt-2 flex flex-wrap gap-2">
        <button type="button" class="btn btn-sm btn-outline" @click="cancel">
          Cancel
        </button>
        <button
          type="button"
          class="btn btn-sm btn-error"
          :disabled="confirmation !== MEMORY_RESET_PHRASE || resetting"
          data-testid="memory-reset-confirm"
          @click="confirmReset"
        >
          Erase local progress
        </button>
      </div>
      <p v-if="error" role="alert" class="mt-2 text-xs text-error">
        {{ error }}
      </p>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'
import {
  MEMORY_RESET_PHRASE,
  resetMemoryProgress,
} from '~/utils/memoryDungeon/resetProgress'

const armed = ref(false)
const confirmation = ref('')
const resetting = ref(false)
const field = ref<HTMLInputElement | null>(null)
const error = ref('')
async function arm() {
  armed.value = true
  confirmation.value = ''
  error.value = ''
  await nextTick()
  field.value?.focus()
}
function cancel() {
  armed.value = false
  confirmation.value = ''
  error.value = ''
}
function confirmReset() {
  if (
    !armed.value ||
    resetting.value ||
    confirmation.value !== MEMORY_RESET_PHRASE
  )
    return
  resetting.value = true
  let result: ReturnType<typeof resetMemoryProgress>
  try {
    result = resetMemoryProgress(window.localStorage, confirmation.value)
  } catch {
    result = 'unavailable'
  }
  if (result === 'reset') {
    window.location.reload()
    return
  }
  resetting.value = false
  error.value =
    result === 'rollback-failed'
      ? 'Browser storage failed and some local records could not be restored. Do not retry until storage is available.'
      : 'Reset could not be completed. Your previous local progress was retained.'
}
</script>
