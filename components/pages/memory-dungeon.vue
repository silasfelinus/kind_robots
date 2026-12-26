<!-- /components/content/story/memory-dungeon.vue -->
<!-- root div -->
<template>
  <div
    class="kr-surface relative h-full min-h-0 flex-1 select-none gap-0 bg-(--kr-surface)"
    :class="displaySettings.classes"
    @pointerdown.capture="sound.unlock()"
    @keydown.capture="sound.unlock()"
  >
    <div
      v-if="!progressReady"
      class="flex h-full items-center justify-center p-4"
      role="status"
    >
      Checking saved memories…
    </div>
    <memory-dungeon-launcher
      v-else-if="!worldMode && !gameStarted"
      :error="launchError"
      @explore="startOverworld"
      @classic="startClassicFromLauncher"
    />
    <memory-dungeon-sea
      v-else-if="seaMode"
      @leave="((seaMode = false), (earthMode = true))"
      @works="((worksMode = true), (seaMode = false))"
      @choking="((chokingMode = true), (seaMode = false))"
    />
    <memory-dungeon-sublevel
      v-else-if="sublevelMode"
      @leave="((sublevelMode = false), (earthMode = true))"
    />
    <memory-dungeon-sublevel
      v-else-if="chokingMode"
      dungeon="choking"
      @leave="((chokingMode = false), (seaMode = true))"
    />
    <memory-dungeon-sublevel
      v-else-if="worksMode"
      dungeon="works"
      @leave="((worksMode = false), (seaMode = true))"
    />
    <memory-dungeon-sublevel
      v-else-if="drownedMode"
      dungeon="drowned"
      @leave="((drownedMode = false), (earthMode = true))"
    />
    <memory-dungeon-earth
      v-else-if="earthMode"
      @leave="earthMode = false"
      @sea="((seaMode = true), (earthMode = false))"
      @sublevel="((sublevelMode = true), (earthMode = false))"
      @drowned="((drownedMode = true), (earthMode = false))"
    />
    <memory-dungeon-sublevel
      v-else-if="lateDungeon"
      :dungeon="lateDungeon"
      @leave="lateDungeon = null"
    />
    <memory-dungeon-briar-collision
      v-else-if="collisionMode"
      @leave="collisionMode = false"
      @dungeon="lateDungeon = 'briar-vault'"
    />
    <memory-dungeon-earth-collision
      v-else-if="earthCollisionMode"
      @leave="earthCollisionMode = false"
      @dungeon="lateDungeon = 'specimen-stacks'"
    />
    <memory-dungeon-finale-collision
      v-else-if="seaCollisionMode"
      world="e11"
      @leave="seaCollisionMode = false"
      @dungeon="lateDungeon = 'well-of-records'"
    />
    <memory-dungeon-finale-collision
      v-else-if="lastRoadMode"
      world="e12"
      @leave="lastRoadMode = false"
      @dungeon="lateDungeon = 'brine-tunnel'"
    />
    <memory-dungeon-sublevel
      v-else-if="furnaceMode"
      dungeon="furnace"
      @leave="furnaceMode = false"
    />
    <memory-dungeon-hoshimori-night
      v-else-if="hoshimoriNightMode"
      @leave="hoshimoriNightMode = false"
      @furnace="furnaceMode = true"
    />
    <memory-dungeon-hoshimori
      v-else-if="hoshimoriMode"
      @leave="hoshimoriMode = false"
    />
    <memory-dungeon-overworld
      v-else-if="worldMode"
      @leave="worldMode = false"
      @earth="earthMode = true"
      @sea="seaMode = true"
      @hoshimori="hoshimoriMode = true"
      @hoshimori-night="hoshimoriNightMode = true"
      @collision="collisionMode = true"
      @earth-collision="earthCollisionMode = true"
      @sea-collision="seaCollisionMode = true"
      @last-road="lastRoadMode = true"
    />
    <div v-else class="flex min-h-0 flex-1 flex-col">
      <header-page-bar v-if="gameStarted" console-theme="memory-dungeon">
        <div class="md-bar" data-testid="memory-classic-header">
          <h2 class="md-bar-title">🏰 Memory Dungeon</h2>
          <span
            class="md-bar-chip"
            :title="`Level ${level} · ${level * 10}ft below sanity`"
          >
            Lv {{ level }}
          </span>
          <span
            class="md-bar-chip"
            title="Lives remaining"
            :aria-label="`${lives} of ${maxLives} lives remaining`"
          >
            ❤️ {{ lives }}/{{ maxLives }}
          </span>
          <span
            v-if="shieldActive"
            class="md-bar-chip text-info"
            title="Shield active"
          >
            🛡️ <span class="md-bar-label">Shield</span>
          </span>
          <div class="md-bar-actions">
            <button
              v-for="powerup in powerups"
              :key="powerup.id"
              class="btn btn-sm btn-soft btn-secondary"
              type="button"
              :title="powerup.description"
              :aria-label="powerup.name"
              @click="usePowerup(powerup)"
            >
              {{ powerup.icon }}
              <span class="md-bar-label">{{ powerup.name }}</span>
            </button>
          </div>
          <div class="md-bar-end">
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              :class="configOpen ? 'btn-active' : ''"
              title="Dungeon settings"
              :aria-expanded="configOpen"
              @click="configOpen = !configOpen"
            >
              ⚙️
              <span
                class="md-bar-label inline-block max-w-[10rem] truncate align-bottom"
                >{{ deckSummary }}</span
              >
            </button>
            <button
              type="button"
              class="btn btn-ghost btn-sm"
              title="Back to the Memory Dungeon game menu"
              @click="returnToMenu"
            >
              ⌂ <span class="md-bar-label">Menu</span>
            </button>
            <button
              class="btn btn-primary btn-sm btn-square text-base"
              type="button"
              title="Restart dungeon"
              aria-label="Restart dungeon"
              @click="startGame"
            >
              ↺
            </button>
          </div>
        </div>
      </header-page-bar>

      <div v-if="gameStarted" class="relative z-20 shrink-0">
        <Transition name="fade-slide">
          <div
            v-if="configOpen"
            class="absolute right-2 top-2 z-50 flex w-[calc(100vw-1rem)] max-w-lg flex-col gap-3 rounded-2xl border border-base-content/15 bg-base-100/95 p-3 text-base-content shadow-2xl backdrop-blur-md"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="flex items-center gap-2 text-sm font-semibold">
                <span>Difficulty</span>
                <select
                  v-model="pendingDifficulty"
                  class="kr-select-sm bg-base-200"
                >
                  <option
                    v-for="difficulty in memoryStore.difficulties"
                    :key="difficulty.label"
                    :value="difficulty"
                  >
                    {{ difficulty.label }}
                  </option>
                </select>
              </label>

              <span v-if="gameStarted && !gameOver" class="kr-text-dim-xs">
                Deck changes apply when you restart.
              </span>
            </div>

            <memory-dungeon-deck-selector
              :selected="world.deck"
              :mature-available="world.matureAvailable"
              :unlocked-realms="world.unlockedRealms"
              :ready-realms="world.readyRealms"
              @change="world.selectDeck"
            />

            <button
              type="button"
              class="btn btn-primary btn-sm self-end rounded-xl"
              @click="startGame"
            >
              ↺ Restart with these settings
            </button>
          </div>
        </Transition>
      </div>

      <Transition name="slide-down">
        <div
          v-if="challenge.active"
          class="z-10 flex shrink-0 items-center justify-between gap-2 bg-yellow-500 px-3 py-1 text-black"
        >
          <div class="flex min-w-0 items-center gap-2">
            <img
              v-if="challenge.targetImagePath"
              :src="challenge.targetImagePath"
              class="kr-icon-8 shrink-0 rounded border-2 border-black object-cover shadow"
              alt="Challenge target"
            />

            <div class="min-w-0 truncate">
              <span class="font-black">⚔️ CHALLENGE!</span>
              <span class="ml-2 hidden text-sm sm:inline">
                Match this card for <strong>3×</strong> points!
              </span>
            </div>
          </div>

          <div
            class="shrink-0 font-mono text-base font-bold tabular-nums sm:text-lg"
            :class="challenge.timeLeft <= 5 ? 'animate-pulse text-red-800' : ''"
          >
            {{ challenge.timeLeft }}s
          </div>
        </div>
      </Transition>

      <Transition name="award-pop">
        <div
          v-if="award.visible"
          class="pointer-events-none fixed left-1/2 top-1/3 z-100 min-w-55 -translate-x-1/2 rounded-3xl bg-linear-to-br from-yellow-400 via-orange-400 to-red-400 px-8 py-5 text-center text-black shadow-2xl"
        >
          <div class="mb-1 text-5xl drop-shadow">{{ award.icon }}</div>
          <div class="kr-text-black-2xl leading-tight tracking-tight">
            {{ award.title }}
          </div>
          <div class="kr-text-faded-sm-80 mt-1 font-medium">
            {{ award.subtitle }}
          </div>
        </div>
      </Transition>

      <!-- ─── PLAY LAYOUT (board + log, only in-game) ─────────── -->
      <div class="relative flex min-h-0 flex-1 overflow-hidden">
        <div ref="boardPanel" class="min-h-0 flex-1 overflow-hidden p-2 sm:p-3">
          <div
            v-if="memoryStore.isLoading"
            class="flex h-full items-center justify-center"
          >
            <div class="loader"></div>
          </div>

          <div
            v-else-if="gameOver"
            class="flex h-full flex-col items-center justify-center gap-4 text-center"
          >
            <div class="animate-bounce text-7xl">💀</div>

            <h2 class="text-3xl font-black">Dungeon: 1, You: 0</h2>

            <p class="max-w-xs text-sm italic text-gray-400">
              {{ deathFlavor }}
            </p>

            <div class="kr-text-bold-xl">
              Final Score: {{ score.toLocaleString() }}
            </div>

            <button
              class="rounded-lg bg-red-600 px-6 py-2 font-semibold text-white transition hover:bg-red-700 active:scale-95"
              type="button"
              @click="startGame"
            >
              🪦 Try Again, Brave Idiot
            </button>
          </div>

          <div
            v-else
            class="grid h-full w-full place-content-center"
            :class="{ 'board-reveal': revealActive }"
            :style="boardGridStyle"
          >
            <div
              v-for="card in memoryStore.galleryImages"
              :key="card.id"
              :class="[
                'card-container relative aspect-square w-full cursor-pointer overflow-hidden rounded-xl transition-transform duration-200',
                card.matched
                  ? 'card-matched pointer-events-none opacity-40'
                  : 'hover:scale-105 active:scale-95',
                challenge.active &&
                !card.matched &&
                card.galleryName === challenge.targetName
                  ? 'ring-4 ring-yellow-400 ring-offset-2 ring-offset-base-200'
                  : '',
                oracleHighlight &&
                !card.matched &&
                card.galleryName === oracleHighlight
                  ? 'ring-4 ring-blue-400 ring-offset-2 ring-offset-base-200'
                  : '',
              ]"
              @click="handleCardClick(card)"
            >
              <div
                class="card-inner"
                :class="{ flipped: card.flipped || card.matched }"
              >
                <div
                  class="card-back flex h-full w-full items-center justify-center rounded-xl border border-yellow-500/30 bg-linear-to-br from-base-300 via-base-100 to-base-300 text-3xl shadow-inner"
                >
                  🏰
                  <img
                    :src="DEFAULT_BRIAR_CARD_BACK"
                    class="absolute inset-0 h-full w-full object-cover"
                    alt=""
                    draggable="false"
                    @error="hideMissingMemoryCardBack"
                  />
                </div>

                <img
                  class="card-front rounded-xl border border-base-content/10 bg-base-300 shadow-xl"
                  :src="card.imagePath"
                  :alt="card.galleryName"
                  draggable="false"
                />
              </div>
            </div>
          </div>
        </div>

        <aside
          v-if="logOpen"
          class="absolute inset-y-2 left-2 right-2 z-40 flex flex-col overflow-hidden rounded-2xl border border-base-content/20 bg-base-300/95 text-base-content shadow-2xl backdrop-blur-md sm:left-auto sm:w-72 xl:w-80"
        >
          <div
            class="kr-text-eyebrow flex shrink-0 items-center justify-between gap-2 border-b border-base-content/20 bg-base-100/80 px-3 py-2 text-xs tracking-widest text-base-content"
          >
            <span>📜 Dungeon Log</span>
            <button
              type="button"
              class="kr-btn-ghost-xs-lg"
              aria-label="Close dungeon log"
              @click="logOpen = false"
            >
              ✕
            </button>
          </div>

          <div ref="logPanel" class="flex-1 overflow-y-auto p-2">
            <TransitionGroup
              name="log-entry"
              tag="div"
              class="flex flex-col gap-1.5"
            >
              <div
                v-for="entry in dungeonLog"
                :key="entry.id"
                :class="[
                  'rounded-xl border px-2.5 py-2 text-xs font-semibold leading-snug shadow-sm',
                  entry.type === 'match'
                    ? 'border-success/40 bg-success/15 text-success-content'
                    : '',
                  entry.type === 'mismatch'
                    ? 'border-error/40 bg-error/15 text-error-content'
                    : '',
                  entry.type === 'challenge'
                    ? 'border-warning/50 bg-warning/20 text-warning-content'
                    : '',
                  entry.type === 'award'
                    ? 'border-secondary/40 bg-secondary/20 text-secondary-content'
                    : '',
                  entry.type === 'system'
                    ? 'border-base-content/15 bg-base-100 text-base-content'
                    : '',
                ]"
              >
                {{ entry.text }}
              </div>
            </TransitionGroup>
          </div>
        </aside>
      </div>

      <footer
        v-if="gameStarted"
        class="flex shrink-0 items-center gap-2 border-t border-base-content/10 bg-base-300 px-2 py-1.5 text-xs sm:px-3 sm:text-sm"
      >
        <div
          class="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto whitespace-nowrap sm:gap-3"
        >
          <span>
            ⭐ <strong>{{ score.toLocaleString() }}</strong>
          </span>

          <span class="hidden text-base-content/50 sm:inline">
            Best <strong>{{ highScore.toLocaleString() }}</strong>
          </span>

          <span>
            🔥 <strong>{{ streak }}</strong>
          </span>

          <span>
            🃏 <strong>{{ matchedPairs }}/{{ totalPairs }}</strong>
          </span>

          <span
            v-if="levelPairModifier !== 0"
            class="hidden text-info md:inline"
          >
            Next floor:
            <strong>
              {{ levelPairModifier > 0 ? '+' : ''
              }}{{ levelPairModifier }} pairs
            </strong>
          </span>
        </div>

        <div class="flex shrink-0 items-center gap-1">
          <button
            class="kr-btn-ghost-xs-lg"
            type="button"
            @click="logOpen = !logOpen"
          >
            📜
            <span class="hidden sm:inline">{{
              logOpen ? 'Hide log' : 'Log'
            }}</span>
          </button>

          <button
            class="kr-btn-ghost-xs-lg"
            type="button"
            @click="isOpen = !isOpen"
          >
            🏆
            <span class="hidden sm:inline">{{
              isOpen ? 'Hide' : 'Leaders'
            }}</span>
          </button>
        </div>
      </footer>

      <Transition name="fade-slide">
        <div
          v-if="isOpen && gameStarted"
          class="absolute bottom-10 left-2 right-2 z-40 max-h-[min(45dvh,20rem)] overflow-y-auto rounded-2xl border border-base-content/15 bg-base-100/95 px-4 py-3 shadow-2xl backdrop-blur-md sm:left-auto sm:w-96"
        >
          <div class="mb-2 flex items-center justify-between gap-2">
            <h2 class="kr-text-bold-sm">🏆 Global Leaderboard</h2>
            <button
              type="button"
              class="kr-btn-ghost-xs-lg"
              aria-label="Close leaderboard"
              @click="isOpen = false"
            >
              ✕
            </button>
          </div>

          <table class="w-full table-auto text-xs">
            <thead>
              <tr
                class="border-b border-base-content/10 text-left text-gray-400"
              >
                <th class="py-1 pr-4">#</th>
                <th class="py-1 pr-4">Player</th>
                <th class="py-1 text-right">Record</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="(user, index) in leaderboard"
                :key="user.id"
                class="border-b border-base-content/5 transition hover:bg-base-200"
              >
                <td class="py-1 pr-4 text-gray-400">{{ index + 1 }}</td>
                <td class="py-1 pr-4">{{ user.username }}</td>
                <td class="py-1 text-right font-mono">
                  {{ user.matchRecord ?? '—' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Transition>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useMemoryStore } from '@/stores/memoryStore'
import MemoryDungeonOverworld from '@/components/pages/memory-dungeon-overworld.vue'
import MemoryDungeonEarth from '@/components/pages/memory-dungeon-earth.vue'
import MemoryDungeonSea from '@/components/pages/memory-dungeon-sea.vue'
import MemoryDungeonSublevel from '@/components/pages/memory-dungeon-sublevel.vue'
import MemoryDungeonLauncher from '@/components/pages/memory-dungeon-launcher.vue'
import type { MemoryResumeStage } from '~/utils/memoryDungeon/resumeStage'
import MemoryDungeonDeckSelector from '~/components/memory-dungeon/deck-selector.vue'
import { useMemoryWorldStore } from '~/stores/memoryWorldStore'
import {
  makeClassicRun,
  newFinishedRunId,
  type ClassicRunOutcome,
} from '~/utils/memoryDungeon/finishedRuns'
import { useGameSaveStore } from '~/stores/gameSaveStore'
import { useQuestStore } from '~/stores/questStore'
import { useMemoryDisplayStore } from '~/stores/memoryDisplayStore'
import { MemoryDungeonSound } from '~/utils/memoryDungeon/sound'
import { resolveMemoryDungeonDeck } from '~/stores/helpers/memoryDungeonDeckSource'
import { normalizeDungeonDeck } from '~/utils/memoryDungeonDeck'
import {
  DEFAULT_BRIAR_CARD_BACK,
  hideMissingMemoryCardBack,
} from '~/utils/memoryDungeonCardArt'
import { useAchievementStore } from '@/stores/achievementStore'
import { realmGalleryTitle } from '~/utils/memoryDungeon/realmGallery'
import {
  computed,
  nextTick,
  onMounted,
  onUnmounted,
  reactive,
  ref,
  watch,
} from 'vue'
import type { CSSProperties } from 'vue'
import { useArtStore } from '@/stores/artStore'

import type { GalleryImage } from '@/stores/memoryStore'

const world = useMemoryWorldStore()
const saves = useGameSaveStore()
const quests = useQuestStore()
const progressReady = ref(false)
let disposed = false
const displaySettings = useMemoryDisplayStore()
const sound = new MemoryDungeonSound()
const worldMode = ref(false)
const earthMode = ref(false)
const seaMode = ref(false)
const sublevelMode = ref(false)
const drownedMode = ref(false)
const worksMode = ref(false)
const chokingMode = ref(false)
const furnaceMode = ref(false)
const hoshimoriMode = ref(false)
const hoshimoriNightMode = ref(false)
const collisionMode = ref(false)
const earthCollisionMode = ref(false)
const seaCollisionMode = ref(false)
const lastRoadMode = ref(false)
const lateDungeon = ref<
  'briar-vault' | 'specimen-stacks' | 'well-of-records' | 'brine-tunnel' | null
>(null)
const launchError = ref('')
const classicDeckIncludesMature = ref(false)

function returnToMenu(): void {
  finishClassicPage('retired')
  cancelChallenge()
  memoryStore.setGameSuiteDeckResolver(null)
  classicDeckIncludesMature.value = false
  gameStarted.value = false
  configOpen.value = false
}

watch(
  () => world.matureAvailable,
  (allowed) => {
    if (allowed || !classicDeckIncludesMature.value) return
    if (gameStarted.value) {
      returnToMenu()
      launchError.value =
        'Mature-image visibility has changed. Choose a new deck to continue.'
    }
  },
)

function startClassicFromLauncher(): void {
  pendingDifficulty.value = memoryStore.selectedDifficulty
  void startGame()
}

function startOverworld(stage: MemoryResumeStage = 'briar'): void {
  launchError.value = ''
  worldMode.value = true
  earthMode.value = stage === 'earth'
  seaMode.value = stage === 'sea'
  hoshimoriMode.value = stage === 'hoshimori'
  hoshimoriNightMode.value = stage === 'hoshimori-night'
  collisionMode.value = stage === 'collision'
  earthCollisionMode.value = stage === 'earth-collision'
  seaCollisionMode.value = stage === 'sea-collision'
  lastRoadMode.value = stage === 'last-road'
}

const artStore = useArtStore()

type DungeonCard = GalleryImage
type PowerupType = 'lantern' | 'shield' | 'oracle'

interface Powerup {
  id: number
  name: string
  icon: string
  description: string
  type: PowerupType
}

type FloorRewardType =
  | 'maxHp'
  | 'heal'
  | 'fullHeal'
  | 'moreCards'
  | 'lessCards'
  | 'powerup'
  | 'score'

interface FloorReward {
  type: FloorRewardType
  icon: string
  title: string
  subtitle: string
  weight: number
  apply: () => void
}

interface LogEntry {
  id: number
  text: string
  type: 'match' | 'mismatch' | 'challenge' | 'award' | 'system'
}

type ResetGamePayload = {
  level?: number
  pairModifier?: number
}

type MemoryStoreWithFlexibleReset = typeof memoryStore & {
  resetGame: (payload?: ResetGamePayload) => void
}

const memoryStore = useMemoryStore()
const achievementStore = useAchievementStore()

const pendingDifficulty = ref(memoryStore.selectedDifficulty)
const HIGH_SCORE_STORAGE_KEY = 'memoryDungeonHighScore'
const MAX_POSSIBLE_LIVES = 8
const MIN_LEVEL_PAIRS = 4
const MAX_LEVEL_PAIRS = 18
const BASE_MATCH_SCORE = 10
const STREAK_BONUS = 5
const CHALLENGE_MULTIPLIER = 3
const POWERUP_CHANCE = 0.3
const CHALLENGE_EVERY_N = 4
const MAX_POWERUPS = 3

function updateBoardBounds() {
  const element = boardPanel.value

  if (!element) return

  const rect = element.getBoundingClientRect()

  boardBounds.width = rect.width
  boardBounds.height = rect.height
}

async function bindBoardObserver() {
  await nextTick()

  if (boardResizeObserver) {
    boardResizeObserver.disconnect()
    boardResizeObserver = null
  }

  if (!boardPanel.value) return

  updateBoardBounds()

  boardResizeObserver = new ResizeObserver(() => {
    updateBoardBounds()
  })

  boardResizeObserver.observe(boardPanel.value)
}

const POWERUP_DEFS: Omit<Powerup, 'id'>[] = [
  {
    type: 'lantern',
    name: 'Lantern',
    icon: '🔦',
    description: 'Reveal all cards for 2 seconds',
  },
  {
    type: 'shield',
    name: 'Shield',
    icon: '🛡️',
    description: 'Block the next life loss',
  },
  {
    type: 'oracle',
    name: "Oracle's Eye",
    icon: '👁️',
    description: 'Highlight one matching pair for 5 seconds',
  },
]

const MATCH_FLAVORS = [
  'Two relics resonate. The dungeon groans in defeat.',
  'MATCH! You taste glory and pixels in equal measure.',
  'These images were kindred spirits. You merely introduced them.',
  "Pattern identified. The dungeon's memory is worse than yours. Barely.",
  'The cards align! A goblin accountant marks this in the ledger of victory.',
  "Your gaze pierces the dungeon's illusions. Pair confirmed.",
  'A match! Somewhere, a wizard nods approvingly.',
  'Two strangers unite. The dungeon plays soft ambient irony.',
  'Correct! The dungeon rewards you with temporary self-esteem.',
  "Bull's-eye. The dungeon was not expecting that.",
  "These cards knew each other in a past life. You've reunited them.",
  'Match secured. The cryptkeeper tallies another defeat.',
  'The images click into place. A goblin sighs heavily.',
  'Pair found! The dungeon updates its threat assessment of you.',
]

const MISMATCH_FLAVORS = [
  'Not a match. A spectral card-shark snickers from the shadows.',
  'Wrong. The dungeon deals 1 damage. Your dignity survives. Barely.',
  'Mismatch! A dungeon rat notes your failure in its tiny notebook.',
  'Swipe left. These cards were never meant to be.',
  'The dungeon floor opens slightly. Not enough to matter. Yet.',
  'No. Just... no. The cards are embarrassed on your behalf.',
  'Incorrect. A small ghost materializes to judge you silently.',
  'Wrong pair. The dungeon intern logs this in the Failure Ledger.',
  "These images weren't in the same genre. The audacity.",
  'Close, but no. The Oracle chuckles ominously.',
  'Mismatch. The dungeon records this for future mockery.',
  'A goblin somewhere just won a bet against you.',
]

const DEATH_FLAVORS = [
  'A memorial candle will be lit. It is scented like defeat.',
  'The dungeon claims another hero. Press F to pay respects.',
  'Your score is etched into the Wall of Mediocrity.',
  "The dungeon's card-goblin claps slowly. Rhythmically.",
  'Slain by your own memory. A poetic end.',
  "The Oracle whispers: 'Perhaps Wordle is more your speed.'",
  'The dungeon locks the exit. Your score remains as a warning to others.',
  'All your lives, all spent. The dungeon offers its condolences. It is lying.',
]

const LEVEL_FLAVORS = [
  'The floor cracks open. You descend to Level {n}. The air smells of forgotten thumbnails.',
  'Floor cleared! A staircase appears. You ignore the ominous rumbling and press on.',
  'All pairs matched! The dungeon sighs and prepares a harder floor.',
  'FLOOR COMPLETE! The card-goblins regroup. You press forward.',
  "Victory! The dungeon promotes you to 'Slightly Dangerous.' Level {n} begins.",
  "You have defeated this floor's memories. The next floor has even more of them.",
]

const CHALLENGE_START_FLAVORS = [
  "The Oracle speaks: 'Match the shown relic for triple glory, mortal.'",
  'A challenge beacon ignites! Triple points await the worthy.',
  'CHALLENGE ISSUED! The cryptkeeper watches with judgmental eyes.',
  'The dungeon throws down the gauntlet. Do not embarrass yourself.',
  "The Oracle slides a card across the table. 'Find its twin.' The clock begins.",
]

const CHALLENGE_WIN_FLAVORS = [
  'LEGENDARY! Triple points flow like dungeon wine!',
  'The Oracle is shaken. You exceeded its measly expectations.',
  'Challenge slain! A bard will compose a mediocre ballad about this.',
  'Triple score! The dungeon weeps in pattern-recognition defeat.',
  'The Oracle files a formal complaint. It is ignored.',
]

const CHALLENGE_FAIL_FLAVORS = [
  'Challenge expired. The Oracle judges you silently and forever.',
  "Time's up. The cryptkeeper logs this in the Book of Shame.",
  'Challenge failed. The Oracle rescinds 3 style points.',
  'The clock was the real monster. As it always is.',
  'The challenge beacon fades. A goblin shrugs and refunds nothing.',
]

const isOpen = ref(false)
const configOpen = ref(false)
const logOpen = ref(false)
const logPanel = ref<HTMLElement | null>(null)

const maxLives = ref(memoryStore.selectedDifficulty.lives)
const lives = ref(memoryStore.selectedDifficulty.lives)
const levelPairModifier = ref(0)
const score = ref(0)
const highScore = ref(0)
const level = ref(1)
const streak = ref(0)
const matchesSinceChallenge = ref(0)
const gameStarted = ref(false)
const gameOver = ref(false)
let classicRunId: string | null = null
let classicRunDeck = ''
let classicLosses = 0
function finishClassicPage(outcome: ClassicRunOutcome): void {
  if (!classicRunId) return
  world.recordFinishedRun(
    makeClassicRun(classicRunId, new Date().toISOString(), {
      outcome,
      deck: classicRunDeck,
      floor: level.value,
      score: score.value,
      losses: classicLosses,
    }),
  )
  classicRunId = null
}
const soundScene = computed(() => {
  if (!worldMode.value && !gameStarted.value) return 'title'
  if (gameStarted.value || world.state.combat) return 'combat'
  if (hoshimoriNightMode.value || chokingMode.value || drownedMode.value)
    return 'shadow'
  if (seaMode.value || worksMode.value || seaCollisionMode.value) return 'tide'
  if (lastRoadMode.value || lateDungeon.value) return 'finale'
  return world.activeReality === 'e02' ? 'shadow' : 'briar'
})
watch(soundScene, (scene) => sound.setMood(scene), { immediate: true })
watch(
  () => displaySettings.display,
  (prefs) => sound.setPrefs(prefs),
  { immediate: true },
)
watch(
  () => world.state.combat?.state,
  (fight, previous) => {
    if (!fight || !previous || fight.turn <= previous.turn) return
    const events = fight.log.slice(previous.log.length)
    if (fight.outcome === 'victory') sound.play(['victory'])
    else if (fight.outcome === 'defeat') sound.play(['miss'])
    else if (events.some((event) => event.type === 'match'))
      sound.play(['match'])
    else if (events.some((event) => event.type === 'miss')) sound.play(['miss'])
    else sound.play(['turn'])
  },
)
function syncSoundVisibility() {
  sound.setHidden(document.hidden)
}
const levelTransitioning = ref(false)
const deathFlavor = ref('')
const revealActive = ref(false)
const oracleHighlight = ref('')
const shieldActive = ref(false)
const powerups = ref<Powerup[]>([])
const dungeonLog = ref<LogEntry[]>([])

const deckSummary = computed(() => {
  const selected = world.deck
  if (selected.family === 'designed') return 'Enchanted Deck'
  if (selected.family === 'realm')
    return `${realmGalleryTitle(selected.realmId)} Gallery`
  if (selected.family === 'entities') {
    return (
      selected.entityKind.charAt(0).toUpperCase() + selected.entityKind.slice(1)
    )
  }
  if (selected.gallery === 'all')
    return selected.includeMature
      ? 'Public mature only'
      : 'Public non-mature only'
  return `${selected.collectionIds.length} collection(s)`
})

function applyPendingSettings(): void {
  memoryStore.selectedDifficulty = pendingDifficulty.value
}

function loadHighScore() {
  try {
    const storedScore = Number(
      window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY),
    )
    highScore.value = Number.isFinite(storedScore)
      ? Math.max(0, storedScore)
      : 0
  } catch {
    highScore.value = 0
  }
}

