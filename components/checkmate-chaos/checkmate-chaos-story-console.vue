<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-2 p-2"
    data-testid="chaos-story-console"
  >
    <div
      v-if="play.stage !== 'play'"
      class="kr-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-2"
      :class="play.stage === 'puzzles' ? 'justify-start' : 'justify-center'"
    >
      <p class="text-center text-xl font-bold">{{ selectionTitle }}</p>
      <p v-if="play.stage === 'pacts'" class="text-center text-sm">
        {{ play.world?.introduction }}
      </p>
      <div
        v-if="play.stage === 'pacts' && cast.length"
        class="flex shrink-0 flex-wrap justify-center gap-3"
        aria-label="Campaign characters"
      >
        <figure
          v-for="person in cast"
          :key="person.path"
          class="flex items-center gap-2 text-xs"
        >
          <img
            v-if="portraitSource(person.path)"
            :src="portraitSource(person.path)"
            alt=""
            class="size-12 rounded-lg object-cover"
            @error="failedPortraits.add(portraitSource(person.path))"
          />
          <figcaption>{{ person.name }}</figcaption>
        </figure>
      </div>
      <template v-if="play.stage === 'puzzles'">
        <KrChoiceHand
          v-for="(group, index) in puzzleHands"
          :key="index"
          class="shrink-0"
          :choices="group"
          :animate="false"
          testid-prefix="chaos-puzzles"
          @play="choosePuzzle"
        />
      </template>
      <KrChoiceHand
        v-else
        :choices="storyChoices"
        :animate="false"
        testid-prefix="chaos-story-choice"
        @play="chooseStory"
      />
      <button
        v-if="play.stage === 'pacts'"
        type="button"
        class="btn btn-sm mx-auto"
        @click="play.open('story')"
      >
        Other worlds
      </button>
    </div>
    <div
      v-else-if="play.mode === 'story' && play.story?.ending && play.ending"
      class="flex min-h-0 flex-1 flex-col gap-3"
    >
      <div
        class="relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-base-300"
      >
        <img
          :src="art.source(play.ending.art)"
          alt=""
          class="h-full w-full object-cover"
        />
      </div>
      <p class="text-center text-xl font-bold capitalize">
        {{ play.story.ending }}
      </p>
      <p class="text-center">{{ play.ending.text }}</p>
      <button type="button" class="btn btn-primary" @click="play.open('story')">
        Choose another adventure
      </button>
    </div>
    <div
      v-else-if="play.current && play.position"
      class="story-layout min-h-0 flex-1"
    >
      <div class="story-board-wrap">
        <div
          class="story-board"
          :style="settings.style"
          aria-label="Chess challenge board"
        >
          <button
            v-for="square in play.squares"
            :key="square"
            type="button"
            class="story-square"
            :class="{
              'story-dark': ((square >> 4) + (square & 7)) % 2 === 1,
              'story-selected': play.origin === square,
              'story-target': play.targets.includes(square),
            }"
            :aria-label="
              squareName(square) + ' ' + (play.position.b[square] ?? '.')
            "
            :disabled="play.cpuTurn || Boolean(play.current.result)"
            @click="play.selectSquare(square)"
          >
            <span :style="settings.pieceArt(play.position.b[square] ?? '.')">{{
              settings.piece(play.position.b[square] ?? '.', glyphs)
            }}</span>
            <small v-if="settings.preferences.coordinates">{{
              squareName(square)
            }}</small>
          </button>
        </div>
      </div>
      <aside class="kr-scroll flex min-h-0 flex-col gap-2 overflow-y-auto">
        <div
          class="relative min-h-20 shrink-0 overflow-hidden rounded-xl bg-base-300"
        >
          <img
            :src="sceneSource"
            alt=""
            class="aspect-video max-h-32 w-full object-cover"
          />
        </div>
        <p
          v-if="play.mode === 'story' && play.story"
          class="text-xs opacity-70"
        >
          Chapter {{ play.story.chapter + 1 }} / 4
        </p>
        <p class="font-bold">{{ title }}</p>
        <p class="text-sm">{{ narration }}</p>
        <p v-if="play.current.board.scenario" class="badge badge-outline">
          {{ scenarioText }}
        </p>
        <p v-if="isBattle && !play.current.result" class="text-xs">
          Checkmate your opponent · {{ remainingPlies }} half-moves left
        </p>
        <p class="text-xs" role="status">{{ status }}</p>
        <template v-if="play.current.result">
          <p
            class="font-bold"
            :class="
              play.current.result.outcome === 'success'
                ? 'text-success'
                : 'text-warning'
            "
          >
            {{
              play.current.result.outcome === 'success'
                ? 'Solved!'
                : 'Try again'
            }}
          </p>
          <button
            v-if="
              play.mode === 'story' && play.current.result.outcome === 'success'
            "
            type="button"
            class="btn btn-primary btn-sm"
            @click="play.advance()"
          >
            Continue story
          </button>
          <button
            v-if="
              play.current.result.outcome === 'failure' ||
              play.mode === 'puzzles'
            "
            type="button"
            class="btn btn-primary btn-sm"
            @click="play.retry()"
          >
            Retry
          </button>
          <button
            v-if="
              play.mode === 'story' && play.current.result.outcome === 'failure'
            "
            type="button"
            class="btn btn-outline btn-sm"
            @click="play.finish()"
          >
            End adventure
          </button>
          <button
            v-if="play.mode === 'puzzles'"
            type="button"
            class="btn btn-sm"
            @click="play.open('puzzles')"
          >
            More puzzles
          </button>
        </template>
        <template v-else-if="play.cpuTurn">
          <p role="status">
            {{ play.cpuBusy ? 'Opponent thinking…' : 'Opponent turn' }}
          </p>
          <button
            v-if="!play.cpuBusy"
            type="button"
            class="btn btn-sm"
            @click="play.runCpu()"
          >
            Retry opponent turn
          </button>
        </template>
        <template v-else>
          <div
            v-if="play.definition"
            class="flex gap-2 rounded-xl bg-base-200 p-2"
          >
            <img
              :src="art.source(play.definition.artPath)"
              alt=""
              class="aspect-[2/3] w-16 rounded-lg object-cover"
            />
            <div class="min-w-0 text-xs">
              <p class="font-bold">{{ play.definition.title }}</p>
              {{ play.definition.rules }}
            </div>
          </div>
          <label v-if="play.card" class="flex flex-col gap-1 text-xs">
            Card targets
            <select
              class="select select-bordered select-sm w-full"
              :value="play.choiceIndex ?? ''"
              @change="selectTarget"
            >
              <option value="" disabled>Choose targets first</option>
              <option
                v-for="(choice, index) in play.choices"
                :key="index"
                :value="index"
              >
                {{ choice.label }}
              </option>
            </select>
          </label>
          <div v-if="play.moveChoices.length" class="flex flex-wrap gap-1">
            <button
              v-for="move in play.moveChoices"
              :key="moveKey(move)"
              type="button"
              class="btn btn-xs"
              @click="play.chooseMove(move)"
            >
              {{
                move.castle ? 'Castle' : move.promotion?.toUpperCase() || 'Move'
              }}
            </button>
          </div>
          <p v-if="play.placementMove" class="text-sm font-bold">
            Choose a highlighted pawn placement.
          </p>
          <p v-else class="text-xs">Select a piece, then its destination.</p>
          <button
            type="button"
            class="btn btn-outline btn-sm"
            @click="play.showHint()"
          >
            {{ isBattle ? 'Suggest move' : 'Hint' }}
          </button>
          <button
            type="button"
            class="btn btn-sm"
            @click="play.clearSelection()"
          >
            Clear selection
          </button>
          <p v-if="play.hintText" class="text-sm" role="status">
            {{ play.hintText }}
          </p>
        </template>
        <p v-if="play.message" class="text-sm" role="alert">
          {{ play.message }}
        </p>
      </aside>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useCheckmateChaosSettingsStore } from '~/stores/checkmateChaosSettings'
