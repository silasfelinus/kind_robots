<template>
  <section
    class="scs"
    :class="{ leaving }"
    :data-slime-focus="focused ? '' : undefined"
    :style="{ '--crew': crewTone(picked.color) }"
    aria-labelledby="slime-splash-title"
    data-testid="slime-city-splash"
  >
    <div class="scs-sky" aria-hidden="true">
      <SlimeCityArtwork
        :key="'sky-' + picked.id"
        class="scs-backdrop"
        :image-id="slimeArtId('ui', 'title-splash')"
        :fallback-image-id="slimeArtId('districts', homeDistrict)"
        :alt="picked.district + ' skyline'"
        compact
        data-testid="slime-splash-backdrop"
      />
      <picture v-if="backgroundScene" class="scs-gutter-picture">
        <source
          media="(max-width: 599px)"
          :srcset="gutterBackgroundUrl(backgroundScene, 'mobile')"
        />
        <source
          media="(orientation: portrait)"
          :srcset="gutterBackgroundUrl(backgroundScene, 'tablet')"
        />
        <img
          :src="gutterBackgroundUrl(backgroundScene, 'desktop')"
          :class="{ 'is-loaded': backgroundLoaded }"
          alt=""
          fetchpriority="high"
          decoding="async"
          data-testid="slime-gutter-background"
          @load="backgroundLoaded = true"
          @error="backgroundLoaded = false"
        />
      </picture>
      <div class="scs-shade"></div>
      <div class="scs-pool"></div>
      <span
        v-for="bubble in BUBBLES"
        :key="bubble.id"
        class="scs-bubble"
        :style="bubble.style"
      ></span>
    </div>

    <button
      type="button"
      class="scs-focus-toggle"
      :aria-label="focused ? 'Show dashboard' : 'Hide dashboard'"
      :aria-pressed="focused"
      :title="focused ? 'Exit fullscreen' : 'Fullscreen'"
      data-testid="slime-splash-fullscreen"
      @click="focused = !focused"
    >
      <icon
        :name="focused ? 'kind-icon:close' : 'kind-icon:fullscreen'"
        class="size-5"
      />
    </button>
    <div class="scs-content">
      <header class="scs-head">
        <h1 id="slime-splash-title" class="scs-title">
          <span class="scs-wordmark">
            SLIME CITY
            <span
              v-for="(position, i) in DRIP_POSITIONS"
              :key="position"
              class="scs-title-drip"
              aria-hidden="true"
              :style="{
                left: position + '%',
                animationDelay: 0.08 + i * 0.15 + 's',
              }"
            ></span>
          </span>
        </h1>
        <span class="scs-toxic" aria-hidden="true">TOXIC BY DESIGN</span>
        <p class="scs-tagline">
          Six rival crews. Seven districts. One radioactive megacity.
        </p>
        <button
          type="button"
          class="scs-alpha-trigger"
          aria-haspopup="dialog"
          aria-controls="slime-alpha-dialog"
          data-testid="slime-alpha-trigger"
          @click="alphaDialog?.showModal()"
        >
          Alpha
        </button>
        <button
          v-if="lab.journeyOpen && canContinue"
          type="button"
          class="scs-continue"
          :disabled="leaving"
          data-testid="slime-splash-continue"
          @click="resumeJourney"
        >
          <span aria-hidden="true">▶</span> Continue Journey
          <small
            >{{ lab.team.name }} · Chapter
            {{ lab.campaignState.wins + 1 }}</small
          >
        </button>
        <div
          v-if="lab.journeyOpen && lab.deviceImport"
          class="scs-import"
          role="region"
          aria-label="Journey saved on this device"
          data-testid="slime-splash-import"
        >
          <p>
            <b>A journey is saved on this device.</b>
            {{ importSummary }}
          </p>
          <div class="scs-import-actions">
            <button
              type="button"
              class="scs-import-go"
              data-testid="slime-splash-import-go"
              @click="lab.importDeviceJourney()"
            >
              Bring it into my account
            </button>
            <button
              type="button"
              class="scs-import-skip"
              data-testid="slime-splash-import-skip"
              @click="lab.dismissDeviceImport()"
            >
              Not now
            </button>
          </div>
          <small
            >Tower cinders and records stay behind. The copy on this device is
            not changed.</small
          >
        </div>
        <div class="scs-corner" data-testid="slime-splash-console">
          <SlimeCitySoundToggle />
          <SlimeCityRadioToggle />
          <button
            type="button"
            class="scs-settings"
            aria-label="Achievements"
            title="Achievements"
            :aria-expanded="achievementsOpen"
            aria-controls="slime-splash-achievements-panel"
            data-testid="slime-splash-achievements"
            @click="achievementsOpen = !achievementsOpen"
          >
            <SlimeCityArtwork
              class="scs-control-art"
              :image-id="slimeArtId('ui', 'achievements-control')"
              :fallback-image-id="slimeArtId('rewards', 'ever-tower')"
              alt=""
              fallback="Achievements"
              compact
            />
          </button>
          <button
            v-if="lab.journeyOpen"
            type="button"
            class="scs-settings"
            aria-label="Scrapbook and endings"
            title="Scrapbook and endings"
            :disabled="leaving"
            data-testid="slime-splash-scrapbook"
            @click="openScrapbook"
          >
            <icon name="kind-icon:book-open" class="h-6 w-6" />
          </button>
          <button
            type="button"
            class="scs-settings"
            aria-label="Settings"
            title="Settings"
            data-testid="slime-splash-settings"
            @click="go(() => (lab.view = 'settings'))"
          >
            <SlimeCityArtwork
              class="scs-control-art"
              :image-id="slimeArtId('ui', 'settings-control')"
              :fallback-image-id="slimeArtId('cards', 'overclock')"
              alt=""
              fallback="Settings"
              compact
            />
          </button>
        </div>
        <button
          type="button"
          class="scs-board-link"
          data-testid="slime-splash-board"
          :disabled="leaving"
          :aria-label="
            boardReady
              ? 'Slime Board, ' + boardReady + ' available actions'
              : 'Slime Board'
          "
          @click="go(() => lab.showRewards())"
        >
          SLIME BOARD
          <span v-if="lab.progressLoaded" class="scs-board-meat">
            <SlimeCityMeatIcon class="size-4" />
            {{ lab.progress.meat }}
          </span>
          <span v-if="boardReady" class="scs-board-badge">
            {{ boardReady }}
          </span>
        </button>
        <button
          v-if="lab.storyError"
          type="button"
          class="scs-board-link"
          :title="lab.storyError"
          @click="lab.hydrateStory()"
        >
          STORY SYNC ERROR · RELOAD
        </button>
        <NuxtLink
          v-if="userStore.isLoggedIn && userStore.isAdmin"
          to="/admin/slime-city-review"
          class="btn btn-xs btn-outline self-start"
          data-testid="slime-admin-review-link"
        >
          Admin portal
        </NuxtLink>
      </header>

      <section
        v-if="achievementsOpen"
        id="slime-splash-achievements-panel"
        class="scs-trophies kr-scroll"
        aria-label="Slime City achievements"
        data-testid="slime-splash-achievements-panel"
        @keydown.esc="achievementsOpen = false"
      >
        <div class="scs-trophies-head">
          <strong>ACHIEVEMENTS</strong>
          <button
            type="button"
            class="scs-trophies-close"
            data-testid="slime-splash-achievements-close"
            @click="achievementsOpen = false"
          >
            CLOSE
          </button>
        </div>
        <GameAchievementStrip
          game="slime-city"
          layout="icons"
          :art-fallbacks="slimeCityFallbacks"
        />
        <p class="scs-trophies-note">
          Win Clashes, build decks and climb the Tower to earn them.
        </p>
      </section>

      <nav
        class="scs-modes"
        :class="{ 'no-journey': !lab.journeyOpen }"
        aria-label="Play Slime City"
      >
        <button
          type="button"
          class="scs-tile primary"
          :disabled="leaving"
          data-testid="slime-splash-battle"
          @click="enter(modes[0]!.id)"
        >
          <SlimeCityArtwork
            class="scs-tile-art"
            :image-id="modes[0]!.art"
            :fallback-image-id="slimeArtId('crews', picked.id)"
            :alt="modes[0]!.title"
            compact
          />
          <icon :name="modes[0]!.icon" class="scs-tile-icon" />
          <strong>{{ modes[0]!.title }}</strong>
          <small class="scs-tile-caption">BATTLE</small>
        </button>
        <button
          v-if="lab.journeyOpen"
          type="button"
          class="scs-tile"
          :disabled="leaving"
          data-testid="slime-splash-journey"
          @click="enter(modes[1]!.id)"
        >
          <SlimeCityArtwork
            class="scs-tile-art"
            :image-id="modes[1]!.art"
            :fallback-image-id="slimeArtId('crews', picked.id)"
            :alt="modes[1]!.title"
            compact
          />
          <icon :name="modes[1]!.icon" class="scs-tile-icon" />
          <strong>{{ modes[1]!.title }}</strong>
        </button>
        <button
          type="button"
          class="scs-tile"
          :disabled="leaving"
          data-testid="slime-splash-tower"
          @click="enter(modes[2]!.id)"
        >
          <SlimeCityArtwork
            class="scs-tile-art"
            :image-id="modes[2]!.art"
            :fallback-image-id="slimeArtId('crews', picked.id)"
            :alt="modes[2]!.title"
            compact
          />
          <icon :name="modes[2]!.icon" class="scs-tile-icon" />
          <strong>{{ modes[2]!.title }}</strong>
          <small class="scs-tile-caption">CLIMB</small>
        </button>
        <button
          type="button"
          class="scs-tile"
          :disabled="leaving"
          data-testid="slime-splash-decks"
          @click="enter(modes[3]!.id)"
        >
          <SlimeCityArtwork
            class="scs-tile-art"
            :image-id="modes[3]!.art"
            :fallback-image-id="slimeArtId('crews', picked.id)"
            :alt="modes[3]!.title"
            compact
          />
          <icon :name="modes[3]!.icon" class="scs-tile-icon" />
          <strong>{{ modes[3]!.title }}</strong>
          <small class="scs-tile-caption">BUILD DECKS</small>
        </button>
      </nav>
    </div>
    <dialog
      id="slime-alpha-dialog"
      ref="alphaDialog"
      class="scs-alpha"
      aria-labelledby="slime-alpha-heading"
      data-testid="slime-alpha-notice"
      @click.self="alphaDialog?.close()"
    >
      <div class="scs-alpha-inner">
        <div class="scs-alpha-heading">
          <strong id="slime-alpha-heading">Alpha</strong>
          <button
            type="button"
            class="scs-trophies-close"
            aria-label="Close Alpha notice"
            @click="alphaDialog?.close()"
          >
            CLOSE
          </button>
        </div>
        <p>
          This game is in Alpha and in highly active development. Any cards and
          rules are subject to change.
        </p>
        <p>
          Feedback, Requests, Extortion letters and Death Threats can be sent
          <NuxtLink to="/play/slime-city-feedback" @click="alphaDialog?.close()"
            >here</NuxtLink
          >.
        </p>
      </div>
    </dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useSlimeCityStore } from '~/stores/slimeCity'