function updateHighScore() {
  if (score.value <= highScore.value) return

  highScore.value = score.value

  try {
    window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(score.value))
  } catch {
    // localStorage can be unavailable in privacy modes; the in-memory best still works.
  }
}

async function submitCurrentScore() {
  updateHighScore()
  if (score.value <= 0) return

  await achievementStore.initialize()
  await achievementStore.updateMatchRecord(score.value)

  if (score.value >= 50) {
    await achievementStore.rewardAchievementByCode('memory-master')
  }
}

const challenge = reactive({
  active: false,
  targetName: '',
  targetImagePath: '',
  timeLeft: 15,
  timer: null as ReturnType<typeof setInterval> | null,
})

const award = reactive({
  visible: false,
  icon: '',
  title: '',
  subtitle: '',
  timer: null as ReturnType<typeof setTimeout> | null,
})

let revealTimer: ReturnType<typeof setTimeout> | null = null
let oracleTimer: ReturnType<typeof setTimeout> | null = null
let justMatched = false
let powerupIdCounter = 0
let logId = 0
let prevMatchedNames: string[] = []

const boardPanel = ref<HTMLElement | null>(null)

const boardBounds = reactive({
  width: 0,
  height: 0,
})

let boardResizeObserver: ResizeObserver | null = null

const boardGap = computed(() => {
  if (boardBounds.width < 480) return 6
  if (boardBounds.width < 768) return 8
  return 12
})

