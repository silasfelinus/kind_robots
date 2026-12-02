import { usePlaybookRunReviewStore } from '~/stores/playbookRunReviewStore'
import { playbookRunKey } from '~/utils/playbook/runReview'
import { computed, ref } from 'vue'
import type { PlayerForm } from '~/utils/cometAcademy/protagonistEvolution'
import {
  TERM_ARCHIVE_KEY,
  addCompletedTerm,
  readTermArchive,
  type AcademyTermPage,
} from '~/utils/cometAcademy/termArchive'
import type { SiteId } from '~/utils/cometAcademy/cityMap'
import type { PatrolZoneId } from '~/utils/cometAcademy/nightPatrols'
import type { MissionApproach } from '~/utils/cometAcademy/expandedNightCases'
import {
  signatureById,
  type SignaturePowerId,
  type PowerVowId,
} from '~/utils/cometAcademy/specialPowers'
import { defineStore } from 'pinia'
import { useAchievementStore } from './achievementStore'
import { useUserStore } from './userStore'
import { useQuestStore } from './questStore'
import {
  FREE_PLAY_HINT,
  emptyOriginGates,
  freePlayOpen,
  grantVeteranOrigins,
  loadOriginGates,
  lockedOriginMessage,
  markOriginsSeen,
  originOpen,
  promRunKey,
  recordRuns,
  runUnlockNotice,
  saveOriginGates,
  signatureOpen,
  type OriginGateLedger,
} from '~/utils/cometAcademy/originGates'
import {
  NO_ACADEMY_FACTS,
  academyDeedAchievements,
  academyDeedFacts,
  yearbookAchievements,
  yearbookFacts,
  type YearbookFacts,
} from '~/utils/cometAcademy/achievements'
import {
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
  decodeSaveCode,
  encodeSaveCode,
  mastermindMet,
  normalizeSettings,
  type PromSettings,
} from '~/utils/cometAcademy/consoleScreens'
import {
  actorAt,
  counterSignatureLieutenant,
  endTurn,
  fireSelected,
  moveSelected,
  useAlliedSignature,
} from '~/utils/everyVillainTactics/training'
import {
  newTacticalInterlude,
  parleyWithLieutenant,
  secureRivalObjective,
  discoverRivalSecret,
  reconcileTacticalVictory,
  advanceRivalArena,
  tacticalResultFor,
  tacticalRoleFor,
} from '~/utils/cometAcademy/tacticalInterlude'
import {
  choosePromCrossfireBond,
  choosePromCrossfireAlliance,
} from '~/utils/cometAcademy/promCrossfireAlliance'
import {
  finishPromCrossfireScene,
  promCrossfirePending,
  syncPromCrossfireScenes,
} from '~/utils/cometAcademy/promCrossfireEncounter'
import type {
  SocialActionId,
  TriadArcId,
} from '~/utils/cometAcademy/relationships'
import {
  accuseMastermind,
  answerArcBeat,
  assignTeam,
  assignPlayerCase,
  selectMissionApproach,
  planThirdNight,
  chooseNightPatrol,
  chooseNovelNight,
  chooseRecommendedRival,
  chooseEncounter,
  finishAcademy,
  incidentsFor,
  nextSchoolDay,
  resolveDispatch,
  restoreAcademy,
  recruitContact,
  callEmergencyVolunteer,
  negotiateTriad,
  socialize,
  startAcademy,
  startFullAcademy,
  studentAvailable,
  tendInfirmary,
  visitCitySite,
  type AcademyRun,
  type CampaignPlayOptions,
  type PowerId,
  type StudentId,
} from '~/utils/cometAcademy/rules'

const SAVE_KEY = 'comet-city-academy-slice-v1'
const YEARBOOK_KEY = 'comet-city-academy-yearbook-v1'
/** Mastermind ids the player has unmasked in any term, for Scrapbook dossiers. */
const DOSSIER_KEY = 'comet-city-academy-dossiers-v1'

