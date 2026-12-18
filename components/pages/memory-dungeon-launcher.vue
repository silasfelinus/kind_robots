<template>
  <div
    class="md-title kr-stage relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#0b1013] text-[#ffedd3]"
  >
    <div
      v-if="introStep !== null"
      class="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden"
      data-testid="memory-dungeon-intro"
    >
      <img
        :key="introPanel.id"
        :src="introArtFailed ? TITLE_FALLBACK : introPanel.artPath"
        :alt="introPanel.title"
        class="md-intro-painting absolute inset-0 h-full w-full object-cover"
        @error="introArtFailed = true"
      />
      <div class="md-intro-veil absolute inset-0"></div>
      <div class="relative mt-auto w-full px-4 pb-4 sm:px-8 sm:pb-8">
        <div class="mx-auto max-w-3xl">
          <p class="md-title-eyebrow">
            Prologue · {{ introStep + 1 }} of {{ INTRO_PANELS.length }}
          </p>
          <h2 class="md-intro-title" data-testid="memory-dungeon-intro-title">
            {{ introPanel.title }}
          </h2>
          <p class="md-intro-text" aria-live="polite">
            {{ introPanel.text }}
          </p>
          <div class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <button
              type="button"
              class="md-intro-link"
              :disabled="introStep === 0"
              @click="stepIntro(-1)"
            >
              Back
            </button>
            <button
              type="button"
              class="md-intro-next"
              data-testid="memory-dungeon-intro-next"
              @click="stepIntro(1)"
            >
              {{ introStep === INTRO_PANELS.length - 1 ? 'Choose' : 'Next' }}
            </button>
            <button
              v-if="display.display.readingPace !== 'manual'"
              type="button"
              class="md-intro-link"
              data-testid="memory-intro-pause"
              @click="introPaused = !introPaused"
            >
              {{ introPaused ? 'Resume reading' : 'Pause reading' }}
            </button>
            <button
              type="button"
              class="md-intro-link ml-auto"
              data-testid="memory-dungeon-intro-skip"
              @click="openPrologue"
            >
              Skip the opening
            </button>
          </div>
        </div>
      </div>
    </div>
    <div
      v-else-if="prologueOpen"
      class="relative z-10 grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_minmax(0,1.2fr)] overflow-hidden lg:grid-cols-2 lg:grid-rows-1"
      data-testid="memory-dungeon-prologue"
    >
      <section
        class="relative min-h-0 overflow-hidden"
        aria-label="The exchanged lives"
      >
        <img
          :src="prologueArtFailed ? TITLE_FALLBACK : PROLOGUE_ART"
          alt="Rowan kneels at a moonlit puddle and sees somebody else's face"
          class="absolute inset-0 h-full w-full object-cover"
          @error="prologueArtFailed = true"
        />
        <div
          class="absolute inset-0 bg-linear-to-t from-[#0d1416] via-[#0d1416]/10 to-transparent"
        ></div>
        <div class="absolute inset-x-5 bottom-5 sm:inset-x-8 sm:bottom-8">
          <p class="md-title-eyebrow">The life you left behind</p>
          <p class="md-intro-title mt-1 text-2xl sm:text-3xl">
            One ordinary world. One impossible bargain.
          </p>
        </div>
      </section>
      <section
        class="kr-scroll flex min-h-0 flex-col overflow-y-auto overscroll-contain bg-[#0e1517]/95 p-4 sm:p-7 lg:p-9"
      >
        <p class="md-title-eyebrow">Prologue · The Changeling's Trade</p>
        <h2
          class="mt-2 font-serif text-3xl font-black text-[#fff1d2] sm:text-4xl"
        >
          A life without magic
        </h2>
        <div
          class="mt-3 space-y-3 text-sm leading-relaxed text-[#f1dfbe] sm:text-base"
        >
          <p>
            You were a data researcher. The deadlines were real, the coffee was
            dreadful, and nobody at the office believed in fairies. You had
            grown used to all three.
          </p>
          <p>
            Morrow appeared after hours, studying your spreadsheets with the
            hunger of someone seeing an entire new universe. A world where
            numbers never changed because a witch was angry. A life that could
            be understood.
          </p>
          <p
            class="border-l-2 border-[#d6b779] pl-3 font-serif italic text-[#ffeac0]"
          >
            “You can have my story, Rowan,” Morrow said. “And I shall try
            yours.”
          </p>
          <p>
            You thought it was a joke. The next moment, the fluorescent lights
            were stars and your reflection belonged to somebody else.
          </p>
        </div>
        <p
          class="mt-4 text-xs font-bold uppercase tracking-[.16em] text-[#e9c98b]"
        >
          What did you hold onto as the worlds changed?
        </p>
        <memory-dungeon-choice-hand
          class="mt-2"
          :choices="PROLOGUE_CHOICES"
          deal-key="prologue"
          icon="✦"
          palette="briar"
          testid-prefix="memory-prologue-choice"
          @play="(choice) => finishPrologue(choice.id as BriarPrologueChoice)"
        />
        <button
          type="button"
          class="md-intro-link mt-3 self-start"
          @click="prologueOpen = false"
        >
          Return to the title
        </button>
      </section>
    </div>
    <memory-dungeon-character-creation
      v-else-if="creationOpen"
      @done="startIntro"
      @back="creationOpen = false"
    />
    <div
      v-else
      class="md-title-screen relative z-10 min-h-0 flex-1"
      data-testid="memory-title-screen"
    >
      <div class="md-title-art" aria-hidden="true">
        <picture v-if="!titleArtFailed">
          <source media="(orientation: portrait)" :srcset="TITLE_ART.tall" />
          <img
            :src="TITLE_ART.wide"
            alt=""
            class="md-title-painting"
            @error="titleArtFailed = true"
          />
        </picture>
        <img v-else :src="TITLE_FALLBACK" alt="" class="md-title-painting" />
        <div class="md-title-veil"></div>
        <div class="md-title-fog"></div>
        <img
          v-for="card in FLOATING_CARDS"
          :key="card.id"
          :src="DEFAULT_BRIAR_CARD_BACK"
          alt=""
          class="md-title-card"
          :style="card.style"
          @error="hideMissingMemoryCardBack"
        />
      </div>

      <div class="md-title-layout">
        <header class="md-title-heading">
          <p class="md-title-eyebrow">A tale of the changeling's trade</p>
          <h2 class="md-title-wordmark">
            <span>Memory</span>
            <span>Dungeon</span>
          </h2>
          <p class="md-title-tagline">
            Morrow took your ordinary life. The fairy tales are yours to
            survive.
          </p>
          <p class="md-title-place">Briar Marches · The House That Remembers</p>
          <p
            v-if="profile.profile.cycle"
            class="md-title-place"
            data-testid="memory-title-cycle"
          >
            New Game+ {{ profile.profile.cycle }}
          </p>
        </header>

        <nav
          :key="menu"
          class="md-title-menu"
          :aria-label="MENU_LABELS[menu]"
          @keydown.up.prevent="moveMenuFocus(-1)"
          @keydown.down.prevent="moveMenuFocus(1)"
        >
          <template v-if="menu === 'main'">
            <button
              type="button"
              class="md-title-item md-title-item--lead"
              data-testid="memory-launcher-begin"
              @click="beginAdventure"
            >
              <span>{{ hasExistingSave ? 'Continue' : 'Begin the tale' }}</span>
              <small v-if="hasExistingSave">{{ continuePlace }}</small>
            </button>
            <memory-dungeon-new-game-plus v-if="world.endingGallery.length" />
            <button
              type="button"
              class="md-title-item"
              data-testid="memory-launcher-how-to-play"
              @click="experience.openGuide(MEMORY_DUNGEON_EXPERIENCE.key)"
            >
              <span>How to play</span>
            </button>
            <button
              type="button"
              class="md-title-item"
              data-testid="memory-launcher-classic"
              @click="menu = 'classic'"
            >
              <span>Classic Match</span>
            </button>
            <button
              type="button"
              class="md-title-item"
              data-testid="memory-launcher-journal"
              @click="menu = 'journal'"
            >
              <span>Journal</span>
            </button>
            <button
              ref="settingsTrigger"
              type="button"
              class="md-title-item"
              data-testid="memory-launcher-settings"
              :aria-expanded="settingsOpen"
              @click="settingsOpen = true"
            >
              <span>Options</span>
            </button>
          </template>
          <template v-else-if="menu === 'classic'">
            <p class="md-title-menu-heading">Choose your table</p>
            <button
              v-for="difficulty in memoryStore.difficulties"
              :key="difficulty.label"
              type="button"
              class="md-title-item"
              :data-testid="`memory-classic-${difficulty.pairs}`"
              @click="playClassic(difficulty)"
            >
              <span>{{ difficulty.label }}</span>
              <small>
                {{ difficulty.pairs }} pairs · {{ difficulty.lives }} lives
              </small>
            </button>
            <button type="button" class="md-title-back" @click="menu = 'main'">
              Back
            </button>
          </template>
          <template v-else>
            <p class="md-title-menu-heading">Journal</p>
            <button
              ref="questTrigger"
              type="button"
              class="md-title-item"
              data-testid="memory-launcher-quests"
              :aria-expanded="questsOpen"
              @click="questsOpen = true"
            >
              <span>Quests</span>
            </button>
            <memory-dungeon-scrapbook
              show-achievements
              trigger-class="md-title-item"
            />
            <memory-dungeon-chronicle-trigger trigger-class="md-title-item" />
            <button
              type="button"
              class="md-title-item"
              data-testid="memory-open-ending-gallery"
              @click="galleryOpen = true"
            >
              <span>Remembered endings</span>
            </button>
            <button type="button" class="md-title-back" @click="menu = 'main'">
              Back
            </button>
          </template>
        </nav>
      </div>

      <NuxtLink
        v-if="userStore.isLoggedIn && userStore.isAdmin"
        to="/admin/memory-dungeon-encounters"
        class="md-title-admin"
        data-testid="memory-admin-encounters-link"
      >
        Encounter Atlas
      </NuxtLink>
      <p v-if="error" role="alert" class="md-title-error">
        {{ error }}
      </p>
    </div>
    <div
      v-if="settingsOpen"
      class="absolute inset-0 z-50 flex items-center justify-center bg-[#0b1617]/85 p-3 backdrop-blur-sm"
      @click.self="settingsOpen = false"
      @keydown.esc.prevent.stop="settingsOpen = false"
      @keydown="trapMemoryDialogTab($event, settingsDialog)"
    >
      <div
        ref="settingsDialog"
        role="dialog"
        aria-modal="true"
        aria-label="Memory Dungeon options"
        tabindex="-1"
        data-testid="memory-launcher-settings-dialog"
        class="max-h-full w-full max-w-3xl overflow-y-auto overscroll-contain rounded-xl border-2 border-[#9f875e] bg-[#1d2523] p-4"
      >
        <div class="flex items-center justify-between gap-2">
          <h2 class="font-serif text-xl font-bold">Options</h2>
          <button
            type="button"
            class="btn btn-sm btn-outline"
            @click="settingsOpen = false"
          >
            Close
          </button>
        </div>
        <section class="mt-3" aria-label="Difficulty">
          <h3 class="font-serif text-lg font-bold">Difficulty</h3>
          <p class="mb-2 text-xs text-[#d8c39b]">
            Applies from your next fight. A fight already underway keeps its
            own.
          </p>
          <memory-dungeon-difficulty-cards class="max-w-md" />
        </section>
        <section class="mt-3" aria-label="Card art">
          <h3 class="font-serif text-lg font-bold">Card art</h3>
          <p class="mb-2 text-xs text-[#d8c39b]">
            Whose pictures fill your memory matches. The campaign and Classic
            Match share this deck.
          </p>
          <memory-dungeon-deck-selector
            :selected="world.deck"
            :mature-available="world.matureAvailable"
            :unlocked-realms="world.unlockedRealms"
            :ready-realms="world.readyRealms"
            @change="world.selectDeck"
          />
        </section>
        <memory-dungeon-display-settings />
        <KrSavePanel game="memory-dungeon" />
        <memory-dungeon-reset-progress />
      </div>
    </div>
    <div
      v-if="questsOpen"
      class="absolute inset-0 z-50 flex items-center justify-center bg-[#0b1617]/85 p-3 backdrop-blur-sm"
      @click.self="questsOpen = false"
      @keydown.esc.prevent.stop="questsOpen = false"
      @keydown="trapMemoryDialogTab($event, questDialog)"
    >
      <div
        ref="questDialog"
        role="dialog"
        aria-modal="true"
        aria-label="Memory Dungeon quests"
        tabindex="-1"
        class="max-h-full w-full max-w-xl overflow-y-auto overscroll-contain rounded-xl border-2 border-[#9f875e] bg-[#302b25] p-4"
      >
        <div class="flex justify-end">
          <button
            type="button"
            class="btn btn-sm btn-outline"
            @click="questsOpen = false"
          >
            Close
          </button>
        </div>
        <KrQuestBoard game="memory-dungeon" />
      </div>
    </div>
    <memory-dungeon-ending-gallery
      v-if="galleryOpen"
      @close="galleryOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import KrSavePanel from '~/components/saves/kr-save-panel.vue'