async function checkForLevelComplete() {
  if (!gameStarted.value) return
  if (gameOver.value) return
  if (levelTransitioning.value) return
  if (!galleryCards.value.length) return
  if (!galleryCards.value.every((card) => card.matched)) return

  await nextTick()

  if (levelTransitioning.value || gameOver.value) return
  if (!galleryCards.value.every((card) => card.matched)) return

  onLevelComplete()
}

const boardLayout = computed(() => {
  const count = galleryCards.value.length
  const width = Math.floor(boardBounds.width)
  const height = Math.floor(boardBounds.height)

  if (count <= 0 || width <= 0 || height <= 0) {
    return {
      columns: 1,
      rows: 1,
      size: 96,
    }
  }

  let best = {
    columns: Math.ceil(Math.sqrt(count)),
    rows: Math.ceil(count / Math.ceil(Math.sqrt(count))),
    size: -Infinity,
  }

  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns)
    const widthAvailable = width - boardGap.value * (columns - 1)
    const heightAvailable = height - boardGap.value * (rows - 1)
    const size = Math.floor(
      Math.min(widthAvailable / columns, heightAvailable / rows),
    )

    if (size > best.size) {
      best = {
        columns,
        rows,
        size,
      }
    }
  }

  return {
    ...best,
    size: Math.max(1, best.size),
  }
})

