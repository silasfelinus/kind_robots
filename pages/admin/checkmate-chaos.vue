<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    data-layout="console-fixed"
    data-testid="checkmate-chaos-preview"
  >
    <div
      v-if="!user.isAdmin"
      class="grid flex-1 place-items-center p-6 text-center"
    >
      <p>Administrator access required.</p>
    </div>
    <template v-else>
      <header-page-bar>
        <div class="flex min-w-0 flex-1 items-center gap-2">
          <span class="truncate font-bold tracking-wide">CHECKMATE CHAOS</span>
          <span class="badge badge-outline badge-sm">Private preview</span>
          <button
            v-if="view !== 'home'"
            type="button"
            class="btn btn-ghost btn-xs ml-auto"
            @click="view = 'home'"
          >
            Back
          </button>
        </div>
      </header-page-bar>
      <div v-if="view === 'home'" class="chaos-launch min-h-0 flex-1">
        <div class="chaos-hero">
          <div class="chaos-title">
            <p class="text-xs font-bold uppercase tracking-[0.35em]">
              An impossible game of chess
            </p>
            <h1>Checkmate<br />Chaos</h1>
            <p>Every square holds a surprise.</p>
          </div>
        </div>
        <div class="chaos-console kr-scroll">
          <KrChoiceHand
            :choices="modeChoices"
            :animate="false"
            testid-prefix="chaos-mode"
            @play="chooseMode"
          />
          <div class="flex flex-wrap items-center justify-center gap-2">
            <label class="flex items-center gap-2 text-xs">
              960 position
              <input
                v-model.number="preview.seed"
                type="number"
                min="0"
                max="959"
                class="input input-bordered input-sm w-20"
              />
            </label>
            <button
              type="button"
              class="btn btn-sm btn-outline"
              @click="preview.seed = Math.floor(Math.random() * 960)"
            >
              Shuffle
            </button>
            <button
              type="button"
              class="btn btn-sm"
              :disabled="!preview.game"
              @click="view = 'board'"
            >
              Continue
            </button>
            <button
              type="button"
              class="btn btn-sm"
              @click="view = 'collection'"
            >
              Card gallery
            </button>
          </div>
          <p class="text-center text-xs opacity-70">
            Classic and Chess960 local preview · card battles and online matches
            in development.
          </p>
        </div>
      </div>
      <section
        v-else-if="view === 'board' && preview.game"
        class="chaos-play min-h-0 flex-1"
      >
        <div class="chaos-board-wrap">
          <div v-if="preview.handoff" class="chaos-handoff">
            <p class="text-lg font-bold">Pass to {{ side }}</p>
            <button
              type="button"
              class="btn btn-primary"
              @click="preview.handoff = false"
            >
              Ready
            </button>
          </div>
          <div v-else class="chaos-board" aria-label="Chess board">
            <button
              v-for="square in preview.squares"
              :key="square"
              type="button"
              class="chaos-square"
              :class="{
                'chaos-dark': ((square >> 4) + (square & 7)) % 2 === 1,
                'chaos-selected': preview.selected === square,
                'chaos-target': preview.targets.some(
                  (move) => move.to === square,
                ),
              }"
              :aria-label="squareLabel(square)"
              @click="preview.select(square)"
            >
              <span>{{ glyphs[preview.game.position.b[square] ?? '.'] }}</span>
              <small>{{ squareName(square) }}</small>
            </button>
          </div>
        </div>
        <aside class="chaos-controls kr-scroll">
          <p class="text-xs uppercase tracking-widest opacity-70">
            {{ preview.mode === '960' ? 'Chess960' : 'Classic' }} · Local
          </p>
          <p class="text-2xl font-bold" role="status">{{ resultLabel }}</p>
          <div v-if="preview.pending.length" class="flex flex-wrap gap-2">
            <p class="w-full text-sm">Choose promotion or castling</p>
            <button
              v-for="move in preview.pending"
              :key="moveKey(move)"
              type="button"
              class="btn btn-sm"
              @click="preview.commit(move)"
            >
              {{
                move.castle ? 'Castle' : move.promotion?.toUpperCase() || 'Move'
              }}
            </button>
          </div>
          <label class="flex items-center gap-2"
            ><input
              v-model="preview.rotate"
              type="checkbox"
              class="checkbox checkbox-sm"
            />
            Rotate board on handoff</label
          >
          <button
            type="button"
            class="btn btn-sm btn-outline"
            :disabled="preview.handoff || Boolean(preview.game.result)"
            @click="preview.resign()"
          >
            Resign
          </button>
          <button
            type="button"
            class="btn btn-sm"
            @click="preview.start(preview.mode)"
          >
            New match
          </button>
          <button type="button" class="btn btn-sm" @click="view = 'home'">
            Launcher
          </button>
        </aside>
      </section>
      <section
        v-else-if="view === 'collection'"
        class="flex min-h-0 flex-1 flex-col gap-3 p-3"
      >
        <div class="flex flex-wrap items-center gap-2">
          <p class="font-bold">
            Card gallery · {{ filtered.length }} / {{ COLLECTION_CARDS.length }}
          </p>
          <input
            v-model="search"
            aria-label="Find cards"
            placeholder="Find a card"
            class="input input-sm input-bordered"
          />
          <select
            v-model="rarity"
            aria-label="Filter rarity"
            class="select select-sm select-bordered"
          >
            <option value="">All rarities</option>
            <option v-for="tier in tiers" :key="tier" :value="tier">
              {{ tier }}
            </option>
          </select>
        </div>
        <div
          class="kr-scroll grid min-h-0 flex-1 grid-cols-2 content-start gap-3 overflow-y-auto sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7"
        >
          <article
            v-for="card in filtered"
            :key="card.id"
            class="overflow-hidden rounded-xl border border-base-content/20 bg-base-200"
          >
            <div class="relative aspect-[2/3] bg-base-300">
              <img
                v-if="!failedArt.has(card.id)"
                :src="card.artPath"
                alt=""
                class="h-full w-full object-cover"
                loading="lazy"
                @error="failedArt.add(card.id)"
              />
              <span
                v-else
                class="absolute inset-0 grid place-items-center text-xs opacity-70"
                >Art pending</span
              >
            </div>
            <div class="space-y-1 p-2">
              <p class="font-bold">{{ card.title }}</p>
              <p class="text-xs capitalize">
                {{ card.rarity }} · {{ card.points }} pts
              </p>
              <p class="text-xs">{{ card.rules }}</p>
            </div>
          </article>
        </div>
      </section>
    </template>
  </main>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useUserStore } from '~/stores/userStore'
