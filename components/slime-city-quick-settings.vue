<!-- /components/slime-city-quick-settings.vue -->
<!-- The one Slime City settings control. A gear opens this panel over the game
     without leaving or pausing it; every toggle writes the same store-owned,
     device-local preference, so nothing here has its own state to drift.
     Silas, 2026-11-24 PT: "Forfeit is a button in settings control. One simple
     control panel." Silas, 2026-12-07 PT: "settings should be a pop up menu, not
     the unique settings page that shows up here, but the same settings button
     when in battle mode, but upgraded with all options from our settings page."
     So the old full-screen settings view is gone and its four sections live
     here. A host passes its own actions in the default slot; `up` opens the
     panel above a gear that sits at the foot of a rail. -->
<template>
  <div ref="root" class="scq" data-testid="slime-quick-settings">
    <button
      ref="gearButton"
      type="button"
      :class="header ? 'scq-header-gear kr-header-utility' : 'scq-gear'"
      :aria-expanded="open"
      aria-controls="slime-quick-settings-panel"
      aria-label="Game settings"
      title="Game settings"
      data-testid="slime-quick-settings-gear"
      @click="open = !open"
    >
      <Icon
        name="kind-icon:settings"
        :class="header ? 'kr-header-tool-art kr-icon-5' : 'scq-icon'"
      />
    </button>
    <div
      v-if="open"
      id="slime-quick-settings-panel"
      class="scq-panel"
      :class="{ up, placed: !!panelStyle.top }"
      :style="panelStyle"
      role="dialog"
      aria-label="Game settings"
      data-testid="slime-quick-settings-panel"
      @keydown.esc.stop="close"
    >
      <div class="scq-top">
        <h3>SETTINGS</h3>
        <button
          type="button"
          class="scq-close"
          aria-label="Close settings"
          data-testid="slime-quick-close"
          @click="close"
        >
          ✕
        </button>
      </div>
      <p v-if="fighting">Changes apply now. Your fight keeps going.</p>
      <nav class="scq-sections" aria-label="Settings sections">
        <button
          v-for="pane in shownPanes"
          :key="pane.id"
          type="button"
          :aria-pressed="settingsPane === pane.id"
          :data-testid="`slime-settings-pane-${pane.id}`"
          @click="settingsPane = pane.id"
        >
          {{ pane.label }}
        </button>
      </nav>

      <div v-if="settingsPane === 'game'" class="scq-pane">
        <button
          v-if="fighting"
          type="button"
          class="scq-log-link"
          :aria-pressed="lab.battleLogOpen"
          data-testid="slime-settings-battle-log"
          @click="toggleBattleLog"
        >
          {{ lab.battleLogOpen ? 'Hide battle log' : 'View battle log' }}
        </button>
        <fieldset data-testid="slime-settings-motion">
          <legend>MOTION</legend>
          <button
            type="button"
            :aria-pressed="lab.reducedMotion"
            data-testid="slime-settings-reduced-motion"
            @click="lab.setReducedMotion(!lab.reducedMotion)"
          >
            REDUCED MOTION · {{ lab.reducedMotion ? 'ON' : 'OFF' }}
          </button>
          <button
            type="button"
            :aria-pressed="!splashSkipped"
            :disabled="startup.skipAllStartupPresentation"
            :title="
              startup.skipAllStartupPresentation
                ? 'Already skipped everywhere in your account settings.'
                : 'The Slime City loading splash and its animation. Saved on this browser.'
            "
            data-testid="slime-settings-loading-splash"
            @click="startup.setSkipForGame(SPLASH_KEY, !splashSkipped)"
          >
            LOADING SPLASH · {{ splashSkipped ? 'OFF' : 'ON' }}
          </button>
        </fieldset>
        <fieldset data-testid="slime-settings-clash-speed">
          <legend>CLASH SPEED</legend>
          <div class="scq-speed">
            <button
              v-for="speed in CLASH_SPEEDS"
              :key="speed"
              type="button"
              :aria-pressed="lab.clashSpeed === speed"
              :data-testid="`slime-settings-speed-${speed}`"
              @click="lab.setClashSpeed(speed)"
            >
              {{ speed.toUpperCase() }}
            </button>
          </div>
        </fieldset>
        <fieldset data-testid="slime-settings-text">
          <legend>TEXT</legend>
          <button
            type="button"
            :aria-pressed="lab.largeText"
            data-testid="slime-settings-large-text"
            @click="lab.setLargeText(!lab.largeText)"
          >
            LARGE TEXT · {{ lab.largeText ? 'ON' : 'OFF' }}
          </button>
          <button
            type="button"
            :aria-pressed="lab.largeCombatNumbers"
            data-testid="slime-settings-large-combat-numbers"
            @click="lab.setLargeCombatNumbers(!lab.largeCombatNumbers)"
          >
            LARGE COMBAT NUMBERS · {{ lab.largeCombatNumbers ? 'ON' : 'OFF' }}
          </button>
          <button
            type="button"
            :aria-pressed="lab.highContrast"
            data-testid="slime-settings-high-contrast"
            @click="lab.setHighContrast(!lab.highContrast)"
          >
            HIGH CONTRAST · {{ lab.highContrast ? 'ON' : 'OFF' }}
          </button>
        </fieldset>
        <!-- Starting the tutorial opens a practice fight, so it waits for the menus. -->
        <fieldset v-if="!fighting" data-testid="slime-settings-tutorial">
          <legend>TUTORIAL</legend>
          <button
            type="button"
            data-testid="slime-settings-tutorial-start"
            @click="startTutorial"
          >
            PLAY THE TUTORIAL
          </button>
          <button
            v-if="!pvpRoute"
            type="button"
            data-testid="slime-settings-how-to-play"
            @click="openQuick"
          >
            HOW TO PLAY · 3 STEPS
          </button>
          <button
            type="button"
            :aria-pressed="coach.helpShown"
            title="The tutorial offers for new players and the HOW TO PLAY link on the title screen."
            data-testid="slime-settings-tutorial-help"
            @click="coach.setHelpShown(!coach.helpShown)"
          >
            TUTORIAL PROMPTS · {{ coach.helpShown ? 'ON' : 'OFF' }}
          </button>
        </fieldset>
      </div>

      <div v-if="settingsPane === 'audio'" class="scq-pane">
        <fieldset data-testid="slime-settings-sound">
          <legend>SOUND</legend>
          <button
            type="button"
            :aria-pressed="sound.sound"
            data-testid="slime-settings-sound-all"
            @click="sound.setSound(!sound.sound)"
          >
            ALL SOUND · {{ sound.sound ? 'ON' : 'OFF' }}
          </button>
          <button
            type="button"
            :aria-pressed="sound.music"
            :disabled="!sound.sound"
            data-testid="slime-settings-music"
            @click="sound.setMusic(!sound.music)"
          >
            MUSIC · {{ sound.music ? 'ON' : 'OFF' }}
          </button>
          <button
            type="button"
            :aria-pressed="sound.effects"
            :disabled="!sound.sound"
            data-testid="slime-settings-effects"
            @click="sound.setEffects(!sound.effects)"
          >
            EFFECTS · {{ sound.effects ? 'ON' : 'OFF' }}
          </button>
        </fieldset>
        <fieldset v-if="standalone" data-testid="slime-settings-radio">
          <legend>RADIO</legend>
          <button
            type="button"
            :aria-pressed="sound.radioIdle === 'off'"
            data-testid="slime-settings-radio-off"
            @click="sound.tuneRadio(null, 'off')"
          >
            OFF
          </button>
          <button
            type="button"
            :aria-pressed="sound.radioIdle === 'chiptunes'"
            data-testid="slime-settings-radio-chiptunes"
            @click="sound.tuneRadio(null, 'chiptunes')"
          >
            CHIPTUNES
          </button>
          <button
            v-for="station in onAirStations"
            :key="station.id"
            type="button"
            :aria-pressed="sound.radioStation === station.id"
            :title="station.tagline"
            :data-testid="`slime-settings-radio-${station.id}`"
            @click="sound.tuneRadio(station.id)"
          >
            {{ station.name.toUpperCase() }} · {{ station.dial }}
          </button>
          <button
            v-if="sound.radioStation && sound.nowPlaying"
            type="button"
            data-testid="slime-settings-radio-skip"
            @click="sound.skipRadio()"
          >
            NEXT · {{ sound.nowPlaying.title.toUpperCase() }}
          </button>
          <p v-if="sound.radioStatus === 'unavailable'" role="status">
            Slime City Radio is off the air right now.
          </p>
        </fieldset>
      </div>

      <div v-if="settingsPane === 'account'" class="scq-pane">
        <fieldset>
          <legend>DASHBOARD</legend>
          <GameHeaderPin
            game-route="/play/slime-city"
            :default-pinned="pvp.pendingTurns > 0"
          />
        </fieldset>
        <fieldset data-testid="slime-settings-reset">
          <legend>RESET PROGRESS</legend>
          <template v-if="lab.canResetJourney">
            <label for="slime-reset-confirm">
              Erase this device's guest progress: Tower, decks and saves. Type
              RESET to confirm.
            </label>
            <input
              id="slime-reset-confirm"
              v-model="resetTyped"
              type="text"
              autocomplete="off"
              data-testid="slime-settings-reset-input"
            />
            <button
              type="button"
              :disabled="resetTyped.trim().toUpperCase() !== 'RESET'"
              data-testid="slime-settings-reset-confirm"
              @click="confirmReset"
            >
              RESET PROGRESS
            </button>
          </template>
          <p v-else>
            Signed-in progress is saved to your account and is not reset here.
          </p>
          <p v-if="lab.resetMessage" role="status">
            {{ lab.resetMessage }}
          </p>
        </fieldset>
        <!-- App stores require account deletion inside the app (slime-city/t-119). -->
        <fieldset
          v-if="user.isLoggedIn || deleteMessage"
          class="scq-danger"
          data-testid="slime-settings-delete-account"
        >
          <legend>DELETE ACCOUNT</legend>
          <template v-if="user.isLoggedIn && !user.isAdmin">
            <label for="slime-delete-confirm">
              Permanently delete your Kind Robots account and everything it
              owns: Slime City cards, Meat, decks, saves and friends, plus your
              progress in every other Kind Robots game. This cannot be undone.
              Type your username, {{ user.username }}, to confirm.
            </label>
            <input
              id="slime-delete-confirm"
              v-model="deleteTyped"
              type="text"
              autocomplete="off"
              autocapitalize="off"
              spellcheck="false"
              data-testid="slime-settings-delete-input"
            />
            <button
              type="button"
              class="scq-delete"
              :disabled="!deleteArmed || deleting"
              data-testid="slime-settings-delete-confirm"
              @click="confirmDeleteAccount"
            >
              {{ deleting ? 'DELETING…' : 'DELETE MY ACCOUNT' }}
            </button>
          </template>
          <p v-else-if="user.isAdmin">
            Admin accounts are removed from the admin console, not here.
          </p>
          <p v-if="deleteMessage" role="status">{{ deleteMessage }}</p>
        </fieldset>
      </div>

      <div v-if="settingsPane === 'apps'" class="scq-pane scq-apps">
        <SlimeCityDownloads />
      </div>

      <template v-if="pvpBattle">
        <NuxtLink
          to="/play/slime-city?vs=1"
          class="scq-action"
          data-testid="slime-pvp-back"
          @click="close"
          >← BACK TO VS</NuxtLink
        >
        <button
          v-if="pvp.duel?.stage !== 'finished'"
          type="button"
          class="scq-forfeit"
          :class="{ armed: forfeitArmed }"
          :disabled="pvp.sending"
          data-testid="slime-pvp-forfeit"
          @click="confirmForfeit"
        >
          {{ forfeitArmed ? 'TAP AGAIN TO FORFEIT' : '⚑ FORFEIT' }}
        </button>
      </template>
      <slot />
      <button
        type="button"
        class="scq-resume"
        data-testid="slime-quick-resume"
        @click="close"
      >
        {{ fighting ? 'BACK TO THE FIGHT' : 'DONE' }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useSlimeCityStore } from '~/stores/slimeCity'
