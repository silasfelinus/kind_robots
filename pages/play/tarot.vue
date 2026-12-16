<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { cosmicMoonArtKey } from '~/utils/tarot/cosmicArt'
import {
  TAROT_COLLECTION,
  TAROT_QUEST_GAME,
  useTarotReaderStore,
  type AutoReadingId,
} from '~/stores/tarotReaderStore'
import { useQuestStore } from '~/stores/questStore'
import { useCollectibleStore } from '~/stores/collectibleStore'
import { useUserStore } from '~/stores/userStore'
import { ORACLE_CARD_BY_ID } from '~/utils/oracle/content'
import { kindTarotOriginalTitle } from '~/utils/tarot/traditionalMeanings'
import {
  aspectReading,
  balanceReading,
  birthCards,
  chartRulerReading,
  dailyHoroscope,
  moonPhaseReading,
  placementReading,
} from '~/utils/astrology/interpret'
import {
  CHART_POINTS,
  ELEMENT_NOTES,
  formatDegree,
  moonPhaseFor,
  signById,
} from '~/utils/astrology/zodiac'
import {
  TAROT_SCENE_HEIGHT,
  TAROT_SCENE_WIDTH,
  TAROT_COLLECTIBLE_ICONS,
  TAROT_HERO,
  TAROT_STAR_MARK,
  TAROT_VIEW_ART,
} from '~/utils/tarot/interfaceArt'

useHead({ title: 'Kind Tarot · Readings, horoscope and birth chart' })

type ReaderView =
  | 'welcome'
  | 'readings'
  | 'horoscope'
  | 'chart'
  | 'deck'
  | 'collection'
  | 'achievements'
  | 'settings'
  | 'quests'

const store = useTarotReaderStore()
const userStore = useUserStore()
const collectibles = useCollectibleStore()
const quests = useQuestStore()
const questCount = computed(() => quests.claimable(TAROT_QUEST_GAME))
const dailyState = computed(() => collectibles.set(TAROT_COLLECTION))
const dailyPlayer = computed(() =>
  userStore.isLoggedIn ? dailyState.value.player : null,
)
const dailyReward = computed(() => dailyPlayer.value?.nextClaim ?? null)
const dailyRefreshBusy = ref(false)
let dailyRefreshVersion = 0
const rewardDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Los_Angeles',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
let lastRewardDay = ''
const view = ref<ReaderView>('welcome')
const navigationView = computed(() =>
  view.value === 'chart' ? 'horoscope' : view.value,
)
const readingPane = ref<'cards' | 'interpretation'>('cards')
const chartPane = ref<'placements' | 'aspects' | 'balance'>('placements')
const formOpen = ref(false)
const deckFocus = ref<string | null>(null)
const birthForm = ref<{
  edit: (id: string) => void
  startNew: () => void
} | null>(null)
let clock: ReturnType<typeof setInterval> | null = null

const VIEWS: Array<{ id: ReaderView; label: string }> = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'readings', label: 'Readings' },
  { id: 'horoscope', label: 'Observatory' },
  { id: 'deck', label: 'Deck' },
  { id: 'collection', label: 'Collection' },
]

const reading = computed(() => store.activeReading)
const interpretationPanel = ref<HTMLElement | null>(null)
watch(
  () => [reading.value?.reading.seed, store.reader.id],
  () => interpretationPanel.value?.scrollTo({ top: 0 }),
  { flush: 'post' },
)
const sceneKey = computed(() =>
  ['welcome', 'settings', 'achievements', 'quests'].includes(view.value)
    ? 'scenes-hero'
    : `scenes-${view.value}`,
)
const viewArt = computed(() =>
  view.value === 'welcome' || view.value === 'quests'
    ? TAROT_HERO
    : TAROT_VIEW_ART[view.value],
)
const sceneSrc = computed(() =>
  store.worldSrc(sceneKey.value, viewArt.value.src),
)

const moonToday = computed(() => {
  const moon = store.transits?.sky.find((point) => point.id === 'moon')
  const sun = store.transits?.sky.find((point) => point.id === 'sun')
  if (!moon || !sun) return null
  return {
    sign: signById(moon.sign),
    phase: moonPhaseFor(moon.longitude - sun.longitude),
  }
})

const moonArtKey = computed(() => {
  const name = moonToday.value?.phase.name
  if (!name) return ''
  return cosmicMoonArtKey(name)
})

const horoscope = computed(() => {
  if (!store.natalChart || !store.transits) return null
  return dailyHoroscope(
    store.natalChart,
    store.transits.sky,
    store.transits.hits,
  )
})

const personalCards = computed(() => {
  if (!store.natalChart) return []
  const cards = birthCards(store.natalChart)
  if (store.moonCardKey && moonToday.value) {
    cards.push({
      role: "Today's Moon",
      cardKey: store.moonCardKey,
      reason: `The Moon moves through ${moonToday.value.sign.name} today.`,
    })
  }
  return cards.map((entry) => {
    const card = store.cardByKey[entry.cardKey]
    return {
      ...entry,
      title: card?.title ?? entry.cardKey,
      imageUrl: card?.imageUrl ?? null,
      oracle: card ? ORACLE_CARD_BY_ID[card.oracleId] : undefined,
    }
  })
})

const placements = computed(() =>
  (store.natalChart?.points ?? []).map((point) => ({
    ...placementReading(point),
    point,
    degree: formatDegree(point.longitude),
  })),
)

const aspects = computed(() =>
  (store.natalChart?.aspects ?? []).slice(0, 18).map((aspect) => ({
    key: `${aspect.a}-${aspect.b}`,
    text: aspectReading(aspect),
  })),
)

const balance = computed(() =>
  store.natalChart ? balanceReading(store.natalChart) : [],
)

const chartRuler = computed(() =>
  store.natalChart ? chartRulerReading(store.natalChart) : null,
)

const moonPhaseBirth = computed(() =>
  store.natalChart ? moonPhaseReading(store.natalChart) : '',
)

const bigThree = computed(() => {
  const chart = store.natalChart
  if (!chart) return []
  return (['sun', 'moon', 'ascendant'] as const)
    .map((id) => chart.points.find((point) => point.id === id))
    .filter((point): point is NonNullable<typeof point> => Boolean(point))
    .map((point) => ({
      id: point.id,
      label: CHART_POINTS[point.id].name,
      glyph: CHART_POINTS[point.id].glyph,
      sign: signById(point.sign),
    }))
})

