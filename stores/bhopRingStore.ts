// Bhop Ring on this device: settings, records and the run in progress. The
// shared game save carries them to the player's account.
import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { performFetch } from '~/stores/utils'
import { useAchievementStore } from '~/stores/achievementStore'
import { useGameSaveStore } from '~/stores/gameSaveStore'
import { useQuestStore } from '~/stores/questStore'
import { useUserStore } from '~/stores/userStore'
import {
  safeGetLocalStorage,
  safeParseObject,
  safeRemoveLocalStorage,
  safeSetLocalStorage,
} from '~/stores/helpers/safeStorage'
import { ENEMY_KINDS, type EnemyKind } from '~/utils/bhopRing/enemies'
import { readRunSave, type BhopRun, type RunSave } from '~/utils/bhopRing/run'
import {
  BHOP_GAME,
  BHOP_KEYS,
  DEFAULT_BHOP_SETTINGS,
  NEW_BHOP_PROGRESS,
  clearAwards,
  readBhopProgress,
  readBhopSettings,
  type BhopProgress,
  type BhopSettings,
} from '~/utils/bhopRing/save'

type ReviewDraft = {
  note: string
  sending: boolean
  error: string
  receipt: number | null
}

export const useBhopRingStore = defineStore('bhopRing', () => {
  const user = useUserStore()
  const saves = useGameSaveStore()
  const quests = useQuestStore()
  const achievements = useAchievementStore()

  const settings = ref<BhopSettings>({ ...DEFAULT_BHOP_SETTINGS })
  const progress = ref<BhopProgress>({ ...NEW_BHOP_PROGRESS })
  const savedRun = ref<RunSave | null>(null)
  const reviews = ref<Record<string, ReviewDraft>>({})

  const canManage = computed(
    () => user.isLoggedIn && (user.isAdmin || user.isFamily),
  )

  const keep = (key: string, value: unknown) =>
    safeSetLocalStorage(key, JSON.stringify(value))

  function read() {
    settings.value = readBhopSettings(
      safeParseObject(safeGetLocalStorage(BHOP_KEYS.settings)),
    )
    progress.value = readBhopProgress(
      safeParseObject(safeGetLocalStorage(BHOP_KEYS.progress)),
    )
    savedRun.value = readRunSave(
      safeParseObject(safeGetLocalStorage(BHOP_KEYS.run)),
    )
    quests.load(BHOP_GAME)
  }

  async function open() {
    read()
    await saves.prepare(BHOP_GAME)
    read()
    saves.watch(BHOP_GAME)
  }

  function close() {
    saves.unwatch(BHOP_GAME)
  }

  function changeSettings(patch: Partial<BhopSettings>) {
    settings.value = readBhopSettings({ ...settings.value, ...patch })
    keep(BHOP_KEYS.settings, settings.value)
  }

  function changeProgress(patch: Partial<BhopProgress>) {
    progress.value = { ...progress.value, ...patch }
    keep(BHOP_KEYS.progress, progress.value)
  }

  function keepRun(run: BhopRun) {
    savedRun.value = run.save()
    if (savedRun.value) keep(BHOP_KEYS.run, savedRun.value)
    else safeRemoveLocalStorage(BHOP_KEYS.run)
  }

  function startRun(run: BhopRun) {
    changeProgress({ runs: progress.value.runs + 1 })
    keepRun(run)
  }

  const award = (key: string) =>
    void achievements.rewardAchievementByCode(`${BHOP_GAME}-${key}`)

  function roundCleared(run: BhopRun) {
    const { result } = run
    if (!result) return
    const { value } = progress
    changeProgress({
      clears: value.clears + 1,
      bestRound: Math.max(value.bestRound, result.round),
      bestScore: Math.max(value.bestScore, run.score),
      topSpeed: Math.max(value.topSpeed, result.topSpeed),
      bestChain: Math.max(value.bestChain, result.bestChain),
    })
    quests.record(BHOP_GAME, 'round-cleared')
    if (result.hits === 0) quests.record(BHOP_GAME, 'clean-round')
    if (result.topSpeed >= 20) quests.record(BHOP_GAME, 'fast-round')
    clearAwards(result, run.roster).forEach(award)
    keepRun(run)
  }

  function enemyDrafted(run: BhopRun, kind: EnemyKind) {
    quests.record(BHOP_GAME, 'enemy-drafted')
    if (!progress.value.met.includes(kind)) {
      changeProgress({ met: [...progress.value.met, kind] })
      if (progress.value.met.length === ENEMY_KINDS.length) award('full-zoo')
    }
    keepRun(run)
  }

  function resetProgress() {
    progress.value = { ...NEW_BHOP_PROGRESS, met: [] }
    keep(BHOP_KEYS.progress, progress.value)
    savedRun.value = null
    safeRemoveLocalStorage(BHOP_KEYS.run)
  }

  function review(target: string): ReviewDraft {
    reviews.value[target] ??= {
      note: '',
      sending: false,
      error: '',
      receipt: null,
    }
    return reviews.value[target]!
  }

  async function sendReview(target: string) {
    const draft = review(target)
    if (draft.sending || !draft.note.trim()) return
    draft.sending = true
    draft.error = ''
    draft.receipt = null
    try {
      const result = await performFetch<{ id: number }>(
        '/api/bhop-ring/admin-review',
        {
          method: 'POST',
          body: JSON.stringify({ target, note: draft.note.trim() }),
        },
      )
      if (!result.success || !result.data?.id) {
        draft.error = result.message || 'Could not send the note.'
        return
      }
      draft.receipt = result.data.id
      draft.note = ''
    } finally {
      draft.sending = false
    }
  }

  return {
    settings,
    progress,
    savedRun,
    reviews,
    canManage,
    open,
    close,
    changeSettings,
    startRun,
    roundCleared,
    enemyDrafted,
    keepRun,
    resetProgress,
    review,
    sendReview,
  }
})