import { computed, onMounted, onBeforeUnmount, reactive, watch } from 'vue'
import { useCheckmateChaosStoryStore } from '~/stores/checkmateChaosStory'
import { useCheckmateChaosArtStore } from '~/stores/checkmateChaosArt'
import { CAMPAIGNS, PUZZLES } from '~/utils/checkmateChaos/campaigns'
import { CARD_PUZZLES } from '~/utils/checkmateChaos/campaignExtras'
import { encounterPlatePath } from '~/utils/checkmateChaos/artPaths'
import { campaignPortraits } from '~/utils/checkmateChaos/portraitArt'
import { cardById } from '~/utils/checkmateChaos/cards'
import { moveKey } from '~/utils/checkmateChaos/chess'
import { squareName } from '~/utils/chessweeper/chessEngine'

const play = useCheckmateChaosStoryStore()
const settings = useCheckmateChaosSettingsStore()
const art = useCheckmateChaosArtStore()
const encounterArt = (id: string) => art.source(encounterPlatePath(id))
const cast = computed(() => campaignPortraits(play.world?.id ?? ''))
const failedPortraits = reactive(new Set<string>())
function portraitSource(path: string) {
  const source = art.sources[path] ?? ''
  return failedPortraits.has(source) ? '' : source
}
const selectionTitle = computed(() =>
  play.stage === 'puzzles'
    ? 'Tactical puzzles'
    : play.stage === 'pacts'
      ? 'Choose your pact'
      : 'Choose your world',
)
const storyChoices = computed(() =>
  play.stage === 'pacts' && play.world
    ? play.world.pacts.map((pact) => ({
        id: pact.id,
        label: pact.title,
        hint: pact.description,
        image: encounterArt(pact.encounter),
      }))
    : CAMPAIGNS.map((world) => ({
        id: world.id,
        label: world.title,
        hint: world.introduction,
        image: world.art,
      })),
)
const puzzleChoices = computed(() => [
  ...PUZZLES.map((puzzle) => ({
    id: 'story:' + puzzle.id,
    label: puzzle.title,
    image: encounterArt(puzzle.id),
    hint: puzzle.opening,
  })),
  ...CARD_PUZZLES.map((puzzle) => ({
    id: 'card:' + puzzle.id,
    label: puzzle.title,
    image: art.source(cardById(puzzle.cardId)?.artPath ?? ''),
    hint: puzzle.prompt,
  })),
])
const puzzleHands = computed(() => {
  const choices = puzzleChoices.value
  return Array.from({ length: Math.ceil(choices.length / 3) }, (_, index) =>
    choices.slice(index * 3, index * 3 + 3),
  )
})
const title = computed(() => {
  const challenge = play.current?.challenge
  return challenge?.kind === 'story'
    ? challenge.encounter.title
    : (challenge?.puzzle.title ?? '')
})
const sceneSource = computed(() => {
  const challenge = play.current?.challenge
  if (!challenge) return ''
  if (challenge.kind === 'story') return encounterArt(challenge.encounter.id)
  return (
    CAMPAIGNS.find((world) => world.id === challenge.puzzle.world)?.art ?? ''
  )
})
const narration = computed(() => {
  const state = play.current
  if (!state) return ''
  if (state.challenge.kind === 'card-puzzle')
    return state.challenge.puzzle.prompt
  const encounter = state.challenge.encounter
  return state.result?.outcome === 'success'
    ? encounter.success
    : state.result?.outcome === 'failure'
      ? encounter.failure
      : encounter.opening
})
const status = computed(() => {
  const state = play.current
  if (!state) return ''
  if (state.result) return 'Challenge complete'
  return (
    (state.board.position.t === state.player ? 'Your turn' : 'Opponent turn') +
    ' · Move ' +
    (state.board.ply + 1)
  )
})
const scenarioText = computed(() =>
  play.current?.board.scenario === 'pawn-after-move'
    ? 'Place a pawn after each move'
    : 'Alternate destination colors',
)
const isBattle = computed(() => {
  const challenge = play.current?.challenge
  return (
    challenge?.kind === 'story' &&
    challenge.encounter.objective.kind === 'checkmate'
  )
})
const remainingPlies = computed(() => {
  const state = play.current
  if (!state || state.challenge.kind !== 'story') return 0
  return Math.max(0, state.challenge.encounter.maxPlies - state.board.ply)
})
const glyphs: Record<string, string> = {
  K: '♔',
  Q: '♕',
  R: '♖',
  B: '♗',
  N: '♘',
  P: '♙',
  k: '♚',
  q: '♛',
  r: '♜',
  b: '♝',
  n: '♞',
  p: '♟',
  '.': '',
}

