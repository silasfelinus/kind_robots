<template>
  <main
    class="kr-surface flex h-full min-h-0 flex-col overflow-hidden"
    :class="{ 'chaos-text-scaled': settings.preferences.textSize !== 'normal' }"
    :style="textScaleStyle"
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
          <img
            v-if="heroSource"
            :key="heroSource"
            :src="heroSource"
            alt=""
            class="chaos-hero-art"
            @error="failedHero = heroSource"
          />
          <div class="chaos-story">
            <p class="text-xs font-bold uppercase tracking-[0.35em]">
              An impossible game of chess
            </p>
            <p class="chaos-tagline">Every square holds a surprise.</p>
          </div>
        </div>
        <div class="chaos-console kr-scroll">
          <div
            class="flex shrink-0 flex-wrap items-center justify-center gap-2"
          >
            <button
              type="button"
              class="btn btn-sm"
              :class="{ 'btn-primary': modeGroup === 'battles' }"
              :aria-pressed="modeGroup === 'battles'"
              @click="modeGroup = 'battles'"
            >
              Battles
            </button>
            <button
              type="button"
              class="btn btn-sm"
              :class="{ 'btn-primary': modeGroup === 'adventures' }"
              :aria-pressed="modeGroup === 'adventures'"
              @click="modeGroup = 'adventures'"
            >
              Adventures
            </button>
            <button type="button" class="btn btn-sm" @click="view = 'tutorial'">
              Tutorial
            </button>
            <button type="button" class="btn btn-sm" @click="view = 'settings'">
              Settings
            </button>
          </div>
          <KrChoiceHand
            :choices="modeChoices"
            :deal-key="modeGroup"
            :animate="false"
            testid-prefix="chaos-mode"
            @play="chooseMode"
          />
          <div class="flex flex-wrap items-center justify-center gap-2">
            <button
              v-if="preview.game"
              type="button"
              class="btn btn-sm"
              @click="view = 'board'"
            >
              Continue
            </button>
            <button
              type="button"
              class="btn btn-sm"
              @click="view = 'collection'"
            >
              Collection & packs
            </button>
            <button
              type="button"
              class="btn btn-sm"
              @click="view = 'achievements'"
            >
              Achievements
            </button>
            <button type="button" class="btn btn-sm" @click="view = 'quests'">
              Quests
            </button>
            <button
              type="button"
              class="btn btn-sm"
              @click="view = 'scrapbook'"
            >
              Scrapbook
            </button>
            <button type="button" class="btn btn-sm" @click="view = 'decks'">
              Decks
            </button>
            <button type="button" class="btn btn-sm" @click="view = 'review'">
              Card review
            </button>
          </div>
          <button
            v-if="constructed.run && constructed.mode !== 'roguelite'"
            type="button"
            class="btn btn-sm"
            @click="chooseMode({ id: 'roguelite' })"
          >
            Continue solo run
          </button>
          <button
            v-if="constructed.match || constructed.draft"
            type="button"
            class="btn btn-sm btn-outline"
            @click="view = 'constructed'"
          >
            Continue
            {{
              constructed.draft
                ? 'draft'
                : constructed.mode === 'roguelite'
                  ? 'solo run'
                  : constructed.mode === 'shared'
                    ? 'Shared'
                    : 'Constructed'
            }}
          </button>
          <div class="flex flex-wrap justify-center gap-2">
            <button
              v-if="story.story"
              type="button"
              class="btn btn-sm"
              @click="openStory('story', true)"
            >
              Continue campaign
            </button>
            <button
              v-if="story.puzzle"
              type="button"
              class="btn btn-sm"
              @click="openStory('puzzles', true)"
            >
              Continue puzzle
            </button>
          </div>
        </div>
      </div>
      <section
        v-else-if="view === 'setup'"
        class="kr-scroll grid min-h-0 flex-1 place-items-center overflow-y-auto p-4"
        data-testid="chaos-classic-setup"
      >
        <div class="w-full max-w-lg space-y-4 rounded-2xl bg-base-200 p-4">
          <p class="text-xl font-bold">
            {{ setupMode === '960' ? 'Chess960' : 'Classic' }}
          </p>
          <div class="flex flex-wrap items-center gap-3">
            <label class="flex items-center gap-2 text-xs">
              Opponent
              <select
                v-model="preview.opponent"
                class="select select-bordered select-sm"
              >
                <option value="local">Pass and play</option>
                <option value="cpu">Computer</option>
              </select>
            </label>
            <label
              v-if="preview.opponent === 'cpu'"
              class="flex items-center gap-2 text-xs"
            >
              Difficulty
              <select
                v-model="preview.difficulty"
                class="select select-bordered select-sm"
              >
                <option value="easy">Easy</option>
                <option value="normal">Normal</option>
                <option value="hard">Hard</option>
              </select>
            </label>
            <label
              v-if="setupMode === '960'"
              class="flex items-center gap-2 text-xs"
            >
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
              v-if="setupMode === '960'"
              type="button"
              class="btn btn-sm btn-outline"
              @click="preview.seed = Math.floor(Math.random() * 960)"
            >
              Shuffle
            </button>
          </div>
          <p v-if="preview.game && !preview.game.result" role="status">
            Starting a new match replaces your current local chess match.
          </p>
          <button
            type="button"
            class="btn btn-primary w-full"
            @click="startClassic"
          >
            {{
              preview.game && !preview.game.result
                ? 'Replace match'
                : 'Start match'
            }}
          </button>
          <button
            v-if="preview.game"
            type="button"
            class="btn btn-outline w-full"
            @click="view = 'board'"
          >
            Resume existing
            {{ preview.mode === '960' ? 'Chess960' : 'Classic' }}
          </button>
          <button
            type="button"
            class="btn btn-outline w-full"
            @click="openOnline(setupMode)"
          >
            Play a friend online
          </button>
        </div>
      </section>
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
          <div
            v-else
            class="chaos-board"
            :style="settings.style"
            aria-label="Chess board"
          >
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
              :disabled="preview.cpuTurn || Boolean(preview.game.result)"
              @click="preview.select(square)"
            >
              <span
                :style="
                  settings.pieceArt(preview.game.position.b[square] ?? '.')
                "
                >{{
                  settings.piece(preview.game.position.b[square] ?? '.', glyphs)
                }}</span
              >
              <small v-if="settings.preferences.coordinates">{{
                squareName(square)
              }}</small>
            </button>
          </div>
        </div>
        <aside class="chaos-controls kr-scroll">
          <p class="text-xs uppercase tracking-widest opacity-70">
            {{ preview.mode === '960' ? 'Chess960' : 'Classic' }} ·
            {{ preview.activeOpponent === 'cpu' ? 'CPU' : 'Local' }}
          </p>
          <p class="text-2xl font-bold" role="status">{{ resultLabel }}</p>
          <CheckmateChaosMoveLog :moves="preview.game.publicMoves" />
          <div v-if="preview.cpuTurn" class="flex flex-col gap-1" role="status">
            <p>
              {{
                preview.cpuBusy
                  ? 'Computer thinking…'
                  : preview.cpuError || 'Computer turn'
              }}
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
            @click="chooseMode({ id: preview.mode })"
          >
            New match
          </button>
          <button type="button" class="btn btn-sm" @click="view = 'home'">
            Launcher
          </button>
        </aside>
      </section>
      <section
        v-else-if="view === 'online-draft'"
        class="flex min-h-0 flex-1 flex-col"
      >
        <div class="flex shrink-0 flex-wrap justify-center gap-2 p-2">
          <button
            type="button"
            class="btn btn-sm"
            :aria-pressed="onlineMode === 'standard'"
            @click="onlineMode = 'standard'"
          >
            Standard
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :aria-pressed="onlineMode === 'compact'"
            @click="onlineMode = 'compact'"
          >
            Compact
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :aria-pressed="onlineMode === 'constructed'"
            @click="onlineMode = 'constructed'"
          >
            Saved deck
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :aria-pressed="onlineMode === 'classic'"
            @click="onlineMode = 'classic'"
          >
            Classic
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :aria-pressed="onlineMode === '960'"
            @click="onlineMode = '960'"
          >
            Chess960
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :aria-pressed="onlineMode === 'shared'"
            @click="onlineMode = 'shared'"
          >
            Shared
          </button>
        </div>
        <CheckmateChaosOnlineDraft
          :key="onlineMode"
          :compact="onlineMode === 'compact'"
          :constructed="onlineMode === 'constructed'"
          :public-mode="publicOnlineMode"
        />
      </section>
      <CheckmateChaosConstructedPreview
        v-else-if="view === 'constructed'"
        @online="openOnline"
      />
      <CheckmateChaosCardReview v-else-if="view === 'review'" />
      <CheckmateChaosCollection v-else-if="view === 'collection'" />
      <CheckmateChaosCollection
        v-else-if="view === 'achievements'"
        initial-pane="achievements"
      />
      <CheckmateChaosCollection
        v-else-if="view === 'quests'"
        initial-pane="quests"
      />
      <CheckmateChaosScrapbook
        v-else-if="view === 'scrapbook'"
        :history="scrapbook"
      />
      <CheckmateChaosDeckBuilder v-else-if="view === 'decks'" />
      <CheckmateChaosStoryConsole v-else-if="view === 'story'" />
      <CheckmateChaosTutorial
        v-else-if="view === 'tutorial'"
        @done="view = 'home'"
      />
      <section
        v-else-if="view === 'settings'"
        class="kr-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4"
      >
        <div
          class="mx-auto w-full max-w-xl space-y-4 rounded-2xl bg-base-200 p-4"
        >
          <p class="text-lg font-bold">Local play settings</p>
          <GameHeaderPin />
          <section
            v-if="progress.account !== null"
            aria-label="Account progress"
            class="space-y-2 rounded border border-base-content/20 p-2"
          >
            <p class="font-bold">Cross-device local matches and settings</p>
            <p class="text-xs" role="status">{{ progress.message }}</p>
            <button
              class="btn btn-sm"
              type="button"
              :disabled="progress.busy"
              @click="progress.reconcile('check')"
            >
              Check account progress
            </button>
            <div v-if="progress.choice" class="flex flex-wrap gap-1">
              <button
                class="btn btn-sm"
                type="button"
                :disabled="progress.busy"
                @click="progress.reconcile('device')"
              >
                Keep device matches and settings
              </button>
              <button
                class="btn btn-sm"
                type="button"
                :disabled="progress.busy"
                @click="restoreAccountProgress"
              >
                Use account matches and settings
              </button>
            </div>
            <p class="text-xs opacity-70">
              After the first successful sync, local matches and settings
              autosave. Solo runs keep their existing account controls;
              collection and currency stay server-owned.
            </p>
          </section>
          <label class="flex items-center justify-between gap-2">
            Board skin
            <select
              v-model="settings.preferences.board"
              class="select select-sm"
              @change="settings.save()"
            >
              <option value="ashen">Ashen</option>
              <option value="sugarbomb">Sugarbomb</option>
              <option value="jackpot">Jackpot</option>
              <option value="contrast">High contrast</option>
            </select>
          </label>
          <label class="flex items-center justify-between gap-2">
            Piece style
            <select
              v-model="settings.preferences.pieces"
              class="select select-sm"
              @change="settings.save()"
            >
              <option value="classic">Chess symbols</option>
              <option value="painted">Painted board and pieces</option>
              <option value="letters">
                Letter notation (uppercase White, lowercase Black)
              </option>
            </select>
          </label>
          <label class="flex items-center justify-between gap-2">
            Show square coordinates
            <input
              v-model="settings.preferences.coordinates"
              type="checkbox"
              class="toggle"
              @change="settings.save()"
            />
          </label>
          <label class="flex items-center justify-between gap-2">
            Larger pieces
            <input
              v-model="settings.preferences.largePieces"
              type="checkbox"
              class="toggle"
              @change="settings.save()"
            />
          </label>
          <label class="flex items-center justify-between gap-2">
            Music
            <input
              v-model="settings.preferences.music"
              type="checkbox"
              class="toggle"
              @change="settings.save()"
            />
          </label>
          <label class="flex items-center justify-between gap-2">
            Sound effects
            <input
              v-model="settings.preferences.effects"
              type="checkbox"
              class="toggle"
              @change="settings.save()"
            />
          </label>
          <label class="flex items-center justify-between gap-2">
            <span>Music volume {{ settings.preferences.musicVolume }}%</span>
            <input
              v-model.number="settings.preferences.musicVolume"
              type="range"
              min="0"
              max="100"
              step="5"
              class="range range-sm max-w-40"
              aria-label="Music volume"
              :aria-valuetext="settings.preferences.musicVolume + ' percent'"
              data-testid="chaos-music-volume"
              @change="settings.save()"
            />
          </label>
          <label class="flex items-center justify-between gap-2">
            <span
              >Effects volume {{ settings.preferences.effectsVolume }}%</span
            >
            <input
              v-model.number="settings.preferences.effectsVolume"
              type="range"
              min="0"
              max="100"
              step="5"
              class="range range-sm max-w-40"
              aria-label="Effects volume"
              :aria-valuetext="settings.preferences.effectsVolume + ' percent'"
              data-testid="chaos-effects-volume"
              @change="onEffectsVolume"
            />
          </label>
          <label class="flex items-center justify-between gap-2">
            Text size
            <select
              v-model="settings.preferences.textSize"
              class="select select-sm"
              data-testid="chaos-text-size"
              @change="settings.save()"
            >
              <option value="normal">Normal</option>
              <option value="large">Large</option>
              <option value="larger">Larger</option>
            </select>
          </label>
          <label class="flex items-center justify-between gap-2">
            Rotate Classic / Chess960 boards
            <input v-model="preview.rotate" type="checkbox" class="toggle" />
          </label>
          <label class="flex items-center justify-between gap-2">
            Rotate Constructed / Shared boards
            <input
              v-model="constructed.rotate"
              type="checkbox"
              class="toggle"
            />
          </label>
          <p class="text-sm opacity-70">
            Rotation applies to local handoffs. Computer games retain the
            human's perspective.
          </p>
          <button type="button" class="btn btn-sm" @click="refreshArt">
            Refresh preview artwork
          </button>
          <p class="text-sm" role="status">
            {{
              art.busy
                ? 'Loading artwork…'
                : `${CHAOS_REQUIRED_ART_PATHS.length - missingArt.length} / ${CHAOS_REQUIRED_ART_PATHS.length} required artwork links available`
            }}
          </p>
          <details v-if="!art.busy && missingArt.length" class="text-xs">
            <summary>
              {{ missingArt.length }} required links unavailable
            </summary>
            <ul class="break-all">
              <li v-for="path in missingArt" :key="path">{{ path }}</li>
            </ul>
          </details>
          <button
            type="button"
            class="btn btn-sm"
            :disabled="art.busy || mediaAuditBusy"
            @click="runMediaAudit"
          >
            {{ mediaAuditBusy ? 'Checking artwork…' : 'Verify artwork files' }}
          </button>
          <div
            v-if="mediaAudit"
            class="text-xs"
            data-testid="chaos-media-audit"
            role="status"
          >
            {{ mediaAudit.decoded }} decoded ·
            {{ mediaAudit.missing.length }} missing links ·
            {{ mediaAudit.failed.length }} failed to decode
            <details v-if="mediaAudit.failed.length">
              <summary>Broken artwork files</summary>
              <ul class="break-all">
                <li v-for="path in mediaAudit.failed" :key="path">
                  {{ path }}
                </li>
              </ul>
            </details>
          </div>
          <p class="text-xs opacity-70">
            Checks the authorized image responses, not merely database links.
          </p>
          <section
            aria-label="Reset progress"
            class="space-y-2 rounded border border-error/40 p-2"
            data-testid="chaos-reset-progress"
          >
            <p class="font-bold">Reset progress</p>
            <p class="text-xs opacity-80">
              Clears story and puzzle progress, local matches, the solo run, the
              scrapbook and these settings on this device and in your account
              save. Your card collection, coins, achievements and quests are
              kept.
            </p>
            <button
              v-if="!confirmReset"
              type="button"
              class="btn btn-sm btn-outline btn-error"
              :disabled="resetting"
              @click="confirmReset = true"
            >
              Reset progress…
            </button>
            <div v-else class="flex flex-wrap items-center gap-2" role="alert">
              <span class="text-sm font-bold">
                Erase this progress for good?
              </span>
              <button
                type="button"
                class="btn btn-sm btn-error"
                :disabled="resetting"
                data-testid="chaos-reset-confirm"
                @click="resetProgress"
              >
                {{ resetting ? 'Resetting…' : 'Yes, reset' }}
              </button>
              <button
                type="button"
                class="btn btn-sm"
                :disabled="resetting"
                @click="confirmReset = false"
              >
                Keep my progress
              </button>
            </div>
          </section>
        </div>
      </section>
    </template>
  </main>
