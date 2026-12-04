import {
  signatureById,
  type SignaturePowerId,
} from '../cometAcademy/specialPowers'
import { SF_NPC_DECK } from './deck'

export const SF_POWER_LEVELS = [1, 2, 3] as const
export type SfPowerLevel = (typeof SF_POWER_LEVELS)[number]

export interface SfPowerSource {
  id: 'character' | 'origin' | 'affinity' | 'wild'
  name: string
  detail: string
  planned: number
  written: number
}

export const SF_POWER_PLAN: SfPowerSource[] = [
  {
    id: 'character',
    name: 'Character powers',
    detail:
      'Forty-eight characters, one power at each of three levels. Level 1 is written.',
    planned: 144,
    written: 48,
  },
  {
    id: 'origin',
    name: 'Power pools',
    detail: 'Six powers, four at each level. Not tied to any one character.',
    planned: 72,
    written: 0,
  },
  {
    id: 'affinity',
    name: 'Affinity pools',
    detail:
      'Eight affinities, three at each level. Not tied to any one character.',
    planned: 72,
    written: 0,
  },
  {
    id: 'wild',
    name: 'Wild cards',
    detail: 'Rare rule-benders, such as mind control that swaps two roles.',
    planned: 12,
    written: 0,
  },
]

export function sfPowerTotals(): { planned: number; written: number } {
  return SF_POWER_PLAN.reduce(
    (sum, source) => ({
      planned: sum.planned + source.planned,
      written: sum.written + source.written,
    }),
    { planned: 0, written: 0 },
  )
}

export interface SfLinePower {
  level: SfPowerLevel
  name: string | null
  text: string | null
}

export function sfPowerLine(signature: SignaturePowerId): SfLinePower[] {
  const first = signatureById(signature)
  return SF_POWER_LEVELS.map((level) => ({
    level,
    name: level === 1 ? (first?.name ?? null) : null,
    text: level === 1 && first ? `Can ${first.action}.` : null,
  }))
}

export function sfOpenCharacterPowers(players: number): number {
  const seats = Math.min(4, Math.max(0, Math.trunc(players)))
  return (SF_NPC_DECK.length - seats) * SF_POWER_LEVELS.length
}
