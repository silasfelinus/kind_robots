<template>
  <section
    class="kr-quests"
    :class="{ 'kr-quests--tarot': presentation === 'tarot' }"
    data-testid="quest-board"
    :aria-label="title + ' quests'"
  >
    <header class="kr-quests-head">
      <h3>{{ heading ?? 'Quests' }}</h3>
      <div class="kr-quests-total">
        <p data-testid="quest-stars">
          <img
            v-if="presentation === 'tarot' && rewardIcon"
            :src="rewardIcon"
            class="kr-quest-star"
            alt=""
          />
          <strong>{{ progressState?.stars ?? quests.stars(game) }}</strong>
          stars earned
        </p>
        <p v-if="presentation === 'tarot'" aria-live="polite">
          {{ rows.filter((row) => row.complete && !row.claimed).length }}
          ready to claim
        </p>
      </div>
    </header>
    <p v-if="!rows.length" class="kr-quests-empty">
      This game has no quests yet.
    </p>
    <div
      v-if="presentation === 'tarot'"
      class="kr-quest-paths"
      role="group"
      aria-label="Choose a quest path"
    >
      <button
        v-for="group in groups"
        :key="group.cadence"
        type="button"
        :aria-pressed="activeCadence === group.cadence"
        :data-testid="'quest-path-' + group.cadence"
        @click="activeCadence = group.cadence"
      >
        {{ group.label }}
        <span v-if="group.ready" class="kr-quest-ready">
          {{ group.ready }}
        </span>
      </button>
    </div>
    <div
      class="kr-quests-groups"
      :class="{ 'kr-scroll': presentation === 'tarot' }"
      :tabindex="presentation === 'tarot' ? 0 : undefined"
      :aria-label="presentation === 'tarot' ? 'Quest cards' : undefined"
    >
      <div
        v-for="group in groups"
        :key="group.cadence"
        class="kr-quests-group"
        :data-cadence="group.cadence"
        :data-active="activeCadence === group.cadence"
      >
        <h4>
          <span>{{ group.label }}</span>
          <small v-if="group.resets">{{ group.resets }}</small>
          <small v-else-if="presentation === 'tarot'">No time limit</small>
        </h4>
        <ul>
          <li
            v-for="row in group.rows"
            :key="row.quest.id"
            :class="{ 'is-done': row.complete, 'is-claimed': row.claimed }"
            :data-testid="'quest-' + row.quest.id"
          >
            <figure
              v-if="presentation === 'tarot' && artFor(row)"
              class="kr-quest-illustration"
              aria-hidden="true"
            >
              <img
                :key="artFor(row)"
                :src="artFor(row)"
                alt=""
                decoding="async"
                @error="failedArt.add(artFor(row))"
              />
              <span v-if="row.claimed" class="kr-quest-stamp">Claimed</span>
            </figure>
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
              v-if="presentation !== 'tarot' || (row.complete && !row.claimed)"
              type="button"
              class="kr-quest-claim"
              :disabled="!row.complete || row.claimed"
              :data-testid="'quest-claim-' + row.quest.id"
              @click="claim(row.quest.id)"
            >
              <img
                v-if="presentation === 'tarot' && rewardIcon"
                :src="rewardIcon"
                class="kr-quest-star"
                alt=""
              />
              {{
                row.claimed
                  ? 'Claimed'
                  : row.complete
                    ? 'Claim ' + starWord(row.quest.stars)
                    : starWord(row.quest.stars)
              }}
            </button>
            <span v-else class="kr-quest-reward">
              <img
                v-if="rewardIcon"
                :src="rewardIcon"
                class="kr-quest-star"
                alt=""
              />
              {{ row.claimed ? 'Claimed · ' : ''
              }}{{ starWord(row.quest.stars) }}
            </span>
          </li>
        </ul>
      </div>
    </div>
    <p v-if="notice" class="kr-quests-notice" role="status">{{ notice }}</p>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useQuestStore } from '~/stores/questStore'
