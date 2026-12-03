/**
 * Device records for faction unlocks (utils/slimeCity/factionUnlocks.ts).
 *
 * A guest's unlocks live only on this device: how many guest matches they
 * have won, and whether this device already had a Slime City save before
 * unlocks shipped (grandfathered with every crew). Signed-in players get
 * their unlocks from the server; only the reveal screens they have seen are
 * remembered here, per account.
 */
import { readGuestMatchClaims } from '../../utils/slimeCity/guestMatchClaims'
import { readGuestSlimeStory } from '../../utils/slimeCity/guestStorySave'

const GUEST_UNLOCKS_KEY = 'kr-slime-city-guest-unlocks-v1'
const SEEN_REVEALS_KEY = 'kr-slime-city-unlock-reveals-v1'

export interface GuestUnlocks {
  wins: number
  legacy: boolean
}

function storage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function parseGuest(raw: string | null): GuestUnlocks | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<GuestUnlocks> | null
    if (!value || typeof value !== 'object') return null
    const wins =
      typeof value.wins === 'number' && Number.isSafeInteger(value.wins)
        ? Math.max(0, value.wins)
        : 0
    return { wins, legacy: value.legacy === true }
  } catch {
    return null
  }
}

function writeGuest(record: GuestUnlocks): void {
  try {
    storage()?.setItem(GUEST_UNLOCKS_KEY, JSON.stringify(record))
  } catch {
    // Storage can be disabled; the guest simply starts with the Catgirls.
  }
}

/**
 * This device's guest unlocks. The first read creates the record: a device
 * that already holds a guest story or unclaimed guest fights is
 * grandfathered. Call it before anything writes a fresh guest story.
 */
export function readGuestUnlocks(): GuestUnlocks {
  const store = storage()
  if (!store) return { wins: 0, legacy: false }
  let raw: string | null
  try {
    raw = store.getItem(GUEST_UNLOCKS_KEY)
  } catch {
    raw = null
  }
  const saved = parseGuest(raw)
  if (saved) return saved
  const record = {
    wins: 0,
    legacy:
      !!readGuestSlimeStory(store) || readGuestMatchClaims(store).length > 0,
  }
  writeGuest(record)
  return record
}

/** One more guest match won on this device. */
export function recordGuestWin(): GuestUnlocks {
  const next = { ...readGuestUnlocks() }
  next.wins += 1
  writeGuest(next)
  return next
}

/** The reveal keys this scope has already seen, or null if never recorded. */
export function readSeenReveals(scope: string): string[] | null {
  try {
    const raw = storage()?.getItem(SEEN_REVEALS_KEY)
    const all = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    const seen = all && typeof all === 'object' ? all[scope] : undefined
    return Array.isArray(seen)
      ? seen.filter((key): key is string => typeof key === 'string')
      : null
  } catch {
    return null
  }
}

export function writeSeenReveals(scope: string, keys: readonly string[]): void {
  const store = storage()
  if (!store) return
  try {
    const raw = store.getItem(SEEN_REVEALS_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : {}
    const all =
      parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {}
    store.setItem(
      SEEN_REVEALS_KEY,
      JSON.stringify({ ...all, [scope]: [...new Set(keys)] }),
    )
  } catch {
    // Without storage a reveal may simply play again next visit.
  }
}
