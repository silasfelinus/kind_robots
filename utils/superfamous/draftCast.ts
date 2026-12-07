import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { SF_NPC_DECK } from './deck'
import { sfShuffleContent } from './draftContent'

export const SF_DRAFT_ROLES = ['sidekick', 'love', 'nemesis'] as const
export type SfDraftRole = (typeof SF_DRAFT_ROLES)[number]
export type SfRoleInvestment = Partial<Record<SfDraftRole, number>>

export interface SfDraftRelationship {
  npc: SignaturePowerId
  points: number
}

export interface SfRomanticPair {
  player: SignaturePowerId
  npc: SignaturePowerId
  title?: string
  reason?: string
  bonus?: 'armor' | 'credits' | 'renown'
}

export interface SfDraftCastOptions {
  players?: readonly SignaturePowerId[]
  reserved?: readonly SignaturePowerId[]
  // Trusted authored compatibility data, never supplied by a player bid.
  romanticPairs?: readonly SfRomanticPair[]
}

export interface SfDraftCast {
  players: (SignaturePowerId | null)[]
  reserved: SignaturePowerId[]
  romanticPairs: SfRomanticPair[]
  deck: SignaturePowerId[]
  roles: Partial<Record<SfDraftRole, SfDraftRelationship>>[]
  offers: Record<string, { seat: number; cards: SignaturePowerId[] }>
  investments: SfRoleInvestment[]
}

export function sfNewDraftCast(
  seats: number,
  options: SfDraftCastOptions,
  random: () => number,
): SfDraftCast {
  const known = new Set(SF_NPC_DECK.map((npc) => npc.signature))
  const players = options.players ? [...options.players] : []
  const reserved = [...(options.reserved ?? [])]
  const held = [...players, ...reserved]
  const romanticPairs = (options.romanticPairs ?? []).map((pair) => ({
    ...pair,
  }))
  if (
    (options.players && players.length !== seats) ||
    new Set(held).size !== held.length ||
    held.some((npc) => !known.has(npc)) ||
    romanticPairs.some(
      ({ player, npc }) =>
        !known.has(player) || !known.has(npc) || player === npc,
    )
  )
    throw new Error('Invalid draft cast configuration')

  return {
    players: Array.from({ length: seats }, (_, seat) => players[seat] ?? null),
    reserved,
    romanticPairs,
    deck: sfShuffleContent(
      SF_NPC_DECK.map((npc) => npc.signature).filter(
        (id) => !held.includes(id),
      ),
      random,
    ) as SignaturePowerId[],
    roles: Array.from({ length: seats }, () => ({})),
    offers: {},
    investments: Array.from({ length: seats }, () => ({})),
  }
}

export function sfDraftRomanticPair(
  cast: SfDraftCast,
  seat: number,
  npc: SignaturePowerId,
) {
  return cast.romanticPairs.find(
    (pair) => pair.player === cast.players[seat] && pair.npc === npc,
  )
}

export function sfDraftOpenRoles(
  cast: SfDraftCast,
  seat: number,
  npc: SignaturePowerId,
): SfDraftRole[] {
  const roles = cast.roles[seat]
  if (
    !roles ||
    cast.players.includes(npc) ||
    cast.reserved.includes(npc) ||
    cast.roles.some((row) =>
      Object.values(row).some((role) => role.npc === npc),
    ) ||
    !SF_NPC_DECK.some((entry) => entry.signature === npc)
  )
    return []
  return SF_DRAFT_ROLES.filter(
    (role) =>
      !roles[role] &&
      (role !== 'love' || sfDraftRomanticPair(cast, seat, npc) !== undefined),
  )
}

// Reserve before reveal: simultaneous winners cannot see the same NPC.
export function sfOfferDraftCast(
  cast: SfDraftCast,
  seat: number,
  rewardId: string,
  count: number,
): boolean {
  if (cast.offers[rewardId]) return true
  const cards = cast.deck
    .filter((npc) => sfDraftOpenRoles(cast, seat, npc).length > 0)
    .slice(0, count)
  if (!cards.length) return false
  cast.deck = cast.deck.filter((npc) => !cards.includes(npc))
  cast.offers[rewardId] = { seat, cards }
  return true
}

export function sfReleaseDraftCast(cast: SfDraftCast, rewardId: string) {
  const offer = cast.offers[rewardId]
  if (!offer) return
  cast.deck.push(...offer.cards)
  Reflect.deleteProperty(cast.offers, rewardId)
}

export function sfSelectDraftCast(
  cast: SfDraftCast,
  seat: number,
  rewardId: string,
  npc: SignaturePowerId | null,
  role: SfDraftRole | null,
): boolean {
  const offer = cast.offers[rewardId]
  if (!offer || offer.seat !== seat) return false
  if (npc === null && role === null) {
    sfReleaseDraftCast(cast, rewardId)
    return true
  }
  if (
    !npc ||
    !role ||
    !offer.cards.includes(npc) ||
    !sfDraftOpenRoles(cast, seat, npc).includes(role)
  )
    return false
  cast.roles[seat]![role] = { npc, points: 0 }
  offer.cards = offer.cards.filter((id) => id !== npc)
  sfReleaseDraftCast(cast, rewardId)
  return true
}

export function sfDraftInvestmentError(
  cast: SfDraftCast,
  seat: number,
  rizz: number,
  proposed: SfRoleInvestment,
): string | null {
  const roles = cast.roles[seat]
  if (
    !roles ||
    !proposed ||
    typeof proposed !== 'object' ||
    Array.isArray(proposed)
  )
    return 'Invalid role investment.'
  const spent = Object.values(roles).reduce((sum, role) => sum + role.points, 0)
  let total = 0
  for (const [id, points] of Object.entries(proposed)) {
    if (
      !SF_DRAFT_ROLES.includes(id as SfDraftRole) ||
      !Number.isSafeInteger(points) ||
      points < 0
    )
      return 'Invalid role investment.'
    const relationship = roles[id as SfDraftRole]
    if (!relationship || relationship.points + points > 6)
      return 'Invest only in a filled role, up to six points.'
    total += points
  }
  return spent + total > rizz ? 'Not enough Rizz to invest.' : null
}

export function sfApplyDraftInvestments(cast: SfDraftCast) {
  for (const [seat, investment] of cast.investments.entries())
    for (const role of SF_DRAFT_ROLES) {
      const relationship = cast.roles[seat]![role]
      if (relationship) relationship.points += investment[role] ?? 0
    }
  cast.investments = cast.roles.map(() => ({}))
}

export function sfDraftRoleLabel(role: SfDraftRole, villain: boolean): string {
  if (role === 'sidekick') return villain ? 'Henchman' : 'Sidekick'
  return role === 'love' ? 'Love Interest' : 'Nemesis'
}
