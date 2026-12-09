import type { SignaturePowerId } from '../../utils/cometAcademy/specialPowers'
import {
  sfHandCandidates,
  sfStarterDeal,
} from '../../utils/superfamous/starter'
import {
  sfAsyncExpire,
  sfAsyncSubmit,
  sfAsyncView,
  sfNewAsyncMatch,
  type SfAsyncMatch,
} from './superfamousAsync'

export const SF_ONLINE_GAME = 'superfamous'
export type SfOnlineStatus =
  'open' | 'lobby' | 'playing' | 'finished' | 'resigned'
export interface SfOnlineRecord {
  version: 1
  owner: number
  accounts: number[]
  seed: number
  accepted: number[]
  picks: (SignaturePowerId | null)[]
  match: SfAsyncMatch | null
  status: SfOnlineStatus
  resignedSeat: number | null
  openSeats?: number
  openUntil?: number
}

const validAccount = (id: number) => Number.isSafeInteger(id) && id > 0

export function sfOnlineLobby(
  owner: number,
  opponents: readonly number[],
  seed: number,
): SfOnlineRecord | null {
  const accounts = [owner, ...opponents]
  if (
    accounts.length < 2 ||
    accounts.length > 4 ||
    accounts.some((id) => !validAccount(id)) ||
    new Set(accounts).size !== accounts.length ||
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    seed > 2147483647
  )
    return null
  return {
    version: 1,
    owner,
    accounts,
    seed,
    accepted: [owner],
    picks: accounts.map(() => null),
    match: null,
    status: 'lobby',
    resignedSeat: null,
  }
}

export const SF_OPEN_INVITE_MS = 7 * 24 * 60 * 60 * 1000

export function sfOnlineOpen(
  owner: number,
  seats: number,
  seed: number,
  now: number,
): SfOnlineRecord | null {
  if (
    !validAccount(owner) ||
    !Number.isSafeInteger(seats) ||
    seats < 2 ||
    seats > 4 ||
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    seed > 2147483647 ||
    !Number.isSafeInteger(now) ||
    now < 0
  )
    return null
  return {
    version: 1,
    owner,
    accounts: [owner],
    seed,
    accepted: [owner],
    picks: [null],
    match: null,
    status: 'open',
    resignedSeat: null,
    openSeats: seats,
    openUntil: now + SF_OPEN_INVITE_MS,
  }
}

export function sfOnlineJoin(
  record: SfOnlineRecord,
  account: number,
  now: number,
): SfOnlineRecord | null {
  if (
    record.status !== 'open' ||
    !validAccount(account) ||
    record.accounts.includes(account) ||
    !record.openSeats ||
    !record.openUntil ||
    now >= record.openUntil ||
    record.accounts.length >= record.openSeats
  )
    return null
  const accounts = [...record.accounts, account]
  return {
    ...record,
    accounts,
    accepted: [...record.accepted, account],
    picks: [...record.picks, null],
    status: accounts.length === record.openSeats ? 'lobby' : 'open',
  }
}

export function sfOnlineOpenSummary(
  record: SfOnlineRecord,
  account: number,
  now: number,
) {
  if (
    record.status !== 'open' ||
    !validAccount(account) ||
    record.accounts.includes(account) ||
    !record.openSeats ||
    !record.openUntil ||
    now >= record.openUntil
  )
    return null
  return {
    seats: record.openSeats,
    joined: record.accounts.length,
    expiresAt: record.openUntil,
  }
}

export function sfOnlineRematch(
  record: SfOnlineRecord,
  account: number,
  seed: number,
) {
  if (
    !validAccount(account) ||
    !record.accounts.includes(account) ||
    !record.match ||
    (record.status !== 'finished' && record.status !== 'resigned') ||
    record.accounts.some((id) => !validAccount(id))
  )
    return null
  return sfOnlineLobby(
    account,
    record.accounts.filter((id) => id !== account),
    seed,
  )
}

function candidates(record: SfOnlineRecord, seat: number) {
  return sfHandCandidates(
    sfStarterDeal(record.seed, record.accounts.length)[seat]!,
  )
}

