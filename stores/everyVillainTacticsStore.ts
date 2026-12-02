import { defineStore } from 'pinia'
import {
  psychicDecoyFor,
  psychicShotMap,
} from '~/utils/everyVillainTactics/psychicCrews'
import {
  mutantActiveAt,
  mutantBadgeBlocks,
} from '~/utils/everyVillainTactics/mutantCrews'
import { performFetch } from '~/stores/utils'
import { useUserStore } from '~/stores/userStore'
import { useQuestStore } from '~/stores/questStore'
import {
  FREE_PLAY_HINT,
  emptyOriginGates,
  freePlayOpen,
  grantVeteranOrigins,
  loadOriginGates,
  lockedOriginMessage,
  markOriginsSeen,
  originOpen,
  recordRuns,
  runUnlockNotice,
  saveOriginGates,
  settleFreePlay,
  signatureOpen,
  type OriginGateLedger,
} from '~/utils/cometAcademy/originGates'
import {
  crossfireRunKeys,
  isOwnOriginBattle,
  originBattlesWon,
  playedLeads,
} from '~/utils/everyVillainTactics/originGateFacts'
import {
  parsePrivateDraftLibrary,
  type PrivateDraftArchive,
  type PrivateDraftCommand,
} from '~/utils/everyVillainTactics/privateDrafts'
import { computed, ref, watch } from 'vue'
import { IDENTITY_ARCS } from '~/utils/cometAcademy/identityArcs'
import {
  personalCastFor,
  personalPartnerCast,
  personalPartnerChoices,
} from '~/utils/everyVillainTactics/personalCasts'
import {
  crossfireStorytellers,
  storytellerSceneNodes,
} from '~/utils/everyVillainTactics/crossfireStorytellers'
import { personalScienceNode } from '~/utils/everyVillainTactics/personalScienceScenes'
import { personalRooftopNode } from '~/utils/everyVillainTactics/personalRooftopScenes'
import { personalCrosswalkNode } from '~/utils/everyVillainTactics/personalCrosswalkScenes'
import { personalBreachNode } from '~/utils/everyVillainTactics/personalBreachScenes'
import { personalFinaleNode } from '~/utils/everyVillainTactics/personalFinaleScenes'
import {
  actorAt,
  aliasFor,
  availableMove,
  endTurn,
  exposureAt,
  isValidFoil,
  scriptedFoilFor,
  fireSelected,
  moveSelected,
  overwatchSelected,
  hunkerSelected,
  hushLaneContains,
  drytapSlickAt,
  errorBurstContains,
  jingleRelayAt,
  jingleSilenceTarget,
  silenceJingleRelay,
  errorCalculationTarget,
  eraseErrorCalculation,
  countdownBellTarget,
  interruptCountdownBell,
  drytapValveTarget,
  closeDrytapValve,
  elevationAt,
  previewShot,
  previewSelectedPower,
  powerFor,
  rescueSelected,
  rescueTargets,
  selectedPowerTargets,
  selectedUnit,
  counterSignatureLieutenant,
  signatureCounterTarget,
  trainingState,
  terrainAt,
  useSelectedPower,
  type Cell,
  type Mode,
} from '~/utils/everyVillainTactics/training'
import { useAchievementStore } from './achievementStore'
import {
  EVT_ACHIEVEMENT_CODES,
  achievementsFor,
} from '~/utils/everyVillainTactics/achievements'
import { powerBlocker } from '~/utils/everyVillainTactics/powers'
import { signatureThreatCells } from '~/utils/everyVillainTactics/signatureLieutenant'
import {
  crossfireCurrentChapter,
  crossfireFinale as earnedCrossfireFinale,
  crossfirePreviousChapter,
} from '~/utils/everyVillainTactics/crossfireNarrative'
import {
  advanceCrossfire as advanceCrossfireJournal,
  crossfireCarryover,
  crossfireCampaignScore,
  crossfireChapterTitle,
  crossfireScrapbookSaves,
  evtCrossfireKey,
  newCrossfireJournal,
  readCrossfireJournal,
  retryCrossfire as retryCrossfireJournal,
  snapshotCrossfire,
  type CrossfireJournal,
} from '~/utils/everyVillainTactics/crossfireCampaign'
import {
  dismissPicnicScene,
  pendingPicnicScene,
  picnicCounts,
} from '~/utils/everyVillainTactics/picnicPanic'
import {
  DEFAULT_SETTINGS,
  animationScale,
  canStartOneShot,
  ORIGIN_STAGE_LEADS,
  emptyScrapbook,
  evtScrapbookKey,
  evtSettingsKey,
  mergeScrapbook,
  momentsFromSave,
  sanitizeScrapbook,
  sanitizeSettings,
  scrapbookPages,
  type EvtSettings,
  type Scrapbook,
} from '~/utils/everyVillainTactics/frontMenu'
import {
  mergeBattleResults,
  scoreFromSave,
  type BattleResult,
} from '~/utils/everyVillainTactics/scores'
import {
  EVT_SAVE_SLOTS,
  clearSlot,
  createSave,
  latestSave,
  readSlot,
  summarizeSave,
  writeSlot,
  type EvtSave,
  type EvtSaveSlot,
  type EvtSaveSummary,
  type SaveStorage,
} from '~/utils/everyVillainTactics/saves'

import {
  STAGE_PRESETS,
  clonePreset,
  cloneLieutenantLair,
  paintStage,
  setBoss,
  setVictory,
  setWave,
  stageProblems,
  type StudioBrush,
} from '~/utils/everyVillainTactics/studio'
import {
  inZone,
  incomingSpawns,
  isWaterLive,
  victoryLine,
  type VictoryKind,
  type WaveCrew,
} from '~/utils/everyVillainTactics/stageRules'
import {
  finishScene,
  latchScenes,
  pendingScriptScene,
  speakerArt,
  speakerName,
  walkScene,
  type SceneBranch,
  type SceneChoice,
  type SceneEffect,
  type SceneNode,
  type SceneScript,
  type SceneTrigger,
  type TriggerKind,
} from '~/utils/everyVillainTactics/sceneGraph'
import {
  addLine,
  addScene,
  choiceEffect,
  defaultTrigger,
  emptyScript,
  removeLine,
  removeScene,
  renameScene,
  setBranch,
  setChoiceTarget,
  setChoices,
  setNext,
  setTrigger,
  updateLine,
} from '~/utils/everyVillainTactics/sceneEditor'
import {
  emptyLibrary,
  evtDraftsKey,
  exportStage,
  forkDraft,
  importStage,
  removeDraft,
  restoreDraftVersion,
  sanitizeLibrary,
  upsertDraft,
  type DraftLibrary,
} from '~/utils/everyVillainTactics/stageShare'

import {
  applyChoice,
  createStory,
  enqueueBeat,
  storyMoment,
  type ChoiceEffect,
  type Perspective,
} from '~/utils/everyVillainTactics/firstBellStory'

export type TacticalPerspective = Perspective
/** Front-menu screens; null means the battle console has focus. */
export type FrontScreen =
  'title' | 'story' | 'oneshot' | 'lairs' | 'quests' | 'settings' | 'scrapbook'

export const PERSPECTIVES: Record<
  TacticalPerspective,
  { label: string; headline: string; opening: string }
> = {
  hero: {
    label: 'Hero',
    headline: 'Save the assembly',
    opening:
      'Someone sealed the auditorium doors with students still inside. Your team has one chance to open a path before the panic spreads.',
  },
  villain: {
    label: 'Villain',
    headline: 'Stop their reckless rescue',
    opening:
      'The heroes want to storm a sealed building without knowing what waits behind the doors. You are keeping a dangerous secret contained.',
  },
  henchman: {
    label: 'Henchman',
    headline: 'An impossible order',
    opening:
      'You were told to hold the east stairs. Nobody mentioned the children trapped inside, or why your boss refuses to answer the radio.',
  },
  sidekick: {
    label: 'Sidekick',
    headline: 'Make your own call',
    opening:
      'Your partner wants a clean victory. You just heard another voice crying for help behind the wall. What kind of hero follows orders?',
  },
}