import KrQuestBoard from '~/components/quests/kr-quest-board.vue'
import MemoryDungeonScrapbook from '~/components/memory-dungeon/scrapbook.vue'
import MemoryDungeonChronicleTrigger from '~/components/memory-dungeon/chronicle-trigger.vue'
import MemoryDungeonEndingGallery from '~/components/memory-dungeon/ending-gallery.vue'
import MemoryDungeonCharacterCreation from '~/components/memory-dungeon/character-creation.vue'
import MemoryDungeonDifficultyCards from '~/components/memory-dungeon/difficulty-cards.vue'
import MemoryDungeonNewGamePlus from '~/components/memory-dungeon/new-game-plus.vue'
import { useMemoryProfileStore } from '~/stores/memoryProfileStore'
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useMemoryDisplayStore } from '~/stores/memoryDisplayStore'
import { memoryReadingDelay } from '~/utils/memoryDungeon/displaySettings'
import MemoryDungeonResetProgress from '~/components/memory-dungeon/reset-progress.vue'
import MemoryDungeonDisplaySettings from '~/components/memory-dungeon/display-settings.vue'
import { trapMemoryDialogTab } from '~/utils/memoryDungeon/dialogFocus'
import { useMemoryWorldStore } from '~/stores/memoryWorldStore'
import type { BriarPrologueChoice } from '~/utils/memoryDungeonWorld'
import { useMemoryStore } from '~/stores/memoryStore'
import { useUserStore } from '~/stores/userStore'
import MemoryDungeonDeckSelector from '~/components/memory-dungeon/deck-selector.vue'
import { INTRO_PANELS } from '~/utils/memoryDungeon/introPanels'
import { MEMORY_DUNGEON_EXPERIENCE } from '~/utils/gameExperience/games/memoryDungeon'
import { useGameExperienceStore } from '~/stores/gameExperienceStore'
import { useIntroStore } from '~/stores/introStore'
import {
  DEFAULT_BRIAR_CARD_BACK,
  hideMissingMemoryCardBack,
} from '~/utils/memoryDungeonCardArt'
import {
  memoryResumePlace,
  memoryResumeStage,
  type MemoryResumeStage,
} from '~/utils/memoryDungeon/resumeStage'
import type { DifficultyOption } from '~/stores/memoryStore'
defineProps<{ error?: string }>()
const emit = defineEmits<{ explore: [stage: MemoryResumeStage]; classic: [] }>()
const world = useMemoryWorldStore()
const profile = useMemoryProfileStore()
const memoryStore = useMemoryStore()
const userStore = useUserStore()
const TITLE_FALLBACK = '/memory-dungeon/front/hero.webp'
const TITLE_ART = {
  wide: '/memory-dungeon/front/title-wide.webp',
  tall: '/memory-dungeon/front/title-tall.webp',
} as const
const PROLOGUE_ART = '/images/memory-dungeon/intro/wrong-reflection.webp'
const titleArtFailed = ref(false)
const prologueArtFailed = ref(false)
function floatingCard(
  left: number,
  width: number,
  delay: number,
  duration: number,
  drift: number,
  spin: number,
  opacity: number,
) {
  return {
    id: `${left}-${delay}`,
    style: {
      left: `${left}%`,
      animationDelay: `${-delay}s`,
      animationDuration: `${duration}s`,
      '--md-card-w': `${width}rem`,
      '--md-card-dx': `${drift}cqw`,
      '--md-card-spin': `${spin}deg`,
      '--md-card-o': `${opacity}`,
    },
  }
}
const FLOATING_CARDS = [
  floatingCard(6, 4.2, 0, 22, -18, 40, 0.75),
  floatingCard(18, 3.2, 7, 26, 12, -30, 0.55),
  floatingCard(31, 5, 13, 24, -8, 60, 0.85),
  floatingCard(47, 2.8, 3, 30, 20, -50, 0.45),
  floatingCard(62, 4.4, 10, 23, -14, 35, 0.8),
  floatingCard(74, 3.4, 16, 28, 10, -40, 0.6),
  floatingCard(86, 4.8, 5, 25, -20, 55, 0.85),
  floatingCard(93, 3, 19, 31, 8, -25, 0.5),
]
type TitleMenu = 'main' | 'classic' | 'journal'
const MENU_LABELS: Record<TitleMenu, string> = {
  main: 'Title menu',
  classic: 'Classic Match tables',
  journal: 'Journal',
}
const menu = ref<TitleMenu>('main')
watch(menu, async (next, previous) => {
  await nextTick()
  const items = menuItems()
  const returning =
    next === 'main' &&
    items.find((item) => item.dataset.testid === `memory-launcher-${previous}`)
  ;(returning || items[0])?.focus()
})
function menuItems(): HTMLElement[] {
  if (typeof document === 'undefined') return []
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      '.md-title-menu .md-title-item, .md-title-menu .md-title-back',
    ),
  )
}
function moveMenuFocus(delta: number): void {
  const items = menuItems()
  if (!items.length) return
  const current = items.indexOf(document.activeElement as HTMLElement)
  const next = (current + delta + items.length) % items.length
  items[current < 0 ? 0 : next]?.focus()
}
function playClassic(difficulty: DifficultyOption): void {
  memoryStore.selectedDifficulty = difficulty
  emit('classic')
}
const continuePlace = computed(() =>
  memoryResumePlace(world.campaign.completed),
)
const galleryOpen = ref(false)
const settingsOpen = ref(false)
const questsOpen = ref(false)
const questTrigger = ref<HTMLButtonElement | null>(null)
const questDialog = ref<HTMLElement | null>(null)
watch(questsOpen, async (open, wasOpen) => {
  await nextTick()
  if (open) questDialog.value?.focus()
  else if (wasOpen) questTrigger.value?.focus()
})
const settingsTrigger = ref<HTMLButtonElement | null>(null)
const settingsDialog = ref<HTMLElement | null>(null)
watch(settingsOpen, async (open, wasOpen) => {
  await nextTick()
  if (open) settingsDialog.value?.focus()
  else if (wasOpen) settingsTrigger.value?.focus()
})
const prologueOpen = ref(false)
const creationOpen = ref(false)
const introStep = ref<number | null>(null)
const display = useMemoryDisplayStore()
const introPaused = ref(false)
const introArtFailed = ref(false)
const introPanel = computed(() => INTRO_PANELS[introStep.value ?? 0]!)
// Vue cleans up the active timer on pause, manual navigation, leaving
// the opening or unmounting the launcher. Never auto-select a story choice.
watch(
  [introStep, introPaused, () => display.display.readingPace],
  ([step, paused, pace], _, onCleanup) => {
    if (step === null || paused) return
    const panel = INTRO_PANELS[step]
    if (!panel) return
    const delay = memoryReadingDelay(panel.text, pace)
    if (delay === null) return
    const timer = setTimeout(() => {
      if (introStep.value !== step || introPaused.value) return
      if (typeof document !== 'undefined' && document.hidden) {
        introPaused.value = true
        return
      }
      stepIntro(1)
    }, delay)
    onCleanup(() => clearTimeout(timer))
  },
)
const hasExistingSave = computed(
  () =>
    world.state.prologueChoice !== null ||
    world.state.revealed.length > 0 ||
    world.state.mapCards.length > 0 ||
    world.state.attempts > 0,
)