import { useUserStore } from '~/stores/userStore'
import { slimeArtId } from '~/utils/slimeCity/artManifest'
import { CAMPAIGN_DISTRICTS } from '~/utils/slimeCity/city'
import { slimeBoardReadyCount } from '~/utils/slimeCity/progression'
import type { Team } from '~/utils/slimeCity/prototypes'
import {
  chooseGutterScene,
  gutterBackgroundUrl,
  type GutterScene,
} from '~/utils/slimeCity/gutterGlam'

type Destination = 'clash' | 'campaign' | 'tower' | 'collection'

const lab = useSlimeCityStore()
const userStore = useUserStore()
const focused = ref(false)
const boardNow = ref(new Date())
let boardClock: ReturnType<typeof setInterval> | undefined
const boardReady = computed(() =>
  lab.progressLoaded
    ? slimeBoardReadyCount(
        lab.progress,
        boardNow.value,
        lab.unlockMode === 'trickle',
      )
    : 0,
)

const backgroundScene = ref<GutterScene | null>(null)
const backgroundLoaded = ref(false)
onMounted(() => {
  backgroundScene.value = chooseGutterScene()
  boardClock = setInterval(() => (boardNow.value = new Date()), 30_000)
})

const DRIP_POSITIONS = [5, 16, 36, 62, 91]

