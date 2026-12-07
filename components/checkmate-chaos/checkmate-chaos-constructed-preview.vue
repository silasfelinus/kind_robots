<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-2 p-2"
    data-testid="chaos-constructed-preview"
  >
    <CheckmateChaosDraft v-if="preview.draft" />
    <div
      v-else-if="!preview.match"
      class="kr-scroll grid min-h-0 flex-1 place-items-center overflow-y-auto"
    >
      <div class="w-full max-w-lg space-y-4 rounded-2xl bg-base-200 p-4">
        <p class="text-xl font-bold">
          {{ preview.mode === 'shared' ? 'Shared' : 'Constructed' }}
        </p>
        <label class="flex items-center justify-between gap-2">
          Opponent
          <select v-model="preview.opponent" class="select select-bordered">
            <option value="local">Pass and play</option>
            <option value="cpu">Computer</option>
          </select>
        </label>
        <label
          v-if="preview.opponent === 'cpu'"
          class="flex items-center justify-between gap-2"
        >
          Difficulty
          <select v-model="preview.difficulty" class="select select-bordered">
            <option value="easy">Easy</option>
            <option value="normal">Normal</option>
            <option value="hard">Hard</option>
          </select>
        </label>
        <p v-if="preview.mode === 'shared'" class="text-sm opacity-70">
          Three public cards. Play one or skip.
        </p>
        <template v-else>
          <label class="flex items-center gap-2">
            <input
              v-model="preview.useDraft"
              type="checkbox"
              class="checkbox checkbox-sm"
            />
            Draft from identical private pools
          </label>
          <label
            v-if="preview.useDraft"
            class="flex items-center justify-between gap-2"
          >
            Draft format
            <select
              v-model="preview.draftFormat"
              class="select select-bordered"
            >
              <option value="standard">Standard · 15 cards / 30 points</option>
              <option value="compact">
                Compact · 12 cards / 24 points / singleton
              </option>
            </select>
          </label>
          <label
            v-if="preview.useDraft"
            class="flex items-center justify-between gap-2"
          >
            Draft seed
            <input
              v-model.number="preview.draftSeed"
              type="number"
              min="0"
              max="4294967295"
              class="input input-bordered w-36"
            />
          </label>
          <template v-else>
            <p class="text-sm opacity-70">Choose saved or starter decks.</p>
            <label class="flex items-center justify-between gap-2">
              White saved deck
              <select
                v-model="preview.savedWhiteDeck"
                class="select select-bordered"
              >
                <option value="">Use starter</option>
                <option
                  v-for="id in Object.keys(collection.snapshot?.decks ?? {})"
                  :key="id"
                  :value="id"
                >
                  {{ id }}
                </option>
              </select>
            </label>
            <label
              v-if="!preview.savedWhiteDeck"
              class="flex items-center justify-between gap-2"
            >
              White starter
              <select
                v-model.number="preview.whiteDeck"
                class="select select-bordered"
              >
                <option
                  v-for="(deck, i) in STARTER_DECKS"
                  :key="deck.id"
                  :value="i"
                >
                  {{ deck.title }}
                </option>
              </select>
            </label>
            <label
              v-if="preview.opponent === 'local'"
              class="flex items-center justify-between gap-2"
            >
              Black saved deck
              <select
                v-model="preview.savedBlackDeck"
                class="select select-bordered"
              >
                <option value="">Use starter</option>
                <option
                  v-for="id in Object.keys(collection.snapshot?.decks ?? {})"
                  :key="id"
                  :value="id"
                >
                  {{ id }}
                </option>
              </select>
            </label>
            <label
              v-if="preview.opponent === 'cpu' || !preview.savedBlackDeck"
              class="flex items-center justify-between gap-2"
            >
              Black starter
              <select
                v-model.number="preview.blackDeck"
                class="select select-bordered"
              >
                <option
                  v-for="(deck, i) in STARTER_DECKS"
                  :key="deck.id"
                  :value="i"
                >
                  {{ deck.title }}
                </option>
              </select>
            </label>
          </template>
        </template>
        <button
          type="button"
          class="btn btn-primary w-full"
          @click="preview.start()"
        >
          Start match
        </button>
        <p v-if="preview.message" role="alert" class="text-sm">
          {{ preview.message }}
        </p>
      </div>
    </div>
    <div
      v-else-if="preview.handoff"
      class="grid flex-1 place-content-center gap-4 text-center"
      data-testid="chaos-private-handoff"
    >
      <p class="text-xl font-bold">Pass to {{ side }}</p>
      <p class="text-sm">The next hand stays hidden until you are ready.</p>
      <button
        type="button"
        class="btn btn-primary"
        @click="preview.handoff = false"
      >
        Ready
      </button>
    </div>
    <div v-else class="constructed-layout min-h-0 flex-1">
      <div class="constructed-board-wrap">
        <div
          v-if="preview.position"
          class="constructed-board"
          aria-label="Chess board"
        >
          <button
            v-for="square in preview.squares"
            :key="square"
            type="button"
            class="constructed-square"
            :class="{
              'dark-square': ((square >> 4) + (square & 7)) % 2 === 1,
              'selected-square': preview.origin === square,
              'target-square': preview.targets.includes(square),
            }"
            :aria-label="
              squareName(square) + ' ' + (preview.position.b[square] ?? '.')
            "
            :disabled="preview.cpuTurn || Boolean(preview.match.result)"
            @click="preview.selectSquare(square)"
          >
            <span>{{ glyphs[preview.position.b[square] ?? '.'] }}</span>
            <small>{{ squareName(square) }}</small>
          </button>
        </div>
      </div>
      <div class="kr-scroll flex min-h-0 flex-col gap-2 overflow-y-auto">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="font-bold" role="status">{{ resultLabel }}</p>
          <label
            v-if="preview.opponent === 'local'"
            class="flex items-center gap-1 text-xs"
            ><input
              v-model="preview.rotate"
              type="checkbox"
              class="checkbox checkbox-xs"
            />
            Auto-rotate</label
          >
        </div>
        <div
          v-if="preview.match.board.slots.length"
          class="flex flex-wrap gap-1"
          aria-label="Active effects"
        >
          <span
            v-for="slot in preview.match.board.slots"
            :key="slot.instanceId"
            class="badge badge-outline badge-sm"
          >
            {{ slot.owner === 1 ? 'White' : 'Black' }} ·
            {{ cardById(slot.cardId)?.title }}
          </span>
        </div>
        <template v-if="!preview.match.result">
          <div
            class="grid grid-cols-3 gap-2"
            :aria-label="
              preview.mode === 'shared' ? 'Public cards' : 'Private hand'
            "
          >
            <div
              v-for="(instance, index) in preview.handSlots"
              :key="index"
              class="flex min-w-0 flex-col gap-1"
            >
              <template v-if="instance">
                <button
                  type="button"
                  :disabled="preview.cpuTurn"
                  class="overflow-hidden rounded-lg border border-base-content/20 bg-base-200 text-left"
                  :class="{
                    'ring-2 ring-primary':
                      preview.selectedCard === instance.instanceId,
                  }"
                  @click="preview.chooseCard(instance.instanceId)"
                >
                  <div class="relative aspect-[2/3] max-h-24 bg-base-300">
                    <img
                      v-if="!missingArt.has(instance.cardId)"
                      :src="cardById(instance.cardId)?.artPath"
                      alt=""
                      class="h-full w-full object-cover"
                      @error="missingArt.add(instance.cardId)"
                    />
                    <span
                      v-else
                      class="absolute inset-0 grid place-items-center text-xs"
                      >Art pending</span
                    >
                  </div>
                  <span class="block p-1 text-xs font-bold">{{
                    cardById(instance.cardId)?.title
                  }}</span>
                </button>
                <button
                  v-if="preview.mode === 'constructed' && !preview.cpuTurn"
                  type="button"
                  class="btn btn-xs"
                  :class="{
                    'btn-warning': preview.discarded.includes(
                      instance.instanceId,
                    ),
                  }"
                  :aria-pressed="
                    preview.discarded.includes(instance.instanceId)
                  "
                  @click="preview.toggleDiscard(instance.instanceId)"
                >
                  {{
                    preview.discarded.includes(instance.instanceId)
                      ? 'Discarding'
                      : 'Discard'
                  }}
                </button>
              </template>
              <div
                v-else
                class="grid aspect-[2/3] place-items-center rounded-lg border border-dashed border-base-content/20 text-xs"
              >
                Empty slot
              </div>
            </div>
          </div>
          <div v-if="preview.cpuTurn" class="flex flex-col gap-2" role="status">
            <p>
              {{ preview.cpuBusy ? 'Computer thinking…' : 'Computer turn' }}
            </p>
            <button
              v-if="!preview.cpuBusy"
              type="button"
              class="btn btn-sm"
              @click="preview.runCpu()"
            >
              Retry CPU turn
            </button>
          </div>
          <template v-else>
            <p v-if="preview.definition" class="text-sm">
              {{ preview.definition.rules }}
            </p>
            <label
              v-if="preview.choices.length > 1"
              class="flex flex-col gap-1 text-xs"
            >
              Card targets
              <select
                class="select select-bordered select-sm w-full"
                :value="preview.choiceIndex ?? ''"
                @change="selectOption"
              >
                <option value="" disabled>Choose targets</option>
                <option
                  v-for="(choice, index) in preview.choices"
                  :key="index"
                  :value="index"
                >
                  {{ choice.label }}
                </option>
              </select>
            </label>
            <div
              v-if="preview.promotionChoices.length"
              class="flex flex-wrap gap-1"
            >
              <button
                v-for="move in preview.promotionChoices"
                :key="moveKey(move)"
                type="button"
                class="btn btn-xs"
                @click="preview.chooseMove(move)"
              >
                {{
                  move.castle
                    ? 'Castle'
                    : move.promotion?.toUpperCase() || 'Move'
                }}
              </button>
            </div>
            <p v-if="preview.placementMove" class="text-sm font-bold">
              Choose a highlighted pawn placement.
            </p>
            <p
              v-else-if="preview.selectedCard && preview.choiceIndex === null"
              class="text-xs"
            >
              Choose a legal card target, or skip.
            </p>
            <p v-else class="text-xs">Select a piece, then its destination.</p>
            <button
              type="button"
              class="btn btn-sm btn-outline"
              @click="preview.clearSelection()"
            >
              Skip card / clear selection
            </button>
          </template>
        </template>
        <p v-if="preview.message" role="alert" class="text-sm">
          {{ preview.message }}
        </p>
        <button type="button" class="btn btn-sm" @click="preview.reset()">
          New match setup
        </button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, watch, onBeforeUnmount, onMounted } from 'vue'
