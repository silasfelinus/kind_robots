<template>
  <section
    class="flex min-h-0 flex-1 flex-col gap-2 p-2"
    data-testid="chaos-constructed-preview"
  >
    <div
      v-if="preview.mode === 'roguelite' && preview.runAccount !== null"
      class="flex shrink-0 flex-wrap items-center gap-1 text-xs"
      aria-label="Run saves"
    >
      <button
        v-if="!preview.runSaveBusy"
        type="button"
        class="btn btn-xs"
        @click="preview.readRunSave()"
      >
        Check account run
      </button>
      <button
        v-if="preview.runSaveRead && preview.run && !preview.runSaveBusy"
        type="button"
        class="btn btn-xs"
        @click="preview.saveRunNow()"
      >
        {{ preview.remoteRun ? 'Replace account run' : 'Save run to account' }}
      </button>
      <button
        v-if="preview.runSaveRead && preview.remoteRun && !preview.runSaveBusy"
        type="button"
        class="btn btn-xs"
        @click="preview.useAccountRun()"
      >
        Use account run
      </button>
      <p role="status">
        {{ preview.runSaveBusy ? 'Checking save…' : preview.runSaveMessage }}
      </p>
    </div>
    <div
      v-if="preview.mode === 'roguelite' && !preview.run"
      class="kr-scroll grid min-h-0 flex-1 place-items-center overflow-y-auto"
    >
      <div class="w-full max-w-xl space-y-3 rounded-xl bg-base-200 p-3">
        <p class="text-xl font-bold">Solo roguelite</p>
        <p class="text-sm">
          Eight cards. Three battles. Choose your route and build your deck.
        </p>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="world in CAMPAIGNS"
            :key="world.id"
            type="button"
            class="overflow-hidden rounded-lg border text-left"
            :class="{ 'ring-2 ring-primary': preview.runWorld === world.id }"
            :aria-pressed="preview.runWorld === world.id"
            @click="preview.runWorld = world.id"
          >
            <img
              :src="art.source(world.art)"
              alt=""
              class="aspect-video w-full object-cover"
            />
            <span class="block p-1 text-xs font-bold">{{ world.title }}</span>
          </button>
        </div>
        <label class="flex items-center justify-between gap-2"
          >Run seed
          <input
            v-model.number="preview.runSeed"
            type="number"
            class="input input-bordered w-40"
        /></label>
        <button
          type="button"
          class="btn btn-primary w-full"
          @click="preview.start()"
        >
          Begin run
        </button>
        <p v-if="preview.message" role="alert">{{ preview.message }}</p>
      </div>
    </div>
    <div
      v-else-if="
        preview.mode === 'roguelite' &&
        preview.runProjection &&
        preview.runProjection.stage !== 'battle'
      "
      class="kr-scroll grid min-h-0 flex-1 place-items-center overflow-y-auto"
    >
      <div class="w-full max-w-2xl space-y-3 rounded-xl bg-base-200 p-3">
        <img
          :src="art.source(preview.runProjection.encounter.art)"
          alt=""
          class="max-h-32 w-full rounded-lg object-cover"
        />
        <template v-if="preview.runProjection.stage === 'reward'">
          <p class="text-xl font-bold">Battle won · choose one reward</p>
          <div class="grid grid-cols-3 gap-2">
            <div
              v-for="id in preview.runProjection.rewardOptions"
              :key="id"
              class="space-y-1 rounded-lg bg-base-300 p-1"
            >
              <img
                :src="art.source(cardById(id)?.artPath ?? '')"
                alt=""
                class="aspect-[2/3] max-h-24 w-full object-contain"
              />
              <p class="text-xs font-bold">
                {{ cardById(id)?.title }} · {{ cardById(id)?.points }} pts
              </p>
              <p class="text-xs">{{ cardById(id)?.rules }}</p>
              <button
                v-if="preview.canRunReward({ kind: 'add', cardId: id })"
                type="button"
                class="btn btn-xs w-full"
                @click="preview.runAction({ kind: 'add', cardId: id })"
              >
                Add card
              </button>
              <button
                v-if="
                  upgradeIndex !== null &&
                  preview.canRunReward({
                    kind: 'upgrade',
                    index: upgradeIndex,
                    cardId: id,
                  })
                "
                type="button"
                class="btn btn-xs w-full"
                @click="
                  preview.runAction({
                    kind: 'upgrade',
                    index: upgradeIndex,
                    cardId: id,
                  })
                "
              >
                Upgrade selected
              </button>
            </div>
          </div>
          <label class="flex flex-col gap-1 text-xs"
            >Remove or upgrade a card
            <select
              v-model="upgradeIndex"
              class="select select-sm select-bordered"
            >
              <option :value="null">Choose a run card</option>
              <option
                v-for="(id, index) in preview.runProjection.deck"
                :key="index"
                :value="index"
              >
                {{ cardById(id)?.title }}
              </option>
            </select>
          </label>
          <button
            v-if="
              upgradeIndex !== null &&
              preview.canRunReward({ kind: 'remove', index: upgradeIndex })
            "
            type="button"
            class="btn btn-sm"
            @click="preview.runAction({ kind: 'remove', index: upgradeIndex })"
          >
            Remove selected
          </button>
          <p class="text-xs opacity-70">
            Only legal deck changes are offered. Keep 6–15 cards, at most 30
            points and two copies of each card.
          </p>
          <button
            type="button"
            class="btn btn-sm"
            @click="preview.runAction({ kind: 'skip-reward' })"
          >
            Skip reward
          </button>
        </template>
        <template v-else-if="preview.runProjection.stage === 'route'">
          <p class="text-xl font-bold">Choose your route</p>
          <div class="grid grid-cols-2 gap-2">
            <button
              v-for="(route, index) in routes"
              :key="route"
              type="button"
              class="overflow-hidden rounded-lg border bg-base-300 text-left"
              @click="preview.runAction({ kind: 'route', route })"
            >
              <img
                :src="art.source(runWorld?.chapters[index + 2]?.art ?? '')"
                alt=""
                class="aspect-video w-full object-cover"
              />
              <span class="block p-2 font-bold">{{
                runWorld?.chapters[index + 2]?.title
              }}</span>
              <span class="block px-2 pb-2 text-xs">{{
                route === 'safe' ? 'Normal CPU' : 'Hard CPU'
              }}</span>
            </button>
          </div>
        </template>
        <template v-else>
          <p class="text-2xl font-bold">
            {{
              preview.runProjection.stage === 'victory'
                ? 'Run victorious!'
                : 'Run ended'
            }}
          </p>
          <p>{{ preview.runProjection.ending }}</p>
          <button
            type="button"
            class="btn btn-primary"
            @click="preview.retryRun()"
          >
            Retry same seed
          </button>
          <button type="button" class="btn" @click="preview.newRunSetup()">
            New run
          </button>
        </template>
        <p class="text-xs">
          {{ preview.runProjection.deck.length }} run cards · no permanent
          collection rewards
        </p>
        <p v-if="preview.message" role="alert">{{ preview.message }}</p>
      </div>
    </div>
    <CheckmateChaosDraft v-else-if="preview.draft" />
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
          <label
            v-if="preview.runAccount !== null"
            class="flex items-center gap-2"
          >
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
            <p class="text-sm opacity-70">
              {{
                preview.runAccount === null
                  ? 'Guest practice · starter decks only; no account rewards.'
                  : 'Choose saved or starter decks.'
              }}
            </p>
            <label
              v-if="preview.runAccount !== null"
              class="flex items-center justify-between gap-2"
            >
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
              v-if="preview.opponent === 'local' && preview.runAccount !== null"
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
        <button
          v-if="preview.runAccount !== null"
          type="button"
          class="btn btn-outline w-full"
          @click="
            emit(
              'online',
              preview.mode === 'shared'
                ? 'shared'
                : preview.useDraft
                  ? preview.draftFormat
                  : 'constructed',
            )
          "
        >
          Play a friend online
        </button>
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
        ref="handoffReady"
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
          :style="settings.style"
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
            <span
              :style="settings.pieceArt(preview.position.b[square] ?? '.')"
              >{{
                settings.piece(preview.position.b[square] ?? '.', glyphs)
              }}</span
            >
            <small v-if="settings.preferences.coordinates">{{
              squareName(square)
            }}</small>
          </button>
        </div>
      </div>
      <div class="battle-console">
        <div
          class="flex shrink-0 flex-wrap items-center justify-between gap-1 text-xs"
        >
          <div
            v-if="preview.mode === 'roguelite' && preview.runProjection"
            class="text-xs"
          >
            Round {{ preview.runProjection.round + 1 }}/3 ·
            {{ preview.runProjection.encounter.title }} ·
            {{ preview.runProjection.difficulty }}
          </div>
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
        <template v-if="!preview.match.result">
          <div
            class="battle-hand grid shrink-0 grid-cols-3 gap-1"
            data-testid="chaos-primary-hand"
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
                  :aria-pressed="preview.selectedCard === instance.instanceId"
                  class="overflow-hidden rounded-lg border border-base-content/20 bg-base-200 text-left"
                  :class="{
                    'ring-2 ring-primary':
                      preview.selectedCard === instance.instanceId,
                  }"
                  @click="preview.chooseCard(instance.instanceId)"
                >
                  <div class="hand-art relative bg-base-300">
                    <img
                      v-if="!missingArt.has(instance.cardId)"
                      :src="
                        art.source(cardById(instance.cardId)?.artPath ?? '')
                      "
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
                  <span class="block p-1 text-xs font-bold leading-tight">{{
                    cardById(instance.cardId)?.title
                  }}</span>
                </button>
                <button
                  v-if="preview.mode !== 'shared' && !preview.cpuTurn"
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
            <div class="primary-actions flex shrink-0 items-center gap-1">
              <button
                type="button"
                class="btn btn-xs btn-outline"
                @click="preview.clearSelection()"
              >
                Skip card / clear selection
              </button>
            </div>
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
          </template>
        </template>
        <div
          class="kr-scroll battle-detail flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto"
          aria-label="Battle details"
        >
          <template v-if="!preview.match.result && !preview.cpuTurn">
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
          </template>
          <div
            v-if="preview.definition"
            class="flex items-start gap-2 rounded border border-base-content/20 p-2"
            aria-label="Selected card details"
          >
            <img
              v-if="!missingArt.has(preview.definition.id)"
              :src="art.source(preview.definition.artPath)"
              :alt="preview.definition.title"
              class="h-32 w-24 shrink-0 rounded object-contain"
              @error="missingArt.add(preview.definition.id)"
            />
            <div class="min-w-0 text-xs">
              <p class="font-bold">
                {{ preview.definition.title }} ·
                {{ preview.definition.points }} pts
              </p>
              <p>{{ preview.definition.rules }}</p>
              <p class="capitalize opacity-70">
                {{ preview.definition.timing }}
              </p>
            </div>
          </div>
          <CheckmateChaosMoveLog :moves="preview.match.publicMoves" />
          <CheckmateChaosEffectLanes
            :board="preview.match.board"
            :black-label="preview.opponent === 'cpu' ? 'Black · CPU' : 'Black'"
          />
          <p v-if="preview.message" role="alert" class="text-sm">
            {{ preview.message }}
          </p>
        </div>
        <button
          v-if="preview.mode === 'roguelite'"
          type="button"
          class="btn btn-sm"
          @click="preview.runAction({ kind: 'abandon' })"
        >
          Abandon run
        </button>
        <div v-else class="flex shrink-0 flex-wrap gap-1">
          <button
            v-if="preview.opponent === 'local' && !preview.match.result"
            type="button"
            class="btn btn-xs btn-outline"
            @click="resignLocal"
          >
            Resign
          </button>
          <button
            v-if="preview.opponent === 'local' && preview.match.result"
            type="button"
            class="btn btn-xs btn-primary"
            @click="preview.rematchLocal()"
          >
            Rematch
          </button>
          <button type="button" class="btn btn-xs" @click="newMatchSetup">
            New match setup
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useCheckmateChaosSettingsStore } from '~/stores/checkmateChaosSettings'
import { computed, reactive, ref, watch, onBeforeUnmount, onMounted } from 'vue'
import CheckmateChaosMoveLog from './checkmate-chaos-move-log.vue'
import CheckmateChaosEffectLanes from './checkmate-chaos-effect-lanes.vue'
import { CAMPAIGNS } from '~/utils/checkmateChaos/campaigns'
import { useCheckmateChaosArtStore } from '~/stores/checkmateChaosArt'
import { useCheckmateChaosCollectionStore } from '~/stores/checkmateChaosCollection'
import { useCheckmateChaosConstructedPreviewStore } from '~/stores/checkmateChaosConstructedPreview'
import { STARTER_DECKS, cardById } from '~/utils/checkmateChaos/cards'
import { moveKey } from '~/utils/checkmateChaos/chess'
import { squareName } from '~/utils/chessweeper/chessEngine'