const TONES: Record<Team['color'], string> = {
  red: '#fe6657',
  blue: '#6fc8ff',
  purple: '#d38cff',
  green: '#c7fa62',
  gold: '#f7c968',
}

const BUBBLES = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  style: {
    left: ((i * 37 + 11) % 96) + 2 + '%',
    width: 0.35 + ((i * 7) % 5) * 0.18 + 'rem',
    height: 0.35 + ((i * 7) % 5) * 0.18 + 'rem',
    animationDelay: -((i * 1.7) % 9) + 's',
    animationDuration: 7 + ((i * 3) % 6) + 's',
  },
}))

/**
 * kind_robots#6091 (Silas, 2026-11-28 PT): HOME was "kinda redundant next to
 * the vs." Crews are chosen where they are played (VS, JOURNEY, the deck
 * builder), so the title screen is the game's front door and main menu only.
 */
const picked = computed(() => lab.team)
const homeDistrict = computed(() => CAMPAIGN_DISTRICTS[picked.value.id])
const canContinue = computed(
  () => lab.storyLoaded && lab.campaignState.wins > 0,
)

/** "Gene Riot Catgirls: 3 chapters won, 1 ending." for the import offer. */
const importSummary = computed(() => {
  const offer = lab.deviceImport
  if (!offer) return ''
  const count = (n: number, one: string, many: string) =>
    n + ' ' + (n === 1 ? one : many)
  const parts = [
    offer.chapters ? count(offer.chapters, 'chapter won', 'chapters won') : '',
    offer.districts
      ? count(offer.districts, 'district cleared', 'districts cleared')
      : '',
    offer.endings ? count(offer.endings, 'ending', 'endings') : '',
  ].filter(Boolean)
  const crew = lab.teams.find((team) => team.id === offer.team)?.name
  return (crew ? crew + ': ' : '') + parts.join(', ') + '.'
})

/**
 * Silas, 2026-11-10 PT: "It's confusing to have no parity between top of the
 * dashboard and the bottom buttons. Simple!" The title screen's tiles are the
 * game's tabs, in tab order, named exactly as the tabs are.
 */
const modes = computed<
  { id: Destination; title: string; icon: string; art: number | null }[]
>(() => [
  {
    id: 'clash',
    title: 'VS',
    icon: 'kind-icon:lightning',
    art: slimeArtId('boards', 'pitworks-blackout'),
  },
  {
    id: 'campaign',
    title: 'Journey',
    icon: 'kind-icon:story',
    art:
      slimeArtId('story', picked.value.id + '/opening') ??
      slimeArtId('story', picked.value.id + '/1/scene'),
  },
  {
    id: 'tower',
    title: 'Tower',
    icon: 'kind-icon:castle',
    art: slimeArtId('districts', 'crown'),
  },
  {
    id: 'collection',
    title: 'Collection',
    icon: 'kind-icon:cards',
    art: slimeArtId('ui', 'card-back'),
  },
])