</template>

<script setup lang="ts">
import CheckmateChaosScrapbook from '~/components/checkmate-chaos/checkmate-chaos-scrapbook.vue'
import {
  collectScrapbook,
  readScrapbook,
  scrapbookDeviceKey,
} from '~/utils/checkmateChaos/scrapbook'
import CheckmateChaosTutorial from '~/components/checkmate-chaos/checkmate-chaos-tutorial.vue'
import { useCheckmateChaosAccountProgressStore } from '~/stores/checkmateChaosAccountProgress'
import { useCheckmateChaosSettingsStore } from '~/stores/checkmateChaosSettings'
import { CHAOS_TEXT_SCALE } from '~/utils/checkmateChaos/settings'
import { useCheckmateChaosSoundStore } from '~/stores/checkmateChaosSound'
import {
  campaignMusicScene,
  chaosTurnCue,
  newCardPlayed,
} from '~/utils/checkmateChaos/sound'
import { computed, ref, watch, onBeforeUnmount, onMounted } from 'vue'
import { useCheckmateChaosArtStore } from '~/stores/checkmateChaosArt'
import {
  CHAOS_REQUIRED_ART_PATHS,
  missingChaosArt,
} from '~/utils/checkmateChaos/artPaths'
import {
  auditChaosMedia,
  decodeChaosImage,
  type ChaosMediaAudit,
} from '~/utils/checkmateChaos/mediaAudit'
import { useCheckmateChaosStoryStore } from '~/stores/checkmateChaosStory'
import { useUserStore } from '~/stores/userStore'
import { useCheckmateChaosPreviewStore } from '~/stores/checkmateChaosPreview'
import { useCheckmateChaosConstructedPreviewStore } from '~/stores/checkmateChaosConstructedPreview'
import { moveKey } from '~/utils/checkmateChaos/chess'
import { squareName } from '~/utils/chessweeper/chessEngine'