function beginAdventure(): void {
  if (hasExistingSave.value) {
    emit('explore', memoryResumeStage(world.campaign.completed))
    return
  }
  // A new run (or a New Game+) starts with character creation.
  if (!profile.profile.created) {
    creationOpen.value = true
    return
  }
  startIntro()
}

function startIntro(): void {
  creationOpen.value = false
  introArtFailed.value = false
  introPaused.value = false
  introStep.value = 0
}

function stepIntro(delta: number): void {
  if (introStep.value === null) return
  const next = introStep.value + delta
  if (next >= INTRO_PANELS.length) {
    openPrologue()
    return
  }
  introArtFailed.value = false
  introStep.value = Math.max(0, next)
}

function openPrologue(): void {
  introStep.value = null
  prologueOpen.value = true
}

const PROLOGUE_CHOICES = [
  {
    id: 'terms',
    label: 'Demand the terms of the bargain',
    chip: '+1 Lantern',
    hint: 'Keep a question burning. Begin with an extra Lantern.',
  },
  {
    id: 'anchor',
    label: 'Remember one unremarkable morning',
    chip: 'Silver wildflower',
    hint: 'Preserve a fragment of home. Begin with a silver wildflower.',
  },
]

function finishPrologue(choice: BriarPrologueChoice): void {
  world.recordPrologueChoice(choice)
  prologueOpen.value = false
  emit('explore', 'briar')
}

