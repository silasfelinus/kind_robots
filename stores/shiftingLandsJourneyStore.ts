import { usePlaybookRunReviewStore } from '~/stores/playbookRunReviewStore'
import { defineStore } from 'pinia'
import { journeyCharacterSheet } from '~/utils/shiftingLands/progression'
import {
  migrateJourneyLedger,
  restoreJourneyLedger,
  stepJourneyLedger,
  type JourneyLedgerAction,
  type JourneyLedger,
} from '~/utils/shiftingLands/saveLedger'
import {
  activeFiveLandEncounter,
  findFiveLandCard,
} from '~/utils/shiftingLands/authoredFiveLands'
import {
  encounterArt,
  landScenery,
  locationArt,
  outcomeArt,
  trialArt,
} from '~/utils/shiftingLands/sceneArt'
import {
  trialForLand,
  canChooseTrial,
  type TrialResult,
} from '~/utils/shiftingLands/authoredBosses'
import {
  restoreJourneyLedgerV5,
  stepJourneyLedgerV5,
  type JourneyActionV5,
  type JourneyLedgerV5,
} from '~/utils/shiftingLands/saveLedgerV5'
import {
  restoreJourneyLedgerV4,
  stepJourneyLedgerV4,
  type JourneyLedgerV4,
} from '~/utils/shiftingLands/saveLedgerV4'
import {
  restoreJourneyLedgerV6,
  stepJourneyLedgerV6,
  v6CharacterSheet,
  type JourneyActionV6,
  type JourneyLedgerV6,
} from '~/utils/shiftingLands/saveLedgerV6'
import {
  activeV6Card,
  choiceLock,
  choiceSpends,
  SPENDABLE_DEEDS,
  v6Card,
  SHIFTING_LANDS_LIVE_TEXT,
  type V6Choice,
} from '~/utils/shiftingLands/deckV6'
import { authoredEndingV6 } from '~/utils/shiftingLands/endingsV6'
import { authoredEndingV7 } from '~/utils/shiftingLands/endingsV7'
import {
  emptySharedEndingsRecord,
  readSharedEndingsRecord,
  sharedEndingId,
  sharedEndingPlate,
  sharedScrapbook,
  withSharedEnding,
} from '~/utils/shiftingLands/endingPlates'
import { worldEchoesV7 } from '~/utils/shiftingLands/worldEchoesV7'
import { kitchenNoviceQuestEchoesV8 } from '~/utils/shiftingLands/followerEchoesV8'
import {
  restoreJourneyLedgerV7,
  stepJourneyLedgerV7,
  type JourneyActionV7,
  type JourneyLedgerV7,
} from '~/utils/shiftingLands/saveLedgerV7'
import {
  trialForLandV7,
  canChooseTrialV7,
  canPrepareTrialV7,
} from '~/utils/shiftingLands/trialRulesV7'
import { trialForLandV8 } from '~/utils/shiftingLands/trialRulesV8'
import {
  restoreJourneyLedgerV8,
  stepJourneyLedgerV8,
  type JourneyLedgerV8,
} from '~/utils/shiftingLands/saveLedgerV8'
import {
  restoreJourneyLedgerV9,
  stepJourneyLedgerV9,
  kitchenNoviceOptionsV9,
  kitchenNoviceStatusV9,
  kitchenNoviceEchoesV9,
  v9CharacterSheet,
  type JourneyActionV9,
  type JourneyLedgerV9,
  type KitchenNoviceChoiceV9,
} from '~/utils/shiftingLands/saveLedgerV9'
import {
  activeCardV10,
  cardForLedgerV10,
  journeyCharacter,
  newJourneyLedgerV10,
  onPersonalRoad,
  readCheckFor,
  restoreJourneyLedgerV10,
  stepJourneyLedgerV10,
  v10CharacterSheet,
  v9View,
  type JourneyLedgerV10,
} from '~/utils/shiftingLands/saveLedgerV10'
import type { ShiftingCharacter } from '~/utils/shiftingLands/characters'
import {
  emptyPersonalEndingsRecord,
  personalEndingPlate,
  personalEndingV10,
  personalScrapbook,
  readPersonalEndingsRecord,
  withPersonalEnding,
} from '~/utils/shiftingLands/personalEndings'
import {
  journeyDeedCodes,
  type DeedAction,
  type DeedLedger,
} from '~/utils/shiftingLands/journeyDeeds'
import { computed, ref } from 'vue'
import { useAchievementStore } from './achievementStore'
import { useQuestStore } from './questStore'
import {
  journeyQuestMetrics,
  type QuestLedger,
} from '~/utils/shiftingLands/journeyQuests'
import { loadPlaybookLiveText } from './utils/playbookLiveText'
import {
  JOURNEY_WORLD,
  reachableLocations,
  type BossApproach,
  type Skill,
  type EncounterApproach,
} from '~/utils/shiftingLands/journey'
import {
  activeAuthoredEncounter,
  type AuthoredJourneyState,
  type AuthoredResult,
} from '~/utils/shiftingLands/authoredJourney'