const boardGridStyle = computed<CSSProperties>(() => ({
  gridTemplateColumns: `repeat(${boardLayout.value.columns}, minmax(0, ${boardLayout.value.size}px))`,
  gap: `${boardGap.value}px`,
}))

const leaderboard = computed(() => achievementStore.highMatchScores)

const galleryCards = computed(() => memoryStore.galleryImages as DungeonCard[])

const matchedGalleryNames = computed(() => {
  const seen = new Set<string>()

  for (const card of galleryCards.value) {
    if (card.matched) seen.add(card.galleryName)
  }

  return [...seen]
})

const matchedPairs = computed(() => matchedGalleryNames.value.length)
const totalPairs = computed(() => galleryCards.value.length / 2)

const flippedUnmatchedCount = computed(
  () =>
    galleryCards.value.filter((card) => card.flipped && !card.matched).length,
)

watch(gameStarted, async (started) => {
  if (!started) return
  await bindBoardObserver()
})

watch(
  () => galleryCards.value.length,
  async () => {
    if (!gameStarted.value) return
    await nextTick()
    updateBoardBounds()
  },
)

watch(matchedGalleryNames, (newValue) => {
  if (newValue.length < prevMatchedNames.length) {
    prevMatchedNames = []
    return
  }

  const newNames = newValue.filter((name) => !prevMatchedNames.includes(name))

  if (newNames.length > 0) {
    justMatched = true
    newNames.forEach((name) => onMatch(name))

    setTimeout(() => {
      justMatched = false
    }, 80)
  }

  prevMatchedNames = [...newValue]
})

