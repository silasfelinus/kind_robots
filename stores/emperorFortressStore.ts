import { usePlaybookRunReviewStore } from '~/stores/playbookRunReviewStore'
import { playbookRunKey } from '~/utils/playbook/runReview'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  assignQuest,
  chooseAudienceOption,
  chooseTalkOption,
  challengeRumour,
  chooseChanceEvent,
  createRun,
  earnFlag,
  equipItem,
  finishDay,
  isOver,
  previewQuest,
  recruit,
  upgradeBeds,
  withdrawQuest,
} from '~/utils/emperorOfDust/fortress/engine'
import {
  buyItem,
  sellItem,
  treatFollower,
} from '~/utils/emperorOfDust/fortress/market'
import type { TreatmentKind } from '~/utils/emperorOfDust/fortress/market'
import { FORTRESS_LIVE_TEXT } from '~/utils/emperorOfDust/fortress/content'
import { allegiancesKnown } from '~/utils/emperorOfDust/fortress/codex'
import {
  SLOT_COUNT,
  decodeBook,
  decodeCodex,
  decodeSlot,
  emptyCodex,
  encodeBook,
  encodeSlot,
  mergeCodex,
  newBook,
  recordDawn,
  rewindTo,
  updateCurrent,
} from '~/utils/emperorOfDust/fortress/saves'
import type { SaveBook, SlotRecord } from '~/utils/emperorOfDust/fortress/saves'
import type {
  Codex,
  DawnReport,
  FortressRun,
} from '~/utils/emperorOfDust/fortress/types'
import {
  acquireRelic,
  chooseNextLoadout,
  claimableRelics,
  decodeRelicVault,
  emptyRelicVault,
  encodeRelicVault,
} from '~/utils/emperorOfDust/fortress/relics'
import type { RelicId, RelicVault } from '~/utils/emperorOfDust/fortress/relics'
import {
  codexAchievements,
  dawnAchievements,
  relicAchievements,
} from '~/utils/emperorOfDust/fortress/achievements'
import { useAchievementStore } from './achievementStore'
import { useQuestStore } from './questStore'
import {
  LEGACY_KEY,
  applyLegacy,
  decodeLegacy,
  earnLegacy,
  emptyLegacy,
  encodeLegacy,
} from '~/utils/emperorOfDust/fortress/legacy'
import type { LegacyRecord } from '~/utils/emperorOfDust/fortress/legacy'
import type { EndingId } from '~/utils/emperorOfDust/fortress/endings'
import {
  SCRAPBOOK_KEY,
  decodeScrapbook,
  emptyScrapbook,
  rememberReign,
} from '~/utils/emperorOfDust/fortress/scrapbook'
import type { ReignMemory } from '~/utils/emperorOfDust/fortress/scrapbook'
import {
  applyRuler,
  rulerCanBeChosen,
  rulerOf,
} from '~/utils/emperorOfDust/fortress/ruler'
import { loadPlaybookLiveText } from './utils/playbookLiveText'
import {
  DEFAULT_EMPEROR_AUDIO_PREFS,
  cleanEmperorAudioPref,
  isEmperorAudioPrefKey,
  readEmperorAudioPrefs,
} from '~/utils/emperorOfDust/audio/prefs'
import type { EmperorAudioPrefs } from '~/utils/emperorOfDust/audio/prefs'
import {
  AUTO_KEY,
  CODEX_KEY,
  INTRO_KEY,
  PREFERENCES_KEY,
  RELIC_KEY,
  SPEED_KEY,
  slotKey,
} from '~/utils/emperorOfDust/fortress/storageKeys'

