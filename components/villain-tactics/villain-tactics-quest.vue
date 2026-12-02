<template>
  <article
    class="vt-quest relative flex min-h-0 flex-col overflow-hidden rounded-2xl"
    :class="[
      armed ? 'vt-quest-armed cursor-pointer' : '',
      result ? (result.met ? 'vt-quest-met' : 'vt-quest-failed') : '',
    ]"
    :data-testid="`villain-tactics-quest-${index}`"
    :role="armed ? 'button' : undefined"
    :tabindex="armed ? 0 : undefined"
    :aria-label="
      armed ? `Assign the selected card to ${quest.title}` : quest.title
    "
    @click="armed && emit('assign', index)"
    @keydown.enter.prevent="armed && emit('assign', index)"
  >
    <div
      class="relative h-20 w-full shrink-0 overflow-hidden @min-[40rem]:h-28"
    >
      <img
        v-if="quest.art"
        :src="quest.art"
        alt=""
        class="size-full object-cover"
        loading="lazy"
      />
      <div
        class="absolute inset-0 bg-gradient-to-t from-base-100 via-base-100/30 to-transparent"
      />
      <span
        class="vt-need absolute right-1 top-1 rounded-full px-2 py-0.5 text-xs font-black"
        :title="`Needs ${quest.requirement} ${needLabel}`"
      >
        {{ needGlyph }} {{ quest.requirement }}
      </span>
    </div>
    <div
      class="kr-scroll flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-1.5"
    >
      <p
        class="font-serif text-xs font-black leading-tight @min-[40rem]:text-sm"
      >
        {{ quest.title }}
      </p>
      <p
        class="hidden text-[0.65rem] leading-snug opacity-75 @min-[40rem]:block"
      >
        {{ quest.text }}
      </p>
      <p class="text-[0.65rem] opacity-80">
        Needs {{ quest.requirement }} {{ needLabel }} · +{{ quest.reward }} /
        −{{ quest.penalty }}
      </p>

      <template v-if="result">
        <p
          class="text-xs font-bold"
          :class="result.met ? 'text-success' : 'text-error'"
        >
          {{ result.met ? 'Met' : 'Failed' }} ·
          {{ result.contribution.player }} vs {{ result.contribution.rival }}
          <template v-if="result.monsters"
            >· monster +{{ result.monsters }}</template
          >
        </p>
        <p
          v-for="(move, side) in result.teamUps"
          :key="side"
          class="badge badge-secondary badge-sm font-bold"
        >
          {{ side === 'player' ? 'Your' : 'Rival' }} team-up: {{ move }}
        </p>
        <p class="text-[0.65rem] leading-snug opacity-80">
          {{ result.notes.join(' ') }}
        </p>
        <p class="text-[0.65rem] font-bold">
          You {{ signed(result.renown.player) }} · Rival
          {{ signed(result.renown.rival) }}
        </p>
        <div class="flex flex-wrap gap-1">
          <span
            v-for="entry in result.played.rival"
            :key="`r-${entry.uid}`"
            class="badge badge-xs badge-error badge-outline"
          >
            {{ cardName(entry.cardId) }}
          </span>
          <span
            v-for="entry in result.played.player"
            :key="`p-${entry.uid}`"
            class="badge badge-xs badge-primary badge-outline"
          >
            {{ cardName(entry.cardId) }}
          </span>
        </div>
      </template>
      <div v-else class="flex flex-wrap gap-1">
        <button
          v-for="entry in assigned"
          :key="entry.uid"
          type="button"
          class="badge badge-sm badge-primary gap-1"
          :aria-label="`Take ${cardName(entry.cardId)} back`"
          @click.stop="emit('unassign', entry.uid)"
        >
          {{ cardName(entry.cardId) }} ✕
        </button>
        <span v-if="!assigned.length" class="text-[0.65rem] opacity-60">
          {{ armed ? 'Tap to send the card here' : 'No cards yet' }}
        </span>
      </div>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { VT_ROLE_GLYPH } from '~/utils/villainTactics/cards'
import type {
  VtCard,
  VtInstance,
  VtQuest,
  VtQuestResult,
} from '~/utils/villainTactics/types'

const props = defineProps<{
  quest: VtQuest
  index: number
  assigned: VtInstance[]
  cards: Record<string, VtCard>
  armed: boolean
  result?: VtQuestResult | null
}>()
const emit = defineEmits<{ assign: [number]; unassign: [number] }>()

const needLabel = computed(
  () => ({ scheme: 'scheme', guard: 'guard', raid: 'raid' })[props.quest.need],
)
const needGlyph = computed(() => VT_ROLE_GLYPH[props.quest.need])

function cardName(id: string) {
  return props.cards[id]?.name ?? id
}

function signed(value: number) {
  return value > 0 ? `+${value}` : `${value}`
}
</script>

<style scoped>
.vt-quest {
  background: var(--color-base-100);
  border: 2px solid color-mix(in oklab, var(--color-warning) 60%, transparent);
  box-shadow:
    inset 0 0 0 4px var(--color-base-100),
    inset 0 0 0 5px color-mix(in oklab, var(--color-warning) 40%, transparent);
}
.vt-quest-armed {
  border-color: var(--color-warning);
  box-shadow:
    inset 0 0 0 4px var(--color-base-100),
    inset 0 0 0 5px var(--color-warning),
    0 0 18px color-mix(in oklab, var(--color-warning) 45%, transparent);
}
.vt-quest-met {
  border-color: var(--color-success);
}
.vt-quest-failed {
  border-color: var(--color-error);
}
.vt-need {
  background: radial-gradient(
    circle at 35% 30%,
    color-mix(in oklab, var(--color-warning) 70%, white),
    var(--color-warning)
  );
  color: var(--color-warning-content);
}
</style>