import { useSlimeCityPvpStore } from '~/stores/slimeCityPvp'
import { useSlimeCitySoundStore } from '~/stores/slimeCitySound'
import { useSlimeCityInstallStore } from '~/stores/slimeCityInstall'
import {
  isSlimeCityAppLaunch,
  isSlimeCityInstallRoute,
} from '~/utils/slimeCity/installIdentity'
import { useSlimeCityTutorialStore } from '~/stores/slimeCityTutorial'
import { useStartupAnimationStore } from '~/stores/startupAnimationStore'
import { SLIME_CITY_EXPERIENCE } from '~/utils/gameExperience/games/slimeCity'
import { CLASH_SPEEDS } from '~/stores/helpers/slimeCityClashPreference'
import { useUserStore } from '~/stores/userStore'
import { performFetch } from '~/stores/utils'
import {
  slimeCityAccountDeletionConfirmed,
  slimeCityAccountDeletionPath,
} from '~/utils/slimeCity/accountDeletion'

const props = withDefaults(defineProps<{ up?: boolean; header?: boolean }>(), {
  up: false,
  header: false,
})
const lab = useSlimeCityStore()
const pvp = useSlimeCityPvpStore()
const sound = useSlimeCitySoundStore()
const coach = useSlimeCityTutorialStore()
const startup = useStartupAnimationStore()
const SPLASH_KEY = SLIME_CITY_EXPERIENCE.key
const splashSkipped = computed(
  () => startup.skipAllStartupPresentation || startup.skipsGame(SPLASH_KEY),
)
const user = useUserStore()
const route = useRoute()
const inApp = Boolean(useRuntimeConfig().public.slimeCityApp)
const install = useSlimeCityInstallStore()
const standalone = computed(
  () =>
    isSlimeCityInstallRoute(route.path) &&
    (install.active || isSlimeCityAppLaunch(route.path, route.query.app)),
)
const pvpRoute = computed(() => route.path === '/play/slime-city-pvp')
const pvpBattle = computed(() => pvpRoute.value && !!pvp.duel?.board)
/** A fight is on screen: a PvP board, or a Clash on the main game page. */
const labView = toRef(lab, 'view')
const fighting = computed(
  () => pvpBattle.value || (!pvpRoute.value && labView.value === 'clash'),
)