import { msUntilQuestReset, questBoard } from '~/utils/quests/engine'
import { questBookBySlug } from '~/utils/quests/registry'
import type {
  QuestCadence,
  QuestProgress,
  QuestState,
} from '~/utils/quests/types'

const props = defineProps<{
  game: string
  heading?: string
  progressState?: QuestState
  claimFromState?: (id: string) => number
  presentation?: 'tarot'
  questArt?: Readonly<Record<string, string>>
  rewardIcon?: string
}>()
const emit = defineEmits<{ claimed: [stars: number] }>()
const quests = useQuestStore()
const notice = ref('')
const activeCadence = ref<QuestCadence>('daily')
const failedArt = ref(new Set<string>())
function artFor(row: QuestProgress) {
  const src = props.questArt?.[row.quest.metric] ?? ''
  return failedArt.value.has(src) ? '' : src
}
// Ticks once a minute so the countdowns and the day rollover stay current.
const tick = ref(0)
let timer: ReturnType<typeof setInterval> | undefined

const title = computed(() => questBookBySlug(props.game)?.title ?? 'Game')
const rows = computed<QuestProgress[]>(() => {
  void tick.value
  if (!props.progressState) return quests.board(props.game)
  const book = questBookBySlug(props.game)
  return book ? questBoard(book, props.progressState, new Date()) : []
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
      ready: rows.value.filter(
        (row) => row.cadence === cadence && row.complete && !row.claimed,
      ).length,
    }))
    .filter((group) => group.rows.length),
)
const percent = (row: QuestProgress) =>
  Math.round((row.progress / row.quest.target) * 100)
const starWord = (count: number) => count + (count === 1 ? ' star' : ' stars')

function claim(id: string) {
  const earned = props.progressState
    ? (props.claimFromState?.(id) ?? 0)
    : quests.claim(props.game, id)
  notice.value = earned ? 'Claimed ' + starWord(earned) + '.' : ''
  if (earned) emit('claimed', earned)
}

