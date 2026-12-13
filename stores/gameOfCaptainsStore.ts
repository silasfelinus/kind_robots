import {
  emptyAlienGuide,
  normalizeAlienGuide,
  nextAlienSighting,
  maySeeAlien,
  resolveAlienSighting,
  type AlienGuide,
  type AlienSighting,
  type AlienChoice,
} from '~/utils/gameOfCaptains/alienFieldGuide'
import {
  nextCollectorIncident,
  resolveCollectorIncident,
  collectorEcho,
  type CollectorIncident,
  type CollectorChoice,
  type CollectorEnding,
} from '~/utils/gameOfCaptains/alienMilestones'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import { mergeAlienGuides } from '~/utils/gameOfCaptains/alienAccountMerge'
import { usePlaybookRunReviewStore } from '~/stores/playbookRunReviewStore'
import { usePlaybookKitStore } from '~/stores/playbookKitStore'
import { kitStorageKey } from '~/utils/playbookKit/settings'
import { legacyCouchSettings } from '~/utils/gameOfCaptains/legacyPreferences'
import { useAchievementStore } from '~/stores/achievementStore'
import { useQuestStore } from '~/stores/questStore'
import {
  createBoundedVoyageBackup,
  createVoyageBackup,
  createVoyageBackupStager,
  mergeVoyageHistory,
  parseVoyageBackup,
  persistRestoredVoyage,
  type VoyageBackup,
} from '~/utils/gameOfCaptains/voyageBackup'
import {
  COMPLETED_VOYAGES_KEY,
  archiveCompletedVoyage,
  normalizeCompletedVoyages,
  type CompletedVoyage,
} from '~/utils/gameOfCaptains/completedVoyages'
import {
  NO_VOYAGE_FACTS,
  alienAchievements,
  redshirtAchievements,
  voyageDeedAchievements,
  voyageDeedFacts,
} from '~/utils/gameOfCaptains/achievements'
import {
  SPACE_COUCH_KIT_ID,
  spaceCouchKitUnlocks,
} from '~/utils/gameOfCaptains/kitUnlocks'
import {
  visitCasinoVenue,
  type CasinoChoice,
} from '~/utils/gameOfCaptains/solarCircuit'
import {
  chooseRomance as applyRomanceChoice,
  relationshipEpilogue,
  type RomanceChoiceId,
} from '~/utils/gameOfCaptains/romance'
import {
  chooseTrioStep,
  restoreTrioAdventure,
  trioEpilogue,
  trioKey,
  type TrioEndingIndex,
} from '~/utils/gameOfCaptains/trioAdventures'
import {
  startWorldTravel,
  arriveAtWorld,
  deployExpedition,
  leaveExpedition,
  hireRedshirt,
} from '~/utils/gameOfCaptains/expedition'
import {
  advanceCloneQuest,
  cloneEndingCoda,
  printClone,
  recordCloneMissions,
  type CloneChoice,
} from '~/utils/gameOfCaptains/cloneSaga'
import {
  learnRedshirtKnowledge,
  normalizeRedshirtKnowledge,
  type RedshirtKnowledge,
} from '~/utils/gameOfCaptains/redshirtKnowledge'
import {
  chooseCaptainInstinct,
  type CaptainInstinctChoice,
} from '~/utils/gameOfCaptains/captainInstincts'
import { playbookRunKey } from '~/utils/playbook/runReview'
import {
  resolveConsequence,
  applyConsequenceEpilogue,
} from '~/utils/gameOfCaptains/consequenceStories'
import type { StarAssessment } from '~/utils/gameOfCaptains/starSigns'
import {
  WILD_BREAK_ENDINGS,
  startWildBreakVoyage,
  type WildBreakRecord,
} from '~/utils/gameOfCaptains/wildBreak'
import type { CaptainOriginId } from '~/utils/gameOfCaptains/captainOrigins'
import {
  dispatchEpisodeBatch,
  drawEpisodeDeck,
  episodeDecksDone,
  episodeEndingCoda,
  type EpisodeAssignment,
  type EpisodeDeck,
  type EpisodeChoice,
} from '~/utils/gameOfCaptains/episodeConsole'
import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import {
  assignAwayTeam,
  configurePocketRoom,
  rechargeCouchShield,
  advanceVoyageDay,
  decidePolicy,
  finishVoyage,
  launchMission,
  nextDestination,
  requisitionSupplies,
  chooseMission,
  beginCrewDetour,
  stageCrewDetour,
  resolveCrewDetour,
  restoreVoyage,
  startVoyage,
  type CaptainId,
  type CrewId,
  type DetourApproach,
  type FinaleStrategy,
  type PolicyId,
  type PocketRoom,
  type VoyageRun,
} from '~/utils/gameOfCaptains/rules'

const QUEST_GAME = 'game-of-captains'
const SAVE_KEY = 'game-of-captains-voyage-v1'
const ALIEN_GUIDE_KEY = 'game-of-captains-alien-scrapbook-v1'
const ALIEN_GUIDE_OWNER_KEY = 'game-of-captains-alien-legacy-import-owner-v1'
const ALIEN_PENDING_PREFIX = 'game-of-captains-alien-pending-user-'
const KNOWLEDGE_KEY = 'game-of-captains-redshirt-knowledge-v1'
const PREFERENCES_KEY = 'game-of-captains-preferences-v1'
/** Wild break endings this browser has found, across every voyage. */
const WILD_BREAK_KEY = 'game-of-captains-wild-break-endings-v1'
const WILD_BREAK_IDS = new Set(WILD_BREAK_ENDINGS.map((ending) => ending.id))
type CouchPreferences = { largeText: boolean; reducedMotion: boolean }

