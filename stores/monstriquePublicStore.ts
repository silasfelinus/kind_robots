import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { usePlaybookKitStore } from '~/stores/playbookKitStore'
import { useAchievementStore } from '~/stores/achievementStore'
import { useUserStore } from '~/stores/userStore'
import { performFetch } from '~/stores/utils'
import {
  actionForAudience,
  travelForAudience,
  type MonstriqueAudience,
} from '~/utils/monstressConvention/edition'
import {
  beginNextChapter,
  newCase,
  newChapterFive,
  newChapterSix,
  newChapterFour,
  newChapterThree,
  newChapterTwo,
  restoreCase,
  switchInvestigator,
  trimTranscript,
  type CaseAction,
  type CaseResult,
  type CaseState,
  type RoomId,
} from '~/utils/monstressConvention/prologue'
import { travelRoute } from '~/utils/monstressConvention/navigation'
import { sideKeepsakes } from '~/utils/monstressConvention/romance'
import { ledgerKeepsakes } from '~/utils/monstressConvention/scrapbookLedger'
import {
  chooseSync,
  mergeAccountRuns,
  mergeKitProgress,
  parseAccountSave,
  type MonstriqueAccountSave,
} from '~/utils/monstressConvention/accountSave'
import {
  achievementsFor,
  MONSTRIQUE_ENDINGS,
} from '~/utils/monstressConvention/achievements'
import {
  cutsceneTriggeredBy,
  type Cutscene,
} from '~/utils/monstrique/cutscenes'
import {
  nextCaseSeed,
  parseRuns,
  recordRun,
  type CaseRun,
} from '~/utils/monstressConvention/runHistory'
import { CHAPTER_TWO_OPENERS } from '~/utils/monstressConvention/chapterTwo'
import { CHAPTER_THREE_OPENERS } from '~/utils/monstressConvention/chapterThree'
import { CHAPTER_FOUR_OPENERS } from '~/utils/monstressConvention/chapterFour'
import { CHAPTER_FIVE_OPENERS } from '~/utils/monstressConvention/chapterFive'
import { CHAPTER_SIX_OPENERS } from '~/utils/monstressConvention/chapterSix'
import { MONSTRIQUE_QUESTS } from '~/utils/quests/books/monstrique'
import { claimQuest } from '~/utils/quests/engine'
import type { QuestState } from '~/utils/quests/types'
import {
  applyMonstriqueQuestAction,
  mergeMonstriqueQuests,
  readMonstriqueQuests,
} from '~/utils/monstressConvention/questProgress'

