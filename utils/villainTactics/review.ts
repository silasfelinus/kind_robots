// Villain Tactics cast bible review (Silas, 2026-12-03 PT): "a cast bible in
// the admin section so I can get the 48 characters; their matchups
// (hero/henchmen, sidekick/villain), and their cards sets, plus the cards for
// powers and affinities. I should be able to comment on them, submit for
// revamping: just like we do with slime city." Notes become Conductor AGENT
// Todos exactly like the Slime City card review.
import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { vtCampusCards, vtTeamCards } from './cards'
import {
  vtJointCard,
  vtKindred,
  vtPoolCards,
  VT_AFFINITY_POOLS,
  VT_ORIGIN_POOLS,
} from './pools'
import { vtFighter, vtPartnerCandidates, VT_SIGNATURES } from './roster'
import type { VtCard } from './types'

export type VtReviewLevel = 'all' | 1 | 2 | 3
export type VtReviewSubject = 'general' | 'character' | 'card'

export const VT_REVIEW_NOTE_LIMIT = 6000
export const VT_REVIEW_PREFIX = '[Villain Tactics review]'

export interface VtReviewCard {
  card: VtCard
  group: string
}

/** Every card a character can bring: as lead (hero and villain) and as a
 * partner, including the bond / team-up card. */
export function vtCharacterCards(signature: SignaturePowerId): VtReviewCard[] {
  const out = new Map<string, VtReviewCard>()
  const partner = vtPartnerCandidates(signature)[0]
  for (const allegiance of ['hero', 'villain'] as const) {
    for (const card of vtTeamCards({
      lead: signature,
      partner,
      allegiance,
      bond: false,
    })) {
      if (card.owner !== signature) continue
      out.set(card.id, {
        card,
        group: allegiance === 'hero' ? 'As hero' : 'As villain',
      })
    }
  }
  const lead = vtPartnerCandidates(signature).find((sig) => sig !== signature)
  const asPartner = vtTeamCards({
    lead:
      VT_SIGNATURES.find(
        (sig) =>
          sig !== signature && vtPartnerCandidates(sig).includes(signature),
      ) ?? (lead as SignaturePowerId),
    partner: signature,
    allegiance: 'hero',
    bond: true,
  })
  for (const card of asPartner)
    if (card.owner === signature && !out.has(card.id))
      out.set(card.id, { card, group: 'As partner' })
  return [...out.values()]
}

export interface VtPoolReview {
  kind: 'origin' | 'affinity'
  id: string
  name: string
  cards: VtCard[]
  extras: VtCard[]
}

/** The 14 origin and affinity pools, each with its special versions. */
export function vtReviewPools(): VtPoolReview[] {
  const origins = Object.entries(VT_ORIGIN_POOLS).map(([id, spec]) => ({
    kind: 'origin' as const,
    id,
    name: spec.name,
    cards: vtPoolCards('origin', id),
    extras: [vtJointCard(id as keyof typeof VT_ORIGIN_POOLS)],
  }))
  const affinities = Object.entries(VT_AFFINITY_POOLS).map(([id, spec]) => {
    const cards = vtPoolCards('affinity', id)
    return {
      kind: 'affinity' as const,
      id,
      name: spec.name,
      cards,
      extras: cards.map(vtKindred),
    }
  })
  return [...origins, ...affinities]
}

let catalog: Map<string, VtCard> | null = null

/** Every reviewable card by id. */
export function vtReviewCatalog(): Map<string, VtCard> {
  if (catalog) return catalog
  const next = new Map<string, VtCard>()
  for (const signature of VT_SIGNATURES)
    for (const { card } of vtCharacterCards(signature)) next.set(card.id, card)
  for (const pool of vtReviewPools())
    for (const card of [...pool.cards, ...pool.extras]) next.set(card.id, card)
  for (const card of vtCampusCards()) next.set(card.id, card)
  catalog = next
  return next
}

export function parseReviewedIds(raw: string | null): string[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(value)) return []
    return [
      ...new Set(
        value.filter((id): id is string => typeof id === 'string' && !!id),
      ),
    ].slice(0, 2000)
  } catch {
    return []
  }
}

export function buildVtReview(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const { subject, id, level, note } = input as Record<string, unknown>
  if (
    typeof note !== 'string' ||
    !note.trim() ||
    note.trim().length > VT_REVIEW_NOTE_LIMIT ||
    (level !== 'all' && level !== 1 && level !== 2 && level !== 3)
  )
    return null
  const text = note.trim()
  if (subject === 'general') {
    if (id !== null || level !== 'all') return null
    return {
      title: VT_REVIEW_PREFIX + ' General feedback',
      description:
        'Conductor project: villain-tactics\nScope: general\n\n' + text,
    }
  }
  if (subject === 'character') {
    if (
      typeof id !== 'string' ||
      !VT_SIGNATURES.includes(id as SignaturePowerId) ||
      level !== 'all'
    )
      return null
    const hero = vtFighter(id as SignaturePowerId, 'hero')
    return {
      title: `${VT_REVIEW_PREFIX} ${hero.alias} · character`,
      description: [
        'Conductor project: villain-tactics',
        'Character: ' + hero.alias + ' (' + hero.realName + ')',
        'Signature: ' + id,
        'Scope: character, matchups and kit',
        '',
        text,
      ].join('\n'),
    }
  }
  if (subject === 'card') {
    if (typeof id !== 'string') return null
    const card = vtReviewCatalog().get(id)
    if (!card) return null
    const scope = level === 'all' ? 'All levels' : 'Level ' + level
    return {
      title: `${VT_REVIEW_PREFIX} ${card.name} · ${scope}`,
      description: [
        'Conductor project: villain-tactics',
        'Card ID: ' + card.id,
        'Card: ' + card.name,
        'Role: ' + card.role,
        'Tier: ' + card.tier,
        ...(card.owner ? ['Owner: ' + card.owner] : []),
        'Scope: ' + scope,
        '',
        text,
      ].join('\n'),
    }
  }
  return null
}
