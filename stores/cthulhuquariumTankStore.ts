// stores/cthulhuquariumTankStore.ts
//
// Server-backed Cthulhuquarium tank state (cthulhuquarium/t-011). Replaces
// the deleted localStorage prototype (stores/cthulhuquariumStore.ts,
// cthulhuquarium/t-010) now that the aquarium API is real
// (server/api/aquarium/**, cthulhuquarium/t-009): coins, hunger, and
// species ownership all live in the Aquarium/AquariumStock rows, never the
// browser. This store's job stays thin -- load/settle/feed/unlock against
// the API and hold the result. Every price and hunger curve is decided
// server-side (server/utils/aquariumEconomy.ts); nothing here invents an
// economy number of its own.

import type { FloorNumber, FloorStatus } from '~/utils/cthulhuquariumFloors'
import { computed, ref } from 'vue'
import type { CthulhuquariumSfxName } from '~/utils/cthulhuquariumSfx'
import { defineStore } from 'pinia'
import { performFetch } from './utils'
import { useIntroStore } from './introStore'
import { useAchievementStore } from './achievementStore'
import { useQuestStore } from './questStore'
import { CTHULHUQUARIUM_QUEST_GAME } from '~/utils/quests/books/cthulhuquarium'
import { formatMilestoneToastMessage } from '~/utils/aquariumMilestoneToast'
import { useCthulhuquariumStory } from './helpers/cthulhuquariumStory'
import {
  useOneShotFlag,
  useOneShotQueue,
  useOneShotReveal,
} from '~/utils/useOneShotSignal'
import {
  CTHULHUQUARIUM_DECORATOR,
  CTHULHUQUARIUM_FEEDING_FRENZY,
  anyUpgradeMaxed,
  bestiaryAchievementCodes,
  milestoneAchievementCodes,
  unlockAchievementCodes,
  floorKeyAchievementCodes,
} from '~/utils/cthulhuquariumAchievements'

export interface TankMonster {
  id: number
  name: string
  slug: string
  species: string | null
  // Only ever populated for OWNED fish -- the server never sends this for
  // catalog (unowned) entries (cthulhuquarium/t-012: "the field note
  // reveals on first unlock, not before").
  fieldNote: string | null
  size: number
  icon: string | null
  iconPath: string | null
  cardPath: string | null
  tier: string
  behavior: string | null
  hue: number | null
  // The bible's diet_role (predator/prey/neutral); the tank uses it for its
  // purely visual hunts.
  dietRole?: string | null
  charm: string
  empathy: string
  grace: string
  luck: string
  might: string
  wits: string
}

export interface TankStock {
  id: number
  monsterId: number
  nickname: string | null
  hunger: number
  mood: string | null
  placedAt: string
  // cthulhuquarium/t-082: what releasing this fish pays -- a flat half of its
  // species' unlock cost (aquariumEconomy.ts releasePrice), shown on the
  // Release button so the player sees the payout before clicking.
  sellPrice: number
  // cthulhuquarium/t-080: what each coin this fish drops is worth,
  // server-computed (aquariumCollect.ts coinValueForTier).
  coinValue: number
  // cthulhuquarium/t-081: what buying another of this species costs.
  buyCost: number
  Monster: TankMonster
}

// cthulhuquarium/t-026: one equipped set piece, as returned in Tank.Sets and
// by the /api/aquarium/sets endpoints.
export interface TankSet {
  id: number
  kind: string
  equippedAt: string
}

// cthulhuquarium/t-017: one placed decor object, as returned in Tank.Decor
// and by the /api/aquarium/decor endpoints. x/y are percentages (0-100) of
// the canvas stage, not pixels.
export interface TankDecor {
  id: number
  kind: string
  x: number
  y: number
  zIndex: number
}

// cthulhuquarium/t-071: one coin upgrade track as returned in Tank.upgrades.
// nextCost is null once the track is maxed.
export interface TankUpgrade {
  track: string
  title: string
  description: string
  level: number
  maxLevel: number
  nextCost: number | null
}

export interface Tank {
  id: number
  slug: string
  title: string
  coins: number
  backgroundKey: string | null
  isPublic: boolean
  lastTickAt: string | null
  setSlotsCap: number
  sizeCap: number
  // cthulhuquarium/t-081: how many FISH the tank holds (aquariumEconomy.ts
  // fishSlotsCap: starting slots + bought expansions + any equipped
  // extra_species_slot bonus). Kept under its old name; it no longer counts
  // species size.
  effectiveSizeCap: number
  debrisLevel: number
  lastCleanedAt: string | null
  // cthulhuquarium/t-080: server-computed per-fish coin cadence and how long
  // a dropped coin stays clickable (server/utils/aquariumCollect.ts), plus
  // the coin upgrade track.
  coinDropSeconds: number
  coinVisibleSeconds: number
  foodLevel: number
  dropSpeedLevel: number
  tankExpansions: number
  upgrades: TankUpgrade[]
  createdAt: string
  updatedAt: string | null
  Stock: TankStock[]
  Sets: TankSet[]
  Decor: TankDecor[]
}

// cthulhuquarium/t-026: one catalog entry from GET /api/aquarium/sets,
// static config (aquariumEconomy.ts's SET_PIECE_CATALOG) plus this tank's
// own equipped flag.
export interface SetCatalogEntry {
  kind: string
  title: string
  description: string
  effect: string
  value: number | null
  cost: number
  equipped: boolean
}

export interface CatalogEntry {
  id: number
  name: string
  slug: string
  species: string | null
  // No fieldNote here on purpose -- see TankMonster's own comment. The
  // catalog is what a NOT-yet-owned species looks like.
  depth: number | null
  size: number
  icon: string | null
  iconPath: string | null
  cardPath: string | null
  tier: string
  behavior: string | null
  hue: number | null
  cost: number
}

