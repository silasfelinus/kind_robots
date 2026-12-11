/**
 * Versus quest and achievement progress (deepheart/t-032, Silas 2026-12-07 PT:
 * "There are still references to classic solo in quests, et al").
 *
 * Classic Solo and Solo Delve are retired, so every Deepheart quest and
 * achievement is earned in Versus. A local CPU match is saved after every
 * single command, so each save appends the next events: this reads only the
 * new events played by the human seat, plus the board they produced. Replayed
 * or identical saves append nothing and earn nothing. Online matches credit
 * only a finished, authenticated result (see onlineQuestOutcome.ts).
 */
import {
  competitiveRulesFor,
  deckRenown,
  type DelveCommand,
  type DelveState,
} from './deckbuilding/competitiveDelve'
import { CREW_DELVERS } from './deckbuilding/delveCatalog'
import { V6_CLASSES } from './deckbuilding/v6Crew'
import { CHARACTERS, SUPPORTS } from './roster'
import type { MatchRecord } from '../multiplayer/match'
import {
  DH_ACHIEVEMENT_CODES as C,
  type DhAchievementCode,
} from './achievements'

type LocalMatch = MatchRecord<DelveState, DelveCommand>
const HUMAN = 'human'
export const VERSUS_BOSSES = ['warden', 'brine', 'king'] as const
/** Heavy Pockets: gold held at once in v5 (about the best 3% of CPU turns). */
export const HOARD_GOLD = 20
/**
 * The v6 economy is leaner: 120 seeded CPU matches peaked at 17 gold and
 * 11 or more in about 4% of turns, so v6 keeps the same rarity at 11.
 */
export const HOARD_GOLD_V6 = 11
/** Dawn in the Deep: final renown (about the best tenth of winners). */
export const DAWN_RENOWN = 18
/** Kindred: distinct crews drafted across matches. */
export const KINDRED_CREWS = 10
/** Riddler of the Deep: rooms explored across matches. */
export const RIDDLER_ROOMS = 10

export interface VersusDelta {
  started: number
  finished: number
  victories: number
  monsters: number
  bosses: string[]
  renown: number
  rooms: string[]
  upgrades: number
  /** Monsters the human has defeated so far in the current turn. */
  turnFights: number
  gold: number
  /** The gold held reached Heavy Pockets for this match's catalog. */
  hoard: boolean
  /** Set once, when the human's last crew pick completes the crew. */
  crew: string[] | null
  seats: number
  finalRenown: number | null
  kingThisMatch: boolean
  /** Layer the board reached after this transition (0 before play). */
  depth: number
}

export const emptyVersusDelta = (): VersusDelta => ({
  started: 0,
  finished: 0,
  victories: 0,
  monsters: 0,
  bosses: [],
  renown: 0,
  rooms: [],
  upgrades: 0,
  turnFights: 0,
  gold: 0,
  hoard: false,
  crew: null,
  seats: 0,
  finalRenown: null,
  kingThisMatch: false,
  depth: 0,
})

const isMatch = (value: unknown): value is LocalMatch =>
  !!value &&
  typeof value === 'object' &&
  'config' in value &&
  'state' in value &&
  'events' in value &&
  Array.isArray((value as LocalMatch).events)

