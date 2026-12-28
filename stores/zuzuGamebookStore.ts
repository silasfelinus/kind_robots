import { usePlaybookRunReviewStore } from '~/stores/playbookRunReviewStore'
import { useQuestStore } from '~/stores/questStore'
import {
  mergeZuzuQuestProgress,
  zuzuQuestMetrics,
} from '~/utils/zuzuGamebook/quests'
import { useUserStore } from '~/stores/userStore'
import {
  validZuzuAccountSave,
  type ZuzuAccountSave,
} from '~/utils/zuzuGamebook/accountSave'
import { playbookRunKey } from '~/utils/playbook/runReview'
import { ref } from 'vue'
import { defineStore } from 'pinia'
import {
  startRun,
  takeChoice,
  fight,
  isSavedRun,
  resolveLoot,
  scene,
  GAMEBOOK_LIVE_TEXT,
  type Run,
  type BattleAction,
} from '~/utils/zuzuGamebook/adventure'
import { decodeSaveCode, encodeSaveCode } from '~/utils/zuzuGamebook/saveCode'
import {
  ENDING_IDS,
  collectionAchievements,
  stepAchievements,
} from '~/utils/zuzuGamebook/achievements'
import { useAchievementStore } from './achievementStore'
import {
  SCRAPBOOK_KEY,
  addJourney,
  captureJourney,
  decodeScrapbook,
  type JourneyMemory,
} from '~/utils/zuzuGamebook/scrapbook'
import {
  CAST_KEY,
  castFromLocalJourney,
  decodeCastCollection,
  newlyEncounteredCast,
  type BookOneCastId,
} from '~/utils/zuzuGamebook/cast'
import { loadPlaybookLiveText } from './utils/playbookLiveText'

const QUEST_GAME = 'zuzu-gamebook'
const SAVE_KEY = 'kr-zuzu-gamebook-v1'
const ENDINGS_KEY = 'kr-zuzu-gamebook-endings-v1'
const RECOVERY_KEY = 'kr-zuzu-gamebook-recovery-v1'
/** Endings reached in play here, for the collection achievements; never fed by a save code. */
const PLAYED_KEY = 'kr-zuzu-gamebook-played-endings-v1'

