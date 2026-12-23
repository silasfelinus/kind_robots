<template>
  <article class="flex flex-col gap-3" :data-testid="`nam-sheet-${sheet.who}`">
    <div class="flex items-start gap-3 md:flex-col">
      <img
        v-if="portrait"
        :src="portrait.src"
        :alt="`Portrait of ${sheet.name}`"
        class="size-24 shrink-0 rounded-2xl object-cover md:aspect-square md:size-auto md:w-full"
      />
      <div
        v-else
        class="grid size-24 shrink-0 place-items-center rounded-2xl border border-dashed border-base-content/25 bg-base-300 p-2 text-center text-xs md:aspect-square md:size-auto md:w-full"
        role="img"
        :aria-label="`${sheet.name}’s portrait is not here yet`"
      >
        Portrait on its way
      </div>
      <div class="min-w-0">
        <h2 class="text-lg font-bold">{{ sheet.name }}</h2>
        <p class="text-sm opacity-75">{{ sheet.tagline }}</p>
      </div>
    </div>

    <div v-if="choices.length > 1" class="flex gap-2">
      <button
        v-for="(choice, index) in choices"
        :key="choice.job"
        type="button"
        class="overflow-hidden rounded-xl border-2"
        :class="
          choice.job === portrait?.job ? 'border-primary' : 'border-transparent'
        "
        :aria-label="`Use portrait ${index + 1}`"
        :aria-pressed="choice.job === portrait?.job"
        @click="voices.choosePortrait(sheet.who, choice.job)"
      >
        <img :src="choice.src" alt="" class="size-14 object-cover" />
      </button>
    </div>

    <details class="group" :open="open">
      <summary class="cursor-pointer text-sm font-semibold">
        Character sheet
      </summary>
      <div class="mt-2 flex flex-col gap-3 text-sm">
        <p>{{ sheet.about }}</p>
        <dl class="flex flex-col gap-2">
          <div v-for="part in sheet.sheet" :key="part.label">
            <dt class="text-xs font-bold uppercase tracking-wide opacity-70">
              {{ part.label }}
            </dt>
            <dd>{{ part.text }}</dd>
          </div>
        </dl>
        <div class="rounded-xl bg-base-300 p-3">
          <h3 class="font-semibold">Recording him</h3>
          <ul class="mt-1 list-disc space-y-1 pl-4">
            <li v-for="tip in sheet.recording" :key="tip">{{ tip }}</li>
          </ul>
        </div>
      </div>
    </details>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useNamVoiceStore } from '~/stores/namVoiceStore'

defineProps<{ open?: boolean }>()

const voices = useNamVoiceStore()
const sheet = computed(() => voices.sheet)
const portrait = computed(() => voices.portraitOf(voices.who))
const choices = computed(() => voices.portraits[voices.who] ?? [])
</script>
