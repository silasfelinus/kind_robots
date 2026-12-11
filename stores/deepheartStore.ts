import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { useAchievementStore } from './achievementStore'
import { usePlaybookKitStore } from './playbookKitStore'
import { useQuestStore } from './questStore'
import { useUserStore } from './userStore'
import {
  cpuMatchReceipt,
  onlineMatchReceipt,
  mergeMatchReceipts,
  readMatchReceipts,
  type MatchReceipt,
} from '~/utils/deepheart/matchRecords'
import {
  parseDeepheartModes,
  type DeepheartBackup,
} from '~/utils/deepheart/accountBackup'
import { modeVictoryAchievements } from '~/utils/deepheart/achievements'
import {
  readVersusLedger,
  recordVersusLedger,
  versusAchievements,
  versusMoments,
  versusProgress,
  versusQuestMetrics,
} from '~/utils/deepheart/versusProgress'
import { deepheartOnlineQuestCredit } from '~/utils/deepheart/onlineQuestOutcome'
import {
  SAVE_SLOTS,
  SAVES_VERSION,
  decodeChronicle,
  decodeSaves,
  emptyChronicle,
  recordFinish,
  recordProgress,
  recordStart,
  type Chronicle,
  type SaveFile,
  type SaveSlot,
} from '~/utils/deepheart/chronicle'
import { LAYERS } from '~/utils/deepheart/dungeon'
import * as engine from '~/utils/deepheart/engine'
import {
  MAX_COMPANIONS,
  activeSupports,
  activeSynergies,
  canRomance,
  optimizeParty,
  scoreParty,
  type PartyGoal,
  type PartyKnowledge,
  type PartyScore,
} from '~/utils/deepheart/party'
import {
  CHARACTERS,
  ROLES,
  VALUE_LABEL,
  character,
  shortName,
} from '~/utils/deepheart/roster'
import { CUSTOM_HERO_ID, CUSTOM_STAT_POINTS } from '~/utils/deepheart/types'
import type {
  EndingId,
  Gender,
  HeroSetup,
  RunState,
  RoleId,
  StatKey,
} from '~/utils/deepheart/types'

// Deepheart (conductor deepheart). Owns the delve in progress, the chronicle
// that outlives it, three save slots plus an autosave, and the site
// achievements a delve earns. Components read this store and call its
// actions; only this store touches localStorage.

export type DhScreen =
  | 'title'
  | 'builder'
  | 'delve'
  | 'chronicle'
  | 'saves'
  | 'collections'
  | 'admin'

const QUEST_GAME = 'deepheart'
const CHRONICLE_KEY = 'kr-deepheart-chronicle-v1'
const SAVES_KEY = 'kr-deepheart-saves-v1'
const HELD =
  'Saved Deepheart progress could not be read. It was left untouched; new progress lasts only this visit.'
const BLOCKED =
  'Browser storage is unavailable, so this delve will not be saved.'

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

function read(key: string): string | null {
  try {
    return storage()?.getItem(key) ?? null
  } catch {
    return null
  }
}