export const useMonstriquePublicStore = defineStore('monstriquePublic', () => {
  const user = useUserStore()
  const kit = usePlaybookKitStore()
  const generalState = ref<CaseState>(newCase())
  const matureState = ref<CaseState>(newCase())
  const generalSaved = ref(false)
  const matureSaved = ref(false)
  const editionQuests = ref<Record<MonstriqueAudience, QuestState>>({
    general: readMonstriqueQuests(null, new Date()),
    mature: readMonstriqueQuests(null, new Date()),
  })
  const generalRuns = ref<CaseRun[]>([])
  const matureRuns = ref<CaseRun[]>([])
  const runsUnreadable: Record<MonstriqueAudience, boolean> = {
    general: false,
    mature: false,
  }
  const adultVerified = ref(false)
  const verifiedUserId = ref<number | null>(null)
  let verifiedToken: string | undefined
  const loadedAccount = ref<string | number | null>(null)
  const checking = ref(false)
  const feedback = ref('')
  const storageWarning = ref('')
  const activeCutscene = ref<Cutscene | null>(null)
  const matureSplash = ref<{ wide: string; tall: string } | null>(null)
  /** Mature cutscene panel paths by shot id, from the gated route only. */
  const matureCutscenePanels = ref<Record<string, string>>({})
  let accessRequest = 0
  let splashRequest = 0
  let panelRequest = 0
  const accountStatus = ref<'local' | 'checking' | 'synced' | 'offline'>(
    'local',
  )
  const revisions: Record<MonstriqueAudience, number | null | undefined> = {
    general: undefined,
    mature: undefined,
  }
  const syncRequests: Record<MonstriqueAudience, number> = {
    general: 0,
    mature: 0,
  }
  const saveTimers: Partial<
    Record<MonstriqueAudience, ReturnType<typeof setTimeout>>
  > = {}
  let accountWrites: Promise<void> = Promise.resolve()

  const accountId = computed(() =>
    user.isLoggedIn ? (user.user?.id ?? 'guest') : 'guest',
  )
  const audience = computed<MonstriqueAudience>(() =>
    user.isLoggedIn &&
    user.showMature &&
    !user.isMaturityRestricted &&
    adultVerified.value &&
    verifiedUserId.value === user.user?.id &&
    verifiedToken === user.token
      ? 'mature'
      : 'general',
  )
  const state = computed(() =>
    audience.value === 'mature' ? matureState.value : generalState.value,
  )
  const questProgress = computed(() => editionQuests.value[audience.value])
  const hasSavedCase = computed(() =>
    audience.value === 'mature' ? matureSaved.value : generalSaved.value,
  )
  const runs = computed(() =>
    audience.value === 'mature' ? matureRuns.value : generalRuns.value,
  )
  /** A case file already holds a Chapter One lead, so Chapter Two can open. */
  const chapterTwoUnlocked = computed(() =>
    runs.value.some((run) => CHAPTER_TWO_OPENERS.includes(run.ending)),
  )
  /** A case file holds a filed Chapter Two, so Chapter Three can open. */
  const chapterThreeUnlocked = computed(() =>
    runs.value.some((run) => CHAPTER_THREE_OPENERS.includes(run.ending)),
  )
  /** A case file holds a filed Chapter Three, so Chapter Four can open. */
  const chapterFourUnlocked = computed(() =>
    runs.value.some((run) => CHAPTER_FOUR_OPENERS.includes(run.ending)),
  )
  /** A case file holds a filed Chapter Four, so Chapter Five can open. */
  const chapterFiveUnlocked = computed(() =>
    runs.value.some((run) => CHAPTER_FIVE_OPENERS.includes(run.ending)),
  )
  /** A case file holds a filed Chapter Five, so the finale can open. */
  const chapterSixUnlocked = computed(() =>
    runs.value.some((run) => CHAPTER_SIX_OPENERS.includes(run.ending)),
  )
  const currentLine = computed(
    () =>
      feedback.value ||
      state.value.transcript[state.value.transcript.length - 1] ||
      '',
  )

  function key(mode: MonstriqueAudience): string {
    return 'kr-monstrique-' + mode + '-v1-' + accountId.value
  }

  function savedAtKey(mode: MonstriqueAudience): string {
    return key(mode) + '-saved-at'
  }

  function questKey(mode: MonstriqueAudience): string {
    return key(mode) + '-quests'
  }

  function keepQuestProgress(
    mode: MonstriqueAudience,
    progress: QuestState,
  ): void {
    editionQuests.value[mode] = progress
    if (!import.meta.client || loadedAccount.value !== accountId.value) return
    try {
      localStorage.setItem(questKey(mode), JSON.stringify(progress))
    } catch {
      // The currently open edition can still show its in-memory progress.
    }
  }

  function claimCaseQuest(id: string): number {
    if (!import.meta.client || loadedAccount.value !== accountId.value) return 0
    const mode = audience.value
    const result = claimQuest(
      MONSTRIQUE_QUESTS,
      editionQuests.value[mode],
      id,
      new Date(),
    )
    if (result.stars) {
      keepQuestProgress(mode, result.state)
      scheduleAccountSave(mode)
    }
    return result.stars
  }

  function runsKey(mode: MonstriqueAudience): string {
    return key(mode) + '-runs'
  }

  function runsRef(mode: MonstriqueAudience) {
    return mode === 'mature' ? matureRuns : generalRuns
  }

  function loadRuns(mode: MonstriqueAudience): void {
    const destination = runsRef(mode)
    destination.value = []
    runsUnreadable[mode] = false
    try {
      const raw = localStorage.getItem(runsKey(mode))
      if (!raw) return
      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) throw new Error('unreadable case files')
      destination.value = parseRuns(parsed, mode)
    } catch {
      runsUnreadable[mode] = true
    }
  }

  // Unreadable case files are left untouched, like an unreadable case save.
  function storeRuns(mode: MonstriqueAudience, next: CaseRun[]): void {
    runsRef(mode).value = next
    if (!import.meta.client || runsUnreadable[mode]) return
    try {
      localStorage.setItem(runsKey(mode), JSON.stringify(next))
    } catch {
      storageWarning.value = 'This browser cannot save case files.'
    }
  }

  function readSavedAt(mode: MonstriqueAudience): string | null {
    try {
      return localStorage.getItem(savedAtKey(mode))
    } catch {
      return null
    }
  }

  function kitId(mode: MonstriqueAudience): string {
    return 'monstrique-' + mode + '-' + accountId.value
  }

  function syncOwner(): number | null {
    return import.meta.client &&
      user.token &&
      !user.isGuest &&
      user.authenticatedUserId
      ? user.authenticatedUserId
      : null
  }

  function editionReady(mode: MonstriqueAudience): boolean {
    return mode === 'general' || audience.value === 'mature'
  }

  function adoptAccountCopy(
    mode: MonstriqueAudience,
    remote: MonstriqueAccountSave,
  ): void {
    if (mode === 'mature') {
      matureState.value = remote.case
      matureSaved.value = true
    } else {
      generalState.value = remote.case
      generalSaved.value = true
    }
    try {
      localStorage.setItem(key(mode), JSON.stringify(remote.case))
      localStorage.setItem(savedAtKey(mode), remote.savedAt)
    } catch {
      storageWarning.value = 'This browser cannot save progress.'
    }
    backfillLedger(mode)
  }

  function mergeAccountKit(
    mode: MonstriqueAudience,
    remote: MonstriqueAccountSave | null,
  ): boolean {
    if (!remote?.kit) return false
    const local = kit.accountSnapshot(kitId(mode))
    if (!local) return false
    const progress = mergeKitProgress(local.progress, remote.kit.progress)
    const changed = JSON.stringify(progress) !== JSON.stringify(local.progress)
    if (changed) kit.restoreAccount(kitId(mode), { ...local, progress })
    return (
      JSON.stringify(progress) !== JSON.stringify(remote.kit.progress) ||
      changed
    )
  }

  function mergeRemoteRuns(
    mode: MonstriqueAudience,
    remote: MonstriqueAccountSave | null,
  ): boolean {
    const merged = mergeAccountRuns(runsRef(mode).value, remote)
    if (JSON.stringify(merged.runs) !== JSON.stringify(runsRef(mode).value))
      storeRuns(mode, merged.runs)
    return merged.upload
  }

  async function syncAccount(mode: MonstriqueAudience): Promise<void> {
    const owner = syncOwner()
    if (!owner || !editionReady(mode)) return
    const sequence = ++syncRequests[mode]
    accountStatus.value = 'checking'
    try {
      const result = await performFetch<{
        edition: MonstriqueAudience
        save: unknown
        revision: number | null
      }>('/api/monstrique/account-save', {}, 1)
      if (
        sequence !== syncRequests[mode] ||
        owner !== syncOwner() ||
        !editionReady(mode)
      )
        return
      if (!result.success || !result.data || result.data.edition !== mode) {
        accountStatus.value = 'offline'
        return
      }
      const remote = result.data.save
        ? parseAccountSave(result.data.save, mode)
        : null
      revisions[mode] = result.data.revision ?? null
      const decision = chooseSync(
        {
          case: mode === 'mature' ? matureState.value : generalState.value,
          savedAt: readSavedAt(mode),
          saved: mode === 'mature' ? matureSaved.value : generalSaved.value,
        },
        remote,
      )
      if (decision === 'adopt-remote' && remote) adoptAccountCopy(mode, remote)
      const kitDiffers = mergeAccountKit(mode, remote)
      const runsDiffer = mergeRemoteRuns(mode, remote)
      const now = new Date()
      const localQuests = readMonstriqueQuests(editionQuests.value[mode], now)
      const remoteQuests = readMonstriqueQuests(remote?.questProgress, now)
      const mergedQuests = mergeMonstriqueQuests(localQuests, remoteQuests, now)
      const questsDiffer =
        JSON.stringify(mergedQuests) !== JSON.stringify(remoteQuests)
      if (JSON.stringify(mergedQuests) !== JSON.stringify(localQuests))
        keepQuestProgress(mode, mergedQuests)
      accountStatus.value = 'synced'
      if (
        decision === 'upload' ||
        decision === 'keep-local' ||
        runsDiffer ||
        questsDiffer ||
        (kitDiffers && decision !== 'adopt-remote')
      )
        scheduleAccountSave(mode, 0)
    } catch {
      if (sequence === syncRequests[mode]) accountStatus.value = 'offline'
    }
  }

  function scheduleAccountSave(mode: MonstriqueAudience, delay = 1200): void {
    if (!syncOwner() || revisions[mode] === undefined) return
    if (saveTimers[mode]) clearTimeout(saveTimers[mode])
    saveTimers[mode] = setTimeout(() => {
      saveTimers[mode] = undefined
      pushAccountSave(mode)
    }, delay)
  }

  function pushAccountSave(mode: MonstriqueAudience): void {
    const owner = syncOwner()
    if (!owner) return
    accountWrites = accountWrites.then(async () => {
      if (
        owner !== syncOwner() ||
        !editionReady(mode) ||
        revisions[mode] === undefined
      )
        return
      const save: MonstriqueAccountSave = {
        version: 1,
        savedAt: readSavedAt(mode) ?? new Date().toISOString(),
        case: mode === 'mature' ? matureState.value : generalState.value,
        kit: kit.accountSnapshot(kitId(mode)),
        runs: runsRef(mode).value,
        questProgress: readMonstriqueQuests(
          editionQuests.value[mode],
          new Date(),
        ),
      }
      try {
        const result = await performFetch<{ revision: number }>(
          '/api/monstrique/account-save',
          {
            method: 'PUT',
            body: JSON.stringify({
              edition: mode,
              save,
              expectedRevision: revisions[mode],
            }),
          },
          1,
        )
        if (owner !== syncOwner()) return
        if (result.success && result.data) {
          revisions[mode] = result.data.revision
          accountStatus.value = 'synced'
        } else if (result.status === 409) {
          revisions[mode] = undefined
          void syncAccount(mode)
        } else {
          accountStatus.value = 'offline'
        }
      } catch {
        accountStatus.value = 'offline'
      }
    })
  }

  function loadMode(mode: MonstriqueAudience): void {
    if (
      !import.meta.client ||
      (mode === 'mature' && audience.value !== 'mature')
    )
      return
    const destination = mode === 'mature' ? matureState : generalState
    const saved = mode === 'mature' ? matureSaved : generalSaved
    destination.value = newCase()
    saved.value = false
    loadRuns(mode)
    editionQuests.value[mode] = readMonstriqueQuests(null, new Date())
    try {
      editionQuests.value[mode] = readMonstriqueQuests(
        localStorage.getItem(questKey(mode)),
        new Date(),
      )
    } catch {
      // Storage restrictions do not prevent opening the case.
    }
    try {
      const raw = localStorage.getItem(key(mode))
      if (!raw) return
      const restored = restoreCase(JSON.parse(raw))
      if (!restored) {
        storageWarning.value = 'Unreadable case save left untouched.'
        return
      }
      destination.value = restored
      saved.value = true
      storageWarning.value = ''
    } catch {
      storageWarning.value = 'Unreadable case save left untouched.'
    }
  }

  /**
   * Fills the scrapbook ledger from a loaded save, so a case from before the
   * ledger existed shows its pages without another move. Only the edition
   * the kit has open is touched.
   */
  function backfillLedger(mode: MonstriqueAudience): void {
    if (mode !== audience.value) return
    const loaded = mode === 'mature' ? matureState.value : generalState.value
    for (const page of ledgerKeepsakes(loaded)) kit.unlock('moments', page)
  }

  function initialize(): void {
    if (loadedAccount.value === accountId.value) return
    loadedAccount.value = accountId.value
    adultVerified.value = false
    verifiedUserId.value = null
    verifiedToken = undefined
    editionQuests.value.mature = readMonstriqueQuests(null, new Date())
    matureState.value = newCase()
    matureSaved.value = false
    generalState.value = newCase()
    generalSaved.value = false
    generalRuns.value = []
    matureRuns.value = []
    feedback.value = ''
    storageWarning.value = ''
    loadMode('general')
    kit.open('monstrique-general-' + accountId.value)
    backfillLedger('general')
    revisions.general = undefined
    revisions.mature = undefined
    accountStatus.value = 'local'
  }

  async function verifyAudience(): Promise<void> {
    initialize()
    const sequence = ++accessRequest
    const token = user.token
    adultVerified.value = false
    verifiedUserId.value = null
    verifiedToken = undefined
    feedback.value = ''
    kit.open('monstrique-general-' + accountId.value)
    backfillLedger('general')
    void syncAccount('general')
    if (
      !token ||
      !user.isLoggedIn ||
      !user.showMature ||
      user.isMaturityRestricted
    )
      return
    checking.value = true
    try {
      const result = await performFetch<{ audience: MonstriqueAudience }>(
        '/api/monstrique/audience',
        {},
        1,
      )
      if (
        sequence === accessRequest &&
        token === user.token &&
        user.isLoggedIn &&
        user.showMature &&
        !user.isMaturityRestricted &&
        result.success &&
        result.data?.audience === 'mature'
      ) {
        adultVerified.value = true
        verifiedUserId.value = user.user?.id ?? null
        verifiedToken = token
        loadMode('mature')
        kit.open('monstrique-mature-' + accountId.value)
        backfillLedger('mature')
        void syncAccount('mature')
      }
    } catch {
      adultVerified.value = false
    } finally {
      if (sequence === accessRequest) checking.value = false
    }
  }

  function persist(): void {
    if (!import.meta.client || storageWarning.value) return
    const mode = audience.value
    try {
      localStorage.setItem(key(mode), JSON.stringify(state.value))
      localStorage.setItem(savedAtKey(mode), new Date().toISOString())
      if (mode === 'mature') matureSaved.value = true
      else generalSaved.value = true
    } catch {
      storageWarning.value = 'This browser cannot save progress.'
      return
    }
    scheduleAccountSave(mode)
  }

  function commit(given: CaseResult): void {
    if (!given.changed) {
      feedback.value = given.line
      return
    }
    const result = { ...given, state: trimTranscript(given.state) }
    const prev = state.value
    activeCutscene.value =
      cutsceneTriggeredBy(state.value, result.state, audience.value) ??
      activeCutscene.value
    if (audience.value === 'mature') matureState.value = result.state
    else generalState.value = result.state
    feedback.value = ''
    if (result.state.flags.includes('double-murder-discovered'))
      kit.unlock('moments', 'double-murder')
    if (result.state.flags.includes('odette-hired-us'))
      kit.unlock('moments', 'dead-client')
    if (result.state.flags.includes('fangs-returned'))
      kit.unlock('moments', 'rental-fangs')
    if (
      result.state.flags.includes('odette-met') &&
      result.state.flags.includes('violet-met')
    )
      kit.unlock('moments', 'two-ghosts')
    if (
      audience.value === 'mature' &&
      result.state.flags.includes('ghost-kiss')
    )
      kit.unlock('moments', 'cold-kiss')
    if (result.state.flags.includes('reel-running'))
      kit.unlock('moments', 'midnight-matinee')
    if (result.state.evidence.includes('sleeve-face'))
      kit.unlock('moments', 'scratched-sleeve')
    if (result.state.flags.includes('chapter-two-filed'))
      kit.unlock('moments', 'francesca-confesses')
    if (result.state.flags.includes('records-hosed'))
      kit.unlock('moments', 'hosed-gold')
    if (result.state.evidence.includes('pawned-hexblade'))
      kit.unlock('moments', 'number-three')
    if (result.state.flags.includes('chapter-three-filed'))
      kit.unlock('moments', 'not-laguna')
    if (result.state.flags.includes('chapter-four-filed'))
      kit.unlock('moments', 'seems-cleared')
    if (result.state.flags.includes('chapter-five-filed'))
      kit.unlock('moments', 'gone-for-ice')
    if (result.state.evidence.includes('nice-wig'))
      kit.unlock('moments', 'nobody-asks')
    if (result.state.flags.includes('countess-unmasked'))
      kit.unlock('moments', 'last-call-crypt')
    for (const keepsake of sideKeepsakes(result.state, audience.value))
      kit.unlock('moments', keepsake)
    for (const page of ledgerKeepsakes(result.state))
      kit.unlock('moments', page)
    if (result.state.ending) kit.unlock('endings', result.state.ending)
    if (result.state.ending && !prev.ending)
      storeRuns(
        audience.value,
        recordRun(
          runs.value,
          result.state,
          audience.value,
          new Date().toISOString(),
        ),
      )
    awardAchievements(prev, result.state)
    if (loadedAccount.value === accountId.value) {
      const mode = audience.value
      const before = editionQuests.value[mode]
      const progress = applyMonstriqueQuestAction(
        before,
        prev,
        result.state,
        new Date(),
      )
      if (progress !== before) keepQuestProgress(mode, progress)
    }
    persist()
  }

  // Achievements follow the action that changed the case, in either edition;
  // a loaded save only becomes the next comparison's starting point.
  function awardAchievements(prev: CaseState, next: CaseState): void {
    const endingsSeen = MONSTRIQUE_ENDINGS.filter((id) =>
      kit.isUnlocked('endings', id),
    )
    const achievements = useAchievementStore()
    for (const code of achievementsFor(prev, next, endingsSeen))
      void achievements.rewardAchievementByCode(code)
  }

  function forgetCase(): boolean {
    if (!import.meta.client || loadedAccount.value !== accountId.value)
      return false
    const mode = audience.value
    try {
      localStorage.removeItem(key(mode))
      localStorage.removeItem(runsKey(mode))
      localStorage.setItem(savedAtKey(mode), new Date().toISOString())
    } catch {
      storageWarning.value = 'Could not erase the case on this device.'
      return false
    }
    if (mode === 'mature') {
      matureState.value = newCase()
      matureSaved.value = false
    } else {
      generalState.value = newCase()
      generalSaved.value = false
    }
    runsRef(mode).value = []
    runsUnreadable[mode] = false
    feedback.value = ''
    activeCutscene.value = null
    storageWarning.value = ''
    scheduleAccountSave(mode)
    return true
  }

  function begin(): void {
    const fresh = newCase(nextCaseSeed(runs.value))
    if (audience.value === 'mature') matureState.value = fresh
    else generalState.value = fresh
    feedback.value = ''
    activeCutscene.value = null
    persist()
  }

  /** Files the chapter just finished and opens the next on the same case. */
  function continueChapter(): void {
    commit(beginNextChapter(state.value))
  }

  /** Starts Chapter Two fresh, for a player whose case files hold a lead. */
  function beginChapterTwoCase(): void {
    if (!chapterTwoUnlocked.value) return
    const fresh = newChapterTwo(nextCaseSeed(runs.value))
    if (audience.value === 'mature') matureState.value = fresh
    else generalState.value = fresh
    feedback.value = ''
    activeCutscene.value = null
    persist()
  }

  /** Starts Chapter Three fresh, for a player whose case files hold Chapter Two. */
  function beginChapterThreeCase(): void {
    if (!chapterThreeUnlocked.value) return
    const fresh = newChapterThree(nextCaseSeed(runs.value))
    if (audience.value === 'mature') matureState.value = fresh
    else generalState.value = fresh
    feedback.value = ''
    activeCutscene.value = null
    persist()
  }

  /** Starts Chapter Four fresh, for a player whose case files hold Chapter Three. */
  function beginChapterFourCase(): void {
    if (!chapterFourUnlocked.value) return
    const fresh = newChapterFour(nextCaseSeed(runs.value))
    if (audience.value === 'mature') matureState.value = fresh
    else generalState.value = fresh
    feedback.value = ''
    activeCutscene.value = null
    persist()
  }

  /** Starts Chapter Five fresh, for a player whose case files hold Chapter Four. */
  function beginChapterFiveCase(): void {
    if (!chapterFiveUnlocked.value) return
    const fresh = newChapterFive(nextCaseSeed(runs.value))
    if (audience.value === 'mature') matureState.value = fresh
    else generalState.value = fresh
    feedback.value = ''
    activeCutscene.value = null
    persist()
  }

  /** Starts Chapter Six fresh, for a player whose case files hold Chapter Five. */
  function beginChapterSixCase(): void {
    if (!chapterSixUnlocked.value) return
    const fresh = newChapterSix(nextCaseSeed(runs.value))
    if (audience.value === 'mature') matureState.value = fresh
    else generalState.value = fresh
    feedback.value = ''
    activeCutscene.value = null
    persist()
  }

  function finishCutscene(): void {
    activeCutscene.value = null
  }

  async function loadSplash(): Promise<void> {
    const sequence = ++splashRequest
    const token = user.token
    if (
      !token ||
      !user.isLoggedIn ||
      !user.showMature ||
      user.isMaturityRestricted
    ) {
      matureSplash.value = null
      return
    }
    try {
      const result = await performFetch<{
        splash: { wide: string; tall: string } | null
      }>('/api/monstrique/splash', {}, 1)
      if (sequence !== splashRequest || token !== user.token) return
      matureSplash.value =
        result.success && user.showMature && !user.isMaturityRestricted
          ? (result.data?.splash ?? null)
          : null
    } catch {
      if (sequence === splashRequest) matureSplash.value = null
    }
  }

  /**
   * The mature-edition cutscene panels. Like the splash, they come only from
   * the server-gated route for a verified adult opt-in session, are never
   * static files, and are cleared for anyone else.
   */
  async function loadCutscenePanels(): Promise<void> {
    const sequence = ++panelRequest
    const token = user.token
    if (
      !token ||
      !user.isLoggedIn ||
      !user.showMature ||
      user.isMaturityRestricted
    ) {
      matureCutscenePanels.value = {}
      return
    }
    try {
      const result = await performFetch<{ panels: Record<string, string> }>(
        '/api/monstrique/cutscene-panels',
        {},
        1,
      )
      if (sequence !== panelRequest || token !== user.token) return
      matureCutscenePanels.value =
        result.success && user.showMature && !user.isMaturityRestricted
          ? { ...(result.data?.panels ?? {}) }
          : {}
    } catch {
      if (sequence === panelRequest) matureCutscenePanels.value = {}
    }
  }

  function takeAction(action: CaseAction): void {
    commit(
      actionForAudience(state.value, action, audience.value, {
        romance: kit.settings.romance !== 'off',
      }),
    )
  }

  function move(room: RoomId): void {
    commit(travelForAudience(state.value, room, audience.value))
  }

  function travelTo(room: RoomId): void {
    commit(
      travelRoute(state.value, room, (here, destination) =>
        travelForAudience(here, destination, audience.value),
      ),
    )
  }

  function switchActor(): void {
    commit(switchInvestigator(state.value))
  }

  return {
    audience,
    accountStatus,
    questProgress,
    claimCaseQuest,
    checking,
    state,
    hasSavedCase,
    runs,
    currentLine,
    storageWarning,
    activeCutscene,
    finishCutscene,
    matureSplash,
    loadSplash,
    matureCutscenePanels,
    loadCutscenePanels,
    initialize,
    verifyAudience,
    begin,
    chapterTwoUnlocked,
    chapterThreeUnlocked,
    chapterFourUnlocked,
    chapterFiveUnlocked,
    chapterSixUnlocked,
    continueChapter,
    beginChapterTwoCase,
    beginChapterThreeCase,
    beginChapterFourCase,
    beginChapterFiveCase,
    beginChapterSixCase,
    forgetCase,
    takeAction,
    move,
    travelTo,
    switchActor,
  }
})