export const useZuzuGamebookStore = defineStore('zuzuGamebook', () => {
  const run = ref<Run>(startRun(1))
  const discovered = ref<string[]>([])
  const played = ref<string[]>([])
  const recoverable = ref<Run | null>(null)
  const scrapbook = ref<JourneyMemory[]>([])
  const discoveredCast = ref<BookOneCastId[]>([])
  const loaded = ref(false)
  const rollSerial = ref(0)
  /** When this browser last kept the journey (the reader's "Saved" mark), or null when storage refused it. */
  const savedAt = ref<number | null>(null)
  const saveFailed = ref(false)
  const accountStatus = ref<
    'local' | 'checking' | 'synced' | 'conflict' | 'offer-upload' | 'offline'
  >('local')
  const accountCopy = ref<{ save: ZuzuAccountSave; revision: number } | null>(
    null,
  )
  let accountRevision: number | null = null
  let activeAccountId: number | null = null
  let accountEpoch = 0
  let cloudWrites: Promise<void> = Promise.resolve()

  const quests = useQuestStore()

  function accountSnapshot(includeQuests = true): ZuzuAccountSave {
    return {
      version: 1,
      run: run.value,
      recoverable: recoverable.value,
      endings: discovered.value,
      played: played.value,
      cast: discoveredCast.value,
      scrapbook: scrapbook.value,
      ...(includeQuests ? { quests: quests.snapshot(QUEST_GAME) } : {}),
    }
  }

  function queueAccountSave() {
    const user = useUserStore()
    const userId = activeAccountId
    const epoch = accountEpoch
    if (!userId || accountStatus.value !== 'synced') return
    cloudWrites = cloudWrites.then(async () => {
      if (
        accountStatus.value !== 'synced' ||
        accountEpoch !== epoch ||
        activeAccountId !== userId ||
        user.authenticatedUserId !== userId ||
        !user.token
      )
        return
      const snapshot = accountSnapshot()
      if (!validZuzuAccountSave(snapshot)) {
        accountStatus.value = 'offline'
        return
      }
      try {
        const result = await $fetch<
          { success: boolean; data?: { revision: number } },
          string
        >('/api/zuzu-gamebook/save', {
          method: 'PUT',
          headers: { Authorization: `Bearer ${user.token}` },
          body: { save: snapshot, expectedRevision: accountRevision },
        })
        if (!result.success || !result.data) throw new Error('Save failed')
        if (
          accountEpoch === epoch &&
          activeAccountId === userId &&
          user.authenticatedUserId === userId
        )
          accountRevision = result.data.revision
      } catch (error) {
        // A stale revision is a real conflict, not a network outage. Fetch
        // the newer account copy so the reader can choose deliberately.
        const failure = error as { status?: number; statusCode?: number }
        if (
          accountEpoch !== epoch ||
          activeAccountId !== userId ||
          user.authenticatedUserId !== userId
        )
          return
        accountStatus.value = 'offline'
        if (failure?.status === 409 || failure?.statusCode === 409)
          void syncAccount()
      }
    })
  }

  async function syncAccount() {
    if (!loaded.value) return
    const user = useUserStore()
    const userId = user.authenticatedUserId
    if (!userId || !user.token) {
      accountEpoch++
      activeAccountId = null
      accountRevision = null
      accountCopy.value = null
      accountStatus.value = 'local'
      return
    }
    if (activeAccountId === userId && accountStatus.value === 'synced') return
    const epoch = ++accountEpoch
    activeAccountId = userId
    accountCopy.value = null
    accountStatus.value = 'checking'
    try {
      const response = await $fetch<
        {
          success: boolean
          data: { save: ZuzuAccountSave; revision: number } | null
        },
        string
      >('/api/zuzu-gamebook/save', {
        headers: { Authorization: `Bearer ${user.token}` },
      })
      if (
        accountEpoch !== epoch ||
        activeAccountId !== userId ||
        user.authenticatedUserId !== userId
      )
        return
      if (!response.success) throw new Error('Account unavailable')
      const remote = response.data
      if (remote && !validZuzuAccountSave(remote.save))
        throw new Error('Invalid account backup')
      accountRevision = remote?.revision ?? null
      accountCopy.value = remote
      let sameQuestCopy = true
      let storyOnly: ZuzuAccountSave | undefined
      if (remote) {
        const { quests: cloudQuests, ...story } = remote.save
        storyOnly = story
        const now = new Date()
        const merged = mergeZuzuQuestProgress(
          quests.snapshot(QUEST_GAME),
          cloudQuests,
          now,
        )
        sameQuestCopy =
          JSON.stringify(merged) ===
          JSON.stringify(mergeZuzuQuestProgress(null, cloudQuests, now))
        quests.restore(QUEST_GAME, merged)
      }
      if (!remote) {
        accountStatus.value =
          run.value.visited.length > 1 ||
          !!recoverable.value ||
          discovered.value.length > 0 ||
          scrapbook.value.length > 0 ||
          discoveredCast.value.length > 0
            ? 'offer-upload'
            : 'synced'
        if (accountStatus.value === 'synced') queueAccountSave()
      } else if (
        JSON.stringify(accountSnapshot(false)) === JSON.stringify(storyOnly)
      ) {
        accountStatus.value = 'synced'
        if (!sameQuestCopy) queueAccountSave()
      } else if (
        run.value.visited.length <= 1 &&
        !recoverable.value &&
        !discovered.value.length &&
        !scrapbook.value.length &&
        !discoveredCast.value.length
      ) {
        restoreAccountCopy()
      } else {
        accountStatus.value = 'conflict'
      }
    } catch {
      if (
        accountEpoch === epoch &&
        activeAccountId === userId &&
        user.authenticatedUserId === userId
      )
        accountStatus.value = 'offline'
    }
  }

  /** First cloud save is opt-in when this browser already has a story. */
  function beginAccountSave() {
    if (
      accountStatus.value !== 'offer-upload' ||
      activeAccountId !== useUserStore().authenticatedUserId
    )
      return
    accountStatus.value = 'synced'
    queueAccountSave()
  }

  /** Explicit resolution: preserve this device's current journey in recovery. */
  function restoreAccountCopy() {
    const remote = accountCopy.value
    if (
      !remote ||
      !loaded.value ||
      activeAccountId !== useUserStore().authenticatedUserId
    )
      return
    const previous = run.value
    run.value = {
      ...remote.save.run,
      pendingLoot: remote.save.run.pendingLoot ?? [],
    }
    recoverable.value =
      previous.visited.length > 1 ? previous : remote.save.recoverable
    discovered.value = [
      ...new Set([...discovered.value, ...remote.save.endings]),
    ]
    played.value = [...new Set([...played.value, ...remote.save.played])]
    discoveredCast.value = [
      ...new Set([...discoveredCast.value, ...remote.save.cast]),
    ]
    scrapbook.value = remote.save.scrapbook.reduce(
      (entries, entry) => addJourney(entries, entry),
      scrapbook.value,
    )
    accountRevision = remote.revision
    accountCopy.value = null
    accountStatus.value = 'synced'
    rollSerial.value++
    save()
  }

  /** Explicit resolution: replace the account copy with the saved local journey. */
  function keepDeviceCopy() {
    if (
      !accountCopy.value ||
      activeAccountId !== useUserStore().authenticatedUserId
    )
      return
    accountRevision = accountCopy.value.revision
    accountCopy.value = null
    accountStatus.value = 'synced'
    queueAccountSave()
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(run.value))
      localStorage.setItem(ENDINGS_KEY, JSON.stringify(discovered.value))
      localStorage.setItem(PLAYED_KEY, JSON.stringify(played.value))
      localStorage.setItem(
        CAST_KEY,
        JSON.stringify({ version: 1, ids: discoveredCast.value }),
      )
      localStorage.setItem(
        SCRAPBOOK_KEY,
        JSON.stringify({ version: 1, runs: scrapbook.value }),
      )
      if (recoverable.value)
        localStorage.setItem(RECOVERY_KEY, JSON.stringify(recoverable.value))
      else localStorage.removeItem(RECOVERY_KEY)
      savedAt.value = Date.now()
      saveFailed.value = false
    } catch {
      // The game remains playable without browser storage; the reader says so.
      saveFailed.value = true
    }
    if (accountStatus.value === 'synced') queueAccountSave()
  }

  function rememberJourney() {
    if (run.value.visited.length <= 1) return
    scrapbook.value = addJourney(
      scrapbook.value,
      captureJourney(run.value, new Date().toISOString()),
    )
  }

  function rememberCast(before: Run, after: Run) {
    const encountered = newlyEncounteredCast(before, after)
    if (!encountered.length) return
    discoveredCast.value = [
      ...new Set([...discoveredCast.value, ...encountered]),
    ]
  }

  function rememberEnding() {
    for (const ending of run.value.endings) {
      if (!discovered.value.includes(ending)) discovered.value.push(ending)
    }
  }

  /** Each browser slot is independent: a corrupt gallery must not erase a valid run. */
  function readStoredJson(key: string): unknown {
    try {
      const raw = localStorage.getItem(key)
      return raw === null ? null : JSON.parse(raw)
    } catch {
      return null
    }
  }

  function load() {
    if (loaded.value) return
    const current = readStoredJson(SAVE_KEY)
    if (isSavedRun(current))
      run.value = { ...current, pendingLoot: current.pendingLoot ?? [] }

    const backup = readStoredJson(RECOVERY_KEY)
    if (isSavedRun(backup))
      recoverable.value = { ...backup, pendingLoot: backup.pendingLoot ?? [] }

    // A damaged scrapbook or gallery must not prevent the active run from loading.
    try {
      scrapbook.value = decodeScrapbook(localStorage.getItem(SCRAPBOOK_KEY))
    } catch {
      scrapbook.value = []
    }
    const storedCast = readStoredJson(CAST_KEY)
    discoveredCast.value =
      storedCast === null
        ? castFromLocalJourney(run.value)
        : decodeCastCollection(storedCast)
    const endings = readStoredJson(ENDINGS_KEY)
    if (Array.isArray(endings))
      discovered.value = [
        ...new Set(
          endings.filter(
            (entry): entry is string =>
              typeof entry === 'string' && ENDING_IDS.includes(entry),
          ),
        ),
      ]
    // Legacy installs had only the discovered gallery, not the played record.
    const reached = readStoredJson(PLAYED_KEY)
    const playedSource = reached === null ? discovered.value : reached
    if (Array.isArray(playedSource))
      played.value = [
        ...new Set(
          playedSource.filter(
            (entry): entry is string =>
              typeof entry === 'string' && ENDING_IDS.includes(entry),
          ),
        ),
      ]
    loaded.value = true
    save()
    void loadPlaybookLiveText('zuzu-gamebook', GAMEBOOK_LIVE_TEXT).then(
      (changed) => {
        // A fresh object makes the scene computeds re-read the edited text.
        if (changed) run.value = { ...run.value }
      },
    )
  }

  function awardDeeds(before: Run, after: Run) {
    const achievements = useAchievementStore()
    const foe = scene(before.sceneId).battle
    if (foe && before.battle && after.sceneId === foe.win)
      void achievements.rewardAchievementByCode('zuzu-gamebook-first-fight-won')
    for (const code of stepAchievements(before, after))
      void achievements.rewardAchievementByCode(code)
    if (after.endings.length <= before.endings.length) return
    if (
      ENDING_IDS.includes(after.sceneId) &&
      !played.value.includes(after.sceneId)
    ) {
      const earlier = played.value
      played.value = [...earlier, after.sceneId]
      for (const code of collectionAchievements(earlier, played.value))
        void achievements.rewardAchievementByCode(code)
    }
    if (scene(after.sceneId).ending === 'hope')
      void achievements.rewardAchievementByCode('zuzu-gamebook-hopeful-ending')
    if (after.sceneId === 'ending-bell')
      void achievements.rewardAchievementByCode('zuzu-gamebook-ring-the-bell')
  }

  function choose(id: string) {
    if (!loaded.value) return
    const before = run.value
    const next = takeChoice(run.value, id)
    if (next === run.value) return
    run.value = next
    rememberCast(before, next)
    awardDeeds(before, next)
    for (const metric of zuzuQuestMetrics(before, next, 'choice'))
      quests.record(QUEST_GAME, metric)
    if (next.lastRoll) rollSerial.value++
    rememberEnding()
    if (scene(next.sceneId).ending && next.sceneId !== before.sceneId)
      rememberJourney()
    save()
  }

  function battle(action: BattleAction) {
    if (!loaded.value) return
    const before = run.value
    const next = fight(run.value, action)
    if (next === run.value) return
    run.value = next
    rememberCast(before, next)
    awardDeeds(before, next)
    for (const metric of zuzuQuestMetrics(before, next, 'battle'))
      quests.record(QUEST_GAME, metric)
    rollSerial.value++
    rememberEnding()
    if (scene(next.sceneId).ending && next.sceneId !== before.sceneId)
      rememberJourney()
    save()
  }

  function claimLoot(replacementIndex: number | null) {
    if (!loaded.value) return
    const next = resolveLoot(run.value, replacementIndex)
    if (next === run.value) return
    run.value = next
    save()
  }

  function restart() {
    if (!loaded.value) return
    rememberJourney()
    recoverable.value = run.value
    run.value = startRun(Date.now() >>> 0 || 1)
    usePlaybookRunReviewStore().begin(
      'zuzu-gamebook',
      playbookRunKey(run.value),
    )
    rollSerial.value = 0
    save()
  }

  function canResetProgress(): boolean {
    return (
      loaded.value &&
      !['checking', 'conflict', 'offline'].includes(accountStatus.value) &&
      (!useUserStore().authenticatedUserId || accountStatus.value !== 'local')
    )
  }

  /** An explicit clean slate, distinct from New Journey's recoverable restart. */
  function resetProgress(): boolean {
    if (!canResetProgress()) return false
    const next = startRun(Date.now() >>> 0 || 1)
    run.value = next
    recoverable.value = null
    discovered.value = []
    played.value = []
    discoveredCast.value = []
    scrapbook.value = []
    rollSerial.value++
    usePlaybookRunReviewStore().begin('zuzu-gamebook', playbookRunKey(next))
    save()
    return true
  }

  function recover() {
    if (!loaded.value || !recoverable.value) return
    const current = run.value
    run.value = recoverable.value
    recoverable.value = current
    rollSerial.value++
    save()
  }

  /** The journey as a code to carry to another browser or device. */
  function exportCode(): string {
    return encodeSaveCode(run.value)
  }

  /** Load a journey from a code; the journey it replaces waits in the recovery slot. */
  function importCode(code: string): boolean {
    if (!loaded.value) return false
    const next = decodeSaveCode(code)
    if (!next) return false
    recoverable.value = run.value
    run.value = next
    rollSerial.value++
    rememberEnding()
    save()
    return true
  }

  return {
    run,
    discovered,
    discoveredCast,
    recoverable,
    scrapbook,
    loaded,
    rollSerial,
    savedAt,
    saveFailed,
    accountStatus,
    accountCopy,
    syncAccount,
    saveQuestClaim: queueAccountSave,
    restoreAccountCopy,
    keepDeviceCopy,
    beginAccountSave,
    load,
    choose,
    battle,
    claimLoot,
    restart,
    resetProgress,
    canResetProgress,
    recover,
    exportCode,
    importCode,
  }
})