watch(flippedUnmatchedCount, (newValue, oldValue) => {
  if (
    newValue === 0 &&
    oldValue === 2 &&
    !justMatched &&
    gameStarted.value &&
    !gameOver.value &&
    !levelTransitioning.value
  ) {
    onMismatch()
  }
})

watch(
  () => memoryStore.gameWon,
  (won) => {
    if (!won) return
    sound.play(['victory'])
    void checkForLevelComplete()
  },
)

function pick<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)] as T
}

function addLog(text: string, type: LogEntry['type'] = 'system') {
  dungeonLog.value.unshift({ id: logId++, text, type })

  if (dungeonLog.value.length > 60) {
    dungeonLog.value.pop()
  }
}

function showAward(icon: string, title: string, subtitle: string) {
  if (award.timer) clearTimeout(award.timer)

  Object.assign(award, {
    visible: true,
    icon,
    title,
    subtitle,
  })

  addLog(`🏅 ${title} — ${subtitle}`, 'award')

  award.timer = setTimeout(() => {
    award.visible = false
  }, 2800)
}

async function resetBoardForCurrentLevel() {
  prevMatchedNames = []
  justMatched = false
  revealActive.value = false
  oracleHighlight.value = ''

  const flexibleMemoryStore = memoryStore as MemoryStoreWithFlexibleReset

  await flexibleMemoryStore.resetGame({
    level: level.value,
    pairModifier: levelPairModifier.value,
  })
}