import { useCheckmateChaosPreviewStore } from '~/stores/checkmateChaosPreview'
import { COLLECTION_CARDS } from '~/utils/checkmateChaos/collection'
import { moveKey } from '~/utils/checkmateChaos/chess'
import { squareName } from '~/utils/chessweeper/chessEngine'

const user = useUserStore()
const preview = useCheckmateChaosPreviewStore()
const view = ref<'home' | 'board' | 'collection'>('home')
const rarity = ref('')
const search = ref('')
const failedArt = reactive(new Set<string>())
const tiers = ['common', 'uncommon', 'rare', 'epic']
const modeChoices = [
  {
    id: 'classic',
    label: 'Classic',
    image: '/images/chessweeper/ashen-checkmate.webp',
    hint: 'Local two-player',
  },
  {
    id: '960',
    label: 'Chess960',
    image: '/images/chessweeper/sugarbomb-kingdom.webp',
    hint: 'Random back rank',
  },
  {
    id: 'constructed',
    label: 'Constructed',
    image: '/images/chessweeper/jackpot-apocalypse.webp',
    hint: 'Deck battles · in development',
    disabled: true,
  },
  {
    id: 'shared',
    label: 'Shared',
    image: '/images/checkmate-chaos/shared-mode.webp',
    hint: 'Three public cards · in development',
    disabled: true,
  },
]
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
const side = computed(() =>
  preview.game?.position.t === 1 ? 'White' : 'Black',
)
const resultLabel = computed(() => {
  const result = preview.game?.result
  if (!result) return side.value + ' to move'
  if (result.kind === 'draw') return 'Draw · ' + result.reason
  return (result.winner === 1 ? 'White' : 'Black') + ' wins'
})
const filtered = computed(() =>
  COLLECTION_CARDS.filter(
    (card) =>
      (!rarity.value || card.rarity === rarity.value) &&
      (card.title + ' ' + card.rules)
        .toLowerCase()
        .includes(search.value.toLowerCase()),
  ),
)