// Emperor of Dust v0.3 (Fortress), conductor SYSTEMS-V03.md.
export type TextSpeed = 'normal' | 'fast' | 'instant'
export type ReadingSize = 'comfortable' | 'large' | 'extra-large'
/** Reading, display and (t-073) sound settings, one stored object. */
export type FortressPreferences = {
  readingSize: ReadingSize
  readingFont: 'serif' | 'sans'
  readingWidth: 'balanced' | 'wide'
  contrast: 'standard' | 'high'
  motion: 'system' | 'reduced'
} & EmperorAudioPrefs
export const DEFAULT_FORTRESS_PREFERENCES: FortressPreferences = {
  readingSize: 'comfortable',
  readingFont: 'serif',
  readingWidth: 'balanced',
  contrast: 'standard',
  motion: 'system',
  ...DEFAULT_EMPEROR_AUDIO_PREFS,
}
const TEXT_SPEEDS: readonly TextSpeed[] = ['normal', 'fast', 'instant']
const VALID_PREFERENCES = {
  readingSize: ['comfortable', 'large', 'extra-large'],
  readingFont: ['serif', 'sans'],
  readingWidth: ['balanced', 'wide'],
  contrast: ['standard', 'high'],
  motion: ['system', 'reduced'],
} as const
type ReadingKey = keyof typeof VALID_PREFERENCES
function parsePreferences(raw: string | null | undefined): FortressPreferences {
  if (!raw) return { ...DEFAULT_FORTRESS_PREFERENCES }
  try {
    const obj: unknown = JSON.parse(raw)
    if (!obj || typeof obj !== 'object' || Array.isArray(obj))
      return { ...DEFAULT_FORTRESS_PREFERENCES }
    const record = obj as Record<string, unknown>
    // Sound settings (t-073) joined this object later: an older stored value
    // has none of them and reads as the defaults; bad values fall back alone.
    const result: FortressPreferences = {
      ...DEFAULT_FORTRESS_PREFERENCES,
      ...readEmperorAudioPrefs(record),
    }
    for (const key of Object.keys(VALID_PREFERENCES) as ReadingKey[]) {
      const value = record[key]
      if (
        typeof value === 'string' &&
        (VALID_PREFERENCES[key] as readonly string[]).includes(value)
      )
        (result as Record<string, unknown>)[key] = value
    }
    return result
  } catch {
    return { ...DEFAULT_FORTRESS_PREFERENCES }
  }
}
// Day 1 petitions and their kind answers, for the existing achievements.
const DAY_ONE_PETITIONS = ['q-d01-aqueduct', 'q-d01-toll', 'q-d01-mirefen']
const KIND_ORDERS = [
  'q-d01-aqueduct-repair',
  'q-d01-toll-parley',
  'q-d01-mirefen-escort',
]
const newSeed = (): number => Date.now() >>> 0 || 1
/** The shared daily, weekly and evergreen book: utils/quests/books/emperorOfDust.ts. */
const QUEST_GAME = 'emperor-of-dust'
const BLOCKED = 'Browser storage is blocked. This run may not persist.'
const FULL = 'Local save unavailable or full. This session is not backed up.'
const VAULT_HELD = 'The relic vault could not be read. It was not overwritten.'
const CODEX_HELD =
  'The Codex could not be read. It was not overwritten; what you learn now lasts only this visit.'
const AUTOSAVE_HELD =
  'The autosave could not be read. It was not overwritten; start a new run or load a slot.'

/** localStorage, or null when it is missing or access itself throws. */
function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

