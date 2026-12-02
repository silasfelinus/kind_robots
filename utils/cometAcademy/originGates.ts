/**
 * Starter roster and origin unlock gates, shared by Prom of Doom and Every
 * Villain Tactics (Silas, 2026-12-01 PT: "I'm ok if [the games] separate out
 * their starter players. these kind of gates can be fun. build them in.").
 *
 * A new player can play the eight Freak Accident identities. Each of the other
 * five origins opens through one deed in either game, and an origin opened in
 * one game is open in the other: both read and write the same small ledger.
 * Gates decide who the player may START as. They never hide opponents, never
 * block a save that already exists and never remove an identity a player has
 * already played.
 *
 * This file is pure: callers pass in the storage they use.
 */
import {
  POWER_ORIGINS,
  signatureById,
  type PowerOriginId,
} from './specialPowers'

export const ORIGIN_GATES_KEY = 'kr-capes-origin-gates-v1'
export const STARTER_ORIGIN: PowerOriginId = 'accident'
export type GatedOriginId = Exclude<PowerOriginId, 'accident'>

/** Why an origin opened: a deed id, or 'veteran' for play that predates the gate. */
export type OriginUnlock = { at: number; by: string; seen: boolean }

/** What a Prom of Doom Yearbook proves. All four survive across terms. */
export type PromGateFacts = {
  mantles: number
  graduations: number
  endings: number
  dossiers: number
}

/**
 * Permanent Tactics tallies. Each is a set, so replaying the same save or
 * reading it again at load never counts twice; the scrapbook's own battle
 * history keeps only its latest results and cannot carry an unlock.
 */
export type TacticsGateFacts = {
  /** Leads that have won any battle. */
  winners: string[]
  /** Origin-battle stage ids won by their owner. */
  originBattles: string[]
  /** Leads that cleared the First Bell story. */
  storyLeads: string[]
  /** Leads that finished all six Crossfire chapters. */
  crossfireLeads: string[]
}

export type OriginGateLedger = {
  version: 1
  unlocked: Partial<Record<GatedOriginId, OriginUnlock>>
  tactics: TacticsGateFacts
  /** Playtest override. Only honoured for admins; see `originOpen`. */
  fullRoster: boolean
}

export type OriginDeed<Facts> = {
  id: string
  /** Imperative, shown on the locked card. */
  label: string
  met: (facts: Facts) => boolean
}
export type OriginGate = {
  origin: GatedOriginId
  prom: OriginDeed<PromGateFacts>
  tactics: OriginDeed<TacticsGateFacts>
}

/**
 * One deed per game for each locked origin, easiest first. A first Prom term
 * usually opens the first three; the last two ask for a second and third run.
 */
export const ORIGIN_GATES: readonly OriginGate[] = [
  {
    origin: 'mutant',
    prom: {
      id: 'prom-mantle',
      label: 'earn the Hero or Villain mantle in a Prom of Doom term',
      met: (facts) => facts.mantles >= 1,
    },
    tactics: {
      id: 'tactics-first-win',
      label: 'win any battle in Tactics',
      met: (facts) => facts.winners.length >= 1,
    },
  },
  {
    origin: 'tech',
    prom: {
      id: 'prom-graduate',
      label: 'finish a Prom of Doom term',
      met: (facts) => facts.graduations >= 1,
    },
    tactics: {
      id: 'tactics-origin-battle',
      label: 'win an origin battle in Tactics',
      met: (facts) => facts.originBattles.length >= 1,
    },
  },
  {
    origin: 'magic',
    prom: {
      id: 'prom-dossier',
      label: 'unmask a mastermind in Prom of Doom',
      met: (facts) => facts.dossiers >= 1,
    },
    tactics: {
      id: 'tactics-first-bell',
      label: 'clear the First Bell story in Tactics',
      met: (facts) => facts.storyLeads.length >= 1,
    },
  },
  {
    origin: 'alien',
    prom: {
      id: 'prom-two-endings',
      label: 'reach two different Prom of Doom endings',
      met: (facts) => facts.endings >= 2,
    },
    tactics: {
      id: 'tactics-crossfire',
      label: 'finish a Crossfire campaign in Tactics',
      met: (facts) => facts.crossfireLeads.length >= 1,
    },
  },
  {
    origin: 'psychic',
    prom: {
      id: 'prom-three-graduates',
      label: 'graduate as three different people in Prom of Doom',
      met: (facts) => facts.graduations >= 3,
    },
    tactics: {
      id: 'tactics-three-leads',
      label: 'win with three different leads in Tactics',
      met: (facts) => facts.winners.length >= 3,
    },
  },
]

const GATED = new Set<string>(ORIGIN_GATES.map((gate) => gate.origin))
const isGated = (origin: string): origin is GatedOriginId => GATED.has(origin)
const gateFor = (origin: GatedOriginId) =>
  ORIGIN_GATES.find((gate) => gate.origin === origin)!

