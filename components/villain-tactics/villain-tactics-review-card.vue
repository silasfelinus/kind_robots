<template>
  <details
    class="rounded-2xl border border-base-300 bg-base-100 p-2"
    :data-testid="`vt-review-card-${card.id}`"
  >
    <summary class="flex cursor-pointer flex-wrap items-center gap-2">
      <input
        type="checkbox"
        class="checkbox checkbox-xs"
        :checked="review.reviewed.has(card.id)"
        :aria-label="`Mark ${card.name} reviewed`"
        @click.stop
        @change="
          review.toggleReviewed(
            card.id,
            ($event.target as HTMLInputElement).checked,
          )
        "
      />
      <span class="font-serif text-sm font-black">{{ card.name }}</span>
      <span class="badge badge-xs">{{ roleLabel }}</span>
      <span v-if="tag" class="badge badge-xs badge-ghost">{{ tag }}</span>
      <span v-if="card.teamUp" class="badge badge-xs badge-secondary">
        Team-up · {{ card.teamUp.move }}
      </span>
    </summary>
    <div class="mt-2 grid gap-2 @min-[36rem]:grid-cols-[11rem_1fr]">
      <div class="h-56 w-44">
        <villain-tactics-card :card="card" :level="1" />
      </div>
      <ol class="flex flex-col gap-1.5 text-xs" aria-label="Levels">
        <li
          v-for="level in levels"
          :key="level"
          class="vt-level-row rounded-xl border-2 bg-base-200 p-2"
          :class="`vt-level-${level}`"
        >
          <p class="font-bold">
            Level {{ level }}
            <span v-if="card.role !== 'trick'" class="font-normal opacity-80">
              · power {{ vtStageOf(card, level).power }}
            </span>
          </p>
          <p class="opacity-90">{{ vtStageText(card, level) }}</p>
        </li>
        <li v-if="card.teamUp" class="text-secondary">
          {{ vtTeamUpText(card) }}
        </li>
      </ol>
    </div>
    <p v-if="card.flavor" class="mt-1 text-xs italic opacity-70">
      {{ card.flavor }}
    </p>
    <div class="mt-2 grid gap-2 @min-[36rem]:grid-cols-[8rem_1fr]">
      <label class="flex flex-col gap-1 text-xs font-bold">
        Note scope
        <select v-model="scope" class="select select-bordered select-xs">
          <option value="all">All three levels</option>
          <option :value="1">Level 1</option>
          <option :value="2">Level 2</option>
          <option :value="3">Level 3</option>
        </select>
      </label>
      <villain-tactics-review-note
        :id="card.id"
        subject="card"
        :level="scope"
        :label="`Note on ${card.name}`"
      />
    </div>
  </details>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useVillainTacticsReviewStore } from '~/stores/villainTacticsReviewStore'
import {
  vtStageOf,
  vtStageText,
  vtTeamUpText,
  VT_ROLE_LABEL,
} from '~/utils/villainTactics/cards'
import type { VtReviewLevel } from '~/utils/villainTactics/review'
import type { VtCard, VtLevel } from '~/utils/villainTactics/types'

const props = defineProps<{ card: VtCard; tag?: string }>()
const review = useVillainTacticsReviewStore()
const levels: VtLevel[] = [1, 2, 3]
const scope = ref<VtReviewLevel>('all')
const roleLabel = computed(() => VT_ROLE_LABEL[props.card.role])
</script>

<style scoped>
.vt-level-1 {
  border-color: var(--color-base-300);
}
.vt-level-2 {
  border-color: var(--color-info);
}
.vt-level-3 {
  border-color: var(--color-warning);
}
</style>
