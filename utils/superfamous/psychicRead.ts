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
export const SF_PSYCHIC_CAPSTONES = [
  {
    identity: 'psychic-discipline',
    tier: 3,
    id: 'checkmate',
    title: 'Checkmate',
  },
  {
    identity: 'psychic-birthright',
    tier: 3,
    id: 'fateweaver',
    title: 'Fateweaver',
  },
] as const
export type SfPsychicCapstone = (typeof SF_PSYCHIC_CAPSTONES)[number]['id']

// Heroic reads focus on direct city adventures; villainous reads focus on
// social and economic locations. These scopes are public before sealing.
function capstoneLanes(face: 'hero' | 'villain'): SfActivityId[] {
  const heroic: SfActivityId[] = ['villain', 'patrol', 'unknown']
  return SF_ACTIVITY_BOARD.filter(({ id }) =>
    face === 'hero' ? heroic.includes(id) : !heroic.includes(id),
  ).map(({ id }) => id)
}
// A local reader gets this much time after the hotseat curtain opens.
// Async authority must enforce its own deadline before emitting a timeout.
export const SF_PSYCHIC_READ_SECONDS = 60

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
  capstone?: SfPsychicCapstone
  lanes?: SfActivityId[]
}
export interface SfPsychicState {
  used: number[]
  capstoneUsed: boolean[]
  requests: Request[]
  snapshot: TokenBid[][] | null
  applied: boolean
}
export function sfNewPsychicState(seats: number): SfPsychicState {
  return {
    used: Array.from({ length: seats }, () => 0),
    capstoneUsed: Array.from({ length: seats }, () => false),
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
export function sfPsychicCapstoneOption(
  match: SfDraftMatch,
  state: SfPsychicState,
  seat: number,
) {
  const player = match.seats[seat]
  const def = SF_PSYCHIC_CAPSTONES.find(
    (entry) => entry.identity === sfSlotOwner(match, seat, entry.tier),
  )
  if (
    !player ||
    !def ||
    player.form < 3 ||
    match.phase !== 'bid' ||
    match.bids[seat] !== null ||
    state.snapshot ||
    state.capstoneUsed[seat]
  )
    return null
  const face = match.bidFaces[seat] ?? 'hero'
  const cost = face === 'hero' ? 1 : 2
  return player.credits >= cost
    ? {
        id: def.id,
        title: def.title,
        cost,
        shift: 2,
        lanes: capstoneLanes(face),
      }
    : null
}

export function sfPsychicCapstoneValid(
  match: SfDraftMatch,
  state: SfPsychicState,
  seat: number,
  power: SfPsychicCapstone,
  target: number | undefined,
  lane: SfActivityId | undefined,
  allocations: readonly SfDraftAllocation[],
) {
  const option = sfPsychicCapstoneOption(match, state, seat)
  if (
    !option ||
    option.id !== power ||
    !Array.isArray(allocations) ||
    allocations.some((bid) => bid.signature !== undefined)
  )
    return false
  return power === 'checkmate'
    ? lane === undefined &&
        target !== undefined &&
        Number.isInteger(target) &&
        target >= 0 &&
        target < match.seats.length &&
        target !== seat
    : target === undefined && lane !== undefined && option.lanes.includes(lane)
}

// Called only after successful validation and the ordinary seal.
export function sfRecordPsychicCapstone(
  match: SfDraftMatch,
  state: SfPsychicState,
  seat: number,
  power: SfPsychicCapstone,
  target?: number,
  lane?: SfActivityId,
) {
  const face = match.bidFaces[seat] ?? 'hero'
  match.seats[seat]!.credits -= face === 'hero' ? 1 : 2
  state.capstoneUsed[seat] = true
  state.requests.push({
    seat,
    target: target ?? -1,
    shift: 2,
    capstone: power,
    lanes: lane === undefined ? capstoneLanes(face) : [lane],
  })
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
  if (changed.length > match.rules.maxLocations) return null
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
  const canRead = reading && request && request.response === undefined
  const rivals =
    canRead && request.capstone === 'fateweaver'
      ? state.snapshot!.flatMap((bids, seat) =>
          seat === request.seat
            ? []
            : [
                {
                  seat,
                  tokens:
                    bids.find((bid) => bid.id === request.lanes![0])?.tokens ??
                    0,
                },
              ],
        )
      : []
  return {
    reading,
    option: viewer === null ? null : sfPsychicOption(match, state, viewer),
    capstone:
      viewer === null ? null : sfPsychicCapstoneOption(match, state, viewer),
    read: canRead
      ? {
          target: request.target,
          capstone: request.capstone ?? null,
          rivals,
          snapshot:
            request.capstone === 'fateweaver'
              ? [
                  {
                    id: request.lanes![0]!,
                    tokens: rivals.reduce(
                      (sum, rival) => sum + rival.tokens,
                      0,
                    ),
                  },
                ]
              : request.capstone === 'checkmate'
                ? request.lanes!.map((id) => ({
                    id,
                    tokens:
                      state.snapshot![request.target]!.find(
                        (bid) => bid.id === id,
                      )?.tokens ?? 0,
                  }))
                : state.snapshot![request.target]!.map((bid) => ({ ...bid })),
          moves: sfPsychicMoves(match, request),
        }
      : null,
    readBy:
      match.phase !== 'bid' && viewer !== null
        ? state.requests
            .filter(
              (entry) =>
                entry.target === viewer ||
                (entry.capstone === 'fateweaver' && entry.seat !== viewer),
            )
            .map((entry) => entry.seat)
        : [],
  }
}
export function sfResetPsychicRound(state: SfPsychicState) {
  state.requests = []
  state.snapshot = null
  state.applied = false
}