const experience = useGameExperienceStore()
const siteIntro = useIntroStore()
const welcomeNewcomer = computed(
  () =>
    !hasExistingSave.value &&
    !siteIntro.isOpen &&
    experience.shouldShowIntro(MEMORY_DUNGEON_EXPERIENCE.key),
)
function offerPipWelcome(): void {
  if (!welcomeNewcomer.value) return
  if (experience.openGuide(MEMORY_DUNGEON_EXPERIENCE.key))
    experience.recordIntro(MEMORY_DUNGEON_EXPERIENCE.key, 'seen')
}
watch(
  () => siteIntro.isOpen,
  (open) => {
    if (!open) offerPipWelcome()
  },
)

onMounted(() => {
  display.hydrate()
  world.hydrate()
  profile.hydrate()
  offerPipWelcome()
})
</script>

<style scoped>
.md-title-screen {
  container-type: size;
  isolation: isolate;
}

.md-title-art {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  container-type: size;
}

.md-title-painting {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 45%;
  transform-origin: 52% 30%;
  animation: md-title-breathe 48s ease-in-out infinite alternate;
}

.md-title-veil {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(
      ellipse 85% 70% at 62% 38%,
      transparent 30%,
      rgba(6, 9, 12, 0.55) 100%
    ),
    linear-gradient(
      to top,
      rgba(6, 9, 12, 0.96) 0%,
      rgba(6, 9, 12, 0.55) 28%,
      transparent 55%
    ),
    linear-gradient(to bottom, rgba(6, 9, 12, 0.75) 0%, transparent 30%);
}

