<template>
  <slot v-if="!request || duel.isWon(request.key)" />
  <div
    v-else-if="duel.isActive(request.key)"
    class="md-duel flex flex-col gap-2 p-2"
    :class="{ 'md-duel-scroll': scroll }"
    data-testid="memory-duel-board"
  >
    <memory-dungeon-combat-board source="duel" />
    <button
      type="button"
      class="md-duel-retreat self-start"
      data-testid="memory-duel-retreat"
      :disabled="duel.turnLocked"
      @click="duel.retreat()"
    >
      Fall back
    </button>
  </div>
  <div
    v-else
    class="md-duel-call relative isolate flex shrink-0 items-center gap-3 overflow-hidden p-3"
    data-testid="memory-duel-challenge"
  >
    <img
      v-if="plate"
      :src="plate"
      alt=""
      aria-hidden="true"
      class="absolute inset-0 -z-10 h-full w-full object-cover opacity-35"
      @error="plateIndex += 1"
    />
    <div class="min-w-0 flex-1">
      <p class="md-duel-eyebrow">{{ STAKES_LABEL[request.stakes] }}</p>
      <p class="md-duel-name">{{ request.foe.name }}</p>
      <p class="md-duel-line" aria-live="polite">
        {{ challengeLine }}
      </p>
    </div>
    <button
      type="button"
      class="md-duel-fight"
      data-testid="memory-duel-begin"
      @click="duel.begin(request)"
    >
      {{ lost ? 'Fight again' : 'Fight' }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import MemoryDungeonCombatBoard from '~/components/memory-dungeon/combat-board.vue'
import { useMemoryDuelStore } from '~/stores/memoryDuelStore'
import type { DuelRequest, DuelStakes } from '~/utils/memoryDungeon/duels'

const props = defineProps<{
  request: DuelRequest | null
  /** The stage scrolls, so the board can take nearly a full screen. */
  scroll?: boolean
}>()
const duel = useMemoryDuelStore()
const plateIndex = ref(0)
const STAKES_LABEL: Record<DuelStakes, string> = {
  threat: 'Memory duel',
  guardian: 'Guardian duel',
  climax: 'The deciding duel',
}
const plate = computed(() => props.request?.foe.art[plateIndex.value] ?? null)
const lost = computed(() =>
  props.request ? (duel.losses[props.request.key] ?? 0) > 0 : false,
)
const challengeLine = computed(() => {
  const request = props.request
  if (!request) return ''
  const result = duel.lastResult
  if (result?.key === request.key && result.outcome === 'defeat')
    return duel.note
  return request.foe.place === request.foe.name
    ? 'Win the memory duel to choose what happens here.'
    : `${request.foe.place}. Win the memory duel to choose what happens here.`
})
watch(
  () => props.request?.key,
  () => {
    plateIndex.value = 0
  },
)
onMounted(() => duel.hydrate())
</script>

<style scoped>
/* The board sizes its cards from its own height (container units), so the
   duel needs a definite height in scrolling stages as well as fixed ones. */
.md-duel {
  /* Fill a fixed stage (the scene art gives way to its minimum) and keep a
     playable floor in a scrolling one. */
  flex: 1 1 0%;
  min-height: clamp(21rem, 68dvh, 42rem);
}

.md-duel-scroll {
  min-height: clamp(24rem, 86dvh, 46rem);
  border-radius: 0.75rem;
  background: radial-gradient(
    circle at 50% 30%,
    rgba(54, 42, 44, 0.96),
    rgba(17, 21, 27, 0.98) 75%
  );
  /* Light-themed stages (Hoshimori) must not tint the board's text. */
  color: #f3ead7;
}

.md-duel-call {
  border-top: 1px solid rgba(224, 102, 79, 0.55);
  background: linear-gradient(
    100deg,
    rgba(42, 18, 18, 0.96),
    rgba(28, 22, 30, 0.9) 60%,
    rgba(20, 24, 30, 0.85)
  );
}

.md-duel-eyebrow {
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: #f0a58f;
}

.md-duel-name {
  margin-top: 0.1rem;
  font-family:
    'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia,
    serif;
  font-size: clamp(1.15rem, 2.6vw, 1.6rem);
  font-weight: 900;
  line-height: 1.1;
  color: #ffe9c4;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.9);
}

.md-duel-line {
  margin-top: 0.25rem;
  font-size: 0.8rem;
  line-height: 1.4;
  color: #e9d7bd;
}

.md-duel-fight {
  min-height: 3rem;
  flex: none;
  padding: 0 1.6rem;
  border: 1px solid #ffd59a;
  border-radius: 999px;
  background: linear-gradient(180deg, #e9785d, #9c3523);
  font-family: Georgia, serif;
  font-size: 1.05rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  color: #fff4e2;
  box-shadow:
    0 0 20px rgba(233, 120, 93, 0.45),
    0 6px 16px rgba(0, 0, 0, 0.55);
}

.md-duel-fight:hover,
.md-duel-fight:focus-visible {
  background: linear-gradient(180deg, #f39176, #b0412c);
}

.md-duel-retreat {
  min-height: 2.25rem;
  font-size: 0.95rem;
  font-weight: 700;
  font-variant-caps: all-small-caps;
  letter-spacing: 0.12em;
  color: #d9c497;
}

.md-duel-retreat:hover:not(:disabled),
.md-duel-retreat:focus-visible {
  color: #fff1d0;
}

.md-duel-retreat:disabled {
  opacity: 0.4;
}
</style>