export function sfOnlineProjection(record: SfOnlineRecord, account: number) {
  const seat = record.accounts.indexOf(account)
  if (!validAccount(account) || seat < 0) return null
  return {
    seat,
    owner: record.owner === account,
    status: record.status,
    openSeats: record.openSeats ?? null,
    openUntil: record.status === 'open' ? (record.openUntil ?? null) : null,
    seats: record.accounts.map((id, index) => ({
      accepted: record.accepted.includes(id),
      picked: record.picks[index] !== null,
      departed: id === 0,
    })),
    candidates:
      record.status === 'lobby' && record.accepted.includes(account)
        ? candidates(record, seat)
        : [],
    pick: record.picks[seat] ?? null,
    game: record.match ? sfAsyncView(record.match, account) : null,
    resignedSeat: record.resignedSeat,
  }
}

export function sfOnlineAccept(record: SfOnlineRecord, account: number) {
  if (
    record.status !== 'lobby' ||
    !validAccount(account) ||
    !record.accounts.includes(account) ||
    record.accepted.includes(account)
  )
    return null
  return { ...record, accepted: [...record.accepted, account] }
}

export function sfOnlinePick(
  record: SfOnlineRecord,
  account: number,
  pick: unknown,
): SfOnlineRecord | null {
  const seat = record.accounts.indexOf(account)
  if (
    record.status !== 'lobby' ||
    !validAccount(account) ||
    seat < 0 ||
    !record.accepted.includes(account)
  )
    return null
  const selected = candidates(record, seat).find((id) => id === pick)
  if (!selected) return null
  const picks = [...record.picks]
  picks[seat] = selected
  return { ...record, picks }
}

export function sfOnlineStart(
  record: SfOnlineRecord,
  account: number,
  now: number,
): SfOnlineRecord | null {
  if (
    record.status !== 'lobby' ||
    record.owner !== account ||
    record.accounts.some((id) => !record.accepted.includes(id)) ||
    record.picks.some((pick) => pick === null)
  )
    return null
  const match = sfNewAsyncMatch(
    record.accounts,
    record.seed,
    record.picks as SignaturePowerId[],
    now,
  )
  return match ? { ...record, match, status: 'playing' } : null
}

function afterMatch(
  record: SfOnlineRecord,
  match: SfAsyncMatch,
): SfOnlineRecord {
  return {
    ...record,
    match,
    status:
      sfAsyncView(match, record.owner)?.game.phase === 'done'
        ? 'finished'
        : 'playing',
  }
}

export function sfOnlineCommand(
  record: SfOnlineRecord,
  account: number,
  command: unknown,
  now: number,
): SfOnlineRecord | null {
  if (record.status !== 'playing' || !record.match) return null
  const next = sfAsyncSubmit(
    record.match,
    account,
    record.match.revision,
    command,
    now,
  )
  return next ? afterMatch(record, next) : null
}

export function sfOnlineExpire(record: SfOnlineRecord, now: number) {
  if (record.status !== 'playing' || !record.match) return null
  const next = sfAsyncExpire(record.match, record.match.revision, now)
  return next ? afterMatch(record, next) : null
}

export function sfOnlineResign(
  record: SfOnlineRecord,
  account: number,
): SfOnlineRecord | null {
  const seat = record.accounts.indexOf(account)
  if (
    !validAccount(account) ||
    seat < 0 ||
    (record.status !== 'playing' &&
      record.status !== 'lobby' &&
      record.status !== 'open')
  )
    return null
  return { ...record, status: 'resigned', resignedSeat: seat }
}

// Account purge keeps surviving players' history and never renumbers seats.
// A removed account is replaced by a non-account sentinel in both copies.
export function sfOnlineRemoveMember(
  record: SfOnlineRecord,
  account: number,
): SfOnlineRecord | null {
  const seat = record.accounts.indexOf(account)
  if (!validAccount(account) || seat < 0)
    throw new Error('Superfamous match membership mismatch.')
  const accounts = record.accounts.map((id) => (id === account ? 0 : id))
  const remaining = accounts.filter(validAccount)
  if (!remaining.length) return null
  const next = sfOnlineResign(record, account) ?? record
  return {
    ...next,
    owner: record.owner === account ? remaining[0]! : record.owner,
    accounts,
    accepted: record.accepted.filter((id) => id !== account),
    match: record.match ? { ...record.match, accounts: [...accounts] } : null,
  }
}