// cthulhuquarium/t-057: GET /api/aquarium/catalog's meta object (server/api/
// aquarium/catalog.get.ts). `dateKey` is the only field this store reads
// today (utils/aquariumShopCountdown.ts derives the rotation countdown from
// it) -- take/skip/total are mirrored here for accuracy, not currently used.
export interface CatalogMeta {
  take: number
  skip: number
  total: number
  dateKey: string
  // cthulhuquarium/t-102: the open floor of the building and the next
  // floor's silhouettes (utils/cthulhuquariumFloors.ts).
  floor?: FloorStatus
  locked?: LockedTeaser[]
}

// One of the next floor's species, shown in the Market as a silhouette.
export interface LockedTeaser {
  id: number
  slug: string
  size: number
  behavior: string | null
  hue: number | null
  floor: FloorNumber
}

// cthulhuquarium/t-016: one rare random event, as returned alongside a tick
// settlement. `bonusCoins` is already folded into that same response's
// `coinsEarned` -- this is purely display, never a separate balance.
export interface RareEvent {
  kind: 'rare_visitor' | 'windfall_collectible' | 'tank_gone_wrong'
  bonusCoins: number
  tone: string
}

interface TickResponse {
  aquarium: Tank
  elapsedTicks: number
  ticksProcessed: number
  coinsEarned: number
  rareEvent: RareEvent | null
  // cthulhuquarium/t-077: true only the one time a settle observes an
  // active rivalry having resolved -- same one-off-landmark shape as
  // CleanResponse.firstSpotlessTank below.
  firstRivalryResolved: boolean
}

// cthulhuquarium/t-013: how long the store waits after the last Clean click
// before flushing the accumulated count as one request. Long enough to
// collapse a real click spree into a single write, short enough that a
// single deliberate click still feels immediate.
const CLEAN_DEBOUNCE_MS = 400

interface FeedResponse {
  aquarium: Tank
  aquariumStockId: number
  cost: number
  rebate: number
  hunger: number
}

interface SetCatalogResponse {
  catalog: SetCatalogEntry[]
  equipped: TankSet[]
  setSlotsCap: number
}

interface EquipSetResponse {
  aquarium: Tank
  set: TankSet
}

interface UnequipSetResponse {
  aquarium: Tank
}

// cthulhuquarium/t-017: one catalog entry from GET /api/aquarium/decor,
// static config (aquariumEconomy.ts's DECOR_CATALOG).
export interface DecorCatalogEntry {
  kind: string
  title: string
  description: string
  icon: string
  cost: number
}

interface DecorCatalogResponse {
  catalog: DecorCatalogEntry[]
  placed: TankDecor[]
}

interface PurchaseDecorResponse {
  aquarium: Tank
  decor: TankDecor
}

interface MoveDecorResponse {
  aquarium: Tank
}

interface RemoveDecorResponse {
  aquarium: Tank
}

interface SetVisibilityResponse {
  aquarium: Tank
}

// cthulhuquarium/t-039: the terminal purchase's static config, as returned
// by GET /api/aquarium/finale (server/utils/aquariumEconomy.ts's
// LAST_AQUARIUM_CONFIG).
export interface FinaleConfig {
  title: string
  description: string
  cost: number
  effect: 'cosmetic_reframe'
  reframeScope: 'existing_tank_contents'
}

interface FinaleStatusResponse {
  config: FinaleConfig
  triggered: boolean
}

interface PurchaseFinaleResponse {
  aquarium: Tank
  finaleJustTriggered: boolean
}

// economy.yaml hunger bands: below 50 a fish slows down, so "hungry" for the
// Feed button means under 50.
const HUNGRY_BELOW = 50

// cthulhuquarium/t-080: coins clicked in the tank are batched the same way
// Clean clicks are (see CLEAN_DEBOUNCE_MS), then credited server-side.
const COLLECT_DEBOUNCE_MS = 400

interface CollectResponse {
  aquarium: Tank
  claimed: number
  coinsEarned: number
}

interface PurchaseUpgradeResponse {
  aquarium: Tank
  track: string
  level: number
  cost: number
  // cthulhuquarium/t-085: first_evolution on the first tank expansion.
  firedMilestones?: FiredMilestone[]
}

interface CleanResponse {
  aquarium: Tank
  debrisLevel: number
  // cthulhuquarium/t-074: true only the one clean that crosses debris down
  // to 0 having previously reached the spotless-milestone threshold.
  firstSpotlessTank: boolean
}

// cthulhuquarium/t-053: a bestiary-breakpoint milestone (t-028's
// BESTIARY_MILESTONES) a purchase's response just fired. Extended by t-074
// for the two landmark milestones (first_full_tank, first_spotless_tank),
// which fire at most once ever rather than at a repeatable count threshold
// -- `threshold` is optional for exactly those two. Declared locally rather
// than importing server/utils/aquariumEconomy.ts's BestiaryMilestoneConfig/
// LandmarkMilestoneConfig -- same frontend/backend type-boundary discipline
// as the rest of this file.
export interface FiredMilestone {
  id: string
  threshold?: number
  slotsCapDelta: number
}

interface PurchaseResponse {
  aquarium: Tank
  stock: TankStock
  cost: number
  justCompletedBestiary: boolean
  firedMilestones: FiredMilestone[]
  // cthulhuquarium/t-102: the first species ever known from floor II-V.
  firstOfFloor?: FloorNumber | null
}

// cthulhuquarium/t-030: sell.post.ts's response shape. `monsterId` (rather
// than the now-deleted aquariumStockId) is what the store needs to refresh
// the bestiary's `currentlyOwned` flag for the right species.
interface SellResponse {
  aquarium: Tank
  monsterId: number
  salePrice: number
}