.md-title-fog {
  position: absolute;
  inset: auto -20% 0 -20%;
  height: 45%;
  background:
    radial-gradient(
      ellipse 40% 60% at 25% 80%,
      rgba(190, 210, 230, 0.16),
      transparent 70%
    ),
    radial-gradient(
      ellipse 35% 50% at 70% 90%,
      rgba(210, 190, 160, 0.12),
      transparent 70%
    );
  filter: blur(6px);
  animation: md-title-fog 36s ease-in-out infinite alternate;
}

.md-title-card {
  position: absolute;
  bottom: -18%;
  width: var(--md-card-w);
  aspect-ratio: 5 / 7;
  object-fit: cover;
  border-radius: 0.35rem;
  opacity: 0;
  box-shadow:
    0 10px 26px rgba(0, 0, 0, 0.6),
    0 0 22px rgba(255, 210, 130, 0.28);
  animation-name: md-title-card-drift;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform, opacity;
}

.md-title-layout {
  position: relative;
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: clamp(1rem, 4cqh, 2.5rem) clamp(1rem, 5cqw, 4rem);
  text-align: center;
}

.md-title-heading {
  display: flex;
  max-width: 40rem;
  flex-direction: column;
  align-items: center;
  animation: md-title-rise 1.1s ease-out both;
}