function chooseMode(choice: { id: string }) {
  if (choice.id !== 'classic' && choice.id !== '960') return
  if (!Number.isInteger(preview.seed) || preview.seed < 0 || preview.seed > 959)
    preview.seed = 518
  preview.start(choice.id)
  view.value = 'board'
}

function squareLabel(square: number) {
  return squareName(square) + ' ' + (preview.game?.position.b[square] ?? '.')
}
</script>

<style scoped>
.chaos-launch {
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  background: #14101d;
  color: #f5e8d4;
}
.chaos-hero {
  display: flex;
  align-items: center;
  min-height: 0;
  padding: clamp(1rem, 5vw, 4rem);
  background:
    linear-gradient(90deg, #14101df5, #14101d30),
    url('/images/chessweeper/ashen-checkmate.webp') center / cover;
}
.chaos-title h1 {
  font-family: Georgia, serif;
  font-size: clamp(2rem, 6vw, 5rem);
  line-height: 0.95;
  color: #ffe4ad;
  text-shadow: 0 3px 18px #000;
}
.chaos-console {
  min-height: 0;
  max-height: 60%;
  overflow-y: auto;
  padding: 0.5rem;
  --hand-card-max: 9rem;
  --hand-card-vh: 24vh;
}
.chaos-play {
  display: flex;
  background: #171221;
  color: #f5e8d4;
  padding: 0.75rem;
  gap: 0.75rem;
}
.chaos-board-wrap {
  display: grid;
  flex: 1;
  min-width: 0;
  min-height: 0;
  place-items: center;
  container-type: size;
}
.chaos-board,
.chaos-handoff {
  width: min(100cqw, 100cqh);
  aspect-ratio: 1;
}
.chaos-board {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  grid-template-rows: repeat(8, minmax(0, 1fr));
  border: 3px solid #b68f53;
  box-shadow: 0 0 30px #0008;
}
.chaos-handoff {
  display: grid;
  place-content: center;
  gap: 1rem;
  background: #242033;
}
.chaos-square {
  position: relative;
  display: grid;
  place-items: center;
  color: #171221;
  background: #eedcb9;
  font-family: 'Arial Unicode MS', serif;
  font-size: min(9cqw, 9cqh);
  line-height: 1;
}
.chaos-square.chaos-dark {
  background: #9a7d88;
}
.chaos-square.chaos-selected {
  box-shadow: inset 0 0 0 4px #f3c44d;
}
.chaos-square.chaos-target {
  box-shadow: inset 0 0 0 3px #288b70;
}
.chaos-square small {
  position: absolute;
  bottom: 2px;
  left: 2px;
  font-size: 8px;
}
.chaos-controls {
  display: flex;
  flex: 0 0 12rem;
  flex-direction: column;
  gap: 0.5rem;
  overflow-y: auto;
}
@media (orientation: portrait) {
  .chaos-play {
    flex-direction: column;
  }
  .chaos-controls {
    flex: 0 0 auto;
    max-height: 35%;
  }
}
</style>
