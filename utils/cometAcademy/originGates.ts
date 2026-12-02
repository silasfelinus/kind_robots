/**
 * Starter roster, run unlocks and free play, shared by Prom of Doom and Every
 * Villain Tactics.
 *
 * Silas, 2026-12-01 PT: starter players are separated out, with gates built
 * in. "Each heroes unlocked able characters should be available for selection
 * so they can have the preset experience. That should be the default for.
 * First run. Once they do a run, they can unlock doing it with different
 * settings (with generic responses), and will unlock another set of hero's to
 * play with their presets".
 *
 * So: a new player has the eight Freak Accident heroes, each played as its
 * preset: the authored rival and partners, whatever origin they come from,
 * and the default settings. Finishing a run (a Prom of Doom term or a Tactics
 * Crossfire campaign) opens the next set of eight heroes, and the first
 * finished run also opens free play: the settings and matchups that answer
 * with generic responses. Both games read and write one ledger, so a run in
 * either counts in both.
 *
 * Gates decide who the player may START as and which settings they may start
 * with. They never block a save that already exists and never remove a hero
 * a player has already played.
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

/** The sets open in picker order, one for each finished run. */
export const UNLOCK_ORDER: readonly GatedOriginId[] = POWER_ORIGINS.map(
  (origin) => origin.id,
).filter((origin): origin is GatedOriginId => origin !== STARTER_ORIGIN)

/** Why a set opened: the run that earned it, or 'veteran' for earlier play. */
export type OriginUnlock = { at: number; by: string; seen: boolean }

export type OriginGateLedger = {
  version: 2
  unlocked: Partial<Record<GatedOriginId, OriginUnlock>>
  /** Finished preset runs, one key each, so the same run never counts twice. */
  runs: string[]
  /**
   * Free play. Null until this device has decided once, so play from before
   * the gate existed can keep it.
   */
  freePlay: boolean | null
  /** Playtest override. Only honoured for admins; see `originOpen`. */
  fullRoster: boolean
}

export const promRunKey = (seed: number) => 'prom:' + seed
export const tacticsRunKey = (lead: string) => 'tactics:' + lead

const GATED = new Set<string>(UNLOCK_ORDER)
const isGated = (origin: string): origin is GatedOriginId => GATED.has(origin)

export function emptyOriginGates(): OriginGateLedger {
  return {
    version: 2,
    unlocked: {},
    runs: [],
    freePlay: null,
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

/**
 * Accepts a parsed value or the raw stored string; anything else is empty.
 * A first-version ledger keeps the sets it opened, and its finished Crossfire
 * campaigns count as runs.
 */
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
  const legacy =
    raw.tactics &&
    typeof raw.tactics === 'object' &&
    !Array.isArray(raw.tactics)
      ? strings((raw.tactics as Record<string, unknown>).crossfireLeads, 64)
      : []
  ledger.runs = [
    ...new Set([...strings(raw.runs, 400), ...legacy.map(tacticsRunKey)]),
  ]
  ledger.freePlay = typeof raw.freePlay === 'boolean' ? raw.freePlay : null
  ledger.fullRoster = raw.fullRoster === true
  return ledger
}

/**
 * Two tabs, or the two games, may each hold a copy. Nothing earned is ever
 * lost: sets and runs are unioned, the earlier unlock time wins, and free
 * play stays open once either copy opened it. The override follows `mine`,
 * the copy being written.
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
    version: 2,
    unlocked,
    runs: [...new Set([...stored.runs, ...mine.runs])],
    freePlay:
      stored.freePlay === true || mine.freePlay === true
        ? true
        : (mine.freePlay ?? stored.freePlay),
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
  return UNLOCK_ORDER.filter(
    (origin) => ledger.unlocked[origin] && !ledger.unlocked[origin]!.seen,
  )
}
/** Settings and matchups outside a hero's preset, with generic responses. */
export function freePlayOpen(
  ledger: OriginGateLedger,
  viewer: GateViewer = {},
): boolean {
  return (viewer.admin && ledger.fullRoster) || ledger.freePlay === true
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
 * Anyone who already played a hero keeps its whole set. Old saves, Yearbook
 * pages and save codes stay playable, and the picker does not announce these
 * as new.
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

export type RunResult = GateResult & { freePlayOpened: boolean }

/**
 * Counts finished runs. Each run not seen before opens the next locked set,
 * in picker order, and any finished run opens free play.
 */
export function recordRuns(
  ledger: OriginGateLedger,
  keys: readonly string[],
  now: number,
): RunResult {
  const fresh = [...new Set(keys)].filter(
    (key) => key && !ledger.runs.includes(key),
  )
  const opensFreePlay =
    ledger.freePlay !== true && ledger.runs.length + fresh.length > 0
  if (!fresh.length && !opensFreePlay)
    return { ledger, granted: [], freePlayOpened: false }
  let next: OriginGateLedger = {
    ...ledger,
    runs: [...ledger.runs, ...fresh],
    freePlay: opensFreePlay ? true : ledger.freePlay,
  }
  const granted: GatedOriginId[] = []
  for (const key of fresh) {
    const origin = UNLOCK_ORDER.find((entry) => !next.unlocked[entry])
    if (!origin) break
    next = grant(next, [origin], key, now, false).ledger
    granted.push(origin)
  }
  return { ledger: next, granted, freePlayOpened: opensFreePlay }
}

/**
 * Decides free play once per device. `veteran` is true when this device shows
 * play from before the gate; after that, only a finished run opens it.
 */
export function settleFreePlay(
  ledger: OriginGateLedger,
  veteran: boolean,
): OriginGateLedger {
  if (ledger.freePlay !== null) return ledger
  return { ...ledger, freePlay: veteran || ledger.runs.length > 0 }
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

const RUN = 'a Prom of Doom term or a Tactics Crossfire campaign'

/** How many more finished runs until this set opens; zero when it is open. */
export function runsUntilOpen(
  ledger: OriginGateLedger,
  origin: string,
): number {
  if (!isGated(origin) || ledger.unlocked[origin]) return 0
  return (
    UNLOCK_ORDER.filter((entry) => !ledger.unlocked[entry]).indexOf(origin) + 1
  )
}
/** The locked card's line. */
export function originGateHint(
  ledger: OriginGateLedger,
  origin: string,
): string {
  const runs = runsUntilOpen(ledger, origin)
  if (!runs) return ''
  return runs === 1
    ? `To unlock: finish ${RUN} with any hero you have.`
    : `To unlock: finish ${runs} more runs. Each finished run opens the next set.`
}
export const FREE_PLAY_HINT = `Free play is locked. Finish ${RUN} as a preset hero to change the settings.`

/** The line shown when a finished run opens something. */
export function runUnlockNotice(result: {
  granted: readonly string[]
  freePlayOpened: boolean
}): string {
  const names = result.granted.filter(isGated).map(originName)
  const parts: string[] = []
  if (names.length) {
    const list =
      names.length === 1
        ? names[0]
        : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1]
    parts.push(
      `${list} unlocked: ${names.length * 8} more heroes, each with their own story.`,
    )
  }
  if (result.freePlayOpened)
    parts.push('Free play is open: you can now change the settings.')
  return parts.length ? 'Run complete. ' + parts.join(' ') : ''
}
/** The error both stores raise when a start is refused. */
export function lockedOriginMessage(
  ledger: OriginGateLedger,
  signature: string,
): string {
  const origin = signatureById(signature)?.origin ?? ''
  return `${originName(origin)} is still locked. ${originGateHint(ledger, origin)}`
}