export const useEmperorFortressStore = defineStore('emperorFortress', () => {
  const book = ref<SaveBook | null>(null)
  const codex = ref<Codex>(emptyCodex())
  const slots = ref<(SlotRecord | null)[]>(Array(SLOT_COUNT).fill(null))
  const loaded = ref(false)
  /** The introduction is showing: on a first visit with no save, or replayed from the Chronicle. */
  const introOpen = ref(false)
  /** The last write that failed; cleared once the autosave writes again. */
  const writeWarning = ref('')
  /** Stored data that could not be read and is being left untouched. */
  const heldNotices = ref<string[]>([])
  const storageWarning = computed(() =>
    [...heldNotices.value, writeWarning.value].filter(Boolean).join(' '),
  )
  /** Slots whose stored text is unreadable: never written over until cleared. */
  const slotUnreadable = ref<boolean[]>(Array(SLOT_COUNT).fill(false))
  const lastResponse = ref('')
  const lastReport = ref<DawnReport | null>(null)
  /** Codex ids learned by the last answer or talk, for the reveal moment. */
  const lastLearned = ref<string[]>([])
  const relicVault = ref<RelicVault>(emptyRelicVault())
  const legacy = ref<LegacyRecord>(emptyLegacy())
  const scrapbook = ref<ReignMemory[]>(emptyScrapbook())
  let scrapbookHeld = false
  let legacyHeld = false
  const textSpeed = ref<TextSpeed>('normal')
  const preferences = ref<FortressPreferences>({
    ...DEFAULT_FORTRESS_PREFERENCES,
  })
  let relicVaultUnreadable = false
  // An unreadable autosave or Codex is never overwritten: the autosave waits
  // until the player starts a new run or loads a slot, the Codex for good.
  let autosaveHeld = false
  let codexHeld = false
  let codexPending = false

  const run = computed<FortressRun | null>(() => book.value?.current ?? null)
  const day = computed(() => run.value?.day ?? 1)
  /** The reigning ruler (t-075); older saves read as the default Emperor. */
  const ruler = computed(() => rulerOf(run.value ?? {}))
  /** The ruler can still be chosen: a reign that has not begun. */
  const canChooseRuler = computed(
    () =>
      !!book.value &&
      book.value.dawns.length === 1 &&
      rulerCanBeChosen(book.value.current),
  )
  const rewindableDays = computed(() =>
    (book.value?.dawns ?? []).map((dawn) => dawn.day),
  )
  const claimable = computed(() =>
    run.value ? claimableRelics(run.value, relicVault.value) : [],
  )

  function hold(notice: string) {
    if (!heldNotices.value.includes(notice))
      heldNotices.value = [...heldNotices.value, notice]
  }

  function release(notice: string) {
    heldNotices.value = heldNotices.value.filter((entry) => entry !== notice)
  }

  /**
   * One setItem. A browser that refuses it (blocked, or over quota) leaves
   * the previous value in place, so a failed autosave never damages the last
   * good one; the failure is reported, not ignored.
   */
  function write(key: string, value: string): boolean {
    const store = storage()
    if (!store) {
      writeWarning.value = BLOCKED
      return false
    }
    try {
      store.setItem(key, value)
      return true
    } catch {
      writeWarning.value = FULL
      return false
    }
  }

  /** The stored text, null when there is none, undefined when reading threw. */
  function read(key: string): string | null | undefined {
    const store = storage()
    if (!store) return null
    try {
      return store.getItem(key)
    } catch {
      return undefined
    }
  }

  function persist() {
    if (!book.value || autosaveHeld) return
    if (!write(AUTO_KEY, encodeBook(book.value))) return
    if (codexPending) persistCodex()
    if (!codexPending) writeWarning.value = ''
  }

  /** Adds ids to the persistent Codex; returns the ones that were new. */
  function remember(ids: readonly string[]): string[] {
    const merged = mergeCodex(codex.value, ids)
    if (merged === codex.value) return []
    const added = merged.revealed.filter(
      (id) => !codex.value.revealed.includes(id),
    )
    codex.value = merged
    persistCodex()
    if (added.length)
      useQuestStore().record(QUEST_GAME, 'codex-learned', added.length)
    return added
  }

  function persistCodex() {
    if (codexHeld) return
    codexPending = !write(CODEX_KEY, JSON.stringify(codex.value))
  }

  function equippedRelics(): string[] {
    return [...relicVault.value.nextLoadout]
  }

  function saveRelics(next: RelicVault) {
    if (relicVaultUnreadable)
      throw new Error(
        'The relic vault is unreadable; it will not be overwritten',
      )
    if (!write(RELIC_KEY, encodeRelicVault(next)))
      throw new Error('The relic vault could not be saved; nothing changed')
    relicVault.value = next
  }

  function claimRelic(id: RelicId) {
    const before = relicVault.value
    saveRelics(acquireRelic(before, current(), id))
    useQuestStore().record(QUEST_GAME, 'relic-claimed')
    award(relicAchievements(before, relicVault.value))
  }

  function setNextRelics(ids: RelicId[]) {
    saveRelics(chooseNextLoadout(relicVault.value, ids))
  }

  function setTextSpeed(speed: TextSpeed) {
    textSpeed.value = speed
    write(SPEED_KEY, speed)
  }

  function setPreference<K extends keyof FortressPreferences>(
    key: K,
    value: FortressPreferences[K],
  ) {
    let clean: unknown
    if (isEmperorAudioPrefKey(key)) {
      clean = cleanEmperorAudioPref(key, value)
      if (clean === undefined) return
    } else if (
      (VALID_PREFERENCES[key as ReadingKey] as readonly unknown[]).includes(
        value,
      )
    )
      clean = value
    else return
    preferences.value = { ...preferences.value, [key]: clean }
    write(PREFERENCES_KEY, JSON.stringify(preferences.value))
  }

  function resetPreferences() {
    preferences.value = { ...DEFAULT_FORTRESS_PREFERENCES }
    textSpeed.value = 'normal'
    write(PREFERENCES_KEY, JSON.stringify(preferences.value))
    write(SPEED_KEY, 'normal')
  }

  /** Fires catalog codes at the deed; the achievement store ignores repeats. */
  function award(codes: string[]) {
    if (!codes.length) return
    const achievements = useAchievementStore()
    for (const code of codes) void achievements.rewardAchievementByCode(code)
  }

  function awardAchievements(next: FortressRun) {
    const won = new Set(
      next.reports
        .flatMap((report) => report.quests)
        .filter((quest) => quest.tier === 'success' || quest.tier === 'triumph')
        .map((quest) => quest.questId),
    )
    if (!won.size) return
    const achievements = useAchievementStore()
    void achievements.rewardAchievementByCode(
      'emperor-of-dust-orders-carried-out',
    )
    const ids = [...won]
    if (
      DAY_ONE_PETITIONS.every((prefix) =>
        ids.some((id) => id.startsWith(prefix)),
      )
    )
      void achievements.rewardAchievementByCode(
        'emperor-of-dust-day-well-ruled',
      )
    if (KIND_ORDERS.every((id) => won.has(id)))
      void achievements.rewardAchievementByCode(
        'emperor-of-dust-merciful-court',
      )
  }

  function load() {
    if (loaded.value) return
    if (!storage()) writeWarning.value = BLOCKED
    const rawLegacy = read(LEGACY_KEY)
    const savedLegacy = decodeLegacy(rawLegacy)
    legacyHeld = rawLegacy === undefined || (!!rawLegacy && !savedLegacy)
    if (legacyHeld)
      hold('The legacy record is unreadable and was not overwritten.')
    legacy.value = savedLegacy ?? emptyLegacy()
    const rawScrapbook = read(SCRAPBOOK_KEY)
    const savedScrapbook = decodeScrapbook(rawScrapbook)
    scrapbookHeld =
      rawScrapbook === undefined || (!!rawScrapbook && !savedScrapbook)
    if (scrapbookHeld)
      hold('The reign scrapbook is unreadable and was not overwritten.')
    scrapbook.value = savedScrapbook ?? emptyScrapbook()
    const rawRelics = read(RELIC_KEY)
    const vault = decodeRelicVault(rawRelics ?? null)
    relicVaultUnreadable = rawRelics === undefined || (!!rawRelics && !vault)
    if (relicVaultUnreadable) hold(VAULT_HELD)
    relicVault.value = vault ?? emptyRelicVault()
    const speed = read(SPEED_KEY)
    textSpeed.value = TEXT_SPEEDS.find((entry) => entry === speed) ?? 'normal'
    preferences.value = parsePreferences(read(PREFERENCES_KEY))
    const rawCodex = read(CODEX_KEY)
    const savedCodex = decodeCodex(rawCodex ?? null)
    codexHeld = rawCodex === undefined || (!!rawCodex && !savedCodex)
    if (codexHeld) hold(CODEX_HELD)
    codex.value = savedCodex ?? emptyCodex()
    const raw = read(AUTO_KEY)
    const saved = decodeBook(raw ?? null)
    autosaveHeld = raw === undefined || (!!raw && !saved)
    if (autosaveHeld) hold(AUTOSAVE_HELD)
    const rawSlots = Array.from({ length: SLOT_COUNT }, (_, i) =>
      read(slotKey(i)),
    )
    slots.value = rawSlots.map((rawSlot) => decodeSlot(rawSlot ?? null))
    slotUnreadable.value = rawSlots.map(
      (rawSlot, i) => rawSlot === undefined || (!!rawSlot && !slots.value[i]),
    )
    book.value =
      saved ??
      newBook(applyLegacy(createRun(newSeed(), equippedRelics()), legacy.value))
    const untouched =
      !saved ||
      (saved.current.day === 1 &&
        !saved.current.audiencesHeard.length &&
        !saved.current.active.length)
    introOpen.value =
      read(INTRO_KEY) !== '1' && untouched && slots.value.every((slot) => !slot)
    loaded.value = true
    if (!raw) persist()
    absorbAllegiances()
    lastLearned.value = []
    void loadPlaybookLiveText('emperor-of-dust', FORTRESS_LIVE_TEXT).then(
      (changed) => {
        if (changed && book.value) book.value = { ...book.value }
      },
    )
  }

  function openIntro() {
    introOpen.value = true
  }

  /**
   * Crowns the ruler chosen at New Reign (t-075). The Day 1 dawn is rebuilt
   * with the identity, so a rewind to Day 1 keeps it, and choosing again
   * replaces the earlier temperament rather than stacking it.
   */
  function crownRuler(choice: unknown) {
    if (!loaded.value) load()
    if (!canChooseRuler.value)
      throw new Error('The ruler is chosen before the reign begins')
    book.value = newBook(applyRuler(current(), choice))
    persist()
  }

  function closeIntro() {
    introOpen.value = false
    write(INTRO_KEY, '1')
  }

  function current(): FortressRun {
    if (!loaded.value || !book.value) throw new Error('Load the fortress first')
    return book.value.current
  }

  function commit(next: FortressRun) {
    book.value = updateCurrent(book.value!, next)
    persist()
  }

  /** The player chose a run to replace an unreadable autosave with. */
  function releaseAutosave() {
    autosaveHeld = false
    release(AUTOSAVE_HELD)
  }

  function setLegacyWrit(enabled: boolean) {
    if (!loaded.value) load()
    if (legacyHeld) throw new Error('The legacy record is unreadable')
    if (enabled && !legacy.value.endings.length)
      throw new Error('Complete a reign before selecting the veteran writ')
    const next = { ...legacy.value, useWrit: enabled, selectedFavor: null }
    if (!write(LEGACY_KEY, encodeLegacy(next)))
      throw new Error('The legacy preference could not be saved')
    legacy.value = next
  }

  function setLegacyFavor(id: EndingId | null) {
    if (!loaded.value) load()
    if (legacyHeld) throw new Error('The legacy record is unreadable')
    if (id && !legacy.value.endings.includes(id))
      throw new Error('That legacy favor has not been earned')
    const next = { ...legacy.value, useWrit: false, selectedFavor: id }
    if (!write(LEGACY_KEY, encodeLegacy(next)))
      throw new Error('The legacy preference could not be saved')
    legacy.value = next
  }

  function newRun() {
    if (!loaded.value) load()
    book.value = newBook(
      applyLegacy(createRun(newSeed(), equippedRelics()), legacy.value),
    )
    usePlaybookRunReviewStore().begin(
      'emperor-of-dust',
      playbookRunKey(book.value.current),
    )
    lastReport.value = null
    lastResponse.value = ''
    lastLearned.value = []
    introOpen.value = true
    releaseAutosave()
    persist()
  }

  /**
   * The user explicitly requested a clean slate. Only Emperor-owned progress
   * is removed; reading preferences, account achievements and other games
   * remain untouched. A failed read cannot silently erase an unreadable save.
   */
  function resetProgress() {
    if (!loaded.value) load()
    const store = storage()
    if (!store)
      throw new Error('Browser storage is blocked; no progress was erased')
    const keys = [
      AUTO_KEY,
      ...Array.from({ length: SLOT_COUNT }, (_, slot) => slotKey(slot)),
      CODEX_KEY,
      RELIC_KEY,
      LEGACY_KEY,
      SCRAPBOOK_KEY,
      INTRO_KEY,
    ]
    let saved: { key: string; value: string | null }[]
    try {
      saved = keys.map((key) => ({ key, value: store.getItem(key) }))
    } catch {
      throw new Error('Saved progress could not be read; nothing was erased')
    }
    const removed: { key: string; value: string | null }[] = []
    try {
      for (const entry of saved) {
        store.removeItem(entry.key)
        removed.push(entry)
      }
    } catch {
      let restored = true
      for (const entry of removed) {
        try {
          if (entry.value !== null) store.setItem(entry.key, entry.value)
        } catch {
          restored = false
        }
      }
      throw new Error(
        restored
          ? 'Browser storage refused the reset; previous progress was restored'
          : 'Storage failed during reset; some previous progress could not be restored',
      )
    }

    book.value = newBook(createRun(newSeed()))
    codex.value = emptyCodex()
    slots.value = Array(SLOT_COUNT).fill(null)
    slotUnreadable.value = Array(SLOT_COUNT).fill(false)
    relicVault.value = emptyRelicVault()
    legacy.value = emptyLegacy()
    scrapbook.value = emptyScrapbook()
    lastReport.value = null
    lastResponse.value = ''
    lastLearned.value = []
    introOpen.value = true
    autosaveHeld = false
    codexHeld = false
    codexPending = false
    relicVaultUnreadable = false
    legacyHeld = false
    scrapbookHeld = false
    heldNotices.value = []
    writeWarning.value = ''
    persist()
    usePlaybookRunReviewStore().begin(
      'emperor-of-dust',
      playbookRunKey(book.value.current),
    )
  }

  /** Answers a barracks talk; returns the beat it moves on to, if it goes on. */
  function talk(talkId: string, optionId: string): string | undefined {
    const known = codex.value
    const heard = (current().talksHeard ?? []).includes(talkId)
    const result = chooseTalkOption(current(), talkId, optionId)
    lastResponse.value = result.response
    commit(result.run)
    if (!heard && (result.run.talksHeard ?? []).includes(talkId))
      useQuestStore().record(QUEST_GAME, 'talk-heard')
    absorbAllegiances()
    award(codexAchievements(known, codex.value))
    return result.next
  }

  /** Answers the audience; returns the beat it moves on to, if it goes on. */
  function answer(audienceId: string, optionId: string): string | undefined {
    const known = codex.value
    const settled = current().audiencesHeard.includes(audienceId)
    const result = chooseAudienceOption(current(), audienceId, optionId)
    lastResponse.value = result.response
    commit(result.run)
    if (!settled && result.run.audiencesHeard.includes(audienceId))
      useQuestStore().record(QUEST_GAME, 'petition-settled')
    absorbAllegiances()
    award(codexAchievements(known, codex.value))
    return result.next
  }

  function answerChanceEvent(eventId: string, choiceId: string): string {
    const outcome = chooseChanceEvent(current(), eventId, choiceId)
    commit(outcome.run)
    return outcome.response
  }

  function challengeReport(briefingId: string): string {
    const outcome = challengeRumour(current(), briefingId)
    commit(outcome.run)
    return outcome.response
  }

  function preview(questId: string, party: string[], hourglass = false) {
    return previewQuest(
      current(),
      questId,
      party,
      codex.value.revealed,
      hourglass,
    )
  }

  function assign(questId: string, party: string[], hourglass = false) {
    commit(assignQuest(current(), questId, party, hourglass))
    useQuestStore().record(QUEST_GAME, 'party-sent')
  }

  function withdraw(questId: string) {
    commit(withdrawQuest(current(), questId))
  }

  function finish() {
    const dusk = current()
    const known = codex.value
    const result = finishDay(dusk, codex.value.revealed)
    remember(result.report.quests.flatMap((quest) => quest.revealedTraits))
    lastLearned.value = []
    book.value = recordDawn(book.value!, result.run)
    lastReport.value = result.report
    persist()
    recordDawnQuests(dusk, result.run, result.report)
    if (result.run.day > 50 && !legacyHeld) {
      const nextLegacy = earnLegacy(legacy.value, result.run)
      if (write(LEGACY_KEY, encodeLegacy(nextLegacy))) legacy.value = nextLegacy
    }
    if (result.run.day > 50 && !scrapbookHeld) {
      const nextScrapbook = rememberReign(
        scrapbook.value,
        result.run,
        new Date().toISOString(),
      )
      if (write(SCRAPBOOK_KEY, JSON.stringify(nextScrapbook)))
        scrapbook.value = nextScrapbook
    }
    awardAchievements(result.run)
    absorbAllegiances()
    award([
      ...dawnAchievements(dusk, result.run),
      ...codexAchievements(known, codex.value),
    ])
  }

  /** A closed day, the fortress quests it brought home and a reign's end. */
  function recordDawnQuests(
    dusk: FortressRun,
    dawn: FortressRun,
    report: DawnReport,
  ) {
    const quests = useQuestStore()
    quests.record(QUEST_GAME, 'day-closed')
    const won = report.quests.filter(
      (quest) => quest.tier === 'success' || quest.tier === 'triumph',
    ).length
    if (won) quests.record(QUEST_GAME, 'fortress-quest-won', won)
    // One reign is one ending, however often its last day is rewound.
    if (!isOver(dusk) && isOver(dawn))
      quests.recordReceipt(
        QUEST_GAME,
        `reign:${dawn.seed}`,
        ['reign-ended'],
        true,
      )
  }

  function rewind(toDay: number) {
    if (!book.value) throw new Error('Load the fortress first')
    book.value = rewindTo(book.value, toDay)
    lastReport.value = null
    persist()
  }

  /**
   * Allegiances revealed by a story flag join the persistent Codex. The ids
   * newly learned become the reveal moment the room shows next.
   */
  function absorbAllegiances() {
    const added = remember(allegiancesKnown(current()))
    if (added.length) lastLearned.value = [...lastLearned.value, ...added]
  }

  function dismissLearned() {
    lastLearned.value = []
  }

  function learn(flag: string) {
    const known = codex.value
    commit(earnFlag(current(), flag))
    absorbAllegiances()
    award(codexAchievements(known, codex.value))
  }

  function hire(followerId: string) {
    commit(recruit(current(), followerId))
    useQuestStore().record(QUEST_GAME, 'follower-hired')
  }

  function buy(itemId: string) {
    commit(buyItem(current(), itemId))
    useQuestStore().record(QUEST_GAME, 'market-bargain')
  }

  function sell(itemId: string) {
    commit(sellItem(current(), itemId))
    useQuestStore().record(QUEST_GAME, 'market-bargain')
  }

  /** Treats a wounded follower; returns what happened, for the market to show. */
  function treat(followerId: string, kind: TreatmentKind): string {
    const result = treatFollower(current(), followerId, kind)
    commit(result.run)
    useQuestStore().record(QUEST_GAME, 'wound-treated')
    return result.text
  }

  function equip(
    followerId: string,
    slot: 'tool' | 'charm',
    itemId: string | null,
  ) {
    commit(equipItem(current(), followerId, slot, itemId))
  }

  function expandBarracks() {
    commit(upgradeBeds(current()))
  }

  function saveToSlot(slot: number, label: string) {
    if (!book.value || slot < 0 || slot >= SLOT_COUNT)
      throw new Error('No such slot')
    if (slotUnreadable.value[slot])
      throw new Error(
        'That slot could not be read, so it was not overwritten. Clear it first.',
      )
    const raw = encodeSlot(label, book.value, new Date())
    if (!write(slotKey(slot), raw))
      throw new Error('The save could not be written')
    slots.value[slot] = decodeSlot(raw)
  }

  function loadFromSlot(slot: number) {
    const record = decodeSlot(read(slotKey(slot)) ?? null)
    if (!record) throw new Error('That slot is empty or unreadable')
    book.value = record.book
    lastReport.value = null
    releaseAutosave()
    persist()
    absorbAllegiances()
    lastLearned.value = []
  }

  function clearSlot(slot: number) {
    try {
      storage()?.removeItem(slotKey(slot))
    } catch {
      writeWarning.value = 'That slot could not be cleared.'
      return
    }
    slots.value[slot] = null
    slotUnreadable.value[slot] = false
  }

  return {
    book,
    codex,
    lastLearned,
    dismissLearned,
    slots,
    slotUnreadable,
    loaded,
    introOpen,
    storageWarning,
    lastResponse,
    lastReport,
    relicVault,
    legacy,
    scrapbook,
    setLegacyWrit,
    setLegacyFavor,
    claimable,
    textSpeed,
    preferences,
    setPreference,
    resetPreferences,
    resetProgress,
    run,
    day,
    ruler,
    canChooseRuler,
    crownRuler,
    rewindableDays,
    load,
    newRun,
    answer,
    talk,
    answerChanceEvent,
    challengeReport,
    preview,
    assign,
    withdraw,
    finish,
    rewind,
    learn,
    hire,
    buy,
    sell,
    treat,
    equip,
    expandBarracks,
    saveToSlot,
    loadFromSlot,
    clearSlot,
    claimRelic,
    setNextRelics,
    setTextSpeed,
    openIntro,
    closeIntro,
  }
})
