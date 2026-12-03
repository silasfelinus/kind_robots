// Faction unlocks (Silas, 2026-12-03 PT): "We start with only the catgirls
// unlocked. Each time they win a game they unlock a new faction. Each of the
// faction card and deck sets doesn't unlock until they open the faction.
// Buying packs doesn't open until their fifth win. We need artistic screens
// to show these unlocks when they happen."
//
// Everything here derives from a lifetime win count, so it is idempotent:
// the server never stores "which factions are open", only how many settled
// matches the account has won. Saves from before this change carry
// `legacyUnlocks` and keep all six crews and the pack shop.
import { clashDeck } from './clash'
import { TEAMS, teamById, type TeamId } from './prototypes'

export const STARTING_FACTION: TeamId = 'catgirls'
/** One more crew per win, in this order. Five wins open all six. */
export const FACTION_UNLOCK_ORDER: readonly TeamId[] = [
  'bloodfairies',
  'ironjaw',
  'riot',
  'undertow',
  'exchange',
]
/** The win that opens the Meat pack shop. */
export const PACK_UNLOCK_WINS = 5

/** What unlocks read: lifetime wins and the grandfather flag. */
export interface UnlockLedger {
  victories?: number
  wins?: number
  legacyUnlocks?: boolean
}

/** Lifetime settled wins: the larger of the two counters a save carries. */
export function unlockWins(ledger: UnlockLedger): number {
  const count = (value: unknown) =>
    typeof value === 'number' && Number.isSafeInteger(value) && value > 0
      ? value
      : 0
  return Math.max(count(ledger.victories), count(ledger.wins))
}

export function unlockedFactions(ledger: UnlockLedger): TeamId[] {
  if (ledger.legacyUnlocks) return TEAMS.map((team) => team.id)
  return [
    STARTING_FACTION,
    ...FACTION_UNLOCK_ORDER.slice(0, unlockWins(ledger)),
  ]
}

export function factionUnlocked(ledger: UnlockLedger, team: TeamId): boolean {
  return unlockedFactions(ledger).includes(team)
}

/** Wins still needed to open a crew; 0 once it is open. */
export function winsToUnlockFaction(
  ledger: UnlockLedger,
  team: TeamId,
): number {
  if (factionUnlocked(ledger, team)) return 0
  const index = FACTION_UNLOCK_ORDER.indexOf(team)
  return index < 0 ? 0 : index + 1 - unlockWins(ledger)
}

/** The crew the next win opens, if any. */
export function nextFactionUnlock(ledger: UnlockLedger): TeamId | null {
  return (
    FACTION_UNLOCK_ORDER.find((team) => !factionUnlocked(ledger, team)) ?? null
  )
}

export function packsOpen(ledger: UnlockLedger): boolean {
  return !!ledger.legacyUnlocks || unlockWins(ledger) >= PACK_UNLOCK_WINS
}

export function winsUntilPacks(ledger: UnlockLedger): number {
  return packsOpen(ledger) ? 0 : PACK_UNLOCK_WINS - unlockWins(ledger)
}

/** "Packs open after your 5th win (N to go)", or '' once open. */
export function packGateText(ledger: UnlockLedger): string {
  const left = winsUntilPacks(ledger)
  return left
    ? 'Packs open after your ' +
        ordinal(PACK_UNLOCK_WINS) +
        ' win (' +
        left +
        ' to go)'
    : ''
}

/** "Win 2 more to unlock", or '' when the crew is open. */
export function factionLockHint(ledger: UnlockLedger, team: TeamId): string {
  const left = winsToUnlockFaction(ledger, team)
  return left ? 'Win ' + left + ' more to unlock' : ''
}

