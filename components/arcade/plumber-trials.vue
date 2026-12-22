<template>
  <section class="trials" aria-labelledby="trials-heading">
    <header class="trials-head">
      <h2 id="trials-heading" class="trials-title">TIME TRIALS</h2>
      <nav class="trials-worlds" aria-label="Worlds">
        <button
          v-for="world in trials.worlds"
          :key="world.id"
          type="button"
          class="trials-chip"
          :class="{ 'trials-chip--on': world.id === trials.world }"
          :aria-pressed="world.id === trials.world"
          :aria-label="world.name"
          :title="world.name"
          @click="trials.chooseWorld(world.id)"
        >
          {{ world.label }}
        </button>
      </nav>
    </header>

    <ul class="trials-courses" :aria-label="worldName + ' courses'">
      <li v-for="course in trials.courses" :key="course.key">
        <button
          type="button"
          class="trials-course"
          :class="{ 'trials-course--on': course.node === trials.course.node }"
          :aria-pressed="course.node === trials.course.node"
          :data-trial-course="course.node"
          @click="trials.choose(course.key)"
        >
          <small>{{ course.node.toUpperCase() }}</small>
          <strong>{{ course.name }}</strong>
          <span>{{ time(trials.record(course)?.trial) }}</span>
        </button>
      </li>
    </ul>

    <div class="trials-detail">
      <div
        class="trials-banner"
        :style="{ backgroundImage: 'url(' + plate + ')' }"
      >
        <h3>{{ trials.course.name }}</h3>
        <button
          type="button"
          class="trials-start"
          data-trial-start
          @click="emit('start', startKey)"
        >
          START ▶
        </button>
      </div>

      <div
        v-if="trials.exits.length > 1"
        class="trials-exits"
        role="group"
        aria-label="Boards for this course"
      >
        <button
          v-for="exit in trials.exits"
          :key="exit.key"
          type="button"
          class="trials-chip"
          :class="{ 'trials-chip--on': exit.key === trials.key }"
          :aria-pressed="exit.key === trials.key"
          @click="trials.choose(exit.key)"
        >
          {{ EXIT_NAMES[exit.exit] }}
        </button>
      </div>

      <dl class="trials-mine">
        <div>
          <dt>YOUR TRIAL</dt>
          <dd data-trial-best>{{ time(mine?.trial) }}</dd>
        </div>
        <div>
          <dt>IN THE CAMPAIGN</dt>
          <dd>{{ time(mine?.run) }}</dd>
        </div>
      </dl>

      <div class="trials-board" aria-live="polite">
        <p v-if="!trials.signedIn" class="trials-note">
          Your times are kept on this device. Sign in to race the board.
        </p>
        <p v-else-if="trials.boardError" class="trials-note">
          {{ trials.boardError }}
          <button
            type="button"
            class="trials-chip"
            @click="trials.fetchBoard()"
          >
            TRY AGAIN
          </button>
        </p>
        <p v-else-if="!trials.board" class="trials-note">Loading the board</p>
        <p v-else-if="!trials.board.rows.length" class="trials-note">
          Nobody has set a time here yet.
        </p>
        <template v-else>
          <ol class="trials-rows">
            <li
              v-for="row in trials.board.rows"
              :key="row.rank"
              :class="{ 'trials-row--mine': row.mine }"
            >
              <span>{{ row.rank }}</span>
              <strong>{{ row.username }}</strong>
              <span>{{ time(row.ticks) }}</span>
            </li>
          </ol>
          <p
            v-if="
              trials.board.mine &&
              trials.board.mine.rank > trials.board.rows.length
            "
            class="trials-note"
          >
            You are no. {{ trials.board.mine.rank }} with
            {{ time(trials.board.mine.ticks) }}.
          </p>
        </template>
      </div>
      <p v-if="trials.unsent" class="trials-note">
        {{ time(trials.unsent.ticks) }} on {{ trials.unsent.course.name }} has
        not reached the board.
        <button type="button" class="trials-chip" @click="trials.sendAgain()">
          SEND IT AGAIN
        </button>
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useSavePlumberTrialStore } from '~/stores/savePlumberTrialStore'
import { formatMakerTime } from '~/utils/arcade/games/savePlumberMakerTrial'

const emit = defineEmits<{ start: [course: string] }>()
const trials = useSavePlumberTrialStore()

const EXIT_NAMES = {
  normal: 'FULL COURSE',
  secret: 'SECRET EXIT',
  cache: 'CACHE',
} as const

const shownWorld = computed(() =>
  trials.worlds.find((world) => world.id === trials.world),
)
const worldName = computed(() => shownWorld.value?.name ?? '')
const plate = computed(() => shownWorld.value?.plate ?? '')
const mine = computed(() => trials.record(trials.course))
/** A shortcut is found on the way, so its trial starts as the full course does. */
const startKey = computed(() =>
  trials.course.exit === 'secret' ? trials.exits[0]!.key : trials.key,
)

function time(ticks: number | undefined) {
  return ticks ? formatMakerTime(ticks) : '—'
}

onMounted(() => trials.fetchBoard())
watch([() => trials.key, () => trials.signedIn], () => trials.fetchBoard())
</script>