.md-title-eyebrow {
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  color: #e7c98d;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9);
}

.md-title-wordmark {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 0.35rem;
  font-family:
    'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia,
    serif;
  line-height: 0.82;
}

.md-title-wordmark > span:first-child {
  font-size: clamp(1rem, 4.2cqw, 2.1rem);
  font-weight: 700;
  letter-spacing: 0.6em;
  margin-right: -0.6em;
  text-transform: uppercase;
  color: #ecd3a0;
  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.9);
}

.md-title-wordmark > span:last-child {
  margin-top: 0.12em;
  font-size: clamp(3.4rem, min(17cqw, 15cqh), 9rem);
  font-weight: 900;
  letter-spacing: -0.02em;
  background: linear-gradient(
    180deg,
    #fff8e2 0%,
    #f6dc9c 38%,
    #d9a456 62%,
    #8f5f26 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 3px 0 #2b1a0a) drop-shadow(0 0 26px rgba(0, 0, 0, 0.7))
    drop-shadow(0 0 40px rgba(255, 200, 110, 0.22));
}

.md-title-tagline {
  margin-top: 0.85rem;
  max-width: 30rem;
  font-family: Georgia, serif;
  font-size: clamp(0.95rem, 2.4cqw, 1.2rem);
  font-style: italic;
  line-height: 1.4;
  color: #f6e6c4;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.95);
}

.md-title-place {
  margin-top: 0.5rem;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #cdb37d;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9);
}

.md-title-menu {
  display: flex;
  min-width: min(20rem, 100%);
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
}

.md-title-menu-heading {
  margin-bottom: 0.35rem;
  font-size: 0.7rem;
  font-weight: 800;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: #d6ba82;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9);
}

.md-title-menu :deep(.md-title-item),
.md-title-menu .md-title-back {
  --md-i: 0;
  position: relative;
  display: flex;
  min-height: 2.75rem;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0.2rem 2.25rem;
  font-family:
    'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia,
    serif;
  font-size: clamp(1.25rem, 3.6cqw, 1.75rem);
  font-weight: 800;
  line-height: 1.1;
  color: #f1dfba;
  text-shadow:
    0 2px 4px rgba(0, 0, 0, 0.95),
    0 0 18px rgba(0, 0, 0, 0.8);
  transition:
    color 0.2s ease,
    transform 0.2s ease,
    text-shadow 0.2s ease;
  animation: md-title-rise 0.6s ease-out both;
  animation-delay: calc(0.35s + var(--md-i) * 0.07s);
}

.md-title-menu :deep(.md-title-item:nth-of-type(2)) {
  --md-i: 1;
}
.md-title-menu :deep(.md-title-item:nth-of-type(3)) {
  --md-i: 2;
}
.md-title-menu :deep(.md-title-item:nth-of-type(4)) {
  --md-i: 3;
}
.md-title-menu :deep(.md-title-item:nth-of-type(5)) {
  --md-i: 4;
}

.md-title-menu :deep(.md-title-item)::before,
.md-title-menu :deep(.md-title-item)::after {
  content: '';
  position: absolute;
  top: 50%;
  width: 0.55rem;
  height: 0.55rem;
  border: 1px solid #ffe2a0;
  background: #c8913f;
  box-shadow: 0 0 12px rgba(255, 210, 130, 0.9);
  opacity: 0;
  transform: translateY(-50%) rotate(45deg) scale(0.3);
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.md-title-menu :deep(.md-title-item)::before {
  left: 0.6rem;
}

.md-title-menu :deep(.md-title-item)::after {
  right: 0.6rem;
}

.md-title-menu :deep(.md-title-item:hover),
.md-title-menu :deep(.md-title-item:focus-visible) {
  outline: none;
  color: #fff7df;
  text-shadow:
    0 2px 4px rgba(0, 0, 0, 0.95),
    0 0 22px rgba(255, 196, 102, 0.75);
}

.md-title-menu :deep(.md-title-item:hover)::before,
.md-title-menu :deep(.md-title-item:hover)::after,
.md-title-menu :deep(.md-title-item:focus-visible)::before,
.md-title-menu :deep(.md-title-item:focus-visible)::after {
  opacity: 1;
  transform: translateY(-50%) rotate(45deg) scale(1);
}

.md-title-menu .md-title-item--lead {
  font-size: clamp(1.6rem, 4.6cqw, 2.3rem);
  color: #ffe6a6;
}

.md-title-menu :deep(.md-title-item) small {
  margin-top: 0.15rem;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #d8bd88;
}

.md-title-menu .md-title-back {
  margin-top: 0.35rem;
  font-size: 0.95rem;
  font-weight: 700;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #cbb07c;
}

.md-title-menu .md-title-back:hover,
.md-title-menu .md-title-back:focus-visible {
  outline: none;
  color: #fff1d0;
}

.md-title-admin {
  position: absolute;
  right: 0.75rem;
  bottom: 0.5rem;
  font-size: 0.7rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(230, 205, 160, 0.6);
}

.md-title-admin:hover {
  color: #fff1d0;
}

.md-title-error {
  position: absolute;
  inset: auto 1rem 3rem;
  margin-inline: auto;
  max-width: 32rem;
  border-radius: 0.75rem;
  border: 1px solid rgba(252, 211, 77, 0.8);
  background: rgba(69, 10, 10, 0.85);
  padding: 0.5rem 0.75rem;
  text-align: center;
  font-size: 0.875rem;
  font-weight: 700;
}

@container (min-width: 52rem) {
  .md-title-veil {
    background:
      radial-gradient(
        ellipse 70% 80% at 68% 40%,
        transparent 30%,
        rgba(6, 9, 12, 0.5) 100%
      ),
      linear-gradient(
        to right,
        rgba(6, 9, 12, 0.92) 0%,
        rgba(6, 9, 12, 0.6) 30%,
        transparent 58%
      ),
      linear-gradient(to top, rgba(6, 9, 12, 0.7) 0%, transparent 35%);
  }

  .md-title-layout {
    align-items: flex-start;
    justify-content: center;
    gap: clamp(1.5rem, 7cqh, 4rem);
    padding-left: clamp(2rem, 7cqw, 6rem);
    text-align: left;
  }

  .md-title-heading,
  .md-title-wordmark {
    align-items: flex-start;
  }

  .md-title-wordmark > span:first-child {
    margin-left: 0.12em;
    margin-right: 0;
  }

  .md-title-menu {
    align-items: flex-start;
  }

  .md-title-menu :deep(.md-title-item),
  .md-title-menu .md-title-back {
    align-items: flex-start;
    padding-left: 2rem;
    padding-right: 1rem;
  }

  .md-title-menu :deep(.md-title-item)::after {
    display: none;
  }

  .md-title-menu :deep(.md-title-item:hover),
  .md-title-menu :deep(.md-title-item:focus-visible) {
    transform: translateX(0.4rem);
  }
}

.md-intro-painting {
  animation: md-title-breathe 30s ease-in-out infinite alternate;
}

.md-intro-veil {
  background: linear-gradient(
    to top,
    rgba(8, 11, 13, 0.97) 0%,
    rgba(8, 11, 13, 0.82) 26%,
    rgba(8, 11, 13, 0.15) 58%,
    transparent 75%
  );
}

.md-intro-title {
  margin-top: 0.25rem;
  font-family:
    'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia,
    serif;
  font-size: clamp(1.6rem, 4vw, 2.6rem);
  font-weight: 900;
  line-height: 1.05;
  color: #fff1d2;
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.9);
}

.md-intro-text {
  margin-top: 0.6rem;
  font-family: Georgia, serif;
  font-size: clamp(0.95rem, 1.6vw, 1.15rem);
  line-height: 1.6;
  color: #f3e3c3;
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.95);
}