// The Ichthyonomicon -- the completionist codex (cthulhuquarium/t-024,
// extended by t-031). A collected entry carries full art and its fieldNote;
// an uncollected one is only ever known by name and shows as a silhouette in
// the panel -- the server never sends its fieldNote or art paths (same "the
// server disposes" discipline as CatalogEntry above).
export interface BestiaryEntry {
  id: number
  name: string
  slug: string
  species: string | null
  size: number
  icon: string | null
  iconPath: string | null
  cardPath: string | null
  tier: string
  behavior: string | null
  hue: number | null
  collected: boolean
  firstAcquiredAt: string | null
  fieldNote: string | null
  cost: number
  // t-031: distinct from `collected` -- true only while the species has a
  // live AquariumStock row. False after a sell (t-030) even though
  // `collected` stays true forever; when it's false, the panel offers
  // re-order instead of "not yet observed."
  currentlyOwned: boolean
}

interface BestiaryResponse {
  data: BestiaryEntry[]
  collectedCount: number
  totalCount: number
  completed: boolean
}

// How often the mounted game component re-settles the tick while the tab is
// open -- purely a UI-freshness cadence, not an economy input. The server's
// own tick_seconds (60s, server/utils/aquariumEconomy.ts) is what actually
// governs how much time has to elapse before a settlement pays anything.
export const TANK_POLL_INTERVAL_MS = 20_000

