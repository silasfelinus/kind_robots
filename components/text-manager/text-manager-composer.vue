<!-- /components/text-manager/text-manager-composer.vue -->
<template>
  <form
    class="@container grid gap-2 rounded-2xl border border-base-300 bg-base-100 p-3 shadow-sm"
    data-testid="text-manager-composer"
    @submit.prevent="submit"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <span class="label-text text-xs">Conversation style</span>
      <div class="join" role="group" aria-label="Conversation style">
        <button
          type="button"
          class="btn join-item btn-sm"
          :class="matureChat ? 'btn-ghost' : 'btn-primary'"
          :aria-pressed="!matureChat"
          @click="setMatureChat(false)"
        >
          Standard
        </button>
        <button
          type="button"
          class="btn join-item btn-sm"
          :class="matureChat ? 'btn-primary' : 'btn-ghost'"
          :aria-pressed="matureChat"
          :disabled="!matureChat && !canEnableMature"
          data-testid="text-manager-mature"
          @click="setMatureChat(true)"
        >
          Mature chat
        </button>
      </div>
    </div>
    <label class="grid content-start gap-1">
      <span class="label-text text-xs">System (optional)</span>
      <textarea
        v-model="composer.system"
        rows="2"
        maxlength="4000"
        placeholder="You are a concise, kind assistant."
        class="w-full textarea textarea-bordered rounded-xl text-sm"
        data-testid="text-manager-system"
      />
    </label>
    <label class="grid content-start gap-1">
      <span class="label-text text-xs">Prompt</span>
      <textarea
        v-model="composer.prompt"
        rows="5"
        maxlength="20000"
        required
        placeholder="What should the home GPU write?"
        class="w-full textarea textarea-bordered rounded-xl text-sm"
        data-testid="text-manager-prompt"
      />
    </label>

    <div class="grid gap-2 @md:grid-cols-2 @3xl:grid-cols-4">
      <div class="grid content-start gap-1">
        <span class="label-text text-xs">Output</span>
        <div class="join w-full" role="group" aria-label="Output format">
          <button
            v-for="format in formats"
            :key="format.value"
            type="button"
            class="btn join-item btn-sm flex-1"
            :class="
              composer.format === format.value ? 'btn-primary' : 'btn-ghost'
            "
            :aria-pressed="composer.format === format.value"
            @click="composer.format = format.value"
          >
            {{ format.label }}
          </button>
        </div>
      </div>
      <label class="grid content-start gap-1">
        <span class="label-text text-xs">Priority</span>
        <select
          v-model.number="composer.priority"
          class="w-full select select-bordered select-sm rounded-xl"
        >
          <option
            v-for="option in priorityOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </option>
        </select>
      </label>
      <label class="grid content-start gap-1">
        <span class="label-text text-xs">Start</span>
        <select
          v-model.number="composer.startInMinutes"
          class="w-full select select-bordered select-sm rounded-xl"
          data-testid="text-manager-start"
        >
          <option
            v-for="preset in TEXT_JOB_START_PRESETS"
            :key="preset.minutes"
            :value="preset.minutes"
          >
            {{ preset.label }}
          </option>
        </select>
      </label>
      <label class="grid content-start gap-1">
        <span class="label-text text-xs">{{
          composer.startInMinutes ? 'Due after start' : 'Due'
        }}</span>
        <select
          v-model.number="composer.dueMinutes"
          class="w-full select select-bordered select-sm rounded-xl"
        >
          <option
            v-for="preset in TEXT_JOB_DUE_PRESETS"
            :key="preset.minutes"
            :value="preset.minutes"
          >
            {{ preset.label }}
          </option>
        </select>
      </label>
    </div>

    <div class="grid gap-2 @md:grid-cols-2">
      <label class="grid content-start gap-1">
        <span class="label-text text-xs"
          >Max tokens (≤ {{ TEXT_JOB_CONSOLE_MAX_TOKENS }})</span
        >
        <input
          v-model.number="composer.maxTokens"
          type="number"
          min="1"
          :max="TEXT_JOB_CONSOLE_MAX_TOKENS"
          class="w-full input input-bordered input-sm rounded-xl"
        />
      </label>
      <div class="grid content-start gap-1">
        <span class="label-text flex items-center justify-between text-xs">
          <span
            >Temperature
            <strong>{{
              composer.temperature === null
                ? 'model default'
                : composer.temperature.toFixed(2)
            }}</strong></span
          >
          <button
            v-if="composer.temperature !== null"
            type="button"
            class="link text-[11px]"
            @click="composer.temperature = null"
          >
            Use default
          </button>
        </span>
        <input
          :value="composer.temperature ?? 0.7"
          type="range"
          min="0"
          max="2"
          step="0.05"
          class="range range-primary range-xs mt-2 w-full"
          aria-label="Temperature"
          data-testid="text-manager-temperature"
          @input="
            composer.temperature = Number(
              ($event.target as HTMLInputElement).value,
            )
          "
        />
      </div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
      <p class="text-[11px] text-base-content/55">
        Runs only on the home GPU between art jobs; never sent to a cloud
        provider.
      </p>
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          class="btn btn-ghost btn-sm rounded-xl"
          @click="textJobStore.resetComposer()"
        >
          Clear
        </button>
        <button
          type="submit"
          class="btn btn-primary btn-sm rounded-xl"
          :disabled="!canSubmit"
          data-testid="text-manager-queue"
        >
          <span v-if="textJobStore.submitting" class="kr-spinner-xs" />
          <Icon v-else name="kind-icon:sparkles" class="kr-icon-4" />
          {{ submitLabel }}
        </button>
      </div>
    </div>
  </form>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useTextJobStore } from '@/stores/textJobStore'