function ordinal(n: number): string {
  const tail = n % 100
  if (tail >= 11 && tail <= 13) return n + 'th'
  return n + (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
}

/** A crew's free card set: exactly its 20-card starter deck. */
export function factionStarterCards(team: TeamId): string[] {
  return clashDeck(team)
}

/** Every starter card the open crews bring. */
export function unlockedStarterCards(ledger: UnlockLedger): string[] {
  return [...new Set(unlockedFactions(ledger).flatMap(factionStarterCards))]
}

/**
 * Why a deck led by `general` (with an optional second crew) cannot be
 * fielded yet, or ''. Server and client share it.
 */
export function lockedDeckProblem(
  ledger: UnlockLedger,
  general: TeamId,
  ally?: TeamId | null,
): string {
  for (const team of [general, ally]) {
    if (!team) continue
    const hint = factionLockHint(ledger, team)
    if (hint) return teamById(team).name + ' is locked. ' + hint + '.'
  }
  return ''
}

export type UnlockRevealKey =
  'welcome-catgirls' | 'packs-open' | `faction-${TeamId}`

export interface UnlockReveal {
  key: UnlockRevealKey
  kind: 'welcome' | 'faction' | 'packs'
  team: TeamId | null
  headline: string
  title: string
  tagline: string
}

/**
 * Original gutter-punk taglines for each crew's reveal. Short enough to sit
 * under the crew name at phone width.
 */
export const FACTION_UNLOCK_TAGLINES: Record<TeamId, string> = {
  catgirls:
    'Nine lives, zero landlords. The alley clinic is yours to run, so keep the stitches tight and the claws sharper.',
  bloodfairies:
    'The encore never ends. They drink the feedback, they mosh in swarms, and now they play your venue.',
  ironjaw:
    'Chrome teeth, union hours. They weld the wall shut and then they walk straight through it.',
  riot: 'Light the fuse, skip the apology. Anarkiss ride with you now, and nothing in this city stays standing.',
  undertow:
    'They were listening the whole time. The drains report to you now: every whisper, every weak spot.',
  exchange:
    'Everything has a price, and they just bought in. The butcher-priests open their ledger to you.',
}

const PACKS_TAGLINE =
  'Five wins and the butcher finally unlocks the back room. Spend your Meat on Street Packs: three cards each, every one a card you do not start with.'

/** The reveals a ledger has earned, in the order they should play. */
export function earnedUnlockReveals(ledger: UnlockLedger): UnlockRevealKey[] {
  if (ledger.legacyUnlocks) return []
  const keys: UnlockRevealKey[] = [
    'welcome-catgirls',
    ...unlockedFactions(ledger)
      .filter((team) => team !== STARTING_FACTION)
      .map((team): UnlockRevealKey => `faction-${team}`),
  ]
  if (packsOpen(ledger)) keys.push('packs-open')
  return keys
}

/**
 * Which reveals still need to play, and the seen list to remember. `seen` is
 * null the first time this account is read on this device: anything already
 * earned before then is taken as seen, so a new device does not replay old
 * unlocks. A brand-new player (no wins) still gets the welcome.
 */
export function pendingUnlockReveals(
  ledger: UnlockLedger,
  seen: readonly string[] | null,
): { pending: UnlockRevealKey[]; seen: string[] } {
  const earned = earnedUnlockReveals(ledger)
  const baseline =
    seen ?? (unlockWins(ledger) > 0 || ledger.legacyUnlocks ? earned : [])
  return {
    pending: earned.filter((key) => !baseline.includes(key)),
    seen: [...new Set(baseline)],
  }
}

export function unlockReveal(key: UnlockRevealKey): UnlockReveal {
  if (key === 'packs-open')
    return {
      key,
      kind: 'packs',
      team: null,
      headline: 'MEAT PACKS UNLOCKED',
      title: 'THE BACK ROOM IS OPEN',
      tagline: PACKS_TAGLINE,
    }
  if (key === 'welcome-catgirls')
    return {
      key,
      kind: 'welcome',
      team: STARTING_FACTION,
      headline: 'YOUR CREW',
      title: teamById(STARTING_FACTION).name,
      tagline:
        FACTION_UNLOCK_TAGLINES[STARTING_FACTION] +
        ' Every win opens another crew.',
    }
  const team = key.slice('faction-'.length) as TeamId
  return {
    key,
    kind: 'faction',
    team,
    headline: 'FACTION UNLOCKED',
    title: teamById(team).name,
    tagline: FACTION_UNLOCK_TAGLINES[team],
  }
}