async function startGame() {
  configOpen.value = false
  isOpen.value = false
  logOpen.value = false
  applyPendingSettings()
  maxLives.value = memoryStore.selectedDifficulty.lives
  lives.value = maxLives.value
  levelPairModifier.value = 0
  score.value = 0
  level.value = 1
  streak.value = 0
  matchesSinceChallenge.value = 0
  gameOver.value = false
  levelTransitioning.value = false
  powerups.value = []
  shieldActive.value = false
  dungeonLog.value = []
  deathFlavor.value = ''
  cancelChallenge()

  if (award.timer) clearTimeout(award.timer)
  if (revealTimer) clearTimeout(revealTimer)
  if (oracleTimer) clearTimeout(oracleTimer)

  award.visible = false

  world.hydrate()
  const selection = normalizeDungeonDeck({
    ...world.deck,
    collectionIds: [...world.deck.collectionIds],
  })
  // A single expedition has one memory of every picture used on earlier floors.
  // Each new floor draws again from the chosen source, excluding those images.
  const runSeenImages = new Set<string>()
  memoryStore.setGameSuiteDeckResolver(async (needed) => {
    const paths = await resolveMemoryDungeonDeck(selection, needed, 0, [
      ...runSeenImages,
    ])
    for (const path of paths) runSeenImages.add(path)
    return paths
  })
  launchError.value = ''
  classicDeckIncludesMature.value = selection.includeMature
  await resetBoardForCurrentLevel()

  if (!memoryStore.galleryImages.length) {
    addLog(
      memoryStore.notification?.message ||
        'The dungeon could not find enough playable images. Pick a collection with image cards first.',
      'system',
    )
    launchError.value =
      memoryStore.notification?.message ||
      'The selected image source cannot fill this board. Choose more eligible images.'
    memoryStore.setGameSuiteDeckResolver(null)
    classicDeckIncludesMature.value = false
    gameStarted.value = false
    return
  }

  classicRunId = newFinishedRunId()
  classicRunDeck = deckSummary.value
  classicLosses = 0
  gameStarted.value = true
  quests.record('memory-dungeon', 'classic-started')

  await nextTick()
  await bindBoardObserver()

  addLog(
    '⚔️ You descend into the Memory Dungeon. The air smells of forgotten images.',
    'system',
  )
  addLog(
    '🗺️ Tip: Match pairs to score. Challenges award 3× points. Floor rewards are random.',
    'system',
  )
}

definePageMeta({ ssr: false })

function handleCardClick(card: DungeonCard) {
  if (!gameStarted.value || gameOver.value || levelTransitioning.value) return
  if (card.matched) return
  memoryStore.flipCard(card)
}

function onMatch(matchedName: string) {
  if (!gameStarted.value || gameOver.value || levelTransitioning.value) return
  sound.play(['match'])
  quests.record('memory-dungeon', 'classic-pair')

  streak.value++
  matchesSinceChallenge.value++

  let points = BASE_MATCH_SCORE + (streak.value - 1) * STREAK_BONUS

  if (challenge.active && matchedName === challenge.targetName) {
    points *= CHALLENGE_MULTIPLIER
    quests.record('memory-dungeon', 'classic-challenge')
    cancelChallenge()
    addLog(pick(CHALLENGE_WIN_FLAVORS), 'challenge')
    showAward('🏆', 'CHALLENGER SLAYER', 'The Oracle has been bested.')
  }

  score.value += points
  updateHighScore()

  addLog(`${pick(MATCH_FLAVORS)} (+${points})`, 'match')

  const streakAward = [
    {
      n: 3,
      icon: '🔥',
      title: 'ON FIRE!',
      sub: '3 in a row. The dungeon is sweating.',
    },
    {
      n: 5,
      icon: '⚡',
      title: 'LIGHTNING MIND',
      sub: '5 consecutive. Are you even human?',
    },
    {
      n: 8,
      icon: '🌊',
      title: 'UNSTOPPABLE',
      sub: '8 in a row. The dungeon weeps.',
    },
    {
      n: 12,
      icon: '👑',
      title: 'DUNGEON KING',
      sub: '12 in a row. The Oracle surrenders.',
    },
  ].find((awardEntry) => awardEntry.n === streak.value)

  if (streakAward) {
    showAward(streakAward.icon, streakAward.title, streakAward.sub)
  }

  if (lives.value === 1 && streak.value % 2 === 0) {
    showAward('💀', "DEATH'S DOOR", 'Matched with 1 life remaining. Chilling.')
  }

  if (!challenge.active && matchesSinceChallenge.value >= CHALLENGE_EVERY_N) {
    const unmatched = galleryCards.value.filter((card) => !card.matched)

    if (unmatched.length >= 4) {
      startChallenge()
      matchesSinceChallenge.value = 0
    }
  }

  if (Math.random() < POWERUP_CHANCE) {
    grantPowerup()
  }

  void checkForLevelComplete()
}

function onMismatch() {
  if (!gameStarted.value || gameOver.value || levelTransitioning.value) return
  sound.play(['miss'])

  streak.value = 0

  if (shieldActive.value) {
    shieldActive.value = false
    addLog(
      '🛡️ Your shield absorbs the blow! A goblin looks deeply disappointed.',
      'system',
    )
    return
  }

  lives.value--
  classicLosses++

  addLog(
    `${pick(MISMATCH_FLAVORS)} [♥ ${lives.value}/${maxLives.value}]`,
    'mismatch',
  )

  if (lives.value <= 0) {
    setTimeout(triggerGameOver, 700)
  }
}

function triggerGameOver() {
  if (gameOver.value) return

  gameOver.value = true
  finishClassicPage('defeat')
  levelTransitioning.value = false
  cancelChallenge()
  deathFlavor.value = pick(DEATH_FLAVORS)
  addLog('💀 GAME OVER. The dungeon claims your score as a trophy.', 'system')
  void submitCurrentScore()
}

