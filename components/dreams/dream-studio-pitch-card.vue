<template>
  <article
    class="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border-2 bg-base-100 shadow-sm transition"
    :class="
      chosen
        ? 'border-primary shadow-primary/30 shadow-lg'
        : 'border-base-300 hover:border-primary/50'
    "
    :data-pitch-id="pitch.id"
  >
    <component
      :is="choosable ? 'button' : 'div'"
      :type="choosable ? 'button' : undefined"
      class="relative flex flex-1 flex-col text-left"
      :disabled="choosable ? busy : undefined"
      :aria-pressed="choosable ? chosen : undefined"
      :aria-label="choosable ? 'Choose ' + pitch.title : undefined"
      @click="choosable && emit('choose')"
    >
      <div class="relative h-20 shrink-0 overflow-hidden bg-neutral">
        <dream-studio-output-card-art :kind="kind" />
        <span
          v-if="chosen"
          class="absolute right-2 top-2 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-content shadow"
          >✓ Chosen</span
        >
      </div>
      <div class="flex flex-1 flex-col gap-1 p-3">
        <h4 class="font-serif text-base font-black leading-tight">
          {{ pitch.title }}
        </h4>
        <p
          class="whitespace-pre-wrap break-words text-sm leading-snug opacity-80"
          :class="expanded ? '' : 'line-clamp-5'"
        >
          {{ pitch.body }}
        </p>
        <div
          v-if="recipePitch"
          class="mt-1 flex flex-wrap gap-1"
          aria-label="Resolved recipe ingredients"
        >
          <span v-if="!ingredients" class="text-xs opacity-60"
            >Loading ingredients…</span
          >
          <span v-else-if="ingredients.unavailable" class="text-xs text-warning"
            >Ingredients unavailable</span
          >
          <span
            v-for="(label, index) in ingredients?.labels ?? []"
            :key="index"
            class="badge badge-outline h-auto max-w-full whitespace-normal py-1"
            >{{ label }}</span
          >
        </div>
      </div>
    </component>
    <div class="flex items-center gap-1 border-t border-base-300 px-2 py-1.5">
      <button
        v-for="reaction in DREAM_PITCH_REACTIONS"
        :key="reaction"
        type="button"
        class="flex items-center gap-0.5 rounded-full px-2 py-0.5 text-sm transition"
        :class="
          summary?.mine === reaction
            ? 'bg-primary/20 ring-1 ring-primary'
            : 'hover:bg-base-200'
        "
        :aria-pressed="summary?.mine === reaction"
        :aria-label="reaction.toLowerCase()"
        :disabled="reacting"
        @click="react(reaction)"
      >
        <span aria-hidden="true">{{
          DREAM_PITCH_REACTION_EMOJI[reaction]
        }}</span>
        <span v-if="summary?.counts[reaction]" class="text-xs font-bold">{{
          summary.counts[reaction]
        }}</span>
      </button>
      <button
        v-if="pitch.body.length > 220"
        type="button"
        class="ml-auto text-xs font-semibold text-primary"
        @click="expanded = !expanded"
      >
        {{ expanded ? 'Less' : 'More' }}
      </button>
    </div>
  </article>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useDailyDreamRequestStore } from '@/stores/dailyDreamRequestStore'
import {
  DREAM_PITCH_REACTIONS,
  DREAM_PITCH_REACTION_EMOJI,
  type DreamPitchReaction,
  type DreamPitchReactionSummary,
} from '@/utils/dailyDreamPitchReactions'
import type { DailyDreamOutputKind } from '@/utils/dailyDreamRequest'
import type { DailyDreamPitchIngredientLabels } from '@/utils/dailyDreamRecipeComposer'

const props = defineProps<{
  pitch: { id: number; title: string; body: string }
  kind: DailyDreamOutputKind
  chosen: boolean
  choosable: boolean
  busy?: boolean
  summary?: DreamPitchReactionSummary | null
  recipePitch?: boolean
  ingredients?: DailyDreamPitchIngredientLabels
}>()
const emit = defineEmits<{
  choose: []
  reacted: [summary: DreamPitchReactionSummary]
}>()
const requests = useDailyDreamRequestStore()
const expanded = ref(false)
const reacting = ref(false)

async function react(reaction: DreamPitchReaction) {
  if (reacting.value) return
  reacting.value = true
  try {
    const next = props.summary?.mine === reaction ? null : reaction
    emit('reacted', await requests.reactToPitch(props.pitch.id, next))
  } catch {
    return
  } finally {
    reacting.value = false
  }
}
</script>