const settingsPanes = [
  { id: 'game', label: 'GAME' },
  { id: 'audio', label: 'SOUND & RADIO' },
  { id: 'account', label: 'ACCOUNT & SAVE' },
  { id: 'apps', label: 'GET THE APP' },
] as const
/** Inside the native apps GET THE APP would only point back at itself. */
const shownPanes = computed(() =>
  settingsPanes.filter((pane) => pane.id !== 'apps' || !inApp),
)
const settingsPane = ref<(typeof settingsPanes)[number]['id']>('game')

/** Silas, 2026-12-01 PT: a radio control beside the mute button. */
const onAirStations = computed(() =>
  sound.radioStations.filter((station) =>
    sound.radioEntries.some((entry) => entry.station === station.id),
  ),
)

const open = ref(false)
const forfeitArmed = ref(false)
/** A header gear sits near the right edge of a phone, so its panel is placed
 * against the viewport, right-aligned under the gear but never off-screen. */
const panelStyle = ref<Record<string, string>>({})
function placePanel(): void {
  const rect = gearButton.value?.getBoundingClientRect()
  if (props.up || !rect || typeof window === 'undefined') {
    panelStyle.value = {}
    return
  }
  const width = Math.min(304, window.innerWidth - 16)
  const left = Math.min(
    Math.max(8, rect.right - width),
    window.innerWidth - width - 8,
  )
  panelStyle.value = {
    top: `${Math.round(rect.bottom + 6)}px`,
    left: `${Math.round(left)}px`,
    width: `${width}px`,
    // The layout contract keeps viewport units out of the shell, so the panel
    // measures the room left below the gear instead.
    maxHeight: `${Math.max(160, Math.min(576, window.innerHeight - rect.bottom - 14))}px`,
  }
}
watch(open, (isOpen) => {
  forfeitArmed.value = false
  if (isOpen) {
    placePanel()
    settingsPane.value = 'game'
    if (standalone.value) void sound.loadRadio()
  }
})
watch(
  () => pvp.duel?.id,
  () => {
    forfeitArmed.value = false
  },
)
async function confirmForfeit() {
  if (!forfeitArmed.value) {
    forfeitArmed.value = true
    return
  }
  forfeitArmed.value = false
  await pvp.forfeit()
  close()
}

