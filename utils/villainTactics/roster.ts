import {
  identityFor,
  IDENTITY_ARCS,
  type IdentityArc,
} from '../cometAcademy/identityArcs'
import {
  signatureById,
  type PowerAffinityId,
  type PowerOriginId,
  type SignaturePowerId,
} from '../cometAcademy/specialPowers'
import { promArt } from '../cometAcademy/artManifest'
import { PERSONAL_CASTS } from '../everyVillainTactics/personalCasts'
import henchmen from '../cometAcademy/villainHenchmen.json'
import type { VtAllegiance, VtFamily, VtFighter } from './types'

export const VT_FAMILY_BY_AFFINITY: Record<PowerAffinityId, VtFamily> = {
  fire: 'blaze',
  air: 'glide',
  earth: 'bulwark',
  water: 'undertow',
  discipline: 'strike',
  genius: 'analyze',
  birthright: 'aegis',
  social: 'rally',
}

export const VT_FAMILY_LABEL: Record<VtFamily, string> = {
  blaze: 'Blaze',
  glide: 'Glide',
  bulwark: 'Bulwark',
  undertow: 'Undertow',
  strike: 'Strike',
  analyze: 'Analyze',
  aegis: 'Aegis',
  rally: 'Rally',
}

export const VT_ORIGIN_ORDER: PowerOriginId[] = [
  'accident',
  'mutant',
  'tech',
  'magic',
  'alien',
  'psychic',
]

export const VT_SIGNATURES: SignaturePowerId[] = IDENTITY_ARCS.map(
  (arc) => arc.signature,
)

type Henchman = { signature: string; name: string; captain: string }
const HENCHMEN = new Map(
  (henchmen.roster as Henchman[]).map((entry) => [entry.signature, entry]),
)

export function vtOrigin(signature: SignaturePowerId): PowerOriginId {
  return signature.split('-')[0] as PowerOriginId
}

export function vtAffinity(signature: SignaturePowerId): PowerAffinityId {
  return signature.split('-')[1] as PowerAffinityId
}

export function vtPortrait(
  signature: SignaturePowerId,
  role: VtAllegiance | 'partner' | 'student',
): string | null {
  const base = `identities/${signature}`
  const order =
    role === 'hero'
      ? ['outcomes/hero', 'hero', 'student']
      : role === 'villain'
        ? ['outcomes/villain', 'villain', 'outcomes/betrayal', 'student']
        : role === 'partner'
          ? ['outcomes/partner', 'student']
          : ['student', 'outcomes/student']
  for (const variant of order) {
    const url = promArt(`${base}/${variant}`)
    if (url) return url
  }
  return null
}

export function vtPersona(arc: IdentityArc, allegiance: VtAllegiance) {
  return allegiance === 'hero' ? arc.hero : arc.villain
}

export function vtFighter(
  signature: SignaturePowerId,
  allegiance: VtAllegiance,
  asPartner = false,
): VtFighter {
  const arc = identityFor(signature)
  const persona = vtPersona(arc, allegiance)
  return {
    signature,
    alias: persona.alias,
    realName: arc.realName,
    pronouns: arc.pronouns,
    allegiance,
    focus: persona.focus,
    family: VT_FAMILY_BY_AFFINITY[vtAffinity(signature)],
    power: signatureById(signature)?.name ?? persona.alias,
    art: vtPortrait(signature, asPartner ? 'partner' : allegiance),
  }
}

export function vtPartnerCandidates(
  signature: SignaturePowerId,
): [SignaturePowerId, SignaturePowerId] {
  const cast = PERSONAL_CASTS[signature]
  if (!cast) throw new Error(`No authored cast for ${signature}`)
  return [cast.allies[0], cast.allies[1]]
}

export function vtFoil(signature: SignaturePowerId): SignaturePowerId {
  const cast = PERSONAL_CASTS[signature]
  if (!cast) throw new Error(`No authored cast for ${signature}`)
  return cast.foil
}

export function vtCrewName(
  signature: SignaturePowerId,
  allegiance: VtAllegiance,
): { name: string; captain: string } {
  if (allegiance === 'villain') {
    const crew = HENCHMEN.get(signature)
    if (crew) return { name: crew.name, captain: crew.captain }
  }
  return HERO_CREWS[vtOrigin(signature)]
}

const HERO_CREWS: Record<PowerOriginId, { name: string; captain: string }> = {
  accident: { name: 'Hazmat Interns', captain: 'Shift Lead Ramos' },
  mutant: { name: 'Registry Rebels', captain: 'Marshal Okoye' },
  tech: { name: 'Drone Club', captain: 'Club President Ito' },
  magic: { name: 'Coven Prefects', captain: 'Head Prefect Vale' },
  alien: { name: 'Exchange Students', captain: 'Ambassador Quell' },
  psychic: { name: 'Dream Team', captain: 'Captain Lucid' },
}