import {
  TEXT_JOB_CONSOLE_MAX_TOKENS,
  TEXT_JOB_DUE_PRESETS,
  TEXT_JOB_START_PRESETS,
} from '~/utils/textJobDue'
import { TEXT_MANAGER_PRIORITIES } from '~/utils/textManager'

const textJobStore = useTextJobStore()
const composer = computed(() => textJobStore.composer)
const maturePreset =
  'Use a candid, respectful adult conversational tone. Discuss mature ' +
  'themes, relationships, sexual health, and dark humor without judgment.'
const maturePrefix = maturePreset + '\n\n'
const matureChat = computed(
  () =>
    composer.value.system === maturePreset ||
    composer.value.system.startsWith(maturePrefix),
)
const canEnableMature = computed(
  () => (maturePrefix + composer.value.system).length <= 4000,
)

function setMatureChat(enabled: boolean) {
  if (enabled === matureChat.value) return
  if (enabled) {
    if (!canEnableMature.value) return
    composer.value.system = composer.value.system
      ? maturePrefix + composer.value.system
      : maturePreset
  } else {
    composer.value.system = composer.value.system.slice(maturePrefix.length)
  }
}


const formats = [
  { label: 'Text', value: 'text' as const },
  { label: 'JSON', value: 'json' as const },
]

const priorityOptions = computed(() => {
  const value = composer.value.priority
  if (TEXT_MANAGER_PRIORITIES.some((option) => option.value === value)) {
    return TEXT_MANAGER_PRIORITIES
  }
  return [...TEXT_MANAGER_PRIORITIES, { label: `Custom (${value})`, value }]
})

const canSubmit = computed(() => {
  const draft = composer.value
  return (
    !textJobStore.submitting &&
    !!textJobStore.selectedModel?.served &&
    draft.prompt.trim().length > 0 &&
    Number.isInteger(draft.maxTokens) &&
    draft.maxTokens >= 1 &&
    draft.maxTokens <= TEXT_JOB_CONSOLE_MAX_TOKENS
  )
})

const submitLabel = computed(() => {
  const model = textJobStore.selectedModel
  if (!model?.served) return 'Choose a checkpoint'
  return composer.value.startInMinutes
    ? `Schedule on ${model.label}`
    : `Queue on ${model.label}`
})

async function submit() {
  if (!canSubmit.value) return
  await textJobStore.queueComposer()
}
</script>