export const useEveryVillainTacticsStore = defineStore(
  'everyVillainTactics',
  () => {
    const state = ref(trainingState())
    const perspective = ref<TacticalPerspective>('hero')
    const leadSignature = ref('accident-fire')
    /** Story rival lead; null keeps First Bell's default. */
    const foilSignature = ref<string | null>(null)
    const story = ref(createStory())
    const crossfire = ref<CrossfireJournal | null>(null)
    const crossfireActive = ref(false)
    const rosterOpen = ref(false)
    const rosterSearch = ref('')
    const studioOpen = ref(false)
    const studioBrush = ref<StudioBrush>('wall')
    const draft = ref(clonePreset('college-quad'))
    const isPlaytest = ref(false)
    /** Per-slot summary or the reason a stored save was refused. */
    const saveSlots = ref<
      Array<{
        slot: EvtSaveSlot
        summary: EvtSaveSummary | null
        problem: string | null
      }>
    >([])
    const saveMessage = ref('')
    const screen = ref<FrontScreen | null>('title')
    const settings = ref<EvtSettings>({ ...DEFAULT_SETTINGS })
    const scrapbook = ref<Scrapbook>(emptyScrapbook())
    let restoringSave = false
    /** First press of End Turn when confirmation is on; the second commits. */
    const endTurnArmed = ref(false)
    function browserStorage(): SaveStorage | null {
      try {
        return typeof localStorage === 'undefined' ? null : localStorage
      } catch {
        return null
      }
    }
    function storeJson(key: string, value: unknown) {
      try {
        browserStorage()?.setItem(key, JSON.stringify(value))
      } catch {
        // Preferences still apply for this visit when storage is blocked.
      }
    }
    // Which origins the player may start as. Shared with Prom of Doom.
    const originGates = ref<OriginGateLedger>(emptyOriginGates())
    /** Set when a battle opens an origin; the menu shows and clears it. */
    const originNotice = ref('')
    const gateViewer = () => ({ admin: useUserStore().isAdmin })
    const originIsOpen = (origin: string) =>
      originOpen(originGates.value, origin, gateViewer())
    const leadIsOpen = (signature: string) =>
      signatureOpen(originGates.value, signature, gateViewer())
    // The menu's Prom transfer picks a lead before the page has loaded
    // preferences, so a start reads the ledger itself the first time.
    let gatesRead = false
    function readOriginGates() {
      gatesRead = true
      originGates.value = loadOriginGates(browserStorage())
    }
    function leadCanStart(signature: string) {
      if (!gatesRead) readOriginGates()
      return leadIsOpen(signature)
    }
    /** Free play: battles and opponents outside the lead's own preset. */
    const freePlayIsOpen = computed(() =>
      freePlayOpen(originGates.value, gateViewer()),
    )
    function freePlayCanStart() {
      if (!gatesRead) readOriginGates()
      return freePlayOpen(originGates.value, gateViewer())
    }
    /**
     * Counts finished runs and opens what they earn. Leads this device
     * already played keep their set without fanfare. `veteranFreePlay` is
     * passed once, when preferences load, so play from before the gate keeps
     * free play.
     */
    function syncOriginGates(
      runs: readonly string[],
      played: readonly string[],
      announce: boolean,
      veteranFreePlay?: boolean,
    ) {
      const now = Date.now()
      const veteran = grantVeteranOrigins(originGates.value, played, now)
      const earned = recordRuns(veteran.ledger, runs, now)
      const next =
        veteranFreePlay === undefined
          ? earned.ledger
          : settleFreePlay(earned.ledger, veteranFreePlay)
      if (next === originGates.value) return
      originGates.value = saveOriginGates(browserStorage(), next)
      if (announce) {
        const notice = runUnlockNotice(earned)
        if (notice) originNotice.value = notice
      }
    }
    function acknowledgeOrigins(origins?: readonly string[]) {
      const next = markOriginsSeen(originGates.value, origins)
      if (next === originGates.value) return
      originGates.value = saveOriginGates(browserStorage(), next)
    }
    /** Playtest override; `originOpen` honours it for admins only. */
    function setFullRoster(open: boolean) {
      if (originGates.value.fullRoster === open) return
      originGates.value = saveOriginGates(browserStorage(), {
        ...originGates.value,
        fullRoster: open,
      })
    }
    function clearOriginNotice() {
      originNotice.value = ''
    }
    function readJson(key: string): string | null {
      try {
        return browserStorage()?.getItem(key) ?? null
      } catch {
        return null
      }
    }
    /**
     * Only pages carried by validated saves are ever added to the book. A live
     * save (`award`) also awards what the grown book proves; loading never does.
     */
    function recordMoments(
      saves: readonly EvtSave[],
      award = false,
      campaign = false,
    ) {
      const before = scrapbook.value
      const witnessed = mergeScrapbook(
        scrapbook.value,
        saves.flatMap(momentsFromSave),
      )
      const results = saves
        .map(scoreFromSave)
        .filter((result): result is BattleResult => !!result)
        .map((result) =>
          campaign ? { ...result, mode: 'story' as const } : result,
        )
      const next: Scrapbook = {
        ...witnessed,
        results: mergeBattleResults(witnessed.results, results),
      }
      // Quests count a finished battle once: only a live save, and only a
      // result the scrapbook has not already recorded.
      if (award) {
        const known = new Set(before.results.map((result) => result.id))
        const quests = useQuestStore()
        const origins = originBattlesWon(saves).length
        let fresh = 0
        for (const result of results) {
          if (known.has(result.id)) continue
          known.add(result.id)
          fresh++
          quests.record('every-villain-tactics', 'battle-played')
          if (result.outcome !== 'victory') continue
          quests.record('every-villain-tactics', 'battle-won')
          if (result.mode === 'story')
            quests.record('every-villain-tactics', 'story-cleared')
        }
        if (fresh && origins)
          quests.record('every-villain-tactics', 'origin-battle-won', origins)
      }
      if (JSON.stringify(next) !== JSON.stringify(scrapbook.value)) {
        scrapbook.value = next
        storeJson(evtScrapbookKey, next)
      }
      syncOriginGates(
        [],
        saves.map((save) => save.leadSignature),
        award,
      )
      if (!award) return
      const achievements = useAchievementStore()
      for (const code of achievementsFor(before, scrapbook.value, saves))
        if (!achievements.hasEarnedCode(code))
          void achievements.rewardAchievementByCode(code)
    }
    function readSaves(award = false): EvtSave[] {
      const storage = browserStorage()
      const valid: EvtSave[] = []
      saveSlots.value = EVT_SAVE_SLOTS.map((slot) => {
        const result = readSlot(storage, slot)
        if (result?.ok) valid.push(result.save)
        return {
          slot,
          summary: result?.ok ? summarizeSave(result.save) : null,
          problem: result && !result.ok ? result.reason : null,
        }
      })
      recordMoments(valid, award)
      return valid
    }
    function loadPreferences() {
      settings.value = sanitizeSettings(readJson(evtSettingsKey))
      scrapbook.value = sanitizeScrapbook(readJson(evtScrapbookKey))
      draftLibrary.value = sanitizeLibrary(readJson(evtDraftsKey))
      crossfire.value = readCrossfireJournal(readJson(evtCrossfireKey))
      readOriginGates()
      recordMoments(crossfireScrapbookSaves(crossfire.value), false, true)
      const saves = readSaves()
      // Play from before the gate existed keeps its leads, its finished
      // campaign and free play.
      syncOriginGates(
        crossfireRunKeys(crossfire.value),
        playedLeads(saves, scrapbook.value.results, crossfire.value),
        false,
        scrapbook.value.results.length > 0 || saves.length > 0,
      )
    }
    /** Local stage drafts and portable share codes (no server publishing). */
    const draftLibrary = ref<DraftLibrary>(emptyLibrary())
    const draftName = ref('')
    const shareCode = ref('')
    const importText = ref('')
    const shareMessage = ref('')
    const accountUser = useUserStore()
    const accountSignedIn = computed(() => !!accountUser.authenticatedUserId)
    const accountShelf = ref<PrivateDraftArchive | null>(null)
    const accountBusy = ref(false)
    const accountMessage = ref('')
    let accountEpoch = 0
    let accountDraftLoaded = false
    watch(
      () => accountUser.authenticatedUserId,
      () => {
        accountEpoch++
        accountShelf.value = null
        accountBusy.value = false
        accountMessage.value = ''
        if (accountDraftLoaded) {
          draft.value = clonePreset('college-quad')
          draftName.value = ''
          shareCode.value = ''
          accountDraftLoaded = false
          if (isPlaytest.value) exitPlaytest()
        }
      },
      { flush: 'sync' },
    )
    async function accountRequest(command?: PrivateDraftCommand) {
      const owner = accountUser.authenticatedUserId
      if (!owner || accountBusy.value || (command && !accountShelf.value))
        return false
      const token = ++accountEpoch
      accountBusy.value = true
      accountMessage.value = ''
      try {
        const result = await performFetch<PrivateDraftArchive>(
          '/api/every-villain-tactics/private-drafts',
          command
            ? {
                method: 'PUT',
                body: JSON.stringify({
                  command,
                  expectedRevision: accountShelf.value!.revision,
                }),
              }
            : {},
        )
        if (token !== accountEpoch || owner !== accountUser.authenticatedUserId)
          return false
        if (!result.success || !result.data) {
          if (result.status === 409) accountShelf.value = null
          accountMessage.value = result.message || 'Private shelf unavailable.'
          return false
        }
        const { library, revision } = result.data
        if (
          revision !== null &&
          (!Number.isSafeInteger(revision) || revision < 0)
        )
          throw new Error('Invalid shelf revision.')
        accountShelf.value = {
          library: parsePrivateDraftLibrary(JSON.stringify(library)),
          revision,
        }
        accountMessage.value = command ? 'Private shelf saved.' : 'Shelf ready.'
        return true
      } catch {
        if (token === accountEpoch) {
          accountShelf.value = null
          accountMessage.value =
            'Private shelf unavailable. Device drafts are safe.'
        }
        return false
      } finally {
        if (token === accountEpoch) accountBusy.value = false
      }
    }
    function saveAccountDraft() {
      try {
        return accountRequest({
          operation: 'save',
          name: draftName.value.trim() || draft.value.title.slice(0, 60),
          code: exportStage(draft.value),
        })
      } catch {
        accountMessage.value = 'Fix the stage before saving.'
        return false
      }
    }
    function loadAccountDraft(name: string) {
      const entry = accountShelf.value?.library.drafts.find(
        (d) => d.name === name,
      )
      if (!accountSignedIn.value || !entry || accountBusy.value) return
      const parsed = importStage(exportStage(entry.stage))
      if (!parsed.ok) return
      draft.value = parsed.stage
      draftName.value = entry.name
      accountDraftLoaded = true
      accountMessage.value = 'Loaded private draft.'
    }
    async function forkAccountDraft(source: string) {
      const name = draftName.value.trim()
      if (await accountRequest({ operation: 'fork', source, name }))
        loadAccountDraft(name)
    }
    async function restoreAccountDraft(name: string, version: number) {
      if (await accountRequest({ operation: 'restore', name, version }))
        loadAccountDraft(name)
    }
    function saveDraft() {
      const result = upsertDraft(
        draftLibrary.value,
        draftName.value || draft.value.title,
        draft.value,
        new Date().toISOString(),
      )
      if (!result.ok) {
        shareMessage.value = result.reason
        return false
      }
      draftLibrary.value = result.library
      storeJson(evtDraftsKey, result.library)
      shareMessage.value =
        'Saved draft “' + result.library.drafts[0]!.name + '” in this browser.'
      void useAchievementStore().rewardAchievementByCode(
        EVT_ACHIEVEMENT_CODES.stageArchitect,
      )
      return true
    }
    function loadDraft(name: string) {
      const entry = draftLibrary.value.drafts.find((d) => d.name === name)
      if (!entry) return false
      accountDraftLoaded = false
      draft.value = structuredClone(entry.stage)
      draftName.value = entry.name
      shareMessage.value = 'Loaded draft “' + entry.name + '”.'
      return true
    }
    function deleteDraft(name: string) {
      draftLibrary.value = removeDraft(draftLibrary.value, name)
      storeJson(evtDraftsKey, draftLibrary.value)
      shareMessage.value = 'Deleted draft “' + name + '”.'
    }
    function forkDraftFrom(name: string) {
      const result = forkDraft(
        draftLibrary.value,
        name,
        draftName.value,
        new Date().toISOString(),
      )
      if (!result.ok) {
        shareMessage.value = result.reason
        return false
      }
      draftLibrary.value = result.library
      storeJson(evtDraftsKey, result.library)
      draft.value = structuredClone(result.library.drafts[0]!.stage)
      draftName.value = result.library.drafts[0]!.name
      shareMessage.value =
        'Fork saved as “' + draftName.value + '”. The source stays unchanged.'
      return true
    }
    function restoreSavedDraft(name: string, version: number) {
      const result = restoreDraftVersion(
        draftLibrary.value,
        name,
        version,
        new Date().toISOString(),
      )
      if (!result.ok) {
        shareMessage.value = result.reason
        return false
      }
      draftLibrary.value = result.library
      storeJson(evtDraftsKey, result.library)
      draft.value = structuredClone(result.library.drafts[0]!.stage)
      draftName.value = name
      shareMessage.value =
        'Restored “' +
        name +
        '” as v' +
        result.library.drafts[0]!.version +
        '. Earlier versions are still available.'
      return true
    }
    function exportDraft() {
      shareCode.value = exportStage(draft.value)
      shareMessage.value = 'Share code ready. Copy it to send this stage.'
    }
    function importDraft() {
      const result = importStage(importText.value)
      if (!result.ok) {
        shareMessage.value = 'Import refused: ' + result.reason
        return false
      }
      accountDraftLoaded = false
      draft.value = result.stage
      draftName.value = result.stage.title
      importText.value = ''
      shareMessage.value = 'Imported “' + result.stage.title + '”.'
      return true
    }
    function chooseVictory(kind: VictoryKind) {
      draft.value = setVictory(draft.value, kind)
    }
    function setVictoryAmount(amount: number) {
      const kind = draft.value.victory?.kind
      if (kind && kind !== 'defeat-all' && kind !== 'defeat-boss')
        draft.value = setVictory(draft.value, kind, amount)
    }
    function chooseBoss(unit: string) {
      draft.value = setBoss(draft.value, unit)
    }
    function updateWave(patch: { round?: number; crew?: WaveCrew }) {
      draft.value = setWave(draft.value, patch)
    }
    function updateSettings(patch: Partial<Omit<EvtSettings, 'version'>>) {
      settings.value = sanitizeSettings({ ...settings.value, ...patch })
      storeJson(evtSettingsKey, settings.value)
      if (!settings.value.confirmEndTurn) endTurnArmed.value = false
    }
    function resetSettings() {
      settings.value = { ...DEFAULT_SETTINGS }
      storeJson(evtSettingsKey, settings.value)
      endTurnArmed.value = false
    }
    /** Clears every save slot and the scrapbook. The UI confirms first. */
    function eraseProgress() {
      const storage = browserStorage()
      for (const slot of EVT_SAVE_SLOTS) clearSlot(storage, slot)
      try {
        storage?.removeItem(evtScrapbookKey)
      } catch {
        // Nothing stored to erase.
      }
      try {
        storage?.removeItem(evtCrossfireKey)
      } catch {
        // Crossfire will still be cleared from the active session.
      }
      crossfire.value = null
      crossfireActive.value = false
      scrapbook.value = emptyScrapbook()
      readSaves()
      saveMessage.value = 'All saves and scrapbook pages were erased.'
    }
    const scrapbookView = computed(() => scrapbookPages(scrapbook.value))
    const battleResults = computed(() => scrapbook.value.results)
    const missionResult = computed(() =>
      scoreFromSave(
        createSave({
          slot: 'auto',
          perspective: perspective.value,
          leadSignature: leadSignature.value,
          foilSignature: foilSignature.value,
          stage: isPlaytest.value ? draft.value : null,
          state: state.value,
          story: story.value,
        }),
      ),
    )
    const animationFactor = computed(() =>
      animationScale(settings.value.animation),
    )
    const latestSummary = computed(
      () =>
        saveSlots.value
          .map((entry) => entry.summary)
          .filter((s): s is EvtSaveSummary => !!s)
          .sort(
            (a, b) =>
              Date.parse(b.savedAt) - Date.parse(a.savedAt) ||
              EVT_SAVE_SLOTS.indexOf(a.slot) - EVT_SAVE_SLOTS.indexOf(b.slot),
          )[0] ?? null,
    )
    function openScreen(next: FrontScreen | null) {
      if (next === 'lairs' && !freePlayCanStart()) {
        saveMessage.value = FREE_PLAY_HINT
        return
      }
      screen.value = next
      endTurnArmed.value = false
      if (next) {
        studioOpen.value = false
        rosterOpen.value = false
      }
    }
    /** New Story: First Bell from the chosen viewpoint and squad lead. */
    function startStory(
      view: TacticalPerspective,
      lead: string,
      foil: string | null = null,
      crossfireCast?: 1 | 2,
      crossfirePartner?: string,
    ) {
      if (!roster.some((u) => u.signature === lead)) return false
      if (!leadCanStart(lead)) {
        saveMessage.value = lockedOriginMessage(originGates.value, lead)
        return false
      }
      const assignedFoil = foil ?? scriptedFoilFor(lead)
      if (!isValidFoil(assignedFoil, lead)) return false
      crossfireActive.value = false
      isPlaytest.value = false
      perspective.value = view
      leadSignature.value = lead
      foilSignature.value = assignedFoil
      resetBattle(crossfireCast, crossfirePartner)
      openScreen(null)
      return true
    }
    function startCrossfire(
      view: TacticalPerspective,
      lead: string,
      partner?: string,
    ) {
      if (!['hero', 'villain'].includes(view)) return false
      if (personalPartnerChoices(lead).length || partner !== undefined) {
        if (!personalPartnerCast(lead, partner)) return false
      }
      const cast = personalCastFor(lead)
      if (!cast || !startStory(view, lead, cast.foil, 2, partner)) return false
      const first = createSave({
        slot: 'auto',
        perspective: perspective.value,
        leadSignature: leadSignature.value,
        foilSignature: foilSignature.value,
        stage: null,
        state: state.value,
        story: story.value,
      })
      const journal = newCrossfireJournal(first)
      if (!journal) return false
      crossfire.value = journal
      crossfireActive.value = true
      storeJson(evtCrossfireKey, journal)
      saveMessage.value = 'Crossfire campaign started: First Bell.'
      return true
    }
    function continueCrossfire() {
      const journal = crossfire.value
      if (!journal || !readCrossfireJournal(journal)) return false
      applySave(journal.active)
      crossfireActive.value = true
      openScreen(null)
      saveMessage.value = 'Crossfire resumed: ' + crossfireChapterTitle(journal)
      return true
    }
    const crossfireMemory = computed(() => {
      const journal = crossfire.value
      if (!crossfireActive.value || !journal || journal.chapter === 0)
        return null
      const last = journal.completed[journal.chapter - 1]
      return last ? crossfireCarryover(last, journal.chapter - 1).note : null
    })
    const crossfirePreviousBeat = computed(() => {
      if (!crossfireActive.value || !crossfire.value) return null
      return crossfirePreviousChapter(crossfire.value)
    })
    const crossfireAftermath = computed(() => {
      if (
        !crossfireActive.value ||
        !crossfire.value ||
        sceneBlocking.value ||
        (crossfire.value.chapter === 0 && !story.value.completed)
      )
        return null
      return crossfireCurrentChapter(crossfire.value, {
        state: state.value,
        story: story.value,
      })
    })
    const crossfireEnding = computed(() => {
      if (!crossfireAftermath.value || !crossfire.value) return null
      return earnedCrossfireFinale(crossfire.value, {
        state: state.value,
        story: story.value,
      })
    })
    const crossfireScore = computed(() => {
      const journal = crossfire.value
      if (!journal || !crossfireActive.value) return null
      if (journal.finished) return crossfireCampaignScore(journal)
      const checkpoint = snapshotCrossfire(
        journal,
        createSave({
          slot: 'auto',
          perspective: perspective.value,
          leadSignature: leadSignature.value,
          foilSignature: foilSignature.value,
          stage: isPlaytest.value ? draft.value : null,
          state: state.value,
          story: story.value,
        }),
      )
      return crossfireCampaignScore(checkpoint)
    })
    const canAdvanceCrossfire = computed(
      () =>
        crossfireActive.value &&
        !!crossfire.value &&
        !crossfire.value.finished &&
        state.value.phase === 'victory' &&
        (crossfire.value.chapter !== 0 || story.value.completed) &&
        !sceneBlocking.value,
    )
    function advanceCrossfire() {
      const journal = crossfire.value
      if (!journal || !canAdvanceCrossfire.value) return false
      if (!saveTo('auto')) return false
      const next = advanceCrossfireJournal(crossfire.value!)
      if (!next) return false
      crossfire.value = next
      storeJson(evtCrossfireKey, next)
      if (next.finished) {
        saveMessage.value = 'Crossfire cleared: all six chapters earned.'
        syncOriginGates(crossfireRunKeys(next), [next.lead], true)
        useQuestStore().record('every-villain-tactics', 'crossfire-finished')
        return true
      }
      applySave(next.active)
      openScreen(null)
      saveMessage.value =
        'Chapter ' + (next.chapter + 1) + ': ' + crossfireChapterTitle(next)
      return true
    }
    function replayBattle() {
      if (!crossfireActive.value) {
        reset()
        return true
      }
      const next = retryCrossfireJournal(crossfire.value)
      if (!next) return false
      try {
        const storage = browserStorage()
        if (!storage) throw new Error('Storage unavailable')
        storage.setItem(evtCrossfireKey, JSON.stringify(next))
      } catch {
        saveMessage.value = 'This browser blocked Crossfire saving.'
        return false
      }
      crossfire.value = next
      applySave(next.active)
      saveMessage.value = 'Retrying: ' + crossfireChapterTitle(next)
      return true
    }
    /** One-Shot: a replayable studio preset with its own scenes, if any. */
    function startOneShot(
      presetId: string,
      lead: string = leadSignature.value,
      view: TacticalPerspective = perspective.value,
      lieutenantChallenge = false,
    ) {
      const challenge = lieutenantChallenge
        ? cloneLieutenantLair(presetId)
        : null
      if (lieutenantChallenge && !challenge) return false
      if (!STAGE_PRESETS.some((stage) => stage.id === presetId)) return false
      if (!roster.some((unit) => unit.signature === lead)) return false
      if (!leadCanStart(lead)) {
        saveMessage.value = lockedOriginMessage(originGates.value, lead)
        return false
      }
      if (!isOwnOriginBattle(presetId, lead) && !freePlayCanStart()) {
        saveMessage.value = FREE_PLAY_HINT
        return false
      }
      crossfireActive.value = false
      if (!canStartOneShot(presetId, lead)) {
        const owner = roster.find(
          (person) => person.signature === ORIGIN_STAGE_LEADS[presetId],
        )
        saveMessage.value =
          (owner?.hero.alias ?? 'Another hero') +
          ' owns this origin battle. Choose the matching origin and affinity.'
        return false
      }
      leadSignature.value = lead
      perspective.value = view
      accountDraftLoaded = false
      draft.value = challenge ?? clonePreset(presetId)
      if (!startPlaytest()) return false
      openScreen(null)
      return true
    }
    const canContinue = computed(() =>
      saveSlots.value.some((entry) => entry.summary),
    )
    function saveTo(slot: EvtSaveSlot): boolean {
      if (isPlaytest.value && accountDraftLoaded) {
        saveMessage.value =
          'Private draft playtests are not saved on this device.'
        return false
      }
      const save = createSave({
        slot,
        perspective: perspective.value,
        leadSignature: leadSignature.value,
        foilSignature: foilSignature.value,
        stage: isPlaytest.value ? draft.value : null,
        state: state.value,
        story: story.value,
      })
      if (crossfireActive.value && crossfire.value) {
        const next = snapshotCrossfire(crossfire.value, save)
        if (!next) {
          saveMessage.value = 'Crossfire checkpoint did not match this battle.'
          return false
        }
        try {
          const storage = browserStorage()
          if (!storage) throw new Error('Storage unavailable')
          storage.setItem(evtCrossfireKey, JSON.stringify(next))
          crossfire.value = next
          recordMoments([save], true, true)
          saveMessage.value = 'Crossfire chapter saved.'
          return true
        } catch {
          saveMessage.value = 'This browser blocked Crossfire saving.'
          return false
        }
      }
      const ok = writeSlot(browserStorage(), save)
      saveMessage.value = ok
        ? 'Saved to ' + slot + '.'
        : 'This browser blocked saving.'
      readSaves(ok)
      return ok
    }
    function applySave(save: EvtSave) {
      perspective.value = save.perspective
      leadSignature.value = save.leadSignature
      foilSignature.value = save.foilSignature ?? null
      isPlaytest.value = save.mode === 'oneshot'
      if (save.stage) {
        accountDraftLoaded = false
        draft.value = structuredClone(save.stage)
      }
      restoringSave = true
      state.value = structuredClone(save.state)
      story.value = structuredClone(save.story)
      restoringSave = false
      studioOpen.value = false
      rosterOpen.value = false
      scenePath.value = []
      latch()
    }
    function loadFrom(slot: EvtSaveSlot): boolean {
      const result = readSlot(browserStorage(), slot)
      if (!result?.ok) {
        saveMessage.value = result ? result.reason : 'That slot is empty.'
        return false
      }
      crossfireActive.value = false
      applySave(result.save)
      recordMoments([result.save])
      screen.value = null
      saveMessage.value =
        'Loaded ' + slot + (result.migrated ? ' (upgraded save).' : '.')
      return true
    }
    /** Continue resumes the most recently saved valid slot, never a guess. */
    function continueLatest(): boolean {
      const save = latestSave(readSaves())
      if (!save) {
        saveMessage.value = 'No saved battle to continue.'
        return false
      }
      return loadFrom(save.slot)
    }
    const studioProblems = computed(() => stageProblems(draft.value))
    const boardCells = computed(() =>
      Array.from(
        { length: state.value.map.width * state.value.map.height },
        (_, i) => ({
          x: i % state.value.map.width,
          y: Math.floor(i / state.value.map.width),
        }),
      ),
    )
    function loadPreset(id: string) {
      accountDraftLoaded = false
      draft.value = clonePreset(id)
    }
    function paintCell(point: Cell) {
      draft.value = paintStage(draft.value, point, studioBrush.value)
    }
    function startPlaytest() {
      if (studioProblems.value.length) return false
      crossfireActive.value = false
      // Studio and one-shot battles do not inherit an earlier story's rival.
      foilSignature.value = null
      isPlaytest.value = true
      studioOpen.value = false
      reset()
      return true
    }
    function exitPlaytest() {
      isPlaytest.value = false
      reset()
    }
    function tileInfoAt(point: Cell) {
      return terrainAt(point, state.value.map)
    }
    function heightAt(point: Cell) {
      return elevationAt(point, state.value.map)
    }
    const signatureBoss = computed(() =>
      state.value.units.find((unit) => unit.hp > 0 && unit.signatureBoss),
    )
    const signatureWarningCells = computed(() => {
      const boss = signatureBoss.value
      return boss?.signatureBoss && boss.signatureTarget
        ? signatureThreatCells(
            state.value.map,
            boss.signatureBoss,
            boss.signatureTarget,
          )
        : []
    })
    function signatureWarningAt(point: Cell) {
      const counter = signatureBoss.value?.signatureCounter
      if (counter?.x === point.x && counter.y === point.y) return 'COUNTER'
      return signatureWarningCells.value.some(
        (cell) => cell.x === point.x && cell.y === point.y,
      )
        ? 'DANGER'
        : null
    }
    const canCounterSignature = computed(
      () => !!signatureCounterTarget(state.value),
    )
    function disruptSignature() {
      if (sceneBlocking.value) return
      counterSignatureLieutenant(state.value)
      latch()
    }
    function isSeismicWarning(point: Cell) {
      return state.value.units.some(
        (unit) =>
          unit.hp > 0 &&
          unit.seismicTarget &&
          Math.abs(unit.seismicTarget.x - point.x) <= 1 &&
          Math.abs(unit.seismicTarget.y - point.y) <= 1,
      )
    }
    /** Picnic Panic's opening, triggered and final scenes. */
    const oneShotScene = computed(() => pendingPicnicScene(state.value))
    const civilianCounts = computed(() =>
      state.value.civilians ? picnicCounts(state.value) : null,
    )
    const canRescue = computed(() => rescueTargets(state.value).length > 0)
    function dismissScene() {
      const scene = oneShotScene.value
      if (scene) dismissPicnicScene(state.value, scene.id)
    }
    /** Authored script scenes for studio playtests (t-005). */
    const scenePath = ref<number[]>([])
    const previewSceneId = ref<string | null>(null)
    const activeScript = computed(() =>
      isPlaytest.value ? draft.value.script : undefined,
    )
    const scriptScene = computed(() => {
      if (previewSceneId.value)
        return (
          draft.value.script?.scenes.find(
            (scene) => scene.id === previewSceneId.value,
          ) ?? null
        )
      return oneShotScene.value
        ? null
        : pendingScriptScene(state.value, activeScript.value)
    })
    const sceneWalk = computed(() =>
      scriptScene.value
        ? walkScene(scriptScene.value, scenePath.value, sceneContext.value)
        : null,
    )
    const sceneContext = computed(() => ({
      state: state.value,
      perspective: perspective.value,
    }))
    const sceneLines = computed(() => {
      const scene = scriptScene.value
      const journal = crossfire.value
      const framing =
        crossfireActive.value &&
        !previewSceneId.value &&
        scene &&
        journal &&
        sceneWalk.value?.nodes.length &&
        (scene.trigger.kind !== 'closing' || state.value.phase === 'defeat')
          ? storytellerSceneNodes(
              crossfireStorytellers(
                journal.lead,
                state.value.crossfirePartner,
                journal.perspective,
                journal.chapter,
                scene.trigger.kind === 'opening'
                  ? 'opening'
                  : state.value.phase === 'defeat'
                    ? 'defeat'
                    : 'pressure',
              ),
            )
          : []
      const dialogue = (sceneWalk.value?.nodes ?? []).map(
        (source: SceneNode) => {
          const scienceNode = personalScienceNode(
            source,
            leadSignature.value,
            draft.value.id,
            crossfireActive.value && !previewSceneId.value,
            state.value,
          )
          const rooftopNode = personalRooftopNode(
            scienceNode,
            leadSignature.value,
            draft.value.id,
            crossfireActive.value && !previewSceneId.value,
            state.value,
          )
          const crosswalkNode = personalCrosswalkNode(
            rooftopNode,
            leadSignature.value,
            draft.value.id,
            crossfireActive.value && !previewSceneId.value,
            state.value,
          )
          const breachNode = personalBreachNode(
            crosswalkNode,
            leadSignature.value,
            draft.value.id,
            crossfireActive.value && !previewSceneId.value,
            state.value,
          )
          const node = personalFinaleNode(
            breachNode,
            leadSignature.value,
            draft.value.id,
            crossfireActive.value && !previewSceneId.value,
            state.value,
          )
          return {
            ...node,
            name: speakerName(node.speaker, state.value),
            art: speakerArt(node.speaker, node.emotion, state.value),
          }
        },
      )
      return [
        ...framing.map((node) => ({
          ...node,
          name: speakerName(node.speaker, state.value),
          art: speakerArt(node.speaker, node.emotion, state.value),
        })),
        ...dialogue,
      ]
    })
    const sceneBlocking = computed(
      () =>
        !!oneShotScene.value || (!!scriptScene.value && !previewSceneId.value),
    )
    function latch() {
      if (activeScript.value)
        latchScenes(state.value, activeScript.value, draft.value)
    }
    function chooseSceneOption(index: number) {
      const scene = scriptScene.value
      if (!scene || sceneWalk.value?.done) return
      const next = [...scenePath.value, index]
      if (walkScene(scene, next, sceneContext.value)) scenePath.value = next
    }
    function continueScene() {
      const scene = scriptScene.value
      if (!scene || !sceneWalk.value?.done) return
      if (previewSceneId.value) previewSceneId.value = null
      else {
        finishScene(state.value, scene, scenePath.value, perspective.value)
        latch()
      }
      scenePath.value = []
      if (crossfireActive.value) saveTo('auto')
    }
    function previewScene(id: string) {
      previewSceneId.value = id
      scenePath.value = []
    }
    const editingSceneId = ref<string | null>(null)
    /** The studio's middle pane: the map canvas or the cinematic editor. */
    const studioPane = ref<'map' | 'scenes'>('map')
    function editScript(change: (script: SceneScript) => SceneScript) {
      const next = change(draft.value.script ?? emptyScript())
      const stage = JSON.parse(
        JSON.stringify(draft.value),
      ) as typeof draft.value
      if (next.scenes.length) stage.script = next
      else delete stage.script
      draft.value = stage
    }
    function addStudioScene(kind: TriggerKind) {
      editScript((script) => addScene(script, kind))
      editingSceneId.value = draft.value.script?.scenes.at(-1)?.id ?? null
    }
    function removeStudioScene(id: string) {
      editScript((script) => removeScene(script, id))
      editingSceneId.value = draft.value.script?.scenes[0]?.id ?? null
    }
    function renameStudioScene(id: string, title: string) {
      editScript((script) => renameScene(script, id, title))
    }
    function setSceneTriggerKind(id: string, kind: TriggerKind) {
      editScript((script) =>
        setTrigger(script, id, defaultTrigger(kind, script, id)),
      )
    }
    function patchSceneTrigger(id: string, patch: Record<string, unknown>) {
      editScript((script) => {
        const scene = script.scenes.find((s) => s.id === id)
        return scene
          ? setTrigger(script, id, {
              ...scene.trigger,
              ...patch,
            } as SceneTrigger)
          : script
      })
    }
    function addSceneLine(id: string) {
      editScript((script) => addLine(script, id))
    }
    function updateSceneLine(
      id: string,
      nodeId: string,
      patch: Partial<
        Pick<SceneNode, 'speaker' | 'emotion' | 'camera' | 'text' | 'role'>
      >,
    ) {
      editScript((script) => updateLine(script, id, nodeId, patch))
    }
    function setSceneNext(id: string, nodeId: string, next: string | null) {
      editScript((script) => setNext(script, id, nodeId, next))
    }
    function setSceneChoiceTarget(
      id: string,
      nodeId: string,
      index: number,
      next: string | null,
    ) {
      editScript((script) => setChoiceTarget(script, id, nodeId, index, next))
    }
    /** Toggles a flag/viewpoint/unit/odds branch on a line. */
    function setSceneBranch(
      id: string,
      nodeId: string,
      branch: SceneBranch | null,
    ) {
      editScript((script) => setBranch(script, id, nodeId, branch))
    }
    function removeSceneLine(id: string, nodeId: string) {
      editScript((script) => removeLine(script, id, nodeId))
    }
    /** Turns a line into a two-way choice that ends the scene, or back. */
    function toggleSceneChoices(id: string, nodeId: string) {
      editScript((script) => {
        const node = script.scenes
          .find((s) => s.id === id)
          ?.nodes.find((n) => n.id === nodeId)
        if (!node) return script
        const choices: SceneChoice[] | null = node.choices?.length
          ? null
          : [
              { label: 'First option', next: node.next, effects: [] },
              { label: 'Second option', next: node.next, effects: [] },
            ]
        return setChoices(script, id, nodeId, choices)
      })
    }
    function updateSceneChoice(
      id: string,
      nodeId: string,
      index: number,
      patch: {
        label?: string
        effect?: 'none' | SceneEffect['kind']
        flag?: string
      },
    ) {
      editScript((script) => {
        const node = script.scenes
          .find((s) => s.id === id)
          ?.nodes.find((n) => n.id === nodeId)
        const choice = node?.choices?.[index]
        if (!node?.choices || !choice) return script
        const current = choice.effects[0]
        const kind = patch.effect ?? current?.kind ?? 'none'
        const flag =
          patch.flag ?? (current?.kind === 'flag' ? current.flag : 'flag-1')
        const choices = node.choices.map((c, i) =>
          i === index
            ? {
                ...c,
                label: patch.label ?? c.label,
                effects: choiceEffect(kind, flag),
              }
            : c,
        )
        return setChoices(script, id, nodeId, choices)
      })
    }
    function rescue() {
      if (sceneBlocking.value) return
      rescueSelected(state.value)
      latch()
    }
    function civilianAt(point: Cell) {
      return (
        state.value.civilians?.find(
          (c) => c.x === point.x && c.y === point.y && c.status !== 'rescued',
        ) ?? null
      )
    }
    /** Live stage-rule markers for one battle tile, or null. */
    function fieldAt(point: Cell) {
      const { rules, field, turn } = state.value
      if (!rules || !field) return null
      const same = (p: Cell) => p.x === point.x && p.y === point.y
      const prop = rules.props.find(same)
      const hazard = rules.hazards.find(same)
      const hp = prop ? (field.props.find((p) => p.id === prop.id)?.hp ?? 0) : 0
      return {
        prop: prop && hp > 0 ? { hp, max: prop.hp, cover: prop.cover } : null,
        fire: field.fire.some(same),
        fireNext: !!field.fireNext && same(field.fireNext),
        water:
          hazard?.kind === 'water' && !isDrytapSlick(point)
            ? isWaterLive(turn)
              ? ('live' as const)
              : ('calm' as const)
            : null,
        floor:
          hazard?.kind === 'collapse'
            ? field.collapsed.includes(hazard.id)
              ? ('rubble' as const)
              : Math.max(0, hazard.round! - turn)
            : null,
        hatch: incomingSpawns(rules, turn).some(same),
        zone: inZone(rules, point),
      }
    }
    const ruleLine = computed(() =>
      victoryLine(state.value.rules, state.value.field, state.value.turn),
    )
    const bossId = computed(() =>
      state.value.rules?.victory.kind === 'defeat-boss'
        ? state.value.rules.victory.unit
        : null,
    )
    function isPhaseWarning(point: Cell) {
      return state.value.units.some(
        (unit) =>
          unit.hp > 0 &&
          unit.phaseTarget?.x === point.x &&
          unit.phaseTarget?.y === point.y,
      )
    }
    function isCinderWarning(point: Cell) {
      return state.value.units.some(
        (unit) =>
          unit.hp > 0 &&
          unit.henchmanType === 'cinder' &&
          unit.cinderTarget?.x === point.x &&
          unit.cinderTarget?.y === point.y,
      )
    }
    function isJingleRelay(point: Cell) {
      return jingleRelayAt(state.value, point)
    }
    const hasJingleCrew = computed(() =>
      state.value.units.some((u) => u.hp > 0 && u.henchmanType === 'jingle'),
    )
    const canSilenceJingle = computed(() => !!jingleSilenceTarget(state.value))
    function silenceJingle() {
      if (sceneBlocking.value) return
      silenceJingleRelay(state.value)
      latch()
    }
    function errorWarning(point: Cell) {
      const live = state.value.units.filter(
        (u) => u.hp > 0 && u.henchmanType === 'mistake' && u.errorTarget,
      )
      if (
        live.some(
          (u) => u.errorTarget?.x === point.x && u.errorTarget?.y === point.y,
        )
      )
        return 'center'
      if (
        live.some((u) => errorBurstContains(state.value, u.errorTarget!, point))
      )
        return 'cross'
      return null
    }
    const hasErrorWarning = computed(() =>
      state.value.units.some((u) => u.hp > 0 && u.errorTarget),
    )
    const canEraseError = computed(() => !!errorCalculationTarget(state.value))
    function eraseCalculation() {
      if (sceneBlocking.value) return
      eraseErrorCalculation(state.value)
      latch()
    }
    function countdownWarning(point: Cell) {
      const same = (p: Cell | null | undefined) =>
        p?.x === point.x && p?.y === point.y
      const live = state.value.units.filter(
        (u) => u.hp > 0 && u.henchmanType === 'countdown',
      )
      if (live.some((u) => same(u.countdownFinish))) return 'finish'
      if (live.some((u) => same(u.countdownMid))) return 'mid'
      return null
    }
    const hasCountdownWarning = computed(() =>
      state.value.units.some((u) => u.hp > 0 && u.countdownFinish),
    )
    const canInterruptCountdown = computed(
      () => !!countdownBellTarget(state.value),
    )
    function silenceCountdown() {
      if (sceneBlocking.value) return
      interruptCountdownBell(state.value)
      latch()
    }
    function isDrytapWarning(point: Cell) {
      return state.value.units.some(
        (unit) =>
          unit.hp > 0 &&
          unit.henchmanType === 'drytap' &&
          unit.drytapTarget?.x === point.x &&
          unit.drytapTarget?.y === point.y,
      )
    }
    function isDrytapSlick(point: Cell) {
      return drytapSlickAt(state.value, point)
    }
    const hasDrytapWarning = computed(() =>
      state.value.units.some((unit) => unit.hp > 0 && unit.drytapTarget),
    )
    const canCloseDrytapValve = computed(() => !!drytapValveTarget(state.value))
    function shutDrytapValve() {
      if (sceneBlocking.value) return
      closeDrytapValve(state.value)
      latch()
    }
    function isHushWarning(point: Cell) {
      return state.value.units.some(
        (unit) =>
          unit.hp > 0 &&
          unit.henchmanType === 'hush' &&
          unit.hushTarget &&
          hushLaneContains(state.value, unit.hushTarget, point),
      )
    }
    function isBurrowWarning(point: Cell) {
      return state.value.units.some(
        (unit) =>
          unit.hp > 0 &&
          unit.burrowTarget?.x === point.x &&
          unit.burrowTarget?.y === point.y,
      )
    }
    const roster = IDENTITY_ARCS
    const active = computed(() => selectedUnit(state.value) ?? null)
    const players = computed(() =>
      state.value.units.filter((u) => u.team === 'squad'),
    )
    const enemies = computed(() =>
      state.value.units.filter((u) => u.team === 'rival'),
    )
    const scene = computed(() =>
      isPlaytest.value
        ? {
            ...PERSPECTIVES[perspective.value],
            headline: draft.value.objective,
            opening:
              (draft.value.encounter === 'jinglejacks'
                ? 'Sponsor Moth and another one-hit Jinglejack relay Chorus’s basic shots for two extra tiles when both singers are connected. Silence an adjacent singer for one AP or break the chain. '
                : draft.value.encounter === 'mistake-makers'
                  ? 'Dot Matrix leads the one-hit Mistake Makers. Their ERROR cross deals one damage next enemy turn. Leave the marked cells or erase the center for one AP from on or beside it. '
                  : draft.value.encounter === 'ninety-seconders'
                    ? 'Ticky Tuesday leads the one-hit Ninety-Seconders. Block either marked landing or interrupt the bell from beside a skater for one AP. The double dash suppresses heroes beside the finish. '
                    : draft.value.encounter === 'drytap-octopi'
                      ? 'Deputy Plink leads the one-hit Drytap Octopi. Add wet tiles to the arena. Close a marked red valve for one AP before the siphon resolves. Slick ground costs an extra movement AP. '
                      : draft.value.encounter === 'hushwings'
                        ? 'Nell No-Air leads the one-hit Hushwings. Leave the marked VACUUM corridor before the next enemy turn or disarm the moth to avoid suppression. '
                        : draft.value.encounter === 'quarry-lieutenant'
                          ? 'Mags Hardpan is an independent four-HP lieutenant, not Foreman Thumpkin. Her drum warns of a 3×3 seismic blast. Move away or land a hit to interrupt it; the one-hit Warren Wreckers still burrow. '
                          : draft.value.encounter === 'wombat-ronin'
                            ? 'Lieutenant Teakettle’s Clockwork Wombat Ronin are one-hit teleporters. Each marks a clock-face exit beside a hero, on the side their cover misses, then phases through it next turn. Stand on the exit to jam it. '
                            : draft.value.encounter === 'licensed-legends'
                              ? 'Sir Cap-Permission’s Licensed Legends are one-hit wind-up mascots that swarm and block. One that starts its turn beside a hero stamps a seal that locks their signature power for a turn. '
                              : draft.value.encounter === 'claim-cinders'
                                ? 'Ash Invoice leads the one-hit Claim Cinders. Leave the INSURED tile before the next enemy turn, or disarm the clerk. Water prevents the stamp from burning. '
                                : draft.value.encounter === 'warren-wreckers'
                                  ? 'Foreman Thumpkin has brought the Warren Wreckers to a disputed city picnic. Dust rings announce their next burrow attack. Block those squares or shoot the one-hit crew. ' +
                                    (draft.value.waves?.length
                                      ? 'More shifts tunnel in on rounds ' +
                                        draft.value.waves
                                          .map((w) => w.round)
                                          .join(' and ') +
                                        ', each molehill marked a round early. Stand on one to cave it in. '
                                      : '')
                                  : '') +
              draft.value.title +
              ' / ' +
              draft.value.venue +
              '. Studio sparring uses the real tactical rules; story scenes are authored separately.',
          }
        : PERSPECTIVES[perspective.value],
    )
    const moment = computed(() =>
      !isPlaytest.value && story.value.current
        ? storyMoment(
            perspective.value,
            story.value.current,
            leadSignature.value,
            story.value,
            state.value,
          )
        : null,
    )
    const hovered = computed(() => state.value.hover)
    const mode = computed<Mode>(() => state.value.mode)
    /** The selected hero's signature active and why it cannot fire now. */
    const activePower = computed(() =>
      active.value ? (powerFor(active.value) ?? null) : null,
    )
    const powerStatus = computed(() =>
      active.value ? powerBlocker(active.value) : 'Select a squadmate',
    )
    const powerTargetCells = computed(() =>
      mode.value === 'power' ? selectedPowerTargets(state.value) : [],
    )
    const powerPreview = computed(() =>
      mode.value === 'power' && hovered.value
        ? previewSelectedPower(state.value, hovered.value)
        : null,
    )
    const movePossible = computed(
      () => hovered.value && availableMove(state.value, hovered.value),
    )
    /** Rival shooters that could reach the selected hero at each reachable
     * tile, from the same formula the rivals will roll against. */
    const threatCells = computed(() => {
      const unit = active.value
      const threats = new Map<string, number>()
      if (
        !settings.value.threatPreview ||
        !unit ||
        mode.value !== 'move' ||
        state.value.phase !== 'active'
      )
        return threats
      for (const cell of boardCells.value)
        if (availableMove(state.value, cell)) {
          const shots = exposureAt(state.value, unit, cell)
          if (shots.length) threats.set(cell.x + ',' + cell.y, shots.length)
        }
      return threats
    })
    const hoverThreat = computed(() =>
      settings.value.threatPreview &&
      active.value &&
      hovered.value &&
      mode.value === 'move' &&
      movePossible.value
        ? exposureAt(state.value, active.value, hovered.value)
        : [],
    )
    function threatAt(point: Cell) {
      return threatCells.value.get(point.x + ',' + point.y) ?? 0
    }
    const projectedTargets = computed(() => {
      const selected = active.value
      const point = hovered.value
      if (!selected || !point) return []
      if (
        mode.value === 'fire' &&
        mutantActiveAt(state.value, 'mutant-discipline', selected)
      )
        return []
      const from =
        mode.value === 'move' && movePossible.value
          ? { ...selected, x: point.x, y: point.y }
          : selected
      return enemies.value
        .filter((u) => u.hp > 0 && !mutantBadgeBlocks(state.value, from, u))
        .map((u) => ({
          ...previewShot(
            from,
            psychicDecoyFor(state.value, from, u) ?? u,
            psychicShotMap(state.value),
          ),
          target: u.id,
        }))
        .filter((shot) => shot.hit > 0)
        .sort((a, b) => b.hit - a.hit || a.target.localeCompare(b.target))
    })
    /** Reachable enemies can be fired on directly from a touch-friendly
     * target row. The same chanceFrom/resolveAttack rules power board clicks. */
    const fireTargets = computed(() => {
      const shooter = active.value
      if (
        !shooter ||
        state.value.phase !== 'active' ||
        shooter.ap < 1 ||
        shooter.fired ||
        mutantActiveAt(state.value, 'mutant-discipline', shooter)
      )
        return []
      return enemies.value
        .filter(
          (enemy) =>
            enemy.hp > 0 && !mutantBadgeBlocks(state.value, shooter, enemy),
        )
        .map((enemy) => {
          const decoy = psychicDecoyFor(state.value, shooter, enemy)
          return {
            ...previewShot(
              shooter,
              decoy ?? enemy,
              psychicShotMap(state.value),
            ),
            target: enemy.id,
            name:
              aliasFor(enemy) + (decoy ? ' (via ' + aliasFor(decoy) + ')' : ''),
          }
        })
        .filter((target) => target.hit > 0)
        .sort((a, b) => b.hit - a.hit || a.target.localeCompare(b.target))
    })
    const fireAdvice = computed(() => {
      const shooter = active.value
      if (!shooter) return 'Select a living squadmate first.'
      if (shooter.ap < 1)
        return 'No action points left. End the turn or select another hero.'
      if (shooter.fired)
        return 'This hero has already fired this turn. Choose another hero.'
      if (mutantActiveAt(state.value, 'mutant-discipline', shooter))
        return 'Disarmed by the Fourfold Foils. Step off the marked tile.'
      return 'No clear shot from this position. Move to a better angle, or choose another hero.'
    })
    const aimedTarget = computed(() => {
      if (!hovered.value || mode.value === 'power') return null
      if (mode.value === 'fire') {
        const hoveredEnemy = actorAt(state.value, hovered.value)
        return hoveredEnemy?.team === 'rival'
          ? (projectedTargets.value.find(
              (shot) => shot.target === hoveredEnemy.id,
            ) ?? null)
          : null
      }
      return movePossible.value ? (projectedTargets.value[0] ?? null) : null
    })
    const previewLabel = computed(() => {
      if (!active.value) return 'Select a squadmate'
      if (mode.value === 'power') {
        if (powerStatus.value) return powerStatus.value
        if (!hovered.value) return 'Hover a gold tile to preview the power'
        return powerPreview.value
          ? 'Click to commit · the outlined tiles are exactly what it touches'
          : 'Not a legal target for this power'
      }
      if (!hovered.value)
        return 'Hover a highlighted tile to see sightlines and attack odds'
      if (mode.value === 'fire') {
        return aimedTarget.value?.hit
          ? 'Clear shot · ' + aimedTarget.value.hit + '% hit chance'
          : 'No clear shot from current position'
      }
      if (!movePossible.value)
        return 'Destination blocked or out of movement range'
      return aimedTarget.value
        ? 'From here: ' +
            aimedTarget.value.hit +
            '% on ' +
            enemies.value.find((u) => u.id === aimedTarget.value?.target)?.id
        : 'Reachable · no visible target from this position'
    })

    function reset() {
      resetBattle()
    }
    function resetBattle(crossfireCast?: 1 | 2, crossfirePartner?: string) {
      state.value = trainingState(
        0x53a1b7,
        isPlaytest.value ? draft.value : undefined,
        {
          lead: leadSignature.value,
          foil: foilSignature.value ?? undefined,
          crossfireCast,
          crossfirePartner,
        },
      )
      story.value = createStory()
      if (isPlaytest.value) story.value.current = null
      scenePath.value = []
      latch()
    }
    function choosePerspective(value: TacticalPerspective) {
      crossfireActive.value = false
      perspective.value = value
      reset()
    }
    function chooseLead(signature: string) {
      const valid = roster.some((u) => u.signature === signature)
      if (!valid) return
      if (!leadCanStart(signature)) {
        saveMessage.value = lockedOriginMessage(originGates.value, signature)
        return
      }
      crossfireActive.value = false
      leadSignature.value = signature
      if (foilSignature.value && !isValidFoil(foilSignature.value, signature))
        foilSignature.value = null
      reset()
      state.value.log =
        'New squad leader assigned. The battle starts at First Bell.'
      rosterOpen.value = false
    }
    function select(id: string) {
      if (story.value.current) return
      const u = state.value.units.find(
        (u) => u.id === id && u.hp > 0 && u.team === 'squad',
      )
      if (!u) return
      state.value.selected = id
      state.value.hover = { x: u.x, y: u.y }
      state.value.mode = 'move'
    }
    function setMode(next: Mode) {
      if (story.value.current) return
      state.value.mode = next
      state.value.hover = null
    }
    function hover(point: Cell | null) {
      state.value.hover = point
    }
    function click(point: Cell) {
      clickCell(point)
      latch()
    }
    function fireAt(id: string): boolean {
      if (story.value.current || sceneBlocking.value) return false
      const target = state.value.units.find(
        (unit) => unit.id === id && unit.team === 'rival' && unit.hp > 0,
      )
      if (!target || state.value.phase !== 'active') return false
      if (!fireSelected(state.value, target)) return false
      if (!isPlaytest.value) enqueueBeat(story.value, state.value)
      latch()
      return true
    }
    function clickCell(point: Cell) {
      endTurnArmed.value = false
      if (story.value.current && !isPlaytest.value) return
      if (sceneBlocking.value) return
      if (state.value.mode === 'power' && state.value.phase === 'active') {
        // Allies can be power targets, so try the power before reselecting.
        if (useSelectedPower(state.value, point)) {
          if (!isPlaytest.value) enqueueBeat(story.value, state.value)
          return
        }
      }
      const unit = actorAt(state.value, point)
      if (unit?.team === 'squad') return select(unit.id)
      if (state.value.phase !== 'active') return
      if (unit?.team === 'rival') {
        if (
          state.value.mode === 'fire' &&
          fireSelected(state.value, unit) &&
          !isPlaytest.value
        )
          enqueueBeat(story.value, state.value)
      } else if (state.value.mode === 'move') {
        if (moveSelected(state.value, point) && !isPlaytest.value)
          enqueueBeat(story.value, state.value)
      }
    }
    /** End Turn from the console honours the confirm setting. */
    function requestEndTurn() {
      if (story.value.current || sceneBlocking.value) return
      if (settings.value.confirmEndTurn && !endTurnArmed.value) {
        endTurnArmed.value = true
        return
      }
      nextTurn()
    }
    function nextTurn() {
      endTurnArmed.value = false
      if (story.value.current || sceneBlocking.value) return
      endTurn(state.value)
      latch()
      if (!isPlaytest.value) enqueueBeat(story.value, state.value)
      // Each completed round autosaves, so Continue survives a closed tab.
      saveTo('auto')
    }
    function overwatch() {
      if (story.value.current) return
      if (overwatchSelected(state.value) && !isPlaytest.value)
        enqueueBeat(story.value, state.value)
      latch()
    }
    function hunker() {
      if (story.value.current) return
      if (hunkerSelected(state.value) && !isPlaytest.value)
        enqueueBeat(story.value, state.value)
      latch()
    }
    function chooseStory(effect: ChoiceEffect) {
      const accepted = applyChoice(
        story.value,
        state.value,
        perspective.value,
        effect,
      )
      if (accepted && story.value.completed && state.value.phase !== 'active')
        saveTo('auto')
      return accepted
    }
    watch(
      () => state.value.phase,
      (phase, previous) => {
        if (!restoringSave && previous === 'active' && phase !== 'active')
          saveTo('auto')
      },
      { flush: 'sync' },
    )
    function fieldClasses(point: Cell) {
      const mark = fieldAt(point)
      if (!mark) return {}
      return {
        'prop-cover': !!mark.prop,
        'on-fire': mark.fire,
        'fire-next': mark.fireNext,
        'water-live': mark.water === 'live',
        'water-calm': mark.water === 'calm',
        'weak-floor': typeof mark.floor === 'number',
        rubble: mark.floor === 'rubble',
        'hatch-warning': mark.hatch,
        'hold-zone': mark.zone,
        'boss-target':
          !!bossId.value &&
          state.value.units.some(
            (u) =>
              u.id === bossId.value &&
              u.hp > 0 &&
              u.x === point.x &&
              u.y === point.y,
          ),
      }
    }
    function cellStyle(point: Cell) {
      const same = (p: Cell) => p.x === point.x && p.y === point.y
      return {
        'power-target': powerTargetCells.value.some(same),
        'power-threat': !!powerPreview.value?.cells.some(same),
        selected:
          !!active.value &&
          active.value.x === point.x &&
          active.value.y === point.y,
        reachable:
          state.value.mode === 'move' &&
          !!active.value &&
          availableMove(state.value, point),
        sightline:
          !!state.value.hover &&
          point.x === state.value.hover.x &&
          point.y === state.value.hover.y,
        'has-cover': tileInfoAt(point) === 'cover',
        'has-wall': tileInfoAt(point) === 'wall',
        'burrow-warning': isBurrowWarning(point),
        'phase-warning': isPhaseWarning(point),
        'civilian-waiting': civilianAt(point)?.status === 'waiting',
        'civilian-risk':
          civilianAt(point)?.status === 'waiting' &&
          state.value.units.some(
            (u) =>
              u.hp > 0 &&
              u.burrowTarget &&
              Math.abs(u.burrowTarget.x - point.x) +
                Math.abs(u.burrowTarget.y - point.y) <=
                1,
          ),
        'seismic-warning': isSeismicWarning(point),
        exposed: threatAt(point) > 0,
        ...fieldClasses(point),
        'cinder-warning': isCinderWarning(point),
        'hush-warning': isHushWarning(point),
        'jingle-relay': isJingleRelay(point),
        'error-warning': !!errorWarning(point),
        'countdown-warning': !!countdownWarning(point),
        'drytap-warning': isDrytapWarning(point),
        'drytap-slick': isDrytapSlick(point),
        elevated: heightAt(point) > 0,
      }
    }
    return {
      state,
      STAGE_PRESETS,
      studioOpen,
      studioBrush,
      draft,
      studioProblems,
      isPlaytest,
      loadPreset,
      paintCell,
      startPlaytest,
      exitPlaytest,
      tileInfoAt,
      heightAt,
      isBurrowWarning,
      isPhaseWarning,
      isCinderWarning,
      isHushWarning,
      isJingleRelay,
      hasJingleCrew,
      canSilenceJingle,
      silenceJingle,
      errorWarning,
      hasErrorWarning,
      canEraseError,
      eraseCalculation,
      countdownWarning,
      hasCountdownWarning,
      canInterruptCountdown,
      silenceCountdown,
      isDrytapWarning,
      isDrytapSlick,
      hasDrytapWarning,
      canCloseDrytapValve,
      shutDrytapValve,
      oneShotScene,
      civilianCounts,
      canRescue,
      dismissScene,
      rescue,
      civilianAt,
      isSeismicWarning,
      signatureBoss,
      signatureWarningAt,
      canCounterSignature,
      disruptSignature,
      boardCells,
      perspective,
      leadSignature,
      foilSignature,
      story,
      crossfire,
      crossfireActive,
      crossfireMemory,
      crossfirePreviousBeat,
      crossfireAftermath,
      crossfireEnding,
      crossfireScore,
      canAdvanceCrossfire,
      startCrossfire,
      continueCrossfire,
      advanceCrossfire,
      replayBattle,
      moment,
      chooseStory,
      scene,
      roster,
      rosterOpen,
      rosterSearch,
      active,
      players,
      enemies,
      hovered,
      mode,
      aimedTarget,
      projectedTargets,
      fireTargets,
      fireAdvice,
      previewLabel,
      movePossible,
      activePower,
      powerStatus,
      saveSlots,
      saveMessage,
      originGates,
      originNotice,
      originIsOpen,
      leadIsOpen,
      freePlayIsOpen,
      acknowledgeOrigins,
      setFullRoster,
      clearOriginNotice,
      screen,
      settings,
      scriptScene,
      sceneWalk,
      sceneLines,
      sceneBlocking,
      chooseSceneOption,
      continueScene,
      previewScene,
      previewSceneId,
      editingSceneId,
      studioPane,
      addStudioScene,
      removeStudioScene,
      renameStudioScene,
      setSceneTriggerKind,
      patchSceneTrigger,
      addSceneLine,
      updateSceneLine,
      removeSceneLine,
      setSceneNext,
      setSceneChoiceTarget,
      setSceneBranch,
      toggleSceneChoices,
      updateSceneChoice,
      fieldAt,
      ruleLine,
      bossId,
      draftLibrary,
      accountSignedIn,
      accountShelf,
      accountBusy,
      accountMessage,
      accountRequest,
      saveAccountDraft,
      loadAccountDraft,
      forkAccountDraft,
      restoreAccountDraft,
      draftName,
      shareCode,
      importText,
      shareMessage,
      saveDraft,
      loadDraft,
      deleteDraft,
      forkDraftFrom,
      restoreSavedDraft,
      exportDraft,
      importDraft,
      chooseVictory,
      setVictoryAmount,
      chooseBoss,
      updateWave,
      scrapbookView,
      battleResults,
      missionResult,
      animationFactor,
      latestSummary,
      endTurnArmed,
      loadPreferences,
      updateSettings,
      resetSettings,
      eraseProgress,
      openScreen,
      startStory,
      startOneShot,
      requestEndTurn,
      threatAt,
      hoverThreat,
      canContinue,
      readSaves,
      saveTo,
      loadFrom,
      continueLatest,
      powerTargetCells,
      powerPreview,
      reset,
      choosePerspective,
      chooseLead,
      select,
      setMode,
      hover,
      click,
      fireAt,
      nextTurn,
      overwatch,
      hunker,
      cellStyle,
    }
  },
)