const leaving = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

function crewTone(color: Team['color']): string {
  return TONES[color] ?? '#c5ff59'
}

/** Leave the title screen: keep the chosen crew, play the exit, then go. */
function go(open: () => void): void {
  if (leaving.value) return
  leaving.value = true
  timer = setTimeout(open, 260)
}
function resumeJourney(): void {
  go(() => lab.showCampaign())
}

const slimeCityFallbacks: Readonly<Record<string, number | null>> = {
  'slime-city-first-clash-win': slimeArtId('bosses', 'catgirls/gloat'),
  'slime-city-chapter-won': slimeArtId('story', 'catgirls/journey-mixed'),
  'slime-city-third-form': slimeArtId('evolutions', 'pogo-punk@3'),
  'slime-city-first-pack': slimeArtId('cards', 'broker'),
  'slime-city-alliance-builder': slimeArtId('ui', 'title-splash'),
  'slime-city-district-champion': slimeArtId('districts', 'pitworks'),
  'slime-city-campaign-catgirls': slimeArtId('story', 'catgirls/journey-left'),
  'slime-city-campaign-bloodfairies': slimeArtId(
    'story',
    'bloodfairies/journey-left',
  ),
  'slime-city-campaign-ironjaw': slimeArtId('story', 'ironjaw/journey-left'),
  'slime-city-campaign-riot': slimeArtId('story', 'riot/journey-left'),
  'slime-city-campaign-undertow': slimeArtId('story', 'undertow/journey-left'),
  'slime-city-campaign-exchange': slimeArtId('story', 'exchange/journey-left'),
  'slime-city-conviction-triumph': slimeArtId('story', 'ironjaw/journey-mixed'),
  'slime-city-cunning-compromise': slimeArtId(
    'story',
    'exchange/journey-right',
  ),
  'slime-city-power-play': slimeArtId('attacks', 'blast'),
  'slime-city-last-breath': slimeArtId('bosses', 'bloodfairies/hit'),
  'slime-city-untouchable': slimeArtId('bosses', 'undertow/gloat'),
  'slime-city-triple-threat': slimeArtId('evolutions', 's1-confetti-cannon@3'),
  'slime-city-pack-rat': slimeArtId('rewards', 'street-pack'),
  'slime-city-pvp-win': 272642,
  'slime-city-tower-floor-6': slimeArtId('districts', 'foundry'),
  'slime-city-tower-summit': 272644,
  'slime-city-all-crews': 272641,
  'slime-city-city-finale': slimeArtId('districts', 'crown'),
}

const achievementsOpen = ref(false)
const alphaDialog = ref<HTMLDialogElement | null>(null)

/** Title-console Scrapbook: open the Journey on its endings gallery. */
function openScrapbook(): void {
  go(() => {
    lab.showCampaign()
    lab.endingsOpen = true
  })
}

function enter(destination: Destination): void {
  go(() => {
    if (destination === 'campaign') lab.showCampaign()
    else if (destination === 'tower') lab.showTower()
    else if (destination === 'collection') lab.showCards()
    else lab.showVs()
  })
}

onBeforeUnmount(() => {
  clearTimeout(timer)
  clearInterval(boardClock)
})
</script>

<style scoped>
.scs {
  position: relative;
  isolation: isolate;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: #f7f2e8;
  background: #0a0e16;
  font-family: system-ui, sans-serif;
  container: slime-splash / size;
  transition:
    opacity 0.26s ease,
    transform 0.26s ease;
}
.scs.leaving {
  opacity: 0;
  transform: scale(1.03);
}

.scs-bar {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  padding-inline: 0.5rem;
}
.scs-bar-mark {
  font-size: clamp(1.1rem, 2vw, 1.5rem);
  font-weight: 1000;
  font-style: italic;
  letter-spacing: -0.06em;
  color: #f7f2e8;
}
.scs-bar-mark span {
  margin-left: 0.2em;
  color: #c5ff59;
}
.scs-bar-note {
  color: #a6aac0;
  font-size: 0.6rem;
  font-weight: 850;
  letter-spacing: 0.2em;
}

.scs-sky {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}
.scs-backdrop {
  position: absolute;
  inset: 0;
  margin: 0;
  animation: scs-drift 26s ease-in-out infinite alternate;
}
.scs-backdrop :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.scs-backdrop :deep(.slime-art-fallback) {
  display: none;
}
.scs-shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, #070b12f2 0%, #070b12c0 45%, #070b1266 100%),
    linear-gradient(#070b1200 55%, #070b12e6 100%);
}
.scs-pool {
  position: absolute;
  inset: auto -10% -7rem;
  height: 11rem;
  border-radius: 50% 50% 0 0 / 30% 30% 0 0;
  background: radial-gradient(
    ellipse at 50% 0%,
    #c5ff5999,
    #5fae2f4d 35%,
    transparent 70%
  );
  filter: blur(8px);
  animation: scs-pulse 5s ease-in-out infinite;
}
.scs-bubble {
  position: absolute;
  bottom: -1rem;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, #f4ffd5, #c5ff59 55%, #6fb72e);
  box-shadow: 0 0 10px #c5ff59aa;
  opacity: 0;
  animation: scs-rise linear infinite;
}

