import type { SfCityCommand, SfCityView } from './cityGame'
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import type { SfDraftAllocation } from './draftMatch'

export type SfOnlineStatus =
  'open' | 'lobby' | 'playing' | 'finished' | 'resigned'
export type SfOnlineSeat = {
  accepted: boolean
  picked: boolean
  departed: boolean
}
export interface SfOnlineSummary {
  id: string
  revision: number
  seat: number
  owner: boolean
  status: SfOnlineStatus
  openSeats: number | null
  openUntil: number | null
  seats: SfOnlineSeat[]
  round: number | null
  deadline: number | null
}
export interface SfOnlineView extends Omit<
  SfOnlineSummary,
  'round' | 'deadline'
> {
  candidates: SignaturePowerId[]
  pick: SignaturePowerId | null
  resignedSeat: number | null
  game: {
    seat: number
    revision: number
    deadline: number
    ready: boolean[]
    game: SfCityView
  } | null
}
export interface SfOpenChallenge {
  id: string
  revision: number
  seats: number
  joined: number
  expiresAt: number
}
export type SfOnlineCommand = SfCityCommand | { type: 'finish-rewards' }

export const sfOnlineId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z0-9-]{36}$/i.test(value)

export function sfSummarizeOnline(view: SfOnlineView): SfOnlineSummary {
  const { id, revision, seat, owner, status, openSeats, openUntil, seats } =
    view
  return {
    id,
    revision,
    seat,
    owner,
    status,
    openSeats,
    openUntil,
    seats,
    round: view.game?.game.round ?? null,
    deadline: view.game?.deadline ?? null,
  }
}

// A newer server revision can merely mean that another player sealed.
// Only reset local selections when the player's actual decision window changes.
export function sfOnlineDraftKey(view: SfOnlineView): string {
  const game = view.game?.game
  return [
    view.id,
    view.seat,
    view.status,
    game?.round,
    game?.phase,
    game?.sealed[view.seat],
    game?.psychic.reading,
  ].join(':')
}

export function sfOnlineCanBid(view: SfOnlineView | null): boolean {
  const game = view?.game?.game
  return (
    !!view &&
    view.status === 'playing' &&
    !!game &&
    game.phase === 'bid' &&
    !game.psychic.reading &&
    !game.sealed[view.seat]
  )
}

// Validate only public constraints. The server alone validates powers,
// relationship budgets, timing and all authoritative transitions.
export function sfOnlineChangeBid(
  view: SfOnlineView,
  allocations: readonly SfDraftAllocation[],
  id: SfDraftAllocation['id'],
  tokens: number,
  armor: number,
): SfDraftAllocation[] | null {
  const game = view.game?.game
  const player = game?.seats[view.seat]
  if (
    !sfOnlineCanBid(view) ||
    !game ||
    !player ||
    (game.threats[id]?.destroyed && !player.accessOverride)
  )
    return null
  const previous = allocations.find((entry) => entry.id === id) ?? {
    id,
    tokens: 0,
    armor: 0,
  }
  const changed = {
    ...previous,
    tokens: previous.tokens + tokens,
    armor: previous.armor + armor,
  }
  if (
    changed.tokens < 0 ||
    changed.armor < 0 ||
    (!changed.tokens && changed.armor)
  )
    return null
  const next = allocations.filter((entry) => entry.id !== id)
  if (changed.tokens) next.push(changed)
  return next.length <= game.rules.maxLocations &&
    next.reduce((sum, entry) => sum + entry.tokens, 0) <= game.tokens &&
    next.reduce((sum, entry) => sum + entry.armor, 0) <= player.armor
    ? next
    : null
}