export function emptyTacticsGateFacts(): TacticsGateFacts {
  return { winners: [], originBattles: [], storyLeads: [], crossfireLeads: [] }
}
export function emptyOriginGates(): OriginGateLedger {
  return {
    version: 1,
    unlocked: {},
    tactics: emptyTacticsGateFacts(),
    fullRoster: false,
  }
}

const strings = (value: unknown, limit: number): string[] =>
  Array.isArray(value)
    ? [
        ...new Set(
          value.filter(
            (entry): entry is string =>
              typeof entry === 'string' &&
              entry.length > 0 &&
              entry.length < 80,
          ),
        ),
      ].slice(0, limit)
    : []

/** Accepts a parsed value or the raw stored string; anything else is empty. */
export function readOriginGates(value: unknown): OriginGateLedger {
  let parsed = value
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value)
    } catch {
      return emptyOriginGates()
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    return emptyOriginGates()
  const raw = parsed as Record<string, unknown>
  const ledger = emptyOriginGates()
  const unlocked = raw.unlocked
  if (unlocked && typeof unlocked === 'object' && !Array.isArray(unlocked)) {
    for (const [origin, entry] of Object.entries(unlocked)) {
      if (!isGated(origin) || !entry || typeof entry !== 'object') continue
      const unlock = entry as Partial<OriginUnlock>
      ledger.unlocked[origin] = {
        at:
          typeof unlock.at === 'number' && Number.isFinite(unlock.at)
            ? unlock.at
            : 0,
        by:
          typeof unlock.by === 'string' && unlock.by.length < 80
            ? unlock.by
            : 'veteran',
        seen: unlock.seen === true,
      }
    }
  }
  const tactics = raw.tactics
  if (tactics && typeof tactics === 'object' && !Array.isArray(tactics)) {
    const facts = tactics as Record<string, unknown>
    ledger.tactics = {
      winners: strings(facts.winners, 64),
      originBattles: strings(facts.originBattles, 64),
      storyLeads: strings(facts.storyLeads, 64),
      crossfireLeads: strings(facts.crossfireLeads, 64),
    }
  }
  ledger.fullRoster = raw.fullRoster === true
  return ledger
}

const union = (a: readonly string[], b: readonly string[]) => [
  ...new Set([...a, ...b]),
]

/**
 * Two tabs, or the two games, may each hold a copy. Nothing earned is ever
 * lost: unlocks and tallies are unioned, and the earlier unlock time wins.
 * The override follows `mine`, the copy being written.
 */
export function mergeOriginGates(
  stored: OriginGateLedger,
  mine: OriginGateLedger,
): OriginGateLedger {
  const unlocked: OriginGateLedger['unlocked'] = { ...stored.unlocked }
  for (const [origin, unlock] of Object.entries(mine.unlocked)) {
    if (!isGated(origin) || !unlock) continue
    const other = unlocked[origin]
    unlocked[origin] = other
      ? {
          at: Math.min(other.at, unlock.at),
          by: other.at <= unlock.at ? other.by : unlock.by,
          seen: other.seen || unlock.seen,
        }
      : unlock
  }
  return {
    version: 1,
    unlocked,
    tactics: {
      winners: union(stored.tactics.winners, mine.tactics.winners),
      originBattles: union(
        stored.tactics.originBattles,
        mine.tactics.originBattles,
      ),
      storyLeads: union(stored.tactics.storyLeads, mine.tactics.storyLeads),
      crossfireLeads: union(
        stored.tactics.crossfireLeads,
        mine.tactics.crossfireLeads,
      ),
    },
    fullRoster: mine.fullRoster,
  }
}

type ReadStorage = { getItem(key: string): string | null }
type WriteStorage = ReadStorage & { setItem(key: string, value: string): void }

export function loadOriginGates(storage: ReadStorage | null): OriginGateLedger {
  try {
    return readOriginGates(storage?.getItem(ORIGIN_GATES_KEY) ?? null)
  } catch {
    return emptyOriginGates()
  }
}
/** Re-reads before writing so one game never overwrites the other's unlock. */
export function saveOriginGates(
  storage: WriteStorage | null,
  ledger: OriginGateLedger,
): OriginGateLedger {
  const merged = mergeOriginGates(loadOriginGates(storage), ledger)
  try {
    storage?.setItem(ORIGIN_GATES_KEY, JSON.stringify(merged))
  } catch {
    // A blocked store keeps this visit's unlocks in memory.
  }
  return merged
}

export type GateViewer = { admin?: boolean }

export function originOpen(
  ledger: OriginGateLedger,
  origin: string,
  viewer: GateViewer = {},
): boolean {
  if (!isGated(origin)) return true
  if (viewer.admin && ledger.fullRoster) return true
  return !!ledger.unlocked[origin]
}
/** Guests and anything outside the 48 are not gated. */
export function signatureOpen(
  ledger: OriginGateLedger,
  signature: string,
  viewer: GateViewer = {},
): boolean {
  const origin = signatureById(signature)?.origin
  return !origin || originOpen(ledger, origin, viewer)
}
export function openOrigins(
  ledger: OriginGateLedger,
  viewer: GateViewer = {},
): PowerOriginId[] {
  return POWER_ORIGINS.map((origin) => origin.id).filter((origin) =>
    originOpen(ledger, origin, viewer),
  )
}
/** Earned and not yet looked at: the picker marks these NEW. */
export function newOrigins(ledger: OriginGateLedger): GatedOriginId[] {
  return ORIGIN_GATES.map((gate) => gate.origin).filter(
    (origin) => ledger.unlocked[origin] && !ledger.unlocked[origin]!.seen,
  )
}