function chooseStory(choice: { id: string }) {
  if (play.stage === 'pacts') play.pickPact(choice.id)
  else play.pickWorld(choice.id)
}

function choosePuzzle(choice: { id: string }) {
  const [kind, id] = choice.id.split(':')
  if (id) play.pickPuzzle(id, kind === 'card' ? 'card-puzzle' : 'story')
}

function selectTarget(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  if (value !== '') play.selectCardTarget(Number(value))
}

onMounted(() => art.load())
watch(
  () => play.cpuTurn,
  (active) => {
    if (active) void play.runCpu()
    else play.cancelCpu()
  },
  { immediate: true },
)
onBeforeUnmount(() => play.cancelCpu())
</script>

<style scoped>
.story-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(14rem, 23rem);
  gap: 0.75rem;
}
.story-board-wrap {
  display: grid;
  min-width: 0;
  min-height: 0;
  place-items: center;
  container-type: size;
}
.story-board {
  display: grid;
  width: min(100cqw, 100cqh);
  aspect-ratio: 1;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  grid-template-rows: repeat(8, minmax(0, 1fr));
  border: 3px solid var(--chaos-edge, #b68f53);
}
.story-square {
  position: relative;
  display: grid;
  place-items: center;
  color: var(--chaos-ink, #171221);
  background: var(--chaos-tile-light, var(--chaos-light, #eedcb9));
  font-family: 'Arial Unicode MS', serif;
  font-size: min(
    calc(var(--chaos-piece-size, 9) * 1cqw),
    calc(var(--chaos-piece-size, 9) * 1cqh)
  );
  line-height: 1;
}
.story-dark {
  background: var(--chaos-tile-dark, var(--chaos-dark, #9a7d88));
}
.story-selected {
  box-shadow: inset 0 0 0 4px var(--chaos-selected, #f3c44d);
}
.story-target {
  box-shadow: inset 0 0 0 3px var(--chaos-target, #288b70);
}
.story-square small {
  position: absolute;
  bottom: 2px;
  left: 2px;
  font-size: 8px;
}
@media (orientation: portrait) {
  .story-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) minmax(0, 42%);
  }
}
</style>