const emit = defineEmits<{
  online: [mode: 'shared' | 'constructed' | 'standard' | 'compact']
}>()

const preview = useCheckmateChaosConstructedPreviewStore()
const settings = useCheckmateChaosSettingsStore()
const handoffReady = ref<HTMLButtonElement | null>(null)
watch(handoffReady, (button) => button?.focus(), { flush: 'post' })
const art = useCheckmateChaosArtStore()
const routes = ['safe', 'bold'] as const
const upgradeIndex = ref<number | null>(null)
const runWorld = computed(() =>
  CAMPAIGNS.find((world) => world.id === preview.run?.config.worldId),
)
watch(
  () => preview.runProjection?.stage,
  () => {
    upgradeIndex.value = null
  },
)
onMounted(() => void art.load())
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
    : (result.winner === 1 ? 'White' : 'Black') +
        ' wins' +
        (result.kind === 'resignation' ? ' · resignation' : '')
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
function resignLocal() {
  if (window.confirm('Resign this match?')) preview.resignLocalMatch()
}
function newMatchSetup() {
  if (
    preview.match?.result ||
    window.confirm('Replace this match and its local checkpoint?')
  )
    preview.forgetLocal()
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
.battle-console {
  display: flex;
  min-height: 0;
  min-width: 0;
  flex-direction: column;
  gap: 0.25rem;
  overflow: hidden;
}
.hand-art {
  height: clamp(2rem, 10vh, 5.5rem);
}
.battle-hand button {
  min-width: 0;
}
.battle-detail {
  overscroll-behavior: contain;
}
@media (max-height: 480px) and (orientation: landscape) {
  .hand-art {
    height: 2rem;
  }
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
  border: 3px solid var(--chaos-edge, #b68f53);
}
.constructed-square {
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
.constructed-square.dark-square {
  background: var(--chaos-tile-dark, var(--chaos-dark, #9a7d88));
}
.constructed-square.selected-square {
  box-shadow: inset 0 0 0 4px var(--chaos-selected, #f3c44d);
}
.constructed-square.target-square {
  box-shadow: inset 0 0 0 3px var(--chaos-target, #288b70);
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