import { useCheckmateChaosCollectionStore } from '~/stores/checkmateChaosCollection'
import { useCheckmateChaosConstructedPreviewStore } from '~/stores/checkmateChaosConstructedPreview'
import { STARTER_DECKS, cardById } from '~/utils/checkmateChaos/cards'
import { moveKey } from '~/utils/checkmateChaos/chess'
import { squareName } from '~/utils/chessweeper/chessEngine'

const preview = useCheckmateChaosConstructedPreviewStore()
const collection = useCheckmateChaosCollectionStore()
onMounted(() => collection.load())
watch(
  () => collection.snapshot,
  (snapshot) => {
    if (
      preview.savedWhiteDeck &&
      !Object.hasOwn(snapshot?.decks ?? {}, preview.savedWhiteDeck)
    )
      preview.savedWhiteDeck = ''
    if (
      preview.savedBlackDeck &&
      !Object.hasOwn(snapshot?.decks ?? {}, preview.savedBlackDeck)
    )
      preview.savedBlackDeck = ''
  },
)
const missingArt = reactive(new Set<string>())
watch(
  () => preview.cpuTurn,
  (turn) => {
    if (turn) void preview.runCpu()
  },
  { immediate: true },
)
onBeforeUnmount(() => preview.cancelCpu())
const side = computed(() => (preview.side === 1 ? 'White' : 'Black'))
const resultLabel = computed(() => {
  const result = preview.match?.result
  if (!result) return side.value + ' to move'
  return result.kind === 'draw'
    ? 'Draw · ' + result.reason
    : (result.winner === 1 ? 'White' : 'Black') + ' wins'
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
function selectOption(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  if (value !== '') preview.chooseOption(Number(value))
}
</script>

<style scoped>
.constructed-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(14rem, 24rem);
  gap: 0.75rem;
}
.constructed-board-wrap {
  display: grid;
  min-height: 0;
  min-width: 0;
  place-items: center;
  container-type: size;
}
.constructed-board {
  display: grid;
  width: min(100cqw, 100cqh);
  aspect-ratio: 1;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  grid-template-rows: repeat(8, minmax(0, 1fr));
  border: 3px solid #b68f53;
}
.constructed-square {
  position: relative;
  display: grid;
  place-items: center;
  color: #171221;
  background: #eedcb9;
  font-family: 'Arial Unicode MS', serif;
  font-size: min(9cqw, 9cqh);
  line-height: 1;
}
.constructed-square.dark-square {
  background: #9a7d88;
}
.constructed-square.selected-square {
  box-shadow: inset 0 0 0 4px #f3c44d;
}
.constructed-square.target-square {
  box-shadow: inset 0 0 0 3px #288b70;
}
.constructed-square small {
  position: absolute;
  bottom: 2px;
  left: 2px;
  font-size: 8px;
}
@media (orientation: portrait) {
  .constructed-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) minmax(0, 42%);
  }
}
</style>
