import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import evolution from './signatureEvolution.json'
import { SF_NPC_DECK } from './deck'

export const SF_POWER_LEVELS = [1, 2, 3] as const
export type SfPowerLevel = (typeof SF_POWER_LEVELS)[number]

export interface SfLinePower {
  level: SfPowerLevel
  name: string
  hero: string
  villain: string
}

interface SfEvolution {
  visual: string
  powers: SfLinePower[]
}

const catalog = evolution as unknown as Record<SignaturePowerId, SfEvolution>

export const SF_POWER_PLAN = [
  {
    id: 'character',
    name: 'Signature powers',
    detail:
      'Three powers per character, with a heroic and villainous face. Acquisition and balance are experimental; these are design drafts, not live effects.',
    planned: SF_NPC_DECK.length * SF_POWER_LEVELS.length,
    written: Object.values(catalog).reduce(
      (sum, entry) => sum + entry.powers.length,
      0,
    ),
  },
]

export function sfPowerTotals(): { planned: number; written: number } {
  return {
    planned: SF_POWER_PLAN[0]!.planned,
    written: SF_POWER_PLAN[0]!.written,
  }
}

export function sfEvolution(signature: SignaturePowerId): SfEvolution {
  return catalog[signature]
}

export function sfPowerLine(signature: SignaturePowerId): SfLinePower[] {
  return sfEvolution(signature).powers
}

export function sfOpenCharacterPowers(players: number): number {
  const seats = Math.min(4, Math.max(0, Math.trunc(players)))
  return (SF_NPC_DECK.length - seats) * SF_POWER_LEVELS.length
}