<style scoped>
.trials {
  display: grid;
  grid-template: auto minmax(0, 1fr) / minmax(13rem, 2fr) minmax(0, 3fr);
  gap: clamp(0.4rem, 1vw, 0.8rem);
  width: min(100%, 64rem);
  height: 100%;
  min-height: 0;
  margin: 0 auto;
  color: #fff8e9;
}
.trials-head {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem 1rem;
}
.trials-title {
  font-size: clamp(1.3rem, min(4vw, 7vh), 2.6rem);
  font-weight: 1000;
  line-height: 1;
  letter-spacing: -0.03em;
  color: #fff5dd;
}
.trials-worlds,
.trials-exits {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}
.trials-chip {
  min-width: 2.1rem;
  min-height: 2.1rem;
  padding: 0.2rem 0.6rem;
  border: 1px solid #91c8c9;
  border-radius: 0.45rem;
  background: rgba(8, 30, 44, 0.8);
  color: #fdf6df;
  font-size: 0.75rem;
  font-weight: 900;
  letter-spacing: 0.06em;
}
.trials-chip:hover,
.trials-chip:focus-visible {
  background: #28626e;
}
.trials-chip--on,
.trials-chip--on:hover {
  background: #ffd18b;
  border-color: #fff3d5;
  color: #092334;
}
.trials-courses {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.trials-course {
  display: grid;
  grid-template-columns: 3.9rem minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.4rem;
  width: 100%;
  min-height: 2.6rem;
  padding: 0.35rem 0.6rem;
  border: 1px solid #437c89;
  border-radius: 0.6rem;
  background: #132c3d;
  text-align: left;
}
.trials-course:hover,
.trials-course:focus-visible {
  background: #1d4152;
}
.trials-course--on {
  border-color: #ffd18b;
  background: #2a4a5a;
}
.trials-course small {
  font-size: 0.65rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  color: #fbd090;
}
.trials-course strong {
  font-size: 0.85rem;
  line-height: 1.15;
}
.trials-course span,
.trials-mine dd,
.trials-rows {
  font-variant-numeric: tabular-nums;
}
.trials-course span {
  font-size: 0.8rem;
  color: #c7e0df;
}
.trials-detail {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
  min-height: 0;
}
.trials-banner {
  flex: 1 1 5rem;
  min-height: 4.5rem;
  max-height: 14rem;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.6rem;
  padding: 0.6rem;
  border: 1px solid #91c8c9;
  border-radius: 0.75rem;
  background-size: cover;
  background-position: center;
}
.trials-banner h3 {
  padding: 0.25rem 0.6rem;
  border-radius: 0.45rem;
  background: rgba(8, 24, 36, 0.86);
  font-size: clamp(0.95rem, 1.8vw, 1.3rem);
  font-weight: 900;
  line-height: 1.15;
}
.trials-start {
  flex: 0 0 auto;
  min-height: 2.75rem;
  padding: 0.5rem 1.2rem;
  border: 1px solid #fff3d5;
  border-radius: 0.45rem;
  background: #ffd18b;
  color: #092334;
  font-weight: 900;
  letter-spacing: 0.08em;
}
.trials-start:hover,
.trials-start:focus-visible {
  background: #fff0cb;
}
.trials-mine {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.4rem;
}
.trials-mine > div {
  padding: 0.35rem 0.6rem;
  border: 1px solid #437c89;
  border-radius: 0.6rem;
  background: #132c3d;
}
.trials-mine dt {
  font-size: 0.62rem;
  font-weight: 900;
  letter-spacing: 0.1em;
  color: #fbd090;
}
.trials-mine dd {
  font-size: 1.1rem;
  font-weight: 900;
}
.trials-board {
  flex: 2 1 6rem;
  min-height: 4rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0.4rem;
  border: 1px solid #437c89;
  border-radius: 0.6rem;
  background: rgba(9, 28, 41, 0.9);
}
.trials-rows li {
  display: grid;
  grid-template-columns: 1.8rem minmax(0, 1fr) auto;
  gap: 0.4rem;
  padding: 0.25rem 0.4rem;
  border-radius: 0.35rem;
  font-size: 0.85rem;
}
.trials-rows strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.trials-row--mine {
  background: #2a4a3a;
  color: #ffdf9c;
}
.trials-note {
  padding: 0.3rem 0.4rem;
  font-size: 0.8rem;
  color: #c7e0df;
}
@media (max-width: 640px) and (orientation: portrait) {
  .trials {
    grid-template: auto minmax(0, 2fr) minmax(0, 3fr) / minmax(0, 1fr);
  }
  .trials-chip {
    min-width: 2rem;
    padding: 0.2rem 0.45rem;
  }
}
@media (max-height: 520px) and (orientation: landscape) {
  .trials-chip {
    min-height: 1.8rem;
    padding: 0.1rem 0.5rem;
  }
  .trials-banner {
    min-height: 3.2rem;
    padding: 0.35rem;
  }
  .trials-detail {
    gap: 0.3rem;
    overflow-y: auto;
  }
  .trials-mine dd {
    font-size: 0.9rem;
  }
}
</style>