function presetHero(id: string): HeroSetup {
  const c = character(id)
  return {
    presetId: id,
    name: '',
    gender: c.gender,
    drawnTo: c.drawnTo.length ? [...c.drawnTo] : [],
    boon: c.edge,
  }
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

export const useDeepheartStore = defineStore('deepheart', () => {
  const screen = ref<DhScreen>('title')
  const run = ref<RunState | null>(null)
  const chronicle = ref<Chronicle>(emptyChronicle())
  const saves = ref<SaveFile>({ version: SAVES_VERSION, slots: [] })
  const heldChronicle = ref(false)
  const heldSaves = ref(false)
  const warning = ref('')
  const loaded = ref(false)

  const hero = ref<HeroSetup>(presetHero('idris'))
  const companions = ref<string[]>([])
  const goal = ref<PartyGoal>('balanced')
  const suggestions = ref<PartyScore[]>([])
  const focus = ref<string>('idris')
  const lastLine = ref('')
  const lastMoment = ref<string | null>(null)
  const lastFaces = ref<string[]>([])
  const roleFilter = ref<string>('all')

  const kit = () => usePlaybookKitStore()
  const quests = useQuestStore()
  const user = useUserStore()
  const romanceOn = computed(() => kit().settings.romance !== 'off')

  // ── Persistence ───────────────────────────────────────────────────────

  function load() {
    if (loaded.value) return
    loaded.value = true
    quests.load(QUEST_GAME)
    if (!storage()) warning.value = BLOCKED
    const c = decodeChronicle(read(CHRONICLE_KEY))
    heldChronicle.value = c === null
    chronicle.value = c ?? emptyChronicle()
    const s = decodeSaves(read(SAVES_KEY))
    heldSaves.value = s === null
    saves.value = s ?? { version: SAVES_VERSION, slots: [] }
    if (heldChronicle.value || heldSaves.value) warning.value = HELD
    if (chronicle.value.lastHero) {
      hero.value = clone(chronicle.value.lastHero)
      focus.value = hero.value.presetId
    }
    retireSoloSave()
  }

  function write(key: string, value: unknown, held: boolean) {
    if (held) return
    const store = storage()
    if (!store) return
    try {
      store.setItem(key, JSON.stringify(value))
    } catch {
      warning.value =
        'Local save is full or unavailable. This delve is not backed up.'
    }
  }

  function readModeSave(mode: 'cpu') {
    return read('deepheart-new-mode-v1-' + mode)
  }

  /**
   * Save the local Versus CPU match (after every single command) and credit
   * what that command proved: quests, achievements and the Versus ledger.
   */
  function writeModeSave(mode: 'cpu', state: unknown) {
    const device = storage()
    if (!device) throw new Error(BLOCKED)
    const key = 'deepheart-new-mode-v1-' + mode
    let previous: unknown = null
    try {
      previous = JSON.parse(device.getItem(key) ?? 'null')
    } catch {
      // An unreadable previous save cannot prove a quest transition.
    }
    device.setItem(key, JSON.stringify(state))
    const delta = versusProgress(previous, state)
    for (const [metric, amount] of versusQuestMetrics(delta))
      quests.record(QUEST_GAME, metric, amount)
    load()
    if (user.authenticatedUserId !== null)
      addMatchReceipt(cpuMatchReceipt(state, user.authenticatedUserId))
    const ledger = recordVersusLedger(
      readVersusLedger(chronicle.value.versus),
      delta,
    )
    if (JSON.stringify(ledger) !== JSON.stringify(chronicle.value.versus)) {
      chronicle.value = { ...chronicle.value, versus: ledger }
      persistChronicle()
    }
    const crew =
      (
        state as { state?: { players?: { id: string; crew?: string[] }[] } }
      )?.state?.players?.find((player) => player.id === 'human')?.crew ?? null
    awardModeVictories(versusAchievements(delta, ledger, crew))
    for (const id of versusMoments(delta, ledger)) kit().unlock('moments', id)
  }

  /**
   * Solo Delve is retired (Silas, 2026-12-07 PT: "We should just kill solo
   * delve"). Clear an old device save once and say so in one line.
   */
  function retireSoloSave() {
    const device = storage()
    try {
      if (device?.getItem('deepheart-new-mode-v1-solo') == null) return
      device.removeItem('deepheart-new-mode-v1-solo')
      warning.value =
        'Solo Delve has been retired, so its saved run was cleared. Versus is the way down now.'
    } catch {
      // A blocked store holds nothing to retire.
    }
  }

  function awardModeVictories(
    codes: ReturnType<typeof modeVictoryAchievements>,
  ) {
    if (!codes.length) return
    const achievements = useAchievementStore()
    for (const code of codes) {
      if (!achievements.hasEarnedCode(code))
        void achievements.rewardAchievementByCode(code)
    }
  }

  function addMatchReceipt(receipt: MatchReceipt | null) {
    if (!receipt) return
    load()
    if (heldChronicle.value) return
    const next = mergeMatchReceipts(chronicle.value.matchReceipts, [receipt])
    if (JSON.stringify(next) === JSON.stringify(chronicle.value.matchReceipts))
      return
    chronicle.value = { ...chronicle.value, matchReceipts: next }
    persistChronicle()
  }

  function recordOnlineMatch(row: unknown) {
    const owner = user.authenticatedUserId
    if (owner !== null) addMatchReceipt(onlineMatchReceipt(row, owner))
  }

  function recordOnlineQuestOutcomes(rows: unknown[]) {
    for (const row of rows) {
      recordOnlineMatch(row)
      const credit = deepheartOnlineQuestCredit(row)
      if (!credit) continue
      quests.recordReceipt(QUEST_GAME, credit.receipt, credit.metrics)
      awardModeVictories(
        modeVictoryAchievements({
          onlineFinished: true,
          onlineVictory: credit.metrics.includes('online-delve-victory'),
        }),
      )
    }
  }

  function persistChronicle() {
    write(CHRONICLE_KEY, chronicle.value, heldChronicle.value)
  }

  function persistSaves() {
    write(SAVES_KEY, saves.value, heldSaves.value)
  }

  const autosave = computed(
    () => saves.value.slots.find((s) => s.slot === 'auto') ?? null,
  )

  const slots = computed(() =>
    Array.from(
      { length: SAVE_SLOTS },
      (_, i) => saves.value.slots.find((s) => s.slot === i + 1) ?? null,
    ),
  )

  function slotLabel(r: RunState): string {
    const lead = engine.heroName(r)
    if (r.ending) return `${lead}: ${r.ending}`
    return `${lead} · ${LAYERS[r.layer]!.name}, room ${r.depth + 1}`
  }

  function putSlot(slot: SaveSlot['slot'], r: RunState) {
    const entry: SaveSlot = {
      slot,
      savedAt: new Date().toISOString(),
      label: slotLabel(r),
      run: clone(r),
    }
    saves.value = {
      ...saves.value,
      slots: [...saves.value.slots.filter((s) => s.slot !== slot), entry],
    }
    persistSaves()
  }

  function saveTo(slot: number) {
    if (run.value) putSlot(slot, run.value)
  }

  function loadFrom(slot: SaveSlot['slot']) {
    const entry = saves.value.slots.find((s) => s.slot === slot)
    if (!entry) return
    run.value = clone(entry.run)
    lastLine.value = ''
    screen.value = 'delve'
  }

  function deleteSlot(slot: SaveSlot['slot']) {
    saves.value = {
      ...saves.value,
      slots: saves.value.slots.filter((s) => s.slot !== slot),
    }
    persistSaves()
  }

  const canContinue = computed(
    () => !!autosave.value && !autosave.value.run.ending,
  )

  function continueRun() {
    if (canContinue.value) loadFrom('auto')
  }

  // ── Building a party ──────────────────────────────────────────────────

  function chooseHero(id: string) {
    hero.value = presetHero(id)
    companions.value = companions.value.filter((c) => c !== id)
    focus.value = id
    suggestions.value = []
  }

  function createCustomHero() {
    hero.value = {
      presetId: CUSTOM_HERO_ID,
      name: hero.value.name.trim() || 'Wanderer',
      gender: hero.value.gender,
      drawnTo: [...hero.value.drawnTo],
      boon: hero.value.boon,
      custom: {
        role: 'warrior',
        appearance: 'An adult animal-person adventurer',
        points: {},
      },
    }
    focus.value = CUSTOM_HERO_ID
    suggestions.value = []
  }

  function setCustomRole(role: RoleId) {
    if (hero.value.custom && ROLES[role])
      hero.value.custom = { ...hero.value.custom, role }
    suggestions.value = []
  }

  function setCustomAppearance(appearance: string) {
    if (hero.value.custom)
      hero.value.custom = {
        ...hero.value.custom,
        appearance: appearance.slice(0, 120),
      }
  }

  const unspentPoints = computed(() =>
    Math.max(
      0,
      CUSTOM_STAT_POINTS -
        Object.values(hero.value.custom?.points ?? {}).reduce(
          (sum, value) => sum + Math.max(0, Number(value) || 0),
          0,
        ),
    ),
  )

  function adjustCustomPoint(key: StatKey, change: -1 | 1) {
    const custom = hero.value.custom
    if (!custom || (change > 0 && unspentPoints.value === 0)) return
    const current = custom.points[key] ?? 0
    const next = Math.max(0, Math.min(CUSTOM_STAT_POINTS, current + change))
    if (next === current) return
    hero.value.custom = {
      ...custom,
      points: { ...custom.points, [key]: next },
    }
    suggestions.value = []
  }

  function setHeroName(name: string) {
    hero.value = { ...hero.value, name: name.slice(0, 24) }
  }

  function setHeroGender(gender: Gender) {
    hero.value = { ...hero.value, gender }
  }

  function toggleDrawnTo(gender: Gender) {
    const has = hero.value.drawnTo.includes(gender)
    hero.value = {
      ...hero.value,
      drawnTo: has
        ? hero.value.drawnTo.filter((g) => g !== gender)
        : [...hero.value.drawnTo, gender],
    }
  }

  function setBoon(boon: StatKey) {
    hero.value = { ...hero.value, boon }
  }

  function toggleCompanion(id: string) {
    focus.value = id
    if (id === hero.value.presetId) return
    if (companions.value.includes(id))
      companions.value = companions.value.filter((c) => c !== id)
    else if (companions.value.length < MAX_COMPANIONS)
      companions.value = [...companions.value, id]
  }

  const knownParty = computed<PartyKnowledge>(() => ({
    supports: chronicle.value.supports,
    romances: chronicle.value.romances,
    values: chronicle.value.values,
  }))

  function optimize(next?: PartyGoal) {
    if (next) goal.value = next
    // The optimizer should not know the player's undiscovered friendships
    // or romantic compatibility, even though those bonuses are real in combat.
    suggestions.value = optimizeParty(
      hero.value,
      goal.value,
      3,
      [1, 2, 3],
      knownParty.value,
    )
  }

  function useSuggestion(score: PartyScore) {
    companions.value = [...score.companions]
    focus.value = score.companions[0] ?? hero.value.presetId
  }

  const partyScore = computed(() =>
    scoreParty(hero.value, companions.value, goal.value, knownParty.value),
  )
  const builderSynergies = computed(() =>
    activeSynergies([hero.value.presetId, ...companions.value]),
  )
  const builderSupports = computed(() =>
    activeSupports([hero.value.presetId, ...companions.value]),
  )
  const builderRomances = computed(() =>
    companions.value.filter((id) =>
      canRomance(hero.value, id, companions.value),
    ),
  )

  function randomParty() {
    const pool = CHARACTERS.map((c) => c.id).filter(
      (id) => id !== hero.value.presetId,
    )
    const picked: string[] = []
    while (picked.length < 3) {
      const id = pool[Math.floor(Math.random() * pool.length)]!
      if (!picked.includes(id)) picked.push(id)
    }
    companions.value = picked
  }

  function newGame() {
    load()
    lastLine.value = ''
    lastMoment.value = null
    lastFaces.value = []
    screen.value = 'builder'
  }

  function startDelve() {
    if (!companions.value.length) return
    const seed = Math.floor(Math.random() * 2 ** 31)
    run.value = engine.createRun(clone(hero.value), [...companions.value], seed)
    chronicle.value = recordStart(chronicle.value, run.value)
    persistChronicle()
    lastLine.value = ''
    lastMoment.value = null
    lastFaces.value = []
    screen.value = 'delve'
    commit(0)
  }

  function abandon() {
    run.value = null
    screen.value = 'title'
  }

  // ── Playing ───────────────────────────────────────────────────────────

  function commit(solvedBefore: number) {
    const r = run.value
    if (!r) return
    const k = kit()
    for (const id of r.moments) k.unlock('moments', id)
    for (const id of r.reveals) k.unlock('reveals', id)
    let next = recordProgress(chronicle.value, r, solvedBefore)
    if (r.ending && !r.flags.recorded) {
      r.flags.recorded = true
      k.unlock('endings', r.ending)
      next = recordFinish(next, r)
    }
    // Classic Solo is retired to the admin tools for reference (deepheart/
    // t-032): it no longer earns quests or achievements, which Versus owns.
    chronicle.value = next
    persistChronicle()
    putSlot('auto', r)
  }

  function step(action: (r: RunState) => void) {
    const r = run.value
    if (!r) return
    const solved = r.puzzlesSolved
    action(r)
    commit(solved)
  }

  const chooseDoor = (i: number) => step((r) => engine.chooseDoor(r, i))
  const act = (a: engine.CombatAction) => step((r) => engine.act(r, a))
  const autoTurn = () =>
    step((r) => {
      if (engine.currentActor(r)) engine.act(r, engine.autoAction(r))
    })
  const attemptParley = () => step((r) => engine.attemptParley(r))
  const autoFight = () =>
    step((r) => {
      for (let i = 0; i < 400 && r.phase === 'fight'; i++)
        engine.act(r, engine.autoAction(r))
    })
  const answerRiddle = (a: string) => step((r) => engine.answerRiddle(r, a))
  const pressRune = (i: number) => step((r) => engine.pressRune(r, i))
  const pressGlyph = (g: number) => step((r) => engine.pressGlyph(r, g))
  const replaySequence = () => step((r) => engine.useSequenceShow(r))
  const toggleWeight = (i: number) => step((r) => engine.toggleWeight(r, i))
  const weigh = () => step((r) => engine.weighScales(r))
  const leavePuzzle = () => step((r) => engine.leavePuzzle(r))
  const openTreasure = (c: engine.TreasureChoice) =>
    step((r) => engine.openTreasure(r, c))
  function chooseOption(id: string) {
    const current = run.value
    const option = current
      ? engine.currentEvent(current)?.options.find((entry) => entry.id === id)
      : null
    const before = current?.choices.length ?? 0
    step((r) => {
      engine.chooseOption(r, id)
      if (!option?.tag || r.choices.length === before) return
      for (const member of r.companions) {
        const c = character(member)
        const verdict = c.likes.includes(option.tag)
          ? 'likes'
          : c.dislikes === option.tag
            ? 'dislikes'
            : null
        if (!verdict || chronicle.value.values[member]?.includes(option.tag))
          continue
        r.notices.push({
          tone: verdict === 'likes' ? 'heart' : 'info',
          text: `Discovered: ${shortName(c)} ${verdict} ${VALUE_LABEL[option.tag]}.`,
        })
      }
    })
    if (!option?.tag || !run.value || run.value.choices.length === before)
      return
    const values = { ...chronicle.value.values }
    for (const member of run.value.companions) {
      const c = character(member)
      if (!c.likes.includes(option.tag) && c.dislikes !== option.tag) continue
      values[member] = [...new Set([...(values[member] ?? []), option.tag])]
    }
    chronicle.value = { ...chronicle.value, values }
    persistChronicle()
  }
  const equip = (id: string | null) => step((r) => engine.equipLoot(r, id))
  const leaveCamp = () => {
    lastLine.value = ''
    lastMoment.value = null
    lastFaces.value = []
    step((r) => engine.leaveCamp(r))
  }
  const chooseEnding = (e: EndingId) => step((r) => engine.chooseEnding(r, e))
  const chooseCourtOption = (id: string) =>
    step((r) => engine.chooseCourtOption(r, id))

  function campAction(option: engine.CampOption) {
    lastLine.value = ''
    lastMoment.value = null
    lastFaces.value = []
    step((r) => {
      lastLine.value = engine.campAction(r, option, romanceOn.value)
      lastMoment.value = engine.campSceneMoment(r, option, lastLine.value)
    })
    if (!lastLine.value) return
    // Not every support conversation has a separate approved painting.
    // In those cases display the participants' real rendered portraits.
    lastFaces.value =
      option.kind === 'support'
        ? option.key.split('+')
        : 'id' in option
          ? [option.id]
          : []
    if (option.kind !== 'romance' || !run.value?.partners.includes(option.id))
      return
    const c = character(option.id)
    const partners = c.poly && c.partner ? [option.id, c.partner] : [option.id]
    chronicle.value = {
      ...chronicle.value,
      romances: [...new Set([...chronicle.value.romances, ...partners])],
    }
    persistChronicle()
  }

  const campOptions = computed(() => {
    const r = run.value
    if (!r) return []
    return engine.campOptions(r, romanceOn.value)
  })

  const meterValues = computed((): Record<string, number> => {
    const r = run.value
    const values: Record<string, number> = {}
    if (!r) return values
    return {
      depth: engine.depthMeter(r),
      health: engine.partyHealth(r),
      gold: r.gold,
      potions: r.potions,
    }
  })

  function finishedTo(next: DhScreen) {
    run.value = null
    screen.value = next
  }

  function accountSnapshot(owner?: number): DeepheartBackup | null {
    load()
    if (heldSaves.value || heldChronicle.value) return null
    const kitSave = kit().accountSnapshot('deepheart')
    if (!kitSave) return null
    let modes
    try {
      const local: Record<string, unknown> = {}
      const raw = readModeSave('cpu')
      if (raw !== null) local.cpu = JSON.parse(raw)
      modes = parseDeepheartModes(local, owner)
    } catch {
      return null
    }
    return clone({
      kit: kitSave,
      kind: 'deepheart',
      version: 1,
      chronicle: {
        ...chronicle.value,
        matchReceipts: readMatchReceipts(chronicle.value.matchReceipts).filter(
          (receipt) => owner === undefined || receipt.owner === owner,
        ),
      },
      saves: saves.value,
      quests: quests.snapshot(QUEST_GAME),
      modes,
    })
  }

  function restoreAccount(backup: DeepheartBackup, owner?: number): boolean {
    load()
    if (run.value || heldSaves.value || heldChronicle.value) return false
    const device = storage()
    let modes
    try {
      modes =
        backup.modes === undefined
          ? undefined
          : parseDeepheartModes(backup.modes, owner)
      if (modes && !device) return false
    } catch {
      return false
    }
    if (backup.kit && !kit().restoreAccount('deepheart', backup.kit))
      return false
    const existingReceipts = readMatchReceipts(chronicle.value.matchReceipts)
    chronicle.value = clone({
      ...backup.chronicle,
      matchReceipts: mergeMatchReceipts(
        existingReceipts,
        readMatchReceipts(backup.chronicle.matchReceipts).filter(
          (receipt) => owner === undefined || receipt.owner === owner,
        ),
      ),
    })
    saves.value = clone(backup.saves)
    if (backup.quests) quests.restore(QUEST_GAME, backup.quests)
    if (chronicle.value.lastHero) {
      hero.value = clone(chronicle.value.lastHero)
      focus.value = hero.value.presetId
    }
    if (modes && device) {
      try {
        if (modes.cpu !== undefined)
          device.setItem('deepheart-new-mode-v1-cpu', JSON.stringify(modes.cpu))
      } catch {
        return false
      }
    }
    persistChronicle()
    persistSaves()
    return true
  }

  function resetChronicle() {
    heldChronicle.value = false
    chronicle.value = emptyChronicle()
    persistChronicle()
  }

  /**
   * Settings → Forget progress. The kit's reset only cleared the shared
   * scrapbook unlocks, so delves, endings, delvers met, save slots and the
   * Versus CPU save all survived (Silas, 2026-12-06 PT: "Forget
   * progress in settings doesn't work"). This clears every Deepheart record
   * on this device. The manual account backup and site-wide achievements and
   * quest stars are separate records and stay.
   */
  function forgetEverything() {
    run.value = null
    screen.value = 'title'
    lastLine.value = ''
    lastMoment.value = null
    lastFaces.value = []
    hero.value = presetHero('idris')
    focus.value = 'idris'
    companions.value = []
    suggestions.value = []
    resetChronicle()
    heldSaves.value = false
    saves.value = { version: SAVES_VERSION, slots: [] }
    persistSaves()
    const device = storage()
    try {
      for (const mode of ['solo', 'cpu'] as const)
        device?.removeItem('deepheart-new-mode-v1-' + mode)
    } catch {
      // A blocked store has nothing on this device to forget.
    }
    warning.value = ''
  }

  return {
    screen,
    run,
    chronicle,
    saves,
    warning,
    hero,
    companions,
    goal,
    suggestions,
    focus,
    lastLine,
    lastMoment,
    lastFaces,
    roleFilter,
    romanceOn,
    autosave,
    slots,
    canContinue,
    partyScore,
    builderSynergies,
    builderSupports,
    builderRomances,
    unspentPoints,
    campOptions,
    meterValues,
    load,
    readModeSave,
    writeModeSave,
    recordOnlineQuestOutcomes,
    recordOnlineMatch,
    newGame,
    continueRun,
    saveTo,
    loadFrom,
    deleteSlot,
    chooseHero,
    createCustomHero,
    setCustomRole,
    setCustomAppearance,
    adjustCustomPoint,
    setHeroName,
    setHeroGender,
    toggleDrawnTo,
    setBoon,
    toggleCompanion,
    optimize,
    useSuggestion,
    randomParty,
    startDelve,
    abandon,
    chooseDoor,
    act,
    autoTurn,
    autoFight,
    attemptParley,
    answerRiddle,
    pressRune,
    pressGlyph,
    replaySequence,
    toggleWeight,
    weigh,
    leavePuzzle,
    openTreasure,
    chooseOption,
    equip,
    campAction,
    leaveCamp,
    chooseEnding,
    chooseCourtOption,
    finishedTo,
    resetChronicle,
    forgetEverything,
    accountSnapshot,
    restoreAccount,
  }
})