export type GateResult = { ledger: OriginGateLedger; granted: GatedOriginId[] }

function grant(
  ledger: OriginGateLedger,
  origins: readonly string[],
  by: string,
  now: number,
  seen: boolean,
): GateResult {
  const granted = [...new Set(origins)].filter(
    (origin): origin is GatedOriginId =>
      isGated(origin) && !ledger.unlocked[origin],
  )
  if (!granted.length) return { ledger, granted }
  const unlocked = { ...ledger.unlocked }
  for (const origin of granted) unlocked[origin] = { at: now, by, seen }
  return { ledger: { ...ledger, unlocked }, granted }
}

/**
 * Anyone who already played an identity keeps its whole origin. Old saves,
 * Yearbook pages and save codes stay playable, and the picker does not
 * announce these as new.
 */
export function grantVeteranOrigins(
  ledger: OriginGateLedger,
  signatures: readonly string[],
  now: number,
): GateResult {
  const origins = signatures
    .map((signature) => signatureById(signature)?.origin)
    .filter((origin): origin is PowerOriginId => !!origin)
  return grant(ledger, origins, 'veteran', now, true)
}

export function applyPromFacts(
  ledger: OriginGateLedger,
  facts: PromGateFacts,
  now: number,
): GateResult {
  let result: GateResult = { ledger, granted: [] }
  for (const gate of ORIGIN_GATES) {
    if (result.ledger.unlocked[gate.origin] || !gate.prom.met(facts)) continue
    const next = grant(result.ledger, [gate.origin], gate.prom.id, now, false)
    result = {
      ledger: next.ledger,
      granted: [...result.granted, ...next.granted],
    }
  }
  return result
}

/** Adds to the permanent tallies, then opens whatever they now prove. */
export function applyTacticsFacts(
  ledger: OriginGateLedger,
  earned: Partial<TacticsGateFacts>,
  now: number,
): GateResult {
  const tactics: TacticsGateFacts = {
    winners: union(ledger.tactics.winners, earned.winners ?? []),
    originBattles: union(
      ledger.tactics.originBattles,
      earned.originBattles ?? [],
    ),
    storyLeads: union(ledger.tactics.storyLeads, earned.storyLeads ?? []),
    crossfireLeads: union(
      ledger.tactics.crossfireLeads,
      earned.crossfireLeads ?? [],
    ),
  }
  const changed = (Object.keys(tactics) as (keyof TacticsGateFacts)[]).some(
    (key) => tactics[key].length !== ledger.tactics[key].length,
  )
  let result: GateResult = {
    ledger: changed ? { ...ledger, tactics } : ledger,
    granted: [],
  }
  for (const gate of ORIGIN_GATES) {
    if (result.ledger.unlocked[gate.origin] || !gate.tactics.met(tactics))
      continue
    const next = grant(
      result.ledger,
      [gate.origin],
      gate.tactics.id,
      now,
      false,
    )
    result = {
      ledger: next.ledger,
      granted: [...result.granted, ...next.granted],
    }
  }
  return result
}

export function markOriginsSeen(
  ledger: OriginGateLedger,
  origins: readonly string[] = newOrigins(ledger),
): OriginGateLedger {
  const pending = origins.filter(
    (origin): origin is GatedOriginId =>
      isGated(origin) &&
      !!ledger.unlocked[origin] &&
      !ledger.unlocked[origin]!.seen,
  )
  if (!pending.length) return ledger
  const unlocked = { ...ledger.unlocked }
  for (const origin of pending)
    unlocked[origin] = { ...unlocked[origin]!, seen: true }
  return { ...ledger, unlocked }
}

export const originName = (origin: string) =>
  POWER_ORIGINS.find((entry) => entry.id === origin)?.name ?? origin

/** The locked card's line: both ways in, so either game can open it. */
export function originGateHint(origin: string): string {
  if (!isGated(origin)) return ''
  const gate = gateFor(origin)
  const sentence = `${gate.prom.label}, or ${gate.tactics.label}.`
  return 'To unlock: ' + sentence
}
/** The line shown when a deed opens an origin. */
export function originUnlockNotice(origins: readonly string[]): string {
  const names = origins.filter(isGated).map(originName)
  if (!names.length) return ''
  const list =
    names.length === 1
      ? names[0]
      : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]
  const count = names.length * 8
  return `Origin unlocked: ${list}. ${count} more identities are ready for your next start.`
}
/** The error both stores raise when a start is refused. */
export function lockedOriginMessage(signature: string): string {
  const origin = signatureById(signature)?.origin ?? ''
  return `${originName(origin)} is still locked. ${originGateHint(origin)}`
}
