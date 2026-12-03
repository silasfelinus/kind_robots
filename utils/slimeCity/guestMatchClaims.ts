/**
 * Silas, 2026-12-03 PT: "an unsigned in user that plays and then signs in
 * should get to keep any meat and rewards". A signed-out player's CPU fight is
 * issued by the server (POST /api/slime-city/guest-match). This device keeps
 * each finished fight's match id and moves until an account claims them
 * (POST /api/slime-city/guest-claim), where the server replays and pays.
 * The server only settles a fight within a day of issuing it.
 */
export const GUEST_MATCH_CLAIMS_KEY = 'kr-slime-city-guest-matches-v1'
export const GUEST_MATCH_CLAIM_LIMIT = 30
export const GUEST_MATCH_CLAIM_TTL_MS = 24 * 60 * 60 * 1000

export interface GuestMatchClaim {
  id: string
  commands: unknown[]
  /** When this device finished the fight (ms). */
  at: number
  /** The Meat the match report showed, for the sign-in prompt. */
  meat: number
}

type Store = Pick<Storage, 'getItem' | 'setItem'>
const local = (): Store | null =>
  typeof localStorage === 'undefined' ? null : localStorage

function valid(entry: unknown): entry is GuestMatchClaim {
  const e = entry as GuestMatchClaim | null
  return (
    !!e &&
    typeof e.id === 'string' &&
    /^[0-9a-f-]{36}$/.test(e.id) &&
    Array.isArray(e.commands) &&
    typeof e.at === 'number' &&
    typeof e.meat === 'number'
  )
}

/** Unexpired claims, oldest first. */
export function readGuestMatchClaims(
  storage: Store | null = local(),
  now = Date.now(),
): GuestMatchClaim[] {
  if (!storage) return []
  try {
    const parsed: unknown = JSON.parse(
      storage.getItem(GUEST_MATCH_CLAIMS_KEY) ?? '[]',
    )
    return Array.isArray(parsed)
      ? parsed
          .filter(valid)
          .filter((claim) => now - claim.at < GUEST_MATCH_CLAIM_TTL_MS)
      : []
  } catch {
    return []
  }
}

function write(claims: GuestMatchClaim[], storage: Store | null): boolean {
  if (!storage) return false
  try {
    storage.setItem(GUEST_MATCH_CLAIMS_KEY, JSON.stringify(claims))
    return true
  } catch {
    return false
  }
}

/** Keep a finished guest fight; the newest claims win past the limit. */
export function addGuestMatchClaim(
  claim: GuestMatchClaim,
  storage: Store | null = local(),
  now = Date.now(),
): boolean {
  const kept = readGuestMatchClaims(storage, now).filter(
    (entry) => entry.id !== claim.id,
  )
  return write([...kept, claim].slice(-GUEST_MATCH_CLAIM_LIMIT), storage)
}

/** Forget claims the server answered (paid or refused). */
export function removeGuestMatchClaims(
  ids: readonly string[],
  storage: Store | null = local(),
  now = Date.now(),
): boolean {
  const gone = new Set(ids)
  return write(
    readGuestMatchClaims(storage, now).filter((entry) => !gone.has(entry.id)),
    storage,
  )
}