const SAVE_KEY = 'kr.shiftingLands.journeyLedger.v10'
// Shared quest board and save slug (utils/quests, utils/gameSaves).
const QUEST_GAME = 'zuzu-shifting-lands'
const LEGACY_V9_SAVE_KEY = 'kr.shiftingLands.journeyLedger.v9'
const LEGACY_V8_SAVE_KEY = 'kr.shiftingLands.journeyLedger.v8'
const LEGACY_V7_SAVE_KEY = 'kr.shiftingLands.journeyLedger.v7'
const LEGACY_V6_SAVE_KEY = 'kr.shiftingLands.journeyLedger.v6'
const LEGACY_V5_SAVE_KEY = 'kr.shiftingLands.journeyLedger.v5'
const LEGACY_V4_SAVE_KEY = 'kr.shiftingLands.journeyLedger.v4'
const LEGACY_V3_SAVE_KEY = 'kr.shiftingLands.journeyLedger.v3'
const LEGACY_SAVE_KEY = 'kr.shiftingLands.authoredJourney.v2'
// t-053: each premade's own endings found, across every journey, for the
// scrapbook. Separate from the journey save, so a new journey never clears it.
const PERSONAL_ENDINGS_KEY = 'kr.shiftingLands.personalEndings.v1'
// Every shared ending this player has reached, across every journey, for the
// scrapbook. Kept apart from the journey save like the personal record.
const SHARED_ENDINGS_KEY = 'kr.shiftingLands.sharedEndings.v1'

export type JourneyResult = Omit<AuthoredResult, 'roll'> & {
  roll: AuthoredResult['roll'] | null
  success: boolean
}