onMounted(() => {
  if (!props.progressState) quests.load(props.game)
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
.kr-quests-groups {
  display: contents;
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
  background: var(--kr-quest-fill, var(--color-warning, #f2b84b));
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
  background: var(--kr-quest-fill, var(--color-warning, #f2b84b));
  color: var(--kr-quest-ink, var(--color-warning-content, #20123a));
}
.is-claimed .kr-quest-text {
  opacity: 0.6;
}
.kr-quest-claim:focus-visible {
  outline: 3px solid var(--kr-quest-fill, var(--color-warning, #f2b84b));
  outline-offset: 2px;
}
.kr-quests-notice {
  font-weight: 700;
}
.kr-quests--tarot {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
  gap: 0.5rem;
  border: 0;
  padding: 0;
  background: transparent;
}

.kr-quests--tarot .kr-quests-head {
  align-items: center;
  flex-shrink: 0;
  padding: 0.3rem 0.65rem;
  border-bottom: 1px solid var(--color-primary);
}

.kr-quests--tarot .kr-quests-head h3 {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 1.15rem;
  color: var(--color-base-content);
}

.kr-quests-total {
  text-align: right;
}

.kr-quests--tarot .kr-quests-total p {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.25rem;
}

.kr-quests--tarot .kr-quests-total strong {
  font-size: 1.1rem;
}

.kr-quests--tarot .kr-quests-total p + p {
  font-size: 0.75rem;
}

.kr-quest-star {
  width: 1.15rem;
  height: 1.15rem;
  object-fit: contain;
  flex-shrink: 0;
}

.kr-quest-paths {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.35rem;
  width: min(100%, 36rem);
  align-self: center;
  flex-shrink: 0;
}

.kr-quest-paths button {
  display: flex;
  min-height: 2.75rem;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 0.25rem;
  padding: 0.3rem;
  border: 1px solid var(--color-primary);
  border-radius: 0.5rem;
  background: var(--color-base-100);
  color: var(--color-base-content);
  font-weight: 700;
  cursor: pointer;
}

.kr-quest-paths button[aria-pressed='true'] {
  background: var(--color-primary);
  color: var(--color-primary-content);
}

.kr-quest-paths button:focus-visible {
  outline: 2px solid var(--color-base-content);
  outline-offset: 2px;
}

.kr-quest-ready {
  display: inline-grid;
  min-width: 1.25rem;
  min-height: 1.25rem;
  place-items: center;
  padding-inline: 0.2rem;
  border-radius: 999px;
  background: var(--color-base-100);
  color: var(--color-base-content);
  font-size: 0.75rem;
}

.kr-quests--tarot .kr-quests-groups {
  display: block;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0.25rem;
}

.kr-quests--tarot .kr-quests-group[data-active='false'] {
  display: none;
}

.kr-quests--tarot .kr-quests-group h4 {
  padding: 0.2rem 0.25rem 0.5rem;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: 0.9rem;
  color: var(--color-base-content);
}

.kr-quests--tarot .kr-quests-group h4 small {
  font-family: system-ui, sans-serif;
  font-size: 0.75rem;
}

.kr-quests--tarot .kr-quests-group ul {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 17rem));
  justify-content: center;
  align-items: stretch;
  gap: 0.65rem;
}

.kr-quests--tarot .kr-quests-group li {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  min-width: 0;
  gap: 0.55rem;
  padding: 0.55rem;
  border: 1px solid var(--color-primary);
  border-radius: 0.7rem;
  background: var(--color-base-100);
  text-align: center;
}

.kr-quest-illustration {
  position: relative;
  display: grid;
  margin: 0;
  place-items: center;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: 0.45rem;
  background: var(--color-base-300);
  border: 1px solid var(--color-primary);
}

.kr-quest-illustration img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.kr-quest-stamp {
  position: absolute;
  bottom: 0.3rem;
  left: 50%;
  transform: translateX(-50%);
  background: var(--color-base-100);
  color: var(--color-base-content);
  border: 1px solid var(--color-primary);
  border-radius: 0.25rem;
  padding: 0.15rem 0.5rem;
  font-weight: 700;
}

.kr-quests--tarot .kr-quest-text {
  flex: 1;
  gap: 0.3rem;
}

.kr-quests--tarot .kr-quest-text strong {
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(1rem, 1.6vw, 1.25rem);
  line-height: 1.15;
}

.kr-quests--tarot .kr-quest-text span {
  opacity: 1;
  font-size: 0.8rem;
}

.kr-quests--tarot .kr-quest-bar {
  background: var(--color-base-300);
  border: 1px solid var(--color-primary);
  height: 1.55rem;
}

.kr-quests--tarot .kr-quest-bar b {
  color: var(--color-base-content);
  font-size: 0.95rem;
  line-height: 1.45rem;
}

.kr-quests--tarot .kr-quest-bar i {
  background: color-mix(
    in srgb,
    var(--color-primary) 30%,
    var(--color-base-100)
  );
}

.kr-quests--tarot .kr-quest-claim,
.kr-quest-reward {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  min-width: 0;
  min-height: 2.5rem;
  padding: 0.35rem;
  font-size: 0.9rem;
  font-weight: 700;
}

.kr-quests--tarot .is-done:not(.is-claimed) {
  border: 2px solid var(--color-primary);
  box-shadow: 0 0 0.75rem
    color-mix(in srgb, var(--color-primary) 40%, transparent);
}

.kr-quests--tarot .is-done:not(.is-claimed) .kr-quest-claim {
  background: var(--color-primary);
  color: var(--color-primary-content);
}

.kr-quests--tarot .kr-quests-notice {
  flex-shrink: 0;
  padding: 0.4rem 0.6rem;
  background: var(--color-base-100);
  border-radius: 0.5rem;
}

@container (min-width: 22rem) and (max-width: 36rem) {
  .kr-quests--tarot .kr-quests-group ul {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-height: 540px) {
  .kr-quest-illustration {
    max-height: 7rem;
  }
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