const resetTyped = ref('')
async function confirmReset(): Promise<void> {
  if (await lab.resetGuestJourney(resetTyped.value)) resetTyped.value = ''
}
const deleteTyped = ref('')
const deleting = ref(false)
const deleteMessage = ref('')
const deleteArmed = computed(() =>
  slimeCityAccountDeletionConfirmed(deleteTyped.value, user.username),
)
async function confirmDeleteAccount(): Promise<void> {
  const path = slimeCityAccountDeletionPath(user.userId)
  if (!deleteArmed.value || !path || deleting.value) return
  deleting.value = true
  deleteMessage.value = ''
  try {
    const result = await performFetch(path, { method: 'DELETE' })
    if (!result.success) {
      deleteMessage.value =
        result.message || 'The account could not be deleted. Try again.'
      return
    }
    deleteTyped.value = ''
    user.logout()
    deleteMessage.value =
      'Your account is deleted. You are playing as a guest now.'
  } finally {
    deleting.value = false
  }
}

function toggleBattleLog(): void {
  lab.battleLogOpen = !lab.battleLogOpen
  close()
}

function startTutorial(): void {
  open.value = false
  coach.start()
}
function openQuick(): void {
  open.value = false
  coach.openQuick()
}

const gearButton = ref<HTMLButtonElement | null>(null)
const root = ref<HTMLElement | null>(null)
/** A tap outside the panel closes it, as the radio panel does. */
function closeOutside(event: PointerEvent): void {
  if (open.value && !root.value?.contains(event.target as Node))
    open.value = false
}
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeOutside))