export function versusProgress(previous: unknown, next: unknown): VersusDelta {
  const delta = emptyVersusDelta()
  if (!isMatch(next)) return delta
  let rules
  try {
    rules = competitiveRulesFor(next.config)
  } catch {
    return delta
  }
  const human = next.config.seats?.find(
    (seat) => seat.id === HUMAN && seat.kind === 'human',
  )
  if (!human) return delta
  const same =
    isMatch(previous) &&
    previous.config.id === next.config.id &&
    previous.config.contentVersion === next.config.contentVersion
  if (!same) {
    // A new match starts its count from nothing; a restored match does not.
    if (next.revision === 0 && next.events.length === 0) delta.started = 1
    return delta
  }
  const before = previous as LocalMatch
  if (
    !Number.isSafeInteger(before.revision) ||
    !Number.isSafeInteger(next.revision) ||
    next.revision <= before.revision ||
    before.state.finished ||
    next.events.length !== next.revision ||
    before.events.length !== before.revision
  )
    return delta
  delta.seats = next.config.seats.length
  if (!next.state.draft) delta.depth = next.state.depth
  const fresh = next.events.slice(before.revision)
  // Trophy content (v5 and the v6 four-class crew) scores renown; earlier
  // catalogs only count starts and finishes.
  const trophies = !!next.state.trophies
  const crewSize = next.state.classOffers ? V6_CLASSES.length : 2
  const mine = (state: DelveState) =>
    state.players.find((player) => player.id === HUMAN)
  const was = mine(before.state)
  const now = mine(next.state)
  if (!was || !now) return delta
  for (const event of fresh) {
    if (event.seatId !== HUMAN || !trophies) continue
    const command = event.command
    if (command.type === 'fight') {
      delta.monsters++
      if ((VERSUS_BOSSES as readonly string[]).includes(command.id))
        delta.bosses.push(command.id)
    }
    if (command.type === 'room') delta.rooms.push(command.id)
    if (command.type === 'evolve') delta.upgrades++
  }
  if (
    (was.crew?.length ?? 0) < crewSize &&
    (now.crew?.length ?? 0) === crewSize
  )
    delta.crew = [...now.crew!]
  if (trophies) {
    delta.renown = Math.max(0, deckRenown(now.deck) - deckRenown(was.deck))
    delta.gold = now.deck?.gold ?? 0
    delta.hoard =
      delta.gold >= (next.state.classOffers ? HOARD_GOLD_V6 : HOARD_GOLD)
    // Fights by the human since their last end of turn.
    for (let i = next.events.length - 1; i >= 0; i--) {
      const event = next.events[i]!
      if (event.seatId !== HUMAN) continue
      if (event.command.type === 'end' || event.command.type === 'hero') break
      if (event.command.type === 'fight') delta.turnFights++
    }
    delta.kingThisMatch = next.events.some(
      (event) =>
        event.seatId === HUMAN &&
        event.command.type === 'fight' &&
        event.command.id === 'king',
    )
  }
  const result = rules.terminalResult(next.state)
  if (result) {
    delta.finished = 1
    delta.victories = result.winners.includes(HUMAN) ? 1 : 0
    delta.finalRenown = trophies
      ? (result.scores.find((score) => score.id === HUMAN)?.score ?? 0)
      : null
  }
  return delta
}

/** What Versus has proven across matches on this device. */
export interface VersusLedger {
  delvers: string[]
  crews: string[]
  bosses: string[]
  rooms: number
}
export const emptyVersusLedger = (): VersusLedger => ({
  delvers: [],
  crews: [],
  bosses: [],
  rooms: 0,
})
export const crewKey = (crew: readonly string[]) => [...crew].sort().join('+')

export function readVersusLedger(raw: unknown): VersusLedger {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Record<
    string,
    unknown
  >
  const strings = (list: unknown) =>
    Array.isArray(list)
      ? [...new Set(list.filter((x): x is string => typeof x === 'string'))]
      : []
  return {
    delvers: strings(value.delvers),
    crews: strings(value.crews),
    bosses: strings(value.bosses),
    rooms:
      Number.isSafeInteger(value.rooms) && (value.rooms as number) > 0
        ? (value.rooms as number)
        : 0,
  }
}

export function recordVersusLedger(
  ledger: VersusLedger,
  delta: VersusDelta,
): VersusLedger {
  return {
    delvers: [...new Set([...ledger.delvers, ...(delta.crew ?? [])])],
    crews: delta.crew
      ? [...new Set([...ledger.crews, crewKey(delta.crew)])]
      : ledger.crews,
    bosses: [...new Set([...ledger.bosses, ...delta.bosses])],
    rooms: ledger.rooms + delta.rooms.length,
  }
}

/** Two delvers who share a support bond sit in the same crew. */
const bonded = (crew: readonly string[]) =>
  SUPPORTS.some(
    (support) => crew.includes(support.a) && crew.includes(support.b),
  )
const roleOf = (id: string) =>
  CHARACTERS.find((delver) => delver.id === id)?.role
const together = (crew: readonly string[], pair: readonly string[]) =>
  pair.every((id) => crew.includes(id))
/**
 * Brannoc and Thessaly are both Muscle, so a v6 crew (one delver per class)
 * cannot hold both: drafting each of them, in any matches, keeps the house.
 */
const HEARTH = ['brannoc', 'thessaly'] as const
const SWORN = ['grell', 'pip'] as const
/** Rooms that prove It Had Teeth: the v5 Goblin Snare, the v6 Sealed Chest. */
const MIMIC_ROOMS = ['goblin-snare', 'encounter:chest']

/**
 * Every Deepheart achievement, re-homed from Classic Solo to Versus with its
 * original code, so achievements already earned stay earned.
 */
