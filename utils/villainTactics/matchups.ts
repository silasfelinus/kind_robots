import type { SignaturePowerId } from '../cometAcademy/specialPowers'
import { vtFoil, vtPartnerCandidates, VT_SIGNATURES } from './roster'
import type { VtAllegiance, VtTeam } from './types'

export interface VtMatchup {
  kind: 'preset' | 'random' | 'custom'
  player: VtTeam
  rival: VtTeam
}

export const vtOpposite = (allegiance: VtAllegiance): VtAllegiance =>
  allegiance === 'hero' ? 'villain' : 'hero'

/** The authored preset: the lead's chosen partner fights beside them, the
 * other candidate joins the lead's fixed foil on the opposite side. */
export function vtPresetMatchup(
  lead: SignaturePowerId,
  allegiance: VtAllegiance,
  partnerChoice: 0 | 1 = 0,
  bond = true,
): VtMatchup {
  const candidates = vtPartnerCandidates(lead)
  const foil = vtFoil(lead)
  const partner = candidates[partnerChoice]
  const rivalPartner = candidates[partnerChoice === 0 ? 1 : 0]
  return {
    kind: 'preset',
    player: { lead, partner, allegiance, bond },
    rival: {
      lead: foil,
      partner: rivalPartner,
      allegiance: vtOpposite(allegiance),
      bond,
    },
  }
}

function mulberry(seed: number) {
  let state = seed | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function vtRandomMatchup(
  seed: number,
  allegiance?: VtAllegiance,
  pool: readonly SignaturePowerId[] = VT_SIGNATURES,
): VtMatchup {
  const random = mulberry(seed)
  const picks: SignaturePowerId[] = []
  const options = [...pool]
  while (picks.length < 4 && options.length) {
    const index = Math.floor(random() * options.length)
    picks.push(options.splice(index, 1)[0]!)
  }
  if (picks.length < 4) throw new Error('A random matchup needs four people.')
  const side: VtAllegiance = allegiance ?? (random() < 0.5 ? 'hero' : 'villain')
  return {
    kind: 'random',
    player: {
      lead: picks[0]!,
      partner: picks[1]!,
      allegiance: side,
      bond: true,
    },
    rival: {
      lead: picks[2]!,
      partner: picks[3]!,
      allegiance: vtOpposite(side),
      bond: true,
    },
  }
}

export function vtMatchupProblems(matchup: VtMatchup): string[] {
  const people = [
    matchup.player.lead,
    matchup.player.partner,
    matchup.rival.lead,
    matchup.rival.partner,
  ]
  const problems: string[] = []
  if (new Set(people).size !== people.length)
    problems.push('Each of the four fighters must be a different person.')
  if (matchup.player.allegiance === matchup.rival.allegiance)
    problems.push('Heroes face villains: the two sides must differ.')
  return problems
}
