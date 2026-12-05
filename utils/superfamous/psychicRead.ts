import type { SfDraftMatch, SfDraftAllocation } from './draftMatch'
import { SF_ACTIVITY_BOARD, type SfActivityId } from './locations'
import { sfSlotOwner } from './signatureSlots'

export const SF_PSYCHIC_READERS = [
  {
    identity: 'psychic-birthright',
    tier: 2,
    title: 'Precognition',
    shift: 2,
    uses: 2,
  },
  {
    identity: 'psychic-discipline',
    tier: 2,
    title: 'Read the Room',
    shift: 1,
    uses: 1,
  },
  {
    identity: 'psychic-genius',
    tier: 3,
    title: 'Mind Palace',
    shift: 2,
    uses: 1,
  },
  {
    identity: 'psychic-fire',
    tier: 3,
    title: 'Mind Inferno',
    shift: 2,
    uses: 1,
  },
  {
    identity: 'mutant-genius',
    tier: 3,
    title: 'Calculated Risk',
    shift: 1,
    uses: 1,
  },
] as const
type Reader = (typeof SF_PSYCHIC_READERS)[number]
export interface SfReadMove {
  from: SfActivityId
  to: SfActivityId
  tokens: number
}
type TokenBid = { id: SfActivityId; tokens: number }
type Request = {
  seat: number
  target: number
  shift: number
  response?: SfReadMove | null
}
export interface SfPsychicState {
  used: number[]
  requests: Request[]
  snapshot: TokenBid[][] | null
  applied: boolean
}
export function sfNewPsychicState(seats: number): SfPsychicState {
  return {
    used: Array.from({ length: seats }, () => 0),
    requests: [],
    snapshot: null,
    applied: false,
  }
}
export function sfPsychicOption(
  match: SfDraftMatch,
  state: SfPsychicState,
  seat: number,
) {
  const player = match.seats[seat]
  const def: Reader | undefined =
    SF_PSYCHIC_READERS.find(
      (entry) =>
        entry.identity === match.cast.players[seat] &&
        entry.identity === sfSlotOwner(match, seat, entry.tier) &&
        (match.seats[seat]?.form ?? 0) >= entry.tier &&
        (state.used[seat] ?? 0) < entry.uses,
    ) ??
    SF_PSYCHIC_READERS.find(
      (entry) =>
        entry.identity === sfSlotOwner(match, seat, entry.tier) &&
        (match.seats[seat]?.form ?? 0) >= entry.tier &&
        (state.used[seat] ?? 0) < entry.uses,
    )
  if (
    !player ||
    !def ||
    player.form < def.tier ||
    match.phase !== 'bid' ||
    match.bids[seat] !== null ||
    state.snapshot ||
    (state.used[seat] ?? 0) >= def.uses
  )
    return null
  const cost = match.bidFaces[seat] === 'villain' ? 2 : 1
  return player.credits >= cost
    ? {
        title: def.title,
        shift: def.shift,
        remaining: def.uses - state.used[seat]!,
        cost,
      }
    : null
}
export function sfPsychicRequestValid(
  match: SfDraftMatch,
  state: SfPsychicState,
  seat: number,
  target: number,
  allocations: readonly SfDraftAllocation[],
) {
  return (
    Boolean(sfPsychicOption(match, state, seat)) &&
    Number.isInteger(target) &&
    target >= 0 &&
    target < match.seats.length &&
    seat !== target &&
    Array.isArray(allocations) &&
    !allocations.some((bid) => bid.signature !== undefined)
  )
}
// Called only after the ordinary seal has succeeded.
export function sfRecordPsychicRequest(
  match: SfDraftMatch,
  state: SfPsychicState,
  seat: number,
  target: number,
) {
  const def =
    SF_PSYCHIC_READERS.find(
      (entry) =>
        entry.identity === match.cast.players[seat] &&
        entry.identity === sfSlotOwner(match, seat, entry.tier) &&
        (match.seats[seat]?.form ?? 0) >= entry.tier &&
        (state.used[seat] ?? 0) < entry.uses,
    ) ??
    SF_PSYCHIC_READERS.find(
      (entry) =>
        entry.identity === sfSlotOwner(match, seat, entry.tier) &&
        (match.seats[seat]?.form ?? 0) >= entry.tier &&
        (state.used[seat] ?? 0) < entry.uses,
    )!
  match.seats[seat]!.credits -= match.bidFaces[seat] === 'villain' ? 2 : 1
  state.used[seat]! += 1
  state.requests.push({ seat, target, shift: def.shift })
}
export function sfStartPsychicWindow(
  match: SfDraftMatch,
  state: SfPsychicState,
) {
  if (
    match.bids.some((bid) => bid === null) ||
    !state.requests.length ||
    state.snapshot
  )
    return false
  // Copy token counts only. Never copy Armor, signature choices or role investments.
  state.snapshot = match.bids.map((bid) =>
    bid!.map(({ id, tokens }) => ({ id, tokens })),
  )
  return true
}
function movedBid(
  match: SfDraftMatch,
  request: Request,
  move: SfReadMove,
): SfDraftAllocation[] | null {
  const original = match.bids[request.seat]
  if (
    !original ||
    !Number.isInteger(move.tokens) ||
    move.tokens < 1 ||
    move.tokens > request.shift ||
    move.from === move.to ||
    !SF_ACTIVITY_BOARD.some((lane) => lane.id === move.to)
  )
    return null
  const from = original.find((bid) => bid.id === move.from)
  if (
    !from ||
    from.tokens < move.tokens ||
    (from.tokens === move.tokens && (from.armor || from.signature))
  )
    return null
  const target = match.threats[move.to]
  if (target.destroyed && !match.seats[request.seat]!.accessOverride)
    return null
  const changed = original
    .map((bid) => ({
      ...bid,
      tokens:
        bid.tokens +
        (bid.id === move.from
          ? -move.tokens
          : bid.id === move.to
            ? move.tokens
            : 0),
    }))
    .filter((bid) => bid.tokens > 0)
  if (!changed.some((bid) => bid.id === move.to))
    changed.push({ id: move.to, tokens: move.tokens, armor: 0 })
  if (changed.length > 3) return null
  return SF_ACTIVITY_BOARD.flatMap(({ id }) =>
    changed.filter((bid) => bid.id === id),
  )
}
export function sfPsychicMoves(
  match: SfDraftMatch,
  request: Request,
): SfReadMove[] {
  const moves: SfReadMove[] = []
  for (const bid of match.bids[request.seat] ?? [])
    for (const lane of SF_ACTIVITY_BOARD)
      for (let tokens = 1; tokens <= request.shift; tokens++) {
        const move = { from: bid.id, to: lane.id, tokens }
        if (movedBid(match, request, move)) moves.push(move)
      }
  return moves
}
export function sfPsychicRespond(
  match: SfDraftMatch,
  state: SfPsychicState,
  seat: number,
  move: SfReadMove | null,
) {
  if (!state.snapshot || state.applied || match.phase !== 'bid') return false
  const request = state.requests.find((entry) => entry.seat === seat)
  if (
    !request ||
    request.response !== undefined ||
    (move !== null && !movedBid(match, request, move))
  )
    return false
  request.response = move === null ? null : { ...move }
  return true
}
export function sfApplyPsychicWindow(
  match: SfDraftMatch,
  state: SfPsychicState,
) {
  if (
    !state.snapshot ||
    state.applied ||
    state.requests.some((entry) => entry.response === undefined)
  )
    return false
  // Calculate every result against Phase A before writing any adjusted bid.
  const results = state.requests.map((request) => ({
    seat: request.seat,
    bid: request.response
      ? movedBid(match, request, request.response)
      : match.bids[request.seat],
  }))
  if (results.some((entry) => !entry.bid)) return false
  for (const { seat, bid } of results) match.bids[seat] = bid!
  state.applied = true
  return true
}
export function sfPsychicView(
  match: SfDraftMatch,
  state: SfPsychicState,
  viewer: number | null,
) {
  const reading = Boolean(state.snapshot && !state.applied)
  const request = state.requests.find((entry) => entry.seat === viewer)
  return {
    reading,
    option: viewer === null ? null : sfPsychicOption(match, state, viewer),
    read:
      reading && request && request.response === undefined
        ? {
            target: request.target,
            snapshot: state.snapshot![request.target]!.map((bid) => ({
              ...bid,
            })),
            moves: sfPsychicMoves(match, request),
          }
        : null,
    readBy:
      match.phase !== 'bid' && viewer !== null
        ? state.requests
            .filter((entry) => entry.target === viewer)
            .map((entry) => entry.seat)
        : [],
  }
}
export function sfResetPsychicRound(state: SfPsychicState) {
  state.requests = []
  state.snapshot = null
  state.applied = false
}