function onLevelComplete() {
  if (levelTransitioning.value || gameOver.value) return
  levelTransitioning.value = true
  quests.record('memory-dungeon', 'classic-floor')

  const completedLevel = level.value
  const wasFlawless = lives.value === maxLives.value
  const bonus = completedLevel * 50

  score.value += bonus
  updateHighScore()

  cancelChallenge()
  matchesSinceChallenge.value = 0
  oracleHighlight.value = ''

  // ── GUARANTEED FLOOR HEAL ─────────────────────────────────────────
  if (!wasFlawless) {
    lives.value = Math.min(lives.value + 1, maxLives.value)
    addLog('🏥 Floor cleared — wounds tended. You limp onward.', 'system')
  } else {
    addLog('🧠 MIND PALACE — Flawless floor! The dungeon is appalled.', 'award')
  }
  // ─────────────────────────────────────────────────────────────────

  const message = pick(LEVEL_FLAVORS).replace('{n}', String(level.value + 1))
  addLog(`🎉 ${message}`, 'system')
  addLog(`✨ Level ${completedLevel} Bonus: +${bonus} pts`, 'system')

  grantFloorReward(wasFlawless) // random bonus on top, as before
  void submitCurrentScore()

  setTimeout(async () => {
    level.value++
    streak.value = 0

    await resetBoardForCurrentLevel()

    if (!memoryStore.galleryImages.length) {
      deathFlavor.value =
        memoryStore.notification?.message ||
        'The selected collection cannot fill the next floor. Choose a bigger deck from the menu.'
      gameOver.value = true
      finishClassicPage('deck-exhausted')
      addLog(deathFlavor.value, 'system')
    }

    await nextTick()
    updateBoardBounds()
    levelTransitioning.value = false
  }, 1400)
}

function startChallenge() {
  const unmatched = galleryCards.value.filter((card) => !card.matched)

  if (unmatched.length < 4) return

  const target = pick(unmatched)

  challenge.active = true
  challenge.targetName = target.galleryName
  challenge.targetImagePath = target.imagePath
  challenge.timeLeft = 15

  if (challenge.timer) clearInterval(challenge.timer)

  challenge.timer = setInterval(() => {
    challenge.timeLeft--

    if (challenge.timeLeft <= 0) {
      failChallenge()
    }
  }, 1000)

  addLog(pick(CHALLENGE_START_FLAVORS), 'challenge')
}

function cancelChallenge() {
  if (challenge.timer) {
    clearInterval(challenge.timer)
    challenge.timer = null
  }

  challenge.active = false
}

function failChallenge() {
  cancelChallenge()
  addLog(pick(CHALLENGE_FAIL_FLAVORS), 'challenge')
}

function grantPowerup() {
  if (powerups.value.length >= MAX_POWERUPS) return

  const available = POWERUP_DEFS.filter((powerup) => {
    const alreadyHasShield =
      shieldActive.value ||
      powerups.value.some((storedPowerup) => storedPowerup.type === 'shield')

    if (powerup.type === 'shield' && alreadyHasShield) {
      return false
    }

    return true
  })

  if (!available.length) return

  const powerup = pick(available)

  powerups.value.push({
    ...powerup,
    id: powerupIdCounter++,
  })

  addLog(
    `✨ Powerup dropped: ${powerup.icon} ${powerup.name} — ${powerup.description}`,
    'system',
  )
}

function getWeightedReward(rewards: FloorReward[]): FloorReward | null {
  const available = rewards.filter((reward) => reward.weight > 0)
  const totalWeight = available.reduce((sum, reward) => sum + reward.weight, 0)

  if (!available.length || totalWeight <= 0) return null

  let roll = Math.random() * totalWeight

  for (const reward of available) {
    roll -= reward.weight

    if (roll <= 0) {
      return reward
    }
  }

  return available.at(-1) ?? null
}

function grantFloorReward(wasFlawless: boolean) {
  const nextPairTotal = totalPairs.value
  const canGainMaxHp = maxLives.value < MAX_POSSIBLE_LIVES
  const canHeal = lives.value < maxLives.value
  const canReduceCards = nextPairTotal > MIN_LEVEL_PAIRS
  const canAddCards = nextPairTotal < MAX_LEVEL_PAIRS
  const canGainPowerup = powerups.value.length < MAX_POWERUPS

  const rewards: FloorReward[] = [
    {
      type: 'maxHp',
      icon: '💖',
      title: 'HEART CONTAINER',
      subtitle: '+1 Max HP. Your organs file a thank-you note.',
      weight: canGainMaxHp ? 16 : 0,
      apply: () => {
        maxLives.value++
        lives.value = Math.min(lives.value + 1, maxLives.value)
      },
    },
    {
      type: 'heal',
      icon: '❤️‍🔥',
      title: 'FIELD MEDICINE',
      subtitle: 'Heal 1 HP. Probably not sterile. Still useful.',
      weight: canHeal ? 22 : 4,
      apply: () => {
        lives.value = Math.min(lives.value + 1, maxLives.value)
      },
    },
    {
      type: 'fullHeal',
      icon: '✨',
      title: 'RESTORATIVE NONSENSE',
      subtitle: 'Fully healed. The dungeon hates wellness culture.',
      weight: lives.value < maxLives.value - 1 ? 10 : 0,
      apply: () => {
        lives.value = maxLives.value
      },
    },
    {
      type: 'moreCards',
      icon: '🃏',
      title: 'DEEPER FLOOR',
      subtitle: '+1 pair next level. More cards, more hubris.',
      weight: canAddCards ? 14 : 0,
      apply: () => {
        levelPairModifier.value++
      },
    },
    {
      type: 'lessCards',
      icon: '🍀',
      title: 'MERCIFUL STAIRCASE',
      subtitle: '-1 pair next level. Suspiciously kind.',
      weight: canReduceCards ? 10 : 0,
      apply: () => {
        levelPairModifier.value--
      },
    },
    {
      type: 'powerup',
      icon: '🎁',
      title: 'DUNGEON LOOT',
      subtitle: 'Gain a random powerup. Probably cursed. Enjoy.',
      weight: canGainPowerup ? 18 : 0,
      apply: () => {
        grantPowerup()
      },
    },
    {
      type: 'score',
      icon: '💰',
      title: 'GOBLIN CASHBACK',
      subtitle: `+${level.value * 75} points. Financially irresponsible.`,
      weight: 12,
      apply: () => {
        score.value += level.value * 75
      },
    },
  ]

  if (wasFlawless && canGainMaxHp) {
    rewards.push({
      type: 'maxHp',
      icon: '👑',
      title: 'FLAWLESS HEART',
      subtitle: '+1 Max HP for a perfect floor. Grossly competent.',
      weight: 20,
      apply: () => {
        maxLives.value++
        lives.value = maxLives.value
      },
    })
  }

  const reward = getWeightedReward(rewards)

  if (!reward) return

  reward.apply()
  updateHighScore()

  showAward(reward.icon, reward.title, reward.subtitle)
  addLog(`🎲 Floor reward: ${reward.title} — ${reward.subtitle}`, 'award')
}

function usePowerup(powerup: Powerup) {
  powerups.value = powerups.value.filter(
    (storedPowerup) => storedPowerup.id !== powerup.id,
  )

  if (powerup.type === 'lantern') {
    revealActive.value = true

    addLog(
      '🔦 Lantern ignites! Cards revealed for 2 seconds. Memorize fast.',
      'system',
    )

    if (revealTimer) clearTimeout(revealTimer)

    revealTimer = setTimeout(() => {
      revealActive.value = false
    }, 2000)

    return
  }

  if (powerup.type === 'shield') {
    shieldActive.value = true

    addLog(
      '🛡️ Shield raised! Your next mistake shall be forgiven. This time.',
      'system',
    )

    return
  }

  if (powerup.type === 'oracle') {
    const unmatched = galleryCards.value.filter((card) => !card.matched)
    const nameCount = new Map<string, number>()

    unmatched.forEach((card) => {
      nameCount.set(
        card.galleryName,
        (nameCount.get(card.galleryName) ?? 0) + 1,
      )
    })

    const pairs = [...nameCount.entries()]
      .filter(([, count]) => count >= 2)
      .map(([name]) => name)

    if (!pairs.length) return

    oracleHighlight.value = pick(pairs)

    addLog(
      '👁️ The Oracle highlights a matching pair. Find the blue glow.',
      'system',
    )

    if (oracleTimer) clearTimeout(oracleTimer)

    oracleTimer = setTimeout(() => {
      oracleHighlight.value = ''
    }, 5000)
  }
}