.md-intro-next {
  min-height: 2.75rem;
  padding: 0 1.4rem;
  border: 1px solid #f1d699;
  border-radius: 999px;
  background: linear-gradient(180deg, #f3d48d, #c48c3e);
  font-family: Georgia, serif;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: #24180a;
  box-shadow:
    0 0 18px rgba(255, 200, 110, 0.35),
    0 6px 16px rgba(0, 0, 0, 0.5);
}

.md-intro-next:hover,
.md-intro-next:focus-visible {
  background: linear-gradient(180deg, #fde7b1, #d7a052);
}

.md-intro-link {
  min-height: 2.75rem;
  font-size: 0.95rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  font-variant-caps: all-small-caps;
  color: #dcc290;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.9);
}

.md-intro-link:hover:not(:disabled),
.md-intro-link:focus-visible {
  color: #fff1d0;
}

.md-intro-link:disabled {
  opacity: 0.35;
}

@keyframes md-title-breathe {
  from {
    transform: scale(1.03);
  }
  to {
    transform: scale(1.12) translate3d(-1.5%, -1%, 0);
  }
}

@keyframes md-title-fog {
  from {
    transform: translate3d(-6%, 0, 0);
  }
  to {
    transform: translate3d(6%, -4%, 0);
  }
}

@keyframes md-title-card-drift {
  0% {
    opacity: 0;
    transform: translate3d(0, 0, 0) rotate(0deg) rotateY(0deg);
  }
  12% {
    opacity: var(--md-card-o);
  }
  80% {
    opacity: var(--md-card-o);
  }
  100% {
    opacity: 0;
    transform: translate3d(var(--md-card-dx), -125cqh, 0)
      rotate(var(--md-card-spin)) rotateY(360deg);
  }
}

@keyframes md-title-rise {
  from {
    opacity: 0;
    transform: translate3d(0, 0.75rem, 0);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

.md-reduce-motion .md-title-card,
.md-reduce-motion .md-title-fog {
  display: none;
}

.md-reduce-motion .md-title-painting,
.md-reduce-motion .md-intro-painting,
.md-reduce-motion .md-title-heading,
.md-reduce-motion .md-title-menu :deep(.md-title-item),
.md-reduce-motion .md-title-menu .md-title-back {
  animation: none;
}

@media (prefers-reduced-motion: reduce) {
  .md-title-card,
  .md-title-fog {
    display: none;
  }

  .md-title-painting,
  .md-intro-painting,
  .md-title-heading,
  .md-title-menu :deep(.md-title-item),
  .md-title-menu .md-title-back {
    animation: none;
  }
}
</style>