const user = useUserStore()
const settings = useCheckmateChaosSettingsStore()
const sound = useCheckmateChaosSoundStore()
const progress = useCheckmateChaosAccountProgressStore()
let progressTimer: ReturnType<typeof setInterval> | null = null
function restoreAccountProgress() {
  if (
    window.confirm(
      'Replace local matches and settings with the account copy?',
    ) &&
    progress.useAccount()
  )
    window.location.reload()
}
const textScaleStyle = computed(() => ({
  '--chaos-text-scale': String(CHAOS_TEXT_SCALE[settings.preferences.textSize]),
}))
function onEffectsVolume() {
  settings.save()
  sound.cue('move')
}
const confirmReset = ref(false)
const resetting = ref(false)
async function resetProgress() {
  if (resetting.value) return
  resetting.value = true
  sound.detach()
  await progress.resetProgress()
  window.location.reload()
}
const preview = useCheckmateChaosPreviewStore()
const constructed = useCheckmateChaosConstructedPreviewStore()
const story = useCheckmateChaosStoryStore()
const scrapbook = ref(readScrapbook(null))
watch(
  [
    () => user.authenticatedUserId,
    () => story.story,
    () => story.puzzle,
    () => constructed.run,
  ],
  ([account, currentStory, currentPuzzle, currentRun]) => {
    if (!import.meta.client) return
    try {
      const key = scrapbookDeviceKey(account)
      const raw = localStorage.getItem(key)
      scrapbook.value = collectScrapbook(
        readScrapbook(raw),
        currentStory,
        currentPuzzle,
        currentRun,
      )
      const encoded = JSON.stringify(scrapbook.value)
      if (
        raw !== encoded &&
        (raw !== null ||
          scrapbook.value.chapters.length ||
          scrapbook.value.puzzles.length ||
          scrapbook.value.endings.length ||
          scrapbook.value.runs.length)
      )
        localStorage.setItem(key, encoded)
    } catch {
      scrapbook.value = readScrapbook(null)
    }
  },
  { immediate: true, flush: 'post' },
)
const art = useCheckmateChaosArtStore()
const missingArt = computed(() => missingChaosArt(art.sources))
const mediaAudit = ref<ChaosMediaAudit | null>(null)
const mediaAuditBusy = ref(false)
let mediaAuditController: AbortController | null = null
function cancelMediaAudit() {
  mediaAuditController?.abort()
  mediaAuditController = null
  mediaAuditBusy.value = false
  mediaAudit.value = null
}
async function runMediaAudit() {
  if (!user.isAdmin || art.busy || mediaAuditBusy.value) return
  cancelMediaAudit()
  const controller = new AbortController()
  mediaAuditController = controller
  mediaAuditBusy.value = true
  try {
    const result = await auditChaosMedia(
      { ...art.sources },
      (url) => decodeChaosImage(url, controller.signal),
      controller.signal,
    )
    if (!controller.signal.aborted && mediaAuditController === controller)
      mediaAudit.value = result
  } finally {
    if (mediaAuditController === controller) {
      mediaAuditBusy.value = false
      mediaAuditController = null
    }
  }
}
watch(
  [() => user.authenticatedUserId, () => user.isAdmin, () => art.sources],
  cancelMediaAudit,
  { flush: 'sync' },
)
onBeforeUnmount(cancelMediaAudit)
const modeGroup = ref<'battles' | 'adventures'>('battles')
const setupMode = ref<'classic' | '960'>('classic')
const onlineMode = ref<
  'standard' | 'compact' | 'constructed' | 'classic' | '960' | 'shared'