export const useGameOfCaptainsStore = defineStore('gameOfCaptains', () => {
  const userStore = useUserStore()
  const quests = useQuestStore()
  const run = ref<VoyageRun | null>(null)
  const completedVoyages = ref<CompletedVoyage[]>([])
  const loaded = ref(false)
  const redshirtKnowledge = ref<RedshirtKnowledge>({})
  const wildBreakFound = ref<string[]>([])
  function recordWildBreakEnding(id: string) {
    if (!WILD_BREAK_IDS.has(id) || wildBreakFound.value.includes(id)) return
    wildBreakFound.value = [...wildBreakFound.value, id]
    try {
      localStorage.setItem(WILD_BREAK_KEY, JSON.stringify(wildBreakFound.value))
    } catch {
      // The ending still counts this session when storage is unavailable.
    }
  }
  const storageWarning = ref('')
  const backupMessage = ref('')
  const pendingBackup = ref<VoyageBackup | null>(null)
  const backupStager = createVoyageBackupStager()
  // Account copy is an explicit, revision-guarded backup. Never overwrite
  // a device's existing v1 save simply because the user signed in.
  const accountBackupStatus = ref<
    'guest' | 'idle' | 'loading' | 'ready' | 'pending'
  >(userStore.authenticatedUserId ? 'idle' : 'guest')
  const accountBackupMessage = ref('')
  const accountBackupBusy = ref(false)
  const accountBackupSnapshot = ref<VoyageBackup | null>(null)
  const accountBackupRevision = ref<number | null>(null)
  const accountBackupOwner = ref<number | null>(null)
  const accountBackupPreview = computed(() =>
    accountBackupSnapshot.value
      ? {
          voyage: !!accountBackupSnapshot.value.voyage,
          finished: accountBackupSnapshot.value.completedVoyages.length,
        }
      : null,
  )
  let accountBackupEpoch = 0
  let stagedAccountBackupOwner: number | null = null
  function resetAccountVoyageBackup() {
    backupStager.invalidate()
    accountBackupEpoch++
    accountBackupStatus.value = userStore.authenticatedUserId ? 'idle' : 'guest'
    accountBackupBusy.value = false
    accountBackupMessage.value = ''
    accountBackupSnapshot.value = null
    accountBackupRevision.value = null
    accountBackupOwner.value = null
    // An account switch must never import another person's pending cloud copy.
    if (stagedAccountBackupOwner !== null) {
      stagedAccountBackupOwner = null
      pendingBackup.value = null
    }
  }
  const backupPreview = computed(() =>
    pendingBackup.value
      ? {
          voyage: pendingBackup.value.voyage !== null,
          finished: pendingBackup.value.completedVoyages.length,
          quests: !!pendingBackup.value.quests,
        }
      : null,
  )
  const alienSyncStatus = ref<'guest' | 'loading' | 'synced' | 'pending'>(
    'guest',
  )
  const alienSyncWarning = ref('')
  let accountEpoch = 0
  let writer: Promise<void> | null = null
  let queuedSignature = ''
  let desiredRevision = 0
  let completedRevision = 0
  let completedArchiveDirty = false
  let legacyImportUserId: number | null = null
  // What the voyage had already earned at the last action, so the next action
  // awards only what it newly earned. load() restores a saved voyage with
  // `restoring` set, which resets the snapshot without awarding.
  let deedFacts = NO_VOYAGE_FACTS
  let restoring = false

  function award(...codes: string[]) {
    if (!codes.length) return
    const achievements = useAchievementStore()
    for (const code of codes) void achievements.rewardAchievementByCode(code)
  }

  const pendingGuideKey = (id: number): string => ALIEN_PENDING_PREFIX + id
  const readCachedGuide = (key: string): AlienGuide => {
    try {
      return normalizeAlienGuide(
        JSON.parse(localStorage.getItem(key) ?? 'null'),
      )
    } catch {
      return emptyAlienGuide()
    }
  }
  const hasAlienProgress = (guide: AlienGuide): boolean =>
    guide.discovered.length > 0 ||
    guide.attempted.length > 0 ||
    guide.milestoneSeen.length > 0

  function saveAlienGuideToAccount() {
    const id = userStore.authenticatedUserId
    if (!id) return
    const snapshot = JSON.stringify(alienGuide.value)
    if (snapshot === queuedSignature) return
    queuedSignature = snapshot
    desiredRevision++
    try {
      localStorage.setItem(pendingGuideKey(id), snapshot)
    } catch {
      alienSyncWarning.value = 'Browser recovery storage is unavailable.'
    }
    alienSyncStatus.value = 'pending'
    if (writer) return
    const epoch = accountEpoch
    const send = async () => {
      while (epoch === accountEpoch && completedRevision < desiredRevision) {
        const revision = desiredRevision
        const response = await performFetch<AlienGuide>(
          '/api/game-of-captains/guide',
          {
            method: 'POST',
            body: JSON.stringify(alienGuide.value),
          },
        )
        if (epoch !== accountEpoch || userStore.authenticatedUserId !== id)
          return
        if (!response.success || !response.data) {
          alienSyncStatus.value = 'pending'
          alienSyncWarning.value =
            'Scrapbook not yet synced. Local recovery is saved for your next visit.'
          return
        }
        alienGuide.value = mergeAlienGuides(response.data, alienGuide.value)
        completedRevision = revision
        alienSyncWarning.value = ''
        if (completedRevision === desiredRevision) {
          queuedSignature = JSON.stringify(alienGuide.value)
          alienSyncStatus.value = 'synced'
          try {
            localStorage.removeItem(pendingGuideKey(id))
            if (legacyImportUserId === id) {
              localStorage.removeItem(ALIEN_GUIDE_KEY)
              localStorage.setItem(ALIEN_GUIDE_OWNER_KEY, String(id))
              legacyImportUserId = null
            }
          } catch {
            // The server accepted the guide. Local cleanup is optional.
          }
        }
      }
    }
    const task = send()
      .catch(() => {
        if (epoch === accountEpoch) {
          alienSyncStatus.value = 'pending'
          alienSyncWarning.value =
            'Connection interrupted. Your account-scoped recovery copy remains available.'
        }
      })
      .finally(() => {
        if (writer === task) writer = null
      })
    writer = task
  }

  function retryAlienGuideSync() {
    if (!userStore.authenticatedUserId || alienSyncStatus.value === 'loading')
      return
    queuedSignature = ''
    saveAlienGuideToAccount()
  }

  async function syncAlienGuideAccount() {
    if (!loaded.value) return
    const epoch = ++accountEpoch
    alienSighting.value = null
    alienReport.value = null
    collectorIncident.value = null
    collectorReport.value = null
    alienArtwork.value = {}
    alienArtLoaded.value = false
    redshirtArtwork.value = {}
    redshirtArtLoaded.value = false
    onboardingArt.value = {}
    onboardingArtLoaded.value = false
    onboardingArtVerified.value = false
    artRefreshing.value = false
    artRefreshStatus.value = ''
    trioArtwork.value = {}
    loadedTrioArtwork.value = {}
    pendingTrioArtwork.value = {}
    const id = userStore.authenticatedUserId
    writer = null
    queuedSignature = ''
    desiredRevision = 0
    completedRevision = 0
    legacyImportUserId = null
    alienSyncWarning.value = ''
    if (!id) {
      alienGuide.value = readCachedGuide(ALIEN_GUIDE_KEY)
      alienSyncStatus.value = 'guest'
      return
    }
    alienGuide.value = emptyAlienGuide()
    alienSyncStatus.value = 'loading'
    const pending = readCachedGuide(pendingGuideKey(id))
    const owner = localStorage.getItem(ALIEN_GUIDE_OWNER_KEY)
    const legacy =
      owner === null || owner === String(id)
        ? readCachedGuide(ALIEN_GUIDE_KEY)
        : emptyAlienGuide()
    if (hasAlienProgress(legacy)) {
      legacyImportUserId = id
      if (owner === null) {
        try {
          localStorage.setItem(ALIEN_GUIDE_OWNER_KEY, String(id))
        } catch {
          alienSyncWarning.value =
            'Legacy scrapbook ownership could not be cached on this device.'
        }
      }
    }
    const response = await performFetch<AlienGuide>(
      '/api/game-of-captains/guide',
    )
    if (epoch !== accountEpoch || userStore.authenticatedUserId !== id) return
    const remote =
      response.success && response.data
        ? normalizeAlienGuide(response.data)
        : emptyAlienGuide()
    alienGuide.value = mergeAlienGuides(
      mergeAlienGuides(remote, pending),
      mergeAlienGuides(legacy, alienGuide.value),
    )
    if (!response.success) {
      alienSyncWarning.value =
        'Account guide could not be read; changes will be merged when the server is available.'
    }
    queuedSignature = JSON.stringify(remote)
    alienSyncStatus.value = 'pending'
    saveAlienGuideToAccount()
    if (
      response.success &&
      response.data &&
      JSON.stringify(remote) === JSON.stringify(alienGuide.value)
    ) {
      // A no-op save is unnecessary; the server already has this guide.
      alienSyncStatus.value = 'synced'
    }
  }
  watch(
    () => userStore.authenticatedUserId,
    () => {
      resetAccountVoyageBackup()
      if (!loaded.value) return
      void syncAlienGuideAccount()
      void loadAlienArtwork()
      void loadRedshirtArtwork()
      void loadOnboardingArt()
      if (run.value) void loadTrioArtwork(trioKey(run.value.crew))
    },
  )
  const alienGuide = ref<AlienGuide>(emptyAlienGuide())
  const alienSighting = ref<AlienSighting | null>(null)
  const alienReport = ref<{
    text: string
    speciesId: string
    recorded: boolean
  } | null>(null)
  const collectorIncident = ref<CollectorIncident | null>(null)
  const collectorReport = ref<{
    at: number
    ending: CollectorEnding
    text: string
  } | null>(null)
  const pendingCollectorIncident = computed(() =>
    nextCollectorIncident(alienGuide.value),
  )
  function openCollectorIncident() {
    if (
      !pendingCollectorIncident.value ||
      collectorIncident.value ||
      collectorReport.value ||
      alienSighting.value ||
      alienReport.value
    )
      return
    collectorIncident.value = pendingCollectorIncident.value
  }
  function chooseCollectorAction(choice: CollectorChoice) {
    const incident = collectorIncident.value
    if (!incident) return
    const result = resolveCollectorIncident(
      alienGuide.value,
      incident.at,
      choice,
    )
    if (!result) return
    alienGuide.value = result.guide
    collectorReport.value = {
      at: incident.at,
      ending: result.ending,
      text: result.text,
    }
    collectorIncident.value = null
    if (run.value) {
      run.value = {
        ...run.value,
        log: [
          ...run.value.log,
          `Ship day ${run.value.day ?? run.value.chapter}: The Couch Natural History Society recorded ${incident.title}. ${result.text}`,
        ],
      }
    }
    persist()
  }
  function dismissCollectorIncident() {
    collectorIncident.value = null
    collectorReport.value = null
  }
  const alienEncounterAvailable = computed(
    () =>
      (alienSyncStatus.value !== 'loading' || !userStore.authenticatedUserId) &&
      maySeeAlien(run.value, alienGuide.value),
  )
  function lookForAlien() {
    if (!run.value || !alienEncounterAvailable.value) return
    alienReport.value = null
    const sighting = nextAlienSighting(run.value, alienGuide.value)
    const echo = collectorEcho(alienGuide.value)
    alienSighting.value =
      sighting && echo
        ? {
            ...sighting,
            scene: sighting.scene + ' The local radio adds: ' + echo,
          }
        : sighting
  }
  function chooseAlienAction(choice: AlienChoice) {
    const sighting = alienSighting.value
    if (!sighting) return
    const outcome = resolveAlienSighting(alienGuide.value, sighting, choice)
    const discoveredBefore = alienGuide.value.discovered.length
    alienGuide.value = outcome.guide
    award(
      ...alienAchievements(
        discoveredBefore,
        alienGuide.value.discovered.length,
      ),
    )
    if (run.value) {
      run.value = {
        ...run.value,
        log: [
          ...run.value.log,
          `Ship day ${run.value.day ?? run.value.chapter}: Alien field encounter with ${sighting.species.name}. ${outcome.text}`,
        ],
      }
    }
    alienReport.value = {
      text: outcome.text,
      speciesId: sighting.species.id,
      recorded: outcome.recorded,
    }
    alienSighting.value = null
    quests.record(QUEST_GAME, 'alien-contact')
    persist()
  }
  function dismissAlienEncounter() {
    const discovered = alienReport.value?.recorded === true
    alienSighting.value = null
    alienReport.value = null
    if (discovered) openCollectorIncident()
  }

  const alienArtwork = ref<Record<string, string>>({})
  const alienArtLoaded = ref(false)
  const artRefreshing = ref(false)
  const artRefreshStatus = ref('')
  async function loadAlienArtwork() {
    if (alienArtLoaded.value) return
    const epoch = accountEpoch
    try {
      const response = await performFetch<Record<string, string>>(
        '/api/game-of-captains/alien-art',
      )
      if (epoch === accountEpoch && response.success && response.data) {
        alienArtwork.value = response.data
        alienArtLoaded.value = true
      }
    } catch {
      // A failed request is retryable, not a completed art inventory.
    }
  }
  const redshirtArtwork = ref<Record<string, string>>({})
  const redshirtArtLoaded = ref(false)
  async function loadRedshirtArtwork() {
    if (redshirtArtLoaded.value) return
    const epoch = accountEpoch
    try {
      const response = await performFetch<Record<string, string>>(
        '/api/game-of-captains/redshirt-art',
      )
      if (epoch === accountEpoch && response.success && response.data) {
        redshirtArtwork.value = response.data
        redshirtArtLoaded.value = true
      }
    } catch {
      // Keep the last verified artwork and permit a manual retry.
    }
  }
  const seenCastIntros = ref<string[]>([])
  function castIntroSeen(subject: string) {
    return seenCastIntros.value.includes(subject)
  }
  function markCastIntroSeen(subject: string) {
    if (!castIntroSeen(subject))
      seenCastIntros.value = [...seenCastIntros.value, subject]
  }
  const onboardingArt = ref<Record<string, string>>({})
  const onboardingArtLoaded = ref(false)
  const onboardingArtVerified = ref(false)
  const trioArtwork = ref<Record<string, string>>({})
  const loadedTrioArtwork = ref<Record<string, boolean>>({})
  const pendingTrioArtwork = ref<Record<string, boolean>>({})
  async function loadTrioArtwork(trio: string): Promise<boolean> {
    if (
      !/^[a-z]+-[a-z]+-[a-z]+$/.test(trio) ||
      loadedTrioArtwork.value[trio] ||
      pendingTrioArtwork.value[trio]
    )
      return false
    const epoch = accountEpoch
    pendingTrioArtwork.value[trio] = true
    try {
      const response = await performFetch<Record<string, string>>(
        '/api/game-of-captains/trio-art?trio=' + encodeURIComponent(trio),
      )
      if (epoch === accountEpoch && response.success && response.data) {
        trioArtwork.value = { ...trioArtwork.value, ...response.data }
        loadedTrioArtwork.value[trio] = true
        return true
      }
    } catch {
      // Portrait fallbacks remain available. A failed request may retry.
      return false
    } finally {
      if (epoch === accountEpoch) pendingTrioArtwork.value[trio] = false
    }
    return false
  }
  async function loadOnboardingArt() {
    if (onboardingArtVerified.value) return
    const epoch = accountEpoch
    try {
      const response = await performFetch<Record<string, string>>(
        '/api/game-of-captains/onboarding-art',
      )
      if (epoch === accountEpoch && response.success && response.data) {
        onboardingArt.value = response.data
        onboardingArtVerified.value = true
      }
    } catch {
      // Keep the image fallback while permitting a later retry.
    } finally {
      // Onboarding art readiness means the request settled, not that all
      // rendered images exist. A failed request must not freeze the UI.
      if (epoch === accountEpoch) onboardingArtLoaded.value = true
    }
  }
  async function refreshArtwork() {
    if (artRefreshing.value) return
    const epoch = accountEpoch
    artRefreshing.value = true
    artRefreshStatus.value = ''
    alienArtLoaded.value = false
    redshirtArtLoaded.value = false
    onboardingArtVerified.value = false
    loadedTrioArtwork.value = {}
    try {
      const results = await Promise.all([
        loadAlienArtwork(),
        loadRedshirtArtwork(),
        loadOnboardingArt(),
        ...(run.value ? [loadTrioArtwork(trioKey(run.value.crew))] : []),
      ])
      if (epoch !== accountEpoch) return
      artRefreshStatus.value =
        results.every((result) => result !== false) &&
        alienArtLoaded.value &&
        redshirtArtLoaded.value &&
        onboardingArtVerified.value
          ? 'Paintings refreshed. Unapproved and unavailable art still uses placeholders.'
          : 'Some paintings could not be checked. Your saved voyage is safe; try again.'
    } finally {
      if (epoch === accountEpoch) artRefreshing.value = false
    }
  }
  // The title, opening reel and voyage UI all read the Playbook Kit settings.
  // Keep this read-only compatibility shape for existing component props.
  const kit = usePlaybookKitStore()
  const preferences = computed<CouchPreferences>(() => ({
    largeText: kit.settings.textSize !== 'comfortable',
    reducedMotion: kit.settings.motion === 'reduced',
  }))
  const saved = computed(() => !!run.value)

  /** Feeds the Playbook Kit scrapbook from the saved run (its own save key). */
  function recordKitUnlocks() {
    try {
      const kit = usePlaybookKitStore()
      if (kit.game !== SPACE_COUCH_KIT_ID) kit.open(SPACE_COUCH_KIT_ID)
      const earned = spaceCouchKitUnlocks(run.value)
      for (const id of earned.moments) kit.unlock('moments', id)
      for (const id of earned.reveals) kit.unlock('reveals', id)
      for (const id of earned.endings) kit.unlock('endings', id)
    } catch {
      // The scrapbook is a bonus; it can never block saving the voyage.
    }
  }
  /** Awards what the action that just persisted newly earned. */
  function awardDeeds(namesBefore: number) {
    const facts = voyageDeedFacts(run.value)
    let kitEndings = 0
    try {
      kitEndings = Object.keys(usePlaybookKitStore().progress.endings).length
    } catch {
      // Without the scrapbook, Anthology waits for the next ending.
    }
    award(
      ...voyageDeedAchievements(deedFacts, facts, kitEndings),
      ...redshirtAchievements(
        namesBefore,
        Object.keys(redshirtKnowledge.value).length,
      ),
    )
    deedFacts = facts
  }
  function persist() {
    recordKitUnlocks()
    const nextCompletedVoyages = archiveCompletedVoyage(
      completedVoyages.value,
      run.value,
      Date.now(),
    )
    if (nextCompletedVoyages !== completedVoyages.value) {
      completedVoyages.value = nextCompletedVoyages
      completedArchiveDirty = true
    }
    const namesBefore = Object.keys(redshirtKnowledge.value).length
    try {
      if (run.value) {
        redshirtKnowledge.value = learnRedshirtKnowledge(
          run.value,
          redshirtKnowledge.value,
        )
        localStorage.setItem(SAVE_KEY, JSON.stringify(run.value))
      } else {
        localStorage.removeItem(SAVE_KEY)
      }
      localStorage.setItem(
        KNOWLEDGE_KEY,
        JSON.stringify(redshirtKnowledge.value),
      )
      if (completedArchiveDirty) {
        localStorage.setItem(
          COMPLETED_VOYAGES_KEY,
          JSON.stringify(completedVoyages.value),
        )
        completedArchiveDirty = false
      }
      if (userStore.authenticatedUserId) {
        if (
          alienSyncStatus.value === 'synced' ||
          alienSyncStatus.value === 'pending'
        )
          saveAlienGuideToAccount()
        else
          localStorage.setItem(
            pendingGuideKey(userStore.authenticatedUserId),
            JSON.stringify(alienGuide.value),
          )
      } else {
        localStorage.setItem(ALIEN_GUIDE_KEY, JSON.stringify(alienGuide.value))
      }
      storageWarning.value = ''
    } catch {
      storageWarning.value =
        'Local saves are blocked by your browser. Keep this tab open to finish your voyage.'
    }
    if (restoring) deedFacts = voyageDeedFacts(run.value)
    else awardDeeds(namesBefore)
  }
  function load() {
    if (loaded.value) return
    loaded.value = true
    try {
      // Kit is the single source of settings. Migrate the old flags only if
      // no Kit save exists, so explicit newer choices always take precedence.
      if (kit.game !== SPACE_COUCH_KIT_ID) kit.open(SPACE_COUCH_KIT_ID)
      try {
        if (localStorage.getItem(kitStorageKey(SPACE_COUCH_KIT_ID)) === null) {
          const legacyText = localStorage.getItem(PREFERENCES_KEY)
          if (legacyText) {
            const legacy = legacyCouchSettings(JSON.parse(legacyText))
            if (legacy.textSize) kit.setSetting('textSize', legacy.textSize)
            if (legacy.motion) kit.setSetting('motion', legacy.motion)
          }
        }
      } catch {
        // Unreadable legacy preferences must not damage a Kit or voyage save.
      }
      try {
        redshirtKnowledge.value = normalizeRedshirtKnowledge(
          JSON.parse(localStorage.getItem(KNOWLEDGE_KEY) ?? '{}'),
        )
      } catch {
        // A damaged knowledge cache cannot invalidate an otherwise valid voyage.
        redshirtKnowledge.value = {}
      }
      try {
        const found = JSON.parse(localStorage.getItem(WILD_BREAK_KEY) ?? '[]')
        wildBreakFound.value = Array.isArray(found)
          ? [...new Set(found)].filter(
              (id): id is string =>
                typeof id === 'string' && WILD_BREAK_IDS.has(id),
            )
          : []
      } catch {
        wildBreakFound.value = []
      }
      alienGuide.value = userStore.authenticatedUserId
        ? emptyAlienGuide()
        : readCachedGuide(ALIEN_GUIDE_KEY)
      try {
        completedVoyages.value = normalizeCompletedVoyages(
          JSON.parse(localStorage.getItem(COMPLETED_VOYAGES_KEY) ?? '[]'),
        )
      } catch {
        completedVoyages.value = []
      }
      const raw = localStorage.getItem(SAVE_KEY)
      run.value = restoreTrioAdventure(
        restoreVoyage(raw ? JSON.parse(raw) : null),
      )
      deedFacts = voyageDeedFacts(run.value)
      restoring = true
      if (run.value) persist()
      restoring = false
      void syncAlienGuideAccount()
    } catch {
      restoring = false
      run.value = null
      storageWarning.value =
        'Previous voyage could not be loaded. You can begin a new one.'
    }
  }
  function begin(
    captain: CaptainId,
    crew: CrewId[],
    assessment?: StarAssessment,
    origin?: CaptainOriginId,
    wildBreak?: WildBreakRecord,
  ) {
    const started = startVoyage(captain, crew, Date.now(), assessment, origin)
    run.value =
      wildBreak && !assessment
        ? startWildBreakVoyage(started, wildBreak)
        : started
    usePlaybookRunReviewStore().begin(
      'game-of-captains',
      playbookRunKey(run.value),
    )
    persist()
    quests.record(QUEST_GAME, 'voyage-started')
    award('game-of-captains-launch')
  }
  function assign(crew: CrewId[]) {
    if (!run.value) return
    run.value = assignAwayTeam(run.value, crew)
    persist()
  }
  function chartMission(missionId: string) {
    if (!run.value) return
    run.value = chooseMission(run.value, missionId)
    persist()
  }
  function travel() {
    if (!run.value) return
    run.value = startWorldTravel(run.value)
    persist()
  }
  function arrive() {
    if (!run.value) return
    run.value = arriveAtWorld(run.value)
    persist()
  }
  function deploy(encounterId: string, lead: string) {
    if (!run.value) return
    const before = run.value
    run.value = recordCloneMissions(
      before,
      deployExpedition(before, encounterId, lead),
    )
    persist()
  }
  function deployBatch(assignments: EpisodeAssignment[]) {
    if (!run.value) return
    const before = run.value
    run.value = recordCloneMissions(
      before,
      dispatchEpisodeBatch(before, assignments),
    )
    persist()
  }
  function drawDailyDeck(
    deck: EpisodeDeck,
    choice: EpisodeChoice,
    cast: string[],
  ) {
    if (!run.value) return
    run.value = drawEpisodeDeck(run.value, deck, choice, cast)
    persist()
  }
  function cloneAdvance(choice: CloneChoice) {
    if (!run.value) return
    run.value = advanceCloneQuest(run.value, choice)
    persist()
  }
  function clonePrint(id: string) {
    if (!run.value) return
    run.value = printClone(run.value, id)
    persist()
  }
  function endExpedition() {
    if (!run.value || !episodeDecksDone(run.value)) return
    run.value = leaveExpedition(run.value)
    persist()
  }
  function hire() {
    if (!run.value) return
    run.value = hireRedshirt(run.value)
    persist()
  }
  function visitVenue(venue: 'bar' | 'casino', choice: CasinoChoice) {
    if (!run.value) return
    run.value = visitCasinoVenue(run.value, venue, choice)
    persist()
  }
  function captainAction(choice: CaptainInstinctChoice) {
    if (!run.value) return
    run.value = chooseCaptainInstinct(run.value, choice)
    persist()
  }
  function chooseRoom(room: PocketRoom | null) {
    if (!run.value) return
    run.value = configurePocketRoom(run.value, room)
    persist()
  }
  function rechargeShield() {
    if (!run.value) return
    run.value = rechargeCouchShield(run.value)
    persist()
  }
  function launch() {
    if (!run.value) return
    const before = run.value
    run.value = launchMission(before)
    if (before.phase === 'briefing' && run.value.phase === 'transit')
      quests.record(QUEST_GAME, 'mission-launched')
    persist()
  }
  function advanceDay() {
    if (!run.value) return
    run.value = advanceVoyageDay(run.value)
    persist()
  }
  function decide(policy: PolicyId) {
    if (!run.value) return
    const before = run.value
    run.value = decidePolicy(before, policy)
    if (before.phase === 'decision' && run.value.phase === 'debrief')
      quests.record(QUEST_GAME, 'ethical-order')
    persist()
  }
  function decideConsequence(choiceId: string) {
    if (!run.value) return
    run.value = resolveConsequence(run.value, choiceId)
    persist()
  }
  function requisition() {
    if (!run.value) return
    run.value = requisitionSupplies(run.value)
    persist()
  }
  function next() {
    if (!run.value) return
    run.value = nextDestination(run.value)
    persist()
  }
  function chooseRomance(choice: RomanceChoiceId) {
    if (!run.value) return
    run.value = applyRomanceChoice(run.value, choice)
    persist()
  }
  function chooseTrio(option: TrioEndingIndex) {
    if (!run.value) return
    run.value = chooseTrioStep(run.value, option)
    persist()
  }
  function detour(crewId: CrewId) {
    if (!run.value) return
    run.value = beginCrewDetour(run.value, crewId)
    persist()
  }
  function planDetour(approach: DetourApproach) {
    if (!run.value) return
    run.value = stageCrewDetour(run.value, approach)
    persist()
  }
  function resolveDetour(approach: DetourApproach) {
    if (!run.value) return
    run.value = resolveCrewDetour(run.value, approach)
    persist()
  }
  function finish(strategy: FinaleStrategy) {
    if (!run.value) return
    const before = run.value
    run.value = applyConsequenceEpilogue(
      cloneEndingCoda(
        episodeEndingCoda(
          trioEpilogue(relationshipEpilogue(finishVoyage(run.value, strategy))),
        ),
      ),
    )
    if (before.phase === 'finale' && run.value.phase === 'ending')
      quests.record(QUEST_GAME, 'voyage-finished')
    persist()
  }
  function restart() {
    run.value = null
    persist()
  }
  async function checkAccountVoyageBackup(): Promise<boolean> {
    const owner = userStore.authenticatedUserId
    if (!owner) {
      accountBackupMessage.value = 'Sign in to check your account copy.'
      accountBackupStatus.value = 'guest'
      return false
    }
    const epoch = ++accountBackupEpoch
    accountBackupBusy.value = true
    accountBackupStatus.value = 'loading'
    accountBackupMessage.value = ''
    try {
      const response = await performFetch<{
        save: VoyageBackup
        revision: number
        updatedAt: string
      } | null>('/api/game-of-captains/voyage-save')
      if (
        epoch !== accountBackupEpoch ||
        userStore.authenticatedUserId !== owner
      )
        return false
      if (!response.success)
        throw new Error(response.message || 'Could not read your account copy.')
      const remote = response.data
      accountBackupSnapshot.value = remote
        ? parseVoyageBackup(JSON.stringify(remote.save))
        : null
      accountBackupRevision.value = remote?.revision ?? null
      accountBackupOwner.value = owner
      accountBackupStatus.value = 'ready'
      accountBackupMessage.value = remote
        ? 'Account backup loaded. Choose whether to restore it or replace it with this device.'
        : 'No account backup exists yet. Your device voyage is unchanged.'
      return true
    } catch (error) {
      if (
        epoch === accountBackupEpoch &&
        userStore.authenticatedUserId === owner
      ) {
        accountBackupStatus.value = 'pending'
        accountBackupMessage.value =
          error instanceof Error
            ? error.message
            : 'Could not read the account backup.'
      }
      return false
    } finally {
      if (epoch === accountBackupEpoch) accountBackupBusy.value = false
    }
  }

  async function saveVoyageBackupToAccount(): Promise<boolean> {
    const owner = userStore.authenticatedUserId
    if (
      !owner ||
      accountBackupOwner.value !== owner ||
      accountBackupStatus.value !== 'ready' ||
      accountBackupBusy.value
    ) {
      accountBackupMessage.value =
        'Check your signed-in account copy before saving. Nothing was overwritten.'
      return false
    }
    if (!loaded.value) load()
    if (!run.value && !completedVoyages.value.length) {
      accountBackupMessage.value =
        'There is no voyage or finished history to save.'
      return false
    }
    const epoch = ++accountBackupEpoch
    accountBackupBusy.value = true
    try {
      const save = parseVoyageBackup(
        createVoyageBackup(
          run.value,
          completedVoyages.value,
          new Date(),
          quests.snapshot(QUEST_GAME),
        ),
      )
      const response = await performFetch<{ revision: number }>(
        '/api/game-of-captains/voyage-save',
        {
          method: 'PUT',
          body: JSON.stringify({
            save,
            expectedRevision: accountBackupRevision.value,
          }),
        },
      )
      if (
        epoch !== accountBackupEpoch ||
        userStore.authenticatedUserId !== owner
      )
        return false
      if (!response.success || !response.data)
        throw new Error(
          response.message ||
            'Account backup changed or could not be saved. Check it again before retrying.',
        )
      accountBackupSnapshot.value = save
      accountBackupRevision.value = response.data.revision
      accountBackupStatus.value = 'ready'
      accountBackupMessage.value =
        'Device voyage and finished-run history saved to this account.'
      return true
    } catch (error) {
      if (
        epoch === accountBackupEpoch &&
        userStore.authenticatedUserId === owner
      ) {
        // A stale revision must trigger a fresh GET before another PUT.
        accountBackupStatus.value = 'pending'
        accountBackupMessage.value =
          (error instanceof Error ? error.message : 'Account save failed.') +
          ' Check account copy before trying again. Your device save is safe.'
      }
      return false
    } finally {
      if (epoch === accountBackupEpoch) accountBackupBusy.value = false
    }
  }

  function stageAccountVoyageBackup(): boolean {
    const owner = userStore.authenticatedUserId
    if (
      !owner ||
      owner !== accountBackupOwner.value ||
      accountBackupStatus.value !== 'ready' ||
      !accountBackupSnapshot.value
    ) {
      accountBackupMessage.value =
        'Check the account copy again before restoring it.'
      return false
    }
    backupStager.invalidate()
    pendingBackup.value = parseVoyageBackup(
      JSON.stringify(accountBackupSnapshot.value),
    )
    stagedAccountBackupOwner = owner
    backupMessage.value =
      'Account copy staged. Confirm below before replacing any active voyage.'
    return true
  }

  function downloadVoyageBackup() {
    if (!loaded.value) load()
    let file: string
    try {
      file = createBoundedVoyageBackup(
        run.value,
        completedVoyages.value,
        quests.snapshot(QUEST_GAME),
      )
    } catch {
      backupMessage.value =
        'Voyage history exceeds the 8 MB portable-backup limit. Nothing was downloaded.'
      return
    }
    const url = URL.createObjectURL(
      new Blob([file], { type: 'application/json' }),
    )
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `space-couch-voyage-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 0)
    backupMessage.value = 'Voyage backup downloaded to this device.'
  }
  async function stageVoyageBackup(file: File) {
    stagedAccountBackupOwner = null
    pendingBackup.value = null
    backupMessage.value = ''
    try {
      const selected = await backupStager.read(file)
      if (selected) pendingBackup.value = selected
    } catch (error) {
      backupMessage.value =
        error instanceof Error ? error.message : 'Backup could not be read.'
    }
  }
  function cancelVoyageBackup() {
    backupStager.invalidate()
    stagedAccountBackupOwner = null
    pendingBackup.value = null
    backupMessage.value = ''
  }
  function applyVoyageBackup(): boolean {
    const imported = pendingBackup.value
    if (!imported) return false
    if (
      stagedAccountBackupOwner !== null &&
      stagedAccountBackupOwner !== userStore.authenticatedUserId
    ) {
      cancelVoyageBackup()
      backupMessage.value =
        'The account changed. Check the new account before restoring a voyage.'
      return false
    }
    if (!loaded.value) load()
    const nextRun = imported.voyage
      ? restoreTrioAdventure(imported.voyage)
      : run.value
    const nextHistory = mergeVoyageHistory(
      completedVoyages.value,
      imported.completedVoyages,
    )
    const written = persistRestoredVoyage(
      localStorage,
      { archive: COMPLETED_VOYAGES_KEY, active: SAVE_KEY },
      nextHistory,
      imported.voyage ? nextRun : null,
    )
    if (!written.ok) {
      backupMessage.value = written.rollbackFailed
        ? 'Storage failed and rollback could not be confirmed. Your current voyage remains open; download a backup before reloading.'
        : 'Browser storage could not save this backup. Your current voyage remains open.'
      return false
    }
    if (imported.quests) quests.restore(QUEST_GAME, imported.quests)
    run.value = nextRun
    completedVoyages.value = nextHistory
    completedArchiveDirty = false
    if (imported.voyage && nextRun) {
      usePlaybookRunReviewStore().begin(
        'game-of-captains',
        playbookRunKey(nextRun),
      )
    }
    restoring = true
    try {
      persist()
    } finally {
      restoring = false
    }
    backupStager.invalidate()
    stagedAccountBackupOwner = null
    pendingBackup.value = null
    backupMessage.value =
      'Backup imported. Finished voyages were merged with this device.'
    return true
  }
  return {
    run,
    completedVoyages,
    loaded,
    redshirtKnowledge,
    wildBreakFound,
    recordWildBreakEnding,
    alienGuide,
    alienSyncStatus,
    alienSyncWarning,
    syncAlienGuideAccount,
    retryAlienGuideSync,
    collectorIncident,
    collectorReport,
    pendingCollectorIncident,
    openCollectorIncident,
    chooseCollectorAction,
    dismissCollectorIncident,
    alienArtwork,
    loadAlienArtwork,
    alienSighting,
    alienReport,
    alienEncounterAvailable,
    lookForAlien,
    chooseAlienAction,
    dismissAlienEncounter,
    saved,
    storageWarning,
    backupMessage,
    backupPreview,
    accountBackupStatus,
    accountBackupMessage,
    accountBackupBusy,
    accountBackupPreview,
    checkAccountVoyageBackup,
    saveVoyageBackupToAccount,
    stageAccountVoyageBackup,
    downloadVoyageBackup,
    stageVoyageBackup,
    cancelVoyageBackup,
    applyVoyageBackup,
    redshirtArtwork,
    loadRedshirtArtwork,
    seenCastIntros,
    castIntroSeen,
    markCastIntroSeen,
    onboardingArt,
    onboardingArtLoaded,
    loadOnboardingArt,
    artRefreshing,
    artRefreshStatus,
    refreshArtwork,
    trioArtwork,
    loadTrioArtwork,
    preferences,
    load,
    begin,
    assign,
    chooseRoom,
    captainAction,
    chartMission,
    travel,
    arrive,
    deploy,
    deployBatch,
    drawDailyDeck,
    cloneAdvance,
    clonePrint,
    endExpedition,
    hire,
    visitVenue,
    rechargeShield,
    launch,
    advanceDay,
    decide,
    decideConsequence,
    requisition,
    next,
    chooseRomance,
    chooseTrio,
    detour,
    planDetour,
    resolveDetour,
    finish,
    restart,
  }
})
