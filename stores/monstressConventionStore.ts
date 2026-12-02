import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { usePlaybookKitStore } from '~/stores/playbookKitStore'
import { useAchievementStore } from '~/stores/achievementStore'
import { useUserStore } from '~/stores/userStore'
import { performFetch } from '~/stores/utils'
import {
  beginNextChapter,
  newCase,
  newChapterFive,
  newChapterSix,
  newChapterFour,
  newChapterThree,
  newChapterTwo,
  monstrexxKitId,
  performAction,
  restoreCase,
  switchInvestigator,
  travel,
  trimTranscript,
  type CaseAction,
  type CaseState,
  type RoomId,
} from '~/utils/monstressConvention/prologue'
import { travelRoute } from '~/utils/monstressConvention/navigation'
import { sideKeepsakes } from '~/utils/monstressConvention/romance'
import { ledgerKeepsakes } from '~/utils/monstressConvention/scrapbookLedger'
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

export const useMonstressConventionStore = defineStore(
  'monstressConvention',
  () => {
    const user = useUserStore()
    const kit = usePlaybookKitStore()
    const authorized = ref(false)
    const checking = ref(false)
    const opened = ref(false)
    const hasSavedCase = ref(false)
    const accountId = ref<number | null>(null)
    const feedback = ref('')
    const state = ref<CaseState>(newCase())
    const runs = ref<CaseRun[]>([])
    let runsUnreadable = false
    const storageWarning = ref('')
    const activeCutscene = ref<Cutscene | null>(null)
    const currentLine = computed(
      () =>
        feedback.value ||
        state.value.transcript[state.value.transcript.length - 1] ||
        '',
    )
    const chapterTwoUnlocked = computed(() =>
      runs.value.some((run) => CHAPTER_TWO_OPENERS.includes(run.ending)),
    )
    const chapterThreeUnlocked = computed(() =>
      runs.value.some((run) => CHAPTER_THREE_OPENERS.includes(run.ending)),
    )
    const chapterFourUnlocked = computed(() =>
      runs.value.some((run) => CHAPTER_FOUR_OPENERS.includes(run.ending)),
    )
    const chapterFiveUnlocked = computed(() =>
      runs.value.some((run) => CHAPTER_FIVE_OPENERS.includes(run.ending)),
    )
    const chapterSixUnlocked = computed(() =>
      runs.value.some((run) => CHAPTER_SIX_OPENERS.includes(run.ending)),
    )
    const saveKey = computed(
      () => 'kr-monstress-case-v2-' + (user.user?.id ?? 'guest'),
    )
    const runsKey = computed(() => saveKey.value + '-runs')

    function loadRuns(): void {
      runs.value = []
      runsUnreadable = false
      try {
        const raw = localStorage.getItem(runsKey.value)
        if (!raw) return
        const parsed: unknown = JSON.parse(raw)
        if (!Array.isArray(parsed)) throw new Error('unreadable case files')
        runs.value = parseRuns(parsed, 'mature')
      } catch {
        runsUnreadable = true
      }
    }

    function storeRuns(next: CaseRun[]): void {
      runs.value = next
      if (!import.meta.client || runsUnreadable) return
      try {
        localStorage.setItem(runsKey.value, JSON.stringify(next))
      } catch {
        storageWarning.value = 'This browser cannot save case files.'
      }
    }

    async function verifyAccess(): Promise<void> {
      authorized.value = false
      if (!user.isAdmin || !user.showMature || !user.token) return
      checking.value = true
      try {
        const response = await performFetch<{ canPlay: boolean }>(
          '/api/monstress-convention/access',
          {},
          1,
        )
        authorized.value = response.success && response.data?.canPlay === true
        if (authorized.value && accountId.value !== user.user?.id) {
          accountId.value = user.user?.id ?? null
          state.value = newCase()
          feedback.value = ''
          opened.value = true
          load()
          kit.open(monstrexxKitId(accountId.value ?? 0))
          for (const page of ledgerKeepsakes(state.value))
            kit.unlock('moments', page)
        }
      } catch {
        authorized.value = false
      } finally {
        checking.value = false
      }
    }

    function load(): void {
      hasSavedCase.value = false
      if (!authorized.value || !import.meta.client) return
      loadRuns()
      try {
        const raw = localStorage.getItem(saveKey.value)
        if (!raw) return
        const restored = restoreCase(JSON.parse(raw))
        if (!restored) {
          storageWarning.value =
            'Save data is unreadable and has been left untouched.'
          return
        }
        state.value = restored
        hasSavedCase.value = true
        storageWarning.value = ''
      } catch {
        storageWarning.value =
          'Save data is unreadable and has been left untouched.'
      }
    }

    function persist(): void {
      if (!authorized.value || !import.meta.client || storageWarning.value)
        return
      try {
        localStorage.setItem(saveKey.value, JSON.stringify(state.value))
        hasSavedCase.value = true
      } catch {
        storageWarning.value = 'This browser cannot save progress.'
      }
    }

    function commit(given: CaseState): void {
      if (!authorized.value) return
      const next = trimTranscript(given)
      const prev = state.value
      activeCutscene.value =
        cutsceneTriggeredBy(state.value, next, 'mature') ?? activeCutscene.value
      state.value = next
      feedback.value = ''
      if (next.flags.includes('double-murder-discovered'))
        kit.unlock('moments', 'double-murder')
      if (
        next.flags.includes('odette-met') &&
        next.flags.includes('violet-met')
      )
        kit.unlock('moments', 'two-ghosts')
      if (next.flags.includes('odette-hired-us'))
        kit.unlock('moments', 'dead-client')
      if (next.flags.includes('fangs-returned'))
        kit.unlock('moments', 'rental-fangs')
      if (next.flags.includes('ghost-kiss')) kit.unlock('moments', 'cold-kiss')
      if (next.flags.includes('reel-running'))
        kit.unlock('moments', 'midnight-matinee')
      if (next.evidence.includes('sleeve-face'))
        kit.unlock('moments', 'scratched-sleeve')
      if (next.flags.includes('chapter-two-filed'))
        kit.unlock('moments', 'francesca-confesses')
      if (next.flags.includes('records-hosed'))
        kit.unlock('moments', 'hosed-gold')
      if (next.evidence.includes('pawned-hexblade'))
        kit.unlock('moments', 'number-three')
      if (next.flags.includes('chapter-three-filed'))
        kit.unlock('moments', 'not-laguna')
      if (next.flags.includes('chapter-four-filed'))
        kit.unlock('moments', 'seems-cleared')
      if (next.flags.includes('chapter-five-filed'))
        kit.unlock('moments', 'gone-for-ice')
      if (next.evidence.includes('nice-wig'))
        kit.unlock('moments', 'nobody-asks')
      if (next.flags.includes('countess-unmasked'))
        kit.unlock('moments', 'last-call-crypt')
      for (const keepsake of sideKeepsakes(next, 'mature'))
        kit.unlock('moments', keepsake)
      for (const page of ledgerKeepsakes(next)) kit.unlock('moments', page)
      if (next.ending) kit.unlock('endings', next.ending)
      if (next.ending && !prev.ending)
        storeRuns(
          recordRun(runs.value, next, 'mature', new Date().toISOString()),
        )
      awardAchievements(prev, next)
      persist()
    }

    // Achievements follow the action that changed the case; a loaded save
    // only becomes the next comparison's starting point.
    function awardAchievements(prev: CaseState, next: CaseState): void {
      const endingsSeen = MONSTRIQUE_ENDINGS.filter((id) =>
        kit.isUnlocked('endings', id),
      )
      const achievements = useAchievementStore()
      for (const code of achievementsFor(prev, next, endingsSeen))
        void achievements.rewardAchievementByCode(code)
    }

    function forgetCase(): boolean {
      if (!authorized.value || !import.meta.client) return false
      try {
        localStorage.removeItem(saveKey.value)
        localStorage.removeItem(runsKey.value)
      } catch {
        storageWarning.value = 'Could not erase the studio case on this device.'
        return false
      }
      state.value = newCase()
      hasSavedCase.value = false
      runs.value = []
      runsUnreadable = false
      feedback.value = ''
      activeCutscene.value = null
      storageWarning.value = ''
      return true
    }

    function begin(): void {
      if (!authorized.value) return
      commit(newCase(nextCaseSeed(runs.value)))
      activeCutscene.value = null
      opened.value = true
    }

    function continueChapter(): void {
      if (!authorized.value) return
      const result = beginNextChapter(state.value)
      if (result.changed) commit(result.state)
      else feedback.value = result.line
    }

    function beginChapterTwoCase(): void {
      if (!authorized.value || !chapterTwoUnlocked.value) return
      commit(newChapterTwo(nextCaseSeed(runs.value)))
      activeCutscene.value = null
      opened.value = true
    }

    function beginChapterThreeCase(): void {
      if (!authorized.value || !chapterThreeUnlocked.value) return
      commit(newChapterThree(nextCaseSeed(runs.value)))
      activeCutscene.value = null
      opened.value = true
    }

    function beginChapterFourCase(): void {
      if (!authorized.value || !chapterFourUnlocked.value) return
      commit(newChapterFour(nextCaseSeed(runs.value)))
      activeCutscene.value = null
      opened.value = true
    }

    function beginChapterFiveCase(): void {
      if (!authorized.value || !chapterFiveUnlocked.value) return
      commit(newChapterFive(nextCaseSeed(runs.value)))
      activeCutscene.value = null
      opened.value = true
    }

    function beginChapterSixCase(): void {
      if (!authorized.value || !chapterSixUnlocked.value) return
      commit(newChapterSix(nextCaseSeed(runs.value)))
      activeCutscene.value = null
      opened.value = true
    }

    function finishCutscene(): void {
      activeCutscene.value = null
    }

    function takeAction(action: CaseAction): void {
      if (!authorized.value) return
      const result = performAction(state.value, {
        ...action,
        romance: kit.settings.romance !== 'off',
      })
      if (result.changed) commit(result.state)
      else feedback.value = result.line
    }

    function move(room: RoomId): void {
      if (!authorized.value) return
      const result = travel(state.value, room)
      if (result.changed) commit(result.state)
      else feedback.value = result.line
    }

    function travelTo(room: RoomId): void {
      if (!authorized.value) return
      const result = travelRoute(state.value, room)
      if (result.changed) commit(result.state)
      else feedback.value = result.line
    }

    function switchActor(): void {
      if (!authorized.value) return
      const result = switchInvestigator(state.value)
      if (result.changed) commit(result.state)
      else feedback.value = result.line
    }

    return {
      authorized,
      checking,
      opened,
      hasSavedCase,
      state,
      runs,
      currentLine,
      storageWarning,
      activeCutscene,
      finishCutscene,
      verifyAccess,
      load,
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
  },
)