>('standard')
const publicOnlineMode = computed(() =>
  onlineMode.value === 'classic' ||
  onlineMode.value === '960' ||
  onlineMode.value === 'shared'
    ? onlineMode.value
    : undefined,
)
const failedHero = ref('')
const heroSource = computed(() => {
  const source = art.source('/images/checkmate-chaos/splash.webp')
  return source === failedHero.value ? '' : source
})
function refreshArt() {
  cancelMediaAudit()
  failedHero.value = ''
  void art.load(true)
}
onMounted(() => {
  preview.restoreLocal()
  constructed.restoreLocal()
  void art.load()
  if (user.isAdmin) sound.attach()
  progressTimer = setInterval(() => void progress.reconcile('auto'), 45000)
})
onBeforeUnmount(() => {
  if (progressTimer) clearInterval(progressTimer)
  sound.detach()
})
watch(
  () => user.isAdmin,
  (allowed) => {
    if (allowed) {
      void art.load()
      sound.attach()
    } else sound.detach()
  },
)
const view = ref<
  | 'home'
  | 'setup'
  | 'board'
  | 'collection'
  | 'review'
  | 'constructed'
  | 'online-draft'
  | 'decks'
  | 'story'
  | 'settings'
  | 'tutorial'
  | 'achievements'
  | 'quests'
  | 'scrapbook'
