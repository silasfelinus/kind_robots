import { promArt } from '../cometAcademy/artManifest'
import { identityFor } from '../cometAcademy/identityArcs'
import {
  POWER_AFFINITIES,
  POWER_ORIGINS,
  signatureById,
  type PowerAffinityId,
  type PowerOriginId,
  type SignaturePowerId,
  type StatId,
} from '../cometAcademy/specialPowers'
import {
  SF_ATTRIBUTE_BY_STAT,
  SF_ATTRIBUTES,
  sfAttributeFor,
  sfNpc,
  type SfAttributeId,
  type SfNpc,
} from './deck'

export type SfSide = 'hero' | 'villain'
export type SfFormId = 1 | 2 | 3

export interface SfForm {
  id: SfFormId
  name: string
  goal: string
  powers: number
}

export const SF_FORMS: SfForm[] = [
  { id: 1, name: 'Nobody', goal: 'Where everyone starts', powers: 1 },
  {
    id: 2,
    name: 'Rising Star',
    goal: 'Reach level 3 in any attribute',
    powers: 2,
  },
  {
    id: 3,
    name: 'Superfamous',
    goal: 'Reach level 5 in one attribute, or level 4 in two',
    powers: 3,
  },
]

export const SF_MAX_SEATS = 4
export const SF_HAND_ORIGINS = 3
export const SF_HAND_AFFINITIES = 2

export interface SfStarterHand {
  origins: PowerOriginId[]
  affinities: PowerAffinityId[]
}

function shuffled<T>(items: readonly T[], seed: number): T[] {
  const pool = [...items]
  const out: T[] = []
  let state = (Math.abs(Math.trunc(seed)) % 2147483646) + 1
  while (pool.length) {
    state = (state * 48271) % 2147483647
    out.push(pool.splice(state % pool.length, 1)[0]!)
  }
  return out
}

export function sfStarterDeal(
  seed: number,
  seats = SF_MAX_SEATS,
): SfStarterHand[] {
  const count = Math.min(SF_MAX_SEATS, Math.max(1, Math.trunc(seats)))
  const affinities = shuffled(
    POWER_AFFINITIES.map((entry) => entry.id),
    seed,
  )
  const origins = POWER_ORIGINS.map((entry) => entry.id)
  return Array.from({ length: count }, (_, seat) => ({
    affinities: affinities.slice(
      seat * SF_HAND_AFFINITIES,
      (seat + 1) * SF_HAND_AFFINITIES,
    ),
    origins: shuffled(origins, seed + 101 * (seat + 1)).slice(
      0,
      SF_HAND_ORIGINS,
    ),
  }))
}

export function sfStarterSignature(
  origin: PowerOriginId,
  affinity: PowerAffinityId,
): SignaturePowerId {
  return `${origin}-${affinity}` as SignaturePowerId
}

export function sfHandCandidates(hand: SfStarterHand): SignaturePowerId[] {
  return hand.origins.flatMap((origin) =>
    hand.affinities.map((affinity) => sfStarterSignature(origin, affinity)),
  )
}

export function sfStartingAttributes(
  signature: SignaturePowerId,
): Record<SfAttributeId, number> {
  const levels = Object.fromEntries(
    SF_ATTRIBUTES.map((entry) => [entry.id, 0]),
  ) as Record<SfAttributeId, number>
  const lead = sfAttributeFor(signature)
  levels[lead] = 2
  const stats = Object.entries(identityFor(signature).student.stats) as [
    StatId,
    number,
  ][]
  const second = stats
    .sort((a, b) => b[1] - a[1])
    .map(([stat]) => SF_ATTRIBUTE_BY_STAT[stat])
    .find((attribute) => attribute !== lead)
  if (second) levels[second] = 1
  return levels
}

export interface SfFormArt {
  url: string | null
  pending: boolean
}

export function sfFormArt(
  signature: SignaturePowerId,
  form: SfFormId,
  side: SfSide,
): SfFormArt {
  const art = (variant: string) => promArt(`identities/${signature}/${variant}`)
  const first = art('student') ?? art('outcomes/student')
  const last = art(`outcomes/${side}`)
  if (form === 1) return { url: first ?? last, pending: !first }
  if (form === 3) return { url: last ?? first, pending: !last }
  const middle = art(side)
  return { url: middle ?? first ?? last, pending: !middle }
}

export interface SfStarter {
  npc: SfNpc
  power: { name: string; action: string; cost: string }
  attributes: { id: SfAttributeId; name: string; level: number }[]
}

export function sfStarter(signature: SignaturePowerId): SfStarter {
  const npc = sfNpc(signature)
  const power = signatureById(signature)
  const levels = sfStartingAttributes(signature)
  return {
    npc,
    power: {
      name: power?.name ?? npc.power,
      action: power?.action ?? '',
      cost: power?.cost ?? '',
    },
    attributes: SF_ATTRIBUTES.filter((entry) => levels[entry.id] > 0)
      .map((entry) => ({
        id: entry.id,
        name: entry.name,
        level: levels[entry.id],
      }))
      .sort((a, b) => b.level - a.level),
  }
}