export const useShiftingLandsJourneyStore = defineStore(
  'shiftingLandsJourney',
  () => {
    const ledger = ref<
      | JourneyLedger
      | JourneyLedgerV4
      | JourneyLedgerV5
      | JourneyLedgerV6
      | JourneyLedgerV7
      | JourneyLedgerV8
      | JourneyLedgerV9
      | JourneyLedgerV10
    >(newJourneyLedgerV10(20261011))
    const session = computed(() => ledger.value.current)
    const state = computed(() => session.value.journey)
    // t-052: who is walking. V10 records a chosen character; older saves were
    // all Zuzu's journeys and keep playing under their own rules.
    const character = computed(() => journeyCharacter(ledger.value))
    const skills = computed(() => character.value.skills)
    const checkReading = (skill: Skill, target: number, modifier = 0) =>
      readCheckFor(character.value, skill, target, modifier)
    const needsCharacter = ref(false)
    const followerLedger = computed(() =>
      ledger.value.version === 10
        ? v9View(ledger.value)
        : ledger.value.version === 9
          ? ledger.value
          : null,
    )
    const characterSheet = computed(() =>
      ledger.value.version === 10
        ? v10CharacterSheet(ledger.value)
        : ledger.value.version === 9
          ? v9CharacterSheet(ledger.value)
          : ledger.value.version === 6 ||
              ledger.value.version === 7 ||
              ledger.value.version === 8
            ? v6CharacterSheet(ledger.value.current, ledger.value.usedRewards)
            : journeyCharacterSheet(
                ledger.value.current as AuthoredJourneyState,
                ledger.value.usedRewards,
              ),
    )
    // t-053: a personal road shows the traveler's own choices on shared cards.
    const sharedCard = (id: string) => v6Card(id) ?? findFiveLandCard(id)
    const findCard = (id: string) =>
      (ledger.value.version === 10
        ? cardForLedgerV10(ledger.value, id)
        : null) ?? sharedCard(id)
    const lockFor = (choice: V6Choice): string | null =>
      ledger.value.version === 6 ||
      ledger.value.version === 7 ||
      ledger.value.version === 8 ||
      ledger.value.version === 9 ||
      ledger.value.version === 10
        ? choiceLock(ledger.value.current, choice)
        : null
    // t-049: what a deed-gated route uses up, shown beside its other costs.
    const spendsFor = (choice: V6Choice): string[] => {
      const run = ledger.value
      const card =
        run.version === 6 ||
        run.version === 7 ||
        run.version === 8 ||
        run.version === 9 ||
        run.version === 10
          ? activeV6Card(run.current)
          : null
      return card
        ? choiceSpends(card.id, choice).map(
            (flag) => SPENDABLE_DEEDS[flag]!.price,
          )
        : []
    }
    const marks = computed(() =>
      ledger.value.version === 6 ||
      ledger.value.version === 7 ||
      ledger.value.version === 8 ||
      ledger.value.version === 9 ||
      ledger.value.version === 10
        ? ledger.value.current.marks
        : null,
    )
    const loaded = ref(false)
    const restoreWarning = ref(false)
    const currentLand = computed(
      () => JOURNEY_WORLD.lands[state.value.landIndex]!,
    )
    const locations = computed(() => {
      const land = currentLand.value
      return state.value.layouts[land.id]!.map((id) =>
        land.locations.find((item) => item.id === id)!,
      )
    })
    const reachable = computed(() => reachableLocations(state.value))
    const resolved = computed(() =>
      state.value.resolved.filter(
        (entry) => entry.landId === currentLand.value.id,
      ),
    )
    const activeCard = computed(
      () =>
        locations.value.find((card) => card.id === state.value.active) ?? null,
    )
    const activeEncounter = computed(() =>
      ledger.value.version === 10
        ? activeCardV10(ledger.value)
        : ledger.value.version === 6 ||
            ledger.value.version === 7 ||
            ledger.value.version === 8 ||
            ledger.value.version === 9
          ? activeV6Card(ledger.value.current)
          : ledger.value.version >= 4
            ? activeFiveLandEncounter(
                ledger.value.current as AuthoredJourneyState,
              )
            : activeAuthoredEncounter(ledger.value.current),
    )
    const landArt = computed(() => landScenery(currentLand.value.id))
    const activeArt = computed(() =>
      encounterArt(
        currentLand.value.id,
        activeEncounter.value,
        activeCard.value,
      ),
    )
    const bossArt = computed(() =>
      trialArt(currentLand.value.id, currentLand.value.boss.art),
    )
    const roadArt = (locationId: string): string => {
      const land = JOURNEY_WORLD.lands.find((item) =>
        item.locations.some((location) => location.id === locationId),
      )
      const location = land?.locations.find((item) => item.id === locationId)
      return land && location ? locationArt(land.id, location) : landArt.value
    }
    const playedArt = (locationId: string): string => {
      const land = JOURNEY_WORLD.lands.find((item) =>
        item.locations.some((location) => location.id === locationId),
      )
      const location =
        land?.locations.find((item) => item.id === locationId) ?? null
      const drawnId = session.value.drawn?.[locationId]
      const encounter = drawnId ? findCard(drawnId) : null
      return land ? encounterArt(land.id, encounter, location) : landArt.value
    }
    const outcomePlate = (
      result: JourneyResult,
    ): { src: string; painted: boolean } => {
      const painted = outcomeArt(
        result.encounterId,
        result.choiceId,
        result.success,
      )
      return {
        src: painted ?? playedArt(result.locationId),
        painted: !!painted,
      }
    }
    const trialPlate = (
      result: TrialResult,
    ): { src: string; painted: boolean } => {
      const land = JOURNEY_WORLD.lands.find((item) => item.id === result.landId)
      const painted = outcomeArt(
        'trial-' + result.landId,
        result.choiceId,
        result.roll.success,
      )
      return {
        src: painted ?? trialArt(result.landId, land?.boss.art ?? null),
        painted: !!painted,
      }
    }
    const encounterHistory = computed<JourneyResult[]>(() =>
      (session.value.outcomes as Array<AuthoredResult | JourneyResult>).map(
        (result) => ({
          ...result,
          success:
            'success' in result ? result.success : !!result.roll?.success,
        }),
      ),
    )
    const lastAuthoredOutcome = computed(
      () => encounterHistory.value.at(-1) ?? null,
    )
    const currentTrial = computed(() =>
      (ledger.value.version === 8 ||
        ledger.value.version === 9 ||
        ledger.value.version === 10) &&
      state.value.phase === 'boss'
        ? trialForLandV8(currentLand.value.id)
        : ledger.value.version === 7 && state.value.phase === 'boss'
          ? trialForLandV7(currentLand.value.id)
          : ledger.value.version >= 5 && state.value.phase === 'boss'
            ? trialForLand(currentLand.value.id)
            : null,
    )
    const trialResults = computed(() =>
      ledger.value.version === 5 ||
      ledger.value.version === 6 ||
      ledger.value.version === 7 ||
      ledger.value.version === 8 ||
      ledger.value.version === 9 ||
      ledger.value.version === 10
        ? ledger.value.trialResults
        : [],
    )
    const lastTrialOutcome = computed(() => trialResults.value.at(-1) ?? null)
    const worldEchoes = computed(() =>
      followerLedger.value
        ? [
            ...worldEchoesV7(
              followerLedger.value.current,
              followerLedger.value.trialResults,
            ),
            ...(followerLedger.value.followerHistory.length
              ? kitchenNoviceEchoesV9(followerLedger.value)
              : kitchenNoviceQuestEchoesV8(
                  followerLedger.value.current,
                  followerLedger.value.trialResults,
                )),
          ]
        : ledger.value.version === 8
          ? [
              ...worldEchoesV7(ledger.value.current, ledger.value.trialResults),
              ...kitchenNoviceQuestEchoesV8(
                ledger.value.current,
                ledger.value.trialResults,
              ),
            ]
          : ledger.value.version === 7
            ? worldEchoesV7(ledger.value.current, ledger.value.trialResults)
            : [],
    )
    const kitchenNoviceOptions = computed(() =>
      followerLedger.value ? kitchenNoviceOptionsV9(followerLedger.value) : [],
    )
    const kitchenNoviceStatus = computed(() =>
      followerLedger.value
        ? kitchenNoviceStatusV9(followerLedger.value)
        : 'Not available in this saved journey',
    )
    const currentWorldEchoes = computed(() =>
      worldEchoes.value.filter((echo) => echo.landId === currentLand.value.id),
    )
    // t-053: a premade on a personal road ends on one of its own endings.
    const personalEnding = computed(() =>
      ledger.value.version === 10 &&
      ledger.value.personalDeckVersion !== undefined
        ? personalEndingV10(
            ledger.value.character.id,
            ledger.value.current,
            ledger.value.trialResults,
          )
        : null,
    )
    const sharedEnding = computed(() =>
      ledger.value.version === 7 ||
      ledger.value.version === 8 ||
      ledger.value.version === 9 ||
      ledger.value.version === 10
        ? authoredEndingV7(ledger.value.current, ledger.value.trialResults)
        : ledger.value.version === 6
          ? authoredEndingV6(ledger.value.current, ledger.value.trialResults)
          : null,
    )
    const ending = computed(() => personalEnding.value ?? sharedEnding.value)
    // The personal ending's own painting once it ships, else the painting of
    // the shared ending the road earned (no protagonist in either), else null
    // and the ending reader shows whoever walked the road.
    const endingPlate = computed(
      () =>
        (personalEnding.value
          ? personalEndingPlate(personalEnding.value.personal.endingId)
          : null) ?? sharedEndingPlate(sharedEnding.value?.title),
    )
    // The scrapbook record of every premade's own endings found so far.
    const personalEndingsFound = ref(emptyPersonalEndingsRecord())
    const personalScrapbookPages = computed(() =>
      personalScrapbook(personalEndingsFound.value),
    )
    const personalScrapbookPage = computed(
      () =>
        personalScrapbookPages.value.find(
          (page) => page.characterId === character.value.id,
        ) ?? null,
    )
    function notePersonalEnding() {
      const found = personalEnding.value?.personal
      if (!found) return
      const next = withPersonalEnding(
        personalEndingsFound.value,
        found.characterId,
        found.endingId,
      )
      if (next === personalEndingsFound.value) return
      personalEndingsFound.value = next
      if (!import.meta.client) return
      try {
        window.localStorage.setItem(PERSONAL_ENDINGS_KEY, JSON.stringify(next))
      } catch {
        // The record is a keepsake: losing a write never blocks the journey.
      }
    }
    // The scrapbook record of every shared ending reached so far.
    const sharedEndingsFound = ref(emptySharedEndingsRecord())
    const sharedScrapbookPage = computed(() =>
      sharedScrapbook(sharedEndingsFound.value),
    )
    // Endings found across the whole scrapbook: every traveler's own, then
    // the shared ones.
    const scrapbookTotals = computed(() => {
      const pages = [...personalScrapbookPages.value, sharedScrapbookPage.value]
      return {
        found: pages.reduce((sum, page) => sum + page.found, 0),
        total: pages.reduce((sum, page) => sum + page.total, 0),
      }
    })
    function noteSharedEnding() {
      if (!finished.value) return
      const found = sharedEndingId(sharedEnding.value?.title)
      if (!found) return
      const next = withSharedEnding(sharedEndingsFound.value, found)
      if (next === sharedEndingsFound.value) return
      sharedEndingsFound.value = next
      if (!import.meta.client) return
      try {
        window.localStorage.setItem(SHARED_ENDINGS_KEY, JSON.stringify(next))
      } catch {
        // The record is a keepsake: losing a write never blocks the journey.
      }
    }
    const canTrial = (choiceId: string): boolean => {
      const choice = currentTrial.value?.choices.find(
        (item) => item.id === choiceId,
      )
      if (!choice) return false
      if (
        ledger.value.version === 7 ||
        ledger.value.version === 8 ||
        ledger.value.version === 9 ||
        ledger.value.version === 10
      )
        return canChooseTrialV7(
          choice,
          ledger.value.current,
          ledger.value.prepared,
        )
      return canChooseTrial(choice, session.value.flags, state.value.provisions)
    }
    const preparedTrial = computed(
      () =>
        (ledger.value.version === 7 ||
          ledger.value.version === 8 ||
          ledger.value.version === 9 ||
          ledger.value.version === 10) &&
        ledger.value.prepared.includes(currentLand.value.id),
    )
    const canPrepareTrial = computed(
      () =>
        (ledger.value.version === 7 ||
          ledger.value.version === 8 ||
          ledger.value.version === 9 ||
          ledger.value.version === 10) &&
        canPrepareTrialV7(ledger.value.current, ledger.value.prepared),
    )
    const currentShift = computed(
      () =>
        [...state.value.shifts]
          .reverse()
          .find((shift) => shift.landId === currentLand.value.id) ?? null,
    )
    const remaining = computed(() =>
      locations.value.filter(
        (card) =>
          !state.value.resolved.some((entry) => entry.locationId === card.id),
      ),
    )
    const bossReady = computed(() => state.value.phase === 'boss')
    const completed = computed(() => state.value.phase === 'complete')
    const finished = computed(() =>
      ['complete', 'fallen', 'retired'].includes(state.value.phase),
    )
    const savedEncounter = (locationId: string) =>
      encounterHistory.value.find(
        (result) => result.locationId === locationId,
      ) ?? null

    function initialize() {
      if (loaded.value) return
      loaded.value = true
      if (!import.meta.client) return
      void loadPlaybookLiveText(
        'shifting-lands',
        SHIFTING_LANDS_LIVE_TEXT,
      ).then((changed) => {
        if (changed) ledger.value = { ...ledger.value }
      })
      try {
        const found = window.localStorage.getItem(PERSONAL_ENDINGS_KEY)
        if (found !== null)
          personalEndingsFound.value = readPersonalEndingsRecord(
            JSON.parse(found),
          )
      } catch {
        personalEndingsFound.value = emptyPersonalEndingsRecord()
      }
      try {
        const found = window.localStorage.getItem(SHARED_ENDINGS_KEY)
        if (found !== null)
          sharedEndingsFound.value = readSharedEndingsRecord(JSON.parse(found))
      } catch {
        sharedEndingsFound.value = emptySharedEndingsRecord()
      }
      try {
        const saved = window.localStorage.getItem(SAVE_KEY)
        if (saved !== null) {
          const restored = restoreJourneyLedgerV10(JSON.parse(saved))
          if (restored) {
            ledger.value = restored
            notePersonalEnding()
            noteSharedEnding()
          } else restoreWarning.value = true
          return
        }
        const savedV9 = window.localStorage.getItem(LEGACY_V9_SAVE_KEY)
        if (savedV9 !== null) {
          const restored = restoreJourneyLedgerV9(JSON.parse(savedV9))
          if (restored) ledger.value = restored
          else restoreWarning.value = true
          return
        }
        const savedV8 = window.localStorage.getItem(LEGACY_V8_SAVE_KEY)
        if (savedV8 !== null) {
          const restored = restoreJourneyLedgerV8(JSON.parse(savedV8))
          if (restored) ledger.value = restored
          else restoreWarning.value = true
          return
        }
        const savedV7 = window.localStorage.getItem(LEGACY_V7_SAVE_KEY)
        if (savedV7 !== null) {
          const restored = restoreJourneyLedgerV7(JSON.parse(savedV7))
          if (restored) ledger.value = restored
          else restoreWarning.value = true
          return
        }
        const savedV6 = window.localStorage.getItem(LEGACY_V6_SAVE_KEY)
        if (savedV6 !== null) {
          const restored = restoreJourneyLedgerV6(JSON.parse(savedV6))
          if (restored) ledger.value = restored
          else restoreWarning.value = true
          return
        }
        const savedV5 = window.localStorage.getItem(LEGACY_V5_SAVE_KEY)
        if (savedV5 !== null) {
          const restored = restoreJourneyLedgerV5(JSON.parse(savedV5))
          if (restored) ledger.value = restored
          else restoreWarning.value = true
          return
        }
        const savedV4 = window.localStorage.getItem(LEGACY_V4_SAVE_KEY)
        if (savedV4 !== null) {
          const restored = restoreJourneyLedgerV4(JSON.parse(savedV4))
          if (restored) ledger.value = restored
          else restoreWarning.value = true
          return
        }
        const savedV3 = window.localStorage.getItem(LEGACY_V3_SAVE_KEY)
        if (savedV3 !== null) {
          const restored = restoreJourneyLedger(JSON.parse(savedV3))
          if (restored) ledger.value = restored
          else restoreWarning.value = true
          return
        }
        const legacy = window.localStorage.getItem(LEGACY_SAVE_KEY)
        if (legacy === null) {
          needsCharacter.value = true
          return
        }
        const migrated = migrateJourneyLedger(JSON.parse(legacy))
        if (!migrated) {
          restoreWarning.value = true
          return
        }
        ledger.value = migrated
        persist()
      } catch {
        restoreWarning.value = true
      }
    }
    function persist() {
      if (!import.meta.client) return
      try {
        const key =
          ledger.value.version === 10
            ? SAVE_KEY
            : ledger.value.version === 9
              ? LEGACY_V9_SAVE_KEY
              : ledger.value.version === 8
                ? LEGACY_V8_SAVE_KEY
                : ledger.value.version === 7
                  ? LEGACY_V7_SAVE_KEY
                  : ledger.value.version === 6
                    ? LEGACY_V6_SAVE_KEY
                    : ledger.value.version === 5
                      ? LEGACY_V5_SAVE_KEY
                      : ledger.value.version === 4
                        ? LEGACY_V4_SAVE_KEY
                        : LEGACY_V3_SAVE_KEY
        window.localStorage.setItem(key, JSON.stringify(ledger.value))
      } catch {
        restoreWarning.value = true
      }
    }
    // Saves from before t-052 keep stepping under the rules they were made by.
    function stepSavedJourney(
      active: Exclude<typeof ledger.value, JourneyLedgerV10>,
      action: JourneyActionV5 | JourneyActionV9,
    ) {
      return active.version === 9
        ? stepJourneyLedgerV9(active, action as JourneyActionV9)
        : active.version === 8
          ? stepJourneyLedgerV8(active, action as JourneyActionV7)
          : active.version === 7
            ? stepJourneyLedgerV7(active, action as JourneyActionV7)
            : active.version === 6
              ? stepJourneyLedgerV6(active, action as JourneyActionV6)
              : active.version === 5
                ? stepJourneyLedgerV5(active, action as JourneyActionV5)
                : active.version === 4
                  ? stepJourneyLedgerV4(active, action as JourneyLedgerAction)
                  : stepJourneyLedger(active, action as JourneyLedgerAction)
    }
    function dispatch(action: JourneyActionV5 | JourneyActionV9): boolean {
      if (!loaded.value) return false
      const active = ledger.value
      if (
        active.version < 5 &&
        (action.type === 'TRIAL' || action.type === 'RETREAT')
      )
        return false
      if (
        action.type === 'FOLLOWER' &&
        active.version !== 9 &&
        active.version !== 10
      )
        return false
      const next =
        active.version === 10
          ? stepJourneyLedgerV10(active, action as JourneyActionV9)
          : stepSavedJourney(active, action)
      if (next === ledger.value) return false
      ledger.value = next
      restoreWarning.value = false
      notePersonalEnding()
      noteSharedEnding()
      persist()
      awardJourneyDeeds(active, next, action)
      reportJourneyQuests(active, next, action)
      return true
    }
    // t-054: the shared quest board counts only steps played here, like the
    // achievements above; restoring or syncing a save reports nothing.
    function reportJourneyQuests(
      before: QuestLedger,
      after: QuestLedger,
      action: DeedAction,
    ) {
      const quests = useQuestStore()
      for (const { metric, amount } of journeyQuestMetrics(
        before,
        after,
        action,
      ))
        quests.record(QUEST_GAME, metric, amount)
    }
    // t-051: only a step played here earns achievements. initialize() and
    // fresh() never call this, so restoring or replaying a save awards nothing.
    function awardJourneyDeeds(
      before: DeedLedger,
      after: DeedLedger,
      action: DeedAction,
    ) {
      const codes = journeyDeedCodes(before, after, action)
      if (!codes.length) return
      const achievements = useAchievementStore()
      for (const code of codes) void achievements.rewardAchievementByCode(code)
    }
    function travel(id: string) {
      return dispatch({ type: 'TRAVEL', locationId: id })
    }
    function draw() {
      const next = reachable.value.find((id) =>
        remaining.value.some((card) => card.id === id),
      )
      return next ? travel(next) : false
    }
    function choose(choiceId: string) {
      return dispatch({ type: 'CHOOSE', choiceId })
    }
    function resolve(approach: EncounterApproach) {
      return dispatch({ type: 'RESOLVE', approach })
    }
    function confront(approach: BossApproach) {
      if (ledger.value.version >= 5)
        return approach === 'retreat' ? dispatch({ type: 'RETREAT' }) : false
      return dispatch({ type: 'BOSS', approach })
    }
    function attemptTrial(choiceId: string) {
      return dispatch({ type: 'TRIAL', choiceId })
    }
    function prepareTrial() {
      return (
        (ledger.value.version === 7 ||
          ledger.value.version === 8 ||
          ledger.value.version === 9 ||
          ledger.value.version === 10) &&
        dispatch({ type: 'PREPARE' })
      )
    }
    function decideFollower(choiceId: KitchenNoviceChoiceV9) {
      return dispatch({ type: 'FOLLOWER', choiceId })
    }
    function useReward(rewardId: string) {
      return dispatch({ type: 'USE_REWARD', rewardId })
    }
    function fresh(traveler: ShiftingCharacter = character.value) {
      if (!loaded.value) return
      // t-053: every new journey walks the traveler's personal road.
      ledger.value = onPersonalRoad(
        newJourneyLedgerV10(Date.now() % 2147483647, traveler),
      )
      needsCharacter.value = false
      usePlaybookRunReviewStore().begin(
        'shifting-lands',
        String(ledger.value.seed),
      )
      restoreWarning.value = false
      persist()
      useQuestStore().record(QUEST_GAME, 'journey-begun')
    }
    return {
      ledger,
      session,
      findCard,
      lockFor,
      spendsFor,
      marks,
      ending,
      endingPlate,
      personalScrapbookPages,
      personalScrapbookPage,
      sharedScrapbookPage,
      scrapbookTotals,
      state,
      character,
      skills,
      checkReading,
      needsCharacter,
      characterSheet,
      loaded,
      restoreWarning,
      currentLand,
      locations,
      reachable,
      resolved,
      activeCard,
      activeEncounter,
      landArt,
      activeArt,
      bossArt,
      roadArt,
      playedArt,
      outcomePlate,
      trialPlate,
      currentTrial,
      lastTrialOutcome,
      worldEchoes,
      currentWorldEchoes,
      kitchenNoviceOptions,
      kitchenNoviceStatus,
      decideFollower,
      canTrial,
      canPrepareTrial,
      preparedTrial,
      prepareTrial,
      attemptTrial,
      lastAuthoredOutcome,
      encounterHistory,
      savedEncounter,
      currentShift,
      remaining,
      bossReady,
      completed,
      finished,
      world: JOURNEY_WORLD,
      initialize,
      travel,
      draw,
      choose,
      useReward,
      resolve,
      confront,
      fresh,
    }
  },
)