const focusedCard = computed(() => {
  const card = deckFocus.value ? store.cardByKey[deckFocus.value] : null
  if (!card) return null
  return { card, oracle: ORACLE_CARD_BY_ID[card.oracleId] }
})

function moonDay(at: string) {
  return new Date(at).toLocaleString(undefined, {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

const surfaceClass = computed(() => ({
  'text-sm': store.settings.textSize === 'sm',
  'text-base': store.settings.textSize === 'md',
  'text-lg': store.settings.textSize === 'lg',
  'tarot-calm': store.settings.reducedMotion,
}))

watch(view, (next) => {
  if (next === 'chart' && store.natalChart) store.noteChartViewed()
  if (next === 'welcome') void refreshDailyReward()
})

watch(deckFocus, (key) => {
  if (key) store.noteCardStudied(key)
})

async function refreshDailyReward() {
  const version = ++dailyRefreshVersion
  lastRewardDay = rewardDay.format(new Date())
  dailyRefreshBusy.value = true
  try {
    await collectibles.loadPlayer(TAROT_COLLECTION)
  } finally {
    if (version === dailyRefreshVersion) dailyRefreshBusy.value = false
  }
}

async function claimWelcomeReward() {
  if (!dailyReward.value || dailyPlayer.value?.claimedToday) return
  const result = await collectibles.claimDaily(TAROT_COLLECTION)
  if (!result) {
    await refreshDailyReward()
    return
  }
  store.noteClaimed(result.streak)
  if (result.newBacks.length) store.noteBacksUnlocked()
}

function refreshTarotClock() {
  store.refreshClock()
  if (rewardDay.format(new Date()) !== lastRewardDay) {
    quests.load(TAROT_QUEST_GAME)
    void refreshDailyReward()
  }
}

watch(
  () => userStore.authenticatedUserId,
  () => void refreshDailyReward(),
)

function linkCollectibleArt() {
  void collectibles.syncArt(TAROT_COLLECTION)
}

function chooseReading(id: AutoReadingId) {
  readingPane.value = 'cards'
  store.selectReading(id)
  store.noteReadingViewed(id)
}

function redrawReading(id: AutoReadingId) {
  store.redraw(id)
  readingPane.value = 'cards'
}

function editProfile(id: string) {
  formOpen.value = true
  birthForm.value?.edit(id)
}

function newProfile() {
  formOpen.value = true
  birthForm.value?.startNew()
}

onMounted(() => {
  store.init()
  void store.loadDecks()
  void store.loadCosmicArt()
  void collectibles.loadCatalog(TAROT_COLLECTION)
  void refreshDailyReward()
  window.addEventListener('focus', refreshTarotClock)
  if (!store.profiles.length) formOpen.value = true
  clock = setInterval(refreshTarotClock, 60 * 1000)
})

onBeforeUnmount(() => {
  if (clock) clearInterval(clock)
  window.removeEventListener('focus', refreshTarotClock)
})
</script>

<template>
  <section
    class="kr-surface tarot-reader relative isolate flex h-full min-h-0 flex-col overflow-hidden"
    :class="surfaceClass"
    :data-reader-world="store.reader.id"
    :data-theme="store.world.theme"
    :data-contrast="store.settings.highContrast ? 'high' : undefined"
    data-layout="console-fixed"
    data-testid="tarot-reader"
    aria-label="Kind Tarot reader"
  >
    <header-page-bar
      :key="store.world.theme"
      :console-theme="store.world.theme"
      inline-landscape
    >
      <div class="tarot-header-nav flex w-full min-w-0 items-center gap-1 px-1">
        <div class="tarot-wide-nav min-w-0 flex-1 items-center gap-1">
          <div
            class="flex shrink-0 items-center gap-1"
            role="tablist"
            aria-label="Reader view"
            data-testid="tarot-view-tabs"
          >
            <button
              v-for="entry in VIEWS"
              :key="entry.id"
              class="tarot-nav-tab btn btn-xs shrink-0 whitespace-nowrap"
              :class="navigationView === entry.id ? 'btn-primary' : 'btn-ghost'"
              type="button"
              role="tab"
              :aria-selected="navigationView === entry.id"
              @click="view = entry.id"
            >
              {{ entry.label }}
            </button>
          </div>
        </div>
        <select
          class="tarot-compact-nav select select-bordered select-xs min-w-0 flex-1"
          aria-label="Navigate Kind Tarot"
          data-testid="tarot-view-select"
          :value="navigationView"
          @change="
            view = ($event.target as HTMLSelectElement).value as ReaderView
          "
        >
          <option v-for="entry in VIEWS" :key="entry.id" :value="entry.id">
            {{ entry.label }}
          </option>
          <option value="quests">
            Quests{{ questCount ? ` (${questCount})` : '' }}
          </option>
          <option value="achievements">Achievements</option>
          <option value="settings">Settings</option>
        </select>
        <div class="flex shrink-0 items-center gap-1">
          <button
            class="tarot-wide-action btn btn-ghost btn-xs"
            :class="{ 'btn-active': view === 'quests' }"
            type="button"
            aria-label="Quests"
            @click="view = 'quests'"
          >
            <img
              :src="TAROT_STAR_MARK.src"
              alt=""
              class="size-4 rounded-full"
            />
            <span v-if="questCount">{{ questCount }}</span>
          </button>
          <button
            class="tarot-wide-action btn btn-ghost btn-xs"
            :class="{ 'btn-active': view === 'achievements' }"
            type="button"
            aria-label="Achievements"
            title="Achievements"
            @click="view = 'achievements'"
          >
            <icon name="kind-icon:trophy" class="h-4 w-4" />
          </button>
          <button
            class="btn btn-ghost btn-xs"
            :class="{ 'btn-active': view === 'settings' }"
            type="button"
            aria-label="Settings"
            title="Settings"
            data-testid="tarot-settings-button"
            @click="view = 'settings'"
          >
            <icon name="kind-icon:settings" class="h-4 w-4" />
          </button>
          <nuxt-link
            v-if="userStore.isAdmin"
            to="/admin/tarot"
            class="btn btn-secondary btn-xs"
            aria-label="Tarot Studio"
            data-testid="tarot-studio-link"
          >
            <span class="tarot-studio-compact" aria-hidden="true">↗</span>
            <span class="tarot-studio-wide">Tarot Studio ↗</span>
          </nuxt-link>
        </div>
      </div>
    </header-page-bar>

    <div
      v-if="
        store.ready &&
        store.settings.sceneArt &&
        sceneSrc &&
        view !== 'welcome' &&
        view !== 'quests'
      "
      class="tarot-scene pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      data-testid="tarot-view-art"
    >
      <img
        :key="sceneSrc"
        :src="sceneSrc"
        :alt="store.world.title"
        class="h-full w-full object-cover object-center"
        :width="TAROT_SCENE_WIDTH"
        :height="TAROT_SCENE_HEIGHT"
        decoding="async"
        @error="store.forgetWorldArt(sceneKey, $event)"
      />
    </div>

    <div
      v-if="!store.ready"
      class="relative grid min-h-0 flex-1 place-items-center overflow-hidden"
      data-testid="tarot-hero"
    >
      <img
        :src="TAROT_HERO.src"
        :alt="TAROT_HERO.alt"
        class="absolute inset-0 h-full w-full object-cover object-center"
        :width="TAROT_SCENE_WIDTH"
        :height="TAROT_SCENE_HEIGHT"
        fetchpriority="high"
      />
      <p
        class="relative rounded-full bg-base-100/85 px-4 py-1 text-sm font-bold shadow"
        aria-live="polite"
      >
        Shuffling the deck…
      </p>
    </div>

    <section
      v-else-if="view === 'welcome'"
      class="kr-panes grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-2 p-2 sm:p-3"
      aria-label="Welcome to Kind Tarot"
    >
      <div
        class="flex min-w-0 flex-wrap items-center gap-2 rounded-xl border border-primary/30 bg-base-100 px-2 py-1"
        aria-label="Daily rewards and quests"
        data-testid="tarot-welcome-daily"
      >
        <div class="flex min-w-0 flex-1 items-center gap-2">
          <img
            v-if="TAROT_COLLECTIBLE_ICONS.streak"
            :src="TAROT_COLLECTIBLE_ICONS.streak.src"
            alt=""
            class="size-8 shrink-0 rounded-lg object-contain"
          />
          <div class="min-w-0 text-xs" aria-live="polite">
            <p class="font-bold text-primary">Daily ritual</p>
            <p v-if="dailyPlayer?.claimedToday">
              Reward claimed · {{ dailyPlayer.streak }}-day streak
            </p>
            <p v-else-if="dailyReward">
              +{{ dailyReward.reward }} Moonbeams
              <template v-if="dailyReward.tickets">
                · {{ dailyReward.tickets }} free pack{{
                  dailyReward.tickets > 1 ? 's' : ''
                }}
              </template>
            </p>
            <p v-else-if="!userStore.isLoggedIn">
              Sign in to collect daily rewards
            </p>
            <p v-else-if="dailyRefreshBusy">Checking today's reward…</p>
            <p v-else>Daily reward unavailable</p>
          </div>
        </div>
        <button
          v-if="dailyReward && !dailyPlayer?.claimedToday"
          class="btn btn-primary btn-sm shrink-0"
          type="button"
          data-testid="tarot-welcome-claim"
          :disabled="dailyState.busy || dailyRefreshBusy"
          @click="claimWelcomeReward"
        >
          {{ dailyState.busy ? 'Claiming…' : 'Claim reward' }}
        </button>
        <button
          v-else-if="userStore.isLoggedIn && !dailyPlayer && !dailyRefreshBusy"
          class="btn btn-outline btn-sm shrink-0"
          type="button"
          @click="refreshDailyReward"
        >
          Retry
        </button>
        <button
          class="btn btn-sm shrink-0"
          :class="questCount ? 'btn-primary' : 'btn-outline'"
          type="button"
          data-testid="tarot-welcome-quests"
          @click="view = 'quests'"
        >
          <img :src="TAROT_STAR_MARK.src" alt="" class="size-4 rounded-full" />
          {{
            questCount
              ? `${questCount} quest${questCount === 1 ? '' : 's'} ready`
              : 'Daily quests'
          }}
        </button>
        <p
          v-if="userStore.isLoggedIn && dailyState.error && !dailyRefreshBusy"
          class="w-full text-xs text-error"
          role="status"
        >
          {{ dailyState.error }}
        </p>
      </div>
      <tarot-sanctuary @visit="view = $event" />
    </section>

    <section
      v-else-if="view === 'readings'"
      class="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)] gap-2 p-2 sm:p-3"
      aria-label="Automatic readings"
    >
      <div class="tarot-controls flex min-w-0 flex-col gap-1">
        <div
          class="grid grid-cols-3 gap-2"
          aria-label="Choose a reading"
          data-testid="tarot-spread-choices"
        >
          <button
            v-for="entry in store.readings"
            :key="entry.id"
            class="tarot-spread-choice relative isolate flex min-w-0 flex-col justify-end overflow-hidden rounded-xl p-2 text-left"
            :class="{ 'is-selected': store.activeReadingId === entry.id }"
            :title="entry.subtitle"
            :aria-label="`${entry.title}: ${entry.subtitle}`"
            type="button"
            :aria-pressed="store.activeReadingId === entry.id"
            @click="chooseReading(entry.id)"
          >
            <img
              v-if="
                store.worldSrc(
                  `spreads-${entry.id}`,
                  TAROT_VIEW_ART.readings.src,
                )
              "
              :key="
                store.worldSrc(
                  `spreads-${entry.id}`,
                  TAROT_VIEW_ART.readings.src,
                )
              "
              :src="
                store.worldSrc(
                  `spreads-${entry.id}`,
                  TAROT_VIEW_ART.readings.src,
                )
              "
              alt=""
              class="absolute inset-0 -z-20 h-full w-full object-cover"
              @error="store.forgetWorldArt(`spreads-${entry.id}`, $event)"
            />
            <span
              class="min-w-0 font-serif text-sm font-semibold leading-tight"
            >
              {{ entry.title }}
            </span>
            <span class="text-xs leading-tight opacity-90">
              {{ entry.reading.cards.length }}
              {{ entry.reading.cards.length === 1 ? 'card' : 'cards' }}
            </span>
          </button>
        </div>
        <div
          class="tarot-navigation flex min-w-0 items-center gap-1 overflow-x-auto"
        >
          <button
            v-if="reading"
            class="btn btn-outline btn-xs shrink-0"
            type="button"
            @click="redrawReading(reading.id)"
          >
            Draw again
          </button>
          <button
            class="btn btn-ghost btn-xs shrink-0"
            type="button"
            aria-label="Choose your tarot reader"
            @click="view = 'welcome'"
          >
            <img
              :src="
                store.cosmicSrc(
                  `readers-${store.reader.id}`,
                  store.reader.portrait.src,
                )
              "
              alt=""
              class="size-5 rounded-full object-cover"
              @error="store.forgetCosmicArt(`readers-${store.reader.id}`)"
            />
            {{ store.reader.name }}
          </button>
          <button
            class="btn btn-ghost btn-xs shrink-0"
            type="button"
            @click="store.redrawAll()"
          >
            Shuffle all
          </button>
          <button
            class="btn btn-ghost btn-xs shrink-0"
            type="button"
            @click="store.resetToDaily()"
          >
            Today's draw
          </button>
        </div>
        <div
          class="flex gap-1 lg:hidden"
          role="group"
          aria-label="Reading presentation"
        >
          <button
            class="btn btn-xs flex-1"
            :class="readingPane === 'cards' ? 'btn-primary' : 'btn-ghost'"
            type="button"
            :aria-pressed="readingPane === 'cards'"
            @click="readingPane = 'cards'"
          >
            Your cards
          </button>
          <button
            class="btn btn-xs flex-1"
            :class="
              readingPane === 'interpretation' ? 'btn-primary' : 'btn-ghost'
            "
            type="button"
            :aria-pressed="readingPane === 'interpretation'"
            @click="readingPane = 'interpretation'"
          >
            Your reading
          </button>
        </div>
      </div>

      <div
        v-if="reading"
        class="kr-panes tarot-reading-layout grid-cols-1 grid-rows-[minmax(0,1fr)] gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(300px,34%)]"
      >
        <div
          class="tarot-table relative isolate kr-pane-scroll min-h-0 flex-col rounded-2xl border border-primary/25 p-2 sm:p-4 lg:flex"
          :class="readingPane === 'cards' ? 'flex' : 'hidden'"
          tabindex="0"
        >
          <img
            v-if="
              store.settings.sceneArt && store.worldSrc('ornaments-reading-mat')
            "
            :src="store.worldSrc('ornaments-reading-mat')"
            alt=""
            class="pointer-events-none absolute inset-0 -z-10 h-full w-full rounded-2xl object-cover opacity-60"
            @error="store.forgetWorldArt('ornaments-reading-mat', $event)"
          />
          <p
            class="shrink-0 text-center text-xs font-semibold uppercase tracking-widest text-primary"
          >
            {{ reading.title }} · {{ reading.subtitle }}
          </p>
          <tarot-spread-stage
            class="min-h-0 flex-1"
            :reading="reading.reading"
          />
        </div>
        <article
          ref="interpretationPanel"
          class="tarot-interpretation kr-pane-scroll rounded-2xl border border-primary/35 p-4 leading-relaxed lg:block"
          :class="readingPane === 'interpretation' ? 'block' : 'hidden'"
          aria-live="polite"
          tabindex="0"
        >
          <div
            class="relative isolate mb-4 flex items-center gap-3 overflow-hidden border-b border-primary/25 pb-3"
          >
            <img
              v-if="
                store.reader.id !== 'kind' &&
                store.settings.sceneArt &&
                !store.settings.highContrast &&
                store.worldSrc('ornaments-frame')
              "
              :src="store.worldSrc('ornaments-frame')"
              alt=""
              class="pointer-events-none absolute inset-0 -z-10 h-full w-full object-fill opacity-25"
              @error="store.forgetWorldArt('ornaments-frame', $event)"
            />
            <img
              :src="
                store.cosmicSrc(
                  `readers-${store.reader.id}`,
                  store.reader.portrait.src,
                )
              "
              :alt="
                store.cosmicSrc(`readers-${store.reader.id}`)
                  ? store.reader.name
                  : store.reader.portrait.alt
              "
              class="h-16 w-16 shrink-0 rounded-full border border-primary/40 object-cover object-top shadow-lg"
              width="64"
              height="64"
              loading="lazy"
              data-testid="tarot-reader-portrait"
              @error="store.forgetCosmicArt(`readers-${store.reader.id}`)"
            />
            <div>
              <h2 class="font-serif text-xl text-primary">Your guidance</h2>
              <p class="tarot-label text-xs font-semibold">
                {{ store.reader.name }}, {{ store.reader.title }}
              </p>
            </div>
          </div>
          <p class="mb-3 italic opacity-80">{{ reading.reading.opening }}</p>
          <div
            v-for="(drawn, index) in reading.reading.cards"
            :key="drawn.position.id"
            class="mb-3"
          >
            <h2 class="tarot-label text-xs font-black uppercase tracking-wider">
              {{ drawn.position.label }}
            </h2>
            <p
              v-if="store.activeDeckSlug === 'kind-robots'"
              class="mb-1 text-xs font-semibold opacity-80"
            >
              {{ drawn.card.title }}
              ({{
                kindTarotOriginalTitle(store.activeDeckSlug, drawn.card.id)
              }}) · {{ drawn.orientation }}
            </p>
            <p>{{ reading.reading.passages[index] }}</p>
            <p
              v-if="reading.reading.transitions[index]"
              class="mt-3 border-l-2 border-secondary/60 pl-2 text-sm italic"
              data-testid="tarot-card-transition"
            >
              {{ reading.reading.transitions[index] }}
            </p>
          </div>
          <p class="mt-3 font-bold">{{ reading.reading.closing }}</p>
          <p
            v-if="moonToday"
            class="mt-4 rounded-xl bg-base-300/70 p-2 text-xs opacity-80"
          >
            {{ moonToday.sign.glyph }} The Moon is in
            {{ moonToday.sign.name }} ({{ moonToday.phase.name }}):
            {{ moonToday.phase.note }}.
            <button
              v-if="!store.activeProfile"
              class="link link-primary"
              type="button"
              @click="view = 'horoscope'"
            >
              Add your birth details
            </button>
            <template v-else>
              Readings are tuned to {{ store.activeProfile.name }}.
            </template>
          </p>
        </article>
      </div>
    </section>

    <section
      v-else-if="view === 'horoscope'"
      class="kr-panes grid-cols-1 grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)] gap-2 p-2 sm:p-3 lg:grid-cols-[minmax(280px,32%)_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)]"
      aria-label="Observatory"
    >
      <div
        class="join col-span-full shrink-0"
        role="group"
        aria-label="Observatory views"
        data-testid="tarot-observatory-tabs"
      >
        <button
          class="btn join-item btn-sm btn-primary"
          :aria-pressed="true"
          type="button"
          @click="view = 'horoscope'"
        >
          Today's sky
        </button>
        <button
          class="btn join-item btn-sm btn-outline"
          :aria-pressed="false"
          type="button"
          @click="view = 'chart'"
        >
          Birth chart
        </button>
      </div>
      <section
        class="kr-pane-scroll rounded-2xl border border-base-content/10 bg-base-200/70 p-3"
        aria-label="People and horoscope options"
        tabindex="0"
      >
        <div class="mb-2 flex flex-wrap gap-1">
          <button
            v-for="profile in store.profiles"
            :key="profile.id"
            class="btn btn-xs"
            :class="
              profile.id === store.activeProfileId
                ? 'btn-primary'
                : 'btn-ghost border border-base-content/15'
            "
            type="button"
            @click="store.selectProfile(profile.id)"
          >
            {{ profile.name }}
          </button>
          <button
            class="btn btn-outline btn-xs"
            type="button"
            @click="newProfile"
          >
            + Person
          </button>
        </div>
        <div
          v-if="store.activeProfile && !formOpen"
          class="mb-2 flex gap-1 text-xs"
        >
          <button
            class="btn btn-ghost btn-xs"
            type="button"
            @click="editProfile(store.activeProfile.id)"
          >
            Edit details
          </button>
          <button
            class="btn btn-ghost btn-xs text-error"
            type="button"
            @click="store.removeProfile(store.activeProfile.id)"
          >
            Remove
          </button>
        </div>
        <tarot-birth-form
          v-show="formOpen || !store.profiles.length"
          ref="birthForm"
          @saved="formOpen = false"
        />
        <ul
          v-if="store.moonWeek.length && !formOpen"
          class="mt-3 space-y-1 text-xs"
        >
          <li class="font-black uppercase tracking-wider opacity-70">
            Moon this week
          </li>
          <li
            v-for="change in store.moonWeek"
            :key="change.at"
            class="flex justify-between gap-2"
          >
            <span>{{ moonDay(change.at) }}</span>
            <span>
              {{ signById(change.sign).glyph }} {{ signById(change.sign).name }}
            </span>
          </li>
        </ul>
      </section>

      <div
        class="kr-pane-scroll rounded-2xl border border-base-content/10 p-3 sm:p-4"
        tabindex="0"
      >
        <div
          v-if="!store.natalChart"
          class="grid h-full place-content-center text-center text-sm opacity-70"
        >
          <img
            v-if="
              store.worldSrc('scenes-horoscope', TAROT_VIEW_ART.horoscope.src)
            "
            :src="
              store.worldSrc('scenes-horoscope', TAROT_VIEW_ART.horoscope.src)
            "
            alt=""
            class="mx-auto mb-3 w-full max-w-xs rounded-2xl"
            @error="store.forgetWorldArt('scenes-horoscope', $event)"
          />
          <h2 class="text-xl font-serif text-primary">
            A little closer to the stars
          </h2>
          <p>Share a birth date, time and place to explore your sky.</p>
        </div>
        <template v-else>
          <section
            class="tarot-star-map relative isolate mb-3 overflow-hidden rounded-2xl border border-primary/35 bg-base-300/70 p-3 text-center"
            aria-label="Your star map preview"
          >
            <img
              v-if="
                store.settings.sceneArt &&
                store.worldSrc('scenes-chart', TAROT_VIEW_ART.chart.src)
              "
              :src="store.worldSrc('scenes-chart', TAROT_VIEW_ART.chart.src)"
              alt=""
              class="tarot-star-scene absolute inset-0 -z-20 h-full w-full object-cover"
              @error="store.forgetWorldArt('scenes-chart', $event)"
            />
            <div class="relative mx-auto aspect-square w-full max-w-52">
              <tarot-chart-wheel :chart="store.natalChart" />
            </div>
            <h2 class="font-serif text-xl text-primary">Your star map</h2>
            <button
              class="btn btn-primary btn-sm mt-2"
              type="button"
              @click="view = 'chart'"
            >
              Explore your birth chart
            </button>
          </section>
          <h2 class="mb-2 font-serif text-xl text-primary">Your Big Three</h2>
          <div class="mb-3 grid grid-cols-3 gap-2">
            <article
              v-for="item in bigThree"
              :key="item.id"
              class="min-w-0 overflow-hidden rounded-xl border border-primary/30 bg-base-100/85 p-2 text-center"
            >
              <img
                v-if="store.cosmicSrc(`zodiac-${item.sign.id}`)"
                :src="store.cosmicSrc(`zodiac-${item.sign.id}`)"
                alt=""
                class="mx-auto aspect-square w-full max-w-24 rounded-full object-cover"
                @error="store.forgetCosmicArt(`zodiac-${item.sign.id}`)"
              />
              <p
                class="flex items-center justify-center gap-1 text-xs text-primary"
              >
                <img
                  v-if="
                    store.cosmicSrc(
                      `big-three-${item.id === 'ascendant' ? 'rising' : item.id}`,
                    )
                  "
                  :src="
                    store.cosmicSrc(
                      `big-three-${item.id === 'ascendant' ? 'rising' : item.id}`,
                    )
                  "
                  alt=""
                  class="size-5 rounded-full"
                  @error="
                    store.forgetCosmicArt(
                      `big-three-${item.id === 'ascendant' ? 'rising' : item.id}`,
                    )
                  "
                />
                {{ item.glyph }} {{ item.label }}
              </p>
              <p class="font-serif text-sm font-semibold">
                {{ item.sign.name }}
              </p>
            </article>
          </div>
          <div class="mb-3 flex flex-wrap gap-2">
            <span
              v-if="!store.natalChart.hasTime"
              class="badge badge-warning badge-lg"
            >
              Birth time unknown
            </span>
            <span
              v-if="store.natalChart.moonSignUncertain"
              class="badge badge-warning badge-lg"
            >
              Moon changed sign that day
            </span>
          </div>
          <div
            v-if="moonToday"
            class="mb-3 flex items-center gap-3 rounded-xl border border-primary/25 bg-base-100/85 p-3"
          >
            <img
              v-if="store.cosmicSrc(moonArtKey)"
              :src="store.cosmicSrc(moonArtKey)"
              alt=""
              class="size-16 rounded-full object-cover"
              @error="store.forgetCosmicArt(moonArtKey)"
            />
            <div>
              <p class="text-xs uppercase tracking-wider text-primary">
                Current moon
              </p>
              <p class="font-serif text-lg">{{ moonToday.phase.name }}</p>
              <p class="text-xs">
                {{ moonToday.sign.name }} · {{ moonToday.phase.note }}
              </p>
            </div>
          </div>
          <h2 v-if="horoscope" class="mb-2 font-serif text-xl text-primary">
            {{ horoscope.headline }}
          </h2>
          <ul v-if="horoscope" class="mb-4 space-y-1 text-sm">
            <li v-for="line in horoscope.lines" :key="line">{{ line }}</li>
          </ul>
          <h3
            class="mb-2 text-xs font-black uppercase tracking-wider opacity-70"
          >
            Your cards
          </h3>
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            <figure
              v-for="entry in personalCards"
              :key="entry.role"
              class="min-w-0"
            >
              <tarot-card-face
                :title="entry.title"
                :card-key="entry.cardKey"
                :image-url="entry.imageUrl"
              />
              <figcaption class="mt-1 text-xs">
                <span class="block font-black text-primary">{{
                  entry.role
                }}</span>
                <span class="block font-bold">{{ entry.title }}</span>
                <span class="block opacity-70">{{ entry.reason }}</span>
              </figcaption>
            </figure>
          </div>
        </template>
      </div>
    </section>

    <section
      v-else-if="view === 'chart'"
      class="kr-panes grid-cols-1 grid-rows-[auto_minmax(0,1fr)_minmax(0,1fr)] gap-2 p-2 sm:p-3 lg:grid-cols-[minmax(0,1fr)_minmax(320px,40%)] lg:grid-rows-[auto_minmax(0,1fr)]"
      aria-label="Birth chart"
    >
      <div
        class="join col-span-full shrink-0"
        role="group"
        aria-label="Observatory views"
        data-testid="tarot-observatory-tabs"
      >
        <button
          class="btn join-item btn-sm btn-outline"
          :aria-pressed="false"
          type="button"
          @click="view = 'horoscope'"
        >
          Today's sky
        </button>
        <button
          class="btn join-item btn-sm btn-primary"
          :aria-pressed="true"
          type="button"
          @click="view = 'chart'"
        >
          Birth chart
        </button>
      </div>
      <div
        v-if="!store.natalChart"
        class="grid place-content-center text-center text-sm opacity-70 lg:col-span-2"
      >
        <p class="font-serif text-lg text-primary">Your sky is waiting.</p>
        <p>Add your birth details in Today's sky.</p>
        <button
          class="btn btn-primary btn-sm mt-2"
          type="button"
          @click="view = 'horoscope'"
        >
          Add birth details
        </button>
      </div>
      <template v-else>
        <div
          class="relative isolate grid min-h-0 place-items-center rounded-2xl border border-base-content/10 p-2"
        >
          <img
            v-if="
              store.settings.sceneArt &&
              store.worldSrc('ornaments-chart-backdrop')
            "
            :src="store.worldSrc('ornaments-chart-backdrop')"
            alt=""
            class="pointer-events-none absolute inset-0 -z-10 h-full w-full rounded-2xl object-contain opacity-60"
            @error="store.forgetWorldArt('ornaments-chart-backdrop', $event)"
          />
          <tarot-chart-wheel
            :chart="store.natalChart"
            class="max-h-[60vh] lg:max-h-full"
          />
        </div>
        <div
          class="kr-pane rounded-2xl border border-base-content/10 bg-base-200/70"
        >
          <div class="join p-2" role="tablist" aria-label="Chart analysis">
            <button
              v-for="pane in ['placements', 'aspects', 'balance'] as const"
              :key="pane"
              class="btn join-item btn-xs capitalize"
              :class="chartPane === pane ? 'btn-primary' : 'btn-ghost'"
              type="button"
              role="tab"
              :aria-selected="chartPane === pane"
              @click="chartPane = pane"
            >
              {{ pane }}
            </button>
          </div>
          <div class="kr-pane-scroll px-3 pb-3 text-sm" tabindex="0">
            <template v-if="chartPane === 'placements'">
              <p class="mb-2 text-xs opacity-70">
                {{
                  store.natalChart.houseSystem === 'whole-sign'
                    ? 'Whole-sign houses (Placidus is undefined this far north or south).'
                    : store.natalChart.houseSystem
                      ? 'Placidus houses, tropical zodiac.'
                      : 'Tropical zodiac. Add a birth time for houses and rising sign.'
                }}
              </p>
              <details
                v-for="entry in placements"
                :key="entry.point.id"
                class="mb-2 rounded-xl bg-base-100/60 p-2"
              >
                <summary class="cursor-pointer">
                  <strong>{{ entry.title }}</strong>
                  <span class="ml-1 text-xs opacity-75">
                    {{ entry.degree }}{{ entry.point.retrograde ? ' ℞' : '' }}
                  </span>
                  <span class="block text-xs opacity-80">{{
                    entry.summary
                  }}</span>
                </summary>
                <p class="mt-1 text-xs">{{ entry.detail }}</p>
              </details>
            </template>
            <template v-else-if="chartPane === 'aspects'">
              <p v-if="!aspects.length" class="opacity-70">
                No major aspects within orb.
              </p>
              <p v-for="entry in aspects" :key="entry.key" class="mb-2 text-xs">
                {{ entry.text }}
              </p>
            </template>
            <template v-else>
              <p v-for="line in balance" :key="line" class="mb-2">{{ line }}</p>
              <p v-if="chartRuler" class="mb-2">{{ chartRuler }}</p>
              <p class="mb-3">{{ moonPhaseBirth }}</p>
              <div class="grid grid-cols-2 gap-2 text-xs">
                <div
                  v-for="(score, element) in store.natalChart.elements"
                  :key="element"
                  class="rounded-lg bg-base-100/70 p-2"
                >
                  <span class="font-black capitalize">{{ element }}</span>
                  <progress
                    class="progress progress-primary w-full"
                    :value="score"
                    max="20"
                  />
                  <span class="opacity-70">{{ ELEMENT_NOTES[element] }}</span>
                </div>
              </div>
            </template>
          </div>
        </div>
      </template>
    </section>

    <section
      v-else-if="view === 'collection'"
      class="flex min-h-0 flex-1 flex-col gap-2 p-2 sm:p-3"
      aria-label="Kind Tarot collection"
    >
      <kr-collectible-board
        :set="TAROT_COLLECTION"
        :icons="TAROT_COLLECTIBLE_ICONS"
        @claimed="store.noteClaimed"
        @opened="store.notePackOpened"
        @backs="store.noteBacksUnlocked"
      />
      <button
        v-if="userStore.isAdmin"
        class="btn btn-ghost btn-xs self-start"
        type="button"
        @click="linkCollectibleArt"
      >
        Admin: link rendered collectible art
      </button>
    </section>

    <section
      v-else-if="view === 'quests'"
      class="tarot-quest-chamber flex min-h-0 flex-1 flex-col gap-2 p-2 sm:p-3"
      aria-label="Kind Tarot quests"
      data-testid="tarot-quest-chamber"
    >
      <header class="tarot-quest-portal">
        <div class="tarot-quest-intro min-w-0">
          <button
            class="btn btn-outline btn-sm min-h-10 self-start"
            type="button"
            data-testid="tarot-quest-return"
            @click="view = 'welcome'"
          >
            <span aria-hidden="true">←</span> Return to sanctuary
          </button>
          <div class="min-w-0">
            <p class="tarot-label text-xs font-bold uppercase tracking-widest">
              {{ store.world.title }} · Quest chamber
            </p>
            <h2 class="tarot-quest-title font-serif text-primary">
              Small acts, bright stars
            </h2>
            <p class="text-xs sm:text-sm">
              Follow a little curiosity. Earn quest stars along the way.
              Moonbeams and packs live in your collection.
            </p>
          </div>
        </div>
        <figure
          v-if="store.settings.sceneArt"
          class="tarot-quest-art"
          aria-hidden="true"
        >
          <img
            :key="store.worldSrc('scenes-hero', TAROT_HERO.src)"
            :src="store.worldSrc('scenes-hero', TAROT_HERO.src)"
            alt=""
            class="h-full min-h-0 w-full object-contain"
            @error="store.forgetWorldArt('scenes-hero', $event)"
          />
        </figure>
      </header>
      <div
        class="kr-pane-scroll tarot-quest-scroll min-h-0 flex-1"
        tabindex="0"
        aria-label="Quest paths and rewards"
      >
        <kr-quest-board
          game="tarot-studio"
          heading="Your constellation"
          presentation="tarot"
          @claimed="store.noteQuestClaimed"
        />
      </div>
    </section>

    <section
      v-else-if="view === 'achievements'"
      class="kr-panes grid-cols-1 p-2 sm:p-3"
      aria-label="Trophy room"
    >
      <div
        class="kr-pane-scroll rounded-2xl border border-base-content/10 p-3"
        tabindex="0"
      >
        <game-achievement-strip game="tarot-studio" layout="list" />
      </div>
    </section>

    <section
      v-else-if="view === 'settings'"
      class="kr-panes grid-cols-1 p-2 sm:p-3"
      aria-label="Kind Tarot settings"
    >
      <div
        class="kr-pane-scroll rounded-2xl border border-base-content/10 p-4"
        tabindex="0"
      >
        <tarot-settings-panel />
      </div>
    </section>

    <section
      v-else
      class="kr-panes grid-cols-1 gap-2 p-2 sm:p-3 lg:grid-cols-[minmax(0,1fr)_minmax(280px,30%)]"
      aria-label="The full deck"
    >
      <div
        class="kr-pane-scroll rounded-2xl border border-base-content/10 p-2"
        tabindex="0"
      >
        <div class="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-8">
          <button
            v-for="card in store.activeDeck.cards"
            :key="card.key"
            class="min-w-0 rounded-xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            type="button"
            :aria-pressed="deckFocus === card.key"
            @click="deckFocus = card.key"
          >
            <tarot-card-face
              :title="card.title"
              :card-key="card.key"
              :image-url="card.imageUrl"
            />
            <span class="mt-1 block truncate text-[10px] font-bold">{{
              card.title
            }}</span>
            <span
              v-if="store.activeDeckSlug === 'kind-robots'"
              class="block text-[10px] leading-tight opacity-80"
            >
              {{ kindTarotOriginalTitle(store.activeDeckSlug, card.oracleId) }}
            </span>
          </button>
        </div>
      </div>
      <section
        class="kr-pane-scroll rounded-2xl border border-base-content/10 bg-base-200/70 p-3 text-sm"
        aria-label="Card meanings"
        tabindex="0"
      >
        <template v-if="focusedCard">
          <h2 class="text-lg font-black">{{ focusedCard.card.title }}</h2>
          <p
            v-if="store.activeDeckSlug === 'kind-robots'"
            class="text-sm font-semibold text-primary"
          >
            Traditional tarot:
            {{
              kindTarotOriginalTitle(
                store.activeDeckSlug,
                focusedCard.card.oracleId,
              )
            }}
          </p>
          <template v-if="focusedCard.oracle">
            <h3 class="tarot-label mt-2 text-xs font-black uppercase">
              Upright
            </h3>
            <p>{{ focusedCard.oracle.upright }}</p>
            <h3 class="tarot-label mt-2 text-xs font-black uppercase">
              Reversed
            </h3>
            <p>{{ focusedCard.oracle.reversed }}</p>
            <p class="mt-3 italic">{{ focusedCard.oracle.prompt }}</p>
          </template>
        </template>
        <div v-else class="space-y-3">
          <img
            v-if="store.worldSrc('scenes-deck', TAROT_VIEW_ART.deck.src)"
            :src="store.worldSrc('scenes-deck', TAROT_VIEW_ART.deck.src)"
            alt=""
            class="w-full rounded-xl"
            @error="store.forgetWorldArt('scenes-deck', $event)"
          />
          <h2 class="font-serif text-xl text-primary">The card library</h2>
          <p>
            Every card has a story. Choose one to explore its meanings, both
            upright and reversed.
          </p>
        </div>
      </section>
    </section>
  </section>
</template>

<style scoped>
.tarot-reader {
  background: var(--color-base-300);
  color: var(--color-base-content);
}

.tarot-reader[data-contrast='high'] {
  --color-base-100: #ffffff;
  --color-base-200: #f2f2f2;
  --color-base-300: #e6e6e6;
  --color-base-content: #000000;
  --color-primary: #482253;
  --color-primary-content: #ffffff;
  --color-secondary: #5a365f;
  --color-secondary-content: #ffffff;
}

/* Small uppercase labels: primary's hue, darkened toward the text color so
   12px bold labels clear WCAG AA (plain text-primary measured 4.2:1). */
.tarot-label {
  color: color-mix(
    in oklab,
    var(--color-primary) 80%,
    var(--color-base-content)
  );
}

.tarot-calm :deep(*) {
  animation: none !important;
  transition: none !important;
}

.tarot-scene {
  opacity: 0.85;
}

.tarot-scene::after {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to bottom,
    var(--color-base-300),
    transparent 40%,
    color-mix(in oklab, var(--color-base-300) 65%, transparent)
  );
  content: '';
}

.tarot-reader[data-contrast='high'] .tarot-scene {
  opacity: 0.08;
}

.tarot-quest-chamber {
  background: var(--color-base-300);
}

.tarot-quest-portal {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(4.5rem, 27%);
  gap: 0.75rem;
  padding: 0.75rem;
  flex-shrink: 0;
  align-items: stretch;
  border: 1px solid var(--color-primary);
  border-radius: 1rem;
  background: var(--color-base-100);
}

.tarot-quest-portal:not(:has(.tarot-quest-art)) {
  grid-template-columns: minmax(0, 1fr);
}

.tarot-quest-intro {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.4rem;
}

.tarot-quest-title {
  font-size: clamp(1.15rem, 3vw, 2rem);
  line-height: 1.1;
  margin-block: 0.15rem 0.35rem;
}

.tarot-quest-art {
  min-width: 0;
  min-height: 0;
  max-height: 8rem;
  overflow: hidden;
  border-radius: 0.75rem;
  background: var(--color-base-300);
  border: 1px solid var(--color-primary);
}

.tarot-quest-scroll {
  padding: 0.125rem;
}

.tarot-reader[data-reader-world='sprocket'] .tarot-quest-portal,
.tarot-reader[data-reader-world='cosmic-rebel'] .tarot-quest-portal {
  border-radius: 0.35rem;
  border-width: 2px;
}

.tarot-reader[data-reader-world='nocturne'] .tarot-quest-portal {
  border-radius: 0.25rem;
  border-style: double;
  border-width: 3px;
}

@media (max-height: 540px) {
  .tarot-quest-intro p:last-child {
    display: none;
  }

  .tarot-quest-art {
    max-height: 4rem;
  }
}

.tarot-navigation {
  scrollbar-width: thin;
}

.tarot-header-nav {
  container-type: inline-size;
}

.tarot-wide-nav,
.tarot-header-nav .tarot-wide-action,
.tarot-studio-wide {
  display: none;
}

@container (min-width: 62rem) {
  .tarot-wide-nav {
    display: flex;
  }

  .tarot-header-nav .tarot-wide-action,
  .tarot-studio-wide {
    display: inline-flex;
  }

  .tarot-compact-nav,
  .tarot-studio-compact {
    display: none;
  }
}

.tarot-nav-tab {
  border-radius: 999px;
}

.tarot-spread-choice {
  min-height: 4.5rem;
  color: var(--color-base-content);
  background: var(--color-base-300);
  border: 1px solid color-mix(in oklab, var(--color-primary) 35%, transparent);
}

.tarot-spread-choice::before,
.tarot-star-map::before {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(
    0deg,
    var(--color-base-300),
    color-mix(in oklab, var(--color-base-300) 75%, transparent) 48%,
    transparent
  );
  content: '';
}

.tarot-spread-choice.is-selected,
.tarot-spread-choice:hover,
.tarot-spread-choice:focus-visible {
  border-color: var(--color-primary);
  box-shadow:
    inset 0 0 0 1px var(--color-primary),
    0 0 1rem color-mix(in oklab, var(--color-primary) 22%, transparent);
}

.tarot-spread-choice:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.tarot-star-map::before {
  background: color-mix(in oklab, var(--color-base-300) 65%, transparent);
}

.tarot-reader[data-contrast='high'] .tarot-spread-choice img,
.tarot-reader[data-contrast='high'] .tarot-star-scene {
  opacity: 0.1;
}

@media (max-height: 540px) {
  .tarot-spread-choice {
    min-height: 3rem;
  }
}

.tarot-controls {
  border-bottom: 1px solid
    color-mix(in oklab, var(--color-primary) 35%, transparent);
  padding-bottom: 0.25rem;
}

.tarot-table {
  background: radial-gradient(
    ellipse at 50% 42%,
    color-mix(in oklab, var(--color-base-300) 20%, transparent),
    color-mix(in oklab, var(--color-base-300) 82%, transparent)
  );
}

.tarot-interpretation {
  background: color-mix(in oklab, var(--color-base-100) 94%, transparent);
  font-family: Georgia, 'Times New Roman', serif;
}

.tarot-interpretation .tarot-label {
  letter-spacing: 0.12em;
}

.tarot-reader[data-reader-world='sprocket'] .tarot-interpretation {
  font-family: system-ui, sans-serif;
}

.tarot-reader[data-reader-world='nocturne'] .tarot-interpretation {
  font-family: 'Palatino Linotype', Georgia, serif;
  border-radius: 0.2rem;
}

.tarot-reader[data-reader-world='cosmic-rebel'] .tarot-interpretation {
  font-family: ui-monospace, monospace;
  border-radius: 0.25rem;
}

.tarot-reader[data-reader-world='sprocket'] .tarot-spread-choice,
.tarot-reader[data-reader-world='cosmic-rebel'] .tarot-spread-choice {
  border-radius: 0.25rem;
  border-width: 2px;
}

@media (min-width: 1024px) {
  .tarot-reader[data-reader-world='celestine'] .tarot-reading-layout {
    grid-template-columns: minmax(0, 3fr) minmax(300px, 2fr);
  }

  .tarot-reader[data-reader-world='sprocket'] .tarot-reading-layout {
    grid-template-columns: minmax(0, 5fr) minmax(300px, 3fr);
  }

  .tarot-reader[data-reader-world='nocturne'] .tarot-reading-layout {
    grid-template-columns: minmax(0, 1fr) minmax(300px, 1fr);
  }

  .tarot-reader[data-reader-world='cosmic-rebel'] .tarot-reading-layout {
    grid-template-columns: minmax(0, 7fr) minmax(300px, 3fr);
  }
}
</style>