onMounted(() => {
  document.addEventListener('pointerdown', closeOutside)
  coach.hydrate()
  lab.hydrateReducedMotion()
  lab.hydrateClashSpeed()
  lab.hydrateLargeText()
  lab.hydrateLargeCombatNumbers()
  lab.hydrateHighContrast()
})

function close(): void {
  open.value = false
  gearButton.value?.focus()
}
</script>

<style scoped>
.scq {
  position: relative;
  display: inline-flex;
}
/* Header placement: a bare glyph like home, back and the radio dial beside it. */
.scq-header-gear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  flex-shrink: 0;
  border-radius: 0.75rem;
  color: var(--color-base-content);
  transition: color 0.15s ease;
}
.scq-header-gear:hover,
.scq-header-gear[aria-expanded='true'] {
  color: var(--color-primary);
}
.scq-header-gear:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}
@media (min-width: 1280px) {
  .scq-header-gear {
    width: 3rem;
    height: 3rem;
  }
}
.scq-gear {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.9rem;
  height: 1.9rem;
  border: 1px solid #5c99917a;
  border-radius: 0.45rem;
  background: #10231f;
  color: #dfff93;
}
.scq-gear[aria-expanded='true'] {
  border-color: #b9f151;
  color: #b9f151;
}
.scq-gear:focus-visible,
.scq-panel button:focus-visible,
.scq-panel input:focus-visible {
  outline: 2px solid #b9f151;
  outline-offset: 2px;
}
.scq-icon {
  width: 1.1rem;
  height: 1.1rem;
}
.scq-panel {
  position: absolute;
  top: calc(100% + 0.35rem);
  right: 0;
  z-index: 40;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  width: 19rem;
  max-width: calc(100vw - 1rem);
  max-height: 32rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0.65rem;
  /* Slime City's printed-comic plate: pink rule, ink drop shadow. */
  border: 2px solid #ff299e;
  border-radius: 0.2rem;
  background: #170f1ef7;
  box-shadow:
    3px 3px 0 #0a060d,
    0 0.6rem 1.6rem #000a;
  text-align: left;
  color: #e8f5ef;
}
.scq-panel.placed {
  position: fixed;
  right: auto;
  z-index: 86;
  max-width: none;
}
.scq-panel.up {
  top: auto;
  bottom: calc(100% + 0.35rem);
}
.scq-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.scq-panel h3 {
  margin: 0;
  font-size: 0.7rem;
  letter-spacing: 0.16em;
  color: #d5ff22;
}
.scq-panel p {
  margin: 0;
  font-size: 0.62rem;
  line-height: 1.35;
  color: #c7d8d2;
}
.scq-panel .scq-close {
  min-height: 1.8rem;
  min-width: 1.8rem;
  padding: 0;
  text-align: center;
}
.scq-sections {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.25rem;
}
.scq-panel .scq-sections button {
  text-align: center;
  font-size: 0.56rem;
}
.scq-pane {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}
.scq-pane fieldset {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin: 0;
  padding: 0.4rem 0.45rem 0.45rem;
  border: 1px solid #b978ff88;
  border-radius: 0.18rem;
}
.scq-pane legend {
  padding: 0 0.3rem;
  font-size: 0.56rem;
  font-weight: 850;
  letter-spacing: 0.16em;
  color: #fff4d9;
}
.scq-pane label {
  font-size: 0.62rem;
  line-height: 1.35;
  color: #c7d8d2;
}
.scq-pane input {
  min-height: 2rem;
  padding: 0.3rem 0.5rem;
  border: 1px solid #ff299e66;
  border-radius: 0.15rem;
  background: #0f0914;
  color: #e8f5ef;
  font-size: 0.75rem;
}
.scq-apps {
  container-type: inline-size;
}
.scq-panel button,
.scq-action {
  min-height: 2rem;
  padding: 0.3rem 0.5rem;
  border: 1px solid #ff299e55;
  border-radius: 0.15rem;
  background: #241629;
  color: #fff4d9;
  font-size: 0.62rem;
  font-weight: 850;
  letter-spacing: 0.08em;
  text-align: left;
}
.scq-speed {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.25rem;
}
.scq-panel .scq-speed button {
  text-align: center;
}
.scq-panel button[aria-pressed='true'] {
  border-color: #d5ff22;
  color: #d5ff22;
}
.scq-panel button:disabled {
  opacity: 0.5;
}
.scq-panel .scq-forfeit {
  border-color: #b3646d;
  color: #f6b6a3;
}
.scq-pane .scq-danger {
  border-color: #ff6f7a88;
}
.scq-panel .scq-delete {
  border-color: #b3646d;
  color: #f6b6a3;
}
.scq-panel .scq-delete:not(:disabled) {
  border-color: #ff6f7a;
  background: #4b1f26;
}
.scq-panel .scq-forfeit.armed {
  border-color: #ff6f7a;
  background: #4b1f26;
}
.scq-panel .scq-log-link {
  border: 0;
  background: transparent;
  color: #d5ff22;
  text-decoration: underline;
  text-transform: none;
}
.scq-panel .scq-resume {
  margin-top: 0.2rem;
  text-align: center;
  background: #d5ff22;
  color: #170f1e;
  box-shadow: 2px 2px 0 #ff299e;
}
</style>