.scs-content {
  box-sizing: border-box;
  height: 100%;
  width: min(100%, 78rem);
  margin-inline: auto;
  padding: clamp(0.6rem, 3cqh, 2rem) clamp(0.75rem, 3cqw, 2rem);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr) auto;
  grid-template-areas:
    'head'
    'modes';
  gap: clamp(0.5rem, 2cqh, 1.25rem) clamp(0.75rem, 3cqw, 2.5rem);
}

.scs-head {
  position: relative;
  grid-area: head;
  display: flex;
  flex-direction: column;
  gap: clamp(0.25rem, 1cqh, 0.6rem);
  min-width: 0;
}
.scs-overline {
  margin: 0;
  color: #b9bed2;
  font-size: 0.62rem;
  font-weight: 850;
  letter-spacing: 0.24em;
}
/* Cap at 7rem: .scs-content stops growing at 78rem, so past ~1250px of
   container width a larger title overran its column and slid under the crew
   poster (2560px capture, slime-city/t-012 layout QA, 2026-11-19 PT). */
.scs-title {
  margin: 0;
  font-size: clamp(2.4rem, min(9cqw, 15cqh), 7rem);
  font-weight: 1000;
  font-style: italic;
  line-height: 1.05;
  letter-spacing: -0.015em;
  white-space: nowrap;
  overflow: visible;
  color: #c5ff59;
  text-shadow:
    0 0.06em 0 #4f8a1c,
    0 0 0.4em #c5ff5966,
    0 0 1.2em #ff538144;
}
.scs-wordmark {
  display: inline-block;
  position: relative;
  animation: scs-drop 0.55s cubic-bezier(0.2, 1.4, 0.4, 1) backwards;
}
.scs-title-drip {
  position: absolute;
  pointer-events: none;
  top: 80%;
  width: 0.09em;
  height: 0.22em;
  border-radius: 0 0 999px 999px;
  background: #c5ff59;
  box-shadow: 0 0 6px #c5ff59aa;
  transform-origin: top;
  animation: scs-drip 3.6s ease-in infinite;
}
.scs-tagline {
  margin: 0;
  max-width: 34rem;
  color: #e7ecf3;
  font-size: clamp(0.9rem, 2.4cqh, 1.2rem);
  font-weight: 650;
  text-shadow: 0 1px 6px #000;
}

.scs-continue {
  align-self: flex-start;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.35rem 0.6rem;
  margin-top: 0.5rem;
  padding: 0.55rem 0.85rem;
  border: 2px solid #c5ff59;
  border-radius: 0.75rem;
  background: #0c1823e8;
  color: #c5ff59;
  font-weight: 900;
  cursor: pointer;
}
.scs-continue small {
  color: #f7f2e8;
  font-size: 0.72rem;
  font-weight: 650;
}
.scs-continue:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}
.scs-continue:disabled {
  opacity: 0.6;
  cursor: default;
}

.scs-import {
  align-self: flex-start;
  max-width: 26rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  margin-top: 0.5rem;
  padding: 0.6rem 0.8rem;
  border: 1px solid #6fc8ff88;
  border-radius: 0.75rem;
  background: #0c1823e8;
  color: #f7f2e8;
  font-size: 0.8rem;
  line-height: 1.35;
}
.scs-import p {
  margin: 0;
}
.scs-import b {
  display: block;
  color: #6fc8ff;
}
.scs-import small {
  color: #a9b8c6;
  font-size: 0.68rem;
}
.scs-import-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.scs-import-go,
.scs-import-skip {
  padding: 0.4rem 0.7rem;
  border-radius: 0.6rem;
  font-weight: 850;
  cursor: pointer;
}
.scs-import-go {
  border: 2px solid #6fc8ff;
  background: #6fc8ff;
  color: #06121c;
}
.scs-import-skip {
  border: 1px solid #f7f2e855;
  background: none;
  color: #f7f2e8;
}
.scs-import-go:focus-visible,
.scs-import-skip:focus-visible {
  outline: 2px solid #fff;
  outline-offset: 2px;
}