onMounted(async () => {
  document.addEventListener('visibilitychange', syncSoundVisibility)
  syncSoundVisibility()
  displaySettings.hydrate()
  // Do not mount the launcher or any chapter until the shared save has had
  // the opportunity to restore storage on this device.
  try {
    await saves.prepare('memory-dungeon')
  } finally {
    if (!disposed) {
      quests.load('memory-dungeon')
      world.hydrate()
      loadHighScore()
      saves.watch('memory-dungeon')
      progressReady.value = true
    }
  }
  if (disposed) return

  if (!achievementStore.highMatchScores.length) {
    await achievementStore.fetchHighMatchScores()
  }

  await artStore.initialize({
    fetchRemote: false,
    hydrateImages: true,
    initializeCollections: false,
  })

  window.addEventListener('resize', updateBoardBounds)

  if (gameStarted.value) {
    await bindBoardObserver()
  }
})

onUnmounted(() => {
  disposed = true
  saves.unwatch('memory-dungeon')
  document.removeEventListener('visibilitychange', syncSoundVisibility)
  sound.dispose()
  cancelChallenge()

  window.removeEventListener('resize', updateBoardBounds)

  if (boardResizeObserver) {
    boardResizeObserver.disconnect()
    boardResizeObserver = null
  }

  if (revealTimer) clearTimeout(revealTimer)
  if (oracleTimer) clearTimeout(oracleTimer)
  if (award.timer) clearTimeout(award.timer)
})
</script>

<style scoped>
.card-container {
  perspective: 900px;
}

.card-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.55s ease;
}

.card-inner.flipped {
  transform: rotateY(180deg);
}

.card-front,
.card-back {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  border-radius: 0.75rem;
  object-fit: cover;
}

.card-front {
  transform: rotateY(180deg);
}

.board-reveal .card-container:not(.card-matched) .card-inner:not(.flipped) {
  transform: rotateY(180deg);
}

.loader {
  width: 44px;
  height: 44px;
  border: 4px solid rgba(255, 255, 255, 0.15);
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.25s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  transform: translateY(-100%);
  opacity: 0;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.3s ease;
}

.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.award-pop-enter-active {
  transition: all 0.38s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.award-pop-leave-active {
  transition: all 0.22s ease-in;
}

.award-pop-enter-from,
.award-pop-leave-to {
  opacity: 0;
  transform: translate(-50%, -18px) scale(0.6);
}

.award-pop-enter-to,
.award-pop-leave-from {
  opacity: 1;
  transform: translate(-50%, 0) scale(1);
}

.log-entry-enter-active {
  transition: all 0.2s ease;
}

.log-entry-enter-from {
  opacity: 0;
  transform: translateX(-12px);
}

.card-matched {
  transition: opacity 0.4s ease;
}

/* ─── SPLASH SCREEN ──────────────────────────────────────── */
.splash-screen {
  background: radial-gradient(ellipse at center, #1a0a2e 0%, #000 100%);
}

.splash-img {
  filter: brightness(0.88) contrast(1.08) saturate(1.1);
  animation: splash-breathe 9s ease-in-out infinite;
}

@keyframes splash-breathe {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.04);
  }
}

.splash-vignette {
  background: radial-gradient(
    ellipse at center,
    transparent 38%,
    rgba(0, 0, 0, 0.55) 78%,
    rgba(0, 0, 0, 0.9) 100%
  );
}

.splash-title {
  font-family: 'Cinzel', 'Times New Roman', serif;
  letter-spacing: 0.08em;
  text-shadow:
    0 0 8px rgba(255, 180, 50, 0.5),
    0 0 24px rgba(255, 80, 0, 0.4),
    2px 2px 0 #000,
    -1px -1px 0 #000;
  animation: title-glow 4s ease-in-out infinite;
}

@keyframes title-glow {
  0%,
  100% {
    text-shadow:
      0 0 8px rgba(255, 180, 50, 0.5),
      0 0 24px rgba(255, 80, 0, 0.4),
      2px 2px 0 #000;
  }
  50% {
    text-shadow:
      0 0 14px rgba(255, 220, 100, 0.85),
      0 0 40px rgba(255, 100, 0, 0.6),
      2px 2px 0 #000;
  }
}

.splash-enter-btn:hover {
  transform: scale(1.05);
  box-shadow:
    0 0 0 4px rgba(255, 200, 0, 0.6),
    0 0 50px rgba(255, 120, 0, 0.75),
    0 10px 30px rgba(0, 0, 0, 0.7);
}

.splash-enter-btn:active {
  transform: scale(0.97);
}

@keyframes enter-pulse {
  0%,
  100% {
    box-shadow:
      0 0 0 3px rgba(255, 200, 0, 0.4),
      0 0 30px rgba(255, 100, 0, 0.5),
      0 8px 24px rgba(0, 0, 0, 0.6);
  }
  50% {
    box-shadow:
      0 0 0 5px rgba(255, 200, 0, 0.65),
      0 0 55px rgba(255, 150, 0, 0.75),
      0 8px 24px rgba(0, 0, 0, 0.6);
  }
}

.torch {
  position: absolute;
  font-size: 2.5rem;
  pointer-events: none;
  filter: drop-shadow(0 0 12px rgba(255, 140, 0, 0.8));
  animation:
    flicker 0.18s steps(2) infinite,
    sway 3s ease-in-out infinite;
}

.torch-left {
  top: 30%;
  left: 5%;
}

.torch-right {
  top: 30%;
  right: 5%;
}

@keyframes flicker {
  0% {
    opacity: 0.85;
    transform: scale(1) rotate(-2deg);
  }
  50% {
    opacity: 1;
    transform: scale(1.05) rotate(2deg);
  }
  100% {
    opacity: 0.9;
    transform: scale(0.98);
  }
}

@keyframes sway {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-4px);
  }
}

.splash-enter-btn {
  background: linear-gradient(135deg, #dc2626 0%, #ea580c 50%, #facc15 100%);
  color: #1a0a0a;
  font-weight: 900;
  letter-spacing: 0.08em;
  padding: 0.8rem 1.4rem;
  border-radius: 9999px;
  text-shadow: 0 1px 0 rgba(255, 255, 255, 0.3);
  box-shadow:
    0 0 0 3px rgba(255, 200, 0, 0.4),
    0 0 30px rgba(255, 100, 0, 0.5),
    0 8px 24px rgba(0, 0, 0, 0.6);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease;
  animation: enter-pulse 2.4s ease-in-out infinite;
}

@media (min-width: 640px) {
  .splash-enter-btn {
    padding: 0.9rem 2.4rem;
    font-size: 1.1rem;
    letter-spacing: 0.1em;
  }
}
</style>
