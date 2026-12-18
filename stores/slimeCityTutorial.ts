// /stores/slimeCityTutorial.ts
/**
 * New-player tutorial (Silas, 2026-12-03 PT: "we should have a full tutorial
 * for new users"). Owns only the coach: which step is up, whether this device
 * has seen it, and which screen the tour shows. The rigged match itself is
 * dealt and played by the Clash board; its script is utils/slimeCity/tutorial.
 * It never touches Meat, rewards or the account wallet.
 */
import { defineStore } from 'pinia'
import { computed, ref, shallowRef, watch } from 'vue'
import { useSlimeCityStore } from './slimeCity'
import { useGameExperienceStore } from './gameExperienceStore'
import {
  readTutorialDone,
  writeTutorialDone,
} from './helpers/slimeCityTutorialPreference'
import {
  TUTORIAL_BATTLE,
  TUTORIAL_TOUR,
  tutorialAllowsFight,
  tutorialAllowsPlay,
  tutorialStepDone,
  type TutorialTourStep,
} from '~/utils/slimeCity/tutorial'
import { SLIME_CITY_EXPERIENCE } from '~/utils/gameExperience/games/slimeCity'
import type { ClashState } from '~/utils/slimeCity/clash'
import type { Side } from '~/utils/slimeCity/prototypes'

export type TutorialPhase = 'idle' | 'offer' | 'battle' | 'tour'

export const useSlimeCityTutorialStore = defineStore(
  'slimeCityTutorial',
  () => {
    const lab = useSlimeCityStore()
    const phase = ref<TutorialPhase>('idle')
    const step = ref(0)
    const deviceDone = ref(false)
    const offered = ref(false)
    const board = shallowRef<ClashState | null>(null)

    const done = computed(() => deviceDone.value || lab.tutorialSeen)
    // An account story that loads after a guest one may already say "seen".
    watch(done, (seen) => {
      if (seen && phase.value === 'offer') phase.value = 'idle'
    })
    const battleStep = computed(() =>
      phase.value === 'battle' ? TUTORIAL_BATTLE[step.value] : undefined,
    )
    const tourStep = computed(() =>
      phase.value === 'tour' ? TUTORIAL_TOUR[step.value] : undefined,
    )
    const total = computed(() => TUTORIAL_BATTLE.length + TUTORIAL_TOUR.length)
    const position = computed(
      () =>
        step.value + 1 + (phase.value === 'tour' ? TUTORIAL_BATTLE.length : 0),
    )
    /** A reading step pauses the board's automatic beats until NEXT. */
    const hold = computed(() => battleStep.value?.mode === 'read')
    const allowsFight = computed(() => tutorialAllowsFight(battleStep.value))
    function allowsPlay(card: string, side: Side, lane: number): boolean {
      const s = board.value
      return !!s && tutorialAllowsPlay(battleStep.value, s, card, side, lane)
    }
    /** The CSS selector the coach mark rings, if any. */
    const target = computed(() => {
      const s = board.value
      if (battleStep.value) return s ? (battleStep.value.target?.(s) ?? '') : ''
      return tourStep.value?.target ?? ''
    })

    /** Controls the coach card must not cover besides the ringed one. */
    const keep = computed(() => {
      const s = board.value
      return s && battleStep.value?.keep ? battleStep.value.keep(s) : []
    })

    function hydrate(): void {
      deviceDone.value = readTutorialDone()
    }
    /** First visit: offer the tutorial once, on the title screen. */
    function offerIfNew(): void {
      if (done.value || offered.value || phase.value !== 'idle') return
      offered.value = true
      phase.value = 'offer'
    }
    function start(): void {
      offered.value = true
      board.value = null
      step.value = 0
      phase.value = 'battle'
      lab.view = 'clash'
    }
    /** The board reports every move; act and watch steps finish on their own. */
    function observe(s: ClashState): void {
      board.value = s
      while (tutorialStepDone(battleStep.value, s)) step.value++
    }
    function next(): void {
      if (phase.value === 'battle') {
        if (step.value + 1 < TUTORIAL_BATTLE.length) {
          step.value++
          if (board.value) observe(board.value)
        } else beginTour()
        return
      }
      if (phase.value === 'tour') {
        if (step.value + 1 < TUTORIAL_TOUR.length) {
          step.value++
          showScreen(TUTORIAL_TOUR[step.value]!)
        } else finish()
      }
    }
    function beginTour(): void {
      step.value = 0
      phase.value = 'tour'
      board.value = null
      showScreen(TUTORIAL_TOUR[0]!)
    }
    function showScreen(tour: TutorialTourStep): void {
      if (tour.screen === 'vs') lab.showVs()
      else if (tour.screen === 'tower') lab.showTower()
      else if (tour.screen === 'rewards') lab.showRewards()
      else if (tour.screen === 'cards' || tour.screen === 'deck') {
        if (lab.view !== 'cards') lab.showCards()
        lab.collectionPane = tour.screen === 'deck' ? 'deck' : 'gallery'
      }
    }
    function remember(status: 'completed' | 'dismissed'): void {
      deviceDone.value = true
      writeTutorialDone()
      lab.markTutorialSeen()
      useGameExperienceStore().recordIntro(SLIME_CITY_EXPERIENCE.key, status)
    }
    /** Done with the tour: back to VS to play for real. */
    function finish(): void {
      remember('completed')
      phase.value = 'idle'
      step.value = 0
      board.value = null
      lab.showVs()
    }
    /** Skip from any step. A skipped fight drops you at VS, never mid-board. */
    function skip(): void {
      const wasBattle = phase.value === 'battle'
      remember('dismissed')
      phase.value = 'idle'
      step.value = 0
      board.value = null
      if (wasBattle) lab.showVs()
    }
    /** Leaving Slime City: an unanswered offer returns next visit. */
    function close(): void {
      if (phase.value === 'offer') phase.value = 'idle'
      else if (phase.value !== 'idle') skip()
    }
    /** Rules first: the offer steps aside and returns next visit. */
    function readRules(): void {
      if (phase.value === 'offer') phase.value = 'idle'
      useGameExperienceStore().openGuide(SLIME_CITY_EXPERIENCE.key)
    }
    /** Leaving the tutorial board by any other door ends the lesson. */
    function leftBoard(): void {
      if (phase.value === 'battle') skip()
    }

    return {
      phase,
      step,
      done,
      battleStep,
      tourStep,
      total,
      position,
      hold,
      allowsFight,
      allowsPlay,
      target,
      keep,
      hydrate,
      offerIfNew,
      start,
      observe,
      next,
      skip,
      finish,
      close,
      readRules,
      leftBoard,
    }
  },
)