.scs-corner {
  position: absolute;
  top: 0;
  right: 0;
  display: flex;
  gap: 0.4rem;
}
.scs-settings {
  display: grid;
  place-items: center;
  width: 2.6rem;
  height: 2.6rem;
  border: 1px solid #c5ff5955;
  border-radius: 999px;
  background: #0e1420d9;
  color: #e7ecf3;
  cursor: pointer;
}
.scs-settings:hover {
  border-color: #c5ff59;
  color: #c5ff59;
}
.scs-modes {
  grid-area: modes;
  display: grid;
  justify-content: center;
  grid-template-columns: repeat(4, minmax(0, 17rem));
  gap: clamp(0.4rem, 1.4cqw, 0.9rem);
}
.scs-modes.no-journey {
  grid-template-columns: repeat(3, minmax(0, 17rem));
}
.scs-tile {
  position: relative;
  isolation: isolate;
  aspect-ratio: 4 / 5;
  max-height: 46cqh;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 0.35rem;
  overflow: hidden;
  padding: 0.5rem;
  border: 2px solid #c5ff5955;
  border-radius: 1rem;
  background: #0e1420;
  color: #f7f2e8;
  cursor: pointer;
  transition:
    transform 0.15s,
    border-color 0.15s,
    box-shadow 0.15s;
}
.scs-tile-art {
  position: absolute;
  inset: 0;
  z-index: -2;
  margin: 0;
  opacity: 0.95;
  transition:
    opacity 0.2s,
    transform 0.4s;
}
.scs-tile-art :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.scs-tile-art :deep(.slime-art-fallback) {
  display: none;
}
.scs-tile::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(180deg, transparent 45%, #070b12f0 92%);
}
.scs-tile-icon {
  width: clamp(1.6rem, 5cqw, 2.8rem);
  height: clamp(1.6rem, 5cqw, 2.8rem);
  color: #c5ff59;
  filter: drop-shadow(0 2px 6px #000);
}
.scs-tile strong {
  font-size: clamp(0.72rem, 1.8cqw, 1.15rem);
  font-weight: 1000;
  font-style: italic;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  text-shadow: 0 2px 6px #000;
}
.scs-tile:hover:not(:disabled) {
  transform: translateY(-3px);
  border-color: #c5ff59;
  box-shadow: 0 0 22px #c5ff5944;
}
.scs-tile:hover:not(:disabled) .scs-tile-art {
  opacity: 1;
  transform: scale(1.05);
}
.scs-tile:focus-visible,
.scs-settings:focus-visible {
  outline: 2px solid #c5ff59;
  outline-offset: 2px;
}
.scs-settings:disabled {
  opacity: 0.5;
  cursor: default;
}
.scs-trophies {
  position: absolute;
  z-index: 3;
  top: clamp(3.4rem, 9cqh, 4.5rem);
  right: clamp(0.75rem, 3cqw, 2rem);
  width: min(26rem, calc(100% - 1.5rem));
  max-height: min(70cqh, 32rem);
  overflow-y: auto;
  padding: 0.85rem;
  border: 1px solid #c5ff5966;
  border-radius: 1rem;
  background: #0b111be8;
  box-shadow: 0 1rem 2.5rem #0009;
  text-align: left;
}
.scs-trophies-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}
.scs-trophies-head strong {
  color: #c5ff59;
  font-size: 0.75rem;
  font-weight: 950;
  letter-spacing: 0.2em;
}
.scs-trophies-close {
  border: 1px solid #c5ff5955;
  border-radius: 999px;
  padding: 0.2rem 0.7rem;
  background: transparent;
  color: #e7ecf3;
  font-size: 0.65rem;
  font-weight: 850;
  letter-spacing: 0.12em;
  cursor: pointer;
}
.scs-trophies-close:focus-visible {
  outline: 2px solid #c5ff59;
  outline-offset: 2px;
}
.scs-trophies-note {
  margin-top: 0.6rem;
  color: #a6aac0;
  font-size: 0.7rem;
}
.scs-tile.primary {
  border-color: #c5ff59;
  box-shadow: 0 0 24px #c5ff5955;
}
.scs-tile:disabled {
  cursor: default;
}

