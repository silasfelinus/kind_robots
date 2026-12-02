<!-- Shared quest board: daily, weekly and evergreen quests for one game.
     A game mounts it with its slug; the book comes from utils/quests/registry.
     Colours inherit from the game around it; override the --kr-quest-* vars. -->
<template>
  <section
    class="kr-quests"
    data-testid="quest-board"
    :aria-label="title + ' quests'"
  >
    <header class="kr-quests-head">
      <h3>Quests</h3>
      <p data-testid="quest-stars">
        <strong>{{ quests.stars(game) }}</strong> stars earned
      </p>
    </header>
    <p v-if="!rows.length" class="kr-quests-empty">
      This game has no quests yet.
    </p>
    <div
      v-for="group in groups"
      :key="group.cadence"
      class="kr-quests-group"
      :data-cadence="group.cadence"
    >
      <h4>
        {{ group.label }}
        <small v-if="group.resets">{{ group.resets }}</small>
      </h4>
      <ul>
        <li
          v-for="row in group.rows"
          :key="row.quest.id"
          :class="{ 'is-done': row.complete, 'is-claimed': row.claimed }"
          :data-testid="'quest-' + row.quest.id"
        >
          <div class="kr-quest-text">
            <strong>{{ row.quest.title }}</strong>
            <span>{{ row.quest.description }}</span>
          </div>
          <div
            class="kr-quest-bar"
            role="progressbar"
            :aria-valuemin="0"
            :aria-valuemax="row.quest.target"
            :aria-valuenow="row.progress"
            :aria-label="row.quest.title + ' progress'"
          >
            <i :style="{ width: percent(row) + '%' }" />
            <b>{{ row.progress }} / {{ row.quest.target }}</b>
          </div>
          <button
            type="button"
            class="kr-quest-claim"
            :disabled="!row.complete || row.claimed"
            :data-testid="'quest-claim-' + row.quest.id"
            @click="claim(row.quest.id)"
          >
            {{
              row.claimed
                ? 'Claimed'
                : row.complete
                  ? 'Claim ' + starWord(row.quest.stars)
                  : starWord(row.quest.stars)
            }}
          </button>
        </li>
      </ul>
    </div>
    <p v-if="notice" class="kr-quests-notice" role="status">{{ notice }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useQuestStore } from '~/stores/questStore'
import { msUntilQuestReset } from '~/utils/quests/engine'
import { questBookBySlug } from '~/utils/quests/registry'
import type { QuestCadence, QuestProgress } from '~/utils/quests/types'

const props = defineProps<{ game: string }>()
const quests = useQuestStore()
const notice = ref('')
// Ticks once a minute so the countdowns and the day rollover stay current.
const tick = ref(0)
let timer: ReturnType<typeof setInterval> | undefined

const title = computed(() => questBookBySlug(props.game)?.title ?? 'Game')
const rows = computed<QuestProgress[]>(() => {
  void tick.value
  return quests.board(props.game)
})

function countdown(cadence: QuestCadence): string {
  void tick.value
  const left = msUntilQuestReset(cadence, new Date())
  if (!Number.isFinite(left)) return ''
  const minutes = Math.max(1, Math.round(left / 60_000))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  if (days > 0) return 'new in ' + days + 'd ' + hours + 'h'
  if (hours > 0) return 'new in ' + hours + 'h ' + (minutes % 60) + 'm'
  return 'new in ' + minutes + 'm'
}
const LABELS: Record<QuestCadence, string> = {
  daily: 'Today',
  weekly: 'This week',
  evergreen: 'Any time',
}
const groups = computed(() =>
  (['daily', 'weekly', 'evergreen'] as QuestCadence[])
    .map((cadence) => ({
      cadence,
      label: LABELS[cadence],
      resets: countdown(cadence),
      rows: rows.value.filter((row) => row.cadence === cadence),
    }))
    .filter((group) => group.rows.length),
)
const percent = (row: QuestProgress) =>
  Math.round((row.progress / row.quest.target) * 100)
const starWord = (count: number) => count + (count === 1 ? ' star' : ' stars')

function claim(id: string) {
  const earned = quests.claim(props.game, id)
  notice.value = earned ? 'Claimed ' + starWord(earned) + '.' : ''
}

onMounted(() => {
  quests.load(props.game)
  timer = setInterval(() => tick.value++, 60_000)
})
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.kr-quests {
  display: grid;
  gap: 0.6rem;
  padding: 0.75rem;
  border: 1px solid
    var(--kr-quest-line, color-mix(in srgb, currentColor 30%, transparent));
  border-radius: 10px;
  background: var(
    --kr-quest-bg,
    color-mix(in srgb, currentColor 6%, transparent)
  );
  color: inherit;
  font-size: 0.85rem;
  text-align: left;
}
.kr-quests-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
}
.kr-quests-head h3,
.kr-quests-group h4,
.kr-quests-head p,
.kr-quests-empty,
.kr-quests-notice {
  margin: 0;
}
.kr-quests-head h3 {
  font-size: 1.05rem;
}
.kr-quests-group h4 {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.3rem;
  font-size: 0.78rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.kr-quests-group h4 small {
  font-weight: 400;
  letter-spacing: 0;
  text-transform: none;
  opacity: 0.8;
}
.kr-quests-group ul {
  display: grid;
  gap: 0.35rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.kr-quests-group li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(5.5rem, 8rem) auto;
  align-items: center;
  gap: 0.6rem;
  padding: 0.4rem 0.5rem;
  border-radius: 8px;
  background: color-mix(in srgb, currentColor 7%, transparent);
}
.kr-quest-text {
  display: grid;
  min-width: 0;
}
.kr-quest-text span {
  opacity: 0.85;
}
.kr-quest-bar {
  position: relative;
  height: 1.2rem;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 16%, transparent);
}
.kr-quest-bar i {
  position: absolute;
  inset: 0 auto 0 0;
  background: var(--kr-quest-fill, #f2b84b);
  transition: width 0.3s ease;
}
.kr-quest-bar b {
  position: relative;
  display: block;
  font-size: 0.72rem;
  line-height: 1.2rem;
  text-align: center;
}
.kr-quest-claim {
  min-width: 6.2rem;
  padding: 0.3rem 0.6rem;
  border: 1px solid currentColor;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}
.kr-quest-claim:disabled {
  cursor: default;
  opacity: 0.55;
}
.is-done:not(.is-claimed) .kr-quest-claim {
  border-color: transparent;
  background: var(--kr-quest-fill, #f2b84b);
  color: var(--kr-quest-ink, #20123a);
}
.is-claimed .kr-quest-text {
  opacity: 0.6;
}
.kr-quest-claim:focus-visible {
  outline: 3px solid var(--kr-quest-fill, #f2b84b);
  outline-offset: 2px;
}
.kr-quests-notice {
  font-weight: 700;
}
@media (max-width: 520px) {
  .kr-quests-group li {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .kr-quest-bar {
    grid-column: 1 / -1;
    grid-row: 2;
  }
}
@media (prefers-reduced-motion: reduce) {
  .kr-quest-bar i {
    transition: none;
  }
}
</style>
