<template>
  <div
    class="kr-stage relative flex h-full min-h-0 w-full flex-col overflow-hidden bg-[#161d22] text-[#ffedd3]"
  >
    <img
      src="/images/background/memorydungeon.webp"
      alt=""
      class="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-75"
    />
    <div
      class="pointer-events-none absolute inset-0 bg-linear-to-r from-[#0e191a]/95 via-[#172a26]/80 to-[#111a22]/60"
    ></div>

    <div
      v-if="introStep !== null"
      class="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden"
      data-testid="memory-dungeon-intro"
    >
      <img
        :key="introPanel.id"
        :src="
          introArtFailed
            ? '/images/background/memorydungeon.webp'
            : introPanel.artPath
        "
        :alt="introPanel.title"
        class="absolute inset-0 h-full w-full object-cover"
        @error="introArtFailed = true"
      />
      <div
        class="absolute inset-0 bg-linear-to-t from-[#0d1416] via-[#101a1c]/40 to-transparent"
      ></div>
      <div class="relative mt-auto p-3 sm:p-6">
        <div
          class="mx-auto max-w-3xl rounded-2xl border border-[#f2d99c]/50 bg-[#102126]/90 p-4 shadow-2xl backdrop-blur-md sm:p-6"
        >
          <p
            class="text-[11px] font-bold uppercase tracking-[.22em] text-[#eac88e]"
          >
            Prologue · {{ introStep + 1 }} of {{ INTRO_PANELS.length }}
          </p>
          <h2
            class="mt-1 font-serif text-2xl font-black text-[#fff1d2] sm:text-3xl"
            data-testid="memory-dungeon-intro-title"
          >
            {{ introPanel.title }}
          </h2>
          <p
            class="mt-2 text-sm leading-relaxed text-[#f1dfbe] sm:text-base"
            aria-live="polite"
          >
            {{ introPanel.text }}
          </p>
          <div class="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="btn btn-sm btn-ghost text-[#e6c99a]"
              :disabled="introStep === 0"
              @click="stepIntro(-1)"
            >
              Back
            </button>
            <button
              type="button"
              class="btn btn-sm btn-warning"
              data-testid="memory-dungeon-intro-next"
              @click="stepIntro(1)"
            >
              {{ introStep === INTRO_PANELS.length - 1 ? 'Choose' : 'Next' }}
            </button>
            <button
              v-if="display.display.readingPace !== 'manual'"
              type="button"
              class="btn btn-sm btn-outline"
              data-testid="memory-intro-pause"
              @click="introPaused = !introPaused"
            >
              {{ introPaused ? 'Resume reading' : 'Pause reading' }}
            </button>
            <button
              type="button"
              class="btn btn-sm btn-ghost ml-auto text-[#e6c99a] underline underline-offset-4"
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
          src="/images/background/memorydungeon.webp"
          alt="An uncanny forest awaits beyond the border of the everyday world"
          class="absolute inset-0 h-full w-full object-cover"
        />
        <div
          class="absolute inset-0 bg-linear-to-t from-[#101c1d] via-[#142226]/20 to-[#111c1b]/40"
        ></div>
        <div
          class="absolute inset-x-4 bottom-4 rounded-xl border border-[#f2d99c]/50 bg-[#102126]/90 p-4 shadow-2xl backdrop-blur-md sm:inset-x-8 sm:bottom-8"
        >
          <p
            class="text-[11px] font-bold uppercase tracking-[.22em] text-[#eac88e]"
          >
            The life you left behind
          </p>
          <p
            class="mt-2 font-serif text-lg font-semibold leading-snug sm:text-2xl"
          >
            One ordinary world. One impossible bargain.
          </p>
        </div>
      </section>
      <section
        class="kr-scroll flex min-h-0 flex-col overflow-y-auto overscroll-contain bg-[#101a1d]/95 p-4 sm:p-7 lg:p-9"
      >
        <p class="text-xs font-bold uppercase tracking-[.22em] text-[#eac88e]">
          Prologue · The Changeling's Trade
        </p>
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
          class="mt-3 self-start rounded-lg px-2 py-2 text-xs font-semibold text-[#e6c99a] underline underline-offset-4 hover:text-white"
          @click="prologueOpen = false"
        >
          Return to game selection
        </button>
      </section>
    </div>
    <div
      v-else
      class="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center p-2 sm:p-5"
    >
      <div
        class="flex w-full max-w-6xl min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[#b79c6d]/60 bg-[#101f20]/75 shadow-2xl backdrop-blur-md lg:flex-row"
      >
        <section
          class="relative flex shrink-0 flex-col justify-end overflow-hidden border-b border-[#b79c6d]/40 p-4 lg:w-[37%] lg:border-b-0 lg:border-r lg:p-7"
        >
          <div
            class="absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,#647a52,transparent_55%)] opacity-50"
          ></div>
          <img
            src="/images/background/memorydungeon.webp"
            alt=""
            class="absolute inset-0 h-full w-full object-cover opacity-65"
          />
          <div
            class="absolute inset-0 bg-linear-to-t from-[#10201e] via-[#10201e]/60 to-transparent"
          ></div>
          <div class="relative z-10 flex flex-col items-start">
            <span
              class="rounded-lg border border-[#d4b974]/60 bg-[#1b302b]/85 px-3 py-1 text-[11px] font-bold tracking-widest text-[#f9e5b2]"
              >A NEW MEMORY ADVENTURE</span
            >
            <h2
              class="mt-3 font-serif text-4xl font-black tracking-tight text-[#fff4d8] sm:text-5xl lg:text-6xl"
            >
              Memory<br />Dungeon
            </h2>
            <p class="mt-2 max-w-sm text-sm text-[#f0ddb8]">
              Morrow took your ordinary life. The fairy tales are yours to
              survive.
            </p>
            <p class="mt-2 text-xs font-semibold text-[#e5c98b]">
              Briar Marches · The House That Remembers
            </p>
          </div>
        </section>
        <section
          class="kr-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-3 sm:gap-4 sm:p-5 lg:p-7"
        >
          <div class="shrink-0">
            <p
              class="text-xs font-bold uppercase tracking-[.18em] text-[#d9be8e]"
            >
              Choose your memory magic
            </p>
            <h2 class="font-serif text-xl font-bold sm:text-2xl">
              Whose pictures fill Briar Camp?
            </h2>
          </div>
          <memory-dungeon-deck-selector
            :selected="world.deck"
            :mature-available="world.matureAvailable"
            :unlocked-realms="world.unlockedRealms"
            :ready-realms="world.readyRealms"
            @change="world.selectDeck"
          />
          <div
            class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#b79c6d]/35 bg-[#1c2d2b]/90 px-3 py-2 text-xs"
          >
            <span class="font-semibold text-[#ead6b3]"
              >Classic Match difficulty</span
            >
            <select
              v-model="memoryStore.selectedDifficulty"
              aria-label="Classic Match difficulty"
              class="rounded-lg border border-[#bba073]/60 bg-[#293e37] px-3 py-1.5 font-bold text-[#fff2d4]"
            >
              <option
                v-for="difficulty in memoryStore.difficulties"
                :key="difficulty.label"
                :value="difficulty"
              >
                {{ difficulty.label }}
              </option>
            </select>
          </div>
          <div class="mt-auto grid shrink-0 gap-2 pt-2 sm:grid-cols-[1fr_auto]">
            <button
              type="button"
              class="rounded-xl border-2 border-[#efdcaa] bg-[#b9d88d] px-4 py-3 text-sm font-black text-[#202b23] shadow-lg transition hover:bg-[#d4ecaa] sm:text-lg"
              @click="beginAdventure"
            >
              🌿
              {{
                hasExistingSave ? 'Continue Briar Marches' : 'Begin the tale'
              }}
            </button>
            <button
              type="button"
              class="rounded-xl border-2 border-[#bba073] bg-[#293735]/95 px-4 py-3 text-sm font-bold text-[#fff1d1] hover:bg-[#425347]"
              @click="emit('classic')"
            >
              🃏 Classic Match
            </button>
          </div>
          <div class="flex shrink-0 flex-wrap justify-center gap-2">
            <button
              ref="settingsTrigger"
              type="button"
              class="btn btn-sm btn-outline"
              data-testid="memory-launcher-settings"
              :aria-expanded="settingsOpen"
              @click="settingsOpen = true"
            >
              Settings
            </button>
            <button
              ref="questTrigger"
              type="button"
              class="btn btn-sm btn-outline"
              data-testid="memory-launcher-quests"
              :aria-expanded="questsOpen"
              @click="questsOpen = true"
            >
              Quests
            </button>
            <memory-dungeon-scrapbook show-achievements />
            <memory-dungeon-chronicle-trigger />
            <button
              type="button"
              class="btn btn-sm btn-outline"
              data-testid="memory-open-ending-gallery"
              @click="galleryOpen = true"
            >
              Remembered endings
            </button>
            <NuxtLink
              v-if="userStore.isLoggedIn && userStore.isAdmin"
              to="/admin/memory-dungeon-encounters"
              class="btn btn-sm btn-outline"
              data-testid="memory-admin-encounters-link"
            >
              Admin · Encounter Atlas
            </NuxtLink>
          </div>
          <p class="shrink-0 text-center text-[11px] text-[#d8c39b]">
            Your deck is shared by both modes. Classic difficulty is
            independent. Campaign progress autosaves on this device and syncs to
            your account when signed in.
          </p>
          <p
            v-if="error"
            role="alert"
            class="rounded-lg border border-amber-300/80 bg-red-950/80 px-3 py-2 text-sm font-bold text-[#fff0d0]"
          >
            {{ error }}
          </p>
        </section>
      </div>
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
        aria-label="Memory Dungeon settings"
        tabindex="-1"
        data-testid="memory-launcher-settings-dialog"
        class="max-h-full w-full max-w-lg overflow-y-auto overscroll-contain rounded-xl border-2 border-[#9f875e] bg-[#302b25] p-4"
      >
        <div class="flex items-center justify-between gap-2">
          <h2 class="font-serif text-lg font-bold">Settings</h2>
          <button
            type="button"
            class="btn btn-sm btn-outline"
            @click="settingsOpen = false"
          >
            Close
          </button>
        </div>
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
defineProps<{ error?: string }>()
const emit = defineEmits<{ explore: []; classic: [] }>()
const world = useMemoryWorldStore()
const memoryStore = useMemoryStore()
const userStore = useUserStore()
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
    emit('explore')
    return
  }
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
  emit('explore')
}

onMounted(() => {
  display.hydrate()
  world.hydrate()
})
</script>