/* Tall or narrow screens: title, poster, then the five tiles. */
@container slime-splash (max-aspect-ratio: 5 / 4) {
  .scs-content {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) auto;
    grid-template-areas: 'head' 'modes';
    text-align: center;
  }
  .scs-head {
    align-items: center;
  }
  /* Stacked layout: the console row sits above the centered title, never on it. */
  .scs-corner {
    position: static;
    order: -1;
    align-self: flex-end;
  }
  .scs-title {
    font-size: clamp(2.2rem, min(13cqw, 10cqh), 7rem);
  }
  .scs-modes {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .scs-modes.no-journey {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .scs-tile {
    aspect-ratio: 5 / 4;
    max-height: 24cqh;
  }
}
@container slime-splash (max-width: 34rem) {
  .scs-tagline,
  .scs-overline {
    display: none;
  }
  .scs-modes {
    gap: 0.3rem;
  }
  .scs-tile {
    padding: 0.3rem 0.15rem;
    border-radius: 0.7rem;
  }
  .scs-tile strong {
    font-size: 0.58rem;
    letter-spacing: 0.01em;
  }
  .scs-settings {
    width: 2.1rem;
    height: 2.1rem;
  }
}
@container slime-splash (max-height: 34rem) {
  .scs-overline {
    display: none;
  }
}

@keyframes scs-drop {
  from {
    opacity: 0;
    transform: translateY(-0.6em) scaleY(1.2);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes scs-drip {
  0%,
  55% {
    transform: scaleY(0.2);
    opacity: 0.9;
  }
  85% {
    transform: scaleY(1.6);
    opacity: 1;
  }
  100% {
    transform: scaleY(1.6) translateY(0.2em);
    opacity: 0;
  }
}
@keyframes scs-rise {
  0% {
    transform: translateY(0) translateX(0);
    opacity: 0;
  }
  10% {
    opacity: 0.8;
  }
  100% {
    transform: translateY(-70cqh) translateX(1rem);
    opacity: 0;
  }
}
@keyframes scs-pulse {
  0%,
  100% {
    opacity: 0.75;
  }
  50% {
    opacity: 1;
  }
}
@keyframes scs-drift {
  from {
    transform: scale(1.04) translateX(0);
  }
  to {
    transform: scale(1.1) translateX(-2%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .scs,
  .scs-wordmark,
  .scs-title-drip,
  .scs-pool,
  .scs-backdrop,
  .scs-tile,
  .scs-tile-art {
    animation: none !important;
    transition: none !important;
  }
  .scs-bubble {
    display: none;
  }
}

/* Gutter Glam title: art is the stage, the lettering is a printed poster. */
.scs {
  background: #140e1b;
  box-shadow: inset 0 0 0 3px #ff299e;
}
.scs-gutter-picture,
.scs-gutter-picture img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  pointer-events: none;
}
.scs-gutter-picture img {
  opacity: 0;
}
.scs-gutter-picture img.is-loaded {
  opacity: 1;
}
.scs-shade {
  background: linear-gradient(
    180deg,
    #100a19aa 0%,
    transparent 38%,
    transparent 72%,
    #100a19bb 100%
  );
}
.scs-content {
  width: 100%;
  padding: clamp(0.65rem, 2cqh, 1.5rem) clamp(0.65rem, 2cqw, 1.6rem);
}
.scs-head {
  align-items: flex-start;
  padding-top: clamp(0.35rem, 2cqh, 1.2rem);
}
.scs-overline {
  color: #fff4d9;
  background: #140e1b;
  padding: 0.35rem 0.6rem;
  transform: rotate(-1deg);
}
.scs-title {
  position: relative;
  z-index: 1;
  max-width: 100%;
  padding: 0.14em 0.28em 0.26em;
  background:
    radial-gradient(circle, #ff299e55 0.8px, transparent 1px) 0 0 / 5px 5px,
    #140e1b;
  border-block: 3px solid #ff299e;
  color: #d5ff22;
  font-family: Impact, 'Arial Black', system-ui, sans-serif;
  font-size: clamp(2.5rem, min(11cqw, 15cqh), 8rem);
  letter-spacing: -0.015em;
  text-shadow: 0.045em 0.055em #9a237f;
  transform: rotate(-2deg);
}
.scs-toxic {
  align-self: flex-start;
  padding: 0.25rem 0.65rem;
  background: #fff4d9;
  color: #140e1b;
  font-size: clamp(0.65rem, 1.5cqw, 0.95rem);
  font-weight: 1000;
  font-style: italic;
  transform: rotate(2deg);
}
.scs-tagline {
  align-self: flex-start;
  width: fit-content;
  max-width: min(90%, 42rem);
  padding: 0.35rem 0.7rem;
  background: #fff4d9;
  color: #140e1b;
  font-style: italic;
  text-shadow: none;
  transform: rotate(-1deg);
}
.scs-corner {
  z-index: 2;
}
.scs-settings {
  border: 2px solid #d5ff22;
  border-radius: 0.15rem;
  background: #140e1b;
}
.scs-modes,
.scs-modes.no-journey {
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: clamp(0.4rem, 1.4cqw, 1rem);
  align-items: end;
}
.scs-modes.no-journey {
  grid-template-columns: 1.25fr 1fr 1fr;
}
.scs-tile {
  --tile-ink: #ff299e;
  align-items: flex-start;
  justify-content: flex-end;
  aspect-ratio: 16 / 10;
  max-height: 32cqh;
  padding: clamp(0.4rem, 1.4cqw, 1rem);
  border: 3px solid var(--tile-ink);
  border-radius: 0;
  background: #140e1b;
  box-shadow:
    4px 5px 0 #140e1b,
    -3px -2px 0 #ff299e;
  transform: skewX(-4deg);
}
.scs-tile.primary {
  --tile-ink: #d5ff22;
  border-color: var(--tile-ink);
  box-shadow:
    4px 5px 0 #140e1b,
    -3px -2px 0 #ff299e;
}
.scs-tile:last-child {
  --tile-ink: #b978ff;
}
.scs-tile.primary::before {
  background:
    radial-gradient(circle at 1px 1px, #170f1e33 0.8px, transparent 1px) 0 0 /
      5px 5px,
    linear-gradient(100deg, #d5ff22 0 47%, transparent 47.5%),
    linear-gradient(180deg, transparent 60%, #140e1b 100%);
}
.scs-tile.primary :is(strong, .scs-tile-caption, .scs-tile-icon) {
  color: #170f1e;
  text-shadow: none;
  filter: none;
}
.scs-tile.primary strong {
  font-size: clamp(1.5rem, 5cqw, 3.8rem);
}
.scs-tile::before {
  background: linear-gradient(180deg, transparent 18%, #140e1b 88%);
}
.scs-tile strong {
  color: var(--tile-ink);
  font-size: clamp(0.8rem, 3cqw, 1.8rem);
  font-style: italic;
  line-height: 1;
  text-align: left;
  transform: skewX(4deg);
}
.scs-tile-caption {
  color: #fff4d9;
  font-size: clamp(0.55rem, 1.3cqw, 0.9rem);
  font-weight: 850;
  letter-spacing: 0.06em;
  transform: skewX(4deg);
}
.scs-tile-icon {
  color: var(--tile-ink);
}
.scs-tile:hover:not(:disabled) {
  transform: skewX(-4deg) translateY(-3px);
  border-color: #fff4d9;
}
@container slime-splash (max-aspect-ratio: 5 / 4) {
  .scs-head {
    align-items: center;
    padding-top: 0;
  }
  .scs-title {
    font-size: clamp(2rem, min(11.5cqw, 11cqh), 7rem);
  }
  .scs-toxic,
  .scs-tagline {
    align-self: center;
  }
  .scs-tile {
    aspect-ratio: 4 / 5;
    max-height: 28cqh;
  }
}
@container slime-splash (max-width: 34rem) {
  .scs-modes {
    gap: 0.45rem;
  }
  .scs-tile {
    padding: 0.35rem;
    border-width: 2px;
    transform: none;
  }
  .scs-tile:hover:not(:disabled) {
    transform: translateY(-2px);
  }
  .scs-tile strong,
  .scs-tile-caption {
    transform: none;
  }
  .scs-tile strong {
    font-size: clamp(0.62rem, 2.8cqw, 1rem);
  }
  .scs-tile.primary::before {
    background: linear-gradient(180deg, transparent 30%, #d5ff22 65%);
  }
  .scs-tile.primary strong {
    font-size: clamp(1rem, 4cqw, 1.7rem);
  }
  .scs-tile-caption {
    font-size: 0.53rem;
    letter-spacing: 0;
  }
}
@container slime-splash (max-height: 28rem) {
  .scs-toxic {
    display: none;
  }
}
.scs-alpha-trigger {
  align-self: center;
  min-height: 2rem;
  padding: 0.35rem 1.1rem;
  background: #d5ff22;
  color: #140e1b;
  font-weight: 950;
  font-style: italic;
  letter-spacing: 0.08em;
  clip-path: polygon(
    4% 0,
    24% 8%,
    42% 0,
    64% 8%,
    97% 0,
    94% 31%,
    100% 52%,
    93% 76%,
    97% 100%,
    67% 92%,
    42% 100%,
    18% 93%,
    0 100%,
    5% 66%,
    0 43%
  );
  cursor: pointer;
}
.scs-alpha-trigger:hover,
.scs-alpha-trigger:focus-visible {
  background: #fff4d9;
  color: #140e1b;
}
.scs-alpha {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(34rem, calc(100% - 2rem));
  max-height: calc(100% - 2rem);
  padding: 0;
  overflow: auto;
  border: 2px solid #d5ff22;
  background: #140e1b;
  color: #fff4d9;
  font-size: 1rem;
  line-height: 1.5;
  text-align: left;
  box-shadow: 5px 5px 0 #ff299e;
}
.scs-alpha::backdrop {
  background: #08060ad9;
}
.scs-alpha-inner {
  padding: 1rem;
}
.scs-alpha-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}
.scs-alpha strong {
  color: #d5ff22;
  font-weight: 1000;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.scs-alpha p {
  margin: 0.6rem 0;
}
.scs-alpha a {
  color: #d5ff22;
  font-weight: 800;
  text-decoration: underline;
  text-underline-offset: 0.15em;
}
.scs-control-art {
  border-radius: 0;
}
.scs-control-art :deep(.slime-art-fallback) {
  font-size: 0.55rem;
  overflow-wrap: anywhere;
}
.scs-settings:has(.scs-control-art) {
  width: clamp(2.8rem, 6cqw, 4.2rem);
  height: clamp(2.8rem, 6cqw, 4.2rem);
  overflow: hidden;
}
@container slime-splash (max-height: 28rem) {
  .scs-tagline {
    display: none;
  }
}

/* The title screen owns its mode links. The teleport target stays mounted. */
:global(.kr-shell:has([data-testid='slime-city-splash']) [data-kr-page-row]) {
  display: none;
}
:global(.kr-shell:has([data-slime-focus]) .kr-system-bar) {
  display: none;
}
.scs-focus-toggle {
  position: absolute;
  top: 0.65rem;
  left: 0.65rem;
  z-index: 5;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  border: 2px solid #d5ff22;
  background: #140e1b;
  color: #d5ff22;
  cursor: pointer;
}
.scs-focus-toggle:focus-visible {
  outline: 2px solid #fff4d9;
  outline-offset: 2px;
}
.scs-content {
  grid-template-rows: auto minmax(0, 1fr);
  padding-top: 3.5rem;
  overflow-y: auto;
}
.scs-head {
  padding-top: 0;
}
.scs-corner {
  position: static;
  order: 0;
  align-self: inherit;
  align-items: center;
  flex-wrap: wrap;
}
.scs-board-link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.25rem;
  padding: 0.25rem 0.65rem;
  border: 2px solid #ff299e;
  background: #140e1b;
  color: #fff4d9;
  font-size: 0.75rem;
  font-weight: 950;
}
.scs-board-meat {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
}
.scs-board-badge {
  border-radius: 999px;
  padding: 0.1rem 0.4rem;
  background: #d5ff22;
  color: #140e1b;
}
.scs-modes {
  align-self: start;
}
@container slime-splash (max-height: 28rem) {
  .scs-content {
    grid-template-rows: auto auto;
  }
}
</style>
