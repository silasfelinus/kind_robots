import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { SF_NPC_DECK, type SfNpc } from './deck'

export type SfReviewFilter = 'all' | 'reviewed' | 'unreviewed'
export const SF_REVIEWED_KEY = 'kr-superfamous-reviewed-v1'

export function parseSfReviewed(raw: string | null): SignaturePowerId[] {
  try {
    const value: unknown = JSON.parse(raw ?? '[]')
    if (!Array.isArray(value)) return []
    return SF_NPC_DECK.filter((npc) => value.includes(npc.signature)).map(
      (npc) => npc.signature,
    )
  } catch {
    return []
  }
}

export function sfReviewDeck(
  deck: SfNpc[],
  reviewed: SignaturePowerId[],
  filter: SfReviewFilter,
): SfNpc[] {
  if (filter === 'all') return deck
  return deck.filter(
    (npc) => reviewed.includes(npc.signature) === (filter === 'reviewed'),
  )
}

export function sfSetReviewed(
  reviewed: SignaturePowerId[],
  signature: SignaturePowerId,
  checked: boolean,
): SignaturePowerId[] {
  const next = reviewed.filter((id) => id !== signature)
  if (checked && SF_NPC_DECK.some((npc) => npc.signature === signature))
    next.push(signature)
  return next
}