>('home')
watch(view, (next) => {
  if (next !== 'settings') cancelMediaAudit()
})
const musicScene = computed(() => {
  if (view.value === 'story') {
    if (story.stage !== 'play') return 'menu'
    if (story.mode === 'story' && story.story)
      return campaignMusicScene(
        story.story.world,
        story.story.chapter >= 3 || Boolean(story.story.ending),
      )
    return 'battle'
  }
  if (view.value === 'constructed' && constructed.mode === 'roguelite') {
    const run = constructed.run
    if (!run) return 'menu'
    return campaignMusicScene(run.config.worldId, run.round >= 2)
  }
  return ['board', 'constructed', 'online-draft'].includes(view.value)
    ? 'battle'
    : 'menu'
})
watch(musicScene, (next) => sound.setScene(next), { immediate: true })
watch(
  () => preview.game,
  (next, prior) => {
    if (
      view.value !== 'board' ||
      !next ||
      !prior ||
      (next.history.length <= prior.history.length &&
        Boolean(next.result) === Boolean(prior.result))
    )
      return
    sound.cue(
      chaosTurnCue({
        before: prior.position,
        after: next.position,
        result: next.result,
        human: preview.activeOpponent === 'cpu' ? 1 : null,
      }),
    )
  },
)
watch(
  () => constructed.match,
  (next, prior) => {
    if (
      view.value !== 'constructed' ||
      !next ||
      !prior ||
      (next.board.ply <= prior.board.ply &&
        Boolean(next.result) === Boolean(prior.result))
    )
      return
    sound.cue(
      chaosTurnCue({
        before: prior.board.position,
        after: next.board.position,
        card: newCardPlayed(prior.publicMoves, next.publicMoves),
        result: next.result,
        human:
          constructed.opponent === 'cpu' || constructed.mode === 'roguelite'
            ? 1
            : null,
      }),
    )
  },
)
watch(
  () => story.current,
  (next, prior) => {
    if (
      view.value !== 'story' ||
      !next ||
      !prior ||
      next.challenge !== prior.challenge ||
      next.board.ply <= prior.board.ply
    )
      return
    sound.cue(
      chaosTurnCue({
        before: prior.board.position,
        after: next.board.position,
        card: Boolean(next.history.at(-1)?.card),
        result: next.result
          ? {
              kind: 'end',
              winner:
                next.result.outcome === 'success' ? next.player : -next.player,
            }
          : null,
        human: next.player,
      }),
    )
  },
)
watch(
  () => user.isAdmin && view.value === 'board' && preview.cpuTurn,
  (active) => {
    if (active) void preview.runCpu()
    else preview.cancelCpu()
  },
  { immediate: true },
)
onBeforeUnmount(() => preview.cancelCpu())
const allModeChoices = [
  {
    id: 'classic',
    label: 'Classic',
    artPath: '/images/checkmate-chaos/mode-classic.webp',
    fallback: '/images/chessweeper/ashen-checkmate.webp',
    hint: 'CPU or local',
  },
  {
    id: '960',
    label: 'Chess960',
    artPath: '/images/checkmate-chaos/mode-960.webp',
    fallback: '/images/chessweeper/sugarbomb-kingdom.webp',
    hint: 'Random back rank',
  },
  {
    id: 'constructed',
    label: 'Constructed',
    artPath: '/images/checkmate-chaos/mode-constructed.webp',
    fallback: '/images/chessweeper/jackpot-apocalypse.webp',
    hint: 'Build a deck · CPU or local',
  },
  {
    id: 'shared',
    label: 'Shared',
    artPath: '/images/checkmate-chaos/shared-mode.webp',
    fallback: '/images/chessweeper/jackpot-double-or-nothing-action-scene.webp',
    hint: 'Three public cards · CPU or local',
  },
  {
    id: 'online-draft',
    label: 'Online battles',
    artPath: '/images/checkmate-chaos/mode-constructed.webp',
    fallback: '/images/chessweeper/jackpot-apocalypse.webp',
    hint: 'Saved deck or draft · friend or CPU',
  },
  {
    id: 'roguelite',
    label: 'Solo roguelite',
    artPath: '/images/checkmate-chaos/encounters/royal-shelter.webp',
    fallback: '/images/chessweeper/sugarbomb-kingdom.webp',
    hint: 'Build a run deck · branching bosses',
  },
  {
    id: 'story',
    label: 'Campaign',
    artPath: '/images/checkmate-chaos/encounters/sugar-crown.webp',
    fallback: '/images/chessweeper/sugar-rush-action-scene.webp',
    hint: 'Three worlds · six routes',
  },
  {
    id: 'puzzles',
    label: 'Puzzles',
    artPath: '/images/checkmate-chaos/encounters/ash-gate.webp',
    fallback: '/images/chessweeper/ashen-laststand-action-scene.webp',
    hint: 'Twelve tactical challenges',
  },
]
const modeChoices = computed(() =>
  allModeChoices
    .filter((choice) =>
      modeGroup.value === 'adventures'
        ? ['story', 'puzzles', 'roguelite'].includes(choice.id)
        : !['story', 'puzzles', 'roguelite'].includes(choice.id),
    )
    .map(({ artPath, fallback, ...choice }) => ({
      ...choice,
      image: [art.source(artPath), artPath, fallback],
    })),
)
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
function openStory(mode: 'story' | 'puzzles', resume = false) {
  story.open(mode, resume)
  view.value = 'story'
}
function openOnline(mode: typeof onlineMode.value) {
  onlineMode.value = mode
  view.value = 'online-draft'
}