export function versusAchievements(
  delta: VersusDelta,
  ledger: VersusLedger,
  crew: readonly string[] | null,
): DhAchievementCode[] {
  const codes = new Set<DhAchievementCode>()
  if (delta.started) codes.add(C.firstDelve)
  if (delta.bosses.includes('warden')) codes.add(C.warden)
  if (delta.bosses.includes('brine')) codes.add(C.brine)
  if (delta.bosses.includes('king')) codes.add(C.hollowKing)
  if (VERSUS_BOSSES.every((boss) => ledger.bosses.includes(boss)))
    codes.add(C.everyEnding)
  if (delta.crew && together(delta.crew, SWORN)) codes.add(C.sworn)
  if (
    (delta.crew && together(delta.crew, HEARTH)) ||
    together(ledger.delvers, HEARTH)
  )
    codes.add(C.hearth)
  if (ledger.crews.length >= KINDRED_CREWS) codes.add(C.kindred)
  if (CREW_DELVERS.every((delver) => ledger.delvers.includes(delver.id)))
    codes.add(C.metAll)
  if (ledger.rooms >= RIDDLER_ROOMS) codes.add(C.riddler)
  if (delta.rooms.some((id) => MIMIC_ROOMS.includes(id))) codes.add(C.mimic)
  if (delta.hoard) codes.add(C.hoard)
  if (delta.turnFights >= 2) codes.add(C.untouched)
  if (delta.finished) {
    codes.add(C.firstEnding)
    if (!delta.victories) codes.add(C.lanternsOut)
  }
  if (delta.victories) {
    codes.add(C.cpuVictory)
    if (delta.seats === 2) codes.add(C.duo)
    if (delta.seats === 4) codes.add(C.soloVictory)
    if (delta.kingThisMatch) codes.add(C.redeemer)
    if ((delta.finalRenown ?? 0) >= DAWN_RENOWN) codes.add(C.dawn)
    if (crew && crew.length >= 2) {
      if (bonded(crew)) codes.add(C.heartfelt)
      if (new Set(crew.map(roleOf)).size === crew.length)
        codes.add(C.perfectParty)
    }
  }
  return Object.values(C).filter((code) => codes.has(code))
}

/** Quest metrics a local Versus transition earns (online credits its own). */
export function versusQuestMetrics(
  delta: VersusDelta,
): [metric: string, amount: number][] {
  return (
    [
      ['versus-started', delta.started],
      ['versus-finished', delta.finished],
      ['versus-victory', delta.victories],
      ['versus-monster', delta.monsters],
      ['versus-boss', delta.bosses.length],
      ['versus-king', delta.bosses.filter((boss) => boss === 'king').length],
      ['versus-renown', delta.renown],
      ['versus-room', delta.rooms.length],
      ['versus-upgrade', delta.upgrades],
      ['cpu-delve-finished', delta.finished],
      ['cpu-delve-victory', delta.victories],
    ] as [string, number][]
  ).filter(([, amount]) => amount > 0)
}

const ROOM_MOMENTS = [
  'weeping-door',
  'goblin-snare',
  'drowned-crown',
  'lantern-seed',
  'lich-offer',
  'keystone',
]
/** v6 encounter rooms that show an existing scrapbook moment. */
const ENCOUNTER_MOMENTS: Record<string, string> = {
  'encounter:door': 'weeping-door',
  'encounter:gamble': 'lich-offer',
  'encounter:gate': 'keystone',
}
const CREW_MOMENTS: [pair: readonly string[], moment: string][] = [
  [SWORN, 'sworn-kin'],
  [['jory', 'pip'], 'support-jory-pip'],
]

/** Scrapbook moments a Versus transition reveals (unlocks are idempotent). */
export function versusMoments(
  delta: VersusDelta,
  ledger: VersusLedger = emptyVersusLedger(),
): string[] {
  const moments: string[] = []
  if (delta.depth >= 1) moments.push('ossuary-gate')
  if (delta.depth >= 2) moments.push('drowned-halls')
  if (delta.depth >= 3) moments.push('ember-deep')
  if (delta.monsters) moments.push('first-fight')
  if (delta.bosses.includes('warden')) moments.push('warden-falls')
  if (delta.bosses.includes('brine')) moments.push('brine-falls')
  if (delta.bosses.includes('king')) moments.push('empty-throne')
  for (const id of delta.rooms) {
    if (ROOM_MOMENTS.includes(id)) moments.push(id)
    if (ENCOUNTER_MOMENTS[id]) moments.push(ENCOUNTER_MOMENTS[id]!)
  }
  if (delta.hoard) moments.push('treasure-hoard')
  if (delta.victories && delta.seats === 2) moments.push('duo')
  for (const [pair, moment] of CREW_MOMENTS)
    if (delta.crew && together(delta.crew, pair)) moments.push(moment)
  if (
    (delta.crew && together(delta.crew, HEARTH)) ||
    (delta.crew?.some((id) => (HEARTH as readonly string[]).includes(id)) &&
      together(ledger.delvers, HEARTH))
  )
    moments.push('support-brannoc-thessaly')
  return [...new Set(moments)]
}