export type AcademyYearbookEntry = {
  plays: number
  forms: PlayerForm[]
  endings: string[]
}
export type AcademyYearbook = Record<string, AcademyYearbookEntry>

export const useCometAcademyStore = defineStore('cometAcademy', () => {
  const run = ref<AcademyRun | null>(null)
  const loaded = ref(false)
  const storageWarning = ref('')
  const yearbook = ref<AcademyYearbook>({})
  const settings = ref<PromSettings>({ ...DEFAULT_SETTINGS })
  const dossiers = ref<string[]>([])
  const termArchive = ref<AcademyTermPage[]>([])
  // Which origins the player may start as. Shared with Every Villain Tactics.
  const originGates = ref<OriginGateLedger>(emptyOriginGates())
  /** Set when a deed opens an origin mid-term; the page shows and clears it. */
  const originNotice = ref('')
  // What the term had already earned at the last action, so the next action
  // awards only what it newly earned. A load or import resets it silently.
  let deedFacts = NO_ACADEMY_FACTS

  function award(...codes: string[]) {
    if (!codes.length) return
    const achievements = useAchievementStore()
    for (const code of codes) void achievements.rewardAchievementByCode(code)
  }

  function awardDeeds(before: YearbookFacts) {
    const facts = academyDeedFacts(run.value)
    award(
      ...academyDeedAchievements(deedFacts, facts),
      ...yearbookAchievements(
        before,
        yearbookFacts(yearbook.value, dossiers.value),
      ),
    )
    deedFacts = facts
  }

  function gateStorage() {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage
    } catch {
      return null
    }
  }
  const gateViewer = () => ({ admin: useUserStore().isAdmin })
  const originIsOpen = (origin: string) =>
    originOpen(originGates.value, origin, gateViewer())

  /**
   * Opens every origin the Yearbook now proves. Identities already played
   * keep their origin without fanfare; a deed earned during play is announced.
   */
  function syncOriginGates(announce: boolean) {
    const now = Date.now()
    const played = Object.keys(yearbook.value)
    if (run.value?.signature) played.push(run.value.signature)
    const veteran = grantVeteranOrigins(originGates.value, played, now)
    // Every finished term is one run. Whether free play predates the gate is
    // settled by Tactics, which holds that history; here a finished term
    // opens it.
    const earned = recordRuns(
      veteran.ledger,
      termArchive.value.map((page) => promRunKey(page.seed)),
      now,
    )
    if (earned.ledger === originGates.value) return
    originGates.value = saveOriginGates(gateStorage(), earned.ledger)
    if (announce) {
      const notice = runUnlockNotice(earned)
      if (notice) originNotice.value = notice
    }
  }
  /** Settings outside the preset: the generic alternatives and the old sim. */
  const freePlayIsOpen = computed(() =>
    freePlayOpen(originGates.value, gateViewer()),
  )
  /** The picker calls this once the player has looked at a new origin. */
  function acknowledgeOrigins(origins?: readonly string[]) {
    const next = markOriginsSeen(originGates.value, origins)
    if (next === originGates.value) return
    originGates.value = saveOriginGates(gateStorage(), next)
  }
  /** Playtest override; `originOpen` honours it for admins only. */
  function setFullRoster(open: boolean) {
    if (originGates.value.fullRoster === open) return
    originGates.value = saveOriginGates(gateStorage(), {
      ...originGates.value,
      fullRoster: open,
    })
  }
  function clearOriginNotice() {
    originNotice.value = ''
  }
  function requireOpenOrigin(signature?: SignaturePowerId) {
    if (signature && !signatureOpen(originGates.value, signature, gateViewer()))
      throw new Error(lockedOriginMessage(originGates.value, signature))
  }

  /** Reports a quest metric when the action actually changed the term. */
  function quest(metric: string, before: AcademyRun | null) {
    if (run.value && run.value !== before)
      useQuestStore().record('comet-city-academy', metric)
  }

  function recordDossier() {
    const current = run.value
    if (
      !current?.mastermind ||
      !mastermindMet(current) ||
      dossiers.value.includes(current.mastermind)
    )
      return
    dossiers.value = [...dossiers.value, current.mastermind]
  }

  function recordIdentity(started = false) {
    const current = run.value
    if (!current?.signature) return
    const entry = yearbook.value[current.signature] ?? {
      plays: 0,
      forms: [] as PlayerForm[],
      endings: [] as string[],
    }
    if (started) entry.plays += 1
    const form = current.playerEvolution?.form
    if (form && form !== 'student' && !entry.forms.includes(form))
      entry.forms.push(form)
    if (
      current.phase === 'ending' &&
      current.ending &&
      !entry.endings.includes(current.ending)
    )
      entry.endings.push(current.ending)
    yearbook.value = { ...yearbook.value, [current.signature]: entry }
  }

  function recordTerm() {
    if (!run.value) return
    termArchive.value = addCompletedTerm(
      termArchive.value,
      run.value,
      Date.now(),
    )
  }

  const incidents = computed(() => (run.value ? incidentsFor(run.value) : []))
  const tactical = computed(() => run.value?.tacticalBattle ?? null)

  function persist() {
    const before = yearbookFacts(yearbook.value, dossiers.value)
    try {
      recordIdentity()
      recordDossier()
      recordTerm()
      localStorage.setItem(TERM_ARCHIVE_KEY, JSON.stringify(termArchive.value))
      if (run.value) localStorage.setItem(SAVE_KEY, JSON.stringify(run.value))
      else localStorage.removeItem(SAVE_KEY)
      localStorage.setItem(YEARBOOK_KEY, JSON.stringify(yearbook.value))
      localStorage.setItem(DOSSIER_KEY, JSON.stringify(dossiers.value))
      storageWarning.value = ''
    } catch {
      storageWarning.value =
        'This browser cannot save your term. Keep the page open to continue.'
    }
    syncOriginGates(true)
    awardDeeds(before)
  }

  function load() {
    if (loaded.value) return
    loaded.value = true
    try {
      const history = localStorage.getItem(YEARBOOK_KEY)
      if (history) {
        const parsed: unknown = JSON.parse(history)
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          for (const [key, value] of Object.entries(parsed)) {
            if (
              !signatureById(key) ||
              !value ||
              typeof value !== 'object' ||
              Array.isArray(value)
            )
              continue
            const entry = value as Partial<AcademyYearbookEntry>
            yearbook.value[key] = {
              plays:
                Number.isInteger(entry.plays) && (entry.plays ?? 0) >= 0
                  ? entry.plays!
                  : 0,
              forms: Array.isArray(entry.forms)
                ? entry.forms.filter(
                    (form): form is PlayerForm =>
                      form === 'hero' || form === 'villain',
                  )
                : [],
              endings: Array.isArray(entry.endings)
                ? entry.endings.filter(
                    (ending): ending is string => typeof ending === 'string',
                  )
                : [],
            }
          }
        }
      }
    } catch {
      storageWarning.value =
        'Your Yearbook could not be read. Your current term is still available.'
    }
    try {
      settings.value = normalizeSettings(
        JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null'),
      )
      const met: unknown = JSON.parse(localStorage.getItem(DOSSIER_KEY) ?? '[]')
      dossiers.value = Array.isArray(met)
        ? met.filter((id): id is string => typeof id === 'string')
        : []
    } catch {
      settings.value = { ...DEFAULT_SETTINGS }
    }
    try {
      termArchive.value = readTermArchive(
        JSON.parse(localStorage.getItem(TERM_ARCHIVE_KEY) ?? 'null'),
      )
    } catch {
      termArchive.value = []
    }
    try {
      const raw = localStorage.getItem(SAVE_KEY)
      run.value = restoreAcademy(raw ? JSON.parse(raw) : null)
      deedFacts = academyDeedFacts(run.value)
      if (run.value?.signature && !yearbook.value[run.value.signature])
        recordIdentity(true)
      else recordIdentity()
    } catch {
      run.value = null
      storageWarning.value =
        'Your previous save could not be loaded. You can begin a new term.'
    }
    originGates.value = loadOriginGates(gateStorage())
    if (run.value?.phase === 'ending') {
      const count = termArchive.value.length
      recordTerm()
      if (termArchive.value.length !== count) {
        try {
          localStorage.setItem(
            TERM_ARCHIVE_KEY,
            JSON.stringify(termArchive.value),
          )
        } catch {
          storageWarning.value = 'This browser cannot save your finished term.'
        }
      }
    }
    syncOriginGates(false)
  }

  function begin(
    power: PowerId,
    signature?: SignaturePowerId,
    vow?: PowerVowId,
    form: PlayerForm = 'student',
    options?: CampaignPlayOptions,
  ) {
    if (
      form !== 'student' &&
      (!signature || !yearbook.value[signature]?.forms.includes(form))
    )
      throw new Error(
        'Earn the mantle during a previous campaign before replaying it',
      )
    requireOpenOrigin(signature)
    // A first run is the preset: both the tactical missions and the night
    // patrols. Their generic alternatives are free play.
    run.value = startFullAcademy(
      power,
      Date.now(),
      signature,
      vow,
      form,
      freePlayIsOpen.value
        ? options
        : { ...options, tacticalMissions: true, nightPatrols: true },
    )
    recordIdentity(true)
    usePlaybookRunReviewStore().begin(
      'comet-city-academy',
      playbookRunKey(run.value),
    )
    persist()
    useQuestStore().record('comet-city-academy', 'term-started')
    award('comet-city-academy-enrolled')
  }

  function beginFirstWeek(
    power: PowerId,
    signature?: SignaturePowerId,
    vow?: PowerVowId,
  ) {
    requireOpenOrigin(signature)
    if (!freePlayIsOpen.value) throw new Error(FREE_PLAY_HINT)
    run.value = startAcademy(power, Date.now(), signature, vow)
    recordIdentity(true)
    usePlaybookRunReviewStore().begin(
      'comet-city-academy',
      playbookRunKey(run.value),
    )
    persist()
    useQuestStore().record('comet-city-academy', 'term-started')
    award('comet-city-academy-enrolled')
  }

  function heal(studentId: StudentId) {
    if (!run.value) return
    run.value = tendInfirmary(run.value, studentId)
    persist()
  }

  function requestBackup() {
    if (!run.value) return
    run.value = callEmergencyVolunteer(run.value)
    persist()
  }

  function recruit(studentId: StudentId) {
    if (!run.value) return
    run.value = recruitContact(run.value, studentId)
    persist()
  }

  function available(studentId: StudentId) {
    return run.value ? studentAvailable(run.value, studentId) : true
  }

  function social(id: StudentId, action: SocialActionId) {
    if (!run.value) return
    const before = run.value
    run.value = socialize(run.value, id, action)
    quest('classmate-time', before)
    persist()
  }

  function negotiate(arcId: TriadArcId, optionId: string) {
    if (!run.value) return
    run.value = negotiateTriad(run.value, arcId, optionId)
    persist()
  }

  function visit(siteId: SiteId) {
    if (!run.value) return
    const before = run.value
    run.value = visitCitySite(run.value, siteId)
    quest('place-visited', before)
    persist()
  }

  function assign(caseId: string, students: StudentId[]) {
    if (!run.value) return
    run.value = assignTeam(run.value, caseId, students)
    persist()
  }

  function lead(caseId: string) {
    if (!run.value) return
    run.value = assignPlayerCase(run.value, caseId)
    persist()
  }

  function missionTactic(caseId: string, approach: MissionApproach) {
    if (!run.value) return
    run.value = selectMissionApproach(run.value, caseId, approach)
    persist()
  }

  function planCrisis(caseId: string, approach: 'split' | 'concentrate') {
    if (!run.value) return
    run.value = planThirdNight(run.value, caseId, approach)
    persist()
  }

  function patrol(zone: PatrolZoneId, choiceId: string) {
    if (!run.value) return
    const before = run.value
    run.value = chooseNightPatrol(run.value, zone, choiceId)
    quest('patrol-run', before)
    persist()
  }

  function novelNight(
    caseId: string,
    choice: MissionApproach | 'split' | 'concentrate',
  ) {
    if (!run.value) return
    run.value = chooseNovelNight(run.value, caseId, choice)
    persist()
  }

  function recommendRival() {
    if (!run.value) return
    run.value = chooseRecommendedRival(run.value)
    persist()
  }

  function chooseCrossfirePartner(signature: string) {
    if (!run.value) return
    run.value = choosePromCrossfireAlliance(run.value, signature)
    persist()
  }

  function crossfireBond(action: string) {
    if (!run.value) return
    run.value = choosePromCrossfireBond(run.value, action)
    persist()
  }

  function startBattle() {
    if (!run.value || run.value.campaignOptions?.tacticalMissions === false)
      return false
    const battle = newTacticalInterlude(run.value)
    if (!battle) return false
    run.value = { ...run.value, tacticalBattle: battle }
    persist()
    return true
  }

  function battleScene(choice?: number) {
    const active = run.value
    const battle = active?.tacticalBattle
    if (
      !active ||
      !battle ||
      !finishPromCrossfireScene(battle, tacticalRoleFor(active), choice)
    )
      return false
    persist()
    return true
  }

  function battleMode(mode: 'move' | 'fire') {
    const fight = run.value?.tacticalBattle?.state
    if (!fight || fight.phase !== 'active') return
    fight.mode = mode
    fight.hover = null
    persist()
  }

  function battleClick(x: number, y: number) {
    const battle = run.value?.tacticalBattle
    const fight = battle?.state
    if (
      !battle ||
      !fight ||
      fight.phase !== 'active' ||
      promCrossfirePending(battle)
    )
      return
    const point = { x, y }
    const arena = battle.arena
    if (
      arena &&
      !arena.secured &&
      arena.objectivePoint.x === x &&
      arena.objectivePoint.y === y &&
      actorAt(fight, point)?.team !== 'rival' &&
      secureRivalObjective(battle)
    ) {
      persist()
      return
    }
    const unit = actorAt(fight, point)
    if (unit?.team === 'squad' && unit.hp > 0) {
      fight.selected = unit.id
      fight.mode = 'move'
      fight.hover = point
      discoverRivalSecret(battle)
    } else if (unit?.team === 'rival' && fight.mode === 'fire') {
      if (fireSelected(fight, unit)) reconcileTacticalVictory(battle)
    } else if (!unit && fight.mode === 'move') {
      if (moveSelected(fight, point)) discoverRivalSecret(battle)
    }
    syncPromCrossfireScenes(battle)
    persist()
  }

  function battleCounter() {
    const fight = run.value?.tacticalBattle?.state
    if (!fight || !counterSignatureLieutenant(fight)) return false
    persist()
    return true
  }

  function battleParley(decision: 'ally' | 'truce') {
    const battle = run.value?.tacticalBattle
    if (!battle || !parleyWithLieutenant(battle, decision)) return false
    persist()
    return true
  }

  function battleSupport() {
    const battle = run.value?.tacticalBattle
    if (!battle || !useAlliedSignature(battle.state)) return false
    reconcileTacticalVictory(battle)
    persist()
    return true
  }

  function battleTurn() {
    const battle = run.value?.tacticalBattle
    const fight = battle?.state
    if (
      !battle ||
      !fight ||
      fight.phase !== 'active' ||
      promCrossfirePending(battle)
    )
      return
    endTurn(fight)
    reconcileTacticalVictory(battle)
    advanceRivalArena(battle)
    syncPromCrossfireScenes(battle)
    persist()
  }

  function battleRetreat() {
    const battle = run.value?.tacticalBattle
    const fight = battle?.state
    if (
      !battle ||
      !fight ||
      fight.phase !== 'active' ||
      promCrossfirePending(battle)
    )
      return
    fight.phase = 'defeat'
    fight.log =
      'You order a retreat. Your team survives, but the rival wins the ground.'
    syncPromCrossfireScenes(battle)
    persist()
  }

  function battleResolve() {
    if (!run.value) return
    const result = tacticalResultFor(run.value)
    if (!result) return
    const completed = {
      ...run.value,
      tacticalBattle: null,
      tacticalResult: result,
      tacticalHistory: [...(run.value.tacticalHistory ?? []), result],
    }
    run.value = resolveDispatch(completed)
    useQuestStore().record('comet-city-academy', 'battle-fought')
    persist()
  }

  function dispatch() {
    if (!run.value) return
    const before = run.value
    run.value = resolveDispatch(run.value)
    quest('team-dispatched', before)
    persist()
  }

  function choose(optionId: string) {
    if (!run.value) return
    run.value = chooseEncounter(run.value, optionId)
    persist()
  }

  function arcChoice(choiceId: string) {
    if (!run.value) return
    run.value = answerArcBeat(run.value, choiceId)
    persist()
  }

  function next() {
    if (!run.value) return
    const before = run.value
    run.value = nextSchoolDay(run.value)
    if (run.value.day > before.day)
      useQuestStore().record('comet-city-academy', 'day-finished')
    persist()
  }

  function end(choice: 'protect' | 'command' | 'share' | 'evacuate') {
    if (!run.value) return
    const before = run.value
    run.value = finishAcademy(run.value, choice)
    if (run.value.phase === 'ending' && before.phase !== 'ending')
      useQuestStore().record('comet-city-academy', 'term-finished')
    persist()
  }

  function restart() {
    run.value = null
    persist()
  }

  function accuse(villainId: string) {
    if (!run.value) return
    run.value = accuseMastermind(run.value, villainId)
    persist()
  }

  function updateSettings(next: Partial<PromSettings>) {
    settings.value = normalizeSettings({ ...settings.value, ...next })
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings.value))
    } catch {
      storageWarning.value =
        'This browser cannot save settings. They will reset when you leave.'
    }
  }

  function exportSave(): string {
    return run.value ? encodeSaveCode(run.value) : ''
  }

  /** Replaces the current term with a validated save code. */
  function importSave(code: string): boolean {
    const restored = decodeSaveCode(code)
    if (!restored) return false
    run.value = restored
    deedFacts = academyDeedFacts(restored)
    recordIdentity(
      Boolean(restored.signature && !yearbook.value[restored.signature]),
    )
    persist()
    return true
  }

  return {
    loaded,
    run,
    incidents,
    tactical,
    storageWarning,
    yearbook,
    settings,
    dossiers,
    termArchive,
    originGates,
    originNotice,
    originIsOpen,
    freePlayIsOpen,
    acknowledgeOrigins,
    setFullRoster,
    clearOriginNotice,
    load,
    begin,
    beginFirstWeek,
    heal,
    available,
    recruit,
    requestBackup,
    social,
    negotiate,
    visit,
    assign,
    lead,
    missionTactic,
    planCrisis,
    patrol,
    novelNight,
    dispatch,
    recommendRival,
    chooseCrossfirePartner,
    crossfireBond,
    startBattle,
    battleMode,
    battleScene,
    battleClick,
    battleCounter,
    battleParley,
    battleSupport,
    battleTurn,
    battleRetreat,
    battleResolve,
    choose,
    arcChoice,
    next,
    end,
    restart,
    accuse,
    updateSettings,
    exportSave,
    importSave,
  }
})