function chooseMode(choice: { id: string }) {
  if (choice.id === 'online-draft') {
    view.value = 'online-draft'
    return
  }
  if (choice.id === 'story' || choice.id === 'puzzles') {
    openStory(choice.id)
    return
  }
  if (
    choice.id === 'constructed' ||
    choice.id === 'shared' ||
    choice.id === 'roguelite'
  ) {
    constructed.openMode(choice.id)
    view.value = 'constructed'
    return
  }
  if (choice.id !== 'classic' && choice.id !== '960') return
  setupMode.value = choice.id
  view.value = 'setup'
}

function startClassic() {
  if (!Number.isInteger(preview.seed) || preview.seed < 0 || preview.seed > 959)
    preview.seed = 518
  preview.start(setupMode.value)
  view.value = 'board'
}

function squareLabel(square: number) {
  return squareName(square) + ' ' + (preview.game?.position.b[square] ?? '.')
}
</script>

<style scoped>
.chaos-launch {
  display: grid;
  grid-template-rows: minmax(0, 1fr) minmax(0, 55%);
  background: #14101d;
  color: #f5e8d4;
}
.chaos-hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: flex;
  align-items: center;
  min-height: 0;
  padding: clamp(1rem, 5vw, 4rem);
  background:
    linear-gradient(90deg, #14101df5, #14101d30),
    url('/images/chessweeper/ashen-checkmate.webp') center / cover;
}
.chaos-hero-art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: -2;
}
.chaos-hero::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, #14101dc9, #14101d10);
  z-index: -1;
}
.chaos-story {
  position: relative;
}
.chaos-tagline {
  font-family: Georgia, serif;
  font-size: clamp(2rem, 6vw, 5rem);
  line-height: 0.95;
  color: #ffe4ad;
  text-shadow: 0 3px 18px #000;
}
.chaos-console {
  min-height: 0;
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
  border: 3px solid var(--chaos-edge, #b68f53);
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
  color: var(--chaos-ink, #171221);
  background: var(--chaos-tile-light, var(--chaos-light, #eedcb9));
  font-family: 'Arial Unicode MS', serif;
  font-size: min(
    calc(var(--chaos-piece-size, 9) * 1cqw),
    calc(var(--chaos-piece-size, 9) * 1cqh)
  );
  line-height: 1;
}
.chaos-square.chaos-dark {
  background: var(--chaos-tile-dark, var(--chaos-dark, #9a7d88));
}
.chaos-square.chaos-selected {
  box-shadow: inset 0 0 0 4px var(--chaos-selected, #f3c44d);
}
.chaos-square.chaos-target {
  box-shadow: inset 0 0 0 3px var(--chaos-target, #288b70);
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
@media (min-width: 900px) and (orientation: landscape) {
  .chaos-launch {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
  }
  .chaos-console {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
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
<style>
.chaos-text-scaled {
  font-size: calc(1rem * var(--chaos-text-scale, 1));
}
.chaos-text-scaled .text-xs {
  font-size: calc(0.75rem * var(--chaos-text-scale, 1));
  line-height: calc(1rem * var(--chaos-text-scale, 1));
}
.chaos-text-scaled .text-sm {
  font-size: calc(0.875rem * var(--chaos-text-scale, 1));
  line-height: calc(1.25rem * var(--chaos-text-scale, 1));
}
.chaos-text-scaled .text-base {
  font-size: calc(1rem * var(--chaos-text-scale, 1));
  line-height: calc(1.5rem * var(--chaos-text-scale, 1));
}
.chaos-text-scaled .text-lg {
  font-size: calc(1.125rem * var(--chaos-text-scale, 1));
  line-height: calc(1.75rem * var(--chaos-text-scale, 1));
}
.chaos-text-scaled .text-xl {
  font-size: calc(1.25rem * var(--chaos-text-scale, 1));
  line-height: calc(1.75rem * var(--chaos-text-scale, 1));
}
.chaos-text-scaled .text-2xl {
  font-size: calc(1.5rem * var(--chaos-text-scale, 1));
  line-height: calc(2rem * var(--chaos-text-scale, 1));
}
</style>