export const useCthulhuquariumTankStore = defineStore(
  'cthulhuquariumTank',
  () => {
    const tank = ref<Tank | null>(null)
    const catalog = ref<CatalogEntry[]>([])
    // cthulhuquarium/t-057: today's rotation key from the catalog response's
    // meta ("YYYY-MM-DD", server's todaysShopDateKey) -- null until
    // loadCatalog() has completed at least once. The unlock panel's refresh
    // countdown (utils/aquariumShopCountdown.ts) reads this.
    const catalogDateKey = ref<string | null>(null)
    // cthulhuquarium/t-102: the building's open floor and the next floor's
    // silhouettes, both from the catalog response.
    const floorStatus = ref<FloorStatus | null>(null)
    const lockedTeasers = ref<LockedTeaser[]>([])
    const offlineEarnings = ref(0)
    // Ticks settled by the SAME offline-catch-up call that produced
    // offlineEarnings above (load()'s initial settle only, never the live
    // 20s poll -- see settleTickRaw()'s callers). Display-only: lets the
    // welcome-back panel say roughly how long the tank ran unattended
    // alongside what it earned, without the client inventing its own
    // elapsed-time math.
    const offlineTicksProcessed = ref(0)
    // Clicks queued by requestClean() and not yet flushed to the server --
    // see flushClean() below. Shown next to the Clean button so a click
    // spree still gets instant feedback even though the write is batched.
    const pendingCleanClicks = ref(0)
    // cthulhuquarium/t-071: scales clicked but not yet flushed, and what the
    // last flush actually paid (display-only -- the balance is tank.coins).
    const pendingCollect = ref(0)
    // How many coins the queued collect stands for, for Charlotte's Errands.
    let pendingCollectTaps = 0
    const lastCollectCoins = ref(0)
    const upgradePending = ref<string | null>(null)
    const loading = ref(false)
    const catalogLoading = ref(false)
    const error = ref('')
    const ready = ref(false)
    // The just-unlocked occupant, field note and all -- the ONE moment its
    // fieldNote is legitimately known client-side (cthulhuquarium/t-012's
    // "give it a real beat" call). The game component watches this to show
    // a reveal, then clears it via dismissReveal(). useOneShotReveal() (t-060)
    // is the shared one-shot-reveal primitive; revealedUnlock is just its
    // `value`, kept under the original ref name.
    const unlockRevealSignal = useOneShotReveal<TankStock>()
    const revealedUnlock = unlockRevealSignal.value

    // cthulhuquarium/t-016: the most recent rare event, if the last settle
    // fired one -- null the overwhelming majority of the time. The game
    // component watches this to show a brief notice, then clears it via
    // dismissRareEvent().
    const lastRareEvent = ref<RareEvent | null>(null)

    // cthulhuquarium/t-024's bestiary. Loaded lazily (the panel starts
    // collapsed) rather than alongside load()/loadCatalog() on every mount --
    // it is the completionist book, not something the tank loop needs every
    // poll.
    const bestiary = ref<BestiaryEntry[]>([])
    const bestiaryCollectedCount = ref(0)
    const bestiaryTotalCount = ref(0)
    const bestiaryLoading = ref(false)
    // Set once, the moment a purchase's response says this unlock closed the
    // set -- the game component watches it for the one-time completion beat,
    // then clears it via dismissBestiaryCompletion(). Never re-derived from
    // bestiaryCollectedCount/bestiaryTotalCount, so simply reloading the
    // bestiary later can't retrigger it. useOneShotFlag() (t-056) is the
    // shared one-shot-signal primitive; bestiaryJustCompleted is just its
    // `flag`, kept under the original ref name.
    const bestiaryCompletionSignal = useOneShotFlag()
    const bestiaryJustCompleted = bestiaryCompletionSignal.flag

    // cthulhuquarium/t-053: any bestiary-breakpoint milestones (t-028) an
    // unlock's response just fired, queued for a generic, art-agnostic
    // toast -- one entry per crossed threshold, oldest first (in practice
    // at most one per purchase, since collected count only ever advances
    // by one species at a time, but the response shape is an array so this
    // stays an array too). The game component reads the front entry
    // (nextMilestoneToast below) and pops it via dismissMilestoneToast()
    // once its toast has shown; never re-derived from bestiaryCollectedCount
    // so reloading the bestiary later can't requeue an already-shown
    // milestone. A full authored Charlotte interstitial (t-028's own note)
    // is a separate, not-yet-built layer -- this is the placeholder/no-art
    // gate itself. Built on useOneShotQueue() (t-056), the same shared
    // primitive as bestiaryCompletionSignal/finaleRevealSignal below --
    // this was never exposed on the store directly (only nextMilestoneToast/
    // dismissMilestoneToast below were), so there's no external ref name to
    // preserve here.
    const milestoneToastSignal = useOneShotQueue<FiredMilestone>()

    const story = useCthulhuquariumStory()

    // Achievements (main-game standard): every award follows a server
    // response that confirms the deed, never a load of saved state.
    function award(...codes: string[]): void {
      if (!codes.length) return
      const achievements = useAchievementStore()
      for (const code of codes) void achievements.rewardAchievementByCode(code)
    }

    // cthulhuquarium/t-110: the sound of each game event. The console watches
    // this and plays the effect (utils/cthulhuquariumSfx.ts) when sound is on.
    const sfx = ref<{ name: CthulhuquariumSfxName; n: number } | null>(null)
    let sfxCount = 0
    // Charlotte's Errands (shared daily, weekly and evergreen quests,
    // utils/quests/books/cthulhuquarium.ts). Like award(), every report
    // follows a server response that confirms the deed; load() never counts.
    function questCount(metric: string, amount = 1): void {
      if (amount > 0)
        useQuestStore().record(CTHULHUQUARIUM_QUEST_GAME, metric, amount)
    }
    const questsClaimable = computed(() =>
      useQuestStore().claimable(CTHULHUQUARIUM_QUEST_GAME),
    )

    function emitSfx(name: CthulhuquariumSfxName): void {
      sfxCount += 1
      sfx.value = { name, n: sfxCount }
    }

    function announceMilestones(...milestones: FiredMilestone[]): void {
      emitSfx('milestone')
      milestoneToastSignal.push(...milestones)
      story.announceMilestones(milestones.map((milestone) => milestone.id))
      award(
        ...milestones.flatMap((milestone) =>
          milestoneAchievementCodes(milestone.id),
        ),
      )
    }

    function announceBestiaryComplete(): void {
      emitSfx('bestiaryComplete')
      bestiaryCompletionSignal.trigger()
      story.queueScene('bestiary_complete')
      award('cthulhuquarium-bestiary-complete')
    }

    async function chooseBackground(key: string): Promise<boolean> {
      const changed = key !== story.backgroundKey.value
      const saved = await story.chooseBackground(key)
      if (saved && changed) award('cthulhuquarium-new-scenery')
      return saved
    }

    // cthulhuquarium/t-026's set-piece catalog. Loaded lazily, same
    // collapsed-panel-until-opened pattern as the bestiary above -- it
    // isn't part of the tank's own poll loop.
    const setCatalog = ref<SetCatalogEntry[]>([])
    const setCatalogLoading = ref(false)

    // cthulhuquarium/t-017's decor catalog. Loaded lazily, same
    // collapsed-panel-until-opened pattern as sets/bestiary above.
    const decorCatalog = ref<DecorCatalogEntry[]>([])
    const decorCatalogLoading = ref(false)
    // The decor kind pending placement -- set by choosing an item in the
    // shop, cleared once a canvas click places it (or the panel closes).
    // Mirrors stage-manager.vue's pendingPerformer idiom: choose, then
    // click to commit.
    const pendingDecorKind = ref<string | null>(null)

    // cthulhuquarium/t-039: the last aquarium. Loaded lazily on mount (not
    // gated behind a panel toggle like sets/decor/bestiary above) since the
    // shop button's disabled/owned state needs `finaleTriggered` immediately,
    // not only once a player opens a collapsed section.
    const finaleConfig = ref<FinaleConfig | null>(null)
    const finaleTriggered = ref(false)
    const finaleLoading = ref(false)
    // Set once, the moment a purchase's response confirms the finale just
    // fired -- the game component watches it for the one-time reveal dialog,
    // then clears it via dismissFinaleReveal(). Never re-derived from
    // finaleTriggered, so reloading the status later can't retrigger it.
    // Built on useOneShotFlag() (t-056), same primitive as
    // bestiaryCompletionSignal above.
    const finaleRevealSignal = useOneShotFlag()
    const finaleJustTriggered = finaleRevealSignal.flag

    const stock = computed(() => tank.value?.Stock ?? [])
    const coins = computed(() => tank.value?.coins ?? 0)
    // cthulhuquarium/t-081: room counts fish, one slot each -- the client
    // mirrors server/utils/aquarium.ts's
    // currentReservedSize so the shop's disabled/"Tank full" state agrees
    // with what the server will actually accept.
    const occupantSize = computed(() => stock.value.length)
    // effectiveSizeCap folds in any equipped extra_species_slot bonus; falls
    // back to the raw sizeCap for the brief window before the tank has
    // loaded (tank.value is null) rather than reading 0.
    const sizeCap = computed(
      () => tank.value?.effectiveSizeCap ?? tank.value?.sizeCap ?? 0,
    )
    const equippedSets = computed(() => tank.value?.Sets ?? [])
    const setSlotsCap = computed(() => tank.value?.setSlotsCap ?? 0)
    const placedDecor = computed(() => tank.value?.Decor ?? [])
    const debrisLevel = computed(() => tank.value?.debrisLevel ?? 0)
    const upgrades = computed(() => tank.value?.upgrades ?? [])
    const coinDropSeconds = computed(() => tank.value?.coinDropSeconds ?? 0)
    const coinVisibleSeconds = computed(
      () => tank.value?.coinVisibleSeconds ?? 0,
    )
    const hungryCount = computed(
      () => stock.value.filter((entry) => entry.hunger < HUNGRY_BELOW).length,
    )
    const hungriest = computed<TankStock | null>(() =>
      stock.value.reduce<TankStock | null>(
        (worst, entry) =>
          !worst || entry.hunger < worst.hunger ? entry : worst,
        null,
      ),
    )

    // Shared by settleTick() (the live 20s heartbeat -- see
    // TANK_POLL_INTERVAL_MS's own comment) and load() (the offline
    // catch-up). Only load() treats the result as an "offline" event;
    // the heartbeat just wants coinsEarned for its coin-mote animation.
    async function settleTickRaw(): Promise<{
      coinsEarned: number
      ticksProcessed: number
    }> {
      const res = await performFetch<TickResponse>('/api/aquarium/tick', {
        method: 'POST',
      })
      if (res.success && res.data) {
        tank.value = res.data.aquarium
        if (res.data.rareEvent) lastRareEvent.value = res.data.rareEvent
        if (res.data.firstRivalryResolved) {
          announceMilestones({
            id: 'first_rivalry_resolved',
            slotsCapDelta: 0,
          })
        }
        return {
          coinsEarned: res.data.coinsEarned,
          ticksProcessed: res.data.ticksProcessed,
        }
      }
      return { coinsEarned: 0, ticksProcessed: 0 }
    }

    async function settleTick(): Promise<number> {
      const { coinsEarned } = await settleTickRaw()
      return coinsEarned
    }

    function dismissError(): void {
      error.value = ''
    }

    function dismissRareEvent(): void {
      lastRareEvent.value = null
    }

    async function load(): Promise<void> {
      loading.value = true
      error.value = ''
      try {
        const res = await performFetch<Tank>('/api/aquarium')
        if (!res.success || !res.data) {
          error.value = res.message || 'Failed to load your tank.'
          return
        }
        tank.value = res.data
        void loadStoryAndReconcile()
        // Settle any offline time immediately on load, same as the t-010
        // prototype's own init() did -- the difference is this is now a
        // real server-authoritative settlement, not a localStorage replay.
        const { coinsEarned, ticksProcessed } = await settleTickRaw()
        if (coinsEarned > 0) {
          offlineEarnings.value += coinsEarned
          offlineTicksProcessed.value += ticksProcessed
        }
        ready.value = true
      } finally {
        loading.value = false
      }
    }

    // A tank that earned milestones before they existed gets them now (see
    // reconcileBestiaryMilestonesForUser), announced like any other; then at
    // most one missed Charlotte interstitial plays after the intro.
    async function loadStoryAndReconcile(): Promise<void> {
      const reconciled = await performFetch<{
        firedMilestones: FiredMilestone[]
      }>('/api/aquarium/story/reconcile', { method: 'POST' })
      await story.loadStory(stock.value.length > 0 ? ['unlock'] : [])
      const fired = reconciled.success
        ? (reconciled.data?.firedMilestones ?? [])
        : []
      if (fired.length) {
        announceMilestones(...fired)
        const refreshed = await performFetch<Tank>('/api/aquarium')
        if (refreshed.success && refreshed.data) tank.value = refreshed.data
      }
      story.queueMissedMilestoneScene()
      story.queueMissedFloorScene()
      story.maybeOpenTitle()
      if (finaleTriggered.value) story.queueFinaleScene()
    }

    async function loadCatalog(): Promise<void> {
      catalogLoading.value = true
      try {
        const res = await performFetch<CatalogEntry[], CatalogMeta>(
          '/api/aquarium/catalog?take=24',
        )
        if (res.success && res.data) catalog.value = res.data
        // cthulhuquarium/t-057: the unlock panel's live refresh countdown
        // reads this -- see utils/aquariumShopCountdown.ts.
        if (res.meta?.dateKey) catalogDateKey.value = res.meta.dateKey
        if (res.meta?.floor) floorStatus.value = res.meta.floor
        if (res.meta) lockedTeasers.value = res.meta.locked ?? []
      } finally {
        catalogLoading.value = false
      }
    }

    // cthulhuquarium/t-105: buy the next floor's key from Charlotte. The
    // floor's scene plays, its creatures stock the Market, and the descent
    // moves on.
    const floorKeyPending = ref<number | null>(null)
    async function buyFloorKey(floor: number): Promise<boolean> {
      error.value = ''
      floorKeyPending.value = floor
      try {
        await settlePendingCollect()
        const res = await performFetch<{
          aquarium: Tank
          floor: number
          cost: number
          status: FloorStatus
        }>('/api/aquarium/floor-key', {
          method: 'POST',
          body: JSON.stringify({ floor }),
        })
        if (res.success && res.data) {
          emitSfx('floorKey')
          tank.value = res.data.aquarium
          floorStatus.value = res.data.status
          story.announceFloorKey(floor)
          award(...floorKeyAchievementCodes(floor))
          questCount('floor-opened')
          await loadCatalog()
          return true
        }
        error.value = res.message || 'Could not buy that key.'
        return false
      } finally {
        floorKeyPending.value = null
      }
    }

    async function feed(aquariumStockId: number): Promise<boolean> {
      error.value = ''
      const res = await performFetch<FeedResponse>('/api/aquarium/feed', {
        method: 'POST',
        body: JSON.stringify({ aquariumStockId }),
      })
      if (res.success && res.data) {
        tank.value = res.data.aquarium
        story.notifyAction('feed')
        questCount('occupant-fed')
        return true
      }
      error.value = res.message || 'Could not feed that occupant.'
      return false
    }

    // cthulhuquarium/t-083: one tap feeds every fish below the hunger
    // threshold that slows coin drops (HUNGRY_BELOW). With nobody that hungry
    // it feeds the single hungriest fish, which keeps the intro's "press Feed"
    // beat working on a brand-new, full tank. Returns the fed stock ids.
    async function feedHungry(): Promise<number[]> {
      const hungry = stock.value.filter((entry) => entry.hunger < HUNGRY_BELOW)
      const targets = hungry.length
        ? hungry
        : hungriest.value
          ? [hungriest.value]
          : []
      const fed: number[] = []
      for (const entry of targets) {
        if (!(await feed(entry.id))) break
        fed.push(entry.id)
      }
      if (fed.length >= CTHULHUQUARIUM_FEEDING_FRENZY)
        award('cthulhuquarium-feeding-frenzy')
      return fed
    }

    async function unlock(monsterId: number): Promise<boolean> {
      error.value = ''
      await settlePendingCollect()
      // cthulhuquarium/t-081: buying another of a species already in the tank
      // is routine -- no reveal dialog or first-unlock story beat for a copy.
      const isCopy = stock.value.some((entry) => entry.monsterId === monsterId)
      const res = await performFetch<PurchaseResponse>(
        '/api/aquarium/purchase',
        {
          method: 'POST',
          body: JSON.stringify({ type: 'species', monsterId }),
        },
      )
      if (res.success && res.data) {
        emitSfx('purchase')
        tank.value = res.data.aquarium
        catalog.value = catalog.value.filter((entry) => entry.id !== monsterId)
        if (!isCopy) {
          unlockRevealSignal.reveal(res.data.stock)
          story.queueScene('first_unlock')
        }
        story.notifyAction('unlock')
        award(...unlockAchievementCodes(res.data.stock?.Monster?.tier))
        questCount('creature-summoned')
        if (!isCopy) questCount('species-discovered')
        if (res.data.justCompletedBestiary) announceBestiaryComplete()
        if (res.data.firedMilestones?.length) {
          announceMilestones(...res.data.firedMilestones)
        }
        // cthulhuquarium/t-102: the first creature up from a new floor.
        story.announceFirstOfFloor(res.data.firstOfFloor)
        // A stale bestiary panel (or one never loaded yet) would otherwise
        // still show this species as uncollected after unlocking it.
        if (bestiary.value.length > 0) {
          await loadBestiary()
          if (!isCopy)
            award(...bestiaryAchievementCodes(bestiaryCollectedCount.value))
        }
        return true
      }
      error.value = res.message || 'Could not unlock that species.'
      return false
    }

    function dismissReveal(): void {
      unlockRevealSignal.dismiss()
    }

    // cthulhuquarium/t-030: sells one individual fish back to the shop.
    // Usually a loss, sometimes worth more than base price -- see
    // server/utils/aquariumEconomy.ts's sellPrice for the exact curve. The
    // species itself is never lost: it stays re-orderable from the
    // Ichthyonomicon the moment currentlyOwned flips to false, so this
    // refreshes the bestiary the same way unlock() does when it's loaded.
    async function sell(aquariumStockId: number): Promise<boolean> {
      error.value = ''
      const res = await performFetch<SellResponse>('/api/aquarium/sell', {
        method: 'POST',
        body: JSON.stringify({ aquariumStockId }),
      })
      if (res.success && res.data) {
        emitSfx('release')
        tank.value = res.data.aquarium
        story.sayBark('sell', 0.6)
        award('cthulhuquarium-release')
        questCount('creature-released')
        if (bestiary.value.length > 0) await loadBestiary()
        return true
      }
      error.value = res.message || 'Could not sell that fish.'
      return false
    }

    // The active-play channel (cthulhuquarium/t-027): -5 debris per click,
    // instant, free, no cooldown. Debris only ever throttles the tank's
    // production RATE, never holdings, so there is nothing to lose by
    // spamming this economically -- but each click was still one POST, so a
    // real click spree meant one write per click. cthulhuquarium/t-013
    // batches that: requestClean() queues the click and (re)starts a
    // debounce timer; only the LAST click in a spree actually fires the
    // network request, carrying however many clicks queued up behind it.
    let cleanDebounceTimer: ReturnType<typeof setTimeout> | undefined

    async function flushClean(): Promise<void> {
      error.value = ''
      const clicks = pendingCleanClicks.value
      pendingCleanClicks.value = 0
      if (clicks <= 0) return
      const res = await performFetch<CleanResponse>('/api/aquarium/clean', {
        method: 'POST',
        body: JSON.stringify({ clicks }),
      })
      if (res.success && res.data) {
        emitSfx('clean')
        tank.value = res.data.aquarium
        questCount('glass-scrubbed', clicks)
        if (res.data.firstSpotlessTank) {
          announceMilestones({
            id: 'first_spotless_tank',
            slotsCapDelta: 0,
          })
        }
      } else {
        error.value = res.message || 'Could not clean the tank.'
      }
    }

    function requestClean(): void {
      pendingCleanClicks.value += 1
      clearTimeout(cleanDebounceTimer)
      cleanDebounceTimer = setTimeout(() => {
        void flushClean()
      }, CLEAN_DEBOUNCE_MS)
    }

    // Called on unmount so a click right before navigating away still
    // lands instead of being dropped with the cleared timer.
    function flushCleanNow(): void {
      clearTimeout(cleanDebounceTimer)
      void flushClean()
    }

    // cthulhuquarium/t-080: click-for-coins. requestCollect(value) queues one
    // clicked coin; the debounced flush reports the total value and the
    // server credits at most what the tank's drop rate accrued
    // (aquariumCollect.ts coinAllowance).
    let collectDebounceTimer: ReturnType<typeof setTimeout> | undefined

    async function flushCollect(): Promise<void> {
      const value = pendingCollect.value
      const taps = pendingCollectTaps
      pendingCollect.value = 0
      pendingCollectTaps = 0
      if (value <= 0) return
      const res = await performFetch<CollectResponse>('/api/aquarium/collect', {
        method: 'POST',
        body: JSON.stringify({ value }),
      })
      if (res.success && res.data) {
        tank.value = res.data.aquarium
        lastCollectCoins.value = res.data.coinsEarned
        if (res.data.coinsEarned > 0) questCount('coin-gathered', taps)
      } else {
        error.value = res.message || 'Could not collect those coins.'
      }
    }

    function requestCollect(value: number): void {
      if (!(value > 0)) return
      pendingCollect.value += Math.round(value)
      pendingCollectTaps += 1
      clearTimeout(collectDebounceTimer)
      collectDebounceTimer = setTimeout(() => {
        void flushCollect()
      }, COLLECT_DEBOUNCE_MS)
    }

    function flushCollectNow(): void {
      clearTimeout(collectDebounceTimer)
      void flushCollect()
    }

    // A buy right after tapping coins must count those coins: settle the
    // debounced collect first so the server sees the same balance the player
    // was about to see.
    async function settlePendingCollect(): Promise<void> {
      if (pendingCollect.value <= 0) return
      clearTimeout(collectDebounceTimer)
      await flushCollect()
    }

    async function purchaseUpgrade(track: string): Promise<boolean> {
      error.value = ''
      upgradePending.value = track
      try {
        await settlePendingCollect()
        const res = await performFetch<PurchaseUpgradeResponse>(
          '/api/aquarium/upgrade',
          {
            method: 'POST',
            body: JSON.stringify({ track }),
          },
        )
        if (res.success && res.data) {
          emitSfx('upgrade')
          tank.value = res.data.aquarium
          questCount('tank-upgraded')
          if (anyUpgradeMaxed(res.data.aquarium.upgrades ?? []))
            award('cthulhuquarium-fully-appointed')
          // cthulhuquarium/t-085: the first expansion hands over the Hatchery.
          if (res.data.firedMilestones?.length) {
            announceMilestones(...res.data.firedMilestones)
          }
          return true
        }
        error.value = res.message || 'Could not buy that upgrade.'
        return false
      } finally {
        upgradePending.value = null
      }
    }

    async function loadBestiary(): Promise<void> {
      bestiaryLoading.value = true
      try {
        const res = await performFetch<BestiaryResponse>(
          '/api/aquarium/bestiary',
        )
        if (res.success && res.data) {
          bestiary.value = res.data.data
          bestiaryCollectedCount.value = res.data.collectedCount
          bestiaryTotalCount.value = res.data.totalCount
        }
      } finally {
        bestiaryLoading.value = false
      }
    }

    function dismissBestiaryCompletion(): void {
      bestiaryCompletionSignal.dismiss()
    }

    // cthulhuquarium/t-053: the front of milestoneToastSignal's queue,
    // pre-formatted for display -- null when the queue is empty. Reading
    // this instead of milestoneToastSignal.next.value directly keeps the
    // wording rule (formatMilestoneToastMessage) in one place.
    const nextMilestoneToast = computed(() => {
      const next = milestoneToastSignal.next.value
      return next ? formatMilestoneToastMessage(next) : null
    })

    function dismissMilestoneToast(): void {
      milestoneToastSignal.dismiss()
    }

    // cthulhuquarium/t-026: the build layer. loadSets() is called lazily by
    // the game component the first time its panel opens, same as
    // loadBestiary() above.
    async function loadSets(): Promise<void> {
      setCatalogLoading.value = true
      try {
        const res = await performFetch<SetCatalogResponse>('/api/aquarium/sets')
        if (res.success && res.data) setCatalog.value = res.data.catalog
      } finally {
        setCatalogLoading.value = false
      }
    }

    async function equipSet(kind: string): Promise<boolean> {
      error.value = ''
      const res = await performFetch<EquipSetResponse>(
        '/api/aquarium/sets/equip',
        {
          method: 'POST',
          body: JSON.stringify({ kind }),
        },
      )
      if (res.success && res.data) {
        emitSfx('setEquip')
        tank.value = res.data.aquarium
        award('cthulhuquarium-first-set')
        questCount('set-installed')
        if (setCatalog.value.length) await loadSets()
        return true
      }
      error.value = res.message || 'Could not equip that set piece.'
      return false
    }

    async function unequipSet(aquariumSetId: number): Promise<boolean> {
      error.value = ''
      const res = await performFetch<UnequipSetResponse>(
        '/api/aquarium/sets/unequip',
        {
          method: 'POST',
          body: JSON.stringify({ aquariumSetId }),
        },
      )
      if (res.success && res.data) {
        emitSfx('setUnequip')
        tank.value = res.data.aquarium
        if (setCatalog.value.length) await loadSets()
        return true
      }
      error.value = res.message || 'Could not unequip that set piece.'
      return false
    }

    // cthulhuquarium/t-017: the decorate layer. loadDecor() is called
    // lazily by the game component the first time its panel opens, same as
    // loadSets()/loadBestiary() above.
    async function loadDecor(): Promise<void> {
      decorCatalogLoading.value = true
      try {
        const res = await performFetch<DecorCatalogResponse>(
          '/api/aquarium/decor',
        )
        if (res.success && res.data) decorCatalog.value = res.data.catalog
      } finally {
        decorCatalogLoading.value = false
      }
    }

    function chooseDecorToPlace(kind: string): void {
      pendingDecorKind.value = kind
    }

    function cancelDecorPlacement(): void {
      pendingDecorKind.value = null
    }

    async function purchaseDecor(
      kind: string,
      x?: number,
      y?: number,
    ): Promise<boolean> {
      error.value = ''
      const res = await performFetch<PurchaseDecorResponse>(
        '/api/aquarium/decor/purchase',
        {
          method: 'POST',
          body: JSON.stringify({ kind, x, y }),
        },
      )
      if (res.success && res.data) {
        emitSfx('decorPlace')
        tank.value = res.data.aquarium
        questCount('decor-placed')
        pendingDecorKind.value = null
        if ((res.data.aquarium.Decor?.length ?? 0) >= CTHULHUQUARIUM_DECORATOR)
          award('cthulhuquarium-decorator')
        return true
      }
      error.value = res.message || 'Could not place that decor item.'
      return false
    }

    async function moveDecor(
      aquariumDecorId: number,
      x: number,
      y: number,
    ): Promise<boolean> {
      error.value = ''
      const res = await performFetch<MoveDecorResponse>(
        '/api/aquarium/decor/move',
        {
          method: 'POST',
          body: JSON.stringify({ aquariumDecorId, x, y }),
        },
      )
      if (res.success && res.data) {
        emitSfx('decorMove')
        tank.value = res.data.aquarium
        return true
      }
      error.value = res.message || 'Could not move that decor item.'
      return false
    }

    async function removeDecor(aquariumDecorId: number): Promise<boolean> {
      error.value = ''
      const res = await performFetch<RemoveDecorResponse>(
        '/api/aquarium/decor/remove',
        {
          method: 'POST',
          body: JSON.stringify({ aquariumDecorId }),
        },
      )
      if (res.success && res.data) {
        emitSfx('decorRemove')
        tank.value = res.data.aquarium
        return true
      }
      error.value = res.message || 'Could not remove that decor item.'
      return false
    }

    function clearOfflineEarnings(): void {
      offlineEarnings.value = 0
      offlineTicksProcessed.value = 0
    }

    // cthulhuquarium/t-014: the one-click public/private toggle. Optimistic
    // on the visible switch would just mean flipping it back on failure, so
    // instead this simply waits for the server's own isPublic on the
    // returned aquarium -- the same "server disposes" pattern as every
    // other mutation in this store.
    async function setVisibility(isPublic: boolean): Promise<boolean> {
      error.value = ''
      const res = await performFetch<SetVisibilityResponse>(
        '/api/aquarium/visibility',
        {
          method: 'POST',
          body: JSON.stringify({ isPublic }),
        },
      )
      if (res.success && res.data) {
        emitSfx('visibility')
        tank.value = res.data.aquarium
        if (isPublic && res.data.aquarium.isPublic)
          award('cthulhuquarium-visiting-hours')
        return true
      }
      error.value = res.message || "Could not update the tank's visibility."
      return false
    }

    // cthulhuquarium/t-039: loaded once on mount (see finaleConfig's own
    // comment for why this isn't lazy like sets/decor/bestiary).
    async function loadFinaleStatus(): Promise<void> {
      finaleLoading.value = true
      try {
        const res = await performFetch<FinaleStatusResponse>(
          '/api/aquarium/finale',
        )
        if (res.success && res.data) {
          finaleConfig.value = res.data.config
          finaleTriggered.value = res.data.triggered
          // Queued after the reveal is dismissed (storyShowing waits for it).
          if (res.data.triggered) story.queueFinaleScene()
        }
      } finally {
        finaleLoading.value = false
      }
    }

    async function purchaseFinale(): Promise<boolean> {
      error.value = ''
      const res = await performFetch<PurchaseFinaleResponse>(
        '/api/aquarium/finale/purchase',
        { method: 'POST' },
      )
      if (res.success && res.data) {
        emitSfx('finale')
        tank.value = res.data.aquarium
        finaleTriggered.value = true
        if (res.data.finaleJustTriggered) {
          finaleRevealSignal.trigger()
          award('cthulhuquarium-last-aquarium')
          questCount('last-aquarium')
        }
        story.queueFinaleScene()
        return true
      }
      error.value = res.message || 'Could not buy the last aquarium.'
      return false
    }

    function dismissFinaleReveal(): void {
      finaleRevealSignal.dismiss()
    }

    // cthulhuquarium/t-041: lazy-loaded, same pattern as loadSets/loadDecor.

    // Charlotte and Wilbur wait their turn: a scene's beat is held (not
    // skipped -- a scene is only marked seen when its last beat is) while the
    // site's first-launch tour or any of the game's own reveal dialogs has the
    // floor. Before this, adopting the first fish opened the "New occupant"
    // reveal with Wilbur already talking about feeding it behind it, and a new
    // account got Charlotte's intro under the site tour. The dialogue sheet,
    // its focus rings and the page's bottom spacer all read this one flag.
    const storyShowing = computed(
      () =>
        !!story.activeBeat.value &&
        !story.guideOpen.value &&
        !story.titleOpen.value &&
        !story.settingsOpen.value &&
        !useIntroStore().isOpen &&
        !revealedUnlock.value &&
        !bestiaryJustCompleted.value &&
        !finaleJustTriggered.value &&
        offlineEarnings.value <= 0,
    )

    return {
      questsClaimable,
      sfx,
      emitSfx,
      ...story,
      chooseBackground,
      storyShowing,
      tank,
      catalog,
      catalogDateKey,
      stock,
      coins,
      occupantSize,
      sizeCap,
      debrisLevel,
      hungriest,
      offlineEarnings,
      offlineTicksProcessed,
      pendingCleanClicks,
      pendingCollect,
      lastCollectCoins,
      upgradePending,
      upgrades,
      coinDropSeconds,
      coinVisibleSeconds,
      requestCollect,
      feedHungry,
      hungryCount,
      flushCollectNow,
      purchaseUpgrade,
      loading,
      catalogLoading,
      error,
      ready,
      revealedUnlock,
      lastRareEvent,
      bestiary,
      bestiaryCollectedCount,
      bestiaryTotalCount,
      bestiaryLoading,
      bestiaryJustCompleted,
      nextMilestoneToast,
      equippedSets,
      setSlotsCap,
      setCatalog,
      setCatalogLoading,
      placedDecor,
      decorCatalog,
      decorCatalogLoading,
      pendingDecorKind,
      load,
      settleTick,
      loadCatalog,
      floorStatus,
      lockedTeasers,
      buyFloorKey,
      floorKeyPending,
      feed,
      unlock,
      sell,
      dismissReveal,
      dismissError,
      dismissRareEvent,
      requestClean,
      flushCleanNow,
      clearOfflineEarnings,
      loadBestiary,
      dismissBestiaryCompletion,
      dismissMilestoneToast,
      loadSets,
      equipSet,
      unequipSet,
      setVisibility,
      loadDecor,
      chooseDecorToPlace,
      cancelDecorPlacement,
      purchaseDecor,
      moveDecor,
      removeDecor,
      finaleConfig,
      finaleTriggered,
      finaleLoading,
      finaleJustTriggered,
      loadFinaleStatus,
      purchaseFinale,
      dismissFinaleReveal,
    }
  },
)
