import { usePlaybookRunReviewStore } from '~/stores/playbookRunReviewStore'
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useAchievementStore } from './achievementStore'
import { useQuestStore } from './questStore'
import { loadPlaybookLiveText } from './utils/playbookLiveText'
import {
  advance as advanceRun,
  descend as descendRun,
  choose as chooseInRun,
  currentCard,
  SHIFTING_DESKS_LIVE_TEXT,
  newRun,
  outcomeById,
  upgradeRun,
  useInstant as useInstantInRun,
  type ChooseOptions,
  type RunState,
  endingFor,
} from '~/utils/shiftingDesks/rules'
import { dailySeed } from '~/utils/shiftingDesks/daily'
import { isShiftingDesksBackupEnvelope } from '~/utils/shiftingDesks/backupValidation'
import {
  DEFAULT_DESK_SETTINGS,
  SETTINGS_KEY,
  parseDeskSettings,
  type DeskSettings,
  type EmployeeIdentity,
} from '~/utils/shiftingDesks/preferences'
import {
  completionAchievements,
  instantAchievements,
} from '~/utils/shiftingDesks/achievements'
import {
  emptyRewardArchive,
  migrateFoundEndings,
  newMilestonesForRun,
  parseSavedJSON,
  receiptFor,
  recordReward,
  restoreEndingGallery,
  restoreRewardArchive,
  type RewardArchive,
  type RunReceipt,
} from '~/utils/shiftingDesks/rewards'
import {
  DESK_QUEST_GAME,
  deskChoiceMetrics,
  deskDescendMetrics,
  deskEndingReceipt,
  deskInstantMetrics,
} from '~/utils/shiftingDesks/questMetrics'

import {
  choosePosthumous,
  openPosthumousFile,
  posthumousSourceFromArchive,
  posthumousSourceFromRun,
  readPosthumousSidecar,
  savePosthumousProgress,
  type PosthumousSidecar,
} from '~/utils/shiftingDesks/posthumousAffairs'

const POSTHUMOUS_KEY = 'shifting-desks-posthumous-affairs-v1'
const SAVE_KEY = 'shifting-desks-run-v1'
const ENVELOPE_KEY = 'shifting-desks-envelope-opened-v1'
const OUTCOMES_KEY = 'shifting-desks-outcomes-v1'
// Every ending this browser has reached: the front desk's collectible gallery.
const ENDINGS_KEY = 'shifting-desks-endings-v1'
const REWARD_KEY = 'shifting-desks-rewards-v1'

