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
  COMPETITIVE_CURRENT_CONTENT,
  competitiveRulesFor,
  deckRenown,
  type DelveCommand,
  type DelveState,
} from './deckbuilding/competitiveDelve'
import { CREW_DELVERS } from './deckbuilding/delveCatalog'
import { SUPPORTS } from './roster'
import type { MatchRecord } from '../multiplayer/match'
import {
  DH_ACHIEVEMENT_CODES as C,
  type DhAchievementCode,
} from './achievements'

type LocalMatch = MatchRecord<DelveState, DelveCommand>
const HUMAN = 'human'
export const VERSUS_BOSSES = ['warden', 'brine', 'king'] as const
/** Heavy Pockets: gold held at once (about the best fifth of CPU turns). */
export const HOARD_GOLD = 20
/** Dawn in the Deep: final renown (about the best tenth of winners). */
export const DAWN_RENOWN = 18
/** Kindred: distinct crews of two drafted across matches. */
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
  /** Set once, when the human's second crew pick completes the crew. */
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
  const trophies = next.config.contentVersion === COMPETITIVE_CURRENT_CONTENT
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
  if ((was.crew?.length ?? 0) < 2 && (now.crew?.length ?? 0) === 2)
    delta.crew = [...now.crew!]
  if (trophies) {
    delta.renown = Math.max(0, deckRenown(now.deck) - deckRenown(was.deck))
    delta.gold = now.deck?.gold ?? 0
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

const bonded = (crew: readonly string[]) =>
  SUPPORTS.some(
    (support) =>
      crew.includes(support.a) && crew.includes(support.b) && crew.length === 2,
  )
const roleOf = (id: string) =>
  CREW_DELVERS.find((delver) => delver.id === id)?.role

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
  if (delta.crew) {
    const key = crewKey(delta.crew)
    if (key === crewKey(['brannoc', 'thessaly'])) codes.add(C.hearth)
    if (key === crewKey(['grell', 'pip'])) codes.add(C.sworn)
  }
  if (ledger.crews.length >= KINDRED_CREWS) codes.add(C.kindred)
  if (CREW_DELVERS.every((delver) => ledger.delvers.includes(delver.id)))
    codes.add(C.metAll)
  if (ledger.rooms >= RIDDLER_ROOMS) codes.add(C.riddler)
  if (delta.rooms.includes('goblin-snare')) codes.add(C.mimic)
  if (delta.gold >= HOARD_GOLD) codes.add(C.hoard)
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
    if (crew && crew.length === 2) {
      if (bonded(crew)) codes.add(C.heartfelt)
      if (roleOf(crew[0]!) !== roleOf(crew[1]!)) codes.add(C.perfectParty)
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
const CREW_MOMENTS: Record<string, string> = {
  [crewKey(['brannoc', 'thessaly'])]: 'support-brannoc-thessaly',
  [crewKey(['grell', 'pip'])]: 'sworn-kin',
  [crewKey(['jory', 'pip'])]: 'support-jory-pip',
}

/** Scrapbook moments a Versus transition reveals (unlocks are idempotent). */
export function versusMoments(delta: VersusDelta): string[] {
  const moments: string[] = []
  if (delta.depth >= 1) moments.push('ossuary-gate')
  if (delta.depth >= 2) moments.push('drowned-halls')
  if (delta.depth >= 3) moments.push('ember-deep')
  if (delta.monsters) moments.push('first-fight')
  if (delta.bosses.includes('warden')) moments.push('warden-falls')
  if (delta.bosses.includes('brine')) moments.push('brine-falls')
  if (delta.bosses.includes('king')) moments.push('empty-throne')
  for (const id of delta.rooms) if (ROOM_MOMENTS.includes(id)) moments.push(id)
  if (delta.gold >= HOARD_GOLD) moments.push('treasure-hoard')
  if (delta.victories && delta.seats === 2) moments.push('duo')
  const pair = delta.crew ? CREW_MOMENTS[crewKey(delta.crew)] : undefined
  if (pair) moments.push(pair)
  return [...new Set(moments)]
}