export const useShiftingDesksStore = defineStore('shiftingDesks', () => {
  const run = ref<RunState | null>(null)
  const settings = ref<DeskSettings>({ ...DEFAULT_DESK_SETTINGS })
  const discovered = ref<string[]>([])
  const endingsFound = ref<string[]>([])
  const rewardArchive = ref<RewardArchive>(emptyRewardArchive())
  const posthumous = ref<PosthumousSidecar | null>(null)
  const posthumousSource = computed(() => {
    if (posthumous.value) return posthumous.value.progress.source
    const current =
      run.value && posthumousSourceFromRun(run.value, rewardArchive.value)
    if (current) return current
    for (const receipt of [...rewardArchive.value.runs].reverse()) {
      const source = posthumousSourceFromArchive(receipt)
      if (source) return source
    }
    return null
  })
  const printReceipt = ref<RunReceipt | null>(null)
  const newlyEarnedMilestones = ref<string[]>([])
  const archiveUnlocked = computed(
    () => endingsFound.value.length > 0 || rewardArchive.value.runs.length > 0,
  )
  const loaded = ref(false)
  const rollSerial = ref(0)
  const envelopeOpened = ref(false)

  const card = computed(() => (run.value ? currentCard(run.value) : null))
  const outcome = computed(() =>
    outcomeById(run.value?.departmentOutcome ?? null),
  )
  const finished = computed(
    () =>
      !!run.value &&
      (run.value.status === 'complete' || run.value.status === 'eliminated') &&
      !run.value.pending,
  )
  const transition = computed(
    () =>
      !!run.value &&
      run.value.status === 'department-complete' &&
      !run.value.pending,
  )

  function persist(): void {
    try {
      if (run.value) localStorage.setItem(SAVE_KEY, JSON.stringify(run.value))
      else localStorage.removeItem(SAVE_KEY)
      localStorage.setItem(OUTCOMES_KEY, JSON.stringify(discovered.value))
      localStorage.setItem(ENDINGS_KEY, JSON.stringify(endingsFound.value))
      localStorage.setItem(REWARD_KEY, JSON.stringify(rewardArchive.value))
    } catch {
      return
    }
  }

  function persistPosthumous(): void {
    try {
      const file = posthumous.value
      if (file)
        localStorage.setItem(
          POSTHUMOUS_KEY,
          JSON.stringify(savePosthumousProgress(file.progress, file.receipts)),
        )
      else localStorage.removeItem(POSTHUMOUS_KEY)
    } catch {
      // Keep the session playable when browser storage is unavailable.
    }
  }

  function openPosthumous(): boolean {
    if (posthumous.value) return true
    if (!posthumousSource.value) return false
    posthumous.value = {
      version: 1,
      progress: openPosthumousFile(posthumousSource.value),
      receipts: [],
    }
    persistPosthumous()
    return true
  }

  function choosePosthumousOption(sceneId: string, choiceId: string): boolean {
    const file = posthumous.value
    if (!file) return false
    const next = choosePosthumous(file.progress, sceneId, choiceId)
    if (next === file.progress) return false
    const normalized = readPosthumousSidecar(
      savePosthumousProgress(next, file.receipts),
    )
    if (!normalized) return false
    posthumous.value = normalized
    persistPosthumous()
    return true
  }

  function restartPosthumous(): boolean {
    const file = posthumous.value
    if (!file?.progress.receipt) return false
    posthumous.value = {
      ...file,
      progress: openPosthumousFile(file.progress.source),
    }
    persistPosthumous()
    return true
  }

  function exportBackup(): string {
    return JSON.stringify(
      {
        game: 'shifting-desks',
        version: 1,
        run: run.value,
        settings: settings.value,
        discovered: discovered.value,
        endingsFound: endingsFound.value,
        rewardArchive: rewardArchive.value,
        posthumous: posthumous.value
          ? savePosthumousProgress(
              posthumous.value.progress,
              posthumous.value.receipts,
            )
          : null,
        envelopeOpened: envelopeOpened.value,
      },
      null,
      2,
    )
  }

  function importBackup(text: string): boolean {
    try {
      if (text.length > 2_000_000) return false
      const data: unknown = JSON.parse(text)
      if (!isShiftingDesksBackupEnvelope(data)) return false
      const backup = data
      if (backup.run !== null && !upgradeRun(backup.run)) return false
      if (!backup.settings || typeof backup.settings !== 'object') return false
      if (!backup.rewardArchive || typeof backup.rewardArchive !== 'object')
        return false
      const restoredRun = backup.run === null ? null : upgradeRun(backup.run)
      const restoredSettings = parseDeskSettings(backup.settings)
      const restoredDiscovered = [
        ...new Set(
          backup.discovered.filter(
            (value): value is string => typeof value === 'string',
          ),
        ),
      ]
      const restoredEndings = restoreEndingGallery(backup.endingsFound)
      const restoredRewards = migrateFoundEndings(
        restoreRewardArchive(backup.rewardArchive),
        restoredEndings,
      )
      const opened = backup.envelopeOpened === true
      const restoredPosthumous = readPosthumousSidecar(backup.posthumous)
      const entries: [string, string][] = [
        [SETTINGS_KEY, JSON.stringify(restoredSettings)],
        [OUTCOMES_KEY, JSON.stringify(restoredDiscovered)],
        [ENDINGS_KEY, JSON.stringify(restoredEndings)],
        [REWARD_KEY, JSON.stringify(restoredRewards)],
      ]
      if (restoredPosthumous) {
        entries.push([
          POSTHUMOUS_KEY,
          JSON.stringify(
            savePosthumousProgress(
              restoredPosthumous.progress,
              restoredPosthumous.receipts,
            ),
          ),
        ])
      }
      if (restoredRun) entries.push([SAVE_KEY, JSON.stringify(restoredRun)])
      if (restoredRun && opened) entries.push([ENVELOPE_KEY, restoredRun.seed])
      const keys = [
        SETTINGS_KEY,
        OUTCOMES_KEY,
        ENDINGS_KEY,
        REWARD_KEY,
        POSTHUMOUS_KEY,
        SAVE_KEY,
        ENVELOPE_KEY,
      ]
      const previous = keys.map(
        (key) => [key, localStorage.getItem(key)] as const,
      )
      try {
        for (const key of keys) localStorage.removeItem(key)
        for (const [key, value] of entries) localStorage.setItem(key, value)
      } catch {
        try {
          for (const key of keys) localStorage.removeItem(key)
          for (const [key, value] of previous)
            if (value !== null) localStorage.setItem(key, value)
        } catch {
          // Storage may be unavailable; do not claim the import succeeded.
        }
        return false
      }
      run.value = restoredRun
      settings.value = restoredSettings
      discovered.value = restoredDiscovered
      endingsFound.value = restoredEndings
      rewardArchive.value = restoredRewards
      posthumous.value = restoredPosthumous
      envelopeOpened.value = opened && !!restoredRun
      printReceipt.value = null
      newlyEarnedMilestones.value = []
      rollSerial.value += 1
      return true
    } catch {
      return false
    }
  }

  function setSetting(
    key: keyof DeskSettings,
    value: string | number | boolean,
  ): void {
    settings.value = parseDeskSettings({ ...settings.value, [key]: value })
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings.value))
    } catch {
      // Preferences remain available until the next visit.
    }
  }

  function resetSettings(): void {
    settings.value = { ...DEFAULT_DESK_SETTINGS }
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings.value))
    } catch {
      // Browser storage is optional.
    }
  }

  function resetProgress(): void {
    run.value = null
    discovered.value = []
    endingsFound.value = []
    rewardArchive.value = emptyRewardArchive()
    posthumous.value = null
    printReceipt.value = null
    newlyEarnedMilestones.value = []
    envelopeOpened.value = false
    rollSerial.value = 0
    try {
      for (const key of [
        SAVE_KEY,
        ENVELOPE_KEY,
        OUTCOMES_KEY,
        ENDINGS_KEY,
        REWARD_KEY,
        POSTHUMOUS_KEY,
      ])
        localStorage.removeItem(key)
    } catch {
      // In-memory progress still resets if storage is unavailable.
    }
  }

  function load(): void {
    if (loaded.value) return
    newlyEarnedMilestones.value = []
    let readFailed = false
    const readSlot = (key: string): string | null => {
      try {
        return localStorage.getItem(key)
      } catch {
        readFailed = true
        return null
      }
    }
    settings.value = parseDeskSettings(parseSavedJSON(readSlot(SETTINGS_KEY)))
    run.value = upgradeRun(parseSavedJSON(readSlot(SAVE_KEY)))
    envelopeOpened.value =
      !!run.value && readSlot(ENVELOPE_KEY) === run.value.seed
    const seen = parseSavedJSON(readSlot(OUTCOMES_KEY))
    discovered.value = Array.isArray(seen)
      ? [...new Set(seen.filter((s): s is string => typeof s === 'string'))]
      : []
    endingsFound.value = restoreEndingGallery(
      parseSavedJSON(readSlot(ENDINGS_KEY)),
    )
    rewardArchive.value = migrateFoundEndings(
      restoreRewardArchive(parseSavedJSON(readSlot(REWARD_KEY))),
      endingsFound.value,
    )
    posthumous.value = readPosthumousSidecar(
      parseSavedJSON(readSlot(POSTHUMOUS_KEY)),
    )
    // A security exception on one storage slot does not erase a valid saved run
    // or authorize overwriting an unreadable neighboring slot.
    if (!readFailed) {
      recordEnding()
      persist()
      // Endings filed before quests existed still count toward the archive
      // objectives, once each and for lifetime progress only.
      const quests = useQuestStore()
      for (const ending of endingsFound.value)
        quests.recordReceipt(DESK_QUEST_GAME, deskEndingReceipt(ending), [
          'ending-filed',
        ])
    }
    loaded.value = true
    void loadPlaybookLiveText('shifting-desks', SHIFTING_DESKS_LIVE_TEXT).then(
      (changed) => {
        if (changed && run.value) run.value = { ...run.value }
      },
    )
  }

  // `daily` deals today's Daily Memo seed, the same run for everyone.
  function start(
    jobId: string,
    options: { daily?: boolean; identity?: Partial<EmployeeIdentity> } = {},
  ): void {
    const seed = options.daily
      ? dailySeed()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    printReceipt.value = null
    run.value = newRun(seed, jobId, options.identity)
    newlyEarnedMilestones.value = []
    usePlaybookRunReviewStore().begin('shifting-desks', seed)
    envelopeOpened.value = false
    persist()
    reportQuests(['shift-started'])
  }

  /** Performance Objectives: each metric once, for the action that caused it. */
  function reportQuests(metrics: readonly string[]): void {
    if (!metrics.length) return
    const quests = useQuestStore()
    for (const metric of metrics) quests.record(DESK_QUEST_GAME, metric)
  }

  function choose(choiceId: string, options: ChooseOptions = {}): void {
    if (!run.value) return
    const prev = run.value
    const before = run.value.log.length
    run.value = chooseInRun(run.value, choiceId, options)
    if (run.value.log.length === before) return
    awardShiftEnd(prev.status, run.value)
    rollSerial.value += 1
    const id = run.value.departmentOutcome
    if (id && !discovered.value.includes(id))
      discovered.value = [...discovered.value, id]
    const endingsBefore = endingsFound.value
    recordEnding(true)
    persist()
    reportQuests(deskChoiceMetrics(prev, run.value))
    // A newly filed ending counts once for the life of the quest record, so
    // erasing progress and finding it again does not pay twice.
    for (const ending of endingsFound.value)
      if (!endingsBefore.includes(ending))
        useQuestStore().recordReceipt(
          DESK_QUEST_GAME,
          deskEndingReceipt(ending),
          ['ending-filed'],
          true,
        )
  }

  // True when this run reached an ending the gallery had not seen yet.
  function recordEnding(announce = false): boolean {
    if (!run.value) return false
    if (run.value.pending) return false
    if (run.value.status !== 'complete' && run.value.status !== 'eliminated')
      return false
    const ending = endingFor(run.value)
    if (!ending) return false
    const before = endingsFound.value.length
    if (!endingsFound.value.includes(ending.id))
      endingsFound.value = [...endingsFound.value, ending.id]
    const receipt = receiptFor(run.value, new Date().toISOString())
    if (!receipt) return endingsFound.value.length !== before
    const previousArchive = rewardArchive.value
    rewardArchive.value = recordReward(
      previousArchive,
      receipt,
      endingsFound.value,
    )
    // Only a run finished in play is judged; load() restores silently.
    if (announce) {
      newlyEarnedMilestones.value = newMilestonesForRun(
        previousArchive,
        rewardArchive.value,
        receipt.id,
      )
      award(
        completionAchievements(
          previousArchive,
          rewardArchive.value,
          receipt.id,
          endingsFound.value,
          run.value,
        ),
      )
    }
    return (
      endingsFound.value.length !== before ||
      previousArchive !== rewardArchive.value
    )
  }

  function useInstant(which: 'favor' | 'mutation'): void {
    if (!run.value) return
    const before = run.value
    run.value = useInstantInRun(run.value, which)
    persist()
    award(instantAchievements(before, run.value))
    reportQuests(deskInstantMetrics(before, run.value))
  }

  /** Fires catalog codes at the deed; the achievement store ignores repeats. */
  function award(codes: string[]): void {
    if (!codes.length) return
    const achievements = useAchievementStore()
    for (const code of codes) void achievements.rewardAchievementByCode(code)
  }

  function openEnvelope(): void {
    envelopeOpened.value = true
    try {
      if (run.value) localStorage.setItem(ENVELOPE_KEY, run.value.seed)
    } catch {
      return
    }
  }

  function awardShiftEnd(previous: RunState['status'], after: RunState): void {
    if (previous !== 'playing' || after.status === 'playing') return
    const achievements = useAchievementStore()
    if (after.department === 'orientation' && after.status !== 'eliminated')
      void achievements.rewardAchievementByCode(
        'shifting-desks-survived-review',
      )
    if (after.status === 'complete')
      void achievements.rewardAchievementByCode(
        'shifting-desks-faced-the-board',
      )
  }

  function descend(): void {
    if (!run.value) return
    const previous = run.value.department
    const before = run.value
    run.value = descendRun(run.value)
    persist()
    reportQuests(deskDescendMetrics(before, run.value))
    if (
      previous !== 'sub-level-zero' &&
      run.value.department === 'sub-level-zero'
    )
      void useAchievementStore().rewardAchievementByCode(
        'shifting-desks-sub-level-zero',
      )
  }

  function advance(): void {
    if (!run.value) return
    run.value = advanceRun(run.value)
    persist()
  }

  function selectPrintReceipt(receipt: RunReceipt): void {
    printReceipt.value = receipt
  }

  function quit(): void {
    printReceipt.value = null
    newlyEarnedMilestones.value = []
    run.value = null
    persist()
  }

  return {
    run,
    settings,
    setSetting,
    resetSettings,
    resetProgress,
    exportBackup,
    importBackup,
    envelopeOpened,
    useInstant,
    openEnvelope,
    discovered,
    endingsFound,
    rewardArchive,
    posthumous,
    posthumousSource,
    openPosthumous,
    choosePosthumousOption,
    restartPosthumous,
    printReceipt,
    selectPrintReceipt,
    newlyEarnedMilestones,
    archiveUnlocked,
    loaded,
    rollSerial,
    card,
    outcome,
    finished,
    transition,
    descend,
    load,
    start,
    choose,
    advance,
    quit,
  }
})
